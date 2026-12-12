from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.models.user import User, UserRole


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_system_summary(client: TestClient) -> None:
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"

    v1_res = client.get("/api/v1/health")
    assert v1_res.status_code == 200

    summary = client.get("/api/v1/system/summary")
    assert summary.status_code == 200
    data = summary.json()
    assert data["open_alerts"] == 0
    assert data["tracked_experiments"] == 0
    assert data["active_guardrails"] == 1
    assert data["total_guardrails"] == 5


def test_register_login_and_rbac_enforcement(
    client: TestClient,
    db_session: Session,
) -> None:
    # Unauthenticated calls fail cleanly with 401
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/alerts").status_code == 401

    # Register viewer user
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "viewer@sentry.local",
            "full_name": "Viewer User",
            "password": "ViewerPass#123",
        },
    )
    assert reg.status_code == 201
    viewer = reg.json()
    assert viewer["role"] == "viewer"
    assert "password_hash" not in viewer

    # Duplicate email returns 409
    dup = client.post(
        "/api/v1/auth/register",
        json={
            "email": "viewer@sentry.local",
            "full_name": "Duplicate",
            "password": "ViewerPass#123",
        },
    )
    assert dup.status_code == 409

    # Login returns Bearer JWT
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "viewer@sentry.local", "password": "ViewerPass#123"},
    )
    assert login.status_code == 200
    viewer_token = login.json()["access_token"]

    me = client.get("/api/v1/auth/me", headers=_auth_header(viewer_token))
    assert me.status_code == 200
    assert me.json()["email"] == "viewer@sentry.local"

    # Viewer can read defenses & core empty lists
    assert client.get("/api/v1/defenses", headers=_auth_header(viewer_token)).status_code == 200
    assert client.get("/api/v1/alerts", headers=_auth_header(viewer_token)).json() == []
    assert client.get("/api/v1/datasets", headers=_auth_header(viewer_token)).json() == []
    assert client.get("/api/v1/experiments", headers=_auth_header(viewer_token)).json() == []

    # Viewer cannot mutate defenses, read audit logs, or list users
    put_def = client.put(
        "/api/v1/defenses",
        headers=_auth_header(viewer_token),
        json={
            "feature_range_validation": True,
            "adversarial_training_blend": True,
            "anomaly_gate_threshold": 0.75,
            "untrusted_log_isolation": True,
            "strict_evidence_id_verification": True,
            "require_human_approval_for_containment": True,
        },
    )
    assert put_def.status_code == 403
    assert client.get("/api/v1/audit-logs", headers=_auth_header(viewer_token)).status_code == 403
    assert client.get("/api/v1/auth/users", headers=_auth_header(viewer_token)).status_code == 403

    # Create admin directly in test DB and test Admin RBAC actions
    admin = User(
        email="admin@sentry.local",
        full_name="Admin User",
        password_hash=hash_password("AdminPass#123"),
        role=UserRole.ADMIN.value,
        is_active=True,
    )
    db_session.add(admin)
    db_session.commit()

    admin_login = client.post(
        "/api/v1/auth/token",
        data={"username": "admin@sentry.local", "password": "AdminPass#123"},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]

    # Admin updates viewer role -> researcher
    role_res = client.patch(
        f"/api/v1/auth/users/{viewer['id']}/role",
        headers=_auth_header(admin_token),
        json={"role": "researcher"},
    )
    assert role_res.status_code == 200
    assert role_res.json()["role"] == "researcher"

    # Promoted researcher can now update defenses
    res_put = client.put(
        "/api/v1/defenses",
        headers=_auth_header(viewer_token),
        json={
            "feature_range_validation": True,
            "adversarial_training_blend": True,
            "anomaly_gate_threshold": 0.8,
            "untrusted_log_isolation": True,
            "strict_evidence_id_verification": True,
            "require_human_approval_for_containment": True,
        },
    )
    assert res_put.status_code == 200
    assert res_put.json()["feature_range_validation"] is True
    assert res_put.json()["anomaly_gate_threshold"] == 0.8

    # Admin can inspect audit logs and see defense update + role change
    logs_res = client.get("/api/v1/audit-logs", headers=_auth_header(admin_token))
    assert logs_res.status_code == 200
    actions = {entry["action"] for entry in logs_res.json()}
    assert {"USER_REGISTERED", "USER_LOGIN", "UPDATE_USER_ROLE", "UPDATE_DEFENSE_CONFIG"}.issubset(actions)
