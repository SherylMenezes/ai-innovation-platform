from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.user import User
from app.models.institution import Institution
from app.models.challenge import Challenge
from app.models.audit_log import AuditLog
from app.models.notification import Notification
from app.schemas.admin import (
    AdminStatsResponse,
    AuditLogResponse,
    ChallengeApprovalUpdate,
    OrganizationVerifyUpdate,
    UserAdminResponse,
    UserRoleUpdate,
    UserStatusUpdate,
)
from app.security import require_role
from app.services.audit_service import log_action

router = APIRouter(
    prefix="/api/admin",
    tags=["admin"],
)

admin_guard = require_role("admin")


@router.get("/stats", response_model=AdminStatsResponse)
def get_admin_stats(
    admin_user: User = Depends(admin_guard),
    db: Session = Depends(get_db),
):
    total_users = db.query(func.count(User.id)).scalar() or 0
    active_users = db.query(func.count(User.id)).filter(getattr(User, "is_active", True) == True).scalar() or 0
    total_inst = db.query(func.count(Institution.id)).scalar() or 0
    verified_inst = db.query(func.count(Institution.id)).filter(Institution.is_verified == True).scalar() or 0
    
    pending_challenges = 0
    total_challenges = db.query(func.count(Challenge.id)).scalar() or 0
    if hasattr(Challenge, "status"):
        pending_challenges = db.query(func.count(Challenge.id)).filter(Challenge.status == "pending").scalar() or 0

    return AdminStatsResponse(
        total_users=total_users,
        active_users=active_users,
        total_institutions=total_inst,
        verified_institutions=verified_inst,
        pending_challenges=pending_challenges,
        total_challenges=total_challenges,
    )


@router.get("/users", response_model=List[UserAdminResponse])
def list_users(
    role: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    admin_user: User = Depends(admin_guard),
    db: Session = Depends(get_db),
):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    if search:
        term = f"%{search}%"
        query = query.filter(User.name.ilike(term) | User.email.ilike(term))
    return query.order_by(User.created_at.desc()).all()


@router.patch("/users/{user_id}/status", response_model=UserAdminResponse)
def toggle_user_status(
    user_id: str,
    payload: UserStatusUpdate,
    admin_user: User = Depends(admin_guard),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if hasattr(user, "is_active"):
        user.is_active = payload.is_active
    db.commit()
    db.refresh(user)

    log_action(
        db,
        actor_id=admin_user.id,
        action="USER_STATUS_CHANGE",
        target_type="user",
        target_id=user_id,
        details=f"Active status updated to {payload.is_active}",
    )
    return user


@router.patch("/users/{user_id}/role", response_model=UserAdminResponse)
def change_user_role(
    user_id: str,
    payload: UserRoleUpdate,
    admin_user: User = Depends(admin_guard),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    old_role = user.role
    user.role = payload.role
    db.commit()
    db.refresh(user)

    log_action(
        db,
        actor_id=admin_user.id,
        action="USER_ROLE_CHANGE",
        target_type="user",
        target_id=user_id,
        details=f"Role changed from {old_role} to {payload.role}",
    )
    return user


@router.patch("/organizations/{org_id}/verify")
def verify_organization(
    org_id: int,
    payload: OrganizationVerifyUpdate,
    admin_user: User = Depends(admin_guard),
    db: Session = Depends(get_db),
):
    org = db.get(Institution, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    
    org.is_verified = payload.is_verified
    db.commit()

    log_action(
        db,
        actor_id=admin_user.id,
        action="ORG_VERIFY",
        target_type="organization",
        target_id=str(org_id),
        details=f"Verification status set to {payload.is_verified}",
    )
    return {"message": "Organization verification updated", "is_verified": org.is_verified}


@router.patch("/challenges/{challenge_id}/approve")
def approve_or_reject_challenge(
    challenge_id: int,
    payload: ChallengeApprovalUpdate,
    admin_user: User = Depends(admin_guard),
    db: Session = Depends(get_db),
):
    challenge = db.get(Challenge, challenge_id)
    if not challenge:
        raise HTTPException(status_code=404, detail="Challenge not found")

    if hasattr(challenge, "status"):
        challenge.status = payload.status
    db.commit()

    log_action(
        db,
        actor_id=admin_user.id,
        action="CHALLENGE_APPROVAL",
        target_type="challenge",
        target_id=str(challenge_id),
        details=f"Challenge set to '{payload.status}'. Feedback: {payload.feedback or 'None'}",
    )

    if challenge.created_by_id:
        notif = Notification(
            user_id=challenge.created_by_id,
            title=f"Challenge {payload.status.capitalize()}",
            message=f"Your challenge '{challenge.title}' was {payload.status} by an admin.",
            notification_type="challenge_approval",
        )
        db.add(notif)
        db.commit()

    return {"message": f"Challenge {payload.status} successfully"}


@router.get("/audit-logs", response_model=List[AuditLogResponse])
def list_audit_logs(
    admin_user: User = Depends(admin_guard),
    db: Session = Depends(get_db),
):
    return db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(100).all()