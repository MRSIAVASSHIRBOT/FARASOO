import { getAcademyGuide, type AcademyGuide } from "./legacy-academy-guides.mjs";

export type LegacyAcademyCourseId = "javascript" | "git" | "linux" | "web-security";
export type LegacyAcademyCourseLesson = {
  title: string;
  description: string;
  code: string;
  guide: AcademyGuide;
};
export type LegacyAcademyCourse = {
  id: LegacyAcademyCourseId;
  title: string;
  description: string;
  level: string;
  duration: string;
  overview: string;
  prerequisites: string[];
  outcomes: string[];
  lessons: LegacyAcademyCourseLesson[];
};

const definitions = {
  javascript: {
    title: "JavaScript از مقدماتی تا کاربردی",
    description: "منطق برنامه‌نویسی، DOM، رویدادها، داده‌ها و ارتباط ناهمگام.",
    level: "مقدماتی تا پیشرفته",
    duration: "حدود ۱۰ ساعت",
    overview: "از متغیر و شرط تا ساختار داده، تعامل با DOM، رویدادها و درخواست‌های ناهمگام؛ با تأکید بر کد قابل فهم و رفتار امن در مرورگر.",
    prerequisites: ["آشنایی مقدماتی با HTML", "نیازی به تجربهٔ قبلی JavaScript نیست"],
    outcomes: ["تعریف متغیر و کار با انواع داده", "حل مسئله با شرط، حلقه و تابع", "کار با آرایه، شیء و متدهای پایه", "تعامل امن با DOM و مدیریت رویدادها", "درک Promise، async/await و مدیریت خطا"],
    lessons: [
      ["متغیرها و انواع داده","const، let، رشته، عدد، Boolean و تبدیل نوع را با مثال بررسی می‌کنی.","const name = 'Siavash';\nlet score = 10;\nconsole.log(name, score);"],
      ["شرط‌ها، حلقه‌ها و توابع","جریان کنترل، حلقه‌ها، پارامترها و return را برای حل مسئله به‌کار می‌بری.","function total(price, count) {\n  return price * count;\n}\nif (total(20, 3) > 50) console.log('check');"],
      ["آرایه‌ها و اشیا","ساختار داده، destructuring، map، filter و متدهای پایه را می‌آموزی.","const tools = ['HTML','CSS','JS'];\nconst upper = tools.map(x => x.toUpperCase());"],
      ["DOM و رویدادها","عناصر صفحه را انتخاب می‌کنی، متن را امن تغییر می‌دهی و رویدادها را مدیریت می‌کنی.","const button = document.querySelector('button');\nbutton.addEventListener('click', () => {\n  document.querySelector('p').textContent = 'انجام شد';\n});"],
      ["Async، Fetch و مدیریت خطا","Promise، async/await، پاسخ HTTP و try/catch را می‌شناسی.","async function loadData() {\n  try {\n    const response = await fetch('/api/items');\n    if (!response.ok) throw new Error('Request failed');\n    return await response.json();\n  } catch (error) { console.error(error); }\n}"],
    ],
  },
  git: {
    title: "Git و GitHub برای توسعه‌دهندگان",
    description: "مدیریت نسخه، تاریخچه تغییرات و همکاری امن در پروژه‌ها.",
    level: "مقدماتی",
    duration: "حدود ۴ ساعت",
    overview: "با چرخهٔ اصلی Git، commitهای کوچک، شاخه‌های مستقل، مخزن راه‌دور و بازبینی Pull Request آشنا می‌شوی.",
    prerequisites: ["آشنایی با فایل و پوشه در رایانه", "یک پروژهٔ تمرینی محلی"],
    outcomes: ["شناخت working tree، staging و repository", "ثبت commitهای معنادار", "ساخت branch و ادغام تغییرات", "اتصال remote و کار با GitHub", "بازبینی تغییرات و مدیریت تعارض"],
    lessons: [
      ["مفهوم کنترل نسخه","تفاوت working tree، staging area و repository را می‌شناسی.","git status\ngit init\ngit add README.md"],
      ["Commit و تاریخچه","تغییرات مرتبط را ثبت و تاریخچه را بررسی می‌کنی.","git add .\ngit commit -m \"Add project structure\"\ngit log --oneline"],
      ["Branch و ادغام","برای هر قابلیت شاخهٔ مستقل می‌سازی و تغییرات را ادغام می‌کنی.","git switch -c feat/course-page\ngit switch main\ngit merge feat/course-page"],
      ["Remote و GitHub","مخزن راه‌دور را متصل و تغییرات را push و pull می‌کنی.","git remote add origin https://github.com/USER/REPO.git\ngit push -u origin main"],
      ["Pull Request و حل تعارض","بازبینی کد، توضیح تغییرات و حل تعارض را در یک گردش‌کار تیمی تمرین می‌کنی.","git fetch origin\ngit diff main...HEAD\n# سپس تغییرات را بررسی و PR ایجاد کن"],
    ],
  },
  linux: {
    title: "Linux و خط فرمان",
    description: "کار با ترمینال، فایل‌ها، مجوزها، پردازه‌ها و سرویس‌های سیستم.",
    level: "مقدماتی تا متوسط",
    duration: "حدود ۶ ساعت",
    overview: "ساختار فایل‌سیستم، ابزارهای پایهٔ خط فرمان، مجوزها، پردازه‌ها و عیب‌یابی شبکه را در محیط شخصی و آزمایشی یاد می‌گیری.",
    prerequisites: ["آشنایی عمومی با رایانه", "یک محیط Linux شخصی یا مجازی"],
    outcomes: ["پیمایش فایل‌سیستم و استفاده از راهنمای دستورها", "مدیریت فایل و متن", "شناخت کاربر، گروه و مجوز", "مشاهدهٔ پردازه و سرویس", "عیب‌یابی مقدماتی شبکه"],
    lessons: [
      ["محیط ترمینال و مسیرها","ساختار فایل‌سیستم، مسیر مطلق و نسبی و راهنمای دستورها را می‌شناسی.","pwd\nls -la\ncd /var/log\nman command"],
      ["مدیریت فایل و متن","فایل و پوشه می‌سازی، کپی و جابه‌جا می‌کنی و متن را می‌خوانی.","mkdir practice\ntouch notes.txt\ncp notes.txt backup.txt\ncat notes.txt"],
      ["کاربران و مجوزها","مالکیت، گروه و مجوزهای خواندن، نوشتن و اجرا را درک می‌کنی.","id\nwhoami\nls -l\nchmod 640 notes.txt"],
      ["پردازه‌ها و سرویس‌ها","پردازه‌ها و وضعیت سرویس‌ها را با ابزارهای استاندارد بررسی می‌کنی.","ps aux\ntop\nsystemctl status ssh"],
      ["شبکه و عیب‌یابی پایه","آدرس‌ها، مسیر شبکه و بررسی اتصال را در محیط مجاز تمرین می‌کنی.","ip addr\nip route\nss -tuln\ngetent hosts example.com"],
    ],
  },
  "web-security": {
    title: "امنیت دفاعی برنامه‌های وب",
    description: "اصول امن‌سازی وب، اعتبارسنجی، نشست‌ها، کنترل دسترسی و بررسی دفاعی.",
    level: "متوسط تا پیشرفته",
    duration: "حدود ۶ ساعت",
    overview: "این مسیر بر حفاظت از برنامه‌های متعلق به خودت، شناخت مرز اعتماد، کنترل دسترسی سمت سرور و بازبینی دفاعی متمرکز است.",
    prerequisites: ["مبانی HTML، JavaScript و HTTP", "آشنایی مقدماتی با توسعهٔ وب"],
    outcomes: ["ساخت مدل تهدید و شناسایی دارایی", "شناخت کوکی و نشست امن", "اعتبارسنجی ورودی و خروجی", "تفکیک احراز هویت از مجوزدهی", "اجرای بازبینی دفاعی و ثبت شواهد"],
    lessons: [
      ["مدل تهدید و مرز اعتماد","دارایی‌ها، ورودی‌های غیرقابل اعتماد، مرزهای اعتماد و ریسک را شناسایی می‌کنی.","دارایی: حساب کاربر\nورودی: فرم ثبت‌نام\nکنترل: اعتبارسنجی سمت سرور"],
      ["HTTP، کوکی و نشست","چرخهٔ درخواست، کوکی‌های امن، Secure، HttpOnly و SameSite را می‌آموزی.","Set-Cookie: session=...; Secure; HttpOnly; SameSite=Lax"],
      ["اعتبارسنجی ورودی و خروجی","اعتبارسنجی سمت سرور و encode متناسب با context را از هم تفکیک می‌کنی.","const safeText = document.createTextNode(userInput);\ncontainer.replaceChildren(safeText);"],
      ["احراز هویت و کنترل دسترسی","اصل حداقل دسترسی، مجوزدهی سمت سرور و محافظت از عملیات حساس را بررسی می‌کنی.","// هر درخواست باید مجوز همان منبع را سمت سرور بررسی کند\nif (!principal.can('course:edit')) return forbidden();"],
      ["سخت‌سازی و بازبینی دفاعی","هدرهای امنیتی، مدیریت اسرار، ثبت رخداد و چک‌لیست بازبینی را اجرا می‌کنی.","Content-Security-Policy: default-src 'self'\nX-Content-Type-Options: nosniff"],
    ],
  },
} satisfies Record<LegacyAcademyCourseId, Omit<LegacyAcademyCourse, "id" | "lessons"> & {
  lessons: [string, string, string][];
}>;

export const legacyAcademyCourseIds = Object.keys(definitions) as LegacyAcademyCourseId[];

export function getLegacyAcademyCourse(id: string): LegacyAcademyCourse | undefined {
  if (!Object.hasOwn(definitions, id)) return undefined;
  const courseId = id as LegacyAcademyCourseId;
  const definition = definitions[courseId];
  const lessons = definition.lessons.map(([title, description, code], index) => {
    const guide = getAcademyGuide(courseId, index);
    if (!guide) throw new Error("Missing legacy Academy guide: " + courseId + "/" + index);
    return { title, description, code, guide };
  });
  return { id: courseId, ...definition, lessons };
}
