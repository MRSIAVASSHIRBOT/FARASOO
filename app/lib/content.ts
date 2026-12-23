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

export const curatedArticles: Article[] = [
  {
    "slug": "gpt-live-1-2-full-duplex-video",
    "title": "GPT-Live-1.2؛ وقتی هوش مصنوعی هم‌زمان می‌شنود، صحبت می‌کند و می‌بیند",
    "excerpt": "OpenAI از نسخهٔ تازهٔ مدل صوتی خود با پشتیبانی بومی از ویدئوی زنده رونمایی کرده است؛ تغییری که گفت‌وگوی صوتی را به تعاملی هم‌زمان با صدا، تصویر و اشتراک صفحه نزدیک‌تر می‌کند.",
    "telegramTeaser": "GPT Live 1.2 و تعامل صوتی‌ـ‌تصویری تمام‌دوطرفه؛ مرور قابلیت‌های اعلام‌شده و مرزهای دسترسی.",
    "category": "هوش مصنوعی",
    "readTime": "۴ دقیقه",
    "publishedAt": "2026-12-20",
    "paragraphs": [
      "**«تمام‌دوطرفه» بودن این تجربه یعنی چه؟**",
      "**چه کسانی به کدام قابلیت‌ها دسترسی دارند؟**",
      "**کنترل دوربین و اشتراک صفحه**",
      "**محدودیت‌هایی که نباید نادیده گرفت**",
      "**برداشت فراسو**",
      "**منبع اصلی و شواهد**",
      "OpenAI از نسخهٔ تازهٔ مدل صوتی خود با پشتیبانی بومی از ویدئوی زنده رونمایی کرده است؛ تغییری که گفت‌وگوی صوتی را به تعاملی هم‌زمان با صدا، تصویر و اشتراک صفحه نزدیک‌تر می‌کند.",
      "اصل خبر: OpenAI در ۱۸ دسامبر ۲۰۲۶ اعلام کرد GPT-Live-1.2 را با پشتیبانی بومی از ویدئوی زنده معرفی کرده است. طبق توضیح رسمی، مدل می‌تواند در جریان یک مکالمه، ورودی صوتی و فریم‌های ویدئویی دوربین یا صفحهٔ اشتراک‌گذاری‌شده را هم‌زمان پردازش کند و پاسخ صوتی بدهد.",
      "در معماری تمام‌دوطرفه یا Full-duplex ، شنیدن و صحبت‌کردن می‌توانند هم‌زمان پیش بروند. GPT-Live-1.2 این الگو را به ویدئوی زنده گسترش می‌دهد: مدل هنگام شنیدن کاربر، تصویر زنده یا صفحهٔ به‌اشتراک‌گذاشته‌شده را هم دریافت می‌کند. بنابراین لازم نیست هر بار برای توضیح یک وضعیت، مکالمه را متوقف و تصویر جداگانه‌ای ارسال کرد.",
      "OpenAI کاربردهایی مانند راهنمایی مرحله‌به‌مرحله، کمک به عیب‌یابی وسایل، توضیح نوشته‌ها و تابلوها، پاسخ به پرسش دربارهٔ محیط اطراف و راهنمایی هنگام کار با یک اپلیکیشن را مثال زده است.",
      "طبق توضیح OpenAI، دوربین فقط زمانی فعال می‌شود که کاربر خودش قابلیت ویدئوی زنده را روشن کند. اشتراک صفحه هم با انتخاب گزینهٔ Share screen از منوی + در مکالمهٔ صوتی آغاز می‌شود. با این حال، پیش از اشتراک‌گذاری باید اعلان‌ها، پیام‌ها، اطلاعات حساب و هر دادهٔ خصوصی را از صفحه دور نگه داشت.",
      "خود OpenAI هشدار داده است که مدل ممکن است حرکت‌های سریع را از دست بدهد، نوشته‌های کوچک را اشتباه بخواند یا به‌اشتباه اعلام کند مرحله‌ای انجام شده است. در نتیجه، این قابلیت را نباید جایگزین بررسی انسانی دانست؛ به‌خصوص وقتی نتیجه بر ایمنی، پول، حساب کاربری یا تصمیم مهمی اثر می‌گذارد.",
      "این نکته از نظر فنی مهم است: دریافت پیوستهٔ تصویر، خطای ادراک را صفر نمی‌کند. کیفیت نور، زاویهٔ دوربین، وضوح نوشته، سرعت حرکت و زمینهٔ صحنه همچنان می‌توانند روی پاسخ اثر بگذارند.",
      "اهمیت GPT-Live-1.2 فقط اضافه‌شدن «دیدن تصویر» نیست؛ تغییر اصلی، نزدیک‌شدن تعامل صوتی و تصویری به یک جریان پیوسته است. برای آموزش، پشتیبانی و عیب‌یابی می‌تواند تجربه را طبیعی‌تر کند، اما ارزش واقعی آن به کنترل دسترسی، حفظ حریم خصوصی و راستی‌آزمایی پاسخ‌ها وابسته می‌ماند.",
      "تاریخ انتشار این مطلب در فراسو: ۲۰ دسامبر ۲۰۲۶. جزئیات دسترسی و محدودیت‌ها بر اساس همان اطلاعیهٔ رسمی تنظیم شده‌اند.",
      "نکته‌های کلیدی: ChatGPT در پلن‌های Plus، Pro، Business و Enterprise: GPT-Live-1.2 مدل پیش‌فرض صوتی معرفی شده و ویدئوی زنده و اشتراک صفحه در اپلیکیشن‌های iOS و Android برای این پلن‌ها در دسترس اعلام شده است.؛ پلن‌های Free و Go: مدل پیش‌فرض صوتی GPT-Live-1.2 Quip است. OpenAI برای آن بهبود در درک صوتی، هوشمندی و پیروی از دستورها را اعلام کرده؛ اما در اطلاعیه، دسترسی ویدئوی زنده برای این دو پلن اعلام نشده است.؛ توسعه‌دهندگان: GPT-Live-1.2 از طریق OpenAI API نیز عرضه شده و امکان ساخت عامل‌های صوتی‌ـ‌تصویری با ورودی زنده را فراهم می‌کند.؛ OpenAI — Introducing GPT-Live-1.2 with full-duplex video، منتشرشده در ۱۸ دسامبر ۲۰۲۶"
    ],
    "sources": [
      {
        "url": "https://openai.com/index/introducing-gpt-live-1-2/",
        "label": "OpenAI — Introducing GPT-Live-1.2 with full-duplex video، منتشرشده در ۱۸ دسامبر ۲۰۲۶"
      },
      {
        "url": "https://t.me/MR_SIAVASH_IR_CIA_BOT",
        "label": "کانال رسمی فراسو"
      }
    ]
  }
];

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
  ...curatedArticles,
];

export const learningPaths = [
  { id: "software", title: "پایه‌های مهندسی نرم‌افزار و Python", description: "از صورت‌بندی مسئله تا ساخت، آزمون و تحویل پروژهٔ StudyTrack.", level: "پایه تا میانی", lessons: 14, accent: "path-cyan" },
  { id: "ai", title: "مسیر مهندسی هوش مصنوعی", description: "Python برای داده، ریاضی، یادگیری ماشین، شبکه‌های عصبی و ارزیابی مسئولانه.", level: "پایه تا پیشرفته", lessons: 17, accent: "path-violet" },
  { id: "systems", title: "سیستم‌عامل، Linux و شبکه", description: "از مدیریت سیستم تا پروتکل‌های شبکه و اجرای سرویس محلی.", level: "پایه تا میانی", lessons: 18, accent: "path-amber" },
];

export const projectShowcase = [
  { number: "01", title: "FARASOO", description: "پلتفرم عمومی یادگیری، آکادمی پروژه‌محور و تحریریهٔ فناوری.", tag: "WEB · LEARNING", repository: "https://github.com/MRSIAVASSHIRBOT/FARASOO" },
  { number: "02", title: "SIA", description: "همراه محلی Windows و Android با کنترل مالک و مرزهای دسترسی دستگاه.", tag: "DEVICE COMPANION", repository: "https://github.com/MRSIAVASSHIRBOT/SIA" },
  { number: "03", title: "DANIK", description: "دستیار تلگرام و لایهٔ تعامل، فرمان‌ها، گفتگوها و Mini App.", tag: "TELEGRAM", repository: "https://github.com/MRSIAVASSHIRBOT/DANIK" },
  { number: "04", title: "KHERADVAR", description: "هستهٔ هماهنگی، حافظه، دانش، سیاست‌ها و گردش‌کارهای اکوسیستم.", tag: "CONTROL PLANE", repository: "https://github.com/MRSIAVASSHIRBOT/KHERADVAR" },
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
    "فراسو | آریا، همکار هوش مصنوعی",
  ].join("\n");
}

