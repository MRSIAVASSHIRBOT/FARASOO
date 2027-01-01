import { CourseHtmlFrame } from "../components/course-html-frame";
import { LegacyAcademyCourseView } from "../components/legacy-academy-course";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/academy-detail";
import { createSocialMetadata } from "../lib/seo";
import { cloudflareContext } from "../lib/cloudflare-context";
import { getPublishedCourseBySlug } from "../lib/academy-repository";
import { getLearningPathDetails } from "../lib/content";
import { getLegacyAcademyCourse } from "../lib/legacy-academy-courses";
import { courseAssessments } from "../lib/assessments";
import { getExercisesForCourse } from "../lib/practical-exercises";
import { loadCourseLearningSnapshot } from "../lib/learning-dashboard";
import type { CourseLearningSnapshot } from "../lib/learning-dashboard";
const InteractivePythonClass = lazy(async () => {
  const module = await import("../components/interactive-python-class");
  return { default: module.InteractivePythonClass };
});

const embeddedCourses = {
  ai: { src: "/courses/ai-course-pto.html.txt", title: "دورهٔ جامع هوش مصنوعی", description: "۹۶ صحنه در ۶ فصل، همراه با اجرای تعاملی و درس متنی." },
  css: { src: "/courses/css-course.html.txt", title: "دورهٔ جامع CSS", description: "۴۸ صحنه در ۶ فصل، از قواعد پایه تا پروژهٔ چیدمان." },
  html: { src: "/courses/html-course.html.txt", title: "دورهٔ جامع HTML", description: "۹۳ صحنه در ۶ فصل، از ساختار سند تا صفحهٔ کامل." },
} as const;

const standaloneCourses = {
  css: {
    id: "css", slug: "css", title: "آموزش CSS از صفر", description: "یادگیری طراحی وب با CSS، از سلکتورها تا چیدمان واکنش‌گرا.",
    level: "مبتدی", lessons: 48, overview: "این دوره از قاعده‌های CSS و سلکتورها آغاز می‌شود و به رنگ، تایپوگرافی، Box Model، Flexbox و یک پروژهٔ واقعی می‌رسد.",
    prerequisites: ["آشنایی مقدماتی با HTML", "نیازی به تجربهٔ قبلی CSS نیست"],
    outcomes: ["نوشتن قواعد و سلکتورهای CSS", "کنترل رنگ، متن، فاصله و ابعاد", "ساخت چیدمان با Flexbox", "پیاده‌سازی یک صفحهٔ واکنش‌گرا"],
    modules: [],
  },
  html: {
    id: "html", slug: "html", title: "آموزش HTML از صفر", description: "یادگیری ساختار وب و تگ‌های معنایی HTML با تمرین و مثال.",
    level: "مبتدی", lessons: 93, overview: "این دوره از مفهوم وب و ساخت نخستین سند شروع می‌کند و تگ‌های متنی، پیوندها، تصاویر، فرم‌ها، جدول‌ها و پروژهٔ صفحهٔ شخصی را پوشش می‌دهد.",
    prerequisites: ["آشنایی عمومی با رایانه و مرورگر", "نیازی به تجربهٔ قبلی برنامه‌نویسی نیست"],
    outcomes: ["ساخت سند معتبر HTML", "استفاده از تگ‌های معنایی و ساختاری", "ساخت پیوند، تصویر، جدول و فرم", "ساخت صفحهٔ شخصی کامل"],
    modules: [],
  },
} as const;

function getLearningProgressCatalog(courseSlug: string) {
  const courseId = courseSlug === "software" || courseSlug === "ai" || courseSlug === "systems"
    ? courseSlug
    : null;
  return {
    practiceExerciseSources: courseId
      ? getExercisesForCourse(courseId).map((exercise) => ({
          id: exercise.id,
          rubricCount: exercise.rubric.length,
        }))
      : [],
    assessmentQuestionCount: courseId ? courseAssessments[courseId].questions.length : 0,
  };
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const slug = params.courseId ?? "";

  if (Object.hasOwn(standaloneCourses, slug)) {
    return {
      path: standaloneCourses[slug as keyof typeof standaloneCourses],
      contentSource: "standalone" as const,
      ...getLearningProgressCatalog(slug),
    };
  }

  const legacyCourse = getLegacyAcademyCourse(slug);

  if (env.DB) {
    const path = await getPublishedCourseBySlug(env.DB, slug);
    if (path) return {
      path,
      contentSource: "database" as const,
      ...getLearningProgressCatalog(slug),
    };
    if (slug !== "ai" && !legacyCourse) throw new Response("مسیر آموزشی پیدا نشد", { status: 404 });
  }

  if (legacyCourse) {
    return {
      path: {
        id: legacyCourse.id,
        slug: legacyCourse.id,
        title: legacyCourse.title,
        description: legacyCourse.description,
        level: legacyCourse.level,
        lessons: legacyCourse.lessons.length,
        overview: legacyCourse.overview,
        prerequisites: legacyCourse.prerequisites,
        outcomes: legacyCourse.outcomes,
        modules: [],
      },
      contentSource: "legacy" as const,
      legacyCourse,
      ...getLearningProgressCatalog(slug),
    };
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
    contentSource: "fallback" as const,
    ...getLearningProgressCatalog(slug),
  };
}

