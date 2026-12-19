from __future__ import annotations

import argparse
from pathlib import Path
from collections.abc import Callable, Sequence

from studytrack.models import ValidationError
from studytrack.services import add_task, mark_task_done, summarize_tasks
from studytrack.storage import StorageError, load_tasks, save_tasks


InputFunction = Callable[[str], str]
OutputFunction = Callable[[str], None]


def run_cli(
    data_path: str | Path,
    *,
    input_fn: InputFunction | None = None,
    output_fn: OutputFunction | None = None,
) -> int:
    ask = input if input_fn is None else input_fn
    show = print if output_fn is None else output_fn

    try:
        tasks = load_tasks(data_path)
    except StorageError as exc:
        show(f"خطا در خواندن داده‌ها: {exc}")
        show("برای جلوگیری از ازدست‌رفتن اطلاعات، فایل تغییر داده نشد.")
        return 1

    show("به StudyTrack خوش آمدی.")
    while True:
        show("\n1) افزودن مورد مطالعه")
        show("2) نمایش فهرست")
        show("3) تکمیل یک مورد")
        show("4) گزارش پیشرفت")
        show("0) خروج")
        choice = ask("انتخاب: ").strip()

        if choice == "1":
            title = ask("عنوان: ")
            topic = ask("موضوع: ")
            try:
                updated_tasks, created = add_task(tasks, title, topic)
                save_tasks(updated_tasks, data_path)
            except ValidationError as exc:
                show(f"ورودی نامعتبر: {exc}")
            except StorageError as exc:
                show(f"ذخیره‌سازی انجام نشد؛ فهرست قبلی حفظ شد: {exc}")
            else:
                tasks = updated_tasks
                show(f"مورد ثبت شد. شناسه: {created.id}")

        elif choice == "2":
            if not tasks:
                show("هنوز موردی ثبت نشده است.")
                continue

            for task in tasks:
                status = "تکمیل‌شده" if task.done else "در انتظار"
                show(f"{task.id} | {task.title} | {task.topic} | {status}")

        elif choice == "3":
            task_id = ask("شناسهٔ کامل مورد: ").strip()
            updated_tasks, found = mark_task_done(tasks, task_id)
            if not found:
                show("این شناسه در فهرست وجود ندارد.")
                continue

            selected = next(task for task in updated_tasks if task.id == task_id)
            if selected.done and any(task.id == task_id and task.done for task in tasks):
                show("این مورد قبلاً تکمیل شده است.")
                continue

            try:
                save_tasks(updated_tasks, data_path)
            except StorageError as exc:
                show(f"تغییر ذخیره نشد؛ فایل قبلی حفظ شد: {exc}")
            else:
                tasks = updated_tasks
                show("وضعیت مورد با موفقیت به‌روز شد.")

        elif choice == "4":
            summary = summarize_tasks(tasks)
            show(
                f"کل: {summary['total']} | "
                f"تکمیل‌شده: {summary['completed']} | "
                f"باقی‌مانده: {summary['remaining']}"
            )

        elif choice == "0":
            show("خروج از StudyTrack. موفق باشی!")
            return 0

        else:
            show("گزینه معتبر نیست؛ یکی از گزینه‌های منو را انتخاب کن.")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="مدیریت محلی موضوع‌های مطالعه با ذخیره‌سازی JSON"
    )
    parser.add_argument(
        "--data",
        type=Path,
        default=Path.home() / ".fraso-studytrack" / "tasks.json",
        help="مسیر فایل JSON داده‌ها (پیش‌فرض: پوشهٔ خانگی کاربر)",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    return run_cli(args.data.expanduser())


if __name__ == "__main__":
    raise SystemExit(main())
