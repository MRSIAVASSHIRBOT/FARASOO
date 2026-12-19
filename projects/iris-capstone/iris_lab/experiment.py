from __future__ import annotations

import platform
from typing import Any

import numpy as np
import pandas as pd
import sklearn
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    precision_recall_fscore_support,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from .data import IrisData, load_iris_data, split_data


def build_model_pipeline(*, random_state: int = 42) -> Pipeline:
    """Build a preprocessing+model pipeline to keep scaling inside each fit."""
    return Pipeline(
        steps=[
            ("scaler", StandardScaler()),
            ("classifier", LogisticRegression(max_iter=1000, random_state=random_state)),
        ]
    )


def _class_distribution(target: pd.Series, target_names: tuple[str, ...]) -> dict[str, int]:
    counts = target.value_counts().sort_index()
    return {
        target_names[int(label)]: int(counts.get(label, 0))
        for label in range(len(target_names))
    }


def _evaluate(
    y_true: pd.Series,
    predictions: np.ndarray,
    target_names: tuple[str, ...],
) -> dict[str, Any]:
    labels = list(range(len(target_names)))
    precision, recall, f1, support = precision_recall_fscore_support(
        y_true,
        predictions,
        labels=labels,
        average=None,
        zero_division=0,
    )
    per_class = {
        target_names[index]: {
            "precision": float(precision[index]),
            "recall": float(recall[index]),
            "f1": float(f1[index]),
            "support": int(support[index]),
        }
        for index in labels
    }

    return {
        "accuracy": float(accuracy_score(y_true, predictions)),
        "macro_precision": float(np.mean(precision)),
        "macro_recall": float(np.mean(recall)),
        "macro_f1": float(np.mean(f1)),
        "confusion_matrix": confusion_matrix(y_true, predictions, labels=labels).tolist(),
        "per_class": per_class,
    }


def run_experiment(
    *,
    test_size: float = 0.25,
    random_state: int = 42,
    cv_folds: int = 5,
) -> dict[str, Any]:
    """Run a repeatable baseline-vs-model experiment with a holdout test set.

    Cross-validation only sees the training split. The holdout test set is
    evaluated after fitting and is not used to select or tune the model.
    """
    if type(cv_folds) is not int or cv_folds < 2:
        raise ValueError("cv_folds must be an integer greater than or equal to 2.")

    dataset: IrisData = load_iris_data()
    split = split_data(
        dataset,
        test_size=test_size,
        random_state=random_state,
    )

    smallest_training_class = int(split.y_train.value_counts().min())
    if smallest_training_class < cv_folds:
        raise ValueError(
            f"cv_folds={cv_folds} is too large for the smallest training class "
            f"({smallest_training_class} samples)."
        )

    cv = StratifiedKFold(
        n_splits=cv_folds,
        shuffle=True,
        random_state=random_state,
    )
    pipeline = build_model_pipeline(random_state=random_state)

    # Every fold fits its own scaler on that fold's training partition.
    cv_scores = cross_val_score(
        pipeline,
        split.X_train,
        split.y_train,
        cv=cv,
        scoring="accuracy",
        n_jobs=1,
    )

    baseline = DummyClassifier(strategy="most_frequent")
    baseline.fit(split.X_train, split.y_train)
    baseline_predictions = baseline.predict(split.X_test)

    # Final model fitting sees only X_train/y_train. X_test is used once below.
    pipeline.fit(split.X_train, split.y_train)
    model_predictions = pipeline.predict(split.X_test)

    dataset_counts = _class_distribution(dataset.target, dataset.target_names)
    train_counts = _class_distribution(split.y_train, dataset.target_names)
    test_counts = _class_distribution(split.y_test, dataset.target_names)

    return {
        "schema_version": 1,
        "experiment": {
            "name": "Iris three-class classification",
            "test_size": float(test_size),
            "random_state": random_state,
            "cross_validation_folds": cv_folds,
            "features": list(dataset.feature_names),
            "classes": list(dataset.target_names),
        },
        "dataset": {
            "samples": int(len(dataset.features)),
            "feature_count": int(dataset.features.shape[1]),
            "class_distribution": dataset_counts,
            "missing_feature_values": int(dataset.features.isna().sum().sum()),
            "duplicate_feature_rows": int(dataset.features.duplicated().sum()),
        },
        "split": {
            "train_samples": int(len(split.X_train)),
            "test_samples": int(len(split.X_test)),
            "train_class_distribution": train_counts,
            "test_class_distribution": test_counts,
        },
        "cross_validation": {
            "scoring": "accuracy",
            "scores": [float(score) for score in cv_scores],
            "mean": float(np.mean(cv_scores)),
            "standard_deviation": float(np.std(cv_scores)),
            "note": "Cross-validation was run only on the training split.",
        },
        "baseline": _evaluate(
            split.y_test,
            baseline_predictions,
            dataset.target_names,
        ),
        "model": _evaluate(
            split.y_test,
            model_predictions,
            dataset.target_names,
        ),
        "environment": {
            "python": platform.python_version(),
            "scikit_learn": sklearn.__version__,
            "pandas": pd.__version__,
            "numpy": np.__version__,
        },
        "methodology": {
            "preprocessing": "StandardScaler inside a scikit-learn Pipeline",
            "estimator": "LogisticRegression(max_iter=1000)",
            "baseline": "DummyClassifier(strategy='most_frequent')",
            "stratified_holdout": True,
            "test_set_used_for_model_selection": False,
        },
    }
