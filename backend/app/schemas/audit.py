from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int | None
    actor_email: str
    action: str
    target: str
    outcome: str
    details: dict[str, Any]
    created_at: datetime
