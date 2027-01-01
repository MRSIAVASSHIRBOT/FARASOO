import { Link } from "react-router";
import type { Route } from "./+types/academy";
import { createSocialMetadata } from "../lib/seo";
import { cloudflareContext } from "../lib/cloudflare-context";
import { listPublishedCourses } from "../lib/academy-repository";
import { learningPaths } from "../lib/content";
import { LearningBackupPanel } from "../components/learning-backup-panel";

export async function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const courses = env.DB ? await listPublishedCourses(env.DB) : null;
  return { courses };
}

const pageTitle = "آکادمی | فراسو";
const pageDescription = "مسیرهای یادگیری پروژه‌محور در نرم‌افزار، هوش مصنوعی و سیستم‌ها؛ همراه با سرفصل‌ها، تمرین‌های مرحله‌ای و پروژه‌های عملی برای ساخت مهارت.";
export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle },
  { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];

export default function Academy({ loaderData }: Route.ComponentProps) {
  const paths = loaderData.courses ?? learningPaths.map((path) => ({
    id: path.id,
    slug: path.id,
    title: path.title,
    description: path.description,
    level: path.level,
    lessons: path.lessons,
  }));
  const hasDatabase = loaderData.courses !== null;
  const supplementalPaths = [
    ...learningPaths.map((path) => ({ ...path, slug: path.id })),
    { id: "python-foundation", slug: "python", title: "Python مقدماتی از صفر", description: "۱۲ درس فارسی، نمونه‌کد، پرسش مفهومی و تمرین عملی مرحله‌به‌مرحله.", level: "مبتدی", lessons: 12, accent: "path-cyan" },
    { id: "html", slug: "html", title: "HTML از صفر تا ساخت صفحه", description: "ساختار وب، معنای تگ‌ها، فرم‌ها، رسانه و پروژهٔ عملی صفحهٔ شخصی.", level: "مبتدی", lessons: 93, accent: "path-amber" },
    { id: "css", slug: "css", title: "CSS از صفر تا طراحی واکنش‌گرا", description: "سلکتورها، رنگ، تایپوگرافی، Box Model، Flexbox و پروژهٔ واقعی.", level: "مبتدی", lessons: 48, accent: "path-violet" },
    { id: "javascript", slug: "javascript", title: "JavaScript از مقدماتی تا کاربردی", description: "متغیر، شرط، داده، DOM، رویداد و برنامه‌نویسی ناهمگام.", level: "مبتدی تا پیشرفته", lessons: 5, accent: "path-cyan" },
    { id: "git", slug: "git", title: "Git و GitHub برای توسعه‌دهندگان", description: "کنترل نسخه، شاخه‌ها، Commit، Remote و Pull Request.", level: "مبتدی", lessons: 5, accent: "path-amber" },
    { id: "linux", slug: "linux", title: "Linux و خط فرمان", description: "فایل‌سیستم، مجوزها، پردازه‌ها، سرویس و شبکه در محیط شخصی.", level: "مبتدی تا متوسط", lessons: 5, accent: "path-violet" },
    { id: "web-security", slug: "web-security", title: "امنیت دفاعی برنامه‌های وب", description: "مرز اعتماد، نشست امن، اعتبارسنجی، کنترل دسترسی و بازبینی دفاعی.", level: "متوسط تا پیشرفته", lessons: 5, accent: "path-cyan" },
  ];
  const academyPaths = [...paths, ...supplementalPaths.filter((extra) => !paths.some((path) => path.slug === extra.slug))];

  return <div className="page-wrap">
    <section className="page-hero academy-hero"><span className="eyebrow">FRASO ACADEMY / LEARN BY BUILDING</span><h1>یادگیری را<br /><em>به مهارت تبدیل کن.</em></h1><p className="page-lead">آکادمی فراسو برای یادگیری مرحله‌به‌مرحله طراحی شده است؛ هر مسیر از پیش‌نیازها شروع می‌شود و به تمرین، پروژه و بازبینی می‌رسد.</p><div className="academy-callout"><span className="callout-number">A / 01</span><span>اول فهمیدن، بعد تمرین، سپس ساختن.</span><span className="callout-arrow">↙</span></div></section>
    <section className="content-section academy-section"><div className="section-topline"><div><span className="eyebrow">CURRICULUM</span><h2>مسیرهای <em>یادگیری</em></h2></div><span className="section-count">{String(academyPaths.length).padStart(2, "0")} مسیر آموزشی</span></div>
      {academyPaths.length === 0 ? <div className="editorial-card"><h3>هنوز مسیری منتشر نشده است.</h3><p>مسیرهای آموزشی پس از آماده‌شدن سرفصل و بازبینی در این بخش قرار می‌گیرند.</p></div> : <div className="academy-path-list">{academyPaths.map((path, index) => <Link to={"/academy/" + path.slug} className="academy-path" key={path.slug}><div className="academy-path-index"><span>{String(index + 1).padStart(2, "0")}</span><small>PATH</small></div><div className="academy-path-content"><div className="academy-path-tags"><span>{path.level}</span><span>مسیر آموزشی</span></div><h3>{path.title}</h3><p>{path.description}</p></div><div className="academy-path-meta"><strong>{String(path.lessons).padStart(2, "0")}</strong><span>درس در سرفصل</span><span className="academy-path-open" aria-hidden="true">↗</span></div></Link>)}</div>}
    </section>
    <section className="content-section academy-section">
      <div className="section-topline"><div><span className="eyebrow">DEFENSIVE SECURITY / PRACTICAL COURSE</span><h2>دورهٔ مستقل <em>کالی لینوکس</em></h2></div><span className="section-count">۸ فصل · ۴۳ درس</span></div>
      <a href="/kali-linux" className="academy-path" aria-label="ورود به دورهٔ کالی لینوکس و امنیت دفاعی">
        <div className="academy-path-index"><span>04</span><small>LAB</small></div>
        <div className="academy-path-content"><div className="academy-path-tags"><span>مقدماتی تا متوسط</span><span>امنیت دفاعی</span></div><h3>کالی لینوکس و امنیت دفاعی</h3><p>مبانی لینوکس و شبکه، ارزیابی مجاز، امن‌سازی سیستم، تحلیل دفاعی و مستندسازی. ترمینال داخل دوره فقط شبیه‌سازی مرورگری است.</p></div>
        <div className="academy-path-meta"><strong>۴۳</strong><span>درس در ۸ فصل</span><span className="academy-path-open" aria-hidden="true">↗</span></div>
      </a>
    </section>
    <section className="learning-method"><span className="eyebrow">THE LEARNING LOOP</span><h2>چرخهٔ یادگیری <em>فراسو</em></h2><div className="method-steps"><div><b>01</b><strong>مفهوم</strong><span>درک ایدهٔ اصلی</span></div><i>←</i><div><b>02</b><strong>تمرین</strong><span>حل مسئلهٔ کوچک</span></div><i>←</i><div><b>03</b><strong>پروژه</strong><span>ساخت خروجی واقعی</span></div><i>←</i><div><b>04</b><strong>بازبینی</strong><span>اصلاح و مستندسازی</span></div></div></section>
    <section className="academy-note"><span className="note-icon">✳</span><div><h3>محتوا باید کیفیت داشته باشد، نه فقط تعداد.</h3><p>سرفصل‌های هر مسیر را باز کن و پیش‌نیازها، ماژول‌ها و خروجی مورد انتظار را ببین. درس‌های کوتاه این مسیرها اکنون منتشر شده‌اند. هر درس با هدف یادگیری، توضیح مفهومی، تمرین و معیار تسلط پیش می‌رود؛ محتوا نیز با مثال‌ها، منابع و بازبینی‌های تکمیلی به‌مرور گسترش پیدا می‌کند.</p></div></section>
    <LearningBackupPanel />
    {!hasDatabase && <p className="academy-data-note">نمایش فعلی از نقشهٔ محتوایی پروژه است؛ پس از اتصال D1، فهرست منتشرشده از پایگاه‌داده خوانده خواهد شد.</p>}
  </div>;
}
