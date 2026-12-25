"""CLI runner for Stage 4 leakage-free dataset ingestion and preprocessing."""

import argparse
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.db.session import SessionLocal
from app.services.dataset_service import ingest_and_persist_dataset


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Ingest and preprocess UNSW-NB15 and/or CIC-IDS2017 datasets."
    )
    parser.add_argument(
        "--dataset",
        choices=["unsw_nb15", "cicids2017", "both"],
        default="both",
        help="Which dataset to preprocess and register.",
    )
    parser.add_argument(
        "--max-rows",
        type=int,
        default=None,
        help="Optional stratified row cap (recommended e.g. 250000 for fast CIC-IDS2017 runs).",
    )
    args = parser.parse_args()

    keys = ["unsw_nb15", "cicids2017"] if args.dataset == "both" else [args.dataset]
    db = SessionLocal()
    try:
        for key in keys:
            print(f"Ingesting {key}...")
            dataset = ingest_and_persist_dataset(
                db,
                dataset_key=key,
                max_rows=args.max_rows,
            )
            print(
                f"  -> Registered {dataset.name} (id={dataset.id}, "
                f"records={dataset.record_count}, raw_features={dataset.feature_count}, "
                f"leakage_verified={dataset.leakage_verified}, "
                f"sha256={dataset.provenance_hash[:12]}...)"
            )
    finally:
        db.close()


if __name__ == "__main__":
    main()
