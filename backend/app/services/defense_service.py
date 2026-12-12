from sqlalchemy.orm import Session

from app.db.models.defense_configuration import DefenseConfiguration
from app.db.models.user import User
from app.schemas.defense import DefenseConfigUpdate
from app.services.audit_service import record_audit_log

DEFAULT_DEFENSE_NAME = "default-sentry-policy"


def get_or_create_active_defense(db: Session) -> DefenseConfiguration:
    """Return the active defense configuration, creating a safe default if none exists."""
    config = (
        db.query(DefenseConfiguration)
        .filter(DefenseConfiguration.is_active.is_(True))
        .order_by(DefenseConfiguration.id.asc())
        .first()
    )
    if config is not None:
        return config

    config = DefenseConfiguration(
        name=DEFAULT_DEFENSE_NAME,
        feature_range_validation=False,
        adversarial_training_blend=False,
        anomaly_gate_threshold=0.70,
        untrusted_log_isolation=False,
        strict_evidence_id_verification=False,
        require_human_approval_for_containment=True,
        is_active=True,
    )
    db.add(config)
    db.commit()
    db.refresh(config)
    return config


def update_active_defense(
    db: Session,
    payload: DefenseConfigUpdate,
    actor: User,
) -> DefenseConfiguration:
    """Update the active defense configuration and record an audit log entry."""
    config = get_or_create_active_defense(db)
    for field, value in payload.model_dump().items():
        setattr(config, field, value)
    config.updated_by = actor.id

    db.add(config)
    db.commit()
    db.refresh(config)

    record_audit_log(
        db,
        user_id=actor.id,
        actor_email=actor.email,
        action="UPDATE_DEFENSE_CONFIG",
        target=config.name,
        outcome="Success",
        details=payload.model_dump(),
    )
    return config
