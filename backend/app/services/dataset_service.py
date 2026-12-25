from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models.dataset import Dataset
from app.db.models.network_flow import NetworkFlow
from app.db.models.user import User
from app.ml.preprocessing import ingest_named_dataset
from app.services.audit_service import record_audit_log


def ingest_and_persist_dataset(
    db: Session,
    *,
    dataset_key: str,
    max_rows: int | None = None,
    actor: User | None = None,
    data_dir: Path | None = None,
    artifacts_dir: Path | None = None,
) -> Dataset:
    """Run leakage-free preprocessing and persist dataset provenance + sample flows."""
    resolved_data = data_dir or settings.resolved_data_dir
    resolved_artifacts = artifacts_dir or settings.resolved_artifacts_dir

    result = ingest_named_dataset(
        dataset_key,
        data_dir=resolved_data,
        artifacts_dir=resolved_artifacts,
        max_rows=max_rows,
        random_state=settings.ML_RANDOM_SEED,
    )

    dataset = db.query(Dataset).filter(Dataset.name == result.display_name).first()
    if dataset is None:
        dataset = Dataset(
            name=result.display_name,
            source_type=result.source_type,
            file_path=result.raw_file_path,
            record_count=result.record_count,
            feature_count=result.feature_count,
            provenance_hash=result.provenance_hash,
            split_config=result.split_config,
            leakage_verified=result.leakage_verified,
        )
        db.add(dataset)
        db.commit()
        db.refresh(dataset)
    else:
        dataset.source_type = result.source_type
        dataset.file_path = result.raw_file_path
        dataset.record_count = result.record_count
        dataset.feature_count = result.feature_count
        dataset.provenance_hash = result.provenance_hash
        dataset.split_config = result.split_config
        dataset.leakage_verified = result.leakage_verified
        db.add(dataset)
        db.commit()
        db.refresh(dataset)

    # Replace representative sample flows for this dataset idempotently.
    db.query(NetworkFlow).filter(NetworkFlow.dataset_id == dataset.id).delete()
    now = datetime.now(timezone.utc)
    flow_rows = [
        NetworkFlow(
            dataset_id=dataset.id,
            src_ip=item["src_ip"],
            dst_ip=item["dst_ip"],
            src_port=item["src_port"],
            dst_port=item["dst_port"],
            protocol=item["protocol"],
            split_partition=item["split_partition"],
            ground_truth_label=item["ground_truth_label"],
            flow_timestamp=now,
            features=item["features"],
        )
        for item in result.sample_flows
    ]
    if flow_rows:
        db.add_all(flow_rows)
        db.commit()

    record_audit_log(
        db,
        user_id=actor.id if actor else None,
        actor_email=actor.email if actor else "cli@sentry.local",
        action="INGEST_DATASET",
        target=dataset.name,
        outcome="Success",
        details={
            "record_count": dataset.record_count,
            "feature_count": dataset.feature_count,
            "leakage_verified": dataset.leakage_verified,
            "provenance_hash": dataset.provenance_hash,
        },
    )
    return dataset


def list_dataset_flows(
    db: Session,
    *,
    dataset_id: int,
    split_partition: str | None = None,
    limit: int = 50,
    offset: int = 0,
) -> list[NetworkFlow]:
    query = db.query(NetworkFlow).filter(NetworkFlow.dataset_id == dataset_id)
    if split_partition:
        query = query.filter(NetworkFlow.split_partition == split_partition)
    return query.order_by(NetworkFlow.id.asc()).offset(offset).limit(limit).all()
