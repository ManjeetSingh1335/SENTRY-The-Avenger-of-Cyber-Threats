from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    status: str
    app: str
    version: str
    database: str


class SystemSummaryOut(BaseModel):
    open_alerts: int
    total_alerts: int
    tracked_experiments: int
    active_guardrails: int
    total_guardrails: int
    datasets_count: int


class AlertSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    alert_code: str
    host: str
    src_ip: str
    dst_ip: str
    attack_class: str
    severity: str
    status: str
    xgb_confidence: float
    iforest_score: float
    hybrid_risk: float
    created_at: datetime


class DatasetSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    source_type: str
    record_count: int
    feature_count: int
    leakage_verified: bool
    split_config: dict[str, Any]
    created_at: datetime


class ExperimentSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    experiment_code: str
    name: str
    pipeline: str
    status: str
    created_at: datetime
