-- Add lesson-specific prerequisites/glossary and common-error guidance to all lessons.
-- Additive migration: preserve existing body and publication state.

UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: یک مسئلهٔ روزمره. واژگان: ذی‌نفع، ورودی، خروجی، محدودیت و معیار پذیرش.

## خطاهای رایج و روش تشخیص
خطاها: شروع راه‌حل پیش از فهم مسئله؛ گسترش بی‌ضابطهٔ دامنه؛ فراموشی ورودی نامعتبر. تشخیص: از فرد دیگری بخواه مسئله را بازگو کند و برای هر نیاز نمونهٔ ورودی/خروجی بده.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-1';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: شکستن کار به گام‌ها. واژگان: الگوریتم، شبه‌کد و trace اجرای دستی.

## خطاهای رایج و روش تشخیص
خطاها: گام مبهم؛ حلقهٔ بدون پایان؛ ندیدن حالت تساوی. تشخیص: ورودی معمول و مرزی را دستی اجرا و مقدار متغیرها را در جدول ثبت کن.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-2';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: مقدار و نام‌گذاری. واژگان: انتساب، نوع داده، تبدیل نوع و مقدار منطقی.

## خطاهای رایج و روش تشخیص
خطاها: فرض عددی‌بودن input؛ جمع رشته به‌جای عدد؛ اشتباه = و ==. تشخیص: type هر مقدار و تبدیل ورودی نامعتبر را بررسی کن.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-3';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: متغیر و شرط منطقی. واژگان: شاخه، شرط، تکرار و شرط توقف.

## خطاهای رایج و روش تشخیص
خطاها: به‌روزرسانی‌نکردن شمارندهٔ while؛ خطای یک‌واحدی range؛ ترتیب نادرست شرط‌ها. تشخیص: جدول trace شرط و متغیر بساز.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-4';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: شرط و حلقه. واژگان: پارامتر، آرگومان، return و ماژول.

## خطاهای رایج و روش تشخیص
خطاها: print به‌جای return؛ متغیر سراسری پنهان؛ تابع چندمسئولیتی. تشخیص: تابع را مستقل با چند ورودی آزمایش کن.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-5';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: حلقه و نوع‌های پایه. واژگان: index، mutable، immutable، key و یکتایی.

## خطاهای رایج و روش تشخیص
خطاها: فرض ترتیب در set؛ تغییر tuple؛ دسترسی به کلید ناموجود؛ تغییر فهرست حین پیمایش. تشخیص: عملیات هر ساختار را جدا اجرا کن.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-6';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: فایل و پوشه. واژگان: repository، working tree، staging، commit و branch.

## خطاهای رایج و روش تشخیص
خطاها: commit بدون diff؛ ثبت کلید محرمانه؛ commitهای نامرتبط. تشخیص: status و diff را پیش از هر commit مرور کن.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-7';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: تابع ورودی/خروجی‌دار. واژگان: test case، assertion، fixture و regression test.

## خطاهای رایج و روش تشخیص
خطاها: فقط آزمون مسیر موفق؛ آزمون جزئیات پیاده‌سازی؛ وابستگی آزمون‌ها به ترتیب. تشخیص: حالت عادی، مرزی و نامعتبر را جدا بساز.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-8';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: تابع و پیام خطا. واژگان: traceback، reproduction، فرضیه و root cause.

## خطاهای رایج و روش تشخیص
خطاها: تغییر چند چیز با هم؛ except خالی؛ اصلاح نشانه به‌جای علت؛ نبود آزمون بازگشتی. تشخیص: نمونهٔ حداقلی بساز و یک فرضیه را در هر نوبت بیازمای.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-9';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: متغیر و نوع داده. واژگان: stdin، stdout، عملگر و تقدم عملگر.

## خطاهای رایج و روش تشخیص
خطاها: محاسبه با رشتهٔ خام input؛ اشتباه / و //؛ بی‌توجهی به اعتبارسنجی. تشخیص: نوع ورودی و حالت نامعتبر را پیش از محاسبه ثبت کن.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-10';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: رشته و دیکشنری. واژگان: serialization، JSON، encoding و exception.

