from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class OrganizationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    type: str
    name: str
    website: Optional[str] = None
    status: str
    status_reason: Optional[str] = None
    created_at: datetime
    reviewed_at: Optional[datetime] = None


class OrganizationRegisterRequest(BaseModel):
    """Sign-up for an institute or a company. The email must first receive
    a registration OTP via POST /api/auth/otp/generate."""

    organization_name: str = Field(..., min_length=2, max_length=255)
    website: Optional[str] = Field(None, max_length=255)
    contact_name: str = Field(..., min_length=2, max_length=255)
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    code: str = Field(..., min_length=4, max_length=10)


class OrganizationRegisterResponse(BaseModel):
    message: str
    organization: OrganizationResponse


class PortalLoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class PortalUserResponse(BaseModel):
    id: str
    name: str
    email: Optional[str] = None
    role: str
    permissions: list[str]
    organization: Optional[OrganizationResponse] = None


class PortalTokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: PortalUserResponse