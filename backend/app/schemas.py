
# --- complaint.py ---
"""
Complaint schemas — request/response validation for complaint endpoints.
"""
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


# ── Requests ────────────────────────────────────────────


class ComplaintCreate(BaseModel):
    title: str
    description: Optional[str] = None
    latitude: float
    longitude: float
    address: Optional[str] = None
    location_source: Optional[str] = "gps"


class ComplaintAssign(BaseModel):
    department_id: str
    assigned_to: Optional[str] = None


class ComplaintStatusUpdate(BaseModel):
    status: str
    notes: Optional[str] = None


class ComplaintResolve(BaseModel):
    resolution_notes: Optional[str] = None


# ── Responses ───────────────────────────────────────────


class ComplaintResponse(BaseModel):
    id: str
    citizen_id: str
    title: str
    description: Optional[str] = None
    image_url: str
    hazard_type: Optional[str] = None
    severity: Optional[str] = None
    severity_score: Optional[int] = None
    ai_confidence: Optional[float] = None
    duplicate_flag: bool = False
    duplicate_of: Optional[str] = None
    status: str
    latitude: float
    longitude: float
    address: Optional[str] = None
    location_source: Optional[str] = None
    department_id: Optional[str] = None
    assigned_to: Optional[str] = None
    report_count: int
    resolution_image_url: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None
    # Joined fields (populated by service layer)
    citizen_name: Optional[str] = None
    department_name: Optional[str] = None

    class Config:
        from_attributes = True


class ComplaintListResponse(BaseModel):
    complaints: List[ComplaintResponse]
    total: int
    page: int
    per_page: int


class StatusLogResponse(BaseModel):
    id: str
    old_status: Optional[str] = None
    new_status: str
    notes: Optional[str] = None
    changed_by: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ── AI ──────────────────────────────────────────────────


class AIAnalysisResponse(BaseModel):
    hazard_type: str
    severity: str
    confidence: float
    is_valid: bool
    validation_message: str
    ai_reasoning: Optional[str] = None
    secondary_hazard: Optional[str] = None


# ── Dashboard ───────────────────────────────────────────


class HeatmapPoint(BaseModel):
    id: str
    latitude: float
    longitude: float
    hazard_type: str
    severity: str
    report_count: int
    title: str
    image_url: str
    status: str
    department_name: Optional[str] = None


class DashboardStats(BaseModel):
    total_complaints: int
    pending_complaints: int
    in_progress_complaints: int
    resolved_complaints: int
    rejected_complaints: int
    today_complaints: int
    high_severity_count: int
    avg_resolution_hours: Optional[float] = None
    by_hazard_type: dict
    by_status: dict
    recent_complaints: List[ComplaintResponse]


# --- notification.py ---
"""
Notification schemas — response validation for notification endpoints.
"""
from pydantic import BaseModel
from typing import List
from datetime import datetime


class NotificationResponse(BaseModel):
    id: str
    user_id: str
    complaint_id: str
    type: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


class NotificationListResponse(BaseModel):
    notifications: List[NotificationResponse]
    unread_count: int


# --- user.py ---
"""
User schemas — request/response validation for auth and user management.
"""
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


# ── Requests ────────────────────────────────────────────


class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None

class AdminCreateStaff(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    department_id: str
    phone: Optional[str] = None

class AdminComplaintOverride(BaseModel):
    department_id: Optional[str] = None
    severity: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class RefreshTokenRequest(BaseModel):
    refresh_token: str


# ── Responses ───────────────────────────────────────────


class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    phone: Optional[str] = None
    role: str
    department_id: Optional[str] = None
    is_active: bool
    department_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse


class TokenData(BaseModel):
    user_id: str
    role: str

