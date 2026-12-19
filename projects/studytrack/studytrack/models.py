from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4


class ValidationError(ValueError):
    """Raised when a task does not satisfy the domain rules."""


def _clean_required_text(value: str, field_name: str) -> str:
    if not isinstance(value, str):
        raise ValidationError(f"{field_name} باید متن باشد.")
    cleaned = value.strip()
    if not cleaned:
        raise ValidationError(f"{field_name} نمی‌تواند خالی باشد.")
    return cleaned


@dataclass(frozen=True, slots=True)
class Task:
    id: str
    title: str
    topic: str
    done: bool
    created_at: str

    def __post_init__(self) -> None:
        _clean_required_text(self.id, "شناسه")
        _clean_required_text(self.title, "عنوان")
        _clean_required_text(self.topic, "موضوع")

        if not isinstance(self.done, bool):
            raise ValidationError("وضعیت تکمیل باید درست یا نادرست باشد.")
        if not isinstance(self.created_at, str):
            raise ValidationError("زمان ایجاد باید متن ISO-8601 باشد.")

        try:
            timestamp = datetime.fromisoformat(self.created_at.replace("Z", "+00:00"))
        except ValueError as exc:
            raise ValidationError("زمان ایجاد معتبر نیست.") from exc

        if timestamp.tzinfo is None or timestamp.utcoffset() is None:
            raise ValidationError("زمان ایجاد باید منطقهٔ زمانی داشته باشد.")

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "title": self.title,
            "topic": self.topic,
            "done": self.done,
            "created_at": self.created_at,
        }

    @classmethod
    def from_dict(cls, value: Any) -> "Task":
        required = {"id", "title", "topic", "done", "created_at"}
        if not isinstance(value, dict) or set(value) != required:
            raise ValidationError("ساختار یک مورد ذخیره‌شده معتبر نیست.")

        return cls(
            id=value["id"],
            title=value["title"],
            topic=value["topic"],
            done=value["done"],
            created_at=value["created_at"],
        )


def create_task(
    title: str,
    topic: str,
    *,
    task_id: str | None = None,
    now: datetime | None = None,
) -> Task:
    cleaned_title = _clean_required_text(title, "عنوان")
    cleaned_topic = _clean_required_text(topic, "موضوع")
    timestamp = now or datetime.now(timezone.utc)

    if timestamp.tzinfo is None or timestamp.utcoffset() is None:
        raise ValidationError("زمان ایجاد باید منطقهٔ زمانی داشته باشد.")

    return Task(
        id=task_id or uuid4().hex,
        title=cleaned_title,
        topic=cleaned_topic,
        done=False,
        created_at=timestamp.astimezone(timezone.utc).isoformat(timespec="seconds"),
    )
