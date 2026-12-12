from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db, require_roles
from app.db.models.defense_configuration import DefenseConfiguration
from app.db.models.user import User, UserRole
from app.schemas.defense import DefenseConfigOut, DefenseConfigUpdate
from app.services.defense_service import (
    get_or_create_active_defense,
    update_active_defense,
)

router = APIRouter(prefix="/defenses", tags=["Defense Configuration"])


@router.get(
    "",
    response_model=DefenseConfigOut,
    summary="Get active ML & AI defense configuration",
)
def read_defense_config(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> DefenseConfiguration:
    """Return the active defense guardrail configuration from PostgreSQL."""
    return get_or_create_active_defense(db)


@router.put(
    "",
    response_model=DefenseConfigOut,
    summary="Update active defense configuration (Admin or Researcher)",
)
def save_defense_config(
    payload: DefenseConfigUpdate,
    db: Session = Depends(get_db),
    actor: User = Depends(require_roles(UserRole.ADMIN, UserRole.RESEARCHER)),
) -> DefenseConfiguration:
    """Persist updated defense guardrails and record an audit log entry."""
    return update_active_defense(db, payload, actor)
