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
    slug: "verify-before-share",
    title: "پیش از بازنشر خبر، چه چیزهایی را باید بررسی کنیم؟",
    excerpt: "یک راهنمای عملی برای بررسی ادعا، منبع، شواهد، زمان و زمینه؛ پیش از آنکه خبری را دوباره منتشر کنیم.",
    telegramTeaser: "پیش از بازنشر یک خبر، ادعای اصلی، منبع اولیه، شواهد مستقل و زمان انتشار را بررسی کنیم. راهنمای کامل و منابع در فراسو.",
    category: "سواد رسانه‌ای",
    readTime: "۵ دقیقه",
    publishedAt: "2026-12-17",
    paragraphs: [
      "این مطلب یک راهنمای آموزشی است، نه خبر فوری. هدف آن ارائهٔ یک روش ساده و قابل‌تکرار برای ارزیابی خبرها و ادعاهای منتشرشده در فضای آنلاین است.",
      "۱. ادعای اصلی را جدا کن. تیتر را به چند پرسش روشن تبدیل کن: چه کسی، چه چیزی، چه زمانی، کجا، چرا و چگونه؟ اگر ادعا مبهم باشد، بررسی آن هم مبهم می‌ماند.",
      "۲. به سراغ منبع برو. ببین اطلاعات ابتدا از کجا آمده است. اگر موضوع دربارهٔ یک پژوهش، آمار یا تصمیم رسمی است، تا جای ممکن سند، داده یا اطلاعیهٔ اولیه را بررسی کن؛ بازنشر یک رسانه از گفتهٔ رسانهٔ دیگر، لزوماً تأیید مستقل نیست.",
      "۳. شواهد را با هم بسنج. در صورت امکان، بخش‌های مهم ادعا را با منابع نام‌برده و مستقل مقایسه کن. اگر فقط یک منبع اولیهٔ مرتبط وجود دارد، همین محدودیت را روشن بیان کن. منبع، روش و محدودیت بررسی باید برای خواننده قابل‌پیگیری باشد.",
      "۴. زمان و زمینه را فراموش نکن. یک تصویر یا خبر قدیمی ممکن است دوباره منتشر شود. عددها نیز بدون واحد، بازهٔ زمانی، روش اندازه‌گیری و زمینه می‌توانند برداشت نادرست بسازند.",
      "۵. واقعیت، نقل‌قول و تحلیل را جدا کن. روشن بنویس کدام بخش مستند است، کدام بخش گفتهٔ یک فرد یا سازمان است، کدام بخش تحلیل نویسنده است و چه چیزی هنوز معلوم نیست.",
      "۶. اگر خطایی پیدا شد، اصلاحیه را شفاف منتشر کن. توضیح بده چه چیزی تغییر کرده و چرا؛ اصلاح بی‌سروصدا اعتماد را تقویت نمی‌کند.",
      "چک‌لیست کوتاه: ادعا روشن است؟ منبع اولیه پیدا شده؟ شواهد قابل‌بررسی‌اند؟ تاریخ و زمینه درست است؟ محدودیت‌ها و اصلاحات شفاف‌اند؟ اگر پاسخ یکی از این پرسش‌ها منفی است، بهتر است پیش از بازنشر مکث کنیم."
    ],
    sources: [
      { label: "یونسکو — فرایند توسعهٔ خبر و راستی‌آزمایی", url: "https://www.unesco.org/mil4teachers/en/module2/unit4" },
      { label: "شبکهٔ بین‌المللی راستی‌آزمایی — تعهد به شفافیت منابع", url: "https://ifcncodeofprinciples.poynter.org/the-commitments" }
    ],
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
