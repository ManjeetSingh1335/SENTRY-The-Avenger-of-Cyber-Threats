from pathlib import Path

import pandas as pd
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.db.models.user import User, UserRole


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_dataset_ingest_rbac_and_persistence(
    client: TestClient,
    db_session: Session,
    tmp_path: Path,
    monkeypatch,
) -> None:
    raw_dir = tmp_path / "data" / "raw" / "unsw_nb15"
    raw_dir.mkdir(parents=True)

    train_rows = [
        {
            "id": i + 1,
            "dur": 0.1 * (i + 1),
            "proto": "tcp" if i % 2 == 0 else "udp",
            "service": "http",
            "state": "FIN",
            "sbytes": 100 + i * 25,
            "attack_cat": "Normal" if i < 16 else "DoS",
            "label": 0 if i < 16 else 1,
        }
        for i in range(28)
    ]
    test_rows = [
        {
            "id": 100 + i,
            "dur": 5.0 + i,
            "proto": "tcp",
            "service": "dns",
            "state": "CON",
            "sbytes": 5000 + i * 10,
            "attack_cat": "Normal" if i < 4 else "DoS",
            "label": 0 if i < 4 else 1,
        }
        for i in range(8)
    ]
    pd.DataFrame(train_rows).to_csv(raw_dir / "UNSW_NB15_training-set.csv", index=False)
    pd.DataFrame(test_rows).to_csv(raw_dir / "UNSW_NB15_testing-set.csv", index=False)

    monkeypatch.setattr(settings, "DATA_DIR", str(tmp_path / "data"))
    monkeypatch.setattr(settings, "ARTIFACTS_DIR", str(tmp_path / "artifacts"))

    viewer = User(
        email="viewer_ds@sentry.local",
        full_name="Viewer",
        password_hash=hash_password("ViewerPass#123"),
        role=UserRole.VIEWER.value,
        is_active=True,
    )
    researcher = User(
        email="researcher_ds@sentry.local",
        full_name="Researcher",
        password_hash=hash_password("ResearchPass#123"),
        role=UserRole.RESEARCHER.value,
        is_active=True,
    )
    db_session.add_all([viewer, researcher])
    db_session.commit()

    viewer_token = client.post(
        "/api/v1/auth/login",
        json={"email": "viewer_ds@sentry.local", "password": "ViewerPass#123"},
    ).json()["access_token"]
    researcher_token = client.post(
        "/api/v1/auth/login",
        json={"email": "researcher_ds@sentry.local", "password": "ResearchPass#123"},
    ).json()["access_token"]

    # Viewer cannot trigger dataset ingestion
    forbidden = client.post(
        "/api/v1/datasets/ingest",
        headers=_auth_header(viewer_token),
        json={"dataset_key": "unsw_nb15"},
    )
    assert forbidden.status_code == 403

    # Researcher triggers ingestion -> 201 Created with provenance & leakage verification
    ingest_res = client.post(
        "/api/v1/datasets/ingest",
        headers=_auth_header(researcher_token),
        json={"dataset_key": "unsw_nb15"},
    )
    assert ingest_res.status_code == 201
    ds = ingest_res.json()
    assert ds["name"] == "UNSW-NB15"
    assert ds["leakage_verified"] is True
    assert len(ds["provenance_hash"]) == 64
    assert ds["record_count"] == 36

    # Viewer can inspect registered dataset and persisted normalized flows
    list_res = client.get("/api/v1/datasets", headers=_auth_header(viewer_token))
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    detail_res = client.get(
        f"/api/v1/datasets/{ds['id']}",
        headers=_auth_header(viewer_token),
    )
    assert detail_res.status_code == 200

    flows_res = client.get(
        f"/api/v1/datasets/{ds['id']}/flows",
        headers=_auth_header(viewer_token),
        params={"split_partition": "test"},
    )
    assert flows_res.status_code == 200
    assert len(flows_res.json()) == 8
    assert all(f["split_partition"] == "test" for f in flows_res.json())
