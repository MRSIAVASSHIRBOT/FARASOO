export type Article = {
  slug: string;
  title: string;
  excerpt: string;
  telegramTeaser: string;
  category: string;
  readTime: string;
  publishedAt: string;
  paragraphs: string[];
  sources: { label: string; url: string }[];
};

export const articles: Article[] = [
  {
    slug: "publish-with-evidence",
    title: "خبر خوب، فقط خبر سریع نیست؛ خبرِ قابل‌اعتماد است",
    excerpt: "یک چارچوب ساده برای اینکه پیش از بازنشر یک خبر، ادعا، منبع، زمان و زمینهٔ آن را جداگانه بررسی کنیم.",
    telegramTeaser: "پیش از بازنشر یک خبر، فقط تیتر را نبینیم. منبع، زمان انتشار، شواهد و زمینهٔ خبر را هم بررسی کنیم.",
    category: "سواد رسانه‌ای",
    readTime: "۴ دقیقه",
    publishedAt: "2026-12-16",
    paragraphs: [
      "این مطلب یک نمونهٔ تحریریه‌ای است و خبر روز محسوب نمی‌شود. هدفش نشان‌دادن قالبی است که هر خبر در این سایت باید از آن عبور کند.",
      "اول، ادعای اصلی را از تیتر جدا کنید. تیتر ممکن است خلاصه یا ناقص باشد؛ متن خبر باید روشن کند دقیقاً چه چیزی ادعا شده و چه چیزی هنوز معلوم نیست.",
      "دوم، منبع اولیه را پیدا کنید. اگر خبر دربارهٔ یک محصول، پژوهش یا تصمیم رسمی است، تا جای ممکن به بیانیه، سند یا دادهٔ اصلی برسید.",
      "سوم، تاریخ و زمینه را بررسی کنید. یک خبر قدیمی ممکن است دوباره منتشر شده باشد و یک عدد واقعی، بدون بازهٔ زمانی یا روش اندازه‌گیری، برداشت اشتباه بسازد.",
      "در پایان، واقعیت تأییدشده، نقل‌قول، تحلیل و بخش نامعلوم را از هم جدا کنید. اگر بخشی از ماجرا روشن نیست، همان را صریح بنویسید.",
    ],
    sources: [],
  },
];

export const learningPaths = [
  { id: "software", title: "پایه‌های مهندسی نرم‌افزار", description: "از منطق برنامه‌نویسی و Python تا طراحی، آزمون و نگهداری نرم‌افزار.", level: "پایه تا میانی", lessons: 9, accent: "path-cyan" },
  { id: "ai", title: "مسیر مهندسی هوش مصنوعی", description: "ریاضی، داده، یادگیری ماشین و ساخت سامانه‌های هوشمند.", level: "پایه تا پیشرفته", lessons: 9, accent: "path-violet" },
  { id: "systems", title: "سیستم‌عامل و شبکه", description: "Linux، شبکه، وب و مفاهیم زیرساختی با تمرین‌های پروژه‌محور.", level: "پایه تا میانی", lessons: 9, accent: "path-amber" },
];

export const projectShowcase = [
  { number: "01", title: "سامانه‌های هوشمند", description: "طراحی معماری برای ابزارهای هوشمند، گردش‌کارها و عامل‌های نرم‌افزاری.", tag: "AI SYSTEMS" },
  { number: "02", title: "مهندسی محصول دیجیتال", description: "تبدیل ایده به تجربهٔ کاربری روشن، قابل‌استفاده و قابل‌آزمون.", tag: "PRODUCT ENGINEERING" },
  { number: "03", title: "زیرساخت و اتوماسیون", description: "ساخت ابزارهای توسعه، یکپارچه‌سازی سرویس‌ها و فرایندهای قابل‌اعتماد.", tag: "SYSTEMS" },
];

export function getArticleBySlug(slug: string | undefined): Article | undefined {
  if (!slug) return undefined;
  return articles.find((article) => article.slug === slug);
}

