import { Link } from "react-router";
import type { Route } from "./+types/projects";
import { projectShowcase } from "../lib/content";
import { createSocialMetadata } from "../lib/seo";

const pageTitle = "پروژه‌های اکوسیستم | فراسو";
const pageDescription = "چهار محصول اصلی اکوسیستم فراسو؛ از پلتفرم یادگیری و عامل محلی تا دستیار تلگرام و هستهٔ هماهنگی.";

export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle },
  { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];

const projectRoles: Record<string, string> = {
  FARASOO: "پلتفرم اصلی وب و یادگیری",
  SIA: "عامل هوشمند محلی و تعامل با دستگاه",
  DANIK: "دستیار ارتباطی و محصول تلگرام",
  KHERADVAR: "هستهٔ هماهنگی و کنترل اکوسیستم",
};

export default function Projects() {
  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">THE ECOSYSTEM / PROJECTS</span>
      <h1>چهار محصول؛<br /><em>یک اکوسیستم.</em></h1>
      <p className="page-lead">
        پروژه‌ها در فراسو جزیره‌های جداگانه نیستند. هرکدام مسئولیت مشخصی دارند و در کنار هم
        مسیر یادگیری، تعامل، اجرای محلی و هماهنگی را شکل می‌دهند.
      </p>
    </section>

    <section className="content-section">
      <div className="section-topline">
        <div>
          <span className="eyebrow">CORE PRODUCTS</span>
          <h2>محصول‌های <em>اصلی</em></h2>
        </div>
        <Link to="/about" className="text-link">رویکرد فراسو <ArrowIcon /></Link>
      </div>
      <div className="project-list">
        {projectShowcase.map((project) => (
          <article className="project-row" key={project.number}>
            <span className="project-index">{project.number}</span>
            <div className="project-main">
              <span className="card-overline">{projectRoles[project.title] ?? "محصول اکوسیستم"}</span>
              <h3>{project.title}</h3>
              <p>{project.description}</p>
            </div>
            <span className="project-tag">{project.tag}</span>
            <a
              className="project-arrow"
              href={project.repository}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`مشاهدهٔ مخزن GitHub پروژهٔ ${project.title}`}
            >↗</a>
          </article>
        ))}
      </div>
    </section>

    <section className="about-statement">
      <span className="eyebrow">ONE ECOSYSTEM / CLEAR RESPONSIBILITIES</span>
      <h2>هر محصول، یک مسئولیت روشن</h2>
      <p>
        FARASOO تجربهٔ عمومی و مسیر یادگیری را ارائه می‌کند؛ SIA برای کار محلی و تعامل کنترل‌شده
        با دستگاه طراحی می‌شود؛ DANIK نقطهٔ ارتباطی تلگرام است؛ و KHERADVAR نقش هماهنگ‌کنندهٔ
        مرکزی را بر عهده دارد. اتصال واقعی میان این اجزا باید با قراردادهای مشخص و شواهد فنی
        سنجیده شود، نه صرفاً با نام‌گذاری یا نمایش یک کارت.
      </p>
      <p>
        وضعیت توسعه، انتشار و سلامت اجرای هر محصول یک مفهوم واحد نیستند. پیوند مخزن برای بررسی
        کد فراهم شده و این صفحه ادعای اتصال زنده یا آماده‌بودن همهٔ قابلیت‌ها را مطرح نمی‌کند.
      </p>
    </section>

    <section className="closing-banner">
      <div>
        <span className="eyebrow">LEARN · PRACTICE · BUILD</span>
        <h2>از یادگیری شروع کن؛ <em>به ساختن برس.</em></h2>
        <p>مسیرهای آموزشی و تمرین‌های فراسو در همان محیط اصلی در دسترس‌اند.</p>
      </div>
      <div className="closing-actions">
        <Link to="/academy" className="button button-primary">ورود به آکادمی <ArrowIcon /></Link>
        <Link to="/workspace" className="button button-outline">فضای کار <ArrowIcon /></Link>
      </div>
      <span className="closing-watermark">ف</span>
    </section>
  </div>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>;
}
