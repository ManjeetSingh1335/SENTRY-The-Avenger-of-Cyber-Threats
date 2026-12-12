from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.dependencies import get_db
from app.db.models.alert import Alert
from app.db.models.dataset import Dataset
from app.db.models.experiment import Experiment
from app.schemas.common import HealthResponse, SystemSummaryOut
from app.services.defense_service import get_or_create_active_defense

router = APIRouter()


def _check_database(db: Session) -> str:
    try:
        db.execute(text("SELECT 1"))
        return "connected"
    except Exception:
        return "unavailable"


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Service & database health check",
    tags=["System"],
)
def health_check(db: Session = Depends(get_db)) -> HealthResponse:
    """Verify FastAPI responsiveness and PostgreSQL connectivity."""
    db_status = _check_database(db)
    if db_status != "connected":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection unavailable.",
        )
    return HealthResponse(
        status="ok",
        app=settings.APP_NAME,
        version=settings.APP_VERSION,
        database=db_status,
    )


@router.get(
    "/system/summary",
    response_model=SystemSummaryOut,
    summary="Get high-level SOC summary counts",
    tags=["System"],
)
def system_summary(db: Session = Depends(get_db)) -> SystemSummaryOut:
    """Return live PostgreSQL counts for alerts, experiments, datasets, and active guardrails."""
    total_alerts = db.query(Alert).count()
    open_alerts = db.query(Alert).filter(Alert.status == "Open").count()
    tracked_experiments = db.query(Experiment).count()
    datasets_count = db.query(Dataset).count()

    defense = get_or_create_active_defense(db)
    guardrail_flags = [
        defense.feature_range_validation,
        defense.adversarial_training_blend,
        defense.untrusted_log_isolation,
        defense.strict_evidence_id_verification,
        defense.require_human_approval_for_containment,
    ]
    return SystemSummaryOut(
        open_alerts=open_alerts,
        total_alerts=total_alerts,
        tracked_experiments=tracked_experiments,
        active_guardrails=sum(1 for flag in guardrail_flags if flag),
        total_guardrails=len(guardrail_flags),
        datasets_count=datasets_count,
    )
