import { Link } from "react-router";
import type { Route } from "./+types/academy-detail";
import { getLearningPathDetails } from "../lib/content";

export function loader({ params }: Route.LoaderArgs) {
  const path = getLearningPathDetails(params.courseId);
  if (!path) throw new Response("مسیر آموزشی پیدا نشد", { status: 404 });
  return { path };
}

export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: loaderData?.path ? `${loaderData.path.title} | آکادمی فراسو` : "مسیر آموزشی | فراسو" },
  { name: "description", content: loaderData?.path?.description ?? "سرفصل‌های آکادمی فراسو." },
];

export default function AcademyDetail({ loaderData }: Route.ComponentProps) {
  const { path } = loaderData;
  return <div className="page-wrap academy-detail-page">
    <nav className="article-breadcrumb"><Link to="/academy">آکادمی</Link><span>/</span><span>{path.title}</span></nav>
    <header className="page-hero academy-detail-hero"><span className="eyebrow">FRASO ACADEMY / LEARNING PATH</span><div className="academy-detail-kicker"><span>{path.level}</span><span>{path.lessons} درس پیشنهادی</span></div><h1>{path.title}</h1><p className="page-lead">{path.overview}</p></header>
    <section className="academy-detail-columns">
      <div className="academy-detail-main">
        <div className="academy-detail-section"><span className="eyebrow">CURRICULUM MAP</span><h2>نقشهٔ مسیر</h2>{path.modules.map((module, index) => <article className="curriculum-module" key={module.title}><div className="curriculum-module-number">۰{index + 1}</div><div><h3>{module.title}</h3><ul>{module.lessons.map((lesson) => <li key={lesson}>{lesson}<span>در حال تدوین</span></li>)}</ul><p><strong>خروجی ماژول:</strong> {module.outcome}</p></div></article>)}</div>
        <div className="academy-detail-section"><span className="eyebrow">EXPECTED OUTCOMES</span><h2>در پایان چه چیزی یاد می‌گیری؟</h2><ul className="outcome-list">{path.outcomes.map((item) => <li key={item}>{item}</li>)}</ul></div>
      </div>
      <aside className="academy-detail-aside"><div className="curriculum-card"><span className="eyebrow">BEFORE YOU START</span><h3>پیش‌نیازها</h3><ul>{path.prerequisites.map((item) => <li key={item}>{item}</li>)}</ul><div className="curriculum-card-note">این سرفصل نقشهٔ راه پیشنهادی است؛ محتوای کامل درس‌ها و تمرین‌ها هنوز در حال تدوین و بازبینی است.</div><Link className="button button-outline" to="/academy">بازگشت به آکادمی ↗</Link></div></aside>
    </section>
  </div>;
}
