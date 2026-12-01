import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.organization import Organization


class AcademicTier(str, enum.Enum):
    GRADE_8_10 = "Grade 8-10"
    GRADE_11_12 = "Grade 11-12"
    GRADUATE = "Graduate"
    PROFESSIONAL = "Professional"


class UserRole(str, enum.Enum):
    STUDENT = "student"
    MENTOR = "mentor"
    INSTITUTE = "institute"  # staff account of a school / college / incubator
    COMPANY = "company"      # staff account of a company
    ADMIN = "admin"          # platform admin (no public sign-up)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(32), unique=True, nullable=True)
    role: Mapped[str] = mapped_column(String(32), nullable=False, default=UserRole.STUDENT.value)
    academic_tier: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default=AcademicTier.GRADUATE.value,
    )
    institution_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    hashed_password: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    # --- New: portal accounts -------------------------------------------
    # Set for institute / company users; NULL for students, mentors, admins.
    organization_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    # Admins can deactivate any account without deleting it.
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    organization: Mapped[Organization | None] = relationship(lazy="joined")