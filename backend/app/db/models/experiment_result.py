from typing import Any

from sqlalchemy import Float, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, JsonVariant, TimestampMixin


class ExperimentResult(TimestampMixin, Base):
    __tablename__ = "experiment_results"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    experiment_id: Mapped[int] = mapped_column(
        ForeignKey("experiments.id", ondelete="CASCADE"), nullable=False, index=True
    )
    clean_f1: Mapped[float | None] = mapped_column(Float, nullable=True)
    adversarial_f1: Mapped[float | None] = mapped_column(Float, nullable=True)
    attack_success_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    false_positive_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    robustness_gap: Mapped[float | None] = mapped_column(Float, nullable=True)
    defense_recovery: Mapped[float | None] = mapped_column(Float, nullable=True)
    citation_validity: Mapped[float | None] = mapped_column(Float, nullable=True)
    evidence_support_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    raw_metrics: Mapped[dict[str, Any]] = mapped_column(
        JsonVariant, default=dict, nullable=False
    )
