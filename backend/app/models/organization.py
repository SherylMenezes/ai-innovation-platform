import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class OrganizationType(str, enum.Enum):
    INSTITUTE = "institute"  # schools, colleges, incubators
    COMPANY = "company"


class OrganizationStatus(str, enum.Enum):
    PENDING = "pending"      # signed up, waiting for a platform admin
    APPROVED = "approved"    # can log in and use its panel
    REJECTED = "rejected"    # application turned down
    SUSPENDED = "suspended"  # was approved, access later revoked


class Organization(Base):
    __tablename__ = "organizations"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    type: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    website: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        default=OrganizationStatus.PENDING.value,
        index=True,
    )
    # Reason shown to the organization when rejected/suspended.
    status_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )