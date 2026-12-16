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
  { id: "software", title: "پایه‌های مهندسی نرم‌افزار", description: "از منطق برنامه‌نویسی و Python تا طراحی، آزمون و نگهداری نرم‌افزار.", level: "پایه تا میانی", lessons: 12, accent: "path-cyan" },
  { id: "ai", title: "مسیر مهندسی هوش مصنوعی", description: "ریاضی، داده، یادگیری ماشین و ساخت سامانه‌های هوشمند.", level: "پایه تا پیشرفته", lessons: 16, accent: "path-violet" },
  { id: "systems", title: "سیستم‌عامل و شبکه", description: "Linux، شبکه، وب و مفاهیم زیرساختی با تمرین‌های پروژه‌محور.", level: "پایه تا میانی", lessons: 10, accent: "path-amber" },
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
  const siteUrl = new URL(`/news/${encodeURIComponent(article.slug)}`, baseUrl).toString();
  const sourcesText = article.sources.length
    ? article.sources.map((source) => `• ${source.label}: ${source.url}`).join("\n")
    : "منابع: برای این نمونهٔ آموزشی منبع بیرونی ثبت نشده است.";
  return [
    article.telegramTeaser.trim(),
    "",
    `ادامهٔ مطلب: ${siteUrl}`,
    sourcesText,
    "",
    "فراسو | MR_SIAVASH_AI",
  ].join("\n");
}
