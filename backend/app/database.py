from app.core import settings

# --- seed.py ---
"""
Seed script — populates initial departments and demo users on first startup.
"""
from sqlalchemy import select






async def seed_initial_data():
    """Seed departments and demo users if the database is empty."""
    async with async_session() as db:
        try:
            # Skip if already seeded
            result = await db.execute(select(Department).limit(1))
            if result.scalar_one_or_none():
                return

            # ── Departments ─────────────────────────
            departments = [
                Department(
                    name="Roads Department",
                    description="Handles road damage, potholes, and road infrastructure.",
                    hazard_types=["pothole", "road_damage"],
                ),
                Department(
                    name="Sanitation Department",
                    description="Handles garbage collection, waste management, and drainage.",
                    hazard_types=["garbage", "drainage_blockage"],
                ),
                Department(
                    name="Electrical Department",
                    description="Handles streetlight repairs and electrical infrastructure.",
                    hazard_types=["broken_streetlight"],
                ),
                Department(
                    name="Water Board",
                    description="Handles water leakage, supply issues, and water infrastructure.",
                    hazard_types=["water_leakage"],
                ),
            ]
            for dept in departments:
                db.add(dept)
            await db.flush()

            # ── Admin ───────────────────────────────
            admin = User(
                email="admin@civiceye.com",
                password_hash=hash_password("admin123"),
                full_name="System Administrator",
                role="admin",
            )
            db.add(admin)

            # ── Demo citizen ────────────────────────
            citizen = User(
                email="citizen@demo.com",
                password_hash=hash_password("citizen123"),
                full_name="Demo Citizen",
                phone="+91-9876543210",
                role="citizen",
            )
            db.add(citizen)

            # ── Department staff ────────────────────
            for i, dept in enumerate(departments):
                await db.refresh(dept)
                staff = User(
                    email=f"staff{i + 1}@civiceye.com",
                    password_hash=hash_password("staff123"),
                    full_name=f"{dept.name} Staff",
                    role="department_staff",
                    department_id=dept.id,
                )
                db.add(staff)

            await db.commit()
            print("[SEED] Database seeded with departments and demo users")
            print("       Admin:   admin@civiceye.com / admin123")
            print("       Citizen: citizen@demo.com / citizen123")
            print("       Staff:   staff1@civiceye.com / staff123")

        except Exception as e:
            await db.rollback()
            print(f"[SEED] Seed skipped (may already exist): {e}")


# --- session.py ---
"""
Async SQLAlchemy engine, session factory, and DB lifecycle helpers.
"""
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase


engine = create_async_engine(settings.get_database_url, echo=settings.DEBUG, future=True)

async_session = async_sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)


class Base(DeclarativeBase):
    """Base class for all ORM models."""
    pass


async def get_db():
    """FastAPI dependency — yields a transactional database session."""
    async with async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db():
    """Create all tables from ORM metadata (dev only — use Alembic in prod)."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def close_db():
    """Dispose the engine connection pool."""
    await engine.dispose()

