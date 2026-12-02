"""
Compatibility wrapper kept from main's admin work. New code should call
app.services.audit.record_admin_action directly; both write to the same
admin_audit_logs table.
"""

from typing import Any

from sqlalchemy.orm import Session

from app.models.audit_log import AdminAuditLog
from app.services.audit import record_admin_action


def log_action(
    db: Session,
    actor_id: str,
    action: str,
    target_type: str | None = None,
    target_id: str | None = None,
    details: str | dict[str, Any] | None = None,
) -> AdminAuditLog:
    """Record an admin action and commit it straight away."""
    if isinstance(details, str):
        details = {"note": details}

    entry = record_admin_action(
        db,
        actor_id=actor_id,
        action=action,
        target_type=target_type,
        target_id=str(target_id) if target_id is not None else None,
        details=details,
    )
    db.commit()
    return entry
