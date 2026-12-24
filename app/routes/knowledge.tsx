import { useMemo, useState } from "react";
import type { Route } from "./+types/knowledge";
import { filterKnowledgeArticles, type KnowledgeFilter } from "../lib/knowledge";
import { createSocialMetadata } from "../lib/seo";

const pageTitle = "دانش‌نامه | فراسو";
const pageDescription = "راهنماهای کوتاه و کاربردی برای برنامه‌نویسی، هوش مصنوعی، امنیت دیجیتال و حل مسئله‌های فنی.";
const categories: { value: KnowledgeFilter; label: string }[] = [
  { value: "all", label: "همه" }, { value: "learning", label: "یادگیری" },
  { value: "programming", label: "برنامه‌نویسی" }, { value: "ai", label: "هوش مصنوعی" },
  { value: "security", label: "امنیت" },
];
export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle }, { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];
export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "/page-content.css" },
];

export default function Knowledge() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<KnowledgeFilter>("all");
  const articles = useMemo(() => filterKnowledgeArticles(query, category), [query, category]);
  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">KNOWLEDGE / STUDY NOTES</span>
      <h1>مطالعه، تمرین،<br /><em>فهم عمیق‌تر.</em></h1>
      <p className="page-lead">{pageDescription}</p>
    </section>
    <section className="content-section">
      <div className="section-topline">
        <div><span className="eyebrow">FIELD GUIDE</span><h2>راهنماهای <em>کاربردی</em></h2></div>
        <span className="text-link" aria-live="polite">{articles.length} مطلب</span>
      </div>
      <div className="knowledge-controls">
        <label className="knowledge-search"><span>جست‌وجو در مطالب</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="مثلاً پایتون، امنیت یا ارزیابی..." />
        </label>
        <div className="knowledge-filters" role="group" aria-label="فیلتر دسته‌بندی دانش‌نامه">
          {categories.map((item) => <button type="button" key={item.value}
            className={category === item.value ? "button button-primary" : "button button-outline"}
            aria-pressed={category === item.value} onClick={() => setCategory(item.value)}>{item.label}</button>)}
        </div>
      </div>
      {articles.length ? <div className="path-grid knowledge-grid">
        {articles.map((article) => <article className="path-card knowledge-card" key={article.id}>
          <div className="path-card-top"><span className="card-overline">{article.categoryLabel}</span><span className="path-arrow" aria-hidden="true">↗</span></div>
          <div><h3>{article.title}</h3><p>{article.summary}</p><ul>{article.steps.map((step) => <li key={step}>{step}</li>)}</ul></div>
        </article>)}
      </div> : <div className="empty-state" role="status"><h2>مطلبی پیدا نشد.</h2><p>عبارت جست‌وجو یا دسته‌بندی انتخاب‌شده را تغییر بده.</p><button type="button" className="button button-outline" onClick={() => { setQuery(""); setCategory("all"); }}>پاک‌کردن فیلترها</button></div>}
    </section>
  </div>;
}
