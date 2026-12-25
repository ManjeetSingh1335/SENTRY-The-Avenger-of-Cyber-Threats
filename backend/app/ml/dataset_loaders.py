from dataclasses import dataclass
import hashlib
from pathlib import Path
import re

import numpy as np
import pandas as pd


@dataclass(frozen=True)
class LoadedDatasetFrames:
    """Normalized raw dataframes ready for leakage-free preprocessing."""

    dataset_key: str
    display_name: str
    source_type: str
    source_files: list[Path]
    provenance_hash: str
    train_val_df: pd.DataFrame
    test_df: pd.DataFrame | None
    label_col: str
    binary_col: str
    categorical_cols: list[str]
    dropped_leaky_cols: list[str]


def compute_files_sha256(paths: list[Path]) -> str:
    """Compute a deterministic SHA-256 provenance digest across sorted source files."""
    digest = hashlib.sha256()
    for path in sorted(paths, key=lambda p: p.name.lower()):
        digest.update(path.name.encode("utf-8"))
        with path.open("rb") as handle:
            while chunk := handle.read(1024 * 1024):
                digest.update(chunk)
    return digest.hexdigest()


def _normalize_cic_label(value: object) -> str:
    text = str(value).strip()
    if text.startswith("Web Attack"):
        # Replace corrupted Latin-1/UTF-8 replacement dash in WebAttacks CSV.
        text = re.sub(r"Web Attack\s*[\ufffd\x96\u2013\-]+\s*", "Web Attack - ", text)
    return re.sub(r"\s+", " ", text)


def _read_csv_with_fallback(path: Path) -> pd.DataFrame:
    for encoding in ("utf-8", "latin1"):
        try:
            return pd.read_csv(path, encoding=encoding, low_memory=False)
        except UnicodeDecodeError:
            continue
    raise ValueError(f"Unable to decode CSV file {path.name} as UTF-8 or Latin-1.")


def load_unsw_nb15(raw_dir: Path) -> LoadedDatasetFrames:
    """Load official UNSW-NB15 training and testing CSVs with leaky ID removal."""
    train_path = raw_dir / "UNSW_NB15_training-set.csv"
    test_path = raw_dir / "UNSW_NB15_testing-set.csv"
    if not train_path.exists() or not test_path.exists():
        raise FileNotFoundError(
            f"Missing UNSW-NB15 CSV files in {raw_dir}. "
            "Expected UNSW_NB15_training-set.csv and UNSW_NB15_testing-set.csv."
        )

    source_files = [train_path, test_path]
    provenance_hash = compute_files_sha256(source_files)

    train_df = pd.read_csv(train_path, low_memory=False)
    test_df = pd.read_csv(test_path, low_memory=False)

    leaky_cols = ["id"]
    cleaned_frames: list[pd.DataFrame] = []
    for df in (train_df, test_df):
        df.columns = [c.strip() for c in df.columns]
        drop_now = [col for col in leaky_cols if col in df.columns]
        if drop_now:
            df = df.drop(columns=drop_now)
        df["attack_cat"] = df["attack_cat"].fillna("Normal").astype(str).str.strip()
        for cat in ("proto", "service", "state"):
            if cat in df.columns:
                df[cat] = df[cat].fillna("-").astype(str).str.strip()
        cleaned_frames.append(df)
    train_df, test_df = cleaned_frames

    categorical_cols = [c for c in ("proto", "service", "state") if c in train_df.columns]
    return LoadedDatasetFrames(
        dataset_key="unsw_nb15",
        display_name="UNSW-NB15",
        source_type="UNSW-NB15",
        source_files=source_files,
        provenance_hash=provenance_hash,
        train_val_df=train_df,
        test_df=test_df,
        label_col="attack_cat",
        binary_col="label",
        categorical_cols=categorical_cols,
        dropped_leaky_cols=leaky_cols,
    )


def load_cicids2017(
    raw_dir: Path,
    *,
    max_rows: int | None = None,
    random_state: int = 42,
) -> LoadedDatasetFrames:
    """Load and normalize the 8 CIC-IDS2017 MachineLearningCVE CSV files."""
    csv_files = sorted(raw_dir.glob("*.csv"))
    if not csv_files:
        raise FileNotFoundError(f"No CSV files found in {raw_dir}.")

    provenance_hash = compute_files_sha256(csv_files)

    frames: list[pd.DataFrame] = []
    for path in csv_files:
        df = _read_csv_with_fallback(path)
        df.columns = [c.strip() for c in df.columns]
        # Drop Pandas auto-renamed duplicate column if present across files.
        dup_cols = [c for c in df.columns if c.endswith(".1")]
        if dup_cols:
            df = df.drop(columns=dup_cols)
        frames.append(df)

    combined = pd.concat(frames, ignore_index=True)
    combined["Label"] = combined["Label"].map(_normalize_cic_label)
    combined["binary_label"] = (combined["Label"].str.upper() != "BENIGN").astype(int)

    # Replace +/-inf produced by Flow Bytes/s and Flow Packets/s division by zero.
    numeric_cols = [
        c for c in combined.columns if c not in ("Label", "binary_label")
    ]
    for col in numeric_cols:
        combined[col] = pd.to_numeric(combined[col], errors="coerce")
    combined = combined.replace([np.inf, -np.inf], np.nan)

    if max_rows is not None and 0 < max_rows < len(combined):
        # Stratified subsample preserving rare attack classes while bounding memory/time.
        sampled_parts: list[pd.DataFrame] = []
        total = len(combined)
        for _, grp in combined.groupby("Label", sort=False):
            n_keep = max(min(len(grp), 20), int(round(len(grp) / total * max_rows)))
            n_keep = min(len(grp), n_keep)
            sampled_parts.append(grp.sample(n=n_keep, random_state=random_state))
        combined = pd.concat(sampled_parts, ignore_index=True).sample(
            frac=1.0, random_state=random_state
        ).reset_index(drop=True)

    return LoadedDatasetFrames(
        dataset_key="cicids2017",
        display_name="CIC-IDS2017",
        source_type="CIC-IDS2017",
        source_files=csv_files,
        provenance_hash=provenance_hash,
        train_val_df=combined,
        test_df=None,
        label_col="Label",
        binary_col="binary_label",
        categorical_cols=[],
        dropped_leaky_cols=["Flow ID", "Source IP", "Destination IP", "Timestamp"],
    )
