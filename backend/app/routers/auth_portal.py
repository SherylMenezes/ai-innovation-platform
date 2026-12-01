"""
Sign-up and login for the institute, company and platform-admin portals.

  POST /api/auth/institute/register   -> creates a PENDING institute
  POST /api/auth/company/register     -> creates a PENDING company
  POST /api/auth/institute/login
  POST /api/auth/company/login
  POST /api/auth/admin/login          (there is no admin sign-up; see
                                       scripts/create_admin.py)
  GET  /api/auth/portal/me            -> current portal user

Token refresh reuses the existing POST /api/auth/refresh.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.organization import (
    Organization,
    OrganizationStatus,
    OrganizationType,
)
from app.models.otp import OtpChannel, OtpPurpose
from app.models.user import User, UserRole
from app.schemas.portal_auth import (
    OrganizationRegisterRequest,
    OrganizationRegisterResponse,
    OrganizationResponse,
    PortalLoginRequest,
    PortalTokenResponse,
    PortalUserResponse,
)
from app.security import (
    create_access_token,
    create_refresh_token,
    ensure_account_active,
    get_current_user,
    get_permissions,
    hash_password,
    verify_password,
)
from app.services import otp_service
from app.services.audit import record_admin_action


router = APIRouter(
    prefix="/api/auth",
    tags=["portal-auth"],
)

PORTAL_ROLES = {
    UserRole.INSTITUTE.value,
    UserRole.COMPANY.value,
    UserRole.ADMIN.value,
}

INVALID_CREDENTIALS = "Invalid email or password."

# Checked against when the email doesn't exist, so a wrong email takes as
# long as a wrong password and can't be used to discover accounts.
_DUMMY_HASH = hash_password("timing-equaliser-not-a-real-password")


def _normalise_email(email: str) -> str:
    return email.strip().lower()


def to_portal_user(user: User) -> PortalUserResponse:
    return PortalUserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        permissions=get_permissions(user.role),
        organization=(
            OrganizationResponse.model_validate(user.organization)
            if user.organization
            else None
        ),
    )


# --------------------------------------------------------------------------
# Sign-up (institute / company)
# --------------------------------------------------------------------------


def _register_organization(
    payload: OrganizationRegisterRequest,
    org_type: OrganizationType,
    db: Session,
) -> OrganizationRegisterResponse:
    email = _normalise_email(payload.email)

    existing = db.execute(
        select(User).where(User.email == email)
    ).scalar_one_or_none()

    if existing is not None:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Email is already registered.",
        )

    try:
        otp_service.verify_otp(
            db,
            email,
            OtpChannel.email,
            OtpPurpose.registration,
            payload.code,
            consume=True,
            commit=False,
        )
    except (
        otp_service.OtpInvalidError,
        otp_service.OtpExpiredError,
        otp_service.OtpMaxAttemptsError,
    ) as exc:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            str(exc),
        )

    org = Organization(
        type=org_type.value,
        name=payload.organization_name.strip(),
        website=payload.website.strip() if payload.website else None,
        status=OrganizationStatus.PENDING.value,
    )
    db.add(org)
    db.flush()

    user = User(
        name=payload.contact_name.strip(),
        email=email,
        phone=None,
        role=org_type.value,  # "institute" or "company"
        organization_id=org.id,
        is_verified=True,  # email proven by the OTP above
        is_active=True,
        hashed_password=hash_password(payload.password),
    )
    db.add(user)

    try:
        db.commit()
    except IntegrityError:
        # Two sign-ups with the same email raced each other.
        db.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Email is already registered.",
        )

    db.refresh(org)

    label = "institute" if org_type == OrganizationType.INSTITUTE else "company"

    return OrganizationRegisterResponse(
        message=(
            f"Thanks for signing up. Your {label} will be reviewed by the "
            "platform team; you can log in once it is approved."
        ),
        organization=OrganizationResponse.model_validate(org),
    )


@router.post(
    "/institute/register",
    response_model=OrganizationRegisterResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_institute(
    payload: OrganizationRegisterRequest,
    db: Session = Depends(get_db),
):
    return _register_organization(payload, OrganizationType.INSTITUTE, db)


@router.post(
    "/company/register",
    response_model=OrganizationRegisterResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_company(
    payload: OrganizationRegisterRequest,
    db: Session = Depends(get_db),
):
    return _register_organization(payload, OrganizationType.COMPANY, db)


# --------------------------------------------------------------------------
# Login
# --------------------------------------------------------------------------


def _portal_login(
    payload: PortalLoginRequest,
    role: UserRole,
    request: Request,
    db: Session,
) -> PortalTokenResponse:
    email = _normalise_email(payload.email)

    user = db.execute(
        select(User).where(User.email == email)
    ).scalar_one_or_none()

    password_ok = verify_password(
        payload.password,
        user.hashed_password if user is not None else _DUMMY_HASH,
    )

    # A wrong email, wrong password or an account of a different kind all
    # get the same answer, so this endpoint doesn't reveal which accounts
    # exist or what role they have.
    if user is None or not password_ok or user.role != role.value:
        if (
            role == UserRole.ADMIN
            and user is not None
            and user.role == UserRole.ADMIN.value
        ):
            record_admin_action(
                db,
                actor_id=user.id,
                action="admin.login_failed",
                target_type="user",
                target_id=user.id,
                request=request,
            )
            db.commit()

        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            INVALID_CREDENTIALS,
        )

    # Only reached with the correct password, so these messages are safe.
    if not user.is_verified:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Please verify your email before logging in.",
        )

    ensure_account_active(user)

    user.last_login_at = datetime.now(timezone.utc)

    if role == UserRole.ADMIN:
        record_admin_action(
            db,
            actor_id=user.id,
            action="admin.login",
            target_type="user",
            target_id=user.id,
            request=request,
        )

    db.commit()
    db.refresh(user)

    return PortalTokenResponse(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
        user=to_portal_user(user),
    )


@router.post("/institute/login", response_model=PortalTokenResponse)
def institute_login(
    payload: PortalLoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    return _portal_login(payload, UserRole.INSTITUTE, request, db)


@router.post("/company/login", response_model=PortalTokenResponse)
def company_login(
    payload: PortalLoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    return _portal_login(payload, UserRole.COMPANY, request, db)


@router.post("/admin/login", response_model=PortalTokenResponse)
def admin_login(
    payload: PortalLoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    return _portal_login(payload, UserRole.ADMIN, request, db)


# --------------------------------------------------------------------------
# Session restore
# --------------------------------------------------------------------------


@router.get("/portal/me", response_model=PortalUserResponse)
def portal_me(current_user: User = Depends(get_current_user)):
    if current_user.role not in PORTAL_ROLES:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Not a portal account.",
        )
    return to_portal_user(current_user)