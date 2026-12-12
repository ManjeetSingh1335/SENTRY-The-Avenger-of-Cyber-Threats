from typing import Any

from sqlalchemy.orm import Session

from app.db.models.audit_log import AuditLog


def record_audit_log(
    db: Session,
    *,
    actor_email: str,
    action: str,
    target: str,
    outcome: str,
    user_id: int | None = None,
    details: dict[str, Any] | None = None,
) -> AuditLog:
    """Persist an immutable audit log entry inside the current DB session."""
    entry = AuditLog(
        user_id=user_id,
        actor_email=actor_email,
        action=action,
        target=target,
        outcome=outcome,
        details=details or {},
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry
