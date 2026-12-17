import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
import {
  getPublishedCourseBySlug,
  getPublishedLessonBySlug,
  listPublishedCourses,
  type PublishedCourse,
} from "../app/lib/academy-repository";

type TestStatement = {
  bind(...values: (string | number)[]): TestStatement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
};

type TestDatabase = {
  prepare(query: string): TestStatement;
};

const db = (env as unknown as { DB: TestDatabase }).DB;
const PREPARED_CONDITIONS_LESSON = "# شرط و تکرار در Python\n\nدر برنامه‌نویسی همیشه همهٔ دستورها به یک ترتیب ثابت اجرا نمی‌شوند. گاهی لازم است بر اساس یک شرط تصمیم بگیریم و گاهی باید کاری را چند بار تکرار کنیم. در Python این دو مفهوم با ساختارهای شرطی و حلقه‌ها پیاده‌سازی می‌شوند.\n\n## ۱. دستور شرطی if\n\nدستور if یک شرط را بررسی می‌کند. اگر نتیجه درست باشد، بلوک مربوط به آن اجرا می‌شود.\n\n    score = 17\n    if score >= 10:\n        print(\"قبول\")\n\nدر Python تورفتگی بخشی از ساختار برنامه است. دستورهای داخل بلوک شرط باید با فاصلهٔ یکسان جلوتر نوشته شوند.\n\n## ۲. مسیر جایگزین با else\n\nاگر شرط برقرار نباشد، می‌توانیم از else استفاده کنیم:\n\n    temperature = 8\n    if temperature < 10:\n        print(\"هوا سرد است\")\n    else:\n        print(\"هوا خیلی سرد نیست\")\n\nبرای بررسی چند حالت از elif استفاده می‌کنیم. شرط‌ها به ترتیب بررسی می‌شوند و نخستین شرط درست، بلوک مربوط به خود را اجرا می‌کند.\n\n    score = 16\n    if score >= 18:\n        print(\"عالی\")\n    elif score >= 10:\n        print(\"قبول\")\n    else:\n        print(\"نیازمند تلاش بیشتر\")\n\n## ۳. عملگرهای مقایسه\n\n- == برای بررسی برابری دو مقدار است.\n- != برای نابرابری استفاده می‌شود.\n- > و < بزرگ‌تر و کوچک‌تر بودن را بررسی می‌کنند.\n- >= و <= شامل حالت برابری نیز هستند.\n\nعلامت = برای انتساب مقدار است؛ آن را با == اشتباه نگیر.\n\n## ۴. حلقهٔ for\n\nوقتی تعداد تکرارها یا مجموعهٔ داده‌ها مشخص است، حلقهٔ for انتخاب مناسبی است.\n\n    for number in range(1, 4):\n        print(number)\n\nاین کد عددهای ۱، ۲ و ۳ را نمایش می‌دهد. نقطهٔ پایان range در بازه قرار نمی‌گیرد.\n\n## ۵. حلقهٔ while\n\nحلقهٔ while تا زمانی اجرا می‌شود که شرط آن درست باشد. باید مطمئن شویم در هر دور، شرایط به شکلی تغییر می‌کند که حلقه در زمان مناسب پایان یابد.\n\n    count = 1\n    while count <= 3:\n        print(count)\n        count += 1\n\nاگر مقدار count تغییر نکند، شرط همچنان درست می‌ماند و حلقه پایان نمی‌یابد. پیش از اجرای حلقه، شرط توقف را مشخص کن.\n\n## ۶. انتخاب ساختار مناسب\n\n- برای تصمیم‌گیری از if، elif و else استفاده کن.\n- برای پیمایش یک بازه یا مجموعه، معمولاً for خواناتر است.\n- وقتی ادامهٔ کار به برقرار بودن یک شرط وابسته است، while می‌تواند مناسب باشد.\n\n## تمرین مرحله‌ای\n\n۱. برنامه‌ای بنویس که یک عدد دریافت کند و زوج یا فرد بودن آن را اعلام کند.\n\n۲. برنامه‌ای بنویس که عددهای ۱ تا ۱۰ را نمایش دهد.\n\n۳. برنامه‌ای بنویس که از کاربر عدد بگیرد و تا زمانی که عدد صفر وارد نشده، مجموع عددها را نگه دارد. پیش از اجرا، شرط پایان و مقدار اولیهٔ مجموع را روی کاغذ مشخص کن.\n\n## خودارزیابی\n\n- تفاوت = و == چیست؟\n- چرا بلوک‌های شرط و حلقه به تورفتگی نیاز دارند؟\n- چه چیزی باعث پایان حلقهٔ while می‌شود؟\n- چه زمانی for انتخاب ساده‌تری است؟\n\n## جمع‌بندی\n\nشرط‌ها به برنامه امکان تصمیم‌گیری می‌دهند و حلقه‌ها تکرار را مدیریت می‌کنند. ترکیب درست این دو ساختار، پایهٔ بسیاری از برنامه‌های کاربردی است.";

const PREPARED_FUNCTIONS_LESSON = "# تابع و ماژول در Python\n\nتابع بخشی مستقل از برنامه است که یک کار مشخص را انجام می‌دهد. با تعریف تابع می‌توانیم منطق تکراری را یک‌بار بنویسیم، نام مناسبی برای آن انتخاب کنیم و هر جا لازم بود دوباره از آن استفاده کنیم.\n\n## ۱. تعریف تابع با def\n\nبرای تعریف تابع از کلمهٔ کلیدی def استفاده می‌کنیم. بدنهٔ تابع با تورفتگی مشخص می‌شود.\n\n    def greet():\n        print(\"سلام\")\n\n    greet()\n\nخط اول تابع را تعریف می‌کند و خط آخر آن را فراخوانی می‌کند. تعریف تابع به‌تنهایی باعث اجرای بدنه نمی‌شود.\n\n## ۲. پارامتر و آرگومان\n\nپارامتر نامی است که هنگام تعریف تابع برای دریافت داده می‌نویسیم. آرگومان مقدار واقعی‌ای است که هنگام فراخوانی می‌فرستیم.\n\n    def greet(name):\n        print(\"سلام\", name)\n\n    greet(\"سیاوش\")\n\nدر این مثال name پارامتر و رشتهٔ ارسال‌شده آرگومان است.\n\n## ۳. بازگرداندن نتیجه با return\n\nاگر بخواهیم نتیجهٔ محاسبه را در بخش دیگری از برنامه استفاده کنیم، آن را با return برمی‌گردانیم.\n\n    def add(first, second):\n        return first + second\n\n    total = add(4, 6)\n    print(total)\n\nreturn اجرای تابع را پایان می‌دهد و نتیجه را به محل فراخوانی بازمی‌گرداند. print فقط چیزی را نمایش می‌دهد و جایگزین return نیست.\n\n## ۴. مقدار پیش‌فرض پارامتر\n\nمی‌توان برای بعضی پارامترها مقدار پیش‌فرض تعیین کرد. اگر هنگام فراخوانی مقداری برای آن‌ها نفرستیم، مقدار پیش‌فرض استفاده می‌شود.\n\n    def greet(name=\"دوست\"):\n        return \"سلام \" + name\n\n    print(greet())\n    print(greet(\"آریا\"))\n\nپارامترهای دارای مقدار پیش‌فرض باید پس از پارامترهای بدون مقدار پیش‌فرض قرار بگیرند.\n\n## ۵. محدودهٔ متغیرها\n\nمتغیری که داخل تابع تعریف می‌شود معمولاً محلی است و بیرون از تابع مستقیماً در دسترس نیست. بهتر است داده‌های موردنیاز را از راه پارامترها وارد تابع کنیم و نتیجه را برگردانیم؛ این کار رفتار تابع را روشن‌تر و آزمون آن را آسان‌تر می‌کند.\n\n## ۶. ماژول چیست؟\n\nماژول فایلی پایتونی است که می‌تواند شامل تابع، متغیر و کلاس باشد. با ماژول‌بندی، کدهای مرتبط را در فایل‌های جدا قرار می‌دهیم تا پروژه منظم‌تر و قابل استفادهٔ مجدد شود.\n\nبرای نمونه، اگر فایلی به نام math_tools.py داشته باشیم و تابع add در آن تعریف شده باشد، در فایل دیگری می‌توانیم بنویسیم:\n\n    from math_tools import add\n\n    print(add(2, 3))\n\nکتابخانهٔ استاندارد Python نیز ماژول‌های آماده‌ای مانند math دارد:\n\n    import math\n\n    print(math.sqrt(25))\n\n## تمرین مرحله‌ای\n\n۱. تابعی به نام is_even بنویس که یک عدد بگیرد و نتیجهٔ زوج بودن آن را به شکل True یا False برگرداند.\n\n۲. تابعی به نام calculate_average بنویس که سه نمره بگیرد و میانگین را برگرداند.\n\n۳. تابع تبدیل دقیقه به ساعت و دقیقه را در یک فایل جداگانه قرار بده و از فایل اصلی آن را import کن.\n\n۴. برای هر تابع دست‌کم دو ورودی متفاوت را آزمایش کن؛ از جمله یک حالت مرزی.\n\n## خودارزیابی\n\n- تفاوت تعریف تابع و فراخوانی آن چیست؟\n- پارامتر با آرگومان چه تفاوتی دارد؟\n- تفاوت print و return چیست؟\n- ماژول چه کمکی به سازمان‌دهی پروژه می‌کند؟\n- چرا بهتر است تابع برای کار مشخصی طراحی شود؟\n\n## جمع‌بندی\n\nتوابع به تقسیم برنامه به بخش‌های کوچک و قابل‌آزمون کمک می‌کنند. ماژول‌ها نیز این بخش‌ها را در فایل‌های منظم نگه می‌دارند. این دو مفهوم پایهٔ ساخت پروژه‌های Python قابل نگهداری هستند.";

const PREPARED_DATA_STRUCTURES_LESSON = "# ساختار داده‌های پایه در Python\n\nساختار داده روشی برای نگهداری و سازمان‌دهی چند مقدار است. انتخاب ساختار مناسب باعث می‌شود داده‌ها را ساده‌تر بخوانیم، تغییر دهیم و پردازش کنیم. در این درس چهار ساختار پرکاربرد Python را بررسی می‌کنیم: list، tuple، dict و set.\n\n## ۱. فهرست یا list\n\nفهرست برای نگهداری چند مقدار با ترتیب مشخص مناسب است. فهرست تغییرپذیر است؛ یعنی می‌توانیم عضوهای آن را اضافه، حذف یا جایگزین کنیم.\n\n    scores = [18, 15, 20]\n    scores.append(17)\n    scores[0] = 19\n    print(scores)\n\nشمارهٔ جایگاه هر عضو را index می‌نامیم. شماره‌گذاری از صفر شروع می‌شود؛ بنابراین scores[0] نخستین عضو است. اندیس منفی مانند scores[-1] از انتهای فهرست عضوها را می‌خواند.\n\nبرای پیمایش فهرست می‌توان از حلقهٔ for استفاده کرد:\n\n    for score in scores:\n        print(score)\n\n## ۲. تاپل یا tuple\n\nتاپل نیز ترتیب دارد، اما پس از ساخته‌شدن نمی‌توان عضوهای آن را تغییر داد. وقتی مجموعه‌ای از مقدارها نباید در همان ساختار تغییر کند، tuple می‌تواند انتخاب مناسبی باشد.\n\n    screen_size = (1920, 1080)\n    width = screen_size[0]\n    height = screen_size[1]\n\nبرای ساخت تاپل تک‌عضوی باید پس از مقدار ویرگول بگذاریم؛ مانند (5,).\n\n## ۳. دیکشنری یا dict\n\nدیکشنری داده‌ها را به شکل کلید و مقدار نگه می‌دارد. کلید برای پیدا کردن مقدار متناظر استفاده می‌شود و معمولاً باید یکتا باشد.\n\n    student = {\n        \"name\": \"Sara\",\n        \"score\": 18\n    }\n    print(student[\"name\"])\n    student[\"score\"] = 19\n    student[\"grade\"] = \"A\"\n\nبرای دسترسی امن‌تر به کلیدی که ممکن است وجود نداشته باشد، می‌توان از get استفاده کرد:\n\n    phone = student.get(\"phone\", \"ثبت نشده\")\n\nاگر کلید phone وجود نداشته باشد، مقدار پیش‌فرض برگردانده می‌شود و خطای KeyError رخ نمی‌دهد.\n\n## ۴. مجموعه یا set\n\nمجموعه برای نگهداری عضوهای یکتا مناسب است و ترتیب موقعیتی مانند list ندارد. اگر مقدار تکراری وارد مجموعه شود، فقط یک نسخه از آن باقی می‌ماند.\n\n    tags = {\"python\", \"web\", \"python\"}\n    tags.add(\"ai\")\n    print(\"web\" in tags)\n\nبرای ساخت مجموعهٔ خالی از set() استفاده کن؛ نوشتن {} یک دیکشنری خالی می‌سازد.\n\n## ۵. مقایسه و انتخاب ساختار\n\n- list: ترتیب دارد و تغییرپذیر است؛ برای فهرست کارها یا نمره‌ها مناسب است.\n- tuple: ترتیب دارد و تغییرناپذیر است؛ برای چند مقدار ثابت مانند مختصات مناسب است.\n- dict: داده را با کلید و مقدار نگه می‌دارد؛ برای مشخصات یک کاربر مناسب است.\n- set: عضوهای یکتا را نگه می‌دارد؛ برای حذف تکرارها یا بررسی عضویت مناسب است.\n\n## تمرین مرحله‌ای\n\n۱. فهرستی از پنج نمره بساز، نمرهٔ جدیدی اضافه کن و میانگین را محاسبه کن.\n\n۲. یک tuple برای مختصات یک نقطه بساز و مقدار هر محور را جداگانه بخوان.\n\n۳. دیکشنری‌ای برای یک کتاب با کلیدهای title، author و year بساز. با get کلید اختیاری publisher را بخوان.\n\n۴. فهرستی شامل چند نام تکراری بساز و با set نسخه‌های تکراری را حذف کن.\n\n## خودارزیابی\n\n- تفاوت list و tuple در چیست؟\n- چرا برای دیکشنری از کلید استفاده می‌کنیم؟\n- اگر یک کلید در dict وجود نداشته باشد، get چه کمکی می‌کند؟\n- چرا set برای حذف عضوهای تکراری مفید است؟\n- اندیس نخستین عضو یک list چیست؟\n\n## جمع‌بندی\n\nlist، tuple، dict و set هر کدام برای نوعی از مسئله مناسب‌اند. پیش از انتخاب، به ترتیب، امکان تغییر، شیوهٔ دسترسی و نیاز به یکتا بودن داده‌ها توجه کن.";

