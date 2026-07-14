
# --- auth.py ---
"""
Auth router — register, login, refresh, and current-user endpoints.
"""
from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
import re
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.core import get_current_user
from app.models import User
from app.schemas import (
    UserRegister, UserLogin, RefreshTokenRequest,
    TokenResponse, UserResponse,
)
from app.services import register_user, login_user, refresh_access_token

auth_router = APIRouter(prefix="/auth", tags=["Authentication"])


@auth_router.post("/register", response_model=TokenResponse, status_code=201)
async def register(data: UserRegister, db: AsyncSession = Depends(get_db)):
    """Register a new citizen account and return tokens."""
    if not re.match(r"^[6-9][0-9]{9}$", data.phone):
        return JSONResponse(
            status_code=400,
            content={
                "success": False,
                "message": "Invalid phone number. Please enter a valid 10-digit Indian mobile number."
            }
        )
    return await register_user(data, db)


@auth_router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin, db: AsyncSession = Depends(get_db)):
    """Authenticate a user and return access + refresh tokens."""
    return await login_user(data.email, data.password, db)


@auth_router.post("/refresh-token", response_model=TokenResponse)
async def refresh(data: RefreshTokenRequest, db: AsyncSession = Depends(get_db)):
    """Exchange a valid refresh token for a new token pair."""
    return await refresh_access_token(data.refresh_token, db)


@auth_router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user's profile."""
    return UserResponse.model_validate(current_user)


# --- complaints.py ---
"""
Complaints router — citizen-facing CRUD for hazard reports.
"""
from fastapi import APIRouter, Depends, UploadFile, File, Form, Query, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
import json

from app.database import get_db
from app.core import get_current_user, require_roles
from app.models import User
from app.schemas import ComplaintResponse, ComplaintListResponse, StatusLogResponse
from app.services import (
    create_complaint, get_complaint_by_id, get_user_complaints, delete_complaint,
)
from app.services import save_upload
from app.services import run_ai_pipeline
from app.models import ComplaintStatusLog
from sqlalchemy import select

complaints_router = APIRouter(prefix="/complaints", tags=["Complaints"])


@complaints_router.post("/analyze", status_code=200)
async def analyze_complaint(
    image: UploadFile = File(...),
    latitude: float = Form(0.0),
    longitude: float = Form(0.0),
    description: Optional[str] = Form(None),
    current_user: User = Depends(require_roles(["citizen"])),
    db: AsyncSession = Depends(get_db),
):
    """Run real AI analysis preview without creating a complaint."""
    image_url = await save_upload(image)
    try:
        ai_result = await run_ai_pipeline(
            db=db,
            image_path=image_url,
            latitude=latitude,
            longitude=longitude,
            description=description or ""
        )
    except Exception as e:
        print(f"[Router] AI Pipeline crashed during analysis preview: {e}")
        ai_result = {
            "is_valid": True,
            "validation_message": "AI analysis preview failed (fallback applied)",
            "hazard_type": "other",
            "confidence": 0.5,
            "bounding_boxes": [],
            "bounding_boxes_relative": [],
            "severity": "low",
            "severity_score": 10,
            "severity_level": "low",
            "reasons": ["Internal server preview fallback"],
            "duplicate_flag": False,
            "duplicate_of": None,
            "duplicate_probability": 0,
            "assigned_department": "General Municipal Department",
            "is_real_ai": False,
            "is_fallback": True,
            "ai_reasoning": "AI analysis preview failed (fallback applied)",
            "secondary_hazard": None
        }
    return {"ai_result": ai_result, "image_url": image_url}


