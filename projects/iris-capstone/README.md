# Iris Classification Lab — آکادمی هوش مصنوعی فراسو

این پروژه یک آزمایش کوچک و قابل‌تکرار طبقه‌بندی سه‌کلاسه روی مجموعه‌دادهٔ آموزشی Iris است. هدف یادگیری چرخهٔ داده تا ارزیابی، مقایسه با baseline، سنجه‌های چندکلاسه و جلوگیری از نشت داده است؛ نه ساخت محصولی برای تصمیم‌گیری واقعی.

## پیش‌نیاز
- Python 3.11 یا جدیدتر
- pip و محیط مجازی
- اتصال اینترنت فقط برای نصب وابستگی‌ها لازم است؛ دادهٔ Iris همراه scikit-learn نصب می‌شود و هنگام اجرای آزمایش از اینترنت دریافت نمی‌شود.

## نصب و اجرا

Windows PowerShell:

```powershell
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m iris_lab --output reports/experiment.json
```

Linux/macOS:

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m iris_lab --output reports/experiment.json
```

برای اجرای آزمون‌ها:

```bash
python -m unittest discover -s tests -v
```

تنظیمات آزمایش را می‌توان تغییر داد:

```bash
python -m iris_lab --test-size 0.25 --random-state 42 --cv-folds 5 --output reports/experiment.json
```

## چه اتفاقی می‌افتد؟

1. دادهٔ داخلی Iris بارگذاری و قرارداد آن بررسی می‌شود.
2. ویژگی‌ها و target به شکل stratified به train و test تقسیم می‌شوند.
3. یک DummyClassifier به‌عنوان baseline فقط روی train برازش می‌شود.
4. cross-validation پنج‌قسمتی فقط روی train اجرا می‌شود؛ هر fold نمونهٔ مستقل خودش را برای fit کردن StandardScaler دارد.
5. Pipeline شامل StandardScaler و LogisticRegression فقط روی train نهایی fit می‌شود.
6. هر دو baseline و مدل روی همان holdout test ارزیابی می‌شوند.
7. accuracy، macro precision، macro recall، macro F1، ماتریس درهم‌ریختگی، معیار هر کلاس و تنظیمات اجرا در JSON ذخیره می‌شوند.

## چرا Pipeline مهم است؟

میانگین و انحراف معیار برای StandardScaler از دادهٔ train یاد گرفته می‌شود. در cross-validation نیز هر fold یک scaler مستقل می‌سازد. این کار مانع استفادهٔ ناخواسته از اطلاعات test در پیش‌پردازش می‌شود. مجموعهٔ test برای انتخاب مدل یا تنظیم پارامترها استفاده نمی‌شود.

## ساختار

```text
iris-capstone/
├── requirements.txt
├── README.md
├── iris_lab/
│   ├── __init__.py
│   ├── __main__.py
│   ├── data.py
│   ├── experiment.py
│   └── report.py
└── tests/
    ├── test_data.py
    ├── test_experiment.py
    └── test_report.py
```

## محدودیت‌ها

- Iris دادهٔ کوچک و کلاسیک آموزشی است؛ نتیجه را به گونه‌های دیگر یا کاربردهای واقعی تعمیم نده.
- یک split و seed، عدم‌قطعیت عملکرد را به‌طور کامل نشان نمی‌دهد؛ cross-validation فقط برآوردی روی train همین داده است.
- استفاده از یک معیار مانند accuracy کافی نیست؛ ماتریس درهم‌ریختگی و معیارهای هر کلاس را هم بخوان.
- هم‌پوشانی توزیع کلاس‌ها یا خطای مدل، دلیل قطعی دربارهٔ علت زیستی نمونه‌ها نیست.
- گزارش JSON دادهٔ خام، اطلاعات شخصی یا مدل قابل استقرار ندارد.
- این پیاده‌سازی برای آموزش محلی است؛ کد دلخواه کاربر را اجرا نمی‌کند و به سرویس سایت یا Cloudflare Worker متصل نیست.

## توسعهٔ پیشنهادی برای دانشجو

پس از اجرای نسخهٔ پایه، بدون دست‌زدن به test:
- نتایج را با یک مدل دوم مقایسه کن و انتخاب را فقط با cross-validation روی train انجام بده.
- جدول خطاها را بر اساس نام کلاس تحلیل کن.
- یک آزمون تازه برای ورودی ویژگی با ستون نامرتب یا مقدار گمشده بنویس.
- نتیجه و محدودیت هر تغییر را در گزارش آزمایش توضیح بده.
