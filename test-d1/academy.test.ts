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