## خطاهای رایج و روش تشخیص
خطاها: پاک‌کردن فایل با حالت w؛ نادیده‌گرفتن UTF-8؛ اعتماد به شکل JSON؛ except کلی. تشخیص: فایل خالی، خراب، ناموجود و با schema اشتباه را جدا آزمایش کن.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-11';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: صورت‌بندی مسئله و ساختار داده. واژگان: requirement، acceptance criterion، schema و scope.

## خطاهای رایج و روش تشخیص
خطاها: کدنویسی بدون معیار؛ قابلیت اضافی زودهنگام؛ شناسهٔ ناپایدار؛ ترکیب رابط و ذخیره‌سازی. تشخیص: هر قابلیت را به ورودی، خروجی، خطا و آزمون تبدیل کن.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-12';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: تابع، ماژول و JSON. واژگان: service، storage، CLI و separation of concerns.

## خطاهای رایج و روش تشخیص
خطاها: دستکاری JSON از منوی CLI؛ اعتبارسنجی تکراری؛ شناسهٔ تکراری. تشخیص: منطق را بدون ترمینال و storage را با فایل موقت آزمایش کن.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-13';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: نسخهٔ قابل‌اجرای StudyTrack. واژگان: code review، coverage، README و release.

## خطاهای رایج و روش تشخیص
خطاها: برابر دانستن تست سبز با بی‌نقصی؛ مستندنکردن محدودیت؛ اجرا نشدن روی سیستم تازه. تشخیص: فقط با پیروی از README پروژه را در محیط تازه اجرا کن.', updated_at=CURRENT_TIMESTAMP WHERE id='software-lesson-14';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: متغیر، فهرست، دیکشنری و تابع. واژگان: sample، feature، target، dataframe و data type.

## خطاهای رایج و روش تشخیص
خطاها: واردکردن target در X؛ دیدن چند ردیف اول و نتیجه‌گیری؛ نادیده‌گرفتن واحدها. تشخیص: schema و معنای هر ستون را بنویس.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-1';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: چهار عمل اصلی و نمایش عددها. واژگان: vector، matrix، dimension، dot product و shape.

## خطاهای رایج و روش تشخیص
خطاها: ابعاد ناسازگار؛ جابه‌جایی سطر و ستون؛ تفسیر عدد بدون معنای ویژگی. تشخیص: shape را بنویس و نمونه‌ای را دستی محاسبه کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-2';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: کسر، درصد و میانگین. واژگان: population، sample، median، variance و outlier.

## خطاهای رایج و روش تشخیص
خطاها: اتکای کور به میانگین؛ تعمیم نمونهٔ کوچک؛ یکی‌دانستن همبستگی و علیت. تشخیص: میانگین و میانه را همراه روش نمونه‌گیری گزارش کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-3';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: ویژگی و برچسب. واژگان: supervised learning، classification، regression و inference.

## خطاهای رایج و روش تشخیص
خطاها: استفاده از پاسخ واقعی در ویژگی‌ها؛ ارزیابی روی دادهٔ آموزش؛ خلط train و prediction. تشخیص: X و y و منشأ هر ستون را جدا ثبت کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-4';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: تقسیم داده و مفهوم خطا. واژگان: overfitting، underfitting، generalization و regularization.

## خطاهای رایج و روش تشخیص
خطاها: بررسی فقط train؛ تنظیم مدل با test؛ فرض بهتر بودن مدل پیچیده. تشخیص: خطای train و validation را با baseline مقایسه کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-5';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: درصد و جدول شمارش. واژگان: TP، FP، TN، FN، precision و recall.

## خطاهای رایج و روش تشخیص
خطاها: Accuracy تنها در دادهٔ نامتوازن؛ جابه‌جایی precision و recall؛ نادیده‌گرفتن هزینهٔ خطا. تشخیص: ابتدا ماتریس را دستی پر کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-6';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: بردار، ضرب و تابع. واژگان: neuron، weight، bias، activation و layer.

