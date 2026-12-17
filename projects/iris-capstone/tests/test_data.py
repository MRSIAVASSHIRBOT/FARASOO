import unittest

from iris_lab.data import load_iris_data, split_data


class IrisDataTests(unittest.TestCase):
    def test_bundled_dataset_has_expected_contract(self) -> None:
        dataset = load_iris_data()
        self.assertEqual(dataset.features.shape, (150, 4))
        self.assertEqual(len(dataset.target), 150)
        self.assertEqual(len(dataset.target_names), 3)
        self.assertEqual(dataset.features.isna().sum().sum(), 0)
        self.assertEqual(dataset.target.value_counts().sort_index().tolist(), [50, 50, 50])

    def test_split_is_deterministic_stratified_and_disjoint(self) -> None:
        dataset = load_iris_data()
        first = split_data(dataset, test_size=0.25, random_state=42)
        second = split_data(dataset, test_size=0.25, random_state=42)

        self.assertEqual(len(first.X_train), 112)
        self.assertEqual(len(first.X_test), 38)
        self.assertEqual(first.X_train.index.tolist(), second.X_train.index.tolist())
        self.assertEqual(first.X_test.index.tolist(), second.X_test.index.tolist())
        self.assertTrue(set(first.X_train.index).isdisjoint(first.X_test.index))

        test_counts = first.y_test.value_counts()
        self.assertLessEqual(int(test_counts.max() - test_counts.min()), 1)
        self.assertEqual(set(test_counts.index), {0, 1, 2})

    def test_invalid_split_configuration_is_rejected(self) -> None:
        dataset = load_iris_data()
        for bad_size in (0, 1, -0.1, 1.5, True, "0.25"):
            with self.subTest(test_size=bad_size):
                with self.assertRaises(ValueError):
                    split_data(dataset, test_size=bad_size)  # type: ignore[arg-type]

        with self.assertRaises(ValueError):
            split_data(dataset, random_state=-1)
        with self.assertRaises(ValueError):
            split_data(dataset, random_state=True)  # type: ignore[arg-type]


if __name__ == "__main__":
    unittest.main()
