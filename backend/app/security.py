"""
JWT/session and password security.

Access tokens are short-lived JWTs.
Refresh tokens are longer-lived JWTs used to silently renew sessions.

Passwords are never stored as plain text. They are hashed with bcrypt.
"""

import uuid
from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.organization import OrganizationStatus
from app.models.user import User, UserRole


oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/auth/login",
    auto_error=False,
)


pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto",
)


ROLE_PERMISSIONS: dict[str, list[str]] = {
    "student": [
        "project:view",
        "project:submit",
        "leaderboard:view",
    ],
    "mentor": [
        "project:view",
        "project:review",
        "leaderboard:view",
        "student:feedback",
    ],
    "institute": [
        "project:view",
        "leaderboard:view",
        "student:manage",
        "cohort:manage",
        "student:feedback",
    ],
    "company": [
        "challenge:create",
        "challenge:manage",
        "talent:view",
        "leaderboard:view",
    ],
    "admin": [
        "project:view",
        "project:review",
        "project:manage",
        "leaderboard:view",
        "user:manage",
        "student:feedback",
        "organization:approve",
        "challenge:approve",
        "audit:view",
    ],
}

# Roles whose access depends on their organization being approved.
ORGANIZATION_ROLES = {UserRole.INSTITUTE.value, UserRole.COMPANY.value}

_ORG_STATUS_MESSAGES = {
    OrganizationStatus.PENDING.value: (
        "Your organization is awaiting approval by the platform team."
    ),
    OrganizationStatus.REJECTED.value: (
        "Your organization's application was not approved."
    ),
    OrganizationStatus.SUSPENDED.value: (
        "Your organization's access has been suspended."
    ),
}


def hash_password(password: str) -> str:
    """
    Hash a user's password using bcrypt.
    """
    return pwd_context.hash(password)


def verify_password(password: str, hashed_password: str | None) -> bool:
    """
    Verify a plain password against its bcrypt hash.
    """
    if not hashed_password:
        return False

    try:
        return pwd_context.verify(password, hashed_password)
    except ValueError:
        return False


def get_permissions(role: str) -> list[str]:
    return ROLE_PERMISSIONS.get(role, [])


def _create_token(
    subject: str,
    expires_delta: timedelta,
    token_type: str,
) -> str:
    now = datetime.now(timezone.utc)

    payload = {
        "sub": subject,
        "type": token_type,
        "iat": now,
        "exp": now + expires_delta,
        "jti": str(uuid.uuid4()),
    }

    return jwt.encode(
        payload,
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )


def create_access_token(user_id: str) -> str:
    return _create_token(
        user_id,
        timedelta(minutes=settings.access_token_expire_minutes),
        "access",
    )


def create_refresh_token(user_id: str) -> str:
    return _create_token(
        user_id,
        timedelta(days=settings.refresh_token_expire_days),
        "refresh",
    )


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
    except JWTError:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Invalid or expired token.",
        )


def ensure_account_active(user: User) -> None:
    """
    Raise 403 if the account may not use the platform right now:
    deactivated by an admin, or an institute/company account whose
    organization is not (or no longer) approved.

    Called at login, at token refresh and on every authenticated request,
    so suspending an organization takes effect immediately.
    """
    if not user.is_active:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "This account has been deactivated.",
        )

    if user.role in ORGANIZATION_ROLES:
        org = user.organization

        if org is None:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                "This account is not linked to an organization.",
            )

        if org.status != OrganizationStatus.APPROVED.value:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                _ORG_STATUS_MESSAGES.get(
                    org.status,
                    "Your organization cannot sign in right now.",
                ),
            )


def get_current_user(
    token: str | None = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    if token is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Missing bearer token.",
        )

    payload = decode_token(token)

    if payload.get("type") != "access":
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Expected an access token.",
        )

    user_id = payload.get("sub")

    if not user_id:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Invalid access token.",
        )

    user = db.get(User, user_id)

    if user is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "User not found.",
        )

    if not user.is_verified:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "User email is not verified.",
        )

    ensure_account_active(user)

    return user


def require_role(*roles: str):
    def dependency(
        current_user: User = Depends(get_current_user),
    ) -> User:
        if current_user.role not in roles:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                "Insufficient permissions.",
            )

        return current_user

    return dependency


def require_permission(*permissions: str):
    """Allow the request only if the user's role grants every permission."""

    def dependency(
        current_user: User = Depends(get_current_user),
    ) -> User:
        granted = set(get_permissions(current_user.role))

        if not set(permissions) <= granted:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                "Insufficient permissions.",
            )

        return current_user

    return dependency