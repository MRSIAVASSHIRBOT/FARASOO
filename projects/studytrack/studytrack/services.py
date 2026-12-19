from __future__ import annotations

from datetime import datetime

from .models import Task, create_task


def add_task(
    tasks: list[Task],
    title: str,
    topic: str,
    *,
    now: datetime | None = None,
) -> tuple[list[Task], Task]:
    """Return a new task list; the caller's original list is not mutated."""
    task = create_task(title, topic, now=now)
    return [*tasks, task], task


def mark_task_done(tasks: list[Task], task_id: str) -> tuple[list[Task], bool]:
    """Mark a matching task as done. Return (new_list, task_was_found)."""
    found = False
    updated: list[Task] = []

    for task in tasks:
        if task.id == task_id:
            found = True
            updated.append(task if task.done else Task(
                id=task.id,
                title=task.title,
                topic=task.topic,
                done=True,
                created_at=task.created_at,
            ))
        else:
            updated.append(task)

    return updated, found


def summarize_tasks(tasks: list[Task]) -> dict[str, int]:
    completed = sum(task.done for task in tasks)
    total = len(tasks)
    return {
        "total": total,
        "completed": completed,
        "remaining": total - completed,
    }