## خطاهای رایج و روش تشخیص
خطاها: فرض کیفیت با زیادکردن لایه؛ حذف activation؛ تفسیر وزن به‌عنوان رابطهٔ علّی. تشخیص: یک نورون را عددی محاسبه کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-7';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: احتمال مقدماتی و توالی متن. واژگان: token، context، next-token prediction و hallucination.

## خطاهای رایج و روش تشخیص
خطاها: توکن=کلمه؛ متن روان=حقیقت؛ فرض دسترسی دائمی مدل به خبر روز. تشخیص: ادعاها را مستقل و با منبع بیرونی راستی‌آزمایی کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-8';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: داده و مدل. واژگان: bias، privacy، leakage، subgroup و model card.

## خطاهای رایج و روش تشخیص
خطاها: معیار کلی برای همهٔ گروه‌ها؛ ارسال دادهٔ خصوصی؛ تعمیم بی‌پشتوانه؛ پنهان‌کردن عدم قطعیت. تشخیص: محدودیت و عملکرد گروه‌ها را مستند کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-9';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: dataframe و آمار توصیفی. واژگان: EDA، missing value، duplicate، outlier و preprocessing.

## خطاهای رایج و روش تشخیص
خطاها: حذف همهٔ ردیف‌های ناقص؛ پاک‌کردن هر پرت؛ نرمال‌سازی قبل از split. تشخیص: توزیع و تعداد ردیف قبل/بعد را مقایسه کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-10';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: تعریف target. واژگان: regression، classification، baseline و class label.

## خطاهای رایج و روش تشخیص
خطاها: Accuracy برای خروجی پیوسته؛ تفسیر کد کلاس به‌عنوان مقدار؛ مقایسه بدون baseline. تشخیص: نوع پاسخ مسئله را مستقل از encoding تعیین کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-11';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: پیش‌پردازش و یادگیری نظارت‌شده. واژگان: train، validation، test، cross-validation و leakage.

## خطاهای رایج و روش تشخیص
خطاها: fit scaler روی کل داده؛ tuning روی test؛ split تصادفی برای دادهٔ زمانی/گروهی بدون بررسی. تشخیص: جریان fit/transform را رسم کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-12';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: تابع و مشتق مقدماتی. واژگان: loss، gradient، learning rate، parameter و optimization.

## خطاهای رایج و روش تشخیص
خطاها: خلط معیار گزارش با loss؛ حرکت در جهت مثبت گرادیان؛ نرخ یادگیری بزرگ. تشخیص: مقدار تابع را قبل و بعد گام حساب کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-13';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: نورون و تابع هزینه. واژگان: forward pass، backpropagation، batch، epoch و optimizer.

## خطاهای رایج و روش تشخیص
خطاها: backprop را optimizer نامیدن؛ خلط epoch و batch؛ ندیدن validation. تشخیص: ترتیب prediction، loss، gradient و update را رسم کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-14';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: بردار و شباهت عددی. واژگان: embedding، vector space، similarity، chunk و retrieval.

## خطاهای رایج و روش تشخیص
خطاها: نزدیک‌ترین بردار=پاسخ درست؛ برش متن بدون زمینه؛ نیاوردن منبع؛ خلط خطای بازیابی و تولید. تشخیص: اسناد بازیابی‌شده را با پرسش تطبیق بده.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-15';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: EDA، یادگیری نظارت‌شده و معیارها. واژگان: research question، reproducibility، random seed، baseline و protocol.

## خطاهای رایج و روش تشخیص
خطاها: مدل‌سازی پیش از سؤال؛ انتخاب seed دلخواه؛ نبود baseline؛ ثبت‌نکردن نسخه‌ها. تشخیص: آزمایش را فقط از روی پروتکل بازسازی کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-16';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: مدل آموزش‌دیده و ماتریس درهم‌ریختگی. واژگان: per-class metric، error analysis، limitation و external validity.

