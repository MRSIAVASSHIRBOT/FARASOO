import { useEffect, useMemo, useState } from "react";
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
  Gshop: "gshop",
};
const LEGACY_ID_TO_PROJECT: Record<string, string> = {
  site: "FARASOO",
  agent: "SIA",
  telegram: "DANIK",
  elai: "DANIK",
  hub: "KHERADVAR",
  gshop: "Gshop",
};
const ALLOWED_LEGACY_IDS = new Set(["hub", "site", "gshop", "telegram", "agent", "elai"]);
const filters = [
  { value: "all", label: "همه" },
  { value: "ai", label: "هوش مصنوعی" },
  { value: "web", label: "وب" },
  { value: "device", label: "عامل دستگاه" },
  { value: "commerce", label: "پروژهٔ جانبی" },
  { value: "saved", label: "نشان‌شده‌ها" },
] as const;
type ProjectCategory = typeof filters[number]["value"];
type StudioProject = {
  title: string;
  description: string;
  tag: string;
  repository: string;
  legacyId: string;
  category: Exclude<ProjectCategory, "all" | "saved">;
  status: string;
};

const coreProjects: StudioProject[] = projectShowcase.map((project) => ({
  title: project.title,
  description: project.description,
  tag: project.tag,
  repository: project.repository,
  legacyId: PROJECT_TO_LEGACY_ID[project.title],
  category: project.title === "FARASOO" ? "web" : project.title === "SIA" ? "device" : "ai",
  status: project.title === "FARASOO" ? "محصول عمومی" : "محصول اصلی · وضعیت اجرا جداگانه بررسی شود",
}));

const sideProjects: StudioProject[] = [{
  title: "Gshop",
  description: "پروژهٔ جانبی فروشگاه فارسی RTL با رابط فروشگاهی و پنل مدیریت. وضعیت قابلیت‌ها، آزمون‌ها و آمادگی انتشار را فقط از مخزن بررسی کن.",
  tag: "SIDE PROJECT · COMMERCE",
  repository: "https://github.com/MRSIAVASSHIRBOT/Gshop",
  legacyId: "gshop",
  category: "commerce",
  status: "پروژهٔ جانبی · وضعیت فعلی را در مخزن بررسی کن",
}];

const allProjects = [...coreProjects, ...sideProjects];
const title = "استودیوی دیجیتال | فراسو";
const description = "نمایش محصولات اصلی و پروژهٔ جانبی فراسو با جست‌وجو، فیلتر دسته‌بندی و نشان‌کردن محلی؛ همراه با پیوند به شواهد GitHub.";

export const meta: Route.MetaFunction = ({ location }) => [
  { title },
  { name: "description", content: description },
  ...createSocialMetadata(title, description, location.pathname),
];

function readLegacyBookmarks(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return [...new Set(value
      .filter((id): id is string => typeof id === "string" && ALLOWED_LEGACY_IDS.has(id))
      .map((id) => id === "elai" ? "telegram" : id))];
  } catch {
    return [];
  }
}

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "/page-content.css" },
];

