# پروژهٔ پایانی هوش مصنوعی: طبقه‌بندی Iris با آزمایش قابل‌تکرار

## مأموریت و مرز پروژه
یک آزمایش یادگیری ماشین بساز که گونهٔ گل Iris را از روی چهار ویژگی اندازه‌گیری‌شده پیش‌بینی کند. از مجموعه‌دادهٔ آموزشی Iris که همراه scikit-learn ارائه می‌شود استفاده کن؛ هیچ دادهٔ شخصی، حساس یا خصوصی لازم نیست. هدف، ساخت «بهترین مدل جهان» نیست؛ هدف نشان‌دادن یک چرخهٔ علمی و قابل‌تکرار از شناخت داده تا ارزیابی و گزارش خطاست.

این پروژه برای محیط آموزشی و اجرای محلی است. خروجی مدل را به‌عنوان ابزار تصمیم‌گیری واقعی دربارهٔ طبیعت یا کشاورزی معرفی نکن؛ دادهٔ کلاسیک Iris کوچک و محدود است.

## پیش‌نیازها و محیط اجرا
- Python 3.11 یا جدیدتر.
- آشنایی با تابع، list/dict، فایل و محیط مجازی.
- آشنایی مقدماتی با میانگین، درصد، بردار و ماتریس.

یک پوشهٔ تازه برای پروژه بساز و محیط مجازی ایجاد کن:

```bash
python -m venv .venv
```

فعال‌سازی در Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

فعال‌سازی در Linux/macOS:

```bash
source .venv/bin/activate
```

کتابخانه‌ها را در همین محیط نصب کن:

```bash
python -m pip install numpy pandas scikit-learn matplotlib
```

نسخه‌های نصب‌شده را در گزارش ثبت کن. قبل از تحویل، اجرای پروژه را در محیط تازه نیز بررسی کن.

## سؤال پژوهشی و تعریف داده
سؤال: «آیا چهار اندازه‌گیری گل می‌توانند برای پیش‌بینی یکی از سه گونهٔ موجود در دادهٔ Iris مفید باشند؟»

با `load_iris(as_frame=True)` داده را از scikit-learn بارگذاری کن. ستون‌های اندازه‌گیری ویژگی‌ها و ستون target برچسب هستند. پیش از آموزش این موارد را بررسی کن:
1. تعداد نمونه‌ها و ویژگی‌ها.
2. نوع هر ستون و واحد اندازه‌گیری در توضیح مجموعه‌داده.
3. مقدارهای گمشده و ردیف‌های تکراری.
4. تعداد نمونه در هر کلاس.
5. خلاصهٔ آماری و نمودار ساده از توزیع یک یا دو ویژگی.

نتیجهٔ واقعی بررسی را بنویس؛ اعداد را از این سند کپی نکن یا حدس نزن.

## طرح آزمایش و جلوگیری از نشت داده
داده را پیش از هر مرحلهٔ برازش پردازشگر تقسیم کن. یک تقسیم آموزش/آزمون با `test_size=0.25`، `random_state=42` و `stratify=y` انتخاب کن. دلیل استفاده از stratify را توضیح بده.

مجموعهٔ آزمون را برای انتخاب مکرر مدل یا تنظیم پارامترها استفاده نکن. هر پردازشگر آماری مانند StandardScaler باید فقط روی دادهٔ آموزش fit شود. استفاده از Pipeline کمک می‌کند مرحلهٔ استانداردسازی و مدل به‌درستی در هر بار آموزش اجرا شود.

## ساخت baseline و مدل
ابتدا یک baseline با DummyClassifier و راهبرد most_frequent بساز. baseline پاسخ می‌دهد اگر هیچ الگوی معناداری یاد نگیریم، عملکرد ساده چقدر خواهد بود.

سپس یک مدل ساده و قابل‌توضیح مانند LogisticRegression را داخل Pipeline با StandardScaler قرار بده. این انتخاب تنها یک نقطهٔ شروع آموزشی است؛ لازم نیست مدل پیچیده‌تری انتخاب کنی.

نمونهٔ اسکلت اجرای آزمایش:

```python
from sklearn.datasets import load_iris
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

iris = load_iris(as_frame=True)
X = iris.data
y = iris.target

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=42, stratify=y
)

baseline = DummyClassifier(strategy="most_frequent")
baseline.fit(X_train, y_train)
baseline_predictions = baseline.predict(X_test)

model = make_pipeline(
    StandardScaler(),
    LogisticRegression(max_iter=1000),
)
model.fit(X_train, y_train)
predictions = model.predict(X_test)

print("Baseline accuracy:", accuracy_score(y_test, baseline_predictions))
print("Model accuracy:", accuracy_score(y_test, predictions))
print("Macro precision:", precision_score(y_test, predictions, average="macro"))
print("Macro recall:", recall_score(y_test, predictions, average="macro"))
print("Macro F1:", f1_score(y_test, predictions, average="macro"))
print(confusion_matrix(y_test, predictions))
print(classification_report(y_test, predictions, target_names=iris.target_names))
```

این کد یک الگوی شروع است، نه نتیجهٔ از پیش تضمین‌شده. خطاها یا هشدارهای نسخهٔ کتابخانه را بخوان و نتیجهٔ واقعی اجرای خودت را ثبت کن.

