import json
import tempfile
import unittest
from pathlib import Path

from studytrack.models import create_task
from studytrack.storage import DataFormatError, StorageError, load_tasks, save_tasks


class TaskStorageTests(unittest.TestCase):
    def test_missing_file_starts_with_empty_list(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            self.assertEqual(load_tasks(Path(directory) / "missing.json"), [])

    def test_round_trip_preserves_unicode_and_completed_state(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "nested" / "tasks.json"
            task = create_task("تمرین پایتون", "مهندسی نرم‌افزار", task_id="fa-1")
            save_tasks([task], path)
            loaded = load_tasks(path)
            self.assertEqual(loaded, [task])
            self.assertIn("تمرین پایتون", path.read_text(encoding="utf-8"))

    def test_corrupt_json_is_not_silently_overwritten(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "tasks.json"
            original = "{ this is not JSON"
            path.write_text(original, encoding="utf-8")
            with self.assertRaises(DataFormatError):
                load_tasks(path)
            self.assertEqual(path.read_text(encoding="utf-8"), original)

    def test_unknown_schema_and_invalid_task_are_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "tasks.json"
            path.write_text(
                json.dumps({"schema_version": 2, "tasks": []}),
                encoding="utf-8",
            )
            with self.assertRaises(DataFormatError):
                load_tasks(path)

            path.write_text(
                json.dumps({"schema_version": True, "tasks": []}),
                encoding="utf-8",
            )
            with self.assertRaises(DataFormatError):
                load_tasks(path)

            path.write_text(
                json.dumps({"schema_version": 1, "tasks": [{"id": "broken"}]}),
                encoding="utf-8",
            )
            with self.assertRaises(DataFormatError):
                load_tasks(path)

    def test_write_failure_does_not_replace_an_existing_file(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            blocker = Path(directory) / "not-a-directory"
            original = "keep this file"
            blocker.write_text(original, encoding="utf-8")
            task = create_task("تمرین", "Python")
            with self.assertRaises(StorageError):
                save_tasks([task], blocker / "tasks.json")
            self.assertEqual(blocker.read_text(encoding="utf-8"), original)

    def test_duplicate_ids_are_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "tasks.json"
            task = create_task("one", "Python", task_id="same")
            path.write_text(
                json.dumps({
                    "schema_version": 1,
                    "tasks": [task.to_dict(), task.to_dict()],
                }),
                encoding="utf-8",
            )
            with self.assertRaises(DataFormatError):
                load_tasks(path)


if __name__ == "__main__":
    unittest.main()
