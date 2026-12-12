"""Idempotent database bootstrap script for initial Stage 3 admin & defense policy."""

import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.security import hash_password
from app.db.models.user import User, UserRole
from app.db.session import SessionLocal
from app.services.audit_service import record_audit_log
from app.services.defense_service import get_or_create_active_defense


def seed() -> None:
    admin_email = os.getenv("SEED_ADMIN_EMAIL", "admin@sentry.local").strip().lower()
    admin_password = os.getenv("SEED_ADMIN_PASSWORD", "SentryAdmin#2026!")

    db = SessionLocal()
    try:
        get_or_create_active_defense(db)

        existing = db.query(User).filter(User.email == admin_email).first()
        if existing is None:
            admin = User(
                email=admin_email,
                full_name="SENTRY Administrator",
                password_hash=hash_password(admin_password),
                role=UserRole.ADMIN.value,
                is_active=True,
            )
            db.add(admin)
            db.commit()
            db.refresh(admin)

            record_audit_log(
                db,
                user_id=admin.id,
                actor_email=admin.email,
                action="SEED_ADMIN_CREATED",
                target=admin.email,
                outcome="Success",
            )
            print(f"Created initial admin user: {admin_email}")
        else:
            print(f"Admin user already exists: {admin_email}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
