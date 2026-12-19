from __future__ import annotations

from dataclasses import dataclass

import pandas as pd
from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split


@dataclass(frozen=True, slots=True)
class IrisData:
    features: pd.DataFrame
    target: pd.Series
    feature_names: tuple[str, ...]
    target_names: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class DataSplit:
    X_train: pd.DataFrame
    X_test: pd.DataFrame
    y_train: pd.Series
    y_test: pd.Series


def load_iris_data() -> IrisData:
    """Load scikit-learn's bundled Iris dataset; no network request is needed."""
    dataset = load_iris(as_frame=True)
    if dataset.frame is None or dataset.data is None or dataset.target is None:
        raise RuntimeError("The installed scikit-learn Iris dataset is incomplete.")

    features = dataset.data.copy()
    target = dataset.target.astype("int64").copy()
    target_names = tuple(str(name) for name in dataset.target_names)
    feature_names = tuple(str(name) for name in dataset.feature_names)

    if len(features) != len(target):
        raise ValueError("Feature and target row counts do not match.")
    if not features.index.equals(target.index):
        raise ValueError("Feature and target indexes do not match.")
    if features.shape[1] != 4 or len(target_names) != 3:
        raise ValueError("Unexpected Iris dataset schema.")
    if set(target.unique()) != set(range(len(target_names))):
        raise ValueError("The target labels do not match the class names.")
    if features.isna().any().any():
        raise ValueError("The bundled Iris features contain missing values.")

    return IrisData(
        features=features,
        target=target,
        feature_names=feature_names,
        target_names=target_names,
    )


def split_data(
    dataset: IrisData,
    *,
    test_size: float = 0.25,
    random_state: int = 42,
) -> DataSplit:
    """Create one reproducible, stratified holdout split."""
    if not isinstance(test_size, (int, float)) or isinstance(test_size, bool):
        raise ValueError("test_size must be a number between 0 and 1.")
    if not 0 < float(test_size) < 1:
        raise ValueError("test_size must be strictly between 0 and 1.")
    if type(random_state) is not int or random_state < 0:
        raise ValueError("random_state must be a non-negative integer.")

    X_train, X_test, y_train, y_test = train_test_split(
        dataset.features,
        dataset.target,
        test_size=float(test_size),
        random_state=random_state,
        stratify=dataset.target,
        shuffle=True,
    )

    return DataSplit(
        X_train=X_train,
        X_test=X_test,
        y_train=y_train,
        y_test=y_test,
    )
