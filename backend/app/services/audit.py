from typing import Any

from fastapi import Request
from sqlalchemy.orm import Session

from app.models.audit_log import AdminAuditLog


def client_ip(request: Request | None) -> str | None:
    if request is None or request.client is None:
        return None
    return request.client.host


def record_admin_action(
    db: Session,
    *,
    actor_id: str | None,
    action: str,
    target_type: str | None = None,
    target_id: str | None = None,
    details: dict[str, Any] | None = None,
    request: Request | None = None,
) -> AdminAuditLog:
    """
    Add an audit entry to the session. The caller commits, so the entry is
    saved in the same transaction as the change it describes.
    """
    entry = AdminAuditLog(
        actor_id=actor_id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        details=details,
        ip_address=client_ip(request),
    )
    db.add(entry)
    return entry