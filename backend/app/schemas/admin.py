from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.portal_auth import OrganizationResponse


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


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    actor_id: Optional[str] = None
    action: str
    target_type: Optional[str] = None
    target_id: Optional[str] = None
    details: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    created_at: datetime