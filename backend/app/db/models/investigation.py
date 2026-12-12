from typing import Any

from sqlalchemy import Float, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, JsonVariant, TimestampMixin


class Investigation(TimestampMixin, Base):
    __tablename__ = "investigations"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    incident_id: Mapped[int] = mapped_column(
        ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    defense_config_id: Mapped[int | None] = mapped_column(
        ForeignKey("defense_configurations.id", ondelete="SET NULL"), nullable=True
    )
    model_used: Mapped[str] = mapped_column(String(80), nullable=False)
    structured_report: Mapped[dict[str, Any]] = mapped_column(
        JsonVariant, default=dict, nullable=False
    )
    cited_evidence_ids: Mapped[list[str]] = mapped_column(
        JsonVariant, default=list, nullable=False
    )
    citation_validity_rate: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    contradictions_found: Mapped[list[str]] = mapped_column(
        JsonVariant, default=list, nullable=False
    )
    uncertainty_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_by: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
