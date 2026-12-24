import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/content";
import { curatedArticles } from "../lib/content";
import { createSocialMetadata } from "../lib/seo";

const CONTENT_API = "/api/published-content";
const title = "مرکز محتوا | فراسو";
const description = "درگاه یکپارچهٔ خبرها، دانش‌نامه، پژوهش، دوره‌ها و پروژه‌های منتشرشدهٔ فراسو.";
const contentTypes = [
  { value: "", label: "همهٔ انواع" },
  { value: "lesson", label: "درس آموزشی" },
  { value: "article", label: "مقاله" },
  { value: "research-note", label: "یادداشت پژوهشی" },
  { value: "project-showcase", label: "معرفی پروژه" },
  { value: "tool-guide", label: "راهنمای ابزار" },
];
const typeLabels: Record<string, string> = {
  lesson: "درس آموزشی",
  article: "مقاله",
  "research-note": "یادداشت پژوهشی",
  "project-showcase": "معرفی پروژه",
  "tool-guide": "راهنمای ابزار",
};

type PublishedItem = {
  slug: string;
  title: string;
  summary: string;
  contentType: string;
  tags: string[];
  updatedAt?: string;
};
type PublishedDetail = PublishedItem & {
  body: string;
  references: string[];
};

export const meta: Route.MetaFunction = ({ location }) => [
  { title },
  { name: "description", content: description },
  ...createSocialMetadata(title, description, location.pathname),
];

const destinations = [
  { href: "/news", eyebrow: "NEWS & EDITORIAL", title: "خبر و مقاله", description: "خبرهای فناوری و تحلیل‌هایی که در تحریریهٔ فراسو منتشر شده‌اند.", action: "خواندن خبرها" },
  { href: "/knowledge", eyebrow: "KNOWLEDGE BASE", title: "دانش‌نامه", description: "راهنماها و یادداشت‌های ساختاریافته برای مرور و یادگیری مفاهیم.", action: "جست‌وجو در دانش‌نامه" },
  { href: "/research", eyebrow: "RESEARCH", title: "پژوهش", description: "پرسش‌های پژوهشی، روش ارزیابی، شواهد و محدودیت‌های فنی.", action: "مشاهدهٔ پژوهش‌ها" },
  { href: "/academy", eyebrow: "LEARNING", title: "آکادمی", description: "دوره‌ها، درس‌ها، تمرین‌ها و ارزیابی‌های مرحله‌ای.", action: "ورود به آکادمی" },
  { href: "/projects", eyebrow: "PROJECTS", title: "پروژه‌ها", description: "چهار محصول اصلی اکوسیستم با پیوند مستقیم به مخازن عمومی.", action: "بررسی پروژه‌ها" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function boundedString(value: unknown, maxLength: number): string | null {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength
    ? value.trim()
    : null;
}

function parseSummary(value: unknown): PublishedItem | null {
  if (!isRecord(value)) return null;
  const slug = boundedString(value.slug, 100);
  const itemTitle = boundedString(value.title, 180);
  const summary = boundedString(value.summary, 800);
  const contentType = boundedString(value.content_type ?? value.type, 40);
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !itemTitle || !summary || !contentType) return null;
  const tags = Array.isArray(value.tags)
    ? value.tags.filter((tag): tag is string => typeof tag === "string" && tag.length <= 60).slice(0, 10)
    : [];
  const updatedAt = typeof value.updated_at === "string" && !Number.isNaN(Date.parse(value.updated_at))
    ? value.updated_at
    : undefined;
  return { slug, title: itemTitle, summary, contentType, tags, updatedAt };
}

async function readJsonResponse(response: Response, maxBytes: number): Promise<unknown> {
  if (!response.ok) {
    throw new Error(response.status === 404 ? "این محتوا در دسترس نیست یا منتشر نشده است." : "دریافت محتوا از سرویس عمومی ناموفق بود.");
  }
  const contentType = response.headers.get("content-type") || "";
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) throw new Error("پاسخ سرویس، JSON معتبر نیست.");
  const length = Number(response.headers.get("content-length") || 0);
  if (length > maxBytes) throw new Error("اندازهٔ پاسخ از حد مجاز بیشتر است.");
  const body = await response.text();
  if (new TextEncoder().encode(body).byteLength > maxBytes) throw new Error("اندازهٔ پاسخ از حد مجاز بیشتر است.");
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new Error("پاسخ JSON قابل‌خواندن نیست.");
  }
}

