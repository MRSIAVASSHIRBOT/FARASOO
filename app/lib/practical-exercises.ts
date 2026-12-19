export type PracticalExercise = {
  id: string;
  courseId: "software" | "ai" | "systems";
  title: string;
  level: "beginner" | "intermediate";
  objective: string;
  task: string;
  starter: string;
  expectedBehavior: string[];
  hints: [string, string];
  referenceSolution: string;
  rubric: { criterion: string; points: number }[];
  safetyNote: string;
};

export const practicalExercises: PracticalExercise[] = [
  {
    id: "py-01",
    courseId: "software",
    title: "محاسبهٔ مجموع و میانگین",
    level: "beginner",
    objective: "تمرین فهرست، حلقه، شرط و بازگرداندن نتیجه از تابع.",
    task: "تابعی به نام summarize_scores بنویس که فهرستی از نمره‌ها را بگیرد و مجموع و میانگین را برگرداند. برای فهرست خالی، میانگین را صفر در نظر بگیر.",
    starter: "def summarize_scores(scores):\n    # TODO: calculate total and average\n    pass",
    expectedBehavior: ["برای [12, 18] مجموع 30 و میانگین 15 است.", "برای فهرست خالی مجموع و میانگین هر دو صفر هستند.", "تابع نتیجه را برمی‌گرداند و صرفاً چاپ نمی‌کند."],
    hints: ["ابتدا با sum مجموع را حساب کن.", "برای جلوگیری از تقسیم بر صفر، خالی‌بودن فهرست را پیش از محاسبهٔ میانگین بررسی کن."],
    referenceSolution: "def summarize_scores(scores):\n    total = sum(scores)\n    average = total / len(scores) if scores else 0\n    return total, average",
    rubric: [{ criterion: "محاسبهٔ صحیح مجموع", points: 2 }, { criterion: "مدیریت فهرست خالی", points: 2 }, { criterion: "بازگرداندن هر دو مقدار", points: 1 }],
    safetyNote: "این تمرین را فقط با داده‌های نمونه و در محیط محلی خودت اجرا کن؛ هیچ فایل یا دادهٔ شخصی لازم نیست."
  },
  {
    id: "py-02",
    courseId: "software",
    title: "پیداکردن خطای مرزی",
    level: "intermediate",
    objective: "تقویت آزمون‌نویسی و تحلیل شرط‌های مرزی.",
    task: "تابع classify_age در کد آغازین، افراد 18 ساله را اشتباه در گروه نابالغ قرار می‌دهد. شرط را اصلاح کن و دست‌کم چهار آزمون برای مرزها و ورودی نامعتبر پیشنهاد بده.",
    starter: "def classify_age(age):\n    if not isinstance(age, int) or age < 0:\n        return \"invalid\"\n    if age <= 18:\n        return \"minor\"\n    return \"adult\"",
    expectedBehavior: ["سن 17 باید minor باشد.", "سن 18 باید adult باشد.", "سن صفر معتبر است.", "سن منفی باید invalid باشد."],
    hints: ["مرز دقیق بین دو گروه را روی کاغذ مشخص کن.", "به‌جای آزمون چند مقدار معمولی، مقدارهای 0، 17، 18 و -1 را بررسی کن."],
    referenceSolution: "def classify_age(age):\n    if not isinstance(age, int) or age < 0:\n        return \"invalid\"\n    if age < 18:\n        return \"minor\"\n    return \"adult\"",
    rubric: [{ criterion: "تشخیص مرز 17 و 18", points: 2 }, { criterion: "مدیریت ورودی نامعتبر", points: 2 }, { criterion: "پوشش آزمون‌های مرزی", points: 1 }],
    safetyNote: "از اطلاعات واقعی اشخاص استفاده نکن؛ سن‌ها صرفاً دادهٔ ساختگی تمرین هستند."
  },
  {
    id: "ai-01",
    courseId: "ai",
    title: "تشخیص نشت داده",
    level: "beginner",
    objective: "شناخت ویژگی‌ها، برچسب هدف و نشت داده پیش از آموزش مدل.",
    task: "جدول فرضی زیر را بررسی کن: study_hours، attendance، final_grade، passed. اگر هدف پیش‌بینی passed باشد، مشخص کن کدام ستون‌ها می‌توانند ورودی باشند و کدام ستون باید target باشد. توضیح بده چرا final_grade ممکن است نشت اطلاعات ایجاد کند.",
    starter: "columns = [\"study_hours\", \"attendance\", \"final_grade\", \"passed\"]\ntarget = None\nfeatures = []",
    expectedBehavior: ["passed به‌عنوان target انتخاب می‌شود.", "study_hours و attendance نامزدهای ورودی هستند.", "final_grade اگر مستقیماً مبنای تعیین passed باشد، اطلاعات پاسخ را افشا می‌کند."],
    hints: ["از خودت بپرس هر ستون در زمان پیش‌بینی واقعاً در دسترس است؟", "ستونی که پاسخ را مستقیم یا غیرمستقیم رمزگذاری کند، ویژگی مناسبی نیست."],
    referenceSolution: "target = \"passed\"\nfeatures = [\"study_hours\", \"attendance\"]\n# final_grade is excluded if it directly determines passed.",
    rubric: [{ criterion: "انتخاب target صحیح", points: 2 }, { criterion: "انتخاب ویژگی‌های قابل‌دسترس", points: 2 }, { criterion: "توضیح روشن نشت داده", points: 1 }],
    safetyNote: "داده‌ها فرضی‌اند. برای تمرین از اطلاعات تحصیلی واقعی خود یا دیگران استفاده نکن."
  },
  {
    id: "ai-02",
    courseId: "ai",
    title: "خواندن ماتریس درهم‌ریختگی",
    level: "intermediate",
    objective: "تفسیر خطاهای طبقه‌بندی و انتخاب معیار متناسب با مسئله.",
    task: "در یک مسئلهٔ دودویی، مدل 8 مثبت واقعی را درست تشخیص داده، 2 مثبت را از دست داده، 5 مورد منفی را اشتباه مثبت اعلام کرده و 85 منفی را درست تشخیص داده است. TP، FN، FP و TN را بنویس و precision و recall را محاسبه کن.",
    starter: "TP = None\nFN = None\nFP = None\nTN = None\nprecision = None\nrecall = None",
    expectedBehavior: ["TP=8، FN=2، FP=5 و TN=85 است.", "precision برابر 8/13 است.", "recall برابر 8/10 یا 0.8 است."],
    hints: ["مثبتِ درست با مثبتِ پیش‌بینی‌شده یکی نیست؛ جدول چهارخانه‌ای را رسم کن.", "precision=TP/(TP+FP) و recall=TP/(TP+FN)."],
    referenceSolution: "TP, FN, FP, TN = 8, 2, 5, 85\nprecision = TP / (TP + FP)\nrecall = TP / (TP + FN)",
    rubric: [{ criterion: "تعیین چهار خانه", points: 2 }, { criterion: "محاسبهٔ precision", points: 1 }, { criterion: "محاسبهٔ recall و تفسیر", points: 2 }],
    safetyNote: "این مثال صرفاً آموزشی است و نباید برای تصمیم‌گیری پزشکی، حقوقی یا پرخطر استفاده شود."
  },
  {
    id: "sys-01",
    courseId: "systems",
    title: "تشخیص مرحلهٔ خرابی وب‌سایت",
    level: "beginner",
    objective: "تفکیک DNS، اتصال TCP، TLS و پاسخ HTTP در عیب‌یابی.",
    task: "یک سناریوی ساختگی داریم: نام دامنه به IP تبدیل می‌شود، اتصال TCP برقرار می‌شود، اما مرورگر خطای گواهی TLS نشان می‌دهد. مشخص کن کدام لایه‌ها تا اینجا کار کرده‌اند و کدام بخش باید بررسی شود.",
    starter: "observations = {\n    \"dns_resolved\": True,\n    \"tcp_connected\": True,\n    \"tls_valid\": False,\n    \"http_response_received\": False,\n}",
    expectedBehavior: ["DNS و برقراری TCP موفق بوده‌اند.", "مسئله در مرحلهٔ اعتبارسنجی TLS است.", "تا پیش از تکمیل TLS، دریافت پاسخ HTTP تأیید نشده است."],
    hints: ["هر مشاهده فقط همان مرحله را ثابت می‌کند، نه تمام مسیر را.", "گواهی، نام میزبان، زنجیرهٔ اعتماد و ساعت سیستم از موارد بررسی TLS هستند."],
    referenceSolution: "DNS resolution and TCP connection succeeded.\nInvestigate certificate validity, hostname matching, trust chain, and system clock.\nDo not conclude that HTTP is healthy yet.",
    rubric: [{ criterion: "تفکیک DNS و TCP", points: 2 }, { criterion: "شناسایی TLS به‌عنوان مرحلهٔ مسئله", points: 2 }, { criterion: "پرهیز از نتیجه‌گیری دربارهٔ HTTP", points: 1 }],
    safetyNote: "سناریو کاملاً فرضی است؛ بررسی را فقط روی سامانه‌ای انجام بده که مالک آن هستی یا مجوز صریح داری."
  },
  {
    id: "sys-02",
    courseId: "systems",
    title: "تحلیل سرویس محلی",
    level: "intermediate",
    objective: "درک تفاوت loopback و bind address و تحلیل پیام connection refused.",
    task: "یک برنامهٔ محلی روی 127.0.0.1:8000 اجرا شده است. کاربر از همان دستگاه به 127.0.0.1:8000 وصل می‌شود و موفق است، اما از دستگاه دیگری با IP شبکهٔ محلی دسترسی ندارد. دو علت محتمل و یک روش بررسی مجاز پیشنهاد بده.",
    starter: "service_host = \"127.0.0.1\"\nservice_port = 8000\n# Explain why another device cannot reach this service.",
    expectedBehavior: ["127.0.0.1 فقط loopback همان دستگاه است.", "سرویس احتمالاً روی رابط شبکهٔ محلی bind نشده است.", "قواعد فایروال و تنظیمات دسترسی باید در محیط مجاز بررسی شوند."],
    hints: ["آدرس مقصد روی دستگاه دوم به loopback خودش اشاره می‌کند، نه رایانهٔ میزبان.", "بین bind address سرویس و آدرس مقصدی که client استفاده می‌کند تفاوت بگذار."],
    referenceSolution: "The service listens only on the host's loopback interface.\nFor an authorized lab, inspect the service bind configuration and host firewall policy.\nDo not expose a development service to untrusted networks.",
    rubric: [{ criterion: "توضیح loopback", points: 2 }, { criterion: "تشخیص bind محدود", points: 2 }, { criterion: "پیشنهاد بررسی امن و مجاز", points: 1 }],
    safetyNote: "هیچ پورتی را روی شبکهٔ عمومی باز نکن. این تمرین فقط برای دستگاه‌ها و شبکهٔ آزمایشگاهی تحت مالکیت یا مجوز توست."
  },
  {
    id: "py-03",
    courseId: "software",
    title: "پاک‌سازی ورودی‌های متنی",
    level: "intermediate",
    objective: "مدیریت خطاهای تبدیل نوع و جداسازی دادهٔ معتبر از ورودی نامعتبر.",
    task: "تابع parse_scores یک فهرست از رشته‌ها می‌گیرد. مقدارهای عددی را به عدد صحیح تبدیل کن و تعداد مقدارهای خالی یا نامعتبر را نیز بشمار. برنامه نباید با اولین مقدار نامعتبر متوقف شود.",
    starter: "def parse_scores(values):\n    valid_scores = []\n    rejected = 0\n    for value in values:\n        # TODO: convert safely\n        pass\n    return valid_scores, rejected",
    expectedBehavior: ["برای [\"12\", \"\", \"18\", \"abc\", \"20\"] خروجی ([12, 18, 20], 2) است.", "ورودی نامعتبر باعث توقف کل تابع نمی‌شود.", "تابع هم فهرست معتبرها و هم تعداد ردشده‌ها را برمی‌گرداند."],
    hints: ["تبدیل int ممکن است ValueError ایجاد کند؛ آن را در محدودهٔ کوچک همان تبدیل مدیریت کن.", "پس از موفقیت تبدیل، مقدار را به valid_scores اضافه کن؛ در except شمارنده را افزایش بده."],
    referenceSolution: "def parse_scores(values):\n    valid_scores = []\n    rejected = 0\n    for value in values:\n        try:\n            valid_scores.append(int(value.strip()))\n        except ValueError:\n            rejected += 1\n    return valid_scores, rejected",
    rubric: [{ criterion: "تبدیل صحیح رشته‌های عددی", points: 2 }, { criterion: "مدیریت ValueError بدون توقف", points: 2 }, { criterion: "گزارش تعداد ورودی‌های ردشده", points: 1 }],
    safetyNote: "ورودی‌ها داده‌های ساختگی‌اند. این تمرین نیازی به خواندن فایل واقعی یا اطلاعات شخصی ندارد."
  },
  {
    id: "py-04",
    courseId: "software",
    title: "یافتن نخستین مقدار تکراری",
    level: "intermediate",
    objective: "کاربرد set برای جست‌وجوی سریع و تحلیل ترتیب پیمایش.",
    task: "تابع find_first_duplicate را کامل کن. تابع باید نخستین مقداری را برگرداند که هنگام پیمایش برای بار دوم دیده می‌شود؛ اگر تکراری وجود نداشت، None برگرداند.",
    starter: "def find_first_duplicate(items):\n    seen = set()\n    for item in items:\n        # TODO: detect a repeated item\n        pass\n    return None",
    expectedBehavior: ["برای [\"a\", \"b\", \"a\", \"c\"] مقدار \"a\" برگردانده می‌شود.", "برای [1, 2, 3] مقدار None برگردانده می‌شود.", "ترتیب پیمایش فهرست حفظ می‌شود و تابع فقط نخستین تکرار را گزارش می‌کند."],
    hints: ["یک set از مقدارهایی نگه دار که تاکنون دیده‌ای.", "پیش از افزودن هر مقدار به set، بررسی کن که آیا از قبل در آن وجود دارد."],
    referenceSolution: "def find_first_duplicate(items):\n    seen = set()\n    for item in items:\n        if item in seen:\n            return item\n        seen.add(item)\n    return None",
    rubric: [{ criterion: "استفادهٔ صحیح از set", points: 2 }, { criterion: "تشخیص تکرار پیش از افزودن", points: 2 }, { criterion: "بازگرداندن None در نبود تکرار", points: 1 }],
    safetyNote: "مقادیر تمرین ساختگی‌اند؛ هیچ دادهٔ واقعی کاربر یا فهرست مخاطبان را وارد نکن."
  },
  {
    id: "ai-03",
    courseId: "ai",
    title: "تشخیص بیش‌برازش با دادهٔ اعتبارسنجی",
    level: "intermediate",
    objective: "تفسیر شکاف عملکرد آموزش و اعتبارسنجی و پرهیز از انتخاب مدل صرفاً با نمرهٔ آموزش.",
    task: "دو مدل روی یک مسئله و تقسیم دادهٔ یکسان آموزش یافته‌اند. مدل A دقت آموزش 0.99 و اعتبارسنجی 0.72 دارد؛ مدل B دقت آموزش 0.90 و اعتبارسنجی 0.87 دارد. توضیح بده کدام مدل در این مرحله گزینهٔ مناسب‌تری است و چرا؛ همچنین نقش مجموعهٔ آزمون نهایی را مشخص کن.",
    starter: "model_a = {\"train_accuracy\": 0.99, \"validation_accuracy\": 0.72}\nmodel_b = {\"train_accuracy\": 0.90, \"validation_accuracy\": 0.87}\nselected_model = None\nreason = \"\"",
    expectedBehavior: ["مدل B بر اساس عملکرد اعتبارسنجی گزینهٔ مناسب‌تری برای بررسی بیشتر است.", "شکاف زیاد مدل A نشانهٔ احتمالی بیش‌برازش است.", "مجموعهٔ آزمون نهایی نباید برای انتخاب مکرر مدل استفاده شود و باید تا ارزیابی نهایی کنار گذاشته شود."],
    hints: ["عملکرد روی دادهٔ دیده‌نشده در اعتبارسنجی از دقت آموزش برای سنجش تعمیم مهم‌تر است.", "اعتبارسنجی برای انتخاب مدل است؛ آزمون نهایی برای برآورد نهایی عملکرد پس از تثبیت تصمیم‌ها."],
    referenceSolution: "selected_model = \"B\"\nreason = \"B has stronger validation accuracy and a smaller train-validation gap. Keep the final test set untouched until model selection is complete.\"",
    rubric: [{ criterion: "انتخاب مدل بر اساس اعتبارسنجی", points: 2 }, { criterion: "تشخیص نشانهٔ بیش‌برازش در مدل A", points: 2 }, { criterion: "توضیح استفادهٔ درست از test set", points: 1 }],
    safetyNote: "اعداد ساختگی‌اند. انتخاب مدل باید با توجه به نوع داده، معیار مناسب و محدودیت‌های مسئله نیز بازبینی شود."
  },
  {
    id: "ai-04",
    courseId: "ai",
    title: "وقتی دقت ۹۹ درصد گمراه‌کننده است",
    level: "intermediate",
    objective: "تحلیل عدم‌توازن کلاس‌ها و شناخت محدودیت accuracy.",
    task: "در یک مجموعهٔ ۱۰۰۰تایی، ۹۹۰ نمونه منفی و ۱۰ نمونه مثبت وجود دارد. مدلی همهٔ نمونه‌ها را منفی پیش‌بینی می‌کند. مقادیر TP، FN، FP و TN، دقت کلی، recall و balanced accuracy را محاسبه و توضیح بده چرا accuracy به‌تنهایی کافی نیست.",
    starter: "TP = 0\nFN = 10\nFP = 0\nTN = 990\naccuracy = None\nrecall = None\nbalanced_accuracy = None",
    expectedBehavior: ["accuracy برابر 0.99 است اما recall برابر صفر است.", "balanced accuracy برابر 0.5 است.", "مدل هیچ نمونهٔ مثبت را پیدا نکرده؛ بنابراین accuracy بالا به‌تنهایی نشان‌دهندهٔ عملکرد مفید نیست."],
    hints: ["accuracy=(TP+TN)/(TP+TN+FP+FN) و recall=TP/(TP+FN).", "balanced accuracy میانگین recall کلاس مثبت و specificity کلاس منفی است."],
    referenceSolution: "accuracy = (TP + TN) / (TP + TN + FP + FN)  # 0.99\nrecall = TP / (TP + FN)  # 0.0\nspecificity = TN / (TN + FP)  # 1.0\nbalanced_accuracy = (recall + specificity) / 2  # 0.5",
    rubric: [{ criterion: "محاسبهٔ چهار خانهٔ confusion matrix", points: 1 }, { criterion: "محاسبهٔ accuracy و recall", points: 2 }, { criterion: "محاسبه و تفسیر balanced accuracy", points: 2 }],
    safetyNote: "این داده‌ها فرضی‌اند. معیارهای مدل را بدون زمینهٔ مسئله برای تصمیم‌های پزشکی، حقوقی یا حساس به‌کار نبر."
  },
  {
    id: "sys-03",
    courseId: "systems",
    title: "ردیابی زنجیرهٔ DNS",
    level: "intermediate",
    objective: "تمایز رکوردهای CNAME و A و دنبال‌کردن نام مستعار تا نشانی IP.",
    task: "در منطقهٔ ساختگی lab.test، رکوردها چنین‌اند: www.lab.test یک CNAME به edge.lab.test دارد؛ edge.lab.test یک A با مقدار 192.0.2.10 دارد؛ api.lab.test یک A با مقدار 192.0.2.20 دارد. مسیر حل نام www و api را توضیح بده و تفاوت alias با نشانی نهایی را مشخص کن.",
    starter: "records = {\n    \"www.lab.test\": (\"CNAME\", \"edge.lab.test\"),\n    \"edge.lab.test\": (\"A\", \"192.0.2.10\"),\n    \"api.lab.test\": (\"A\", \"192.0.2.20\"),\n}\n# Trace www.lab.test and api.lab.test",
    expectedBehavior: ["www.lab.test ابتدا به edge.lab.test اشاره می‌کند و سپس به 192.0.2.10 می‌رسد.", "api.lab.test مستقیماً رکورد A با مقدار 192.0.2.20 دارد.", "CNAME نام مستعار است و خودش نشانی IP محسوب نمی‌شود."],
    hints: ["CNAME را مانند ارجاع به نام دیگر دنبال کن؛ تا زمانی که به رکورد مناسب مانند A برسی.", "برای api.lab.test نیازی به دنبال‌کردن CNAME نیست چون رکورد A مستقیم دارد."],
    referenceSolution: "www.lab.test -> CNAME edge.lab.test -> A 192.0.2.10\napi.lab.test -> A 192.0.2.20\nThe addresses in this exercise belong to a documentation-only range.",
    rubric: [{ criterion: "ردیابی صحیح زنجیرهٔ CNAME", points: 2 }, { criterion: "تشخیص رکورد A مستقیم برای api", points: 2 }, { criterion: "توضیح تفاوت نام مستعار و IP", points: 1 }],
    safetyNote: "از دامنه و IPهای مستنداتی و ساختگی استفاده شده است؛ این تمرین نیازی به پرس‌وجوی DNS در اینترنت ندارد."
  },
  {
    id: "sys-04",
    courseId: "systems",
    title: "سرویس فعال است، اما فقط محلی گوش می‌دهد",
    level: "intermediate",
    objective: "تفکیک وضعیت سرویس از وضعیت socket و فهم bind روی loopback.",
    task: "خروجی فرضی می‌گوید سرویس demo.service فعال است و یک socket روی 127.0.0.1:8000 در حالت LISTEN قرار دارد. توضیح بده این دو مشاهده چه چیزی را ثابت می‌کنند و چرا دستگاه دیگری در شبکه نمی‌تواند با همین نشانی به سرویس برسد.",
    starter: "systemd_state = \"active\"\nsocket_state = \"LISTEN\"\nlocal_bind = \"127.0.0.1:8000\"\n# Write a diagnosis and two safe checks.",
    expectedBehavior: ["active وضعیت واحد systemd را نشان می‌دهد، نه دسترسی‌پذیری از همهٔ رابط‌ها.", "LISTEN نشان می‌دهد یک socket در انتظار اتصال است.", "127.0.0.1 رابط loopback همان دستگاه است و برای دسترسی از دستگاه دیگر مناسب نیست."],
    hints: ["وضعیت process/service و وضعیت socket دو مشاهدهٔ جداگانه‌اند.", "برای دسترسی شبکه‌ای مجاز، ابتدا نیاز واقعی و سیاست فایروال را بررسی کن؛ سرویس توسعه را بی‌دلیل عمومی نکن."],
    referenceSolution: "The service unit is active and a socket is listening, but it is bound to loopback.\nA remote host's 127.0.0.1 refers to that remote host, not this server.\nFor an authorized lab, inspect the service bind configuration and host firewall policy before changing exposure.",
    rubric: [{ criterion: "تفکیک وضعیت systemd از socket", points: 2 }, { criterion: "توضیح دقیق loopback", points: 2 }, { criterion: "پیشنهاد بررسی امن و محدود", points: 1 }],
    safetyNote: "این تمرین فقط سناریوی محلی و مجاز است؛ سرویس آزمایشی را روی شبکهٔ عمومی منتشر نکن."
  },
  {
    id: "py-05",
    courseId: "software",
    title: "تحلیل نمره‌ها با شرط و حلقه",
    level: "intermediate",
    objective: "ترکیب پیمایش فهرست، شاخه‌بندی چندحالته، اعتبارسنجی ورودی و آزمون مرزها.",
    task: "تابعی به نام summarize_scores بنویس که فهرستی از مقدارها را بگیرد و تعداد نمره‌های عالی (۱۸ تا ۲۰)، قبول (۱۰ تا ۱۷)، نیازمند تلاش (۰ تا ۹) و نامعتبر را به همین ترتیب برگرداند. فقط عدد صحیح معتبر در بازهٔ صفر تا بیست نمره محسوب می‌شود؛ مقدار بولی، متن و عدد خارج از بازه نامعتبر است.",
    starter: "def summarize_scores(scores):\n    excellent = 0\n    passed = 0\n    needs_review = 0\n    invalid = 0\n\n    # TODO: inspect each score and update exactly one counter\n\n    return excellent, passed, needs_review, invalid",
    expectedBehavior: [
      "برای [20, 18, 17, 10, 9, 0, -1, 21, \"10\", True] خروجی (2, 2, 2, 4) است.",
      "مرزهای 9 و 10 و نیز 17 و 18 در گروه درست قرار می‌گیرند.",
      "مقدار بولی، متن و عدد خارج از بازه در شمارندهٔ نامعتبر قرار می‌گیرند."
    ],
    hints: [
      "چهار شمارنده را پیش از حلقه با صفر مقداردهی کن و در هر دور فقط یکی از آن‌ها را افزایش بده.",
      "ابتدا نامعتبر بودن نوع یا بازه را بررسی کن؛ سپس شرط‌ها را از نمرهٔ بالاتر به پایین‌تر مرتب کن."
    ],
    referenceSolution: "def summarize_scores(scores):\n    excellent = 0\n    passed = 0\n    needs_review = 0\n    invalid = 0\n\n    for score in scores:\n        if isinstance(score, bool) or not isinstance(score, int) or score < 0 or score > 20:\n            invalid += 1\n        elif score >= 18:\n            excellent += 1\n        elif score >= 10:\n            passed += 1\n        else:\n            needs_review += 1\n\n    return excellent, passed, needs_review, invalid",
    rubric: [
      { criterion: "استفادهٔ درست از for و به‌روزرسانی شمارنده‌ها", points: 2 },
      { criterion: "ترتیب درست شرط‌ها و مرزهای ۹/۱۰ و ۱۷/۱۸", points: 1 },
      { criterion: "تشخیص نوع و مقدار نامعتبر، از جمله bool", points: 1 },
      { criterion: "بازگرداندن چهار نتیجه به ترتیب خواسته‌شده", points: 1 }
    ],
    safetyNote: "همهٔ مقدارها ساختگی‌اند. از نمره یا اطلاعات واقعی دانش‌آموزان استفاده نکن؛ این تمرین برای تحلیل دادهٔ نمونه است."
  },

];

export function getExercisesForCourse(courseId: PracticalExercise["courseId"]): PracticalExercise[] {
  return practicalExercises.filter((exercise) => exercise.courseId === courseId);
}
