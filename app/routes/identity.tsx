import { Link } from "react-router";
import type { Route } from "./+types/identity";
import { projectShowcase } from "../lib/content";
import { createSocialMetadata } from "../lib/seo";

const title = "پروفایل دیجیتال | فراسو";
const description = "حوزه‌های یادگیری، مسیر ساخت پروژه و پیوند به شواهد عمومی فعالیت فنی؛ برای شناخت مهارت‌ها، تجربه‌ها و مسیر رشد در فراسو.";

const focusAreas = [
  { title: "هوش مصنوعی و Agentها", description: "کار با API مدل‌ها، پاسخ‌گویی مبتنی بر دانش، طراحی گردش‌کار و بررسی مرزهای ایمن اجرای ابزار.", href: "/ai-engineering", action: "مشاهدهٔ مسیر" },
  { title: "مهندسی نرم‌افزار", description: "Python و توسعهٔ وب، طراحی API، معماری ماژولار، Git، تست خودکار، CI و مستندسازی.", href: "/software-engineering", action: "مشاهدهٔ مسیر" },
  { title: "امنیت دفاعی", description: "مبانی امنیت وب، حریم خصوصی، مدیریت رازها، مدل تهدید و امن‌سازی سرویس‌ها در محیط‌های مجاز.", href: "/cybersecurity", action: "مشاهدهٔ مسیر" },
  { title: "Linux و شبکه", description: "مفاهیم خط فرمان، عیب‌یابی شبکه و مدیریت محیط‌های توسعه؛ تمرین‌ها در محیط شخصی و مجاز.", href: "/lab", action: "آزمایشگاه فنی" },
];

export const meta: Route.MetaFunction = ({ location }) => [
  { title },
  { name: "description", content: description },
  ...createSocialMetadata(title, description, location.pathname),
];

export default function Identity() {
  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">DIGITAL IDENTITY / PUBLIC PROFILE</span>
      <h1>یادگیری، ساختن،<br /><em>قابل بررسی بودن.</em></h1>
      <p className="page-lead">یادگیرنده و سازندهٔ پروژه‌های نرم‌افزاری با تمرکز بر هوش مصنوعی، توسعهٔ وب و امنیت دفاعی. این صفحه حوزه‌های یادگیری و شواهد عمومی را نشان می‌دهد؛ نه مدرک حرفه‌ای یا ادعای مهارت تأییدنشده.</p>
      <div className="closing-actions">
        <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT" target="_blank" rel="noopener noreferrer">پروفایل GitHub ↗</a>
        <Link to="/projects" className="button button-primary">مشاهدهٔ پروژه‌ها <ArrowIcon /></Link>
      </div>
    </section>

    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">AREAS OF FOCUS</span><h2>حوزه‌های <em>تمرکز</em></h2></div></div>
      <p className="page-lead">این موارد حوزه‌های یادگیری و ساخت فعلی‌اند؛ سطح مهارت هرکدام باید از پروژه و کد مرتبط ارزیابی شود.</p>
      <div className="path-grid">
        {focusAreas.map((area) => <article className="path-card identity-focus-card" key={area.title}>
          <div><h3>{area.title}</h3><p>{area.description}</p></div>
          <Link className="text-link" to={area.href}>{area.action} <ArrowIcon /></Link>
        </article>)}
      </div>
    </section>

    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">VERIFIABLE WORK</span><h2>کارهای قابل <em>بررسی</em></h2></div></div>
      <div className="path-grid">
        <article className="path-card identity-work-card"><span className="card-overline">PUBLIC PLATFORM</span><h3>FARASOO</h3><p>پلتفرم عمومی فارسی برای یادگیری، محتوای فنی، پروژه‌ها و فضای کار. کد، تاریخچهٔ تغییرات و کنترل‌های خودکار در مخزن عمومی قابل بررسی‌اند.</p><Link className="text-link" to="/projects">نمایش اکوسیستم <ArrowIcon /></Link></article>
        <article className="path-card identity-work-card"><span className="card-overline">LEARNING</span><h3>آکادمی و مسیرهای یادگیری</h3><p>مسیرهای آموزشی، درس‌ها، تمرین‌ها و پیشرفت محلی در مرورگر. وضعیت هر مسیر از همان صفحهٔ آکادمی بررسی می‌شود.</p><Link className="text-link" to="/academy">ورود به آکادمی <ArrowIcon /></Link></article>
        <article className="path-card identity-work-card"><span className="card-overline">ENGINEERING EVIDENCE</span><h3>تاریخچه و کنترل کیفیت</h3><p>برای بررسی دقیق، مخزن، Commitها، Pull Requestها و اجرای Workflowها منابع اصلی‌اند. یک وضعیت CI فقط همان کنترل‌هایی را ثابت می‌کند که واقعاً در آن اجرا شده‌اند.</p><a className="text-link" href="https://github.com/MRSIAVASSHIRBOT/FARASOO/commits/main" target="_blank" rel="noopener noreferrer">تاریخچهٔ Commitها ↗</a></article>
      </div>
    </section>

    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">FOUR-PRODUCT ECOSYSTEM</span><h2>چهار محصول <em>اصلی</em></h2></div><Link to="/projects" className="text-link">جزئیات پروژه‌ها <ArrowIcon /></Link></div>
      <div className="project-list">{projectShowcase.map((project) => <article className="project-row" key={project.number}>
        <span className="project-index">{project.number}</span><div className="project-main"><h3>{project.title}</h3><p>{project.description}</p></div><span className="project-tag">{project.tag}</span>
        <a className="project-arrow" href={project.repository} target="_blank" rel="noopener noreferrer" aria-label={`مخزن GitHub پروژهٔ ${project.title}`}>↗</a>
      </article>)}</div>
      <p className="card-meta">هر محصول مرز اجرایی و مخزن مستقل دارد؛ وضعیت توسعه، انتشار و سلامت اجرای زنده یک مفهوم واحد نیستند.</p>
    </section>

    <section className="about-statement identity-privacy-note">
      <span className="eyebrow">TRANSPARENCY & PRIVACY</span><h2>شفافیت، بدون افشای اطلاعات خصوصی</h2>
      <p>این پروفایل فقط اطلاعات عمومی و پیوندهای قابل مشاهده را نمایش می‌دهد. دادهٔ خصوصی، آمار تأییدنشده، اطلاعات حساب و جزئیات محرمانه در این صفحه منتشر نمی‌شوند.</p>
      <Link to="/privacy" className="text-link">مطالعهٔ سیاست حریم خصوصی <ArrowIcon /></Link>
    </section>
  </div>;
}
function ArrowIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>;
}
