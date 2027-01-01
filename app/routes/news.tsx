import { useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/news";
import { createSocialMetadata } from "../lib/seo";
import { cloudflareContext } from "../lib/cloudflare-context";
import { listPublishedArticles } from "../lib/editorial-repository";
import { articles as fallbackArticles, buildTelegramArticleChatUrl, buildTelegramTeaser, curatedArticles } from "../lib/content";

export async function loader({ context, request }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const articles = env.DB ? await listPublishedArticles(env.DB).then((databaseArticles) => [
      ...databaseArticles,
      ...curatedArticles.filter((curated) => !databaseArticles.some((published) => published.slug === curated.slug)),
    ]) : fallbackArticles;
  return { articles, publicOrigin: new URL(request.url).origin };
}

const pageTitle = "خبر و مقاله | فراسو";
const pageDescription = "خبرها، تحلیل‌ها و یادداشت‌های فناوری با منبع و زمینهٔ روشن؛ از هوش مصنوعی و نرم‌افزار تا امنیت، ابزارها و زیرساخت.";
export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle },
  { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];

export default function News({ loaderData }: Route.ComponentProps) {
  const { articles } = loaderData;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [copyErrorSlug, setCopyErrorSlug] = useState<string | null>(null);

  const categories = [...new Set(articles.map((article) => article.category))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "fa"));

  const normalizedQuery = query.trim().toLocaleLowerCase("fa");
  const filteredArticles = articles.filter((article) => {
    const matchesCategory = category === "all" || article.category === category;
    const searchableText = [
      article.title,
      article.excerpt,
      article.category,
      ...article.paragraphs,
    ].join(" ").toLocaleLowerCase("fa");
    return matchesCategory && (!normalizedQuery || searchableText.includes(normalizedQuery));
  });

  async function copyTelegram(slug: string) {
    const article = articles.find((item) => item.slug === slug);
    if (!article) return;
    try {
      await navigator.clipboard.writeText(buildTelegramTeaser(article, window.location.origin));
      setCopiedSlug(slug);
      setCopyErrorSlug(null);
    } catch {
      setCopyErrorSlug(slug);
      setCopiedSlug(null);
    }
  }

  return <div className="page-wrap">
    <section className="page-hero news-hero">
      <span className="eyebrow">NEWSROOM / SIGNAL OVER NOISE</span>
      <h1>خبر را بخوان؛<br /><em>زمینه‌اش را هم ببین.</em></h1>
      <p className="page-lead">خبر، تحلیل و یادداشت در کنار هم؛ با تاریخ روشن، منابع قابل‌پیگیری و تفکیک واقعیت از برداشت.</p>
    </section>
    <section className="news-layout">
      <div className="news-main-column">
        <div className="section-topline">
          <div><span className="eyebrow">EDITORIAL DESK</span><h2>از تحریریه</h2></div>
          <span className="sample-status">محتوای منتشرشده</span>
        </div>
        {articles.length > 0 && <div className="news-filters">
          <label className="news-search" htmlFor="news-search">
            <span aria-hidden="true">⌕</span>
            <input
              id="news-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جست‌وجو در عنوان، متن و دسته‌بندی..."
            />
          </label>
          <label className="news-category" htmlFor="news-category">
            <span>دسته‌بندی</span>
            <select id="news-category" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">همهٔ دسته‌ها</option>
              {categories.map((item) => <option value={item} key={item}>{item}</option>)}
            </select>
          </label>
        </div>}
        {articles.length === 0
          ? <div className="editorial-card"><h3>هنوز مطلبی منتشر نشده است.</h3><p>مطالب پس از تکمیل بازبینی و انتشار در این بخش نمایش داده می‌شوند.</p></div>
          : filteredArticles.length === 0
            ? <div className="editorial-card news-empty-state"><h3>مطلبی با این جست‌وجو پیدا نشد.</h3><p>عبارت جست‌وجو یا دسته‌بندی را تغییر بده.</p><button className="copy-link-button" type="button" onClick={() => { setQuery(""); setCategory("all"); }}>پاک‌کردن فیلترها</button></div>
            : <div className="news-result-count">{filteredArticles.length.toLocaleString("fa-IR")} مطلب</div>}
        {filteredArticles.map((article, index) => <article className="news-feature" key={article.slug}>
          <div className="news-feature-visual">
            <span className="news-visual-label">FRASO / JOURNAL</span>
            <div className="news-visual-shape">ن</div>
            <span className="news-visual-index">{String(index + 1).padStart(3, "0")} — EDITORIAL</span>
          </div>
          <div className="news-feature-content">
            <div className="news-meta"><span>{article.category}</span><span>{article.readTime}</span><span>{article.publishedAt}</span></div>
            <h3><Link to={"/news/" + article.slug}>{article.title}</Link></h3>
            <p>{article.excerpt}</p>
            <div className="news-feature-actions">
              <Link to={"/news/" + article.slug} className="text-link">خواندن مطلب <span>↗</span></Link>
              <a
                className="copy-link-button telegram-article-link"
                href={buildTelegramArticleChatUrl(article, loaderData.publicOrigin)}
                target="_blank"
                rel="noopener noreferrer"
              >پرسش دربارهٔ این مطلب در ربات ↗</a>
              <button className="copy-link-button" type="button" onClick={() => copyTelegram(article.slug)}>
                {copiedSlug === article.slug ? "متن کپی شد ✓" : copyErrorSlug === article.slug ? "کپی خودکار در دسترس نیست" : "کپی خلاصه برای تلگرام"}
              </button>
            </div>
          </div>
        </article>)}
      </div>
      <aside className="news-sidebar">
        <div className="editorial-card"><span className="eyebrow">EDITORIAL STANDARD</span><h3>هر مطلب باید قابل‌پیگیری باشد.</h3><ul><li>تاریخ انتشار و به‌روزرسانی</li><li>منبع اولیه در صورت وجود</li><li>تفکیک خبر، تحلیل و نظر</li><li>اصلاح شفاف خطاها</li></ul></div>
        <div className="telegram-card"><span className="telegram-mark">↗</span><span className="eyebrow">TELEGRAM BRIEF</span><h3>خلاصه در کانال؛ متن کامل در سایت.</h3><p>برای هر مطلب، خلاصهٔ جداگانه‌ای آماده می‌شود تا در کانال منتشر شود و خواننده برای متن کامل و منابع به همین صفحه برسد.</p><span className="telegram-note">انتشار خودکار تلگرام هنوز متصل نشده است.</span></div>
      </aside>
    </section>
    <section className="news-process"><span className="eyebrow">FROM SOURCE TO STORY</span><div className="process-flow"><span>منبع</span><i>←</i><span>راستی‌آزمایی</span><i>←</i><span>تحریریه</span><i>←</i><span>انتشار</span></div></section>
  </div>;
}
