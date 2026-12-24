export type KnowledgeCategory = "learning" | "programming" | "ai" | "security";
export type KnowledgeFilter = "all" | KnowledgeCategory;

export type KnowledgeArticle = {
  id: string;
  category: KnowledgeCategory;
  categoryLabel: string;
  title: string;
  summary: string;
  steps: string[];
};

export const knowledgeArticles: KnowledgeArticle[] = [
  { id: "project-based-learning", category: "learning", categoryLabel: "یادگیری", title: "چطور برنامه‌نویسی را پروژه‌محور یاد بگیریم؟", summary: "از مطالعهٔ پراکنده به تمرین هدفمند و ساخت پروژهٔ قابل ارزیابی برس. توانایی واقعی زمانی شکل می‌گیرد که بتوانی مفهوم را در مسئله‌ای تازه به کار ببری.", steps: ["یک هدف کوچک و قابل سنجش انتخاب کن.", "مفهوم موردنیاز را از منبع معتبر مطالعه کن.", "مثال را بدون کپی‌کردن دوباره پیاده‌سازی کن.", "ورودی‌های متفاوت و نامعتبر را آزمایش کن.", "نتیجه و محدودیت‌ها را مستند کن."] },
  { id: "verify-ai-answers", category: "ai", categoryLabel: "هوش مصنوعی", title: "چطور پاسخ هوش مصنوعی را بررسی کنیم؟", summary: "پاسخ مدل را نقطهٔ شروع بررسی بدان، نه جایگزین منبع معتبر. مدل‌ها ممکن است جزئیات نادرست یا قدیمی ارائه دهند.", steps: ["ادعاهای مهم را با مستندات رسمی مقایسه کن.", "کد را با ورودی‌های عادی، مرزی و نامعتبر آزمایش کن.", "نسخهٔ کتابخانه‌ها و ابزارها را بررسی کن.", "اطلاعات محرمانه یا کلیدهای API را وارد نکن."] },
  { id: "account-security-habits", category: "security", categoryLabel: "امنیت", title: "چند عادت پایه برای امنیت حساب‌ها", summary: "روش‌هایی ساده برای کاهش ریسک دسترسی غیرمجاز به حساب‌های آنلاین.", steps: ["برای هر سرویس رمز عبور منحصربه‌فرد داشته باش.", "در صورت امکان احراز هویت چندمرحله‌ای را فعال کن.", "دستگاه‌ها و نشست‌های فعال را بررسی کن.", "مجوز برنامه‌های متصل را بازبینی کن.", "کد یک‌بارمصرف و اطلاعات بازیابی را در اختیار دیگران نگذار."] },
  { id: "effective-python-practice", category: "programming", categoryLabel: "برنامه‌نویسی", title: "چطور تمرین پایتون را مؤثرتر کنیم؟", summary: "تمرین‌های کوچک و پیوسته، همراه با بررسی خطاها، مسیر یادگیری را قابل سنجش‌تر می‌کنند.", steps: ["با یک مسئلهٔ کوچک شروع کن.", "ابتدا ورودی و خروجی را مشخص کن.", "از متغیرها، شرط‌ها، حلقه‌ها و توابع برای حل استفاده کن.", "در پایان ورودی‌های نامعتبر را نیز آزمایش کن."] },
  { id: "debugging-method", category: "programming", categoryLabel: "برنامه‌نویسی", title: "روش اصولی عیب‌یابی کد", summary: "قبل از تغییر کد، خطا را بازتولید و شواهد را ثبت کن.", steps: ["پیام خطا و شرایط رخداد را ثبت کن.", "مراحل بازتولید را مشخص کن.", "آخرین تغییرات مرتبط را بررسی کن.", "هر بار فقط یک فرضیه را آزمایش کن.", "پس از اصلاح، تست جلوگیری از بازگشت خطا اضافه کن."] },
  { id: "privacy-in-online-tools", category: "security", categoryLabel: "امنیت", title: "حریم خصوصی در ابزارهای آنلاین", summary: "پیش از ارسال اطلاعات، دربارهٔ ذخیره‌سازی و دسترسی فکر کن.", steps: ["سیاست حریم خصوصی و تنظیمات سرویس را بررسی کن.", "اطلاعات غیرضروری وارد نکن.", "مجوزها را محدود کن.", "فایل‌های محرمانه را در ابزارهای ناشناس بارگذاری نکن."] },
];

export function filterKnowledgeArticles(query: string, category: KnowledgeFilter = "all"): KnowledgeArticle[] {
  const normalizedQuery = query.trim().toLocaleLowerCase("fa");
  return knowledgeArticles.filter((article) => {
    if (category !== "all" && article.category !== category) return false;
    if (!normalizedQuery) return true;
    const searchable = [article.title, article.categoryLabel, article.summary, ...article.steps]
      .join(" ").toLocaleLowerCase("fa");
    return searchable.includes(normalizedQuery);
  });
}