@complaints_router.post("/create", response_model=ComplaintResponse, status_code=201)
async def submit_complaint(
    image: Optional[UploadFile] = File(None),
    image_url: Optional[str] = Form(None),
    title: str = Form(...),
    description: Optional[str] = Form(None),
    latitude: float = Form(...),
    longitude: float = Form(...),
    address: Optional[str] = Form(None),
    location_source: Optional[str] = Form("gps"),
    ai_result_str: Optional[str] = Form(None),
    current_user: User = Depends(require_roles(["citizen"])),
    db: AsyncSession = Depends(get_db),
):
    """Submit a new hazard complaint with image upload and AI analysis verification."""
    
    # 1. Resolve image source
    final_image_url = image_url
    if image and image.filename:
        final_image_url = await save_upload(image)
        
    if not final_image_url:
        raise HTTPException(status_code=400, detail="Image or image_url is required")

    # 2. Extract or run AI pipeline
    ai_result = None
    if ai_result_str:
        try:
            ai_result = json.loads(ai_result_str)
        except Exception as e:
            print(f"[Router] Failed to parse custom ai_result_str: {e}")

    if not ai_result:
        try:
            ai_result = await run_ai_pipeline(
                db=db,
                image_path=final_image_url,
                latitude=latitude,
                longitude=longitude,
                description=description or ""
            )
        except Exception as e:
            print(f"[Router] AI Pipeline crashed during submission processing: {e}")
            ai_result = {
                "is_valid": True,
                "hazard_type": "other",
                "confidence": 0.5,
                "severity": "low",
                "severity_score": 10,
                "severity_level": "low",
                "reasons": ["AI system crashed during submission processing"],
                "duplicate_flag": False,
                "duplicate_of": None,
                "duplicate_probability": 0,
                "assigned_department": "General Municipal Department",
                "is_real_ai": False,
                "ai_reasoning": "AI system crashed during submission processing",
                "secondary_hazard": None
            }

    # 3. Reject unusable images at API layer (except if AI model is unavailable)
    if not ai_result.get("is_valid", True):
        val_msg = ai_result.get("validation_message", "Image quality validation failed.")
        if "model unavailable" not in val_msg.lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=val_msg
            )

    # 4. Create and persist complaint record
    complaint = await create_complaint(
        db=db,
        citizen=current_user,
        title=title,
        description=description,
        image_url=final_image_url,
        latitude=latitude,
        longitude=longitude,
        address=address,
        location_source=location_source or "gps",
        ai_result=ai_result,
    )

    # Phase 5: Demo Logging
    print("\n" + "="*60)
    print("DEMO LOG: COMPLAINT SUBMITTED SUCCESSFULLY")
    print(f"User:       {current_user.email} (ID: {current_user.id})")
    print(f"Image Path: {final_image_url}")
    print(f"Geographic Location: Latitude {latitude}, Longitude {longitude} (Source: {location_source})")
    print(f"AI Pipeline Result:  Hazard={ai_result.get('hazard_type')}, Confidence={ai_result.get('confidence')}, Score={ai_result.get('severity_score')}, Valid={ai_result.get('is_valid')}")
    print(f"Assigned Department: {ai_result.get('assigned_department')}")
    print("="*60 + "\n")

    return complaint


