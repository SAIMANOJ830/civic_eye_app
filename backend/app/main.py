"""
Civic-Eye Backend — FastAPI Application Entry Point
"""
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core import settings
from app.database import init_db, close_db
from app.middleware import RequestLoggingMiddleware
from app.api import auth_router, complaints_router, department_router, department_overview_router, notifications_router, admin_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: create tables + seed data. Shutdown: close DB pool."""
    # Import all models so Base.metadata knows about them
    import app.models  # noqa: F401

    await init_db()

    from app.database import seed_initial_data
    await seed_initial_data()

    # Warm up AI model manager with the configured weights
    from app.services import model_manager
    import os
    print("\n--- AI STARTUP VALIDATION ---")
    if os.path.exists(settings.AI_MODEL_PATH):
        print(f"[OK] Weights file found at {settings.AI_MODEL_PATH}")
    else:
        print(f"[ERROR] Weights file NOT found at {settings.AI_MODEL_PATH}")
    
    model_manager.initialize(settings.AI_MODEL_PATH)
    
    if model_manager.is_healthy:
        print("[OK] YOLO model loaded successfully")
        print(f"[OK] Loaded Classes: {list(model_manager.model.names.values())}")
    else:
        print("[ERROR] YOLO model failed to load")
    print("-----------------------------\n")

    print(f"[START] {settings.APP_NAME} v{settings.APP_VERSION} running!")
    yield
    await close_db()
    print(f"[STOP] {settings.APP_NAME} stopped.")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-Powered Smart City Hazard Reporting System",
    lifespan=lifespan,
    docs_url="/docs" if settings.APP_ENV != "production" else None,
    redoc_url="/redoc" if settings.APP_ENV != "production" else None,
    openapi_url="/openapi.json" if settings.APP_ENV != "production" else None,
)

# ── Middleware ──────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,

    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RequestLoggingMiddleware)

# ── Static files — serve uploaded images ───────────────
uploads_dir = Path(settings.UPLOAD_DIR)
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

# ── Routers ─────────────────────────────────────────────
app.include_router(auth_router)
app.include_router(complaints_router)
app.include_router(department_overview_router)
app.include_router(department_router)
app.include_router(notifications_router)
app.include_router(admin_router)


# ── Root & Health ───────────────────────────────────────
@app.get("/", tags=["Health"])
async def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok"}


@app.get("/api/ai/health", tags=["Health", "AI"])
async def ai_health_check():
    from app.services import model_manager
    model_loaded = model_manager.is_healthy
    classes = []
    if model_loaded and model_manager.model:
        classes = list(model_manager.model.names.values())
    
    return {
        "model_loaded": model_loaded,
        "classes": classes
    }
