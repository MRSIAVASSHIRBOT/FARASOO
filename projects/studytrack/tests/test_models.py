import unittest
from datetime import datetime, timezone

from studytrack.models import Task, ValidationError, create_task


class TaskModelTests(unittest.TestCase):
    def test_create_task_normalizes_text_and_uses_aware_utc_time(self) -> None:
        task = create_task(
            "  تمرین توابع  ",
            " Python ",
            task_id="task-001",
            now=datetime(2026, 12, 18, 8, 30, tzinfo=timezone.utc),
        )
        self.assertEqual(task.title, "تمرین توابع")
        self.assertEqual(task.topic, "Python")
        self.assertFalse(task.done)
        self.assertEqual(task.id, "task-001")
        self.assertTrue(task.created_at.endswith("+00:00"))

    def test_blank_title_or_topic_is_rejected(self) -> None:
        with self.assertRaises(ValidationError):
            create_task("   ", "Python")
        with self.assertRaises(ValidationError):
            create_task("Study", " ")

    def test_naive_timestamp_is_rejected(self) -> None:
        with self.assertRaises(ValidationError):
            create_task("Study", "Python", now=datetime(2026, 12, 18, 8, 30))

    def test_generated_ids_are_unique(self) -> None:
        first = create_task("one", "Python")
        second = create_task("two", "Python")
        self.assertNotEqual(first.id, second.id)

    def test_task_round_trip_preserves_persian_text(self) -> None:
        task = create_task("مرور شبکه", "سیستم‌عامل", task_id="task-fa")
        restored = Task.from_dict(task.to_dict())
        self.assertEqual(restored, task)

    def test_invalid_record_types_and_timestamp_are_rejected(self) -> None:
        valid = {
            "id": "task-1",
            "title": "Study",
            "topic": "Python",
            "done": False,
            "created_at": "2026-12-18T08:30:00+00:00",
        }
        for field, value in (("done", 1), ("title", None), ("created_at", "not-a-date")):
            record = dict(valid)
            record[field] = value
            with self.subTest(field=field):
                with self.assertRaises(ValidationError):
                    Task.from_dict(record)


if __name__ == "__main__":
    unittest.main()
