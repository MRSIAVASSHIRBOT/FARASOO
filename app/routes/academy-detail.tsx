import { Link } from "react-router";
import type { Route } from "./+types/academy-detail";
import { cloudflareContext } from "../lib/cloudflare-context";
import { getPublishedCourseBySlug } from "../lib/academy-repository";
import { getLearningPathDetails } from "../lib/content";

export async function loader({ params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const slug = params.courseId ?? "";

  if (env.DB) {
    const path = await getPublishedCourseBySlug(env.DB, slug);
    if (!path) throw new Response("مسیر آموزشی پیدا نشد", { status: 404 });
    return { path };
  }

  const source = getLearningPathDetails(slug);
  if (!source) throw new Response("مسیر آموزشی پیدا نشد", { status: 404 });
  return {
    path: {
      id: source.id,
      slug: source.id,
      title: source.title,
      description: source.description,
      level: source.level,
      lessons: source.lessons,
      overview: source.overview,
      prerequisites: source.prerequisites,
      outcomes: source.outcomes,
      modules: source.modules.map((module, index) => ({
        id: "preview-module-" + (index + 1),
        title: module.title,
        outcome: module.outcome,
        lessons: module.lessons.map((title, lessonIndex) => ({
          id: "preview-lesson-" + (index + 1) + "-" + (lessonIndex + 1),
          slug: "preview-" + (index + 1) + "-" + (lessonIndex + 1),
          title,
          summary: "",
          available: false,
          statusLabel: "در حال تدوین",
        })),
      })),
    },
  };
}

export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: loaderData?.path ? loaderData.path.title + " | آکادمی فراسو" : "مسیر آموزشی | فراسو" },
  { name: "description", content: loaderData?.path?.description ?? "سرفصل‌های آکادمی فراسو." },
];

export default function AcademyDetail({ loaderData }: Route.ComponentProps) {
  const { path } = loaderData;
  return <div className="page-wrap academy-detail-page">
    <nav className="article-breadcrumb"><Link to="/academy">آکادمی</Link><span>/</span><span>{path.title}</span></nav>
    <header className="page-hero academy-detail-hero"><span className="eyebrow">FRASO ACADEMY / LEARNING PATH</span><div className="academy-detail-kicker"><span>{path.level}</span><span>{path.lessons} درس در سرفصل</span></div><h1>{path.title}</h1><div className="academy-detail-actions"><Link className="button button-outline" to={`/academy/${path.slug}/assessment`}>ارزیابی مفهومی مسیر ↗</Link>{path.slug === "software" && <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_WWW_AI/tree/rebuild/platform-foundation/projects/studytrack" target="_blank" rel="noopener noreferrer">پروژهٔ پایانی StudyTrack ↗</a>}{path.slug === "ai" && <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_WWW_AI/tree/rebuild/platform-foundation/projects/iris-capstone" target="_blank" rel="noopener noreferrer">آزمایشگاه عملی Iris ↗</a>}{path.slug === "systems" && <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_WWW_AI/tree/rebuild/platform-foundation/projects/systems-lab" target="_blank" rel="noopener noreferrer">آزمایشگاه آفلاین شبکه ↗</a>}<Link className="button button-primary" to={`/academy/${path.slug}/practice`}>ورود به آزمایشگاه عملی ↗</Link></div><p className="page-lead">{path.overview}</p></header>
    <section className="academy-detail-columns">
      <div className="academy-detail-main">
        <div className="academy-detail-section"><span className="eyebrow">CURRICULUM MAP</span><h2>نقشهٔ مسیر</h2>{path.modules.map((module) => <article className="curriculum-module" key={module.id}><div className="curriculum-module-number">{module.title}</div><div><h3>{module.title}</h3><ul>{module.lessons.map((lesson) => <li key={lesson.id}>{lesson.available ? <Link to={`/academy/${path.slug}/${lesson.slug}`}>{lesson.title}</Link> : lesson.title}<span>{lesson.statusLabel}</span></li>)}</ul><p><strong>خروجی ماژول:</strong> {module.outcome}</p></div></article>)}</div>
        <div className="academy-detail-section"><span className="eyebrow">EXPECTED OUTCOMES</span><h2>در پایان چه چیزی یاد می‌گیری؟</h2><ul className="outcome-list">{path.outcomes.map((item) => <li key={item}>{item}</li>)}</ul></div>
      </div>
      <aside className="academy-detail-aside"><div className="curriculum-card"><span className="eyebrow">BEFORE YOU START</span><h3>پیش‌نیازها</h3><ul>{path.prerequisites.map((item) => <li key={item}>{item}</li>)}</ul><div className="curriculum-card-note">این سرفصل نقشهٔ راه پیشنهادی است؛ محتوای کامل درس‌ها و تمرین‌ها هنوز در حال تدوین و بازبینی است.</div><Link className="button button-outline" to="/academy">بازگشت به آکادمی ↗</Link></div></aside>
    </section>
  </div>;
}
