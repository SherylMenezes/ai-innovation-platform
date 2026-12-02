from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.portal_auth import OrganizationResponse


# --- Organizations ----------------------------------------------------------


class OrganizationContact(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    email: Optional[str] = None
    is_active: bool


class AdminOrganizationResponse(OrganizationResponse):
    contacts: list[OrganizationContact] = []


class StatusChangeRequest(BaseModel):
    reason: Optional[str] = Field(None, max_length=2000)


# --- Users ------------------------------------------------------------------


class AdminUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    email: Optional[str] = None
    role: str
    is_active: bool
    is_verified: bool
    organization_id: Optional[str] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime


class UserStatusUpdate(BaseModel):
    is_active: bool


class UserRoleUpdate(BaseModel):
    # Must match app.models.user.UserRole.
    role: Literal["student", "mentor", "institute", "company", "admin"]


# --- Challenges -------------------------------------------------------------


class ChallengeApprovalUpdate(BaseModel):
    status: Literal["approved", "rejected"]
    feedback: Optional[str] = Field(None, max_length=2000)


# --- Dashboard --------------------------------------------------------------


class AdminStatsResponse(BaseModel):
    total_users: int
    active_users: int
    total_organizations: int
    approved_organizations: int
    pending_organizations: int
    total_challenges: int


# --- Audit log --------------------------------------------------------------


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    actor_id: Optional[str] = None
    action: str
    target_type: Optional[str] = None
    target_id: Optional[str] = None
    details: Optional[Any] = None
    ip_address: Optional[str] = None
    created_at: datetime
