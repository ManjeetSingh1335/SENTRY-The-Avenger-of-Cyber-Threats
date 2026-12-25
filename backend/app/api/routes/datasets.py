from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db, require_roles
from app.db.models.dataset import Dataset
from app.db.models.network_flow import NetworkFlow
from app.db.models.user import User, UserRole
from app.schemas.dataset import (
    DatasetDetailOut,
    DatasetIngestRequest,
    NetworkFlowOut,
)
from app.services.dataset_service import (
    ingest_and_persist_dataset,
    list_dataset_flows,
)

router = APIRouter(prefix="/datasets", tags=["Datasets"])


@router.get(
    "",
    response_model=list[DatasetDetailOut],
    summary="List registered datasets and preprocessing metadata",
)
def list_datasets(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Dataset]:
    """Return ingested datasets and leakage-verification metadata from PostgreSQL."""
    return db.query(Dataset).order_by(Dataset.id.desc()).all()


@router.get(
    "/{dataset_id}",
    response_model=DatasetDetailOut,
    summary="Get dataset provenance and split breakdown",
)
def get_dataset(
    dataset_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Dataset:
    """Return detailed provenance, feature schema, and class breakdown for one dataset."""
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if dataset is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found.",
        )
    return dataset


@router.get(
    "/{dataset_id}/flows",
    response_model=list[NetworkFlowOut],
    summary="List representative normalized flows for a dataset",
)
def get_dataset_flows(
    dataset_id: int,
    split_partition: str | None = Query(default=None),
    limit: int = Query(default=25, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[NetworkFlow]:
    """Return sample persisted network flows filtered optionally by train/val/test."""
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if dataset is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found.",
        )
    return list_dataset_flows(
        db,
        dataset_id=dataset_id,
        split_partition=split_partition,
        limit=limit,
        offset=offset,
    )


@router.post(
    "/ingest",
    response_model=DatasetDetailOut,
    status_code=status.HTTP_201_CREATED,
    summary="Ingest and preprocess a raw dataset (Admin or Researcher)",
)
def ingest_dataset(
    payload: DatasetIngestRequest,
    db: Session = Depends(get_db),
    actor: User = Depends(require_roles(UserRole.ADMIN, UserRole.RESEARCHER)),
) -> Dataset:
    """Load, clean, deduplicate, split without leakage, fit train scalers, and persist."""
    try:
        return ingest_and_persist_dataset(
            db,
            dataset_key=payload.dataset_key,
            max_rows=payload.max_rows,
            actor=actor,
        )
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