@complaints_router.get("/my-complaints", response_model=ComplaintListResponse)
async def my_complaints(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the current citizen's complaints with pagination."""
    return await get_user_complaints(db, current_user.id, page, per_page)


@complaints_router.get("/{complaint_id}", response_model=ComplaintResponse)
async def get_complaint(
    complaint_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single complaint by ID."""
    return await get_complaint_by_id(db, complaint_id)


@complaints_router.get("/{complaint_id}/timeline", response_model=list[StatusLogResponse])
async def get_complaint_timeline(
    complaint_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the status change timeline for a complaint."""
    result = await db.execute(
        select(ComplaintStatusLog)
        .where(ComplaintStatusLog.complaint_id == complaint_id)
        .order_by(ComplaintStatusLog.created_at.asc())
    )
    logs = result.scalars().all()
    return [StatusLogResponse.model_validate(log) for log in logs]


@complaints_router.delete("/{complaint_id}", status_code=204)
async def remove_complaint(
    complaint_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a complaint (owner or admin only)."""
    await delete_complaint(db, complaint_id, current_user)


# --- departments.py ---
"""
Departments router — task view and status updates for department staff.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func as sa_func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.core import require_roles
from app.models import User
from app.models import Complaint
from app.schemas import ComplaintListResponse, ComplaintResponse, ComplaintStatusUpdate
from app.services import update_complaint_status

department_router = APIRouter(prefix="/department", tags=["Departments"])

staff_dep = require_roles(["department_staff"])


def _to_response(c: Complaint) -> ComplaintResponse:
    return ComplaintResponse(
        **{col.name: getattr(c, col.name) for col in c.__table__.columns},
        citizen_name=c.citizen.full_name if c.citizen else None,
        department_name=c.department.name if c.department else None,
    )


@department_router.get("/tasks", response_model=ComplaintListResponse)
async def my_tasks(
    status: str | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff: User = Depends(staff_dep),
    db: AsyncSession = Depends(get_db),
):
    """Get complaints assigned to the staff member's department."""
    base_filter = Complaint.department_id == staff.department_id
    count_q = select(sa_func.count()).select_from(Complaint).where(base_filter)

    q = (
        select(Complaint)
        .options(selectinload(Complaint.citizen), selectinload(Complaint.department))
        .where(base_filter)
    )

    if status:
        q = q.where(Complaint.status == status)
        count_q = count_q.where(Complaint.status == status)

    total = (await db.execute(count_q)).scalar() or 0

    q = q.order_by(Complaint.created_at.desc()).offset((page - 1) * per_page).limit(per_page)
    complaints = (await db.execute(q)).scalars().all()

    return {
        "complaints": [_to_response(c) for c in complaints],
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@department_router.put("/tasks/{complaint_id}/update-status", response_model=ComplaintResponse)
async def update_task_status(
    complaint_id: str,
    data: ComplaintStatusUpdate,
    staff: User = Depends(staff_dep),
    db: AsyncSession = Depends(get_db),
):
    """Update the status of an assigned complaint (staff workflow)."""
    return await update_complaint_status(
        db, complaint_id, data.status, staff, data.notes,
    )


# --- department_overview.py ---
"""
Department Overview router — dashboard stats, complaint management, and assignment for department officers.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

from app.database import get_db
from app.core import require_roles
from app.models import User
from app.schemas import (
    DashboardStats, ComplaintListResponse, ComplaintResponse,
    ComplaintAssign, ComplaintStatusUpdate, HeatmapPoint,
)
from app.services import get_dashboard_stats, get_filtered_complaints
from app.services import assign_complaint, update_complaint_status
from app.models import Complaint
from sqlalchemy import select
from sqlalchemy.orm import selectinload

department_overview_router = APIRouter(prefix="/department/overview", tags=["Department Overview"])

dept_dep = require_roles(["department_staff", "admin"])


@department_overview_router.get("/dashboard-stats", response_model=DashboardStats)
async def dashboard_stats(
    staff: User = Depends(dept_dep),
    db: AsyncSession = Depends(get_db),
):
    """Get aggregated dashboard statistics."""
    dept_id = staff.department_id if staff.role == "department_staff" else None
    return await get_dashboard_stats(db, dept_id)


@department_overview_router.get("/complaints", response_model=ComplaintListResponse)
async def list_complaints(
    status: Optional[str] = Query(None),
    hazard_type: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff: User = Depends(dept_dep),
    db: AsyncSession = Depends(get_db),
):
    """Get all complaints with optional filters and pagination."""
    if staff.role == "department_staff":
        department_id = staff.department_id
        
    return await get_filtered_complaints(
        db, status, hazard_type, severity, department_id, page, per_page,
    )


@department_overview_router.put("/complaints/{complaint_id}/assign", response_model=ComplaintResponse)
async def assign(
    complaint_id: str,
    data: ComplaintAssign,
    staff: User = Depends(dept_dep),
    db: AsyncSession = Depends(get_db),
):
    """Assign a complaint to a department and optional staff member."""
    return await assign_complaint(
        db, complaint_id, data.department_id, data.assigned_to, staff,
    )


@department_overview_router.put("/complaints/{complaint_id}/status", response_model=ComplaintResponse)
async def change_status(
    complaint_id: str,
    data: ComplaintStatusUpdate,
    staff: User = Depends(dept_dep),
    db: AsyncSession = Depends(get_db),
):
    """Update a complaint's status (officer override)."""
    return await update_complaint_status(
        db, complaint_id, data.status, staff, data.notes,
    )


@department_overview_router.get("/heatmap", response_model=list[HeatmapPoint])
async def heatmap_data(
    staff: User = Depends(dept_dep),
    db: AsyncSession = Depends(get_db),
):
    """Get complaint locations for heatmap visualization."""
    q = (
        select(Complaint)
        .options(selectinload(Complaint.department))
        .where(Complaint.status != "rejected")
        .order_by(Complaint.created_at.desc())
        .limit(500)
    )
    if staff.role == "department_staff":
        q = q.where(Complaint.department_id == staff.department_id)
        
    result = await db.execute(q)
    complaints = result.scalars().all()

    return [
        HeatmapPoint(
            id=c.id,
            latitude=c.latitude,
            longitude=c.longitude,
            hazard_type=c.hazard_type or "other",
            severity=c.severity or "low",
            report_count=c.report_count,
            title=c.title,
            image_url=c.image_url,
            status=c.status,
            department_name=c.department.name if c.department else None
        )
        for c in complaints
    ]


# --- admin.py ---
"""
Admin router — for high level city overview and user management.
"""
admin_router = APIRouter(prefix="/admin", tags=["Admin"])
admin_dep = require_roles(["admin"])

@admin_router.get("/users", response_model=list[UserResponse])
async def get_all_users_route(
    admin_user: User = Depends(admin_dep),
    db: AsyncSession = Depends(get_db),
):
    """Get all registered users across the platform."""
    from app.services import get_all_users
    return await get_all_users(db)

@admin_router.get("/departments")
async def get_all_departments(
    admin_user: User = Depends(admin_dep),
    db: AsyncSession = Depends(get_db),
):
    """Get all departments for dropdowns."""
    from app.models import Department
    result = await db.execute(select(Department).where(Department.is_active == True))
    deps = result.scalars().all()
    return [{"id": d.id, "name": d.name} for d in deps]

from app.schemas import AdminCreateStaff, AdminComplaintOverride
from app.models import ComplaintStatusLog, Department
from app.core import hash_password

@admin_router.patch("/users/{user_id}/toggle-status")
async def toggle_user_status(
    user_id: str,
    admin_user: User = Depends(admin_dep),
    db: AsyncSession = Depends(get_db),
):
    """Toggle a user's active status."""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = not user.is_active
    await db.commit()
    return {"message": "Status updated", "is_active": user.is_active}

@admin_router.post("/users/department")
async def create_staff_user(
    data: AdminCreateStaff,
    admin_user: User = Depends(admin_dep),
    db: AsyncSession = Depends(get_db),
):
    """Create a new department staff user."""
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
        
    hashed = hash_password(data.password)
    user = User(
        email=data.email,
        password_hash=hashed,
        full_name=data.full_name,
        phone=data.phone,
        role="department_staff",
        department_id=data.department_id,
        is_active=True
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return {"message": "Staff created successfully"}

@admin_router.patch("/complaints/{complaint_id}")
async def admin_override_complaint(
    complaint_id: str,
    data: AdminComplaintOverride,
    admin_user: User = Depends(admin_dep),
    db: AsyncSession = Depends(get_db),
):
    """Manually override a complaint's department, severity, and status."""
    result = await db.execute(select(Complaint).where(Complaint.id == complaint_id))
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    if data.department_id:
        complaint.department_id = data.department_id
    if data.severity:
        complaint.severity = data.severity
    if data.status and data.status != complaint.status:
        old_status = complaint.status
        complaint.status = data.status
        log = ComplaintStatusLog(
            complaint_id=complaint.id,
            changed_by=admin_user.id,
            old_status=old_status,
            new_status=data.status,
            notes=data.notes or f"Admin override by {admin_user.email}"
        )
        db.add(log)
    
    await db.commit()
    await db.refresh(complaint)
    return {"message": "Complaint updated"}


# --- notifications.py ---
"""
Notifications router — list and mark-as-read for the current user.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func as sa_func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.core import get_current_user
from app.models import User
from app.models import Notification
from app.schemas import NotificationResponse, NotificationListResponse

notifications_router = APIRouter(prefix="/notifications", tags=["Notifications"])


@notifications_router.get("", response_model=NotificationListResponse)
async def list_notifications(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all notifications for the current user, newest first."""
    q = (
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(50)
    )
    result = await db.execute(q)
    notifications = result.scalars().all()

    unread_q = (
        select(sa_func.count())
        .select_from(Notification)
        .where(Notification.user_id == current_user.id, Notification.is_read == False)
    )
    unread = (await db.execute(unread_q)).scalar() or 0

    return NotificationListResponse(
        notifications=[NotificationResponse.model_validate(n) for n in notifications],
        unread_count=unread,
    )


@notifications_router.put("/read/{notification_id}", response_model=NotificationResponse)
async def mark_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark a single notification as read."""
    result = await db.execute(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == current_user.id,
        )
    )
    notification = result.scalar_one_or_none()
    if not notification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")

    notification.is_read = True
    await db.flush()
    await db.refresh(notification)
    return NotificationResponse.model_validate(notification)

