import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/home";
import { cloudflareContext } from "../lib/cloudflare-context";
import { listPublishedCourses, listPublishedLessonPaths } from "../lib/academy-repository";
import { loadLastLessonVisit } from "../lib/learning-journey";
import type { LastLessonVisit } from "../lib/learning-journey";
import { learningPaths, projectShowcase } from "../lib/content";
import { createSocialMetadata } from "../lib/seo";

export async function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const [courses, publishedLessonPaths] = env.DB
    ? await Promise.all([
        listPublishedCourses(env.DB),
        listPublishedLessonPaths(env.DB),
      ])
    : [null, []] as const;
  return { courses, publishedLessonPaths };
}

export const meta: Route.MetaFunction = ({ location }) => {
  const title = "فراسو | آموزش برنامه‌نویسی، هوش مصنوعی و مهندسی نرم‌افزار";
  const description = "مسیرهای آموزشی فارسی در برنامه‌نویسی، هوش مصنوعی، Linux و شبکه؛ همراه با سرفصل‌ها، تمرین‌ها و پروژه‌های مرحله‌ای.";
  return [
    { title },
    { name: "description", content: description },
    ...createSocialMetadata(title, description, location.pathname),
  ];
};

export default function Home({ loaderData }: Route.ComponentProps) {
  const [lastLessonVisit, setLastLessonVisit] = useState<LastLessonVisit | null>(null);
  const [journeyReady, setJourneyReady] = useState(false);

  useEffect(() => {
    try {
      setLastLessonVisit(
        loadLastLessonVisit(window.localStorage, loaderData.publishedLessonPaths),
      );
    } catch {
      setLastLessonVisit(null);
    } finally {
      setJourneyReady(true);
    }
  }, [loaderData.publishedLessonPaths]);

  const paths = loaderData.courses === null
    ? learningPaths.map((path) => ({ ...path, slug: path.id }))
    : loaderData.courses.map((course) => ({ ...course }));

  return <>
    <section className="hero-section">
      <div className="hero-copy">
        <div className="hero-kicker"><span className="status-pulse" /><span>آموزش فارسی، تمرین و تجربهٔ مهندسی</span><span className="kicker-line" /><span className="kicker-en">EST. 2026</span></div>
        <h1>دانش را<br /><em>به توانایی</em><br />تبدیل کن.</h1>
        <p className="hero-description">فراسو فضایی فارسی برای یادگیری برنامه‌نویسی، هوش مصنوعی و مهندسی سیستم‌هاست؛ با مسیرهای مرحله‌ای، تمرین و پروژه‌هایی که می‌توانی قدم‌به‌قدم دنبال کنی.</p>
        <div className="hero-actions"><Link to="/academy" className="button button-primary">مشاهدهٔ مسیرهای آموزشی <ArrowIcon /></Link><Link to="/about" prefetch="intent" className="button button-quiet">آشنایی با فراسو <span>↖</span></Link></div>
        <div className="hero-footnote"><span>01 / LEARN</span><span>02 / PRACTICE</span><span>03 / BUILD</span></div>
      </div>
      <div className="hero-art" role="img" aria-label="نماد مینیمال افق در فراسو">
        <div className="hero-art-topline">
          <span>FRASO / FIELD NOTES</span>
          <span>01 — 03</span>
        </div>
        <svg className="hero-art-symbol" viewBox="0 0 480 270" aria-hidden="true">
          <path className="horizon-line" d="M54 196H426" />
          <path className="horizon-arc" d="M132 196a108 108 0 0 1 216 0" />
          <circle className="horizon-sun" cx="240" cy="196" r="43" />
          <path className="horizon-cut" d="M164 196H316" />
          <path className="horizon-ray" d="M240 36V74M107 93l25 20M373 93l-25 20" />
        </svg>
        <div className="hero-art-bottomline">
          <span><b>01</b> یادگیری</span>
          <span><b>02</b> ساختن</span>
          <span><b>03</b> اثرگذاری</span>
        </div>
      </div>
    </section>
    <section className="intro-strip">
      <div className="intro-label"><span className="eyebrow">THE BIG PICTURE</span><span className="intro-index">01 — 04</span></div>
      <p>مسیرها از مفاهیم پایه آغاز می‌شوند و با تمرین، بازبینی و پروژه ادامه پیدا می‌کنند. هدف فقط تمام‌کردن درس نیست؛ هدف فهمیدن چرایی هر ابزار و توانایی استفادهٔ درست از آن است.</p>
      <span className="intro-symbol">↙</span>
    </section>
    <section className="learning-journey-section" aria-labelledby="learning-journey-title">
      <div className="learning-journey-panel">
        <div className="learning-journey-copy">
          <span className="eyebrow">YOUR NEXT STEP / LEARNING JOURNEY</span>
          <h2 id="learning-journey-title">
            {journeyReady && lastLessonVisit
              ? "یادگیری را از همان‌جا ادامه بده."
              : "اولین قدم را خودت انتخاب کن."}
          </h2>
          <p>
            {journeyReady && lastLessonVisit
              ? "آخرین درسی که در این مرورگر باز کرده‌ای آمادهٔ ادامه است."
              : "یک مسیر متناسب با علاقه و سطح فعلی‌ات انتخاب کن؛ لازم نیست از قبل حساب کاربری بسازی."}
          </p>
          {journeyReady && lastLessonVisit && (
            <div className="learning-journey-last-visit" aria-live="polite">
              <span>{lastLessonVisit.courseTitle}</span>
              <strong>{lastLessonVisit.lessonTitle}</strong>
            </div>
          )}
        </div>
        <div className="learning-journey-actions">
          <Link
            to={journeyReady && lastLessonVisit
              ? `/academy/${lastLessonVisit.courseSlug}/${lastLessonVisit.lessonSlug}`
              : "/academy"}
            className="button button-primary"
          >
            {journeyReady && lastLessonVisit ? "ادامهٔ آخرین درس" : "انتخاب مسیر یادگیری"}
            <ArrowIcon />
          </Link>
          <span>نشانگر ادامهٔ یادگیری فقط در همین مرورگر ذخیره می‌شود.</span>
        </div>
      </div>
    </section>
    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">LEARNING PATHS</span><h2>مسیرهایی برای <em>رشد واقعی</em></h2></div><Link to="/academy" className="text-link">همهٔ مسیرها <ArrowIcon /></Link></div>
      <div className="path-grid">
        {paths.map((path, index) => <Link to={`/academy/${path.slug}`} className="path-card" key={path.id} aria-label={`مشاهدهٔ مسیر ${path.title}`}>
          <div className="path-card-top"><span className="path-number">0{index + 1}</span><span className="path-arrow">↗</span></div>
          <div><span className="card-overline">{path.level}</span><h3>{path.title}</h3><p>{path.description}</p></div>
          <div className="path-card-bottom"><span>{path.lessons} درس در سرفصل</span><span>مشاهدهٔ سرفصل</span></div>
        </Link>)}
        <a href="/kali-linux" className="path-card" aria-label="ورود به دورهٔ کالی لینوکس و امنیت دفاعی">
        <div className="path-card-top"><span className="path-number">04</span><span className="path-arrow">↗</span></div>
        <div><span className="card-overline">امنیت دفاعی · دورهٔ مستقل</span><h3>کالی لینوکس و امنیت دفاعی</h3><p>آموزش مرحله‌ای با تمرکز بر شناخت سیستم، ارزیابی مجاز، سخت‌سازی و گزارش‌نویسی.</p></div>
        <div className="path-card-bottom"><span>۸ فصل · ۴۳ درس</span><span>مشاهدهٔ سرفصل ↗</span></div>
        </a>
      </div>
    </section>
    <section className="split-feature">
      <div className="split-visual"><div className="visual-topline"><span>FIELD NOTES / 001</span><span>BUILD LOG</span></div><div className="visual-stack"><span className="stack-line stack-line-one" /><span className="stack-line stack-line-two" /><span className="stack-line stack-line-three" /><span className="stack-orb" /><span className="stack-caption">FROM CONCEPT<br />TO CREATION</span></div><div className="visual-bottomline"><span>THINK CLEAR</span><span>MAKE USEFUL</span></div></div>
      <div className="split-copy"><span className="eyebrow">LOCAL WORKSPACE</span><h2>ایده‌ها را<br />در یک دفتر <em>سامان بده.</em></h2><p>فضای کار فعلی یک دفتر یادداشت محلی است: یادداشت‌ها در مرورگر و دستگاه خودت ذخیره می‌شوند و می‌توانی آن‌ها را جست‌وجو و پشتیبان‌گیری کنی. حساب ابری و گفت‌وگوی هوش مصنوعی هنوز فعال نیستند.</p><Link to="/workspace" className="button button-outline">ورود به دفتر کار <ArrowIcon /></Link></div>
    </section>
    <section className="content-section projects-section">
      <div className="section-topline"><div><span className="eyebrow">FOCUS AREAS</span><h2>حوزه‌های <em>تمرکز</em></h2></div><Link to="/about" className="text-link">دربارهٔ رویکرد فراسو <ArrowIcon /></Link></div>
      <div className="project-list">{projectShowcase.map((project) => <article className="project-row" key={project.number}><span className="project-index">{project.number}</span><div className="project-main"><h3>{project.title}</h3><p>{project.description}</p></div><span className="project-tag">{project.tag}</span><a className="project-arrow" href={project.repository} target="_blank" rel="noopener noreferrer" aria-label={`مخزن GitHub پروژهٔ ${project.title}`}>↗</a></article>)}</div>
    </section>
    <section className="closing-banner"><div><span className="eyebrow">YOUR NEXT STEP STARTS HERE</span><h2>یک مسیر تازه، <em>یک شروع دقیق.</em></h2><p>از یک درس کوچک شروع کن؛ به یک پروژهٔ واقعی برس.</p></div><div className="closing-actions"><Link to="/academy" className="button button-primary">کشف آکادمی <ArrowIcon /></Link><Link to="/telegram" className="button button-outline">گفت‌وگو با ربات تلگرام ↗</Link><a href="/mr-siavash-ai/projects.html" className="button button-outline">مشاهدهٔ چهار پروژهٔ اکوسیستم ↗</a></div><svg className="closing-watermark-art" viewBox="0 0 360 260" aria-hidden="true"><circle cx="180" cy="130" r="88" /><circle cx="180" cy="130" r="116" /><path d="M32 130h296M180 0v260M78 38l204 184M282 38 78 222" /></svg></section>
  </>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>;
}
