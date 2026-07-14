
# --- complaint.py ---
"""
Complaint model — hazard reports submitted by citizens.
"""
import uuid
import enum
from sqlalchemy import (
    String, Float, Integer, Text, DateTime,
    Enum as SAEnum, ForeignKey, Index,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.database import Base


class HazardType(str, enum.Enum):
    POTHOLE = "pothole"
    GARBAGE = "garbage"
    BROKEN_STREETLIGHT = "broken_streetlight"
    WATER_LEAKAGE = "water_leakage"
    ROAD_DAMAGE = "road_damage"
    DRAINAGE_BLOCKAGE = "drainage_blockage"
    WATERLOGGING = "waterlogging"
    BROKEN_SIGNBOARD = "broken_signboard"
    OTHER = "other"


class Severity(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class ComplaintStatus(str, enum.Enum):
    SUBMITTED = "submitted"
    VERIFIED = "verified"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    REJECTED = "rejected"


class LocationSource(str, enum.Enum):
    GPS = "gps"
    MANUAL = "manual"
    MAP_PIN = "map_pin"


class Complaint(Base):
    __tablename__ = "complaints"
    __table_args__ = (
        Index("idx_complaints_citizen", "citizen_id"),
        Index("idx_complaints_status", "status"),
        Index("idx_complaints_hazard", "hazard_type"),
        Index("idx_complaints_severity", "severity"),
        Index("idx_complaints_dept", "department_id"),
        Index("idx_complaints_assigned", "assigned_to"),
        Index("idx_complaints_geo", "latitude", "longitude"),
        Index("idx_complaints_created", "created_at"),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    citizen_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=True)
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)

    # ── AI-populated fields ──
    hazard_type: Mapped[str] = mapped_column(
        SAEnum(HazardType, values_callable=lambda x: [e.value for e in x]),
        nullable=True,
    )
    severity: Mapped[str] = mapped_column(
        SAEnum(Severity, values_callable=lambda x: [e.value for e in x]),
        nullable=True,
    )
    severity_score: Mapped[int] = mapped_column(Integer, nullable=True)
    ai_confidence: Mapped[float] = mapped_column(Float, nullable=True)
    
    duplicate_flag: Mapped[bool] = mapped_column(Integer, default=False)
    duplicate_of: Mapped[str] = mapped_column(String(36), ForeignKey("complaints.id", ondelete="SET NULL"), nullable=True)

    # ── Status ──
    status: Mapped[str] = mapped_column(
        SAEnum(ComplaintStatus, values_callable=lambda x: [e.value for e in x]),
        default=ComplaintStatus.SUBMITTED.value,
        nullable=False,
    )

    # ── Location ──
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    address: Mapped[str] = mapped_column(Text, nullable=True)
    location_source: Mapped[str] = mapped_column(
        SAEnum(LocationSource, values_callable=lambda x: [e.value for e in x]),
        default=LocationSource.GPS.value,
        nullable=True,
    )

    # ── Assignment ──
    department_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("departments.id", ondelete="SET NULL"), nullable=True
    )
    assigned_to: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    # ── Duplicate tracking ──
    report_count: Mapped[int] = mapped_column(Integer, default=1)

    # ── Resolution ──
    resolution_image_url: Mapped[str] = mapped_column(String(500), nullable=True)
    resolution_notes: Mapped[str] = mapped_column(Text, nullable=True)

    # ── Timestamps ──
    created_at: Mapped[str] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    updated_at: Mapped[str] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )
    resolved_at: Mapped[str] = mapped_column(DateTime, nullable=True)

    # ── Relationships ──
    citizen = relationship("User", back_populates="complaints", foreign_keys=[citizen_id])
    assigned_user = relationship("User", back_populates="assigned_complaints", foreign_keys=[assigned_to])
    department = relationship("Department", back_populates="complaints")
    notifications = relationship("Notification", back_populates="complaint", cascade="all, delete-orphan")
    status_logs = relationship(
        "ComplaintStatusLog", back_populates="complaint",
        cascade="all, delete-orphan", order_by="ComplaintStatusLog.created_at",
    )

    def __repr__(self):
        return f"<Complaint {self.id[:8]} — {self.hazard_type} ({self.status})>"


# --- complaint_status_log.py ---
"""
Complaint status log — audit trail for every status change.
"""
import uuid
import enum
from sqlalchemy import String, Text, DateTime, ForeignKey, Enum as SAEnum, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.database import Base



