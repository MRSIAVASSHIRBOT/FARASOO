import { useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/news";
import { cloudflareContext } from "../lib/cloudflare-context";
import { listPublishedArticles } from "../lib/editorial-repository";
import { buildTelegramTeaser } from "../lib/content";

export async function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const articles = env.DB ? await listPublishedArticles(env.DB) : [];
  return { articles };
}

export const meta: Route.MetaFunction = () => [
  { title: "خبر و مقاله | فراسو" },
  { name: "description", content: "خبرها، تحلیل‌ها و یادداشت‌های فناوری با منبع و زمینهٔ روشن." },
];

export default function News({ loaderData }: Route.ComponentProps) {
  const { articles } = loaderData;
  const [copyState, setCopyState] = useState("کپی متن تلگرام");

  async function copyTelegram(slug: string) {
    const article = articles.find((item) => item.slug === slug);
    if (!article) return;
    try {
      await navigator.clipboard.writeText(buildTelegramTeaser(article, window.location.origin));
      setCopyState("متن کپی شد ✓");
    } catch {
      setCopyState("کپی خودکار در دسترس نیست");
    }
  }

  return <div className="page-wrap">
    <section className="page-hero news-hero"><span className="eyebrow">NEWSROOM / SIGNAL OVER NOISE</span><h1>خبر را بخوان؛<br /><em>زمینه‌اش را هم ببین.</em></h1><p className="page-lead">خبر، تحلیل و یادداشت در کنار هم؛ با تاریخ روشن، منابع قابل‌پیگیری و تفکیک واقعیت از برداشت.</p></section>
    <section className="news-layout">
      <div className="news-main-column"><div className="section-topline"><div><span className="eyebrow">EDITORIAL DESK</span><h2>از تحریریه</h2></div><span className="sample-status">محتوای منتشرشده</span></div>
        {articles.length === 0 ? <div className="editorial-card"><h3>هنوز مطلبی منتشر نشده است.</h3><p>مطالب پس از تکمیل بازبینی و انتشار در این بخش نمایش داده می‌شوند.</p></div> : articles.map((article, index) => <article className="news-feature" key={article.slug}>
          <div className="news-feature-visual"><span className="news-visual-label">FRASO / JOURNAL</span><div className="news-visual-shape">ن</div><span className="news-visual-index">{String(index + 1).padStart(3, "0")} — EDITORIAL</span></div>
          <div className="news-feature-content"><div className="news-meta"><span>{article.category}</span><span>{article.readTime}</span><span>{article.publishedAt}</span></div><h3><Link to={`/news/${article.slug}`}>{article.title}</Link></h3><p>{article.excerpt}</p><div className="news-feature-actions"><Link to={`/news/${article.slug}`} className="text-link">خواندن مطلب <span>↗</span></Link><button className="copy-link-button" type="button" onClick={() => copyTelegram(article.slug)}>{copyState}</button></div></div>
        </article>)}
      </div>
      <aside className="news-sidebar"><div className="editorial-card"><span className="eyebrow">EDITORIAL STANDARD</span><h3>هر مطلب باید قابل‌پیگیری باشد.</h3><ul><li>تاریخ انتشار و به‌روزرسانی</li><li>منبع اولیه در صورت وجود</li><li>تفکیک خبر، تحلیل و نظر</li><li>اصلاح شفاف خطاها</li></ul></div><div className="telegram-card"><span className="telegram-mark">↗</span><span className="eyebrow">TELEGRAM BRIEF</span><h3>خلاصه در کانال؛ متن کامل در سایت.</h3><p>برای هر مطلب، خلاصهٔ جداگانه‌ای آماده می‌شود تا در کانال منتشر شود و خواننده برای متن کامل و منابع به همین صفحه برسد.</p><span className="telegram-note">انتشار خودکار تلگرام هنوز متصل نشده است.</span></div></aside>
    </section>
    <section className="news-process"><span className="eyebrow">FROM SOURCE TO STORY</span><div className="process-flow"><span>منبع</span><i>←</i><span>راستی‌آزمایی</span><i>←</i><span>تحریریه</span><i>←</i><span>انتشار</span></div></section>
  </div>;
}
