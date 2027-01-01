import { Link } from "react-router";
import type { Route } from "./+types/news-detail";
import { createSocialMetadata } from "../lib/seo";
import { cloudflareContext } from "../lib/cloudflare-context";
import { getPublishedArticleBySlug } from "../lib/editorial-repository";
import { buildTelegramArticleChatUrl, getArticleBySlug } from "../lib/content";

export async function loader({ params, context, request }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const slug = params.slug ?? "";
  const fallbackArticle = getArticleBySlug(slug);
  const publishedArticle = env.DB
    ? await getPublishedArticleBySlug(env.DB, slug)
    : undefined;
  const article = publishedArticle ?? (fallbackArticle
    ? {
        ...fallbackArticle,
        id: "fallback-" + fallbackArticle.slug,
        canonicalUrl: null,
        revision: 1,
      }
    : undefined);
  if (!article) throw new Response("مطلب پیدا نشد", { status: 404 });
  return { article, publicOrigin: new URL(request.url).origin };
}

export const meta: Route.MetaFunction = ({ loaderData, location }) => {
  const articleTitle = loaderData?.article?.slug === "gpt-live-1-2-full-duplex-video"
    ? "GPT-Live-1.2؛ تعامل صوتی و تصویری"
    : loaderData?.article?.title;
  const title = articleTitle ? `${articleTitle} | فراسو` : "خبر و مقاله | فراسو";
  const description = loaderData?.article?.excerpt ?? "مطالب و یادداشت‌های فراسو.";
  return [
    { title },
    { name: "description", content: description },
    ...createSocialMetadata(title, description, location.pathname, "article"),
  ];
};

export default function NewsDetail({ loaderData }: Route.ComponentProps) {
  const { article } = loaderData;
  return <article className="article-page">
    <div className="article-breadcrumb"><Link to="/news">خبر و مقاله</Link><span>/</span><span>{article.category}</span></div>
    <header className="article-header"><span className="eyebrow">FRASO JOURNAL</span><h1>{article.title}</h1><p>{article.excerpt}</p><div className="article-meta"><span>{article.publishedAt}</span><span>{article.readTime} مطالعه</span><span className="sample-status">نسخهٔ {article.revision}</span></div></header>
    <div className="article-body">{article.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      <div className="article-sources"><h2>منابع و ارجاع‌ها</h2>{article.sources.length ? <ul>{article.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a></li>)}</ul> : <p>برای این مطلب منبعی ثبت نشده است.</p>}</div>
      <div className="article-integrity"><span>✓</span>این مطلب از مسیر انتشار تحریریهٔ فراسو دریافت شده است.</div>
      <div className="article-telegram-action">
        <a
          className="button button-outline"
          href={buildTelegramArticleChatUrl(article, loaderData.publicOrigin)}
          target="_blank"
          rel="noopener noreferrer"
        >پرسش دربارهٔ این مطلب در ربات تلگرامی ↗</a>
        <p>متن فقط در کادر پیام آماده می‌شود؛ ارسال نهایی با انتخاب خودت در تلگرام انجام می‌شود.</p>
      </div>
    </div>
    <div className="article-back"><Link to="/news" className="button button-outline">بازگشت به خبر و مقاله <span>↗</span></Link></div>
  </article>;
}