## تحلیل خطا
گزارش فقط به یک عدد Accuracy محدود نمی‌شود. ماتریس درهم‌ریختگی و precision/recall هر کلاس را بررسی کن:
- کدام کلاس بیشترین خطا را دارد؟
- کدام دو کلاس با هم اشتباه شده‌اند؟
- آیا توزیع نمونه‌ها در تقسیم آموزش و آزمون متوازن مانده است؟
- آیا baseline واقعاً از مدل ساده ضعیف‌تر است؟
- اگر یک نمونه اشتباه پیش‌بینی شد، چه چیزی را می‌توان از ویژگی‌های آن فهمید؟

از مشاهدهٔ یک خطا علت قطعی نساز. تحلیل باید با داده و شواهد پشتیبانی شود.

## ساختار پیشنهادی مخزن پروژه

```text
iris-capstone/
  README.md
  requirements.txt
  src/
    inspect_data.py
    train.py
    evaluate.py
  tests/
    test_data_contract.py
  reports/
    experiment.md
    figures/
```

می‌توانی ساختار ساده‌تری انتخاب کنی؛ اما تحلیل داده، آموزش، ارزیابی و آزمون باید مسئولیت‌های روشن داشته باشند.

## تحویل‌دادنی‌ها
1. کد قابل اجرا برای شناخت داده، آموزش baseline و مدل و گزارش معیارها.
2. گزارش آزمایش شامل سؤال، روش تقسیم داده، seed، نسخهٔ کتابخانه‌ها و نتایج واقعی.
3. ماتریس درهم‌ریختگی و تحلیل دست‌کم دو نوع خطا یا دو کلاس.
4. آزمون قرارداد داده و بررسی اینکه ورودی ویژگی‌ها شکل و ستون‌های مورد انتظار را دارد.
5. README با دستور نصب و اجرا.
6. بخش محدودیت‌ها: اندازه و قدمت داده، تعریف مسئله، ریسک تعمیم و موارد استفادهٔ نامناسب.

## مجموعهٔ آزمون و کنترل کیفیت
- بارگذاری داده بدون تغییر در نام ستون‌ها.
- بررسی نبود مقدار گمشده یا گزارش صریح مقدارهای گمشده.
- اطمینان از اینکه train و test نمونهٔ مشترک ندارند.
- حفظ توزیع کلاس‌ها با stratify.
- اجرای baseline و مدل از ابتدا تا انتها.
- تعداد پیش‌بینی‌ها برابر تعداد نمونه‌های test باشد.
- گزارش معیارها قابل بازتولید باشد.
- هیچ پردازشگری روی کل داده پیش از تقسیم fit نشده باشد.

## Rubric ارزیابی — ۱۰۰ امتیاز

| بخش | امتیاز |
|---|---:|
| تعریف سؤال و شناخت درست داده | ۱۵ |
| تقسیم داده و جلوگیری از نشت | ۲۰ |
| baseline و pipeline مدل | ۱۵ |
| معیارها و تحلیل خطا | ۲۰ |
| آزمون‌پذیری و تکرارپذیری | ۱۰ |
| README و گزارش علمی | ۱۰ |
| توضیح محدودیت‌ها و دفاع فنی | ۱۰ |

## شرط قبولی
حداقل ۷۰ امتیاز و بدون نقص بحرانی در نشت داده یا گزارش ساختگی. یادگیرنده باید بتواند توضیح دهد داده چه چیزی را نشان می‌دهد، مدل چه چیزی یاد گرفته، معیارها چه محدودیتی دارند و چرا نتیجهٔ این مجموعه‌داده را نباید به همهٔ کاربردهای واقعی تعمیم داد.

## پیاده‌سازی اجرایی پروژه
نسخهٔ اجرایی این پروژه در مسیر `projects/iris-capstone/` قرار دارد و از طریق README همان پوشه نصب و اجرا می‌شود. این نسخه شامل بارگذاری و اعتبارسنجی داده، تقسیم stratified، baseline، Pipeline استانداردسازی و Logistic Regression، cross-validation فقط روی train، سنجه‌های چندکلاسه، گزارش JSON و آزمون‌های خودکار است.

برای اجرای پروژه از مسیر پوشهٔ پروژه:

```bash
python -m venv .venv
python -m pip install -r requirements.txt
python -m iris_lab --output reports/experiment.json
python -m unittest discover -s tests -v
```

در Windows، پس از ساخت محیط مجازی باید اسکریپت فعال‌سازی پوشهٔ `.venv\\Scripts` را اجرا کنی؛ راهنمای کامل Windows و Linux/macOS در `projects/iris-capstone/README.md` آمده است.

در CI، این پروژه روی Python 3.11 و 3.13 نصب، آزمون و به‌صورت end-to-end اجرا می‌شود. وابستگی scikit-learn در بازهٔ `>=1.9,<1.10` نگه داشته شده تا با حداقل Python 3.11 سازگار بماند.

این پیاده‌سازی آموزشی و محلی است؛ به سرویس سایت متصل نیست، مدل را برای استقرار تولیدی ذخیره نمی‌کند و کد ارسالی کاربر را اجرا نمی‌کند. نتیجهٔ اجرای خودت را ثبت کن؛ اعداد گزارش نمونه را از اجرای دیگران کپی نکن.