const PREPARED_GIT_LESSON = "# Git و تاریخچهٔ تغییرات\n\nوقتی روی یک برنامه کار می‌کنیم، لازم است بدانیم چه فایل‌هایی تغییر کرده‌اند، هر تغییر چرا انجام شده و چگونه می‌توانیم مسیر تکامل پروژه را بررسی کنیم. **Git** یک سامانهٔ کنترل نسخهٔ توزیع‌شده است که تاریخچهٔ تغییرات پروژه را ثبت می‌کند.\n\n## ۱. مخزن و وضعیت فایل‌ها\n\nپوشه‌ای که Git تاریخچهٔ آن را نگهداری می‌کند، مخزن یا repository نام دارد. پس از آماده‌سازی مخزن، Git تغییرات فایل‌ها را در سه وضعیت کلی دنبال می‌کند:\n\n- **Untracked:** فایل جدیدی که هنوز تحت پیگیری Git نیست.\n- **Modified:** فایل پیگیری‌شده‌ای که نسبت به آخرین نسخهٔ ثبت‌شده تغییر کرده است.\n- **Staged:** تغییری که برای ثبت در commit بعدی انتخاب شده است.\n\nبرای دیدن وضعیت:\n\n    git status\n\nاین فرمان فقط وضعیت را گزارش می‌کند و چیزی را تغییر نمی‌دهد.\n\n## ۲. دیدن تفاوت‌ها\n\nپیش از ثبت تغییرات، بهتر است دقیقاً ببینیم چه چیزی عوض شده است:\n\n    git diff\n\nاین فرمان تفاوت تغییرات ثبت‌نشده در بخش کاری را نشان می‌دهد. برای دیدن تغییراتی که به مرحلهٔ آماده‌سازی رفته‌اند:\n\n    git diff --staged\n\nخواندن diff کمک می‌کند فایل یا خطی را که ناخواسته تغییر کرده، پیش از ثبت تشخیص بدهیم.\n\n## ۳. آماده‌سازی و ثبت تغییر\n\nبرای انتخاب یک فایل جهت ثبت:\n\n    git add README.md\n\nسپس دوباره وضعیت و تفاوت نسخهٔ آماده‌شده را بررسی کن:\n\n    git status\n    git diff --staged\n\nاگر تغییرات درست و مرتبط‌اند، آن‌ها را با یک پیام روشن ثبت کن:\n\n    git commit -m \"docs: explain project setup\"\n\nهر commit یک نقطهٔ مشخص در تاریخچهٔ پروژه است. پیام مناسب باید خلاصه کند چه تغییری انجام شده است؛ پیام‌هایی مانند \"update\" اطلاعات کافی نمی‌دهند.\n\n## ۴. مرور تاریخچه\n\nبرای دیدن فهرست commitها:\n\n    git log --oneline\n\nبرای دیدن جزئیات یک commit مشخص:\n\n    git show COMMIT_ID\n\nتاریخچه کمک می‌کند بفهمیم چه کسی، چه تغییری و در چه نقطه‌ای ثبت کرده است. در پروژه‌های تیمی، این اطلاعات برای بازبینی و عیب‌یابی ارزشمند است.\n\n## ۵. شاخه‌ها یا branches\n\nشاخه راهی برای توسعهٔ مستقل یک قابلیت، بدون مخلوط‌کردن فوری آن با شاخهٔ اصلی است.\n\n    git branch\n    git switch -c feature/profile-page\n\nفرمان نخست شاخه‌های محلی را فهرست می‌کند و فرمان دوم یک شاخهٔ جدید می‌سازد و به آن می‌رود. نام شاخه بهتر است هدف تغییر را توصیف کند.\n\nپس از تکمیل و بازبینی، تغییرات می‌توانند از راه یک Pull Request با شاخهٔ اصلی ادغام شوند. پیش از ادغام باید اختلاف‌ها، آزمون‌ها و اثر تغییر بررسی شوند.\n\n## ۶. عادت‌های امن در کار با Git\n\n- پیش از هر تغییر، git status را اجرا کن.\n- قبل از commit، خروجی git diff را بخوان.\n- هر commit را به یک تغییر منطقی و قابل‌توضیح محدود کن.\n- فایل‌های محرمانه، رمزها و کلیدهای API را وارد مخزن نکن.\n- برای قابلیت تازه از شاخهٔ جدا استفاده کن.\n- پیش از ادغام، آزمون‌ها و بازبینی را انجام بده.\n- فرمان‌های حذف یا بازنویسی تاریخچه را بدون فهم اثرشان اجرا نکن.\n\n## تمرین مرحله‌ای\n\n۱. در یک پوشهٔ تمرینی، یک مخزن Git بساز و فایل README.md ایجاد کن.\n\n۲. وضعیت مخزن را با git status بررسی کن.\n\n۳. یک خط به README اضافه کن و با git diff تفاوت را ببین.\n\n۴. فایل را با git add آماده کن، سپس git diff --staged را بخوان.\n\n۵. یک commit با پیام دقیق ثبت کن و با git log --oneline آن را پیدا کن.\n\n۶. یک شاخه با نام feature/notes بساز و در آن یک تغییر کوچک مستقل انجام بده.\n\n## خودارزیابی\n\n- تفاوت repository و working tree چیست؟\n- تفاوت Modified و Staged چیست؟\n- چرا قبل از commit باید diff را بخوانیم؟\n- commit چه چیزی را در تاریخچه ثبت می‌کند؟\n- branch چه کمکی به توسعهٔ مستقل می‌کند؟\n- چرا نباید کلید API را در مخزن قرار دهیم؟\n\n## جمع‌بندی\n\nGit تاریخچهٔ قابل‌ردیابی برای تغییرات نرم‌افزار فراهم می‌کند. با عادت‌های ساده‌ای مانند بررسی status، خواندن diff، commitهای کوچک و استفاده از شاخه‌ها می‌توان پروژه را منظم‌تر و قابل‌بازبینی‌تر نگه داشت.";