## خطاهای رایج و روش تشخیص
خطاها: انتخاب بهترین عدد؛ پنهان‌کردن کلاس ضعیف؛ استفاده از test برای tuning؛ تعمیم Iris به کاربرد واقعی. تشخیص: نتیجه و خطای هر کلاس را کنار هم گزارش کن.', updated_at=CURRENT_TIMESTAMP WHERE id='ai-lesson-17';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: فایل و پوشه. واژگان: filesystem، absolute path، relative path، working directory و root.

## خطاهای رایج و روش تشخیص
خطاها: فرمان از مسیر اشتباه؛ فاصلهٔ نام فایل؛ حذف بدون کنترل مقصد. تشخیص: قبل از عملیات تغییردهنده pwd و ls را اجرا کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-1';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: اجرای برنامه. واژگان: process، PID، service، parent process و resource.

## خطاهای رایج و روش تشخیص
خطاها: یکی‌دانستن برنامه و پردازه؛ توقف اجباری بدون بررسی؛ قضاوت دربارهٔ پردازهٔ ناشناس. تشخیص: نام، PID، مالک و مصرف منابع را بررسی کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-2';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: فایل و پوشه. واژگان: owner، group، read، write، execute و least privilege.

## خطاهای رایج و روش تشخیص
خطاها: مجوز 777؛ استفادهٔ روزمره از root؛ خلط execute فایل و پوشه. تشخیص: مجوز هر دسته را با نیاز واقعی مقایسه کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-3';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: عمل‌های اصلی و باینری مقدماتی. واژگان: IPv4، prefix، subnet، network address و broadcast.

## خطاهای رایج و روش تشخیص
خطاها: /24 به‌معنی ۲۴ میزبان؛ شمردن آدرس شبکه و broadcast در شبکهٔ معمولی؛ تعمیم قوانین به /31 و /32. تشخیص: ماسک را به بیت تبدیل کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-4';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: IP و مرورگر. واژگان: DNS، resolver، URL، HTTP، status code و header.

## خطاهای رایج و روش تشخیص
خطاها: DNS را میزبان وب دانستن؛ 404 را خطای DNS دانستن؛ فرض کافی‌بودن 2xx. تشخیص: حل نام، اتصال و پاسخ HTTP را جدا بررسی کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-5';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: IP، DNS و HTTP. واژگان: route، gateway، reachability، timeout و connection refused.

## خطاهای رایج و روش تشخیص
خطاها: ping=سلامت سایت؛ تغییر چند تنظیم هم‌زمان؛ ندیدن تفاوت timeout/refused/DNS. تشخیص: مرحله‌ای از رابط تا سرویس داده جمع کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-6';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: HTTP و پردازه. واژگان: client، server، bind، port و API.

## خطاهای رایج و روش تشخیص
خطاها: اعتماد کامل به کلاینت؛ اعتبارسنجی فقط در مرورگر؛ bind به همهٔ رابط‌ها بدون نیاز. تشخیص: مسیر داده و محل اعتبارسنجی را رسم کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-7';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: HTTP، دامنه و کلید عمومی. واژگان: TLS، certificate، hostname، CA و handshake.

## خطاهای رایج و روش تشخیص
خطاها: قفل مرورگر=محتوای درست؛ نادیده‌گرفتن خطای گواهی؛ استناد به RFC قدیمی. تشخیص: نام، زنجیرهٔ اعتماد و اعتبار را بررسی کن؛ RFC 9846 در ژوئیهٔ ۲۰۲۶ جایگزین RFC 8446 شد.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-8';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: خروجی سرویس و زمان پاسخ. واژگان: log، metric، health check، latency و percentile.

## خطاهای رایج و روش تشخیص
خطاها: میانگین برای پنهان‌کردن کندی؛ health check موفق=سلامت کامل؛ لاگ بدون زمان. تشخیص: روند، بازه، صدک و نرخ خطا را کنار هم ببین.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-9';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: ترمینال. واژگان: shell، argument، option، stdout، stderr و pipe.

