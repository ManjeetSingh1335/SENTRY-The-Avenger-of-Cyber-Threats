from typing import Any

from sqlalchemy import Float, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, JsonVariant, TimestampMixin


class Prediction(TimestampMixin, Base):
    __tablename__ = "predictions"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    flow_id: Mapped[int] = mapped_column(
        ForeignKey("network_flows.id", ondelete="CASCADE"), nullable=False, index=True
    )
    model_id: Mapped[int | None] = mapped_column(
        ForeignKey("model_registry.id", ondelete="SET NULL"), nullable=True, index=True
    )
    xgb_label: Mapped[str] = mapped_column(String(64), nullable=False)
    xgb_confidence: Mapped[float] = mapped_column(Float, nullable=False)
    iforest_score: Mapped[float] = mapped_column(Float, nullable=False)
    hybrid_risk: Mapped[float] = mapped_column(Float, nullable=False, index=True)
    decision_policy: Mapped[str] = mapped_column(String(64), nullable=False)
    shap_explanation: Mapped[dict[str, Any]] = mapped_column(
        JsonVariant, default=dict, nullable=False
    )