describe("academy repository on the Workers D1 runtime", () => {
  afterEach(async () => {
    await db
      .prepare("UPDATE lessons SET status = 'draft', body_markdown = ?, summary = ? WHERE id = ?")
      .bind(PREPARED_CONDITIONS_LESSON, "با شرط‌ها مسیر اجرای برنامه را انتخاب می‌کنی و با حلقه‌ها کارهای تکراری را کنترل‌شده انجام می‌دهی.", "software-lesson-4")
      .run();
    await db
      .prepare("UPDATE lessons SET status = 'draft', body_markdown = ?, summary = ? WHERE id = ?")
      .bind(PREPARED_FUNCTIONS_LESSON, "با تعریف تابع، دریافت پارامتر و بازگرداندن نتیجه، کدهای قابل‌استفادهٔ مجدد می‌سازی و آن‌ها را در ماژول‌ها سازمان می‌دهی.", "software-lesson-5")
      .run();
    await db
      .prepare("UPDATE lessons SET status = 'draft', body_markdown = ?, summary = ? WHERE id = ?")
      .bind(PREPARED_DATA_STRUCTURES_LESSON, "با list، tuple، dict و set داده‌ها را متناسب با نیاز برنامه سازمان‌دهی می‌کنی.", "software-lesson-6")
      .run();
    await db
      .prepare("UPDATE lessons SET status = 'draft', body_markdown = ?, summary = ? WHERE id = ?")
      .bind(PREPARED_GIT_LESSON, "با Git وضعیت فایل‌ها، تفاوت تغییرات، commitها و شاخه‌ها را مدیریت می‌کنی و تاریخچهٔ پروژه را قابل‌ردیابی نگه می‌داری.", "software-lesson-7")
      .run();
    await db.prepare("DELETE FROM courses WHERE id = ?").bind("d1-private-course").run();
  });

  it("lists seeded published paths with counts calculated from D1 lessons", async () => {
    const courses = await listPublishedCourses(db);
    expect(courses).toHaveLength(3);
    expect(courses.map((course: PublishedCourse) => course.slug)).toEqual([
      "software",
      "ai",
      "systems",
    ]);
    expect(courses.map((course) => course.lessons)).toEqual([9, 9, 9]);
  });

  it("loads the syllabus and marks only the first three reviewed lessons available", async () => {
    const course = await getPublishedCourseBySlug(db, "software");
    expect(course?.modules).toHaveLength(3);
    expect(course?.modules[0]).toMatchObject({
      title: "تفکر محاسباتی",
      outcome: "تبدیل مسئله به الگوریتم",
      lessons: [
        { title: "صورت‌بندی مسئله", available: true, statusLabel: "آمادهٔ یادگیری" },
        { title: "الگوریتم و شبه‌کد", available: true, statusLabel: "آمادهٔ یادگیری" },
        { title: "متغیر و نوع داده", available: true, statusLabel: "آمادهٔ یادگیری" },
      ],
    });
    expect(course?.modules[1].lessons[0].available).toBe(false);
    expect(course?.prerequisites).toContain("آشنایی مقدماتی با رایانه");
    expect(course?.outcomes).toContain("نوشتن برنامه‌های خوانا با Python");
  });

  it("keeps the prepared conditions lesson private while its status is draft", async () => {
    const course = await getPublishedCourseBySlug(db, "software");
    expect(course?.modules[1].lessons[0]).toMatchObject({
      available: false,
      statusLabel: "در حال تدوین",
    });
    expect(await getPublishedLessonBySlug(db, "software", "conditions-loops")).toBeUndefined();
  });

  it("keeps the prepared functions lesson private while its status is draft", async () => {
    const course = await getPublishedCourseBySlug(db, "software");
    expect(course?.modules[1].lessons[1]).toMatchObject({
      available: false,
      statusLabel: "در حال تدوین",
    });
    expect(await getPublishedLessonBySlug(db, "software", "functions-modules")).toBeUndefined();
  });

  it("keeps the prepared data structures lesson private while its status is draft", async () => {
    const course = await getPublishedCourseBySlug(db, "software");
    expect(course?.modules[1].lessons[2]).toMatchObject({
      available: false,
      statusLabel: "در حال تدوین",
    });
    expect(await getPublishedLessonBySlug(db, "software", "basic-data-structures")).toBeUndefined();
  });

  it("keeps the prepared Git lesson private while its status is draft", async () => {
    const course = await getPublishedCourseBySlug(db, "software");
    expect(course?.modules[2].lessons[0]).toMatchObject({
      available: false,
      statusLabel: "در حال تدوین",
    });
    expect(await getPublishedLessonBySlug(db, "software", "git-history")).toBeUndefined();
  });

  it("requires both published status and a non-empty body before a lesson is available", async () => {
    await db
      .prepare("UPDATE lessons SET status = 'published', body_markdown = '' WHERE id = ?")
      .bind("software-lesson-4")
      .run();

    const emptyBody = await getPublishedCourseBySlug(db, "software");
    expect(emptyBody?.modules[1].lessons[0].available).toBe(false);

    await db
      .prepare("UPDATE lessons SET body_markdown = ? WHERE id = ?")
      .bind("متن واقعی و بازبینی‌شدهٔ درس", "software-lesson-4")
      .run();

    const completed = await getPublishedCourseBySlug(db, "software");
    expect(completed?.modules[1].lessons[0]).toMatchObject({
      available: true,
      statusLabel: "آمادهٔ یادگیری",
    });
  });

  it("serves a lesson only after its published status and body are both present", async () => {
    const unpublished = await getPublishedLessonBySlug(db, "software", "conditions-loops");
    expect(unpublished).toBeUndefined();

    await db
      .prepare("UPDATE lessons SET status = 'published', body_markdown = ? WHERE id = ?")
      .bind("## عنوان درس\n\nاین یک پاراگراف آزمایشی است.", "software-lesson-4")
      .run();

    const lesson = await getPublishedLessonBySlug(db, "software", "conditions-loops");
    expect(lesson).toMatchObject({
      slug: "conditions-loops",
      courseSlug: "software",
      courseTitle: "پایه‌های مهندسی نرم‌افزار",
      moduleTitle: "ساخت برنامه",
      paragraphs: ["## عنوان درس", "این یک پاراگراف آزمایشی است."],
    });
  });

  it("includes the first published lessons with meaningful content and read-time estimates", async () => {
    const first = await getPublishedLessonBySlug(db, "software", "problem-framing");
    const second = await getPublishedLessonBySlug(db, "software", "algorithm-pseudocode");
    const third = await getPublishedLessonBySlug(db, "software", "variables-data-types");

    expect(first?.title).toBe("صورت‌بندی مسئله");
    expect(first?.paragraphs.join(" ")).toContain("ورودی و خروجی");
    expect(second?.paragraphs.join(" ")).toContain("شبه‌کد");
    expect(third?.paragraphs.join(" ")).toContain("متغیر");
    expect(first?.readTime).toMatch(/دقیقه$/);
  });

  it("does not return unpublished courses or malformed slugs", async () => {
    await db
      .prepare(
        "INSERT INTO courses (id, slug, title, summary, status) VALUES (?, ?, ?, ?, 'draft')",
      )
      .bind("d1-private-course", "d1-private-course", "دورهٔ خصوصی", "نباید عمومی شود")
      .run();

    expect(await getPublishedCourseBySlug(db, "d1-private-course")).toBeUndefined();
    expect(await getPublishedCourseBySlug(db, "../private-course")).toBeUndefined();

    const courses = await listPublishedCourses(db);
    expect(courses.some((course) => course.slug === "d1-private-course")).toBe(false);
  });
});