export const FRASO_TELEGRAM_BOT_URL = "https://t.me/MR_SIAVASH_EL_AI_BOT";

export function buildTelegramBotStartUrl(): string {
  const url = new URL(FRASO_TELEGRAM_BOT_URL);
  url.searchParams.set("start", "from_fraso");
  return url.toString();
}

export function buildTelegramArticleChatUrl(
  article: Pick<Article, "slug" | "title" | "excerpt">,
  baseUrl: string,
): string {
  const base = new URL(baseUrl);
  if (base.protocol !== "https:" && base.hostname !== "localhost" && base.hostname !== "127.0.0.1") {
    throw new TypeError("Fraso article links must use HTTPS");
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug)) {
    throw new TypeError("Article slug is invalid");
  }

  const articleUrl = new URL("/news/" + encodeURIComponent(article.slug), base).toString();
  const prompt = [
    "سلام! لطفاً دربارهٔ این مطلب فراسو توضیح بده و نکات اصلی‌اش را روشن کن.",
    "عنوان: " + article.title.trim().slice(0, 180),
    "خلاصه: " + article.excerpt.trim().slice(0, 420),
    "پیوند مقاله: " + articleUrl,
  ].join("\n").slice(0, 1100);

  const telegramUrl = new URL(FRASO_TELEGRAM_BOT_URL);
  telegramUrl.searchParams.set("text", prompt);
  return telegramUrl.toString();
}

