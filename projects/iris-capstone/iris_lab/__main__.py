from __future__ import annotations

import argparse
from pathlib import Path
from typing import Sequence

from .experiment import run_experiment
from .report import write_report


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Run a reproducible Iris classification experiment."
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("reports") / "experiment.json",
        help="Path for the generated JSON report.",
    )
    parser.add_argument("--test-size", type=float, default=0.25)
    parser.add_argument("--random-state", type=int, default=42)
    parser.add_argument("--cv-folds", type=int, default=5)
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        report = run_experiment(
            test_size=args.test_size,
            random_state=args.random_state,
            cv_folds=args.cv_folds,
        )
        output_path = write_report(report, args.output)
    except (OSError, ValueError, RuntimeError) as exc:
        print(f"Experiment failed: {exc}")
        return 1

    print("Iris experiment completed.")
    print(f"Training samples: {report['split']['train_samples']}")
    print(f"Test samples: {report['split']['test_samples']}")
    print(f"Baseline accuracy: {report['baseline']['accuracy']:.3f}")
    print(f"Model accuracy: {report['model']['accuracy']:.3f}")
    print(f"Macro F1: {report['model']['macro_f1']:.3f}")
    print(f"Report: {output_path}")
    print("Reminder: metrics describe this split of the Iris teaching dataset only.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
