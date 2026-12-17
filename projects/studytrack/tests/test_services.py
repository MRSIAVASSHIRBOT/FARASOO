import unittest
from datetime import datetime, timezone

from studytrack.models import create_task
from studytrack.services import add_task, mark_task_done, summarize_tasks


class TaskServiceTests(unittest.TestCase):
    def test_add_task_does_not_mutate_original_list(self) -> None:
        original = [create_task("پایه", "Python", task_id="existing")]
        updated, created = add_task(
            original,
            "تمرین جدید",
            "توابع",
            now=datetime(2026, 12, 18, tzinfo=timezone.utc),
        )
        self.assertEqual(len(original), 1)
        self.assertEqual(len(updated), 2)
        self.assertEqual(updated[-1], created)
        self.assertNotEqual(updated[0].id, created.id)

    def test_mark_existing_task_done_and_missing_id(self) -> None:
        tasks = [create_task("تمرین", "Python", task_id="task-1")]
        updated, found = mark_task_done(tasks, "task-1")
        self.assertTrue(found)
        self.assertTrue(updated[0].done)
        self.assertFalse(tasks[0].done)

        unchanged, found = mark_task_done(tasks, "missing")
        self.assertFalse(found)
        self.assertEqual(unchanged, tasks)

    def test_mark_done_is_idempotent(self) -> None:
        tasks = [create_task("تمرین", "Python", task_id="task-1")]
        completed, found = mark_task_done(tasks, "task-1")
        repeated, found_again = mark_task_done(completed, "task-1")
        self.assertTrue(found)
        self.assertTrue(found_again)
        self.assertEqual(repeated, completed)

    def test_summary_handles_empty_and_mixed_lists(self) -> None:
        self.assertEqual(
            summarize_tasks([]),
            {"total": 0, "completed": 0, "remaining": 0},
        )
        tasks = [
            create_task("one", "Python", task_id="1"),
            create_task("two", "AI", task_id="2"),
        ]
        tasks, _ = mark_task_done(tasks, "1")
        self.assertEqual(
            summarize_tasks(tasks),
            {"total": 2, "completed": 1, "remaining": 1},
        )


if __name__ == "__main__":
    unittest.main()