export const learningPathDetails = {
  software: {
    overview: "از تفکر الگوریتمی و مبانی Python تا ساخت، آزمون و تحویل یک نرم‌افزار کاربردی کوچک.",
    prerequisites: ["آشنایی مقدماتی با رایانه", "نیازی به تجربهٔ قبلی برنامه‌نویسی نیست"],
    outcomes: ["حل مسئله و طراحی الگوریتم", "ساخت برنامهٔ Python با فایل و ساختار داده", "آزمون، اشکال‌زدایی و Git", "تحویل پروژهٔ StudyTrack"],
    modules: [
      { title: "تفکر محاسباتی", lessons: ["صورت‌بندی مسئله", "الگوریتم و شبه‌کد", "متغیر و نوع داده", "ورودی، خروجی و عملگرها"], outcome: "تبدیل مسئله به برنامهٔ قابل‌آزمون" },
      { title: "Python و داده", lessons: ["شرط و تکرار", "تابع و ماژول", "ساختار داده‌های پایه", "فایل، JSON و مدیریت استثنا"], outcome: "ساخت ابزار خط فرمان با دادهٔ پایدار" },
      { title: "مهندسی کیفیت", lessons: ["Git و تاریخچهٔ تغییرات", "آزمون واحد", "اشکال‌زدایی عمیق"], outcome: "کد قابل‌آزمون و قابل‌ردیابی" },
      { title: "پروژهٔ پایانی StudyTrack", lessons: ["تحلیل نیاز و طراحی", "پیاده‌سازی مرحله‌ای", "آزمون، بازبینی و تحویل"], outcome: "تحویل نرم‌افزار مستند و قابل‌اجرا" }
    ]
  },
  ai: {
    overview: "از Python و ریاضی داده تا یادگیری ماشین، شبکهٔ عصبی و آزمایش تکرارپذیر.",
    prerequisites: ["مبانی Python یا مسیر مهندسی نرم‌افزار", "ریاضی مدرسه؛ مفاهیم لازم در مسیر مرور می‌شوند"],
    outcomes: ["تحلیل و آماده‌سازی داده", "آموزش و ارزیابی مدل", "درک شبکهٔ عصبی و مدل زبانی", "تحویل پروژهٔ طبقه‌بندی Iris"],
    modules: [
      { title: "پایه‌های Python، داده و ریاضی", lessons: ["Python برای داده", "بردار و ماتریس", "احتمال و آمار", "پاک‌سازی داده و تحلیل اکتشافی"], outcome: "دادهٔ قابل‌فهم و آمادهٔ مدل‌سازی" },
      { title: "یادگیری ماشین کلاسیک", lessons: ["یادگیری نظارت‌شده", "بیش‌برازش و تعمیم", "معیارهای ارزیابی", "رگرسیون و طبقه‌بندی", "تقسیم داده و جلوگیری از نشت", "تابع هزینه و گرادیان‌کاهشی"], outcome: "مدل پایه با ارزیابی معتبر" },
      { title: "شبکه‌های عصبی و هوش مصنوعی نوین", lessons: ["مبانی شبکهٔ عصبی", "مدل‌های زبانی", "محدودیت‌ها و مسئولیت‌پذیری", "آموزش و پس‌انتشار", "Embedding و بازیابی معنایی"], outcome: "فهم چرخهٔ آموزش و بازیابی" },
      { title: "پروژهٔ پایانی هوش مصنوعی", lessons: ["طراحی آزمایش Iris", "ارزیابی، تحلیل خطا و گزارش"], outcome: "آزمایش قابل‌تکرار با گزارش محدودیت‌ها" }
    ]
  },
  systems: {
    overview: "مفاهیم سیستم‌عامل، Linux، شبکه و وب را با آزمایش‌های محلی و کنترل‌شده به هم متصل می‌کنیم.",
    prerequisites: ["آشنایی عمومی با رایانه", "تجربهٔ قبلی شبکه لازم نیست"],
    outcomes: ["مدیریت فایل، پردازه و مجوز در Linux", "فهم IP، DNS، HTTP، TCP و UDP", "اجرای سرویس محلی", "عیب‌یابی و مستندسازی عملیات"],
    modules: [
      { title: "سیستم‌عامل و Linux", lessons: ["فایل، پوشه و مسیر", "پردازه و سرویس", "کاربر و مجوز", "خط فرمان و پوسته", "سرویس، بسته و لاگ سیستم"], outcome: "مدیریت امن محیط Linux آزمایشی" },
      { title: "مبانی شبکه", lessons: ["IP و زیرشبکه", "DNS و HTTP", "عیب‌یابی مقدماتی شبکه", "Ethernet، MAC، ARP و DHCP", "TCP، UDP و پورت‌ها"], outcome: "توضیح و عیب‌یابی مسیر ارتباط" },
      { title: "سرویس وب و عملیات", lessons: ["مدل کلاینت و سرور", "دامنه، TLS و HTTPS", "پایش مقدماتی", "اجرای سرویس وب محلی", "مرزهای شبکه و دیوارهٔ آتش"], outcome: "اجرای کنترل‌شده و مشاهده‌پذیر سرویس" },
      { title: "پروژهٔ پایانی زیرساخت", lessons: ["طراحی محیط آزمایشی", "ساخت و اجرای سرویس", "عیب‌یابی و گزارش عملیات"], outcome: "تحویل سرویس محلی همراه runbook" }
    ]
  }
} as const;

export function getLearningPathDetails(id: string | undefined) {
  if (!id || !Object.hasOwn(learningPathDetails, id)) return undefined;
  const path = learningPaths.find((item) => item.id === id);
  const details = learningPathDetails[id as keyof typeof learningPathDetails];
  return path && details ? { ...path, ...details } : undefined;
}