function safeReferences(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const urls: string[] = [];
  for (const raw of value.slice(0, 5)) {
    if (typeof raw !== "string" || raw.length > 2048) continue;
    try {
      const url = new URL(raw);
      if (url.protocol === "https:" && !url.username && !url.password) urls.push(url.href);
    } catch {
      // Invalid external references are omitted rather than rendered.
    }
  }
  return urls;
}

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "/page-content.css" },
];

export default function ContentHub() {
  const [query, setQuery] = useState("");
  const [contentType, setContentType] = useState("");
  const [items, setItems] = useState<PublishedItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [libraryStatus, setLibraryStatus] = useState("برای دریافت محتوای منتشرشده آماده است.");
  const [detail, setDetail] = useState<PublishedDetail | null>(null);
  const [detailStatus, setDetailStatus] = useState("");
  const requestRef = useRef<AbortController | null>(null);

  async function loadPublishedContent(append = false) {
    if (loading) return;
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setDetail(null);
    setDetailStatus("");
    setLibraryStatus("در حال دریافت فهرست محتوای منتشرشده...");
    if (!append) {
      setItems([]);
      setCursor(null);
      setHasMore(false);
    }
    const params = new URLSearchParams({ limit: "30" });
    const normalizedQuery = query.trim().slice(0, 100);
    if (normalizedQuery) params.set("q", normalizedQuery);
    if (contentType) params.set("type", contentType);
    if (append && cursor) params.set("cursor", cursor);
    try {
      const response = await fetch(CONTENT_API + "/content?" + params.toString(), {
        method: "GET",
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      const payload = await readJsonResponse(response, 1024 * 1024);
      if (!isRecord(payload)) throw new Error("ساختار پاسخ محتوا معتبر نیست.");
      const rawItems = Array.isArray(payload.items) ? payload.items.slice(0, 30) : [];
      const safeItems = rawItems.map(parseSummary).filter((item): item is PublishedItem => item !== null);
      const nextCursor = boundedString(payload.next_cursor, 512);
      const nextHasMore = payload.has_more === true && Boolean(nextCursor);
      setItems((previous) => append ? [...previous, ...safeItems] : safeItems);
      setCursor(nextHasMore ? nextCursor : null);
      setHasMore(nextHasMore);
      if (!safeItems.length && !append) {
        setLibraryStatus("در حال حاضر محتوای منتشرشده‌ای در کتابخانهٔ قدیمی ثبت نشده است. مطالب بومی فراسو از بخش‌های بالا در دسترس‌اند.");
      } else {
        setLibraryStatus(safeItems.length.toLocaleString("fa-IR") + " مورد در این صفحه دریافت شد.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setLibraryStatus(error instanceof Error ? error.message : "کتابخانهٔ محتوای منتشرشده در دسترس نیست.");
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  }

  async function openPublishedDetail(slug: string) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 100) return;
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setDetail(null);
    setDetailStatus("در حال دریافت متن مطلب...");
    try {
      const response = await fetch(CONTENT_API + "/content/" + encodeURIComponent(slug), {
        method: "GET",
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      const payload = await readJsonResponse(response, 2 * 1024 * 1024);
      if (!isRecord(payload) || !isRecord(payload.item)) throw new Error("ساختار مطلب معتبر نیست.");
      const item = parseSummary(payload.item);
      const body = boundedString(payload.item.body, 1024 * 1024);
      if (!item || body === null) throw new Error("متن یا مشخصات مطلب ناقص است.");
      setDetail({ ...item, body, references: safeReferences(payload.item.references) });
      setDetailStatus("");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setDetailStatus(error instanceof Error ? error.message : "متن مطلب در دسترس نیست.");
    } finally {
      if (requestRef.current === controller) requestRef.current = null;
    }
  }

  useEffect(() => {
    void loadPublishedContent();
    return () => requestRef.current?.abort();
  }, []);

  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">CONTENT / PUBLIC LIBRARY</span>
      <h1>دانش را پیدا کن؛<br /><em>به ساختن برسان.</em></h1>
      <p className="page-lead">{description} این مرکز، مسیرهای واقعی و در دسترس سایت را یک‌جا جمع می‌کند؛ پیش‌نویس‌ها یا محتوای منتشرنشده در این صفحه نمایش داده نمی‌شوند.</p>
    </section>

    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">EXPLORE BY PURPOSE</span><h2>از کجا <em>شروع کنیم؟</em></h2></div></div>
      <div className="path-grid">
        {destinations.map((item) => <article className="path-card" key={item.href}>
          <span className="card-overline">{item.eyebrow}</span>
          <h3>{item.title}</h3>
          <p>{item.description}</p>
          <Link className="text-link" to={item.href}>{item.action} <ArrowIcon /></Link>
        </article>)}
      </div>
    </section>

    <section className="content-section" aria-labelledby="published-library-title">
      <div className="section-topline"><div><span className="eyebrow">PUBLISHED LIBRARY / READ ONLY</span><h2 id="published-library-title">کتابخانهٔ <em>منتشرشده</em></h2></div></div>
      {detail ? <article className="path-card" aria-live="polite">
        <span className="card-overline">{typeLabels[detail.contentType] || "محتوا"}</span>
        <h3>{detail.title}</h3>
        <p>{detail.summary}</p>
        {detail.updatedAt ? <p className="card-meta">آخرین به‌روزرسانی: {new Date(detail.updatedAt).toLocaleDateString("fa-IR")}</p> : null}
        <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{detail.body}</p>
        {detail.references.length ? <div><h4>منابع و شواهد</h4>{detail.references.map((reference) => <p key={reference}><a className="text-link" href={reference} target="_blank" rel="noopener noreferrer nofollow">{reference}</a></p>)}</div> : null}
        <button type="button" className="button button-outline" onClick={() => setDetail(null)}>بازگشت به فهرست</button>
      </article> : <>
        <div className="tools-toolbar">
          <label className="tools-search-label"><span>جست‌وجوی عنوان و چکیده</span><input type="search" maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadPublishedContent(); }} placeholder="عنوان یا واژهٔ کلیدی..." /></label>
          <label className="tools-search-label"><span>نوع محتوا</span><select value={contentType} onChange={(event) => setContentType(event.target.value)}>{contentTypes.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label>
          <button type="button" className="button button-primary" disabled={loading} onClick={() => void loadPublishedContent()}>جست‌وجو</button>
        </div>
        <p className="card-meta" role="status" aria-live="polite">{libraryStatus}</p>
        {items.length ? <div className="path-grid">
          {items.map((item) => <article className="path-card" key={item.slug}>
            <span className="card-overline">{typeLabels[item.contentType] || "محتوا"}{item.updatedAt ? " · " + new Date(item.updatedAt).toLocaleDateString("fa-IR") : ""}</span>
            <h3>{item.title}</h3>
            <p>{item.summary}</p>
            {item.tags.length ? <p className="card-meta">{item.tags.join(" · ")}</p> : null}
            <button type="button" className="text-link" onClick={() => void openPublishedDetail(item.slug)}>مطالعهٔ مطلب <ArrowIcon /></button>
          </article>)}
        </div> : !loading && <p className="card-meta">فهرست خالی است؛ هیچ محتوای منتشرنشده‌ای در این بخش نمایش داده نمی‌شود.</p>}
        {hasMore ? <div className="closing-actions"><button type="button" className="button button-outline" disabled={loading} onClick={() => void loadPublishedContent(true)}>محتوای بیشتر</button></div> : null}
      </>}
      {detailStatus ? <p className="card-meta" role="status" aria-live="polite">{detailStatus}</p> : null}
    </section>

    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">CURATED EDITORIAL</span><h2>مطالب منتخب <em>فراسو</em></h2></div><Link className="text-link" to="/news">همهٔ خبرها <ArrowIcon /></Link></div>
      {curatedArticles.length ? <div className="path-grid">
        {curatedArticles.map((article) => <article className="path-card" key={article.slug}>
          <span className="card-overline">{article.category} · {article.readTime}</span>
          <h3>{article.title}</h3>
          <p>{article.excerpt}</p>
          <Link className="text-link" to={"/news/" + article.slug}>مطالعهٔ مطلب <ArrowIcon /></Link>
        </article>)}
      </div> : <p className="card-meta">در حال حاضر مطلب منتخب مستقلی ثبت نشده است؛ از مسیرهای بالا استفاده کن.</p>}
    </section>

    <section className="about-statement">
      <span className="eyebrow">EDITORIAL INTEGRITY</span>
      <h2>فقط چیزی را منتشر می‌کنیم که منبع و وضعیتش روشن باشد.</h2>
      <p>کتابخانهٔ قدیمی فقط از API عمومیِ خواندنی استفاده می‌کند؛ این صفحه هیچ امکان ایجاد، ویرایش یا انتشار محتوا ندارد. اگر Gateway موقتاً در دسترس نباشد، مسیرهای بومی فراسو و مطالب منتخب همچنان قابل استفاده‌اند.</p>
      <div className="closing-actions">
        <Link to="/contact" className="button button-outline">ارتباط و پیشنهاد محتوا</Link>
        <Link to="/about" className="button button-primary">دربارهٔ فراسو <ArrowIcon /></Link>
      </div>
    </section>
  </div>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>;
}
