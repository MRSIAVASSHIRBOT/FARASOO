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
    starter: "def classify_age(age):\n    if not isinstance(age, int) or age < 0:\n        return \"invalid\"\n    if age < 18:\n        return \"minor\"\n    return \"adult\"",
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
  }
];

export function getExercisesForCourse(courseId: PracticalExercise["courseId"]): PracticalExercise[] {
  return practicalExercises.filter((exercise) => exercise.courseId === courseId);
}
