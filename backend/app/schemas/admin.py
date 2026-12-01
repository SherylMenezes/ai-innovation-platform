from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict


class UserAdminResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    email: Optional[str] = None
    role: str
    academic_tier: str
    institution_name: Optional[str] = None
    is_verified: bool
    created_at: datetime


class UserRoleUpdate(BaseModel):
    role: str


class UserStatusUpdate(BaseModel):
    is_active: bool


class OrganizationVerifyUpdate(BaseModel):
    is_verified: bool


class ChallengeApprovalUpdate(BaseModel):
    status: str  # "approved" or "rejected"
    feedback: Optional[str] = None


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    actor_id: Optional[str] = None
    action: str
    target_type: Optional[str] = None
    target_id: Optional[str] = None
    details: Optional[str] = None
    created_at: datetime


class AdminStatsResponse(BaseModel):
    total_users: int
    active_users: int
    total_institutions: int
    verified_institutions: int
    pending_challenges: int
    total_challenges: int