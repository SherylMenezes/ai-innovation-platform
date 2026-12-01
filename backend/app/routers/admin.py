"""
Platform-admin API: approve institutes and companies, manage users,
read the audit log. Every write is recorded in admin_audit_logs.
"""

from collections import defaultdict
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.audit_log import AdminAuditLog
from app.models.organization import Organization, OrganizationStatus
from app.models.user import User, UserRole
from app.schemas.admin import (
    AdminOrganizationResponse,
    AdminUserResponse,
    AuditLogResponse,
    OrganizationContact,
    StatusChangeRequest,
)
from app.schemas.portal_auth import OrganizationResponse
from app.security import require_role
from app.services.audit import record_admin_action


require_admin = require_role(UserRole.ADMIN.value)

router = APIRouter(
    prefix="/api/admin",
    tags=["admin"],
    dependencies=[Depends(require_admin)],
)


# --------------------------------------------------------------------------
# Organizations
# --------------------------------------------------------------------------


def _with_contacts(
    db: Session,
    orgs: list[Organization],
) -> list[AdminOrganizationResponse]:
    contacts: dict[str, list[OrganizationContact]] = defaultdict(list)
    ids = [org.id for org in orgs]

    if ids:
        members = db.execute(
            select(User).where(User.organization_id.in_(ids))
        ).scalars()
        for member in members:
            contacts[member.organization_id].append(
                OrganizationContact.model_validate(member)
            )

    return [
        AdminOrganizationResponse(
            **OrganizationResponse.model_validate(org).model_dump(),
            contacts=contacts[org.id],
        )
        for org in orgs
    ]


def _get_org(db: Session, org_id: str) -> Organization:
    org = db.get(Organization, org_id)
    if org is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Organization not found.")
    return org


def _change_status(
    db: Session,
    org: Organization,
    *,
    new_status: OrganizationStatus,
    allowed_from: set[OrganizationStatus],
    reason: Optional[str],
    action: str,
    admin: User,
    request: Request,
) -> AdminOrganizationResponse:
    if org.status not in {s.value for s in allowed_from}:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"Cannot change an organization from '{org.status}' to "
            f"'{new_status.value}'.",
        )

    previous = org.status
    org.status = new_status.value
    org.status_reason = reason.strip() if reason else None
    org.reviewed_at = datetime.now(timezone.utc)

    record_admin_action(
        db,
        actor_id=admin.id,
        action=action,
        target_type="organization",
        target_id=org.id,
        details={
            "name": org.name,
            "type": org.type,
            "from": previous,
            "to": new_status.value,
            "reason": org.status_reason,
        },
        request=request,
    )
    db.commit()
    db.refresh(org)

    return _with_contacts(db, [org])[0]


@router.get("/organizations", response_model=list[AdminOrganizationResponse])
def list_organizations(
    status_filter: Optional[OrganizationStatus] = Query(None, alias="status"),
    type_filter: Optional[str] = Query(None, alias="type", pattern="^(institute|company)$"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    query = select(Organization).order_by(Organization.created_at.desc())

    if status_filter is not None:
        query = query.where(Organization.status == status_filter.value)
    if type_filter is not None:
        query = query.where(Organization.type == type_filter)

    orgs = list(db.execute(query.limit(limit).offset(offset)).scalars())
    return _with_contacts(db, orgs)


@router.post(
    "/organizations/{org_id}/approve",
    response_model=AdminOrganizationResponse,
)
def approve_organization(
    org_id: str,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return _change_status(
        db,
        _get_org(db, org_id),
        new_status=OrganizationStatus.APPROVED,
        allowed_from={
            OrganizationStatus.PENDING,
            OrganizationStatus.REJECTED,
            OrganizationStatus.SUSPENDED,
        },
        reason=None,
        action="organization.approve",
        admin=admin,
        request=request,
    )


@router.post(
    "/organizations/{org_id}/reject",
    response_model=AdminOrganizationResponse,
)
def reject_organization(
    org_id: str,
    body: StatusChangeRequest,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return _change_status(
        db,
        _get_org(db, org_id),
        new_status=OrganizationStatus.REJECTED,
        allowed_from={OrganizationStatus.PENDING},
        reason=body.reason,
        action="organization.reject",
        admin=admin,
        request=request,
    )


@router.post(
    "/organizations/{org_id}/suspend",
    response_model=AdminOrganizationResponse,
)
def suspend_organization(
    org_id: str,
    body: StatusChangeRequest,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return _change_status(
        db,
        _get_org(db, org_id),
        new_status=OrganizationStatus.SUSPENDED,
        allowed_from={OrganizationStatus.APPROVED},
        reason=body.reason,
        action="organization.suspend",
        admin=admin,
        request=request,
    )


# --------------------------------------------------------------------------
# Users
# --------------------------------------------------------------------------


@router.get("/users", response_model=list[AdminUserResponse])
def list_users(
    role: Optional[UserRole] = None,
    q: Optional[str] = Query(None, max_length=255, description="Name or email contains"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    query = select(User).order_by(User.created_at.desc())

    if role is not None:
        query = query.where(User.role == role.value)
    if q:
        like = f"%{q.strip()}%"
        query = query.where(or_(User.name.ilike(like), User.email.ilike(like)))

    return list(db.execute(query.limit(limit).offset(offset)).scalars())


def _set_user_active(
    db: Session,
    user_id: str,
    active: bool,
    admin: User,
    request: Request,
) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found.")

    if user.id == admin.id and not active:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "You cannot deactivate your own account.",
        )

    previous = user.is_active
    user.is_active = active

    record_admin_action(
        db,
        actor_id=admin.id,
        action="user.activate" if active else "user.deactivate",
        target_type="user",
        target_id=user.id,
        details={"email": user.email, "role": user.role, "from": previous, "to": active},
        request=request,
    )
    db.commit()
    db.refresh(user)
    return user


@router.post("/users/{user_id}/deactivate", response_model=AdminUserResponse)
def deactivate_user(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return _set_user_active(db, user_id, False, admin, request)


@router.post("/users/{user_id}/activate", response_model=AdminUserResponse)
def activate_user(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return _set_user_active(db, user_id, True, admin, request)


# --------------------------------------------------------------------------
# Audit log
# --------------------------------------------------------------------------


@router.get("/audit-logs", response_model=list[AuditLogResponse])
def list_audit_logs(
    action: Optional[str] = Query(None, max_length=64),
    actor_id: Optional[str] = Query(None, max_length=36),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    query = select(AdminAuditLog).order_by(AdminAuditLog.created_at.desc())

    if action:
        query = query.where(AdminAuditLog.action == action)
    if actor_id:
        query = query.where(AdminAuditLog.actor_id == actor_id)

    return list(db.execute(query.limit(limit).offset(offset)).scalars())