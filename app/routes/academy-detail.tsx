import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/academy-detail";
import { createSocialMetadata } from "../lib/seo";
import { cloudflareContext } from "../lib/cloudflare-context";
import { getPublishedCourseBySlug } from "../lib/academy-repository";
import { getLearningPathDetails } from "../lib/content";
import { loadCompletedLessonIds } from "../lib/learning-progress";
const InteractivePythonClass = lazy(async () => {
  const module = await import("../components/interactive-python-class");
  return { default: module.InteractivePythonClass };
});

export async function loader({ params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const slug = params.courseId ?? "";

  if (env.DB) {
    const path = await getPublishedCourseBySlug(env.DB, slug);
    if (!path) throw new Response("مسیر آموزشی پیدا نشد", { status: 404 });
    return { path, contentSource: "database" as const };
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

export const meta: Route.MetaFunction = ({ loaderData, location }) => {
  const title = loaderData?.path ? loaderData.path.title + " | آکادمی فراسو" : "مسیر آموزشی | فراسو";
  const description = loaderData?.path?.description ?? "سرفصل‌های آکادمی فراسو.";
  return [
    { title },
    { name: "description", content: description },
    ...createSocialMetadata(title, description, location.pathname),
  ];
};

export default function AcademyDetail({ loaderData }: Route.ComponentProps) {
  const { path, contentSource } = loaderData;
  const availableLessonIds = path.modules.flatMap((module) =>
    module.lessons.filter((lesson) => lesson.available).map((lesson) => lesson.id),
  );
  const availableLessonKey = availableLessonIds.join("|");
  const [completedLessons, setCompletedLessons] = useState(0);

  useEffect(() => {
    try {
      setCompletedLessons(
        loadCompletedLessonIds(window.localStorage, path.slug, availableLessonIds).length,
      );
    } catch {
      setCompletedLessons(0);
    }
  }, [path.slug, availableLessonKey]);

  const progressPercentage = availableLessonIds.length === 0
    ? 0
    : Math.round((completedLessons / availableLessonIds.length) * 100);

  return <div className="page-wrap academy-detail-page">
    <nav className="article-breadcrumb"><Link to="/academy">آکادمی</Link><span>/</span><span>{path.title}</span></nav>
    <header className="page-hero academy-detail-hero"><span className="eyebrow">FRASO ACADEMY / LEARNING PATH</span><div className="academy-detail-kicker"><span>{path.level}</span><span>{path.lessons} درس در سرفصل</span></div><h1>{path.title}</h1><div className="academy-detail-actions"><Link className="button button-outline" to={`/academy/${path.slug}/assessment`}>ارزیابی مفهومی مسیر ↗</Link>{path.slug === "software" && <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_WWW_AI/tree/rebuild/platform-foundation/projects/studytrack" target="_blank" rel="noopener noreferrer">پروژهٔ پایانی StudyTrack ↗</a>}{path.slug === "ai" && <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_WWW_AI/tree/rebuild/platform-foundation/projects/iris-capstone" target="_blank" rel="noopener noreferrer">آزمایشگاه عملی Iris ↗</a>}{path.slug === "systems" && <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_WWW_AI/tree/rebuild/platform-foundation/projects/systems-lab" target="_blank" rel="noopener noreferrer">آزمایشگاه آفلاین شبکه ↗</a>}<Link className="button button-primary" to={`/academy/${path.slug}/practice`}>ورود به آزمایشگاه عملی ↗</Link></div><p className="page-lead">{path.overview}</p>{availableLessonIds.length > 0 && <section className="academy-progress-panel" aria-label="پیشرفت این مسیر">
      <div className="academy-progress-heading"><span>پیشرفت یادگیری در این مرورگر</span><strong>{completedLessons} از {availableLessonIds.length} درس</strong></div>
      <div className="academy-progress-track" role="progressbar" aria-label="درصد تکمیل درس‌های منتشرشده" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercentage}>
        <span style={{ width: progressPercentage + "%" }} />
      </div>
      <p>این نشانگر فقط از درس‌های منتشرشده و علامت‌های ثبت‌شده در همین مرورگر محاسبه می‌شود؛ پیشرفت حساب کاربری یا تأیید مهارت نیست.</p>
    </section>}</header>
    {path.slug === "software" && (
      <Suspense fallback={
        <section className="python-class-section" aria-busy="true">
          <div className="python-class-intro">
            <span className="eyebrow">FRASO INTERACTIVE CLASS / PYTHON</span>
            <h2>کلاس تعاملی پایتون</h2>
            <p role="status">کلاس در حال آماده‌سازی است…</p>
          </div>
        </section>
      }>
        <InteractivePythonClass />
      </Suspense>
    )}
    <section className="academy-detail-columns">
      <div className="academy-detail-main">
        <div className="academy-detail-section"><span className="eyebrow">CURRICULUM MAP</span><h2>نقشهٔ مسیر</h2>{path.modules.map((module) => <article className="curriculum-module" key={module.id}><div className="curriculum-module-number">{module.title}</div><div><h3>{module.title}</h3><ul>{module.lessons.map((lesson) => <li key={lesson.id}>{lesson.available ? <Link to={`/academy/${path.slug}/${lesson.slug}`}>{lesson.title}</Link> : lesson.title}<span>{lesson.statusLabel}</span></li>)}</ul><p><strong>خروجی ماژول:</strong> {module.outcome}</p></div></article>)}</div>
        <div className="academy-detail-section"><span className="eyebrow">EXPECTED OUTCOMES</span><h2>در پایان چه چیزی یاد می‌گیری؟</h2><ul className="outcome-list">{path.outcomes.map((item) => <li key={item}>{item}</li>)}</ul></div>
      </div>
      <aside className="academy-detail-aside"><div className="curriculum-card"><span className="eyebrow">BEFORE YOU START</span><h3>پیش‌نیازها</h3><ul>{path.prerequisites.map((item) => <li key={item}>{item}</li>)}</ul><div className="curriculum-card-note">{contentSource === "database" ? "این مسیر از محتوای منتشرشدهٔ آکادمی فراسو خوانده می‌شود. درس‌ها کوتاه و مقدماتی‌اند و با تمرین و بازبینی‌های تکمیلی به‌مرور گسترش پیدا می‌کنند." : "این صفحه در حال حاضر از نقشهٔ محتوایی استفاده می‌کند؛ متن درس‌ها پس از اتصال پایگاه محتوای این محیط در دسترس قرار می‌گیرد."}</div><Link className="button button-outline" to="/academy">بازگشت به آکادمی ↗</Link></div></aside>
    </section>
  </div>;
}
