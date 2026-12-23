-- Add practical examples and official references to all published AI and Systems micro-lessons.
-- No publication status changes. Linux commands are read-only or explicitly loopback-bound.
-- Idempotent: a lesson is updated only if the enrichment section is absent.

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

یک ویژگی را از داده‌ها استخراج کن و مقدار گمشده را آگاهانه کنار بگذار.

```python
records = [{"name": "آوا", "score": 18}, {"name": "رها", "score": 16}, {"name": "سام", "score": None}]
scores = [r["score"] for r in records if r["score"] is not None]
print("valid:", len(scores), "average:", sum(scores) / len(scores))
```

**نکتهٔ اجرایی:** این مثال فقط آماده‌سازی داده است؛ دلیل مقدار گمشده و سیاست حذف یا جایگزینی را ثبت کن.

## منابع رسمی

- [Python data structures](https://docs.python.org/3/tutorial/datastructures.html)
- [pandas getting started](https://pandas.pydata.org/docs/getting_started/)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-1'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

shape آرایه را بخوان و ضرب داخلی دو بردار را حساب کن.

```python
import numpy as np
x = np.array([1.0, 2.0, 3.0])
w = np.array([0.2, 0.5, -0.1])
print("shape:", x.shape)
print("dot:", x @ w)
```

**نکتهٔ اجرایی:** پیش از عملیات، shape و نوع داده را بررسی کن؛ خطای شکل آرایه‌ها رایج است.

## منابع رسمی

- [NumPy quickstart](https://numpy.org/doc/stable/user/quickstart.html)
- [NumPy broadcasting](https://numpy.org/doc/stable/user/basics.broadcasting.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-2'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

میانگین، میانه و انحراف معیار را کنار هم محاسبه کن.

```python
from statistics import mean, median, pstdev
scores = [12, 15, 17, 18, 18]
print(mean(scores), median(scores), round(pstdev(scores), 2))
```

**نکتهٔ اجرایی:** میانگین به مقدارهای دورافتاده حساس است؛ میانه و پراکندگی را هم گزارش کن.

## منابع رسمی

- [Python statistics module](https://docs.python.org/3/library/statistics.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-3'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

داده را به آموزش و آزمون تقسیم کن و مدل را فقط با دادهٔ آموزش fit کن.

```python
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
X, y = load_iris(return_X_y=True)
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)
model = LogisticRegression(max_iter=1000).fit(Xtr, ytr)
print(round(model.score(Xte, yte), 3))
```

**نکتهٔ اجرایی:** این امتیاز فقط برای همین تقسیم داده است؛ برای مقایسهٔ پایدارتر از اعتبارسنجی متقاطع و چند معیار استفاده کن.

## منابع رسمی

- [scikit-learn getting started](https://scikit-learn.org/stable/getting_started.html)
- [train_test_split](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.train_test_split.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-4'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

امتیاز آموزش را با امتیاز اعتبارسنجی مقایسه کن؛ فاصلهٔ زیاد می‌تواند نشانهٔ بیش‌برازش باشد.

```python
from sklearn.datasets import load_iris
from sklearn.model_selection import cross_val_score
from sklearn.tree import DecisionTreeClassifier
X, y = load_iris(return_X_y=True)
for depth in (1, 3, None):
    model = DecisionTreeClassifier(max_depth=depth, random_state=42)
    model.fit(X, y)
    train = model.score(X, y)
    cv = cross_val_score(model, X, y, cv=5).mean()
    print(depth, round(train, 3), round(cv, 3))
```

**نکتهٔ اجرایی:** امتیاز آموزش به‌تنهایی معیار کیفیت نیست؛ آزمون نهایی را برای گزارش پایانی نگه دار.

## منابع رسمی

- [Cross-validation in scikit-learn](https://scikit-learn.org/stable/modules/cross_validation.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-5'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

ماتریس درهم‌ریختگی و precision، recall و F1 را مشاهده کن.

```python
from sklearn.metrics import classification_report, confusion_matrix
y_true = [0, 0, 1, 1, 2, 2]
y_pred = [0, 1, 1, 1, 0, 2]
print(confusion_matrix(y_true, y_pred))
print(classification_report(y_true, y_pred, zero_division=0))
```

**نکتهٔ اجرایی:** در دادهٔ نامتوازن، accuracy می‌تواند گمراه‌کننده باشد؛ معیار را با هزینهٔ خطا انتخاب کن.

## منابع رسمی

- [Model evaluation](https://scikit-learn.org/stable/modules/model_evaluation.html)
- [classification_report](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.classification_report.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-6'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

یک نورون ساده را با جمع وزن‌دار ورودی‌ها و تابع ReLU محاسبه کن.

```python
x1, x2 = 0.6, 0.2
w1, w2, bias = 0.5, -0.3, 0.1
z = x1*w1 + x2*w2 + bias
output = max(0.0, z)
print("sum:", round(z, 3), "ReLU:", round(output, 3))
```

**نکتهٔ اجرایی:** این مثال فقط گذر رو به جلو را نشان می‌دهد؛ وزن‌ها آموزش ندیده‌اند.

## منابع رسمی

- [PyTorch Learn the Basics](https://docs.pytorch.org/tutorials/beginner/basics/intro.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-7'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

Tokenizer متن را به شناسه‌های قابل‌پردازش برای مدل تبدیل می‌کند؛ token الزاماً معادل یک کلمه نیست.

```python
from transformers import AutoTokenizer
tokenizer = AutoTokenizer.from_pretrained("distilbert/distilbert-base-uncased")
encoded = tokenizer("Models process token sequences, not plain words.")
print(encoded["input_ids"])
print(tokenizer.convert_ids_to_tokens(encoded["input_ids"]))
```

**نکتهٔ اجرایی:** برای اجرا به Transformers و دریافت فایل‌های tokenizer نیاز است؛ دادهٔ خصوصی را در سرویس بیرونی وارد نکن.

## منابع رسمی

- [Hugging Face Tokenizer](https://huggingface.co/docs/transformers/main_classes/tokenizer)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-8'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

موارد عادی، مبهم و خارج از دامنه را از قبل تعریف و خروجی واقعی را با انتظار مقایسه کن.

```python
cases = [
    {"case": "معمول", "expected": "پاسخ معتبر", "actual": "پاسخ معتبر"},
    {"case": "مبهم", "expected": "شفاف‌سازی", "actual": "حدس"},
    {"case": "خارج از دامنه", "expected": "اعلام محدودیت", "actual": "اعلام محدودیت"},
]
for item in cases:
    ok = item["expected"] == item["actual"]
    print(item["case"], "PASS" if ok else "REVIEW")
```

**نکتهٔ اجرایی:** این harness مدل را اجرا نمی‌کند؛ قالب ثبت آزمون است. ارزیابی واقعی به مجموعه‌دادهٔ متنوع و بازبینی انسانی نیاز دارد.

## منابع رسمی

- [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-9'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

نوع ستون، مقدار گمشده و خلاصهٔ توزیع را پیش از آموزش مدل بررسی کن.

```python
import pandas as pd
df = pd.read_csv("samples.csv")
print(df.dtypes)
print(df.isna().sum())
print(df.describe(include="all"))
print(df["species"].value_counts(dropna=False))
```

**نکتهٔ اجرایی:** نام فایل و ستون‌ها را با CSV خودت هماهنگ کن؛ قبل از حذف مقدارها، معنای آن‌ها را بررسی کن.

## منابع رسمی

- [pandas getting started](https://pandas.pydata.org/docs/getting_started/)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-10'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

رگرسیون مقدار عددی پیوسته را پیش‌بینی می‌کند؛ طبقه‌بندی یک برچسب را.

```python
from sklearn.linear_model import LinearRegression, LogisticRegression
reg = LinearRegression().fit([[1], [2], [3]], [2, 4, 6])
print("regression:", reg.predict([[4]])[0])
clf = LogisticRegression().fit([[0], [1], [2], [3]], [0, 0, 1, 1])
print("classification:", clf.predict([[2.5]])[0])
```

**نکتهٔ اجرایی:** این دادهٔ بسیار کوچک فقط تفاوت API را نشان می‌دهد؛ برای نتیجهٔ معتبر از آزمون و معیار متناسب استفاده کن.

## منابع رسمی

- [scikit-learn getting started](https://scikit-learn.org/stable/getting_started.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-11'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

Pipeline باعث می‌شود scaler در هر fold فقط روی بخش آموزش همان fold fit شود.

```python
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
X, y = load_iris(return_X_y=True)
pipe = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))
scores = cross_val_score(pipe, X, y, cv=5)
print(scores.round(3), round(scores.mean(), 3))
```

**نکتهٔ اجرایی:** اگر scaler را پیش از cross-validation روی کل داده fit کنی، اطلاعات اعتبارسنجی به آموزش نشت می‌کند.

## منابع رسمی

- [scikit-learn common pitfalls](https://scikit-learn.org/stable/common_pitfalls.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-12'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

گرادیان مشتق loss نسبت به w است و گام یادگیری اندازهٔ تغییر را کنترل می‌کند.

```python
w = 0.0
learning_rate = 0.1
for step in range(10):
    loss = (w - 3) ** 2
    gradient = 2 * (w - 3)
    w -= learning_rate * gradient
    print(step, round(loss, 4), round(w, 4))
```

**نکتهٔ اجرایی:** نرخ یادگیری بیش از حد بزرگ می‌تواند آموزش را ناپایدار کند؛ این مثال تابعی ساده را بررسی می‌کند.

## منابع رسمی

- [PyTorch optimization tutorial](https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-13'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

Autograd مشتق loss را نسبت به weight محاسبه می‌کند؛ این یک مثال اسکالر از forward و backward است.

```python
import torch
weight = torch.tensor(2.0, requires_grad=True)
x, target = torch.tensor(3.0), torch.tensor(10.0)
prediction = weight * x
loss = (prediction - target) ** 2
loss.backward()
print("loss:", loss.item(), "gradient:", weight.grad.item())
```

**نکتهٔ اجرایی:** پس از backward گرادیان در weight.grad قرار می‌گیرد؛ در حلقهٔ آموزش واقعی گرادیان‌ها را در هر گام پاک می‌کنند.

## منابع رسمی

- [PyTorch autograd](https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-14'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

این baseline واژگانی با TF-IDF و cosine similarity کار می‌کند؛ embedding عصبی نیست.

```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
docs = ["Python برای تحلیل داده", "شبکه و آدرس IP", "یادگیری ماشین"]
vectorizer = TfidfVectorizer()
matrix = vectorizer.fit_transform(docs)
query = vectorizer.transform(["تحلیل داده با یادگیری ماشین"])
scores = cosine_similarity(query, matrix).ravel()
for i in scores.argsort()[::-1]:
    print(round(scores[i], 3), docs[i])
```

**نکتهٔ اجرایی:** TF-IDF به هم‌پوشانی واژه‌ها حساس است؛ برای بازیابی معنایی واقعی به embedding model و ارزیابی نیاز داری.

## منابع رسمی

- [Cosine similarity](https://scikit-learn.org/stable/modules/metrics.html#cosine-similarity)
- [Hugging Face Tokenizer](https://huggingface.co/docs/transformers/main_classes/tokenizer)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-15'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

پیش از آموزش، تعداد نمونه‌ها، ویژگی‌ها، نام کلاس‌ها و توزیع برچسب‌ها را ثبت کن.

```python
from sklearn.datasets import load_iris
iris = load_iris(as_frame=True)
X, y = iris.data, iris.target
print("shape:", X.shape)
print("features:", list(X.columns))
print("classes:", list(iris.target_names))
print(y.value_counts().sort_index())
```

**نکتهٔ اجرایی:** این مرحله فقط شناخت داده است؛ هنوز مدل را آموزش نده و دادهٔ آزمون را برای تصمیم‌های مکرر مصرف نکن.

## منابع رسمی

- [scikit-learn load_iris](https://scikit-learn.org/stable/modules/generated/sklearn.datasets.load_iris.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-16'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

پس از جداسازی داده، مدل را روی train آموزش بده و گزارش را فقط برای test محاسبه کن.

```python
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
iris = load_iris()
Xtr, Xte, ytr, yte = train_test_split(iris.data, iris.target, test_size=0.25, random_state=42, stratify=iris.target)
model = LogisticRegression(max_iter=1000).fit(Xtr, ytr)
print(classification_report(yte, model.predict(Xte), target_names=iris.target_names))
```

**نکتهٔ اجرایی:** گزارش را با توزیع کلاس‌ها و خطاهای مهم بخوان؛ یک امتیاز کلی جای تحلیل نمونه‌های اشتباه را نمی‌گیرد.

## منابع رسمی

- [classification_report](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.classification_report.html)
- [train_test_split](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.train_test_split.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-17'
  AND course_id = 'course-ai'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

این تمرین فقط در پوشه‌ای که خودت می‌سازی فایل ایجاد می‌کند؛ به پوشه‌های سیستمی دست نمی‌زند.

```python
from pathlib import Path
lab = Path.home() / "fraso-lab" / "notes"
lab.mkdir(parents=True, exist_ok=True)
plan = lab / "plan.txt"
plan.write_text("آزمایش مسیرها\n", encoding="utf-8")
print(plan.exists(), plan.resolve())
```

**نکتهٔ اجرایی:** مسیر نسبی به پوشهٔ جاری وابسته است؛ مسیر مطلق را برای ثبت نتیجه چاپ کن.

## منابع رسمی

- [Python pathlib](https://docs.python.org/3/library/pathlib.html)
- [Linux ls manual](https://man7.org/linux/man-pages/man1/ls.1.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-1'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

این دستورها وضعیت پردازه‌ها و سرویس‌های فعال را فقط مشاهده می‌کنند و تنظیم سیستم را تغییر نمی‌دهند.

```bash
ps -eo pid,comm,stat --sort=comm | head
systemctl --type=service --state=running --no-pager | head
```

**نکتهٔ اجرایی:** PID شناسهٔ پردازه است؛ پیش از هر اقدام مدیریتی، نام سرویس و اثر آن را بشناس.

## منابع رسمی

- [Linux ps manual](https://www.man7.org/linux/man-pages/man1/ps.1.html)
- [systemd systemctl](https://www.freedesktop.org/software/systemd/man/latest/systemctl.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-2'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

کاربر و گروه جاری و سپس مجوز یک فایل تمرینی را مشاهده کن؛ در این نمونه مجوزی تغییر نمی‌کند.

```bash
id
groups
printf "practice\n" > "$HOME/fraso-permissions.txt"
ls -l "$HOME/fraso-permissions.txt"
stat "$HOME/fraso-permissions.txt"
```

**نکتهٔ اجرایی:** برای این مرحله از chmod یا chown استفاده نکن؛ هدف خواندن مالک و مجوزهاست.

## منابع رسمی

- [Linux id manual](https://man7.org/linux/man-pages/man1/id.1.html)
- [Linux ls manual](https://man7.org/linux/man-pages/man1/ls.1.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-3'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

این نمونه یک پوشهٔ تمرینی در home خودت می‌سازد و با printf و cat فایل متنی را می‌خواند.

```bash
mkdir -p "$HOME/fraso-lab"
printf "اولین یادداشت خط فرمان\n" > "$HOME/fraso-lab/hello.txt"
cat "$HOME/fraso-lab/hello.txt"
pwd
```

**نکتهٔ اجرایی:** علامت > محتوای فایل مقصد را جایگزین می‌کند؛ فقط در فایل تمرینی خودت از آن استفاده کن.

## منابع رسمی

- [GNU Bash manual](https://www.gnu.org/software/bash/manual/bash.html)
- [Linux pwd manual](https://man7.org/linux/man-pages/man1/pwd.1.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-10'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

این دستورها چند خط آخر journal و فهرستی از بسته‌های نصب‌شده را می‌خوانند؛ بسته‌ای نصب یا حذف نمی‌شود.

```bash
journalctl -n 20 --no-pager
dpkg-query -W | head
```

**نکتهٔ اجرایی:** لاگ‌ها ممکن است اطلاعات محیط را نشان دهند؛ هنگام انتشار خروجی، نام کاربر و دادهٔ خصوصی را حذف کن.

## منابع رسمی

- [systemd journalctl](https://www.freedesktop.org/software/systemd/man/latest/journalctl.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-11'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

ماژول ipaddress آدرس میزبان را با پیشوند شبکه تفسیر و آدرس network و broadcast را محاسبه می‌کند.

```python
from ipaddress import ip_interface
interface = ip_interface("192.168.10.25/24")
network = interface.network
print(network.network_address)
print(network.broadcast_address)
print(interface.ip in network)
```

**نکتهٔ اجرایی:** این نمونه برای IPv4 و یک شبکهٔ معمولی /24 است؛ قواعد همهٔ prefixها، به‌ویژه /31 و /32، یکسان نیستند.

## منابع رسمی

- [Python ipaddress](https://docs.python.org/3/library/ipaddress.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-4'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

ابتدا نام دامنه را به آدرس تبدیل کن، سپس فقط headerهای پاسخ HTTP را درخواست بده و دو مرحله را جدا ثبت کن.

```bash
getent ahosts example.com
curl -I --max-time 5 https://example.com
```

**نکتهٔ اجرایی:** حل شدن DNS به معنی سالم بودن سرویس وب نیست؛ پاسخ HTTP را مستقل بررسی کن.

## منابع رسمی

- [Cloudflare DNS learning center](https://www.cloudflare.com/learning/dns/what-is-dns/)
- [MDN HTTP overview](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-5'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

عیب‌یابی را از وضعیت رابط و route شروع کن، بعد DNS و پاسخ سرویس را جداگانه بررسی کن. همهٔ دستورها مشاهده‌گرند.

```bash
ip -brief addr
ip route
getent ahosts example.com
curl -I --max-time 5 https://example.com
```

**نکتهٔ اجرایی:** هر خروجی فقط یک لایه را می‌سنجد؛ نتیجه‌ها را همراه زمان و خطای دقیق ثبت کن.

## منابع رسمی

- [Linux ip manual](https://www.man7.org/linux/man-pages/man8/ip.8.html)
- [MDN HTTP overview](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-6'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

ip link وضعیت رابط‌های لایهٔ پیوند، ip addr آدرس‌ها و ip neigh همسایه‌های ثبت‌شده را نشان می‌دهد.

```bash
ip -brief link
ip -brief addr
ip neigh show
```

**نکتهٔ اجرایی:** این فرمان‌ها فقط وضعیت دستگاه خودت را مشاهده می‌کنند؛ جدول neighbor با زمان تغییر می‌کند.

## منابع رسمی

- [Linux ip manual](https://www.man7.org/linux/man-pages/man8/ip.8.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-12'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

ss سوکت‌ها را گزارش می‌کند؛ با -l سوکت‌های در حال گوش‌دادن، با -t TCP و با -u UDP را محدود می‌کنی.

```bash
ss -tuln
ss -tn state established
```

**نکتهٔ اجرایی:** این گزارش مربوط به همان میزبان است و جایگزین آزمون دسترسی از دستگاه دیگر نیست.

## منابع رسمی

- [Linux ss manual](https://man7.org/linux/man-pages/man8/ss.8.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-13'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

سرور فقط روی loopback اجرا می‌شود تا از شبکه یا اینترنت قابل دسترسی نباشد؛ در ترمینال دوم درخواست بفرست.

```bash
# Terminal 1
python -m http.server 8000 --bind 127.0.0.1

# Terminal 2
curl -I http://127.0.0.1:8000/
```

**نکتهٔ اجرایی:** 127.0.0.1 فقط رابط loopback همان دستگاه است؛ برای تمرین مقدماتی سرویس را روی 0.0.0.0 منتشر نکن.

## منابع رسمی

- [Python http.server](https://docs.python.org/3/library/http.server.html)
- [MDN HTTP overview](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-7'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

درخواست verbose اطلاعات برقراری اتصال امن و پاسخ HTTP را نشان می‌دهد. خروجی گواهی را بخوان.

```bash
# Inspect response headers and TLS connection details
curl -I -v --max-time 8 https://example.com
```

**نکتهٔ اجرایی:** این اتصال به دامنهٔ عمومی نمونه است؛ گواهی و نام میزبان باید با همان دامنه مطابقت داشته باشند.

## منابع رسمی

- [MDN TLS guide](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Transport_Layer_Security)
- [Cloudflare HTTPS](https://www.cloudflare.com/learning/ssl/what-is-https/)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-8'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

این فرمان‌ها نمایی سریع از بار، حافظه، فضای ذخیره‌سازی و پردازه‌های پرمصرف می‌دهند؛ آن‌ها را در چند زمان مقایسه کن.

```bash
uptime
free -h
df -h
ps -eo pid,%cpu,%mem,comm --sort=-%cpu | head
```

**نکتهٔ اجرایی:** یک نمونهٔ لحظه‌ای برای نتیجه‌گیری کافی نیست؛ روند و تغییرات زمانی مهم‌اند.

## منابع رسمی

- [Linux ps manual](https://www.man7.org/linux/man-pages/man1/ps.1.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-9'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

این تمرین یک صفحه را فقط در پوشهٔ home و روی loopback سرو می‌کند؛ در ترمینال دوم کد پاسخ را ببین.

```bash
mkdir -p "$HOME/fraso-demo"
printf ''<h1>Local practice</h1>\n'' > "$HOME/fraso-demo/index.html"

# Terminal 1
python -m http.server 8000 --directory "$HOME/fraso-demo" --bind 127.0.0.1

# Terminal 2
curl -i http://127.0.0.1:8000/
```

**نکتهٔ اجرایی:** سرویس آزمایشی را با Ctrl+C متوقف کن و آدرس 127.0.0.1 را حفظ کن تا سرور ناخواسته در شبکه منتشر نشود.

## منابع رسمی

- [Python http.server](https://docs.python.org/3/library/http.server.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-14'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

در این مرحله فقط وضعیت پیکربندی دیوارهٔ آتش را می‌خوانیم؛ هیچ قاعده‌ای تغییر نمی‌کند.

```bash
# Read-only status view; availability depends on the distribution
sudo ufw status verbose

# If nftables is used, inspect the current ruleset
sudo nft list ruleset
```

**نکتهٔ اجرایی:** فرمان دوم ممکن است به دسترسی مدیریتی نیاز داشته باشد. هیچ دستور تغییر قاعده اجرا نکن؛ تغییر firewall باید با مجوز و طرح بازگشت انجام شود.

## منابع رسمی

- [Linux ip manual](https://www.man7.org/linux/man-pages/man8/ip.8.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-15'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

پیش از ساخت، دامنهٔ آزمایش را روی loopback محدود کن و برای هر جزء ورودی، خروجی و معیار پذیرش بنویس. این طرح فقط نمودار آموزشی است.

```text
مرورگر محلی
    |
    v
سرویس آزمایشی روی 127.0.0.1:8000
    |
    v
فایل‌های تمرینی در ~/fraso-demo/

معیارها:
- فقط loopback در دسترس باشد
- پاسخ HTTP ثبت شود
- توقف سرویس با Ctrl+C ممکن باشد
- دادهٔ شخصی در پوشهٔ تمرین نباشد
```

**نکتهٔ اجرایی:** قبل از کدنویسی، مرزهای محیط، مسئولیت هر جزء، دادهٔ مورد استفاده و روش توقف را مشخص کن.

## منابع رسمی

- [MDN HTTP overview](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-16'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

این build کوچک یک سرویس محلی را اجرا و پاسخ را بررسی می‌کند؛ برای دیدن درخواست‌ها در ترمینال دوم curl را اجرا کن.

```bash
mkdir -p "$HOME/fraso-demo"
printf ''<h1>Fraso local systems lab</h1>\n'' > "$HOME/fraso-demo/index.html"

# Terminal 1
python -m http.server 8000 --directory "$HOME/fraso-demo" --bind 127.0.0.1

# Terminal 2
curl -i http://127.0.0.1:8000/
```

**نکتهٔ اجرایی:** موفقیت این نمونه فقط اجرای یک فایل استاتیک محلی را نشان می‌دهد؛ هنوز احراز هویت، ذخیره‌سازی یا استقرار عمومی ندارد.

## منابع رسمی

- [Python http.server](https://docs.python.org/3/library/http.server.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-17'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

UPDATE lessons
SET body_markdown = body_markdown || '

## نمونهٔ اجرایی تکمیلی

با ترتیب ثابت از سرویس به سمت رابط شبکه حرکت کن. این زنجیره فقط مشاهده و درخواست محلی انجام می‌دهد.

```bash
curl -I --max-time 3 http://127.0.0.1:8000/
ss -ltn
ip route
getent ahosts example.com
```

**نکتهٔ اجرایی:** برای هر مرحله نتیجهٔ مورد انتظار، خروجی واقعی و زمان را ثبت کن؛ اگر یک مرحله شکست خورد، پیش از تغییر تنظیمات فرضیهٔ مشخص بساز.

## منابع رسمی

- [Linux ss manual](https://man7.org/linux/man-pages/man8/ss.8.html)
- [Linux ip manual](https://www.man7.org/linux/man-pages/man8/ip.8.html)
',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-18'
  AND course_id = 'course-systems'
  AND status = 'published'
  AND length(trim(body_markdown)) > 0
  AND instr(body_markdown, '## نمونهٔ اجرایی تکمیلی') = 0;

