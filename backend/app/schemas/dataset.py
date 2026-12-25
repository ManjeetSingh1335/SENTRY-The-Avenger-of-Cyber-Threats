from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class DatasetIngestRequest(BaseModel):
    dataset_key: Literal["unsw_nb15", "cicids2017"]
    max_rows: int | None = Field(
        default=None,
        ge=100,
        le=3_000_000,
        description="Optional stratified row cap for rapid experimentation.",
    )


class DatasetDetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    source_type: str
    file_path: str
    record_count: int
    feature_count: int
    provenance_hash: str | None
    split_config: dict[str, Any]
    leakage_verified: bool
    created_at: datetime
    updated_at: datetime


class NetworkFlowOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    dataset_id: int | None
    src_ip: str
    dst_ip: str
    src_port: int
    dst_port: int
    protocol: str
    split_partition: str | None
    ground_truth_label: str | None
    flow_timestamp: datetime
    features: dict[str, Any]
