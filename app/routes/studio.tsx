import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/studio";
import { projectShowcase } from "../lib/content";
import { createSocialMetadata } from "../lib/seo";

const STORAGE_KEY = "mr-siavash-ai.studio.saved.v1";
const PROJECT_TO_LEGACY_ID: Record<string, string> = {
  FARASOO: "site",
  SIA: "agent",
  DANIK: "telegram",
  KHERADVAR: "hub",
};
const LEGACY_ID_TO_PROJECT: Record<string, string> = {
  site: "FARASOO",
  agent: "SIA",
  telegram: "DANIK",
  elai: "DANIK",
  hub: "KHERADVAR",
};
const ALLOWED_LEGACY_IDS = new Set(["hub", "site", "gshop", "telegram", "agent", "elai"]);

const title = "استودیوی دیجیتال | فراسو";
const description = "نمایشگاه پروژه‌های اصلی فراسو با جست‌وجو، نشان‌کردن محلی و پیوند به شواهد عمومی GitHub.";

export const meta: Route.MetaFunction = ({ location }) => [
  { title },
  { name: "description", content: description },
  ...createSocialMetadata(title, description, location.pathname),
];

function readLegacyBookmarks(): { projects: string[]; hasSideProject: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { projects: [], hasSideProject: false };
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return { projects: [], hasSideProject: false };
    const ids = [...new Set(value.filter((id): id is string => typeof id === "string" && ALLOWED_LEGACY_IDS.has(id)))];
    const projects = [...new Set(ids.map((id) => LEGACY_ID_TO_PROJECT[id]).filter((id): id is string => Boolean(id)))];
    return { projects, hasSideProject: ids.includes("gshop") };
  } catch {
    return { projects: [], hasSideProject: false };
  }
}

export default function DigitalStudio() {
  const [savedProjects, setSavedProjects] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  const [hasLegacySideProject, setHasLegacySideProject] = useState(false);
  const [status, setStatus] = useState("نشان‌شده‌ها فقط در همین مرورگر ذخیره می‌شوند.");

  useEffect(() => {
    const saved = readLegacyBookmarks();
    setSavedProjects(saved.projects);
    setHasLegacySideProject(saved.hasSideProject);
    setReady(true);
  }, []);

  const normalizedQuery = query.trim().toLocaleLowerCase("fa-IR");
  const visibleProjects = projectShowcase.filter((project) =>
    !normalizedQuery || [project.title, project.description, project.tag]
      .join(" ").toLocaleLowerCase("fa-IR").includes(normalizedQuery),
  );

  function toggleSaved(projectTitle: string) {
    if (!ready) return;
    const next = savedProjects.includes(projectTitle)
      ? savedProjects.filter((item) => item !== projectTitle)
      : [...savedProjects, projectTitle];
    const legacyIds = next.map((item) => PROJECT_TO_LEGACY_ID[item]).filter(Boolean);
    if (hasLegacySideProject) legacyIds.push("gshop");
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...new Set(legacyIds)]));
      setSavedProjects(next);
      setStatus("نشان‌شده‌ها در همین مرورگر ذخیره شد.");
    } catch {
      setStatus("ذخیره‌سازی مرورگر در دسترس نیست؛ فهرست فعلی فقط تا پایان این بازدید باقی می‌ماند.");
      setSavedProjects(next);
    }
  }

  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">DIGITAL STUDIO / PROJECT PORTFOLIO</span>
      <h1>ایده‌ها را ببین؛<br /><em>شواهد را بررسی کن.</em></h1>
      <p className="page-lead">استودیوی دیجیتال، نمایی متمرکز از چهار محصول اصلی اکوسیستم است. وضعیت واقعی هر پروژه را از مخزن و تاریخچهٔ تغییراتش بررسی کن؛ این صفحه به‌تنهایی ادعای انتشار یا آمادگی عملیاتی نمی‌کند.</p>
      <div className="closing-actions">
        <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT" target="_blank" rel="noopener noreferrer">پروفایل GitHub ↗</a>
        <Link className="button button-primary" to="/projects">شرح نقش محصولات</Link>
      </div>
    </section>

    <section className="content-section">
      <div className="section-topline">
        <div><span className="eyebrow">FOUR CORE PRODUCTS</span><h2>محصول‌های <em>اصلی</em></h2></div>
        <span className="card-meta" role="status" aria-live="polite">{savedProjects.length.toLocaleString("fa-IR")} نشان‌شده</span>
      </div>
      <label className="tools-search-label">
        <span>جست‌وجو در پروژه‌ها</span>
        <input type="search" maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="نام، نقش یا کاربرد پروژه..." />
      </label>
      {visibleProjects.length ? <div className="path-grid">
        {visibleProjects.map((project) => {
          const saved = savedProjects.includes(project.title);
          return <article className="path-card" key={project.title}>
            <span className="card-overline">{project.number} / {project.tag}</span>
            <h3>{project.title}</h3>
            <p>{project.description}</p>
            <div className="closing-actions">
              <a className="text-link" href={project.repository} target="_blank" rel="noopener noreferrer">مخزن و شواهد GitHub ↗</a>
              <button type="button" className="button button-outline" disabled={!ready} aria-pressed={saved} onClick={() => toggleSaved(project.title)}>
                {saved ? "★ نشان‌شده" : "☆ نشان‌کردن"}
              </button>
            </div>
          </article>;
        })}
      </div> : <div className="empty-state" role="status"><h2>پروژه‌ای پیدا نشد.</h2><p>عبارت جست‌وجو را تغییر بده.</p></div>}
      <p className="card-meta" role="status" aria-live="polite">{status}</p>
    </section>

    <section className="about-statement">
      <span className="eyebrow">EVIDENCE OVER CLAIMS</span>
      <h2>کد، تاریخچه و آزمون؛ معیار ارزیابی‌اند.</h2>
      <p>FARASOO تجربهٔ عمومی و یادگیری را فراهم می‌کند؛ SIA بر همراه محلی و تعامل کنترل‌شده با دستگاه تمرکز دارد؛ DANIK لایهٔ تعامل تلگرام است؛ و KHERADVAR هستهٔ هماهنگی اکوسیستم است. اتصال زنده و وضعیت اجرای هر جزء باید جداگانه راستی‌آزمایی شود.</p>
      <div className="closing-actions">
        <Link className="button button-outline" to="/research">روش ارزیابی و شواهد</Link>
        <Link className="button button-primary" to="/contact">ارسال بازخورد</Link>
      </div>
    </section>
  </div>;
}
