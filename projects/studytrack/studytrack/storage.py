from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path
from typing import Iterable

from .models import Task, ValidationError


SCHEMA_VERSION = 1


class StorageError(OSError):
    """Raised when the task file cannot be read or safely written."""


class DataFormatError(StorageError):
    """Raised when the task file contains invalid or unsupported data."""


def load_tasks(path: str | Path) -> list[Task]:
    file_path = Path(path)
    try:
        raw_text = file_path.read_text(encoding="utf-8")
    except FileNotFoundError:
        return []
    except UnicodeDecodeError as exc:
        raise DataFormatError("فایل داده UTF-8 معتبر نیست؛ فایل را بازنویسی نکردیم.") from exc
    except OSError as exc:
        raise StorageError(f"خواندن فایل ممکن نشد: {exc}") from exc

    try:
        payload = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        raise DataFormatError("ساختار JSON خراب است؛ فایل اصلی دست‌نخورده باقی ماند.") from exc

    if (
        not isinstance(payload, dict)
        or set(payload) != {"schema_version", "tasks"}
        or type(payload.get("schema_version")) is not int
        or payload.get("schema_version") != SCHEMA_VERSION
        or not isinstance(payload.get("tasks"), list)
    ):
        raise DataFormatError("ساختار یا نسخهٔ فایل داده پشتیبانی نمی‌شود؛ فایل بازنویسی نشد.")

    tasks: list[Task] = []
    seen_ids: set[str] = set()
    for index, record in enumerate(payload["tasks"], start=1):
        try:
            task = Task.from_dict(record)
        except ValidationError as exc:
            raise DataFormatError(f"مورد شمارهٔ {index} معتبر نیست: {exc}") from exc

        if task.id in seen_ids:
            raise DataFormatError(f"شناسهٔ تکراری در مورد شمارهٔ {index} پیدا شد.")
        seen_ids.add(task.id)
        tasks.append(task)

    return tasks


def save_tasks(tasks: Iterable[Task], path: str | Path) -> None:
    file_path = Path(path)
    temporary_path: Path | None = None

    payload = {
        "schema_version": SCHEMA_VERSION,
        "tasks": [task.to_dict() for task in tasks],
    }

    try:
        file_path.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            newline="\n",
            dir=file_path.parent,
            prefix=f".{file_path.name}.",
            suffix=".tmp",
            delete=False,
        ) as temporary_file:
            temporary_path = Path(temporary_file.name)
            json.dump(payload, temporary_file, ensure_ascii=False, indent=2)
            temporary_file.write("\n")
            temporary_file.flush()
            os.fsync(temporary_file.fileno())

        os.replace(temporary_path, file_path)
        temporary_path = None
    except (OSError, TypeError, ValueError) as exc:
        raise StorageError(f"ذخیره‌سازی امن فایل انجام نشد: {exc}") from exc
    finally:
        if temporary_path is not None:
            try:
                temporary_path.unlink(missing_ok=True)
            except OSError:
                pass
