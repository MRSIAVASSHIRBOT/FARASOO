import { Link } from "react-router";
import type { Route } from "./+types/news-detail";
import { getArticleBySlug } from "../lib/content";

export function loader({ params }: Route.LoaderArgs) {
  const article = getArticleBySlug(params.slug);
  if (!article) throw new Response("مطلب پیدا نشد", { status: 404 });
  return { article };
}

export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: loaderData?.article ? `${loaderData.article.title} | فراسو` : "خبر و مقاله | فراسو" },
  { name: "description", content: loaderData?.article?.excerpt ?? "مطالب و یادداشت‌های فراسو." },
];

export default function NewsDetail({ loaderData }: Route.ComponentProps) {
  const { article } = loaderData;
  return <article className="article-page">
    <div className="article-breadcrumb"><Link to="/news">خبر و مقاله</Link><span>/</span><span>{article.category}</span></div>
    <header className="article-header"><span className="eyebrow">FRASO JOURNAL / SAMPLE ARTICLE</span><h1>{article.title}</h1><p>{article.excerpt}</p><div className="article-meta"><span>{article.publishedAt}</span><span>{article.readTime} مطالعه</span><span className="sample-status">محتوای نمونه</span></div></header>
    <div className="article-body">{article.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      <div className="article-sources"><h2>منابع و ارجاع‌ها</h2>{article.sources.length ? <ul>{article.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a></li>)}</ul> : <p>برای این محتوای نمونه، منبع بیرونی ثبت نشده است.</p>}</div>
      <div className="article-integrity"><span>✓</span>این مطلب نمونهٔ قالب تحریریه است؛ خبر واقعی یا گزارش روز محسوب نمی‌شود.</div>
    </div>
    <div className="article-back"><Link to="/news" className="button button-outline">بازگشت به خبر و مقاله <span>↗</span></Link></div>
  </article>;
}
