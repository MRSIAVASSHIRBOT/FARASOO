"""Reproducible Iris classification lab for the Fraso AI academy."""

from .data import IrisData, DataSplit, load_iris_data, split_data
from .experiment import build_model_pipeline, run_experiment

__all__ = [
    "DataSplit",
    "IrisData",
    "build_model_pipeline",
    "load_iris_data",
    "run_experiment",
    "split_data",
]
