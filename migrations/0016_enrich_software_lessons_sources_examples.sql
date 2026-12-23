-- Add official references to all 14 published Software lessons and
-- executable examples to the four lessons that did not have a fenced example.
-- Idempotent. Does not change publication state.

UPDATE lessons SET body_markdown = body_markdown || '

## نمونهٔ تکمیلی

برای اینکه معیار پذیرش قابل‌بررسی باشد، آن را به سه بخشِ وضعیت اولیه، اقدام و نتیجه تبدیل کن. این نمونه فقط معیارها را مدل می‌کند و چیزی را روی سیستم تغییر نمی‌دهد.

```python
from dataclasses import dataclass

@dataclass
class Criterion:
    given: str
    when: str
    then: str

criteria = [
    Criterion("فهرست کتاب خالی است", "کتاب تازه افزوده می‌شود", "یک کتاب با شناسهٔ یکتا نمایش داده می‌شود"),
    Criterion("شناسه وجود ندارد", "درخواست حذف می‌شود", "پیام روشن داده می‌شود و داده‌ها تغییر نمی‌کنند"),
]

for item in criteria:
    print("Given:", item.given)
    print("When:", item.when)
    print("Then:", item.then)
    print()
```

**نکتهٔ اجرایی:** معیار خوب باید قابل مشاهده و آزمون باشد؛ عباراتی مانند «سریع و زیبا باشد» را به زمان، رفتار و نتیجهٔ قابل‌اندازه‌گیری تبدیل کن.

## منابع رسمی و مطالعهٔ بیشتر

