export type ToolCategory = "learning" | "developer" | "ai" | "security" | "workspace";
export type ToolItem = { id: string; title: string; category: ToolCategory; categoryLabel: string; status: string; description: string; href: string; keywords: string[] };

export const toolCatalogue: ToolItem[] = [
  {id:"academy",title:"آکادمی یادگیری",category:"learning",categoryLabel:"آموزش",status:"فعال · داخل فراسو",description:"مسیرهای آموزش، درس‌ها، تمرین و پیشرفت یکپارچهٔ یادگیری.",href:"/academy",keywords:["course","درس","python","پایتون","web","آموزش"]},
  {id:"learn",title:"چک‌لیست مسیرهای یادگیری",category:"learning",categoryLabel:"آموزش",status:"فعال · ذخیرهٔ محلی",description:"پیگیری شخصی مرحله‌های Python، طراحی وب، امنیت دفاعی و هوش مصنوعی.",href:"/learn",keywords:["progress","پیشرفت","python","پایتون","security","وب"]},
  {id:"json",title:"کارگاه JSON",category:"developer",categoryLabel:"ابزار توسعه",status:"فعال · کاملاً محلی",description:"اعتبارسنجی، قالب‌بندی و فشرده‌سازی JSON؛ بدون ارسال یا ذخیرهٔ داده.",href:"/json-workbench",keywords:["json","formatter","validator","developer","داده"]},
  {id:"subtitle-studio",title:"استودیوی زیرنویس",category:"developer",categoryLabel:"ابزار توسعه",status:"فعال · پردازش محلی",description:"ویرایش SRT و WebVTT، پیش‌نمایش ویدئوی محلی، کنترل کیفیت و خروجی گرفتن.",href:"/subtitle-studio",keywords:["subtitle","srt","vtt","captions","زیرنویس"]},
  {id:"workspace",title:"فضای کار محلی",category:"workspace",categoryLabel:"فضای کار",status:"فعال · مرورگر",description:"یادداشت‌ها و کارهای شخصی در فضای محلی مرورگر.",href:"/workspace",keywords:["notes","یادداشت","local","دفتر"]},
  {id:"studio",title:"استودیوی دیجیتال",category:"workspace",categoryLabel:"فضای کار",status:"فعال · عمومی",description:"نمایش چهار محصول اصلی، جست‌وجو و نشان‌کردن محلی پروژه‌ها.",href:"/studio",keywords:["portfolio","projects","پروژه","نمونه‌کار"]},
  {id:"content",title:"مرکز محتوا",category:"learning",categoryLabel:"آموزش",status:"فعال · عمومی",description:"درگاه خبرها، دانش‌نامه، پژوهش، آکادمی و مطالب منتخب.",href:"/content",keywords:["content","library","محتوا","مقاله","پژوهش"]},
  {id:"agent",title:"رابط عامل‌های هوشمند",category:"ai",categoryLabel:"هوش مصنوعی",status:"فقط‌خواندنی · عمومی",description:"فهرست ماشین‌خوان صفحات عمومی و قرارداد دسترسی بدون اجرای ابزار.",href:"/agent",keywords:["uai","agent","json","llms.txt","عامل"]},
  {id:"knowledge",title:"دانش‌نامه",category:"learning",categoryLabel:"آموزش",status:"فعال · داخل فراسو",description:"جست‌وجو و دسته‌بندی راهنماهای برنامه‌نویسی، هوش مصنوعی و امنیت.",href:"/knowledge",keywords:["knowledge","راهنما","جست‌وجو"]},
  {id:"ai-engineering",title:"مرجع مهندسی هوش مصنوعی",category:"ai",categoryLabel:"هوش مصنوعی",status:"فعال · محتوای مرجع",description:"چرخهٔ عمر، ارزیابی، ریسک و طراحی سامانه‌های هوشمند.",href:"/ai-engineering",keywords:["agent","llm","rag","evaluation","مدل"]},
  {id:"security",title:"مسیر امنیت دفاعی",category:"security",categoryLabel:"امنیت دفاعی",status:"آموزشی · مجاز",description:"مرز اعتماد، مدل تهدید و کنترل‌های دفاعی در محیط‌های مجاز.",href:"/cybersecurity",keywords:["security","privacy","owasp","امنیت"]},
  {id:"lab",title:"آزمایشگاه فنی",category:"developer",categoryLabel:"ابزار توسعه",status:"فعال · دفتر آزمایش",description:"ثبت پرسش، روش، شواهد و محدودیت هر آزمایش فنی.",href:"/lab",keywords:["experiment","research","آزمایش","شواهد"]}
];

export type ToolFilter = "all" | ToolCategory;
export function filterTools(query: string, category: ToolFilter = "all"): ToolItem[] {
  const normalized = query.trim().toLocaleLowerCase("fa").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/\u200c/g," ").replace(/\s+/g," ");
  return toolCatalogue.filter((tool) => {
    if (category !== "all" && tool.category !== category) return false;
    const searchable = [tool.title,tool.categoryLabel,tool.status,tool.description,...tool.keywords].join(" ").toLocaleLowerCase("fa").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/\u200c/g," ").replace(/\s+/g," ");
    return !normalized || searchable.includes(normalized);
  });
}
