from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class DefenseConfigUpdate(BaseModel):
    feature_range_validation: bool
    adversarial_training_blend: bool
    anomaly_gate_threshold: float = Field(ge=0.0, le=1.0)
    untrusted_log_isolation: bool
    strict_evidence_id_verification: bool
    require_human_approval_for_containment: bool


class DefenseConfigOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    feature_range_validation: bool
    adversarial_training_blend: bool
    anomaly_gate_threshold: float
    untrusted_log_isolation: bool
    strict_evidence_id_verification: bool
    require_human_approval_for_containment: bool
    is_active: bool
    updated_at: datetime