export function buildTelegramTeaser(article: Article, baseUrl: string): string {
  const siteUrl = new URL("/news/" + encodeURIComponent(article.slug), baseUrl).toString();
  const sourcesText = article.sources.length
    ? article.sources.map((source) => "• " + source.label + ": " + source.url).join("\n")
    : "منابع: برای این نمونهٔ آموزشی منبع بیرونی ثبت نشده است.";
  return [
    article.telegramTeaser.trim(),
    "",
    "ادامهٔ مطلب: " + siteUrl,
    sourcesText,
    "",
    "فراسو | MR_SIAVASH_AI",
  ].join("\n");
}

export const learningPathDetails = {
  software: {
    overview: "از تفکر الگوریتمی و حل مسئله تا ساخت، آزمون و نگهداری یک نرم‌افزار کوچک.",
    prerequisites: ["آشنایی مقدماتی با رایانه", "آمادگی برای تمرین و نوشتن کد"],
    outcomes: ["تقسیم مسئله به گام‌های کوچک", "نوشتن برنامه‌های خوانا با Python", "آشنایی با Git و آزمون نرم‌افزار"],
    modules: [
      { title: "تفکر محاسباتی", lessons: ["صورت‌بندی مسئله", "الگوریتم و شبه‌کد", "متغیر و نوع داده"], outcome: "تبدیل مسئله به الگوریتم" },
      { title: "ساخت برنامه", lessons: ["شرط و تکرار", "تابع و ماژول", "ساختار داده‌های پایه"], outcome: "ساخت یک ابزار خط فرمان کوچک" },
      { title: "کیفیت نرم‌افزار", lessons: ["Git و تاریخچهٔ تغییرات", "آزمون واحد", "اشکال‌زدایی"], outcome: "تحویل پروژهٔ قابل‌آزمون" }
    ]
  },
  ai: {
    overview: "از پایه‌های ریاضی و Python تا داده، یادگیری ماشین و ارزیابی مدل‌ها.",
    prerequisites: ["Python مقدماتی", "جبر و آمار پایه"],
    outcomes: ["شناخت داده و ویژگی", "درک آموزش و ارزیابی مدل", "ساخت نمونهٔ اولیهٔ یادگیری ماشین"],
    modules: [
      { title: "پایه‌های لازم", lessons: ["Python برای داده", "بردار و ماتریس", "احتمال و آمار"], outcome: "آماده‌سازی داده" },
      { title: "یادگیری ماشین", lessons: ["یادگیری نظارت‌شده", "بیش‌برازش", "معیارهای ارزیابی"], outcome: "آموزش و ارزیابی مدل پایه" },
      { title: "سامانه‌های هوشمند", lessons: ["مبانی شبکهٔ عصبی", "مدل‌های زبانی", "محدودیت‌های مدل"], outcome: "مستندسازی نمونهٔ اولیه" }
    ]
  },
  systems: {
    overview: "مفاهیم سیستم‌عامل، شبکه و وب را با آزمایش‌های کنترل‌شده به هم متصل می‌کنیم.",
    prerequisites: ["آشنایی عمومی با رایانه", "کار مقدماتی با خط فرمان"],
    outcomes: ["شناخت فایل و پردازه", "فهم پروتکل‌های پایه", "عیب‌یابی سرویس محلی"],
    modules: [
      { title: "سیستم‌عامل", lessons: ["فایل و مسیر", "پردازه و سرویس", "کاربر و مجوز"], outcome: "مدیریت محیط Linux آزمایشی" },
      { title: "شبکه", lessons: ["IP و زیرشبکه", "DNS و HTTP", "ابزارهای عیب‌یابی"], outcome: "توضیح مسیر یک درخواست وب" },
      { title: "وب و استقرار", lessons: ["کلاینت و سرور", "TLS و دامنه", "پایش مقدماتی"], outcome: "استقرار برنامهٔ آزمایشی" }
    ]
  }
} as const;

export function getLearningPathDetails(id: string | undefined) {
  if (!id || !Object.hasOwn(learningPathDetails, id)) return undefined;
  const path = learningPaths.find((item) => item.id === id);
  const details = learningPathDetails[id as keyof typeof learningPathDetails];
  return path && details ? { ...path, ...details } : undefined;
}
