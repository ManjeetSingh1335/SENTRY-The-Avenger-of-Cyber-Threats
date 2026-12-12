from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db
from app.db.models.alert import Alert
from app.db.models.dataset import Dataset
from app.db.models.experiment import Experiment
from app.db.models.user import User
from app.schemas.common import (
    AlertSummaryOut,
    DatasetSummaryOut,
    ExperimentSummaryOut,
)

router = APIRouter(tags=["Core Resources"])


@router.get(
    "/alerts",
    response_model=list[AlertSummaryOut],
    summary="List security alerts from PostgreSQL",
)
def list_alerts(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Alert]:
    """Return correlated security alerts stored in PostgreSQL."""
    return (
        db.query(Alert)
        .order_by(Alert.created_at.desc(), Alert.id.desc())
        .limit(limit)
        .all()
    )


@router.get(
    "/datasets",
    response_model=list[DatasetSummaryOut],
    summary="List registered datasets",
)
def list_datasets(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Dataset]:
    """Return ingested datasets and provenance metadata from PostgreSQL."""
    return db.query(Dataset).order_by(Dataset.id.desc()).all()


@router.get(
    "/experiments",
    response_model=list[ExperimentSummaryOut],
    summary="List tracked ML & AI experiments",
)
def list_experiments(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Experiment]:
    """Return tracked adversarial and robustness experiments from PostgreSQL."""
    return db.query(Experiment).order_by(Experiment.id.desc()).all()
