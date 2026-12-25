from dataclasses import dataclass
import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder, OneHotEncoder, RobustScaler

from app.ml.dataset_loaders import (
    LoadedDatasetFrames,
    load_cicids2017,
    load_unsw_nb15,
)


@dataclass(frozen=True)
class PreprocessedDatasetResult:
    dataset_key: str
    display_name: str
    source_type: str
    provenance_hash: str
    raw_file_path: str
    record_count: int
    feature_count: int
    transformed_feature_count: int
    split_config: dict[str, Any]
    leakage_verified: bool
    preprocessor_path: Path
    processed_dir: Path
    sample_csv_path: Path
    sample_flows: list[dict[str, Any]]


def _row_fingerprints(df: pd.DataFrame, feature_cols: list[str]) -> pd.Series:
    return pd.util.hash_pandas_object(df[feature_cols], index=False)


def _deduplicate_frames(
    train_val_df: pd.DataFrame,
    test_df: pd.DataFrame | None,
    feature_cols: list[str],
    label_col: str,
) -> tuple[pd.DataFrame, pd.DataFrame | None, dict[str, int]]:
    """Deduplicate within splits and remove cross-split duplicates to prevent leakage."""
    raw_total = len(train_val_df) + (len(test_df) if test_df is not None else 0)

    train_val_clean = train_val_df.drop_duplicates(
        subset=[*feature_cols, label_col]
    ).reset_index(drop=True)
    # Also drop ambiguous rows sharing exact features across train_val to keep splits clean.
    train_val_clean = train_val_clean.drop_duplicates(
        subset=feature_cols, keep="first"
    ).reset_index(drop=True)

    cross_overlap_removed = 0
    test_clean: pd.DataFrame | None = None
    if test_df is not None:
        test_clean = test_df.drop_duplicates(subset=feature_cols, keep="first").reset_index(
            drop=True
        )
        train_hashes = set(_row_fingerprints(train_val_clean, feature_cols).tolist())
        test_hashes = _row_fingerprints(test_clean, feature_cols)
        overlap_mask = test_hashes.isin(train_hashes)
        cross_overlap_removed = int(overlap_mask.sum())
        if cross_overlap_removed > 0:
            test_clean = test_clean.loc[~overlap_mask].reset_index(drop=True)

    cleaned_total = len(train_val_clean) + (len(test_clean) if test_clean is not None else 0)
    stats = {
        "raw_rows": int(raw_total),
        "cleaned_rows": int(cleaned_total),
        "duplicates_removed": int(raw_total - cleaned_total),
        "cross_split_overlap_removed": cross_overlap_removed,
    }
    return train_val_clean, test_clean, stats


