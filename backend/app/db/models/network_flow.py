from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, JsonVariant, TimestampMixin


class NetworkFlow(TimestampMixin, Base):
    __tablename__ = "network_flows"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    dataset_id: Mapped[int | None] = mapped_column(
        ForeignKey("datasets.id", ondelete="SET NULL"), nullable=True, index=True
    )
    src_ip: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    dst_ip: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    src_port: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    dst_port: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    protocol: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    split_partition: Mapped[str | None] = mapped_column(String(24), nullable=True, index=True)
    ground_truth_label: Mapped[str | None] = mapped_column(String(64), nullable=True)
    flow_timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, index=True
    )
    features: Mapped[dict[str, Any]] = mapped_column(
        JsonVariant, default=dict, nullable=False
    )