class ComplaintStatusLog(Base):
    __tablename__ = "complaint_status_logs"
    __table_args__ = (
        Index("idx_status_logs_complaint", "complaint_id"),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    complaint_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False
    )
    changed_by: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    old_status: Mapped[str] = mapped_column(
        SAEnum(ComplaintStatus, values_callable=lambda x: [e.value for e in x]),
        nullable=True,
    )
    new_status: Mapped[str] = mapped_column(
        SAEnum(ComplaintStatus, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
    )
    notes: Mapped[str] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    # ── Relationships ──
    complaint = relationship("Complaint", back_populates="status_logs")
    changed_by_user = relationship("User", foreign_keys=[changed_by])

    def __repr__(self):
        return f"<StatusLog {self.old_status} → {self.new_status}>"


# --- department.py ---
"""
Department model — municipal departments that handle complaints.
"""
import uuid
from sqlalchemy import String, Text, JSON, Boolean, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.database import Base


class Department(Base):
    __tablename__ = "departments"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=True)
    hazard_types: Mapped[dict] = mapped_column(JSON, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[str] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    updated_at: Mapped[str] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # ── Relationships ──
    staff = relationship("User", back_populates="department")
    complaints = relationship("Complaint", back_populates="department")

    def __repr__(self):
        return f"<Department {self.name}>"


# --- duplicate_link.py ---
"""
Duplicate link — tracks relationships between duplicate complaints.
"""
import uuid
import enum
from sqlalchemy import String, Float, DateTime, ForeignKey, Enum as SAEnum, UniqueConstraint, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.database import Base


class MatchType(str, enum.Enum):
    AUTO = "auto"
    MANUAL = "manual"


class DuplicateLink(Base):
    __tablename__ = "duplicate_links"
    __table_args__ = (
        UniqueConstraint("primary_complaint_id", "duplicate_complaint_id", name="uq_duplicate_pair"),
        Index("idx_dup_primary", "primary_complaint_id"),
        Index("idx_dup_duplicate", "duplicate_complaint_id"),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    primary_complaint_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False
    )
    duplicate_complaint_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False
    )
    similarity_score: Mapped[float] = mapped_column(Float, nullable=True)
    match_type: Mapped[str] = mapped_column(
        SAEnum(MatchType, values_callable=lambda x: [e.value for e in x]),
        default=MatchType.AUTO.value,
    )
    created_at: Mapped[str] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    # ── Relationships ──
    primary_complaint = relationship("Complaint", foreign_keys=[primary_complaint_id])
    duplicate_complaint = relationship("Complaint", foreign_keys=[duplicate_complaint_id])

    def __repr__(self):
        return f"<DuplicateLink {self.primary_complaint_id[:8]} ← {self.duplicate_complaint_id[:8]}>"


# --- notification.py ---
"""
Notification model — alerts pushed to users on complaint events.
"""
import uuid
import enum
from sqlalchemy import String, Boolean, Text, DateTime, Enum as SAEnum, ForeignKey, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.database import Base


class NotificationType(str, enum.Enum):
    SUBMITTED = "submitted"
    VERIFIED = "verified"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    REJECTED = "rejected"


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (
        Index("idx_notif_user", "user_id"),
        Index("idx_notif_unread", "user_id", "is_read"),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    complaint_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False
    )
    type: Mapped[str] = mapped_column(
        SAEnum(NotificationType, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
    )
    message: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[str] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    # ── Relationships ──
    user = relationship("User", back_populates="notifications")
    complaint = relationship("Complaint", back_populates="notifications")

    def __repr__(self):
        return f"<Notification {self.type} → User {self.user_id[:8]}>"


# --- user.py ---
"""
User model — citizens, admins, and department staff.
"""
import uuid
import enum
from sqlalchemy import String, Boolean, DateTime, Enum as SAEnum, ForeignKey, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.database import Base


class UserRole(str, enum.Enum):
    CITIZEN = "citizen"
    DEPARTMENT_STAFF = "department_staff"
    ADMIN = "admin"


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        Index("idx_users_role", "role"),
        Index("idx_users_department", "department_id"),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[str] = mapped_column(String(10), nullable=False)
    role: Mapped[str] = mapped_column(
        SAEnum(UserRole, values_callable=lambda x: [e.value for e in x]),
        default=UserRole.CITIZEN.value,
        nullable=False,
    )
    department_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("departments.id", ondelete="SET NULL"), nullable=True
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[str] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    updated_at: Mapped[str] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # ── Relationships ──
    complaints = relationship(
        "Complaint", back_populates="citizen", foreign_keys="Complaint.citizen_id"
    )
    assigned_complaints = relationship(
        "Complaint", back_populates="assigned_user", foreign_keys="Complaint.assigned_to"
    )
    notifications = relationship("Notification", back_populates="user")
    department = relationship("Department", back_populates="staff")

    def __repr__(self):
        return f"<User {self.email} ({self.role})>"

    @property
    def department_name(self):
        return self.department.name if self.department else None