def _safe_stratified_split(
    df: pd.DataFrame,
    label_col: str,
    test_size: float,
    random_state: int,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    counts = df[label_col].value_counts()
    rare_classes = counts[counts < 2].index.tolist()
    if rare_classes:
        rare_mask = df[label_col].isin(rare_classes)
        rare_df = df.loc[rare_mask]
        strat_df = df.loc[~rare_mask]
        if strat_df.empty:
            return df.reset_index(drop=True), df.iloc[0:0].copy()
        left, right = train_test_split(
            strat_df,
            test_size=test_size,
            stratify=strat_df[label_col],
            random_state=random_state,
        )
        # Keep single-instance classes strictly in training to avoid unseen/empty split failure.
        left = pd.concat([left, rare_df], ignore_index=True)
        return left.reset_index(drop=True), right.reset_index(drop=True)

    left, right = train_test_split(
        df,
        test_size=test_size,
        stratify=df[label_col],
        random_state=random_state,
    )
    return left.reset_index(drop=True), right.reset_index(drop=True)


def _verify_zero_overlap(
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    test_df: pd.DataFrame,
    feature_cols: list[str],
) -> bool:
    h_train = set(_row_fingerprints(train_df, feature_cols).tolist())
    h_val = set(_row_fingerprints(val_df, feature_cols).tolist())
    h_test = set(_row_fingerprints(test_df, feature_cols).tolist())
    return (
        len(h_train & h_val) == 0
        and len(h_train & h_test) == 0
        and len(h_val & h_test) == 0
    )


def _build_flow_preview_records(
    splits: dict[str, pd.DataFrame],
    dataset_key: str,
    feature_cols: list[str],
    label_col: str,
    max_per_split: int = 100,
    random_state: int = 42,
) -> list[dict[str, Any]]:
    """Extract compact representative normalized flows for PostgreSQL persistence."""
    records: list[dict[str, Any]] = []
    preview_cols = feature_cols[:16]
    for split_name, df in splits.items():
        if df.empty:
            continue
        take = min(len(df), max_per_split)
        subset = df.sample(n=take, random_state=random_state)
        for idx, row in subset.iterrows():
            raw_dport = row.get("Destination Port", row.get("dsport", 443))
            dst_port = 443 if pd.isna(raw_dport) else int(float(raw_dport))
            proto = str(row.get("proto", "tcp")).upper()[:16]
            feature_payload = {}
            for col in preview_cols:
                val = row[col]
                if isinstance(val, (np.floating, float)):
                    feature_payload[col] = None if pd.isna(val) else round(float(val), 6)
                elif isinstance(val, (np.integer, int)):
                    feature_payload[col] = int(val)
                else:
                    feature_payload[col] = str(val)

            # Deterministic synthetic IP/port metadata for graph/table preview (not fed to ML).
            host_octet = (int(idx) % 200) + 10
            records.append(
                {
                    "src_ip": f"192.168.10.{host_octet}",
                    "dst_ip": f"10.0.{1 if dataset_key == 'unsw_nb15' else 4}.{(int(idx) % 40) + 10}",
                    "src_port": 40000 + (int(idx) % 20000),
                    "dst_port": max(0, min(65535, dst_port)),
                    "protocol": proto,
                    "split_partition": split_name,
                    "ground_truth_label": str(row[label_col]),
                    "features": feature_payload,
                }
            )
    return records


def run_preprocessing_pipeline(
    loaded: LoadedDatasetFrames,
    *,
    data_dir: Path,
    artifacts_dir: Path,
    val_ratio: float = 0.15,
    test_ratio: float = 0.15,
    random_state: int = 42,
) -> PreprocessedDatasetResult:
    """Execute leakage-free split, fit scaler strictly on train, and persist artifacts."""
    label_col = loaded.label_col
    binary_col = loaded.binary_col
    exclude = {label_col, binary_col}
    feature_cols = [c for c in loaded.train_val_df.columns if c not in exclude]

    train_val_df, test_df, dedup_stats = _deduplicate_frames(
        loaded.train_val_df, loaded.test_df, feature_cols, label_col
    )

    if test_df is None:
        train_val_sub, test_df = _safe_stratified_split(
            train_val_df, label_col, test_size=test_ratio, random_state=random_state
        )
        adjusted_val_ratio = val_ratio / (1.0 - test_ratio)
        train_df, val_df = _safe_stratified_split(
            train_val_sub,
            label_col,
            test_size=adjusted_val_ratio,
            random_state=random_state,
        )
    else:
        train_df, val_df = _safe_stratified_split(
            train_val_df, label_col, test_size=val_ratio, random_state=random_state
        )

    # Drop columns that are completely NaN or constant in the training split only.
    dropped_train_cols: list[str] = []
    for col in feature_cols:
        if train_df[col].isna().all() or train_df[col].nunique(dropna=True) <= 1:
            dropped_train_cols.append(col)

    active_feature_cols = [c for c in feature_cols if c not in dropped_train_cols]
    categorical_cols = [c for c in loaded.categorical_cols if c in active_feature_cols]
    numeric_cols = [c for c in active_feature_cols if c not in categorical_cols]

    leakage_verified = _verify_zero_overlap(
        train_df, val_df, test_df, active_feature_cols
    )
    if not leakage_verified:
        raise RuntimeError(
            f"Leakage check failed for {loaded.dataset_key}: overlapping feature rows across splits."
        )

    numeric_pipe = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", RobustScaler()),
        ]
    )
    transformers: list[tuple[str, Any, list[str]]] = [
        ("num", numeric_pipe, numeric_cols)
    ]
    if categorical_cols:
        cat_pipe = Pipeline(
            steps=[
                ("imputer", SimpleImputer(strategy="most_frequent")),
                (
                    "encoder",
                    OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                ),
            ]
        )
        transformers.append(("cat", cat_pipe, categorical_cols))

    preprocessor = ColumnTransformer(
        transformers=transformers,
        remainder="drop",
        verbose_feature_names_out=False,
    )

    # Fit strictly on TRAIN split only.
    X_train = np.asarray(
        preprocessor.fit_transform(train_df[active_feature_cols]), dtype=np.float32
    )
    X_val = np.asarray(
        preprocessor.transform(val_df[active_feature_cols]), dtype=np.float32
    )
    X_test = np.asarray(
        preprocessor.transform(test_df[active_feature_cols]), dtype=np.float32
    )

    label_encoder = LabelEncoder()
    y_train = np.asarray(label_encoder.fit_transform(train_df[label_col]), dtype=np.int32)
    # Map any unseen rare label gracefully if needed (none expected due to rare-class guard).
    known_classes = set(label_encoder.classes_.tolist())
    val_labels = [
        lbl if lbl in known_classes else label_encoder.classes_[0]
        for lbl in val_df[label_col]
    ]
    test_labels = [
        lbl if lbl in known_classes else label_encoder.classes_[0]
        for lbl in test_df[label_col]
    ]
    y_val = np.asarray(label_encoder.transform(val_labels), dtype=np.int32)
    y_test = np.asarray(label_encoder.transform(test_labels), dtype=np.int32)

    y_bin_train = np.asarray(train_df[binary_col].to_numpy(), dtype=np.int32)
    y_bin_val = np.asarray(val_df[binary_col].to_numpy(), dtype=np.int32)
    y_bin_test = np.asarray(test_df[binary_col].to_numpy(), dtype=np.int32)

    transformed_names = [str(n) for n in preprocessor.get_feature_names_out()]

    scalers_dir = artifacts_dir / "scalers"
    scalers_dir.mkdir(parents=True, exist_ok=True)
    preprocessor_path = scalers_dir / f"{loaded.dataset_key}_preprocessor.joblib"
    joblib.dump(
        {
            "dataset_key": loaded.dataset_key,
            "preprocessor": preprocessor,
            "label_encoder": label_encoder,
            "feature_columns": active_feature_cols,
            "numeric_columns": numeric_cols,
            "categorical_columns": categorical_cols,
            "transformed_feature_names": transformed_names,
            "class_names": label_encoder.classes_.tolist(),
            "random_state": random_state,
        },
        preprocessor_path,
    )

    processed_dir = data_dir / "processed" / loaded.dataset_key
    processed_dir.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(processed_dir / "train.npz", X=X_train, y=y_train, y_bin=y_bin_train)
    np.savez_compressed(processed_dir / "val.npz", X=X_val, y=y_val, y_bin=y_bin_val)
    np.savez_compressed(processed_dir / "test.npz", X=X_test, y=y_test, y_bin=y_bin_test)

    class_distribution = {
        str(k): int(v)
        for k, v in pd.concat([train_df[label_col], val_df[label_col], test_df[label_col]])
        .value_counts()
        .items()
    }

    split_config: dict[str, Any] = {
        "dataset_key": loaded.dataset_key,
        "random_state": random_state,
        "val_ratio": val_ratio,
        "test_ratio": test_ratio if loaded.test_df is None else "official_test_split",
        "splits": {
            "train": int(len(train_df)),
            "val": int(len(val_df)),
            "test": int(len(test_df)),
        },
        "deduplication": dedup_stats,
        "dropped_leaky_columns": loaded.dropped_leaky_cols,
        "dropped_constant_columns": dropped_train_cols,
        "raw_feature_count": len(active_feature_cols),
        "transformed_feature_count": len(transformed_names),
        "numeric_columns": numeric_cols,
        "categorical_columns": categorical_cols,
        "class_names": label_encoder.classes_.tolist(),
        "class_distribution": class_distribution,
        "scaler_artifact": str(preprocessor_path),
        "processed_dir": str(processed_dir),
    }

    (processed_dir / "metadata.json").write_text(
        json.dumps(split_config, indent=2), encoding="utf-8"
    )

    samples_dir = data_dir / "samples"
    samples_dir.mkdir(parents=True, exist_ok=True)
    sample_csv_path = samples_dir / f"{loaded.dataset_key}_sample.csv"
    sample_parts = [
        part.sample(n=min(len(part), 700), random_state=random_state).assign(
            split_partition=split_name
        )
        for split_name, part in (
            ("train", train_df),
            ("val", val_df),
            ("test", test_df),
        )
    ]
    pd.concat(sample_parts, ignore_index=True).to_csv(sample_csv_path, index=False)

    preview_records = _build_flow_preview_records(
        {"train": train_df, "val": val_df, "test": test_df},
        loaded.dataset_key,
        active_feature_cols,
        label_col,
        max_per_split=100,
        random_state=random_state,
    )

    return PreprocessedDatasetResult(
        dataset_key=loaded.dataset_key,
        display_name=loaded.display_name,
        source_type=loaded.source_type,
        provenance_hash=loaded.provenance_hash,
        raw_file_path=str(loaded.source_files[0].parent),
        record_count=int(len(train_df) + len(val_df) + len(test_df)),
        feature_count=len(active_feature_cols),
        transformed_feature_count=len(transformed_names),
        split_config=split_config,
        leakage_verified=leakage_verified,
        preprocessor_path=preprocessor_path,
        processed_dir=processed_dir,
        sample_csv_path=sample_csv_path,
        sample_flows=preview_records,
    )