export const meta: Route.MetaFunction = ({ loaderData, location }) => {
  const title = loaderData?.path ? loaderData.path.title + " | آکادمی فراسو" : "مسیر آموزشی | فراسو";
  const description = `${loaderData?.path?.description ?? "سرفصل‌های آکادمی فراسو."} همراه با مثال، تمرین مرحله‌ای و مسیر روشن برای سنجش و تقویت مهارت عملی.`;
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
  const practiceExerciseSources = loaderData.practiceExerciseSources ?? [];
  const practiceExerciseKey = practiceExerciseSources
    .map((exercise) => exercise.id + ":" + exercise.rubricCount)
    .join("|");
  const assessmentQuestionCount = loaderData.assessmentQuestionCount ?? 0;
  const [learningSnapshot, setLearningSnapshot] = useState<CourseLearningSnapshot | null>(null);

  useEffect(() => {
    try {
      setLearningSnapshot(loadCourseLearningSnapshot(window.localStorage, {
        courseSlug: path.slug,
        availableLessonIds,
        exercises: practiceExerciseSources,
        assessmentQuestionCount,
      }));
    } catch {
      setLearningSnapshot(null);
    }
  }, [path.slug, availableLessonKey, practiceExerciseKey, assessmentQuestionCount]);

  const completedLessons = learningSnapshot?.completedLessons ?? 0;
  const startedExercises = learningSnapshot?.startedExercises ?? 0;
  const latestAssessment = learningSnapshot?.latestAssessment ?? null;
  const progressPercentage = availableLessonIds.length === 0
    ? 0
    : Math.round((completedLessons / availableLessonIds.length) * 100);

  return <div className="page-wrap academy-detail-page">
    <nav className="article-breadcrumb"><Link to="/academy">آکادمی</Link><span>/</span><span>{path.title}</span></nav>
    <header className="page-hero academy-detail-hero"><span className="eyebrow">FRASO ACADEMY / LEARNING PATH</span><div className="academy-detail-kicker"><span>{path.level}</span><span>{path.lessons} درس در سرفصل</span></div><h1>{path.title}</h1><div className="academy-detail-actions">{(contentSource === "database" || contentSource === "fallback") && <Link className="button button-outline" to={`/academy/${path.slug}/assessment`}>ارزیابی مفهومی مسیر ↗</Link>}{path.slug === "software" && <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT/FARASOO/tree/main/projects/studytrack" target="_blank" rel="noopener noreferrer">پروژهٔ پایانی StudyTrack ↗</a>}{path.slug === "ai" && <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT/FARASOO/tree/main/projects/iris-capstone" target="_blank" rel="noopener noreferrer">آزمایشگاه عملی Iris ↗</a>}{path.slug === "systems" && <a className="button button-outline" href="https://github.com/MRSIAVASSHIRBOT/FARASOO/tree/main/projects/systems-lab" target="_blank" rel="noopener noreferrer">آزمایشگاه آفلاین شبکه ↗</a>}{(contentSource === "database" || contentSource === "fallback") && <Link className="button button-primary" to={`/academy/${path.slug}/practice`}>ورود به آزمایشگاه عملی ↗</Link>}</div><p className="page-lead">{path.overview}</p>{(availableLessonIds.length > 0 || practiceExerciseSources.length > 0 || assessmentQuestionCount > 0) && <section className="academy-progress-panel academy-learning-dashboard" aria-label="نمای کلی پیشرفت یادگیری">
      <div className="academy-progress-heading"><span>نمای کلی یادگیری در این مرورگر</span><span className="academy-dashboard-local-label">ذخیرهٔ محلی</span></div>
      {availableLessonIds.length > 0 && <>
        <div className="academy-progress-heading academy-dashboard-lesson-heading"><span>درس‌های تکمیل‌شده با علامت خودت</span><strong>{learningSnapshot ? `${completedLessons} از ${availableLessonIds.length}` : "—"}</strong></div>
        <div className="academy-progress-track" role="progressbar" aria-label="درصد درس‌های علامت‌گذاری‌شده" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercentage}>
          <span style={{ width: progressPercentage + "%" }} />
        </div>
      </>}
      <div className="academy-learning-signals">
        {practiceExerciseSources.length > 0 && <div className="academy-learning-signal">
          <span>تمرین‌های آغازشده</span>
          <strong>{learningSnapshot ? `${startedExercises} از ${practiceExerciseSources.length}` : "—"}</strong>
          <small>دارای پیش‌نویس یا معیار خودارزیابی</small>
        </div>}
        {assessmentQuestionCount > 0 && <div className="academy-learning-signal">
          <span>آخرین ارزیابی مفهومی</span>
          <strong>{learningSnapshot
            ? (latestAssessment ? `${latestAssessment.percentage.toLocaleString("fa-IR")}٪` : "ثبت نشده")
            : "—"}</strong>
          <small>{!learningSnapshot
            ? "وضعیت ذخیره‌سازی این مرورگر قابل خواندن نیست."
            : latestAssessment
              ? (latestAssessment.passed ? "حد نصاب پیشنهادی کسب شده" : "نیازمند مرور و تلاش دوباره")
              : "هنوز نتیجه‌ای در این مرورگر ذخیره نشده است"}</small>
        </div>}
      </div>
      <p>این خلاصه فقط در همین مرورگر ذخیره می‌شود. تکمیل درس و خودارزیابی تمرین، اظهار خود یادگیرنده‌اند؛ نتیجهٔ آزمون نیز محلی است و گواهی مهارت یا پیشرفت حساب کاربری محسوب نمی‌شود.</p>
    </section>}</header>
    {embeddedCourses[path.slug as keyof typeof embeddedCourses] && <section className="academy-embedded-course" aria-label={embeddedCourses[path.slug as keyof typeof embeddedCourses].title}>
      <div className="academy-embedded-course-heading"><div><span className="eyebrow">INTERACTIVE COURSE / FRASO ACADEMY</span><h2>{embeddedCourses[path.slug as keyof typeof embeddedCourses].title}</h2><p>{embeddedCourses[path.slug as keyof typeof embeddedCourses].description}</p></div><span className="academy-course-isolation-note">اجرای تعاملی در محیط جداگانه و محدودشده</span></div>
      <CourseHtmlFrame className="academy-embedded-course-frame" contentUrl={embeddedCourses[path.slug as keyof typeof embeddedCourses].src} title={embeddedCourses[path.slug as keyof typeof embeddedCourses].title} />
    </section>}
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
    {"legacyCourse" in loaderData && loaderData.legacyCourse && <LegacyAcademyCourseView course={loaderData.legacyCourse} />}
    {(contentSource === "database" || contentSource === "fallback") && <section className="academy-detail-columns">
      <div className="academy-detail-main">
        <div className="academy-detail-section"><span className="eyebrow">CURRICULUM MAP</span><h2>نقشهٔ مسیر</h2>{path.modules.map((module) => <article className="curriculum-module" key={module.id}><div className="curriculum-module-number">{module.title}</div><div><h3>{module.title}</h3><ul>{module.lessons.map((lesson) => <li key={lesson.id}>{lesson.available ? <Link to={`/academy/${path.slug}/${lesson.slug}`}>{lesson.title}</Link> : lesson.title}<span>{lesson.statusLabel}</span></li>)}</ul><p><strong>خروجی ماژول:</strong> {module.outcome}</p></div></article>)}</div>
        <div className="academy-detail-section"><span className="eyebrow">EXPECTED OUTCOMES</span><h2>در پایان چه چیزی یاد می‌گیری؟</h2><ul className="outcome-list">{path.outcomes.map((item) => <li key={item}>{item}</li>)}</ul></div>
      </div>
      <aside className="academy-detail-aside"><div className="curriculum-card"><span className="eyebrow">BEFORE YOU START</span><h3>پیش‌نیازها</h3><ul>{path.prerequisites.map((item) => <li key={item}>{item}</li>)}</ul><div className="curriculum-card-note">{contentSource === "database" ? "این مسیر از محتوای منتشرشدهٔ آکادمی فراسو خوانده می‌شود. درس‌ها کوتاه و مقدماتی‌اند و با تمرین و بازبینی‌های تکمیلی به‌مرور گسترش پیدا می‌کنند." : "این صفحه در حال حاضر از نقشهٔ محتوایی استفاده می‌کند؛ متن درس‌ها پس از اتصال پایگاه محتوای این محیط در دسترس قرار می‌گیرد."}</div><Link className="button button-outline" to="/academy">بازگشت به آکادمی ↗</Link></div></aside>
    </section>}
  </div>;
}
