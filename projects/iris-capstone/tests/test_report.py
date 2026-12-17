import json
import tempfile
import unittest
from pathlib import Path

from iris_lab.experiment import run_experiment
from iris_lab.report import write_report


class IrisReportTests(unittest.TestCase):
    def test_report_is_written_as_utf8_json(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "nested" / "experiment.json"
            report = run_experiment()
            written = write_report(report, path)

            self.assertEqual(written, path)
            parsed = json.loads(path.read_text(encoding="utf-8"))
            self.assertEqual(parsed["schema_version"], 1)
            self.assertEqual(parsed["dataset"]["samples"], 150)
            self.assertNotIn(".tmp", path.name)

    def test_non_finite_report_values_are_rejected_before_destination_changes(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "experiment.json"
            path.write_text("keep this report", encoding="utf-8")
            with self.assertRaises(OSError):
                write_report({"metric": float("nan")}, path)
            self.assertEqual(path.read_text(encoding="utf-8"), "keep this report")


if __name__ == "__main__":
    unittest.main()
