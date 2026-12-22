import { Link } from "react-router";
import type { Route } from "./+types/home";
import { cloudflareContext } from "../lib/cloudflare-context";
import { listPublishedCourses } from "../lib/academy-repository";
import { learningPaths, projectShowcase } from "../lib/content";
import { createSocialMetadata } from "../lib/seo";

export async function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const courses = env.DB ? await listPublishedCourses(env.DB) : null;
  return { courses };
}

export const meta: Route.MetaFunction = ({ location }) => {
  const title = "فراسو | آموزش برنامه‌نویسی، هوش مصنوعی و مهندسی نرم‌افزار";
  const description = "مسیرهای آموزشی فارسی در برنامه‌نویسی، هوش مصنوعی، Linux و شبکه؛ همراه با سرفصل‌ها، تمرین‌ها و پروژه‌های مرحله‌ای.";
  return [
    { title: "فراسو | آموزش برنامه‌نویسی و هوش مصنوعی" },
    { name: "description", content: description },
    ...createSocialMetadata(title, description, location.pathname),
  ];
};

export default function Home({ loaderData }: Route.ComponentProps) {
  const accentBySlug: Record<string, string> = {
    software: "path-cyan",
    ai: "path-violet",
    systems: "path-amber",
  };
  const paths = loaderData.courses === null
    ? learningPaths.map((path) => ({ ...path, slug: path.id }))
    : loaderData.courses.map((course) => ({
        ...course,
        accent: accentBySlug[course.slug] ?? "path-cyan",
      }));

  return <>
    <section className="hero-section">
      <div className="hero-copy">
        <div className="hero-kicker"><span className="status-pulse" /><span>آموزش فارسی، تمرین و تجربهٔ مهندسی</span><span className="kicker-line" /><span className="kicker-en">LEARN / BUILD / SHARE</span></div>
        <h1>دانش را<br /><em>به توانایی</em><br />تبدیل کن.</h1>
        <p className="hero-description">فراسو فضایی فارسی برای یادگیری برنامه‌نویسی، هوش مصنوعی و مهندسی سیستم‌هاست؛ با مسیرهای مرحله‌ای، تمرین و پروژه‌هایی که می‌توانی قدم‌به‌قدم دنبال کنی.</p>
        <div className="hero-actions"><Link to="/academy" className="button button-primary">مشاهدهٔ مسیرهای آموزشی <ArrowIcon /></Link><Link to="/about" prefetch="render" className="button button-quiet">آشنایی با فراسو <span>↖</span></Link></div>
        <div className="hero-footnote"><span>01 / LEARN</span><span>02 / PRACTICE</span><span>03 / BUILD</span></div>
      </div>
      <div className="hero-art" role="img" aria-label="نمای گرافیکی انتزاعی فراسو">
        <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
        <div className="orbit-core"><svg className="core-symbol" viewBox="0 0 120 120" aria-hidden="true"><circle className="core-symbol-ring" cx="60" cy="60" r="43" /><path className="core-symbol-diamond" d="M60 18 102 60 60 102 18 60Z" /><circle className="core-symbol-center" cx="60" cy="60" r="9" /></svg><span className="core-caption">BEYOND THE HORIZON</span></div>
        <div className="art-note art-note-top"><span className="note-dot" /><span>IDEAS IN MOTION</span></div>
        <div className="art-note art-note-bottom"><strong>∞</strong><span>کنجکاوی، بدون توقف</span></div>
        <div className="art-coordinate">THINK / BUILD / SHARE</div><div className="art-grid" />
      </div>
    </section>
    <section className="intro-strip">
      <div className="intro-label"><span className="eyebrow">THE BIG PICTURE</span><span className="intro-index">01 — 04</span></div>
      <p>مسیرها از مفاهیم پایه آغاز می‌شوند و با تمرین، بازبینی و پروژه ادامه پیدا می‌کنند. هدف فقط تمام‌کردن درس نیست؛ هدف فهمیدن چرایی هر ابزار و توانایی استفادهٔ درست از آن است.</p>
      <span className="intro-symbol">↙</span>
    </section>
    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">LEARNING PATHS</span><h2>مسیرهایی برای <em>رشد واقعی</em></h2></div><Link to="/academy" className="text-link">همهٔ مسیرها <ArrowIcon /></Link></div>
      <div className="path-grid">
        {paths.map((path, index) => <Link to={`/academy/${path.slug}`} className={`path-card ${path.accent}`} key={path.id} aria-label={`مشاهدهٔ مسیر ${path.title}`}>
          <div className="path-card-top"><span className="path-number">0{index + 1}</span><span className="path-arrow">↗</span></div>
          <div><span className="card-overline">{path.level}</span><h3>{path.title}</h3><p>{path.description}</p></div>
          <div className="path-card-bottom"><span>{path.lessons} درس در سرفصل</span><span>مشاهدهٔ سرفصل</span></div>
        </Link>)}
        <a href="/kali-linux" className="path-card path-amber" aria-label="ورود به دورهٔ کالی لینوکس و امنیت دفاعی">
        <div className="path-card-top"><span className="path-number">04</span><span className="path-arrow">↗</span></div>
        <div><span className="card-overline">امنیت دفاعی · دورهٔ مستقل</span><h3>کالی لینوکس و امنیت دفاعی</h3><p>آموزش مرحله‌ای با تمرکز بر شناخت سیستم، ارزیابی مجاز، امن‌سازی و گزارش‌نویسی.</p></div>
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
      <div className="project-list">{projectShowcase.map((project) => <article className="project-row" key={project.number}><span className="project-index">{project.number}</span><div className="project-main"><h3>{project.title}</h3><p>{project.description}</p></div><span className="project-tag">{project.tag}</span></article>)}</div>
    </section>
    <section className="closing-banner"><div><span className="eyebrow">YOUR NEXT STEP STARTS HERE</span><h2>یک مسیر تازه، <em>یک شروع دقیق.</em></h2><p>از یک درس کوچک شروع کن؛ با تمرین و پروژه ادامه بده.</p></div><div className="closing-actions"><Link to="/academy" className="button button-primary">شروع از آکادمی <ArrowIcon /></Link><Link to="/telegram" className="button button-outline">گفت‌وگو با ربات تلگرام ↗</Link></div><svg className="closing-watermark-art" viewBox="0 0 360 260" aria-hidden="true"><circle cx="180" cy="130" r="88" /><circle cx="180" cy="130" r="116" /><path d="M32 130h296M180 0v260M78 38l204 184M282 38 78 222" /></svg></section>
  </>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>;
}