- [Python dataclasses](https://docs.python.org/3/library/dataclasses.html)
- [NASA Systems Engineering Handbook](https://www.nasa.gov/reference/systems-engineering-handbook/)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-1' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## نمونهٔ تکمیلی')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## نمونهٔ تکمیلی

الگوریتم بزرگ‌ترینِ سه عدد را ابتدا به صورت شبه‌کد درک کن، سپس همان منطق را به Python تبدیل کن.

```python
def largest_of_three(a, b, c):
    result = a
    if b > result:
        result = b
    if c > result:
        result = c
    return result

assert largest_of_three(4, 9, 2) == 9
assert largest_of_three(7, 7, 3) == 7
assert largest_of_three(-4, -2, -9) == -2
print("all examples passed")
```

**نکتهٔ اجرایی:** هر سه حالت عادی، برابر بودن دو عدد و عددهای منفی آزمایش شده‌اند؛ برای الگوریتم خودت هم ورودی و خروجی مرزی بنویس.

## منابع رسمی و مطالعهٔ بیشتر

- [Python control flow](https://docs.python.org/3/tutorial/controlflow.html)
- [Python built-in functions](https://docs.python.org/3/library/functions.html)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-2' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## نمونهٔ تکمیلی')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## نمونهٔ تکمیلی

یک مشخصات کوچک و قابل‌خواندن برای StudyTrack بساز. این داده‌ها هنوز برنامهٔ کامل نیستند؛ قرارداد نسخهٔ اول را روشن می‌کنند.

```python
import json

studytrack_spec = {
    "name": "StudyTrack",
    "version": "0.1",
    "features": ["add", "list", "complete", "summary"],
    "record_fields": ["id", "title", "topic", "completed"],
    "out_of_scope": ["user_accounts", "cloud_sync", "database"],
}

print(json.dumps(studytrack_spec, ensure_ascii=False, indent=2))
```

**نکتهٔ اجرایی:** قبل از کدنویسی، قابلیت‌های داخل دامنه و خارج از دامنه را از هم جدا کن. برای هر قابلیت دست‌کم یک معیار پذیرش بنویس.

## منابع رسمی و مطالعهٔ بیشتر

- [Python json](https://docs.python.org/3/library/json.html)
- [Python dataclasses](https://docs.python.org/3/library/dataclasses.html)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-12' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## نمونهٔ تکمیلی')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## نمونهٔ تکمیلی

یک تابع کوچک از رفتار StudyTrack را جدا کن و دو حالت اصلی و مرزی آن را با unittest بررسی کن.

```python
import unittest

def mark_completed(tasks, target_id):
    for task in tasks:
        if task["id"] == target_id:
            task["completed"] = True
            return True
    return False

class StudyTrackTests(unittest.TestCase):
    def test_existing_task_is_completed(self):
        tasks = [{"id": "t1", "completed": False}]
        self.assertTrue(mark_completed(tasks, "t1"))
        self.assertTrue(tasks[0]["completed"])

    def test_missing_task_is_not_found(self):
        tasks = [{"id": "t1", "completed": False}]
        self.assertFalse(mark_completed(tasks, "missing"))
        self.assertFalse(tasks[0]["completed"])

if __name__ == "__main__":
    unittest.main()
```

**نکتهٔ اجرایی:** این تابع نمونهٔ آموزشیِ مستقل است؛ هنگام اتصال به StudyTrack واقعی، قرارداد تغییر وضعیت و نگهداری داده را با API پروژه تطبیق بده. آزمون را با python -m unittest -v اجرا کن.

## منابع رسمی و مطالعهٔ بیشتر

- [Python unittest](https://docs.python.org/3/library/unittest.html)
- [Python packaging tutorial](https://packaging.python.org/en/latest/tutorials/packaging-projects/)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-14' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## نمونهٔ تکمیلی')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## منابع رسمی و مطالعهٔ بیشتر

- [Python built-in types](https://docs.python.org/3/library/stdtypes.html)
- [Python data model](https://docs.python.org/3/reference/datamodel.html)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-3' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## منابع رسمی و مطالعهٔ بیشتر')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## منابع رسمی و مطالعهٔ بیشتر

- [Python control flow](https://docs.python.org/3/tutorial/controlflow.html)
- [Python range](https://docs.python.org/3/library/stdtypes.html#range)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-4' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## منابع رسمی و مطالعهٔ بیشتر')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## منابع رسمی و مطالعهٔ بیشتر

- [Defining functions](https://docs.python.org/3/tutorial/controlflow.html#defining-functions)
- [Python modules](https://docs.python.org/3/tutorial/modules.html)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-5' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## منابع رسمی و مطالعهٔ بیشتر')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## منابع رسمی و مطالعهٔ بیشتر

- [Python data structures](https://docs.python.org/3/tutorial/datastructures.html)
- [Built-in collection types](https://docs.python.org/3/library/stdtypes.html)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-6' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## منابع رسمی و مطالعهٔ بیشتر')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## منابع رسمی و مطالعهٔ بیشتر

- [Pro Git book](https://git-scm.com/book/en/v2)
- [Git reference](https://git-scm.com/docs)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-7' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## منابع رسمی و مطالعهٔ بیشتر')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## منابع رسمی و مطالعهٔ بیشتر

- [Python unittest](https://docs.python.org/3/library/unittest.html)
- [pytest getting started](https://docs.pytest.org/en/stable/getting-started.html)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-8' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## منابع رسمی و مطالعهٔ بیشتر')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## منابع رسمی و مطالعهٔ بیشتر

- [Python debugger pdb](https://docs.python.org/3/library/pdb.html)
- [Python errors and exceptions](https://docs.python.org/3/tutorial/errors.html)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-9' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## منابع رسمی و مطالعهٔ بیشتر')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## منابع رسمی و مطالعهٔ بیشتر

- [Python input and output](https://docs.python.org/3/tutorial/inputoutput.html)
- [Python expressions](https://docs.python.org/3/reference/expressions.html)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-10' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## منابع رسمی و مطالعهٔ بیشتر')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## منابع رسمی و مطالعهٔ بیشتر

- [Python pathlib](https://docs.python.org/3/library/pathlib.html)
- [Python json](https://docs.python.org/3/library/json.html)
- [Python exceptions](https://docs.python.org/3/tutorial/errors.html)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-11' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## منابع رسمی و مطالعهٔ بیشتر')=0;

UPDATE lessons SET body_markdown = body_markdown || '

## منابع رسمی و مطالعهٔ بیشتر

- [Python modules](https://docs.python.org/3/tutorial/modules.html)
- [Python packaging tutorial](https://packaging.python.org/en/latest/tutorials/packaging-projects/)
', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-13' AND course_id='course-software' AND status='published' AND length(trim(body_markdown))>0 AND instr(body_markdown,'## منابع رسمی و مطالعهٔ بیشتر')=0;

