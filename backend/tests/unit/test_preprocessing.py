from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from app.ml.dataset_loaders import (
    _normalize_cic_label,
    load_cicids2017,
    load_unsw_nb15,
)
from app.ml.preprocessing import run_preprocessing_pipeline


def test_cic_label_normalization_fixes_webattack_glyph() -> None:
    assert _normalize_cic_label("Web Attack \ufffd XSS") == "Web Attack - XSS"
    assert (
        _normalize_cic_label("Web Attack \x96 Sql Injection")
        == "Web Attack - Sql Injection"
    )
    assert _normalize_cic_label("  BENIGN  ") == "BENIGN"


def test_unsw_loader_and_zero_leakage_scaler_isolation(tmp_path: Path) -> None:
    raw_dir = tmp_path / "raw" / "unsw_nb15"
    raw_dir.mkdir(parents=True)

    # Create synthetic UNSW-NB15 training/testing sets with duplicate & cross-split overlap
    train_rows = []
    for i in range(40):
        train_rows.append(
            {
                "id": i + 1,
                "dur": float(i % 10) + 0.1,
                "proto": "tcp" if i % 2 == 0 else "udp",
                "service": "http" if i % 3 == 0 else "-",
                "state": "FIN",
                "sbytes": 100 + (i % 15) * 10,
                "attack_cat": "Normal" if i < 25 else "Exploits",
                "label": 0 if i < 25 else 1,
            }
        )
    # Inject exact duplicate row into train_df (same features, different id)
    train_rows.append({**train_rows[0], "id": 999})
    pd.DataFrame(train_rows).to_csv(raw_dir / "UNSW_NB15_training-set.csv", index=False)

    test_rows = [
        # Duplicate of train_rows[0] -> must be purged by cross-split leakage guard
        {**train_rows[0], "id": 5000},
        # Clean unique test rows including extreme outlier to prove scaler didn't fit on test
        {
            "id": 5001,
            "dur": 999999.0,
            "proto": "tcp",
            "service": "dns",
            "state": "CON",
            "sbytes": 9999999,
            "attack_cat": "Normal",
            "label": 0,
        },
        {
            "id": 5002,
            "dur": 75.5,
            "proto": "udp",
            "service": "http",
            "state": "INT",
            "sbytes": 4200,
            "attack_cat": "Exploits",
            "label": 1,
        },
    ]
    pd.DataFrame(test_rows).to_csv(raw_dir / "UNSW_NB15_testing-set.csv", index=False)

    loaded = load_unsw_nb15(raw_dir)
    assert "id" not in loaded.train_val_df.columns
    assert "id" not in loaded.test_df.columns

    result = run_preprocessing_pipeline(
        loaded,
        data_dir=tmp_path / "data",
        artifacts_dir=tmp_path / "artifacts",
        val_ratio=0.2,
        random_state=42,
    )

    assert result.leakage_verified is True
    assert result.split_config["deduplication"]["cross_split_overlap_removed"] >= 1
    assert result.preprocessor_path.exists()
    assert (result.processed_dir / "train.npz").exists()
    assert (result.processed_dir / "val.npz").exists()
    assert (result.processed_dir / "test.npz").exists()
    assert result.sample_csv_path.exists()

    # Verify RobustScaler medians were fitted strictly on train (not skewed by 999999.0 test outlier)
    bundle = joblib.load(result.preprocessor_path)
    num_scaler = bundle["preprocessor"].named_transformers_["num"].named_steps["scaler"]
    assert np.all(num_scaler.center_ < 500.0)


def test_cicids_loader_handles_whitespace_inf_and_duplicate_cols(tmp_path: Path) -> None:
    raw_dir = tmp_path / "raw" / "cicids2017"
    raw_dir.mkdir(parents=True)

    df = pd.DataFrame(
        {
            " Destination Port": [80, 443, 22, 80, 443, 8080, 53, 80, 443, 22],
            " Flow Bytes/s": [12.5, np.inf, 0.0, 45.2, -np.inf, 11.1, 33.3, 9.9, 100.2, 55.5],
            " Fwd Header Length": [20, 40, 20, 60, 20, 20, 20, 40, 20, 20],
            " Fwd Header Length.1": [20, 40, 20, 60, 20, 20, 20, 40, 20, 20],
            " Label": [
                "BENIGN",
                "DDoS",
                "BENIGN",
                "Web Attack \ufffd XSS",
                "DDoS",
                "BENIGN",
                "BENIGN",
                "DDoS",
                "BENIGN",
                "DDoS",
            ],
        }
    )
    df.to_csv(raw_dir / "sample_cic.csv", index=False)

    loaded = load_cicids2017(raw_dir)
    assert "Destination Port" in loaded.train_val_df.columns
    assert "Fwd Header Length.1" not in loaded.train_val_df.columns
    assert "Web Attack - XSS" in set(loaded.train_val_df["Label"])
    assert not np.isinf(loaded.train_val_df["Flow Bytes/s"].dropna()).any()