export default function DigitalStudio() {
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ProjectCategory>("all");
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("نشان‌شده‌ها فقط در همین مرورگر ذخیره می‌شوند.");

  useEffect(() => {
    setSavedIds(readLegacyBookmarks());
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setSavedIds(readLegacyBookmarks());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const normalizedQuery = query.trim().toLocaleLowerCase("fa-IR");
  const visibleProjects = useMemo(() => allProjects.filter((project) => {
    const matchesCategory = category === "all" ||
      (category === "saved" ? savedIds.includes(project.legacyId) : project.category === category);
    const searchable = [project.title, project.description, project.tag, project.status]
      .join(" ").toLocaleLowerCase("fa-IR");
    return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
  }), [category, normalizedQuery, savedIds]);

  const savedProjects = allProjects.filter((project) => savedIds.includes(project.legacyId));

  function toggleSaved(project: StudioProject) {
    if (!ready) return;
    const next = savedIds.includes(project.legacyId)
      ? savedIds.filter((id) => id !== project.legacyId)
      : [...savedIds, project.legacyId];
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSavedIds(next);
      setStatus("نشان‌شده‌ها در همین مرورگر ذخیره شد.");
    } catch {
      setSavedIds(next);
      setStatus("ذخیره‌سازی مرورگر در دسترس نیست؛ تغییر فعلی فقط تا پایان این بازدید باقی می‌ماند.");
    }
  }

  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">DIGITAL STUDIO / PROJECT PORTFOLIO</span>
      <h1>ایده‌ها را ببین؛<br /><em>شواهد را بررسی کن.</em></h1>
      <p className="page-lead">استودیوی دیجیتال، نمایی متمرکز از چهار محصول اصلی اکوسیستم و پروژهٔ جانبی Gshop است. وضعیت واقعی هر پروژه را از مخزن و تاریخچهٔ تغییراتش بررسی کن؛ این صفحه به‌تنهایی ادعای انتشار یا آمادگی عملیاتی نمی‌کند.</p>
      <div className="closing-actions">
        <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT" target="_blank" rel="noopener noreferrer">پروفایل GitHub ↗</a>
        <Link className="button button-primary" to="/projects">شرح نقش محصولات</Link>
      </div>
    </section>

    <section className="content-section">
      <div className="section-topline">
        <div><span className="eyebrow">CORE PRODUCTS + SIDE PROJECT</span><h2>محصول‌ها و <em>پروژه‌ها</em></h2></div>
        <span className="card-meta" role="status" aria-live="polite">{savedProjects.length.toLocaleString("fa-IR")} نشان‌شده</span>
      </div>
      <div className="tools-toolbar">
        <label className="tools-search-label">
          <span>جست‌وجو در پروژه‌ها</span>
          <input type="search" maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="نام، نقش یا کاربرد پروژه..." />
        </label>
        <div className="tools-filters" role="group" aria-label="دسته‌بندی پروژه‌ها">
          {filters.map((filter) => <button
            type="button"
            key={filter.value}
            className={category === filter.value ? "button button-primary" : "button button-outline"}
            aria-pressed={category === filter.value}
            onClick={() => setCategory(filter.value)}
          >{filter.label}</button>)}
        </div>
      </div>

      {visibleProjects.length ? <div className="path-grid">
        {visibleProjects.map((project, index) => {
          const saved = savedIds.includes(project.legacyId);
          return <article className="path-card" key={project.legacyId}>
            <span className="card-overline">{String(index + 1).padStart(2, "0")} / {project.tag}</span>
            <h3>{project.title}</h3>
            <p>{project.description}</p>
            <p className="card-meta">{project.status}</p>
            <div className="closing-actions">
              <a className="text-link" href={project.repository} target="_blank" rel="noopener noreferrer">مخزن و شواهد GitHub ↗</a>
              <button type="button" className="button button-outline" disabled={!ready} aria-pressed={saved} onClick={() => toggleSaved(project)}>
                {saved ? "★ نشان‌شده" : "☆ نشان‌کردن"}
              </button>
            </div>
          </article>;
        })}
      </div> : <div className="empty-state" role="status">
        <h2>{category === "saved" ? "هنوز پروژه‌ای نشان نکرده‌ای." : "پروژه‌ای پیدا نشد."}</h2>
        <p>عبارت جست‌وجو یا دسته‌بندی را تغییر بده.</p>
        <button type="button" className="button button-outline" onClick={() => { setQuery(""); setCategory("all"); }}>پاک‌کردن فیلترها</button>
      </div>}

      <div className="content-section" aria-labelledby="saved-projects-title">
        <div className="section-topline"><div><span className="eyebrow">LOCAL BOOKMARKS</span><h2 id="saved-projects-title">فهرست <em>نشان‌شده‌ها</em></h2></div></div>
        {savedProjects.length ? <div className="path-grid">
          {savedProjects.map((project) => <article className="path-card" key={project.legacyId}>
            <span className="card-overline">{project.tag}</span>
            <h3>{project.title}</h3>
            <div className="closing-actions">
              <a className="text-link" href={project.repository} target="_blank" rel="noopener noreferrer">بازکردن مخزن ↗</a>
              <button type="button" className="button button-outline" disabled={!ready} onClick={() => toggleSaved(project)}>حذف از نشان‌شده‌ها</button>
            </div>
          </article>)}
        </div> : <p className="card-meta">هنوز پروژه‌ای نشان نکرده‌ای. با گزینهٔ «نشان‌کردن» آن را به این فهرست اضافه کن.</p>}
        <p className="card-meta" role="status" aria-live="polite">{status}</p>
      </div>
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
