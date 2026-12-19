from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path
from typing import Any


def write_report(report: dict[str, Any], output_path: str | Path) -> Path:
    """Write strict JSON atomically so an interrupted run leaves no partial report."""
    path = Path(output_path)
    temporary_path: Path | None = None

    try:
        # Validate serializability before touching the destination file.
        serialized = json.dumps(
            report,
            ensure_ascii=False,
            indent=2,
            allow_nan=False,
        )

        path.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            newline="\n",
            dir=path.parent,
            prefix=f".{path.name}.",
            suffix=".tmp",
            delete=False,
        ) as temporary_file:
            temporary_path = Path(temporary_file.name)
            temporary_file.write(serialized)
            temporary_file.write("\n")
            temporary_file.flush()
            os.fsync(temporary_file.fileno())

        os.replace(temporary_path, path)
        temporary_path = None
        return path
    except (OSError, TypeError, ValueError) as exc:
        raise OSError(f"Could not safely write experiment report: {exc}") from exc
    finally:
        if temporary_path is not None:
            try:
                temporary_path.unlink(missing_ok=True)
            except OSError:
                pass
