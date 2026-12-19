import tempfile
import unittest
from pathlib import Path

from main import run_cli
from studytrack.storage import load_tasks


class StudyTrackCliTests(unittest.TestCase):
    def test_user_can_add_list_and_reload_a_persian_task(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "tasks.json"
            answers = iter(["1", "مرور حلقه‌ها", "Python", "2", "0"])
            output: list[str] = []

            result = run_cli(
                path,
                input_fn=lambda _prompt: next(answers),
                output_fn=output.append,
            )

            self.assertEqual(result, 0)
            tasks = load_tasks(path)
            self.assertEqual(len(tasks), 1)
            self.assertEqual(tasks[0].title, "مرور حلقه‌ها")
            self.assertTrue(any("مورد ثبت شد" in line for line in output))
            self.assertTrue(any(tasks[0].id in line for line in output))

    def test_corrupt_file_exits_without_modifying_it(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "tasks.json"
            path.write_text("{bad", encoding="utf-8")
            output: list[str] = []
            result = run_cli(path, input_fn=lambda _prompt: "0", output_fn=output.append)
            self.assertEqual(result, 1)
            self.assertEqual(path.read_text(encoding="utf-8"), "{bad")


    def test_completion_survives_cli_restart_and_updates_summary(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "tasks.json"
            first_answers = iter(["1", "تمرین تست", "Python", "0"])
            first_output: list[str] = []
            run_cli(path, input_fn=lambda _prompt: next(first_answers), output_fn=first_output.append)

            created_line = next(line for line in first_output if line.startswith("مورد ثبت شد. شناسه: "))
            task_id = created_line.split(": ", 1)[1]

            second_answers = iter(["3", task_id, "4", "0"])
            second_output: list[str] = []
            result = run_cli(
                path,
                input_fn=lambda _prompt: next(second_answers),
                output_fn=second_output.append,
            )

            self.assertEqual(result, 0)
            self.assertTrue(load_tasks(path)[0].done)
            self.assertTrue(any("وضعیت مورد با موفقیت" in line for line in second_output))
            self.assertTrue(any("کل: 1 | تکمیل‌شده: 1 | باقی‌مانده: 0" in line for line in second_output))


if __name__ == "__main__":
    unittest.main()
