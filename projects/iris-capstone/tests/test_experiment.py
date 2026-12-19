import unittest

import numpy as np
from sklearn.dummy import DummyClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from iris_lab.data import load_iris_data, split_data
from iris_lab.experiment import build_model_pipeline, run_experiment


class IrisExperimentTests(unittest.TestCase):
    def test_pipeline_keeps_scaling_inside_model(self) -> None:
        pipeline = build_model_pipeline(random_state=42)
        self.assertIsInstance(pipeline, Pipeline)
        self.assertIsInstance(pipeline.named_steps["scaler"], StandardScaler)

        dataset = load_iris_data()
        split = split_data(dataset)
        pipeline.fit(split.X_train, split.y_train)

        np.testing.assert_allclose(
            pipeline.named_steps["scaler"].mean_,
            split.X_train.mean(axis=0).to_numpy(),
            rtol=1e-10,
            atol=1e-10,
        )

    def test_experiment_compares_baseline_and_model_on_same_holdout(self) -> None:
        result = run_experiment()
        self.assertEqual(result["schema_version"], 1)
        self.assertEqual(result["split"]["train_samples"], 112)
        self.assertEqual(result["split"]["test_samples"], 38)
        self.assertEqual(result["cross_validation"]["scoring"], "accuracy")
        self.assertEqual(len(result["cross_validation"]["scores"]), 5)
        self.assertTrue(all(0 <= score <= 1 for score in result["cross_validation"]["scores"]))

        for section in ("baseline", "model"):
            self.assertTrue(0 <= result[section]["accuracy"] <= 1)
            self.assertTrue(0 <= result[section]["macro_precision"] <= 1)
            self.assertTrue(0 <= result[section]["macro_recall"] <= 1)
            self.assertTrue(0 <= result[section]["macro_f1"] <= 1)
            matrix = result[section]["confusion_matrix"]
            self.assertEqual(len(matrix), 3)
            self.assertTrue(all(len(row) == 3 for row in matrix))
            self.assertEqual(sum(sum(row) for row in matrix), 38)

    def test_report_discloses_methodology_and_test_set_boundary(self) -> None:
        result = run_experiment()
        self.assertTrue(result["methodology"]["stratified_holdout"])
        self.assertFalse(result["methodology"]["test_set_used_for_model_selection"])
        self.assertIn("Pipeline", result["methodology"]["preprocessing"])
        self.assertIn("training split", result["cross_validation"]["note"])

    def test_invalid_cross_validation_fold_count_is_rejected(self) -> None:
        for bad_folds in (0, 1, True, 2.5):
            with self.subTest(cv_folds=bad_folds):
                with self.assertRaises(ValueError):
                    run_experiment(cv_folds=bad_folds)  # type: ignore[arg-type]


if __name__ == "__main__":
    unittest.main()
