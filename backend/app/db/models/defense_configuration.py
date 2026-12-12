from sqlalchemy import Boolean, Float, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class DefenseConfiguration(TimestampMixin, Base):
    __tablename__ = "defense_configurations"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    feature_range_validation: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    adversarial_training_blend: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    anomaly_gate_threshold: Mapped[float] = mapped_column(Float, default=0.70, nullable=False)
    untrusted_log_isolation: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    strict_evidence_id_verification: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    require_human_approval_for_containment: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    updated_by: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