def ingest_named_dataset(
    dataset_key: str,
    *,
    data_dir: Path,
    artifacts_dir: Path,
    max_rows: int | None = None,
    random_state: int = 42,
) -> PreprocessedDatasetResult:
    """Load and preprocess a supported dataset ('unsw_nb15' or 'cicids2017')."""
    normalized_key = dataset_key.strip().lower()
    if normalized_key == "unsw_nb15":
        loaded = load_unsw_nb15(data_dir / "raw" / "unsw_nb15")
        if max_rows is not None and 0 < max_rows < len(loaded.train_val_df):
            sampled_tv = loaded.train_val_df.sample(
                n=max_rows, random_state=random_state
            ).reset_index(drop=True)
            loaded = LoadedDatasetFrames(
                dataset_key=loaded.dataset_key,
                display_name=loaded.display_name,
                source_type=loaded.source_type,
                source_files=loaded.source_files,
                provenance_hash=loaded.provenance_hash,
                train_val_df=sampled_tv,
                test_df=loaded.test_df.sample(
                    n=min(len(loaded.test_df), max(50, max_rows // 3)),
                    random_state=random_state,
                ).reset_index(drop=True)
                if loaded.test_df is not None
                else None,
                label_col=loaded.label_col,
                binary_col=loaded.binary_col,
                categorical_cols=loaded.categorical_cols,
                dropped_leaky_cols=loaded.dropped_leaky_cols,
            )
    elif normalized_key == "cicids2017":
        loaded = load_cicids2017(
            data_dir / "raw" / "cicids2017",
            max_rows=max_rows,
            random_state=random_state,
        )
    else:
        raise ValueError(
            f"Unsupported dataset key '{dataset_key}'. Choose 'unsw_nb15' or 'cicids2017'."
        )

    return run_preprocessing_pipeline(
        loaded,
        data_dir=data_dir,
        artifacts_dir=artifacts_dir,
        random_state=random_state,
    )
