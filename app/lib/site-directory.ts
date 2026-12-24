export type SiteDirectorySection = {
  title: string;
  description: string;
  items: { label: string; href: string; description: string }[];
};

export const siteDirectorySections: SiteDirectorySection[] = [
  {
    title: "شروع و مسیرهای اصلی",
    description: "ورود به بخش‌های اصلی و مسیرهای روزمرهٔ فراسو.",
    items: [
      { label: "خانه", href: "/", description: "نمای کلی فراسو و قدم بعدی." },
      { label: "پروفایل دیجیتال", href: "/identity", description: "حوزه‌های تمرکز و شواهد عمومی." },
      { label: "رزومه", href: "/resume", description: "نمایه و مسیر حرفه‌ای." },
      { label: "مسیرهای یادگیری", href: "/learn", description: "چک‌لیست‌های شخصی و پیشرفت محلی." },
      { label: "آکادمی", href: "/academy", description: "دوره‌ها، درس‌ها و مسیر یادگیری." },
      { label: "Python از صفر", href: "/academy/python", description: "۱۲ درس مقدماتی و تمرین‌های پروژه‌محور." },
      { label: "JavaScript", href: "/academy/javascript", description: "۵ فصل از مبانی زبان تا DOM و async." },
      { label: "Git و GitHub", href: "/academy/git", description: "مدیریت نسخه و گردش‌کار همکاری." },
      { label: "Linux", href: "/academy/linux", description: "خط فرمان، مجوزها، پردازه و شبکه." },
      { label: "امنیت وب", href: "/academy/web-security", description: "آموزش دفاعی و امن‌سازی سامانه‌های خودت." },
      { label: "پروژه‌ها", href: "/projects", description: "چهار محصول اصلی اکوسیستم." },
      { label: "مرکز محتوا", href: "/content", description: "درگاه خبرها، دانش‌نامه، پژوهش و آکادمی." },
      { label: "استودیوی دیجیتال", href: "/studio", description: "نمایش محصولات و نشان‌کردن محلی پروژه‌ها." },
      { label: "دانش‌نامه", href: "/knowledge", description: "راهنماهای کوتاه و کاربردی." },
      { label: "خبر و مقاله", href: "/news", description: "مطالب و یادداشت‌های منتشرشده." },
      { label: "پژوهش", href: "/research", description: "پرسش‌ها، روش‌ها و شواهد فنی." },
      { label: "ارتباط", href: "/contact", description: "کانال‌های رسمی ارتباط." },
      { label: "دربارهٔ فراسو", href: "/about", description: "هدف و اصول این فضا." },
    ],
  },
  {
    title: "مهندسی و آزمایشگاه",
    description: "مرجع‌های فنی، روش مهندسی و تمرین دفاعی.",
    items: [
      { label: "مهندسی هوش مصنوعی", href: "/ai-engineering", description: "چرخهٔ عمر، ارزیابی و ریسک سامانه‌های هوشمند." },
      { label: "مهندسی نرم‌افزار", href: "/software-engineering", description: "معماری، قرارداد، تست و نگهداری." },
      { label: "امنیت دفاعی", href: "/cybersecurity", description: "مدل تهدید و کنترل‌های دفاعی مجاز." },
      { label: "آزمایشگاه فنی", href: "/lab", description: "ثبت آزمایش، شواهد و محدودیت‌ها." },
    ],
  },
  {
    title: "محیط‌ها و ابزارهای اصلی",
    description: "محیط‌هایی که اکنون در پوستهٔ اصلی فراسو در دسترس‌اند.",
    items: [
      { label: "فهرست ابزارها", href: "/tools", description: "جست‌وجو در ابزارها و محیط‌های بومی." },
      { label: "رابط عامل‌های هوشمند", href: "/agent", description: "قرارداد عمومی و فقط‌خواندنی برای کشف منابع فراسو." },
      { label: "کارگاه JSON", href: "/json-workbench", description: "اعتبارسنجی و قالب‌بندی محلی JSON." },
      { label: "استودیوی زیرنویس", href: "/subtitle-studio", description: "ویرایش و کنترل کیفیت SRT و WebVTT به‌صورت محلی." },
      { label: "فضای کار", href: "/workspace", description: "یادداشت‌ها و کارهای محلی در مرورگر." },
      { label: "جست‌وجو", href: "/search", description: "جست‌وجو در محتوای موجود." },
      { label: "ربات تلگرام", href: "/telegram", description: "راهنما و پیوند به دستیار تلگرام." },
    ],
  },
  {
    title: "حریم خصوصی و راهنما",
    description: "اطلاعات استفاده و نگهداری از داده.",
    items: [
      { label: "حریم خصوصی", href: "/privacy", description: "نحوهٔ استفاده و نگهداری اطلاعات." },
      { label: "شرایط استفاده", href: "/terms", description: "قواعد و محدودیت‌های استفاده." },
      { label: "نقشهٔ سایت", href: "/site-map", description: "همین فهرست دسته‌بندی‌شده." },
    ],
  },
];