## خطاهای رایج و روش تشخیص
خطاها: فرمان ناشناخته با دسترسی بالا؛ خروجی خالی=موفقیت؛ ندیدن کد خروج؛ مسیر مبهم. تشخیص: help و exit code را بخوان و با دادهٔ نمونه شروع کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-10';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: پردازه و فایل. واژگان: package، package manager، service manager، journal و dependency.

## خطاهای رایج و روش تشخیص
خطاها: اسکریپت ناشناس؛ restart بدون بررسی؛ فرض systemd روی همهٔ توزیع‌ها؛ انتشار لاگ حساس. تشخیص: توزیع را شناسایی و ابتدا وضعیت/لاگ را فقط بخوان.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-11';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: IP و شبکهٔ محلی. واژگان: Ethernet، MAC، ARP، DHCP و gateway.

## خطاهای رایج و روش تشخیص
خطاها: ARP مستقیم برای مقصد خارج از subnet؛ یکی‌دانستن MAC و IP؛ محدوددانستن DHCP به IP. تشخیص: محلی یا خارج‌ازشبکه بودن مقصد را تعیین کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-12';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: IP و ارتباط برنامه‌ها. واژگان: TCP، UDP، port، socket و multiplexing.

## خطاهای رایج و روش تشخیص
خطاها: UDP همیشه سریع‌تر؛ TCP مرز پیام را حفظ می‌کند؛ پورت=آدرس میزبان. تشخیص: نیاز به ترتیب، تحویل، تأخیر و بازیابی را پیش از انتخاب بنویس.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-13';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: فایل، پردازه، پورت و HTTP. واژگان: loopback، bind address، listener و local service.

## خطاهای رایج و روش تشخیص
خطاها: bind به 0.0.0.0؛ توقف‌نکردن سرور؛ اجرای دستور از پوشهٔ اشتباه. تشخیص: bind و پورت را ببین و فقط از همان دستگاه تست کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-14';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: IP، پورت و جهت درخواست. واژگان: firewall، inbound، outbound، allow rule و least privilege.

## خطاهای رایج و روش تشخیص
خطاها: بازکردن همهٔ پورت‌ها؛ قاعده بدون دلیل؛ تغییر فایروال شبکهٔ واقعی برای تمرین. تشخیص: مبدأ، مقصد، جهت، پروتکل، پورت و نیاز را ثبت کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-15';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: فایل‌سیستم، سرویس، IP و HTTP. واژگان: topology، scope، acceptance test، loopback و runbook.

## خطاهای رایج و روش تشخیص
خطاها: گسترش به اینترنت عمومی؛ نبود نمودار مسیر؛ فراموشی توقف/rollback؛ ثبت اطلاعات شبکهٔ شخصی. تشخیص: دامنه و مرز ایمنی را پیش از ساخت مرور کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-16';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: معماری و ابزارهای مشاهده‌گر. واژگان: deployment، listener، process، HTTP response و evidence.

## خطاهای رایج و روش تشخیص
خطاها: پوشهٔ ریشهٔ اشتباه؛ bind عمومی؛ باقی‌گذاشتن سرویس؛ نبود status ثبت‌شده. تشخیص: فرمان، bind، پورت، پردازه و پاسخ curl را ثبت کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-17';
UPDATE lessons SET body_markdown = body_markdown || '

## پیش‌نیاز و واژگان
پیش‌نیاز: اجرای سرویس و status code. واژگان: 404، connection refused، timeout، hypothesis و rollback.

## خطاهای رایج و روش تشخیص
خطاها: یکی‌گرفتن 404 و خطای اتصال؛ تغییر چند متغیر با هم؛ نبود آزمون پس از اصلاح. تشخیص: خطا را جدا بازتولید و پیش/پس از اصلاح را ثبت کن.', updated_at=CURRENT_TIMESTAMP WHERE id='systems-lesson-18';
