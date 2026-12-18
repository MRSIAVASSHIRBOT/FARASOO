export type PythonClassScene = {
  id: string;
  title: string;
  caption: string;
  explanation: string;
  code: string;
  output: string[];
  duration: number;
};

export type PythonClassChapter = {
  id: string;
  title: string;
  scenes: PythonClassScene[];
};

export const pythonClassChapters: PythonClassChapter[] = [
  {
    id: "first-run",
    title: "شروع و اولین اجرا",
    scenes: [
      { id: "welcome", title: "پایتون چیست؟", caption: "پایتون زبانی خوانا و همه‌کاره است؛ از خودکارسازی تا تحلیل داده و هوش مصنوعی از آن استفاده می‌شود.", explanation: "در این کلاس، هر صحنه یک مفهوم کوچک را نشان می‌دهد. ابتدا کد را ببین، بعد توضیح را بخوان و خروجی نمونه را با منطق برنامه تطبیق بده.", code: "# Python is a general-purpose language\nprint(\"Hello, Python!\")", output: ["Hello, Python!"], duration: 7 },
      { id: "print", title: "اولین دستور print", caption: "تابع print برای نمایش اطلاعات در خروجی استفاده می‌شود. متن را داخل کوتیشن قرار می‌دهیم.", explanation: "رشته یا string دنباله‌ای از نویسه‌هاست. کوتیشن ابتدا و انتهای متن را مشخص می‌کند.", code: "print(\"سلام، فراسو!\")\nprint(\"من برنامه‌نویسی را شروع کردم.\")", output: ["سلام، فراسو!", "من برنامه‌نویسی را شروع کردم."], duration: 7 },
      { id: "comments", title: "توضیح با کامنت", caption: "خطی که با # آغاز شود، کامنت است؛ برای توضیح کد به انسان نوشته می‌شود و به‌عنوان دستور Python اجرا نمی‌شود.", explanation: "کامنت باید دلیل یا نکتهٔ مهمی را روشن کند؛ توضیح بدیهی و تکرار خود کد معمولاً ارزش زیادی ندارد.", code: "# نمایش پیام خوش‌آمدگویی\nprint(\"به کلاس Python خوش آمدی\")", output: ["به کلاس Python خوش آمدی"], duration: 7 },
      { id: "syntax", title: "دقت در نوشتار", caption: "نام تابع، پرانتز و کوتیشن باید درست نوشته شوند. یک نویسهٔ جاافتاده می‌تواند خطای نحوی ایجاد کند.", explanation: "پیام خطا را بخوان و محل اشاره‌شده را بررسی کن. خطا بخشی طبیعی از فرایند یادگیری و اشکال‌زدایی است.", code: "message = \"شروع یادگیری\"\nprint(message)", output: ["شروع یادگیری"], duration: 8 },
    ],
  },
  {
    id: "variables",
    title: "متغیرها و انواع داده",
    scenes: [
      { id: "variable", title: "ساخت متغیر", caption: "متغیر نامی برای ارجاع به یک مقدار است. در Python با علامت = مقدار را به نام متغیر نسبت می‌دهیم.", explanation: "نام خوب، نقش داده را نشان می‌دهد. به‌جای نام‌های مبهم، از نام‌هایی مانند student_name یا total_score استفاده کن.", code: "student_name = \"آرمان\"\nscore = 18\nprint(student_name)", output: ["آرمان"], duration: 7 },
      { id: "types", title: "نوع داده", caption: "نوع داده مشخص می‌کند با چه مقداری کار می‌کنیم؛ مانند int برای عدد صحیح، float برای اعشاری، str برای متن و bool برای مقدار منطقی.", explanation: "نوع داده روی عملیات مجاز و نتیجهٔ عبارت‌ها اثر می‌گذارد. برای بررسی نوع می‌توان از type استفاده کرد.", code: "age = 16\nscore = 18.5\nname = \"سارا\"\nprint(type(age).__name__)", output: ["int"], duration: 8 },
      { id: "update", title: "به‌روزرسانی مقدار", caption: "در انتساب، سمت راست ابتدا محاسبه می‌شود و نتیجه در نام سمت چپ قرار می‌گیرد.", explanation: "عبارت score = score + 2 مقدار قبلی را می‌خواند، دو واحد به آن می‌افزاید و نتیجه را دوباره ذخیره می‌کند.", code: "score = 15\nscore = score + 2\nprint(score)", output: ["17"], duration: 7 },
      { id: "fstring", title: "ترکیب متن و متغیر", caption: "f-string راهی خوانا برای قراردادن مقدار متغیر داخل متن است؛ کافی است پیشوند f را پیش از کوتیشن بنویسی.", explanation: "نام متغیر داخل آکولاد قرار می‌گیرد و مقدار آن هنگام ساخت رشته جایگزین می‌شود.", code: "name = \"سیاوش\"\nprint(f\"سلام {name}؛ خوش آمدی\")", output: ["سلام سیاوش؛ خوش آمدی"], duration: 8 },
    ],
  },
  {
    id: "operators-input",
    title: "عملگرها و ورودی",
    scenes: [
      { id: "arithmetic", title: "محاسبات پایه", caption: "عملگرهای +، -، * و / به‌ترتیب جمع، تفریق، ضرب و تقسیم را انجام می‌دهند.", explanation: "برای تقسیم صحیح از // و برای باقی‌مانده از % استفاده می‌شود. نوع خروجی را نیز در نظر بگیر.", code: "price = 120\ncount = 3\ntotal = price * count\nprint(total)", output: ["360"], duration: 7 },
      { id: "comparison", title: "مقایسهٔ مقدارها", caption: "عملگرهای ==، !=، بزرگ‌تر و کوچک‌تر، نتیجه‌ای منطقی یعنی True یا False تولید می‌کنند.", explanation: "علامت = برای انتساب است؛ == برای مقایسهٔ برابری. این دو کاربرد متفاوتی دارند.", code: "score = 17\nprint(score >= 10)\nprint(score == 20)", output: ["True", "False"], duration: 7 },
      { id: "input", title: "دریافت ورودی", caption: "تابع input متن واردشده را دریافت می‌کند و به‌صورت رشته برمی‌گرداند؛ حتی اگر کاربر رقم وارد کند.", explanation: "در این نمایش، ورودی نمونه از پیش تعیین شده است تا رفتار برنامه روشن باشد؛ در اجرای واقعی، کاربر آن را وارد می‌کند.", code: "name = input(\"نام: \")\nprint(f\"سلام {name}\")", output: ["ورودی نمونه: نازنین", "سلام نازنین"], duration: 7 },
      { id: "conversion", title: "تبدیل نوع", caption: "برای انجام محاسبهٔ عددی روی ورودی متنی، باید آن را با int یا float به نوع عددی تبدیل کنیم.", explanation: "تبدیل مستقیم متن نامعتبر می‌تواند ValueError ایجاد کند. در درس خطاها یاد می‌گیریم آن را مدیریت کنیم.", code: "raw_age = \"16\"\nage = int(raw_age)\nprint(age + 1)", output: ["17"], duration: 7 },
    ],
  },
  {
    id: "conditions",
    title: "شرط‌ها: if / elif / else",
    scenes: [
      { id: "if", title: "تصمیم با if", caption: "بدنهٔ if فقط وقتی اجرا می‌شود که شرط آن درست باشد. تورفتگی، مرز بلوک را در Python مشخص می‌کند.", explanation: "چهار فاصله برای هر سطح تورفتگی انتخاب کن و در تمام فایل یکدست ادامه بده.", code: "temperature = 8\nif temperature < 10:\n    print(\"هوا سرد است\")", output: ["هوا سرد است"], duration: 7 },
      { id: "else", title: "مسیر جایگزین else", caption: "اگر شرط if برقرار نباشد، بلوک else اجرا می‌شود. else شرط جداگانه‌ای ندارد.", explanation: "در این مثال دقیقاً یکی از دو پیام نمایش داده می‌شود؛ چون شرط یا درست است یا نادرست.", code: "score = 7\nif score >= 10:\n    print(\"قبول\")\nelse:\n    print(\"نیازمند تمرین\")", output: ["نیازمند تمرین"], duration: 7 },
      { id: "elif", title: "چند حالت با elif", caption: "شرط‌ها از بالا به پایین بررسی می‌شوند و نخستین شاخهٔ درست اجرا می‌شود؛ بنابراین ترتیب شرط‌ها اهمیت دارد.", explanation: "اگر شرط عمومی‌تر را زودتر بنویسی ممکن است شاخهٔ خاص‌تر هرگز اجرا نشود. مرزها را جداگانه آزمایش کن.", code: "score = 18\nif score >= 18:\n    print(\"عالی\")\nelif score >= 10:\n    print(\"قبول\")\nelse:\n    print(\"نیازمند تلاش\")", output: ["عالی"], duration: 7 },
      { id: "logic", title: "ترکیب شرط‌ها", caption: "and برای درست بودن هم‌زمان دو شرط و or برای درست بودن دست‌کم یکی از شرط‌ها استفاده می‌شود.", explanation: "پرانتزگذاری می‌تواند منطق شرط‌های ترکیبی را خواناتر کند؛ شرط را بتوانی با زبان ساده توضیح بدهی.", code: "age = 16\nhas_permission = True\nif age >= 15 and has_permission:\n    print(\"مجاز\")", output: ["مجاز"], duration: 7 },
    ],
  },
  {
    id: "loops",
    title: "حلقه‌ها: for و while",
    scenes: [
      { id: "for-range", title: "تکرار با for و range", caption: "for روی اعضای یک بازه یا مجموعه حرکت می‌کند. در range، مقدار انتهایی در بازه قرار نمی‌گیرد.", explanation: "range(1, 4) عددهای ۱، ۲ و ۳ را تولید می‌کند. پیش از اجرا، اولین و آخرین مقدار را پیش‌بینی کن.", code: "for number in range(1, 4):\n    print(number)", output: ["1", "2", "3"], duration: 8 },
      { id: "for-list", title: "پیمایش فهرست", caption: "وقتی فهرستی از داده‌ها داری، for می‌تواند هر عضو را به‌ترتیب در متغیر حلقه قرار دهد.", explanation: "نام متغیر حلقه را معنادار انتخاب کن؛ مثلاً item یا student به‌جای x.", code: "names = [\"سارا\", \"آرمان\"]\nfor name in names:\n    print(name)", output: ["سارا", "آرمان"], duration: 7 },
      { id: "while", title: "تکرار با while", caption: "while تا وقتی شرط درست باشد تکرار می‌شود. باید تغییری وجود داشته باشد که در زمان مناسب شرط را نادرست کند.", explanation: "مقدار اولیه، شرط ادامه و تغییر شمارنده سه بخش مهم برای جلوگیری از حلقهٔ بی‌پایان هستند.", code: "count = 1\nwhile count <= 3:\n    print(count)\n    count += 1", output: ["1", "2", "3"], duration: 8 },
      { id: "trace", title: "ردیابی اجرای حلقه", caption: "برای فهم حلقه، مقدار متغیرها را در هر دور ثبت کن. این کار trace نام دارد و برای اشکال‌زدایی بسیار مفید است.", explanation: "در این نمونه مجموع پس از هر دور به‌روز می‌شود؛ با نوشتن جدول می‌توانی محل خطا را پیدا کنی.", code: "total = 0\nfor number in range(1, 4):\n    total += number\nprint(total)", output: ["6"], duration: 7 },
    ],
  },
  {
    id: "functions",
    title: "توابع و جمع‌بندی",
    scenes: [
      { id: "define", title: "تعریف تابع", caption: "تابع مجموعه‌ای نام‌گذاری‌شده از دستورهاست که با فراخوانی اجرا می‌شود و می‌تواند در بخش‌های مختلف برنامه دوباره استفاده شود.", explanation: "نام تابع معمولاً با فعل یا عبارتی روشن انتخاب می‌شود؛ مانند calculate_total یا greet.", code: "def greet():\n    print(\"سلام!\")\n\ngreet()", output: ["سلام!"], duration: 7 },
      { id: "parameters", title: "پارامتر و آرگومان", caption: "پارامتر نامی است که در تعریف تابع می‌آید؛ آرگومان مقداری است که هنگام فراخوانی به آن می‌دهیم.", explanation: "پارامترها باعث می‌شوند تابع برای ورودی‌های مختلف قابل استفاده باشد.", code: "def greet(name):\n    print(f\"سلام {name}\")\n\ngreet(\"آرمان\")", output: ["سلام آرمان"], duration: 7 },
      { id: "return", title: "بازگرداندن نتیجه", caption: "return نتیجهٔ تابع را به محل فراخوانی برمی‌گرداند؛ print فقط چیزی را نمایش می‌دهد و جایگزین return نیست.", explanation: "وقتی قرار است نتیجه در محاسبهٔ دیگری استفاده شود، return انتخاب مناسبی است.", code: "def add(a, b):\n    return a + b\n\nresult = add(2, 3)\nprint(result)", output: ["5"], duration: 8 },
      { id: "wrap-up", title: "از مفهوم تا پروژه", caption: "حالا می‌توانی داده ذخیره کنی، تصمیم بگیری، تکرار انجام دهی و منطق را در تابع قرار دهی؛ قدم بعدی ترکیب این مهارت‌ها در یک پروژه است.", explanation: "این کلاس، مرور تصویری و تعاملی مفاهیم پایه است. برای تسلط، درس کامل، تمرین مستقل، آزمون و پروژهٔ مسیر را نیز انجام بده.", code: "def total_price(price, count):\n    return price * count\n\nprint(total_price(120, 3))", output: ["360"], duration: 7 },
    ],
  },
];

export const pythonClassTotalDuration = pythonClassChapters
  .flatMap((chapter) => chapter.scenes)
  .reduce((total, scene) => total + scene.duration, 0);

export function getPythonSceneAtTime(seconds: number) {
  let start = 0;
  for (const chapter of pythonClassChapters) {
    for (const scene of chapter.scenes) {
      const end = start + scene.duration;
      if (seconds < end) return { chapter, scene, start, end };
      start = end;
    }
  }
  const chapter = pythonClassChapters[pythonClassChapters.length - 1];
  const scene = chapter.scenes[chapter.scenes.length - 1];
  return { chapter, scene, start: pythonClassTotalDuration - scene.duration, end: pythonClassTotalDuration };
}
