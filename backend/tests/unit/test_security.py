from datetime import timedelta

import pytest

from app.core.security import (
    JWTError,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.db.base import Base
import app.db.models  # noqa: F401


def test_password_hashing_and_verification() -> None:
    hashed = hash_password("SentrySecure#123")
    assert hashed != "SentrySecure#123"
    assert verify_password("SentrySecure#123", hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_password_rejects_over_72_bytes() -> None:
    with pytest.raises(ValueError):
        hash_password("A" * 73)


def test_jwt_encode_decode_and_expiration() -> None:
    token = create_access_token(subject="analyst@sentry.local", role="analyst")
    payload = decode_access_token(token)
    assert payload["sub"] == "analyst@sentry.local"
    assert payload["role"] == "analyst"

    expired = create_access_token(
        subject="analyst@sentry.local",
        role="analyst",
        expires_delta=timedelta(seconds=-5),
    )
    with pytest.raises(JWTError):
        decode_access_token(expired)


def test_all_fourteen_tables_registered() -> None:
    expected = {
        "users",
        "datasets",
        "network_flows",
        "model_registry",
        "predictions",
        "alerts",
        "incidents",
        "graph_relationships",
        "investigations",
        "evidence",
        "experiments",
        "experiment_results",
        "defense_configurations",
        "audit_logs",
    }
    assert expected.issubset(set(Base.metadata.tables.keys()))
    assert len(Base.metadata.tables) == 14
