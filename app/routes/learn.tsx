import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/learn";
import { createSocialMetadata } from "../lib/seo";
import { LEGACY_CHECKLIST_LESSON_IDS, type LegacyChecklistTrackId } from "../lib/legacy-learning-progress";

type TrackId = LegacyChecklistTrackId;
type Lesson = { id: string; title: string; description: string };
type Track = { id: TrackId; level: string; title: string; description: string; prerequisites: string; duration: string; lessons: Lesson[]; href: string; action: string };

const tracks: Track[] = [
  { id: "python", level: "مقدماتی", title: "پایتون از صفر", description: "یادگیری مبانی زبان پایتون و ساخت برنامه‌های کوچک و قابل آزمایش.", prerequisites: "ندارد", duration: "۶ تا ۸ هفته", href: "/academy/python", action: "ورود به دورهٔ Python از صفر", lessons: [
    {id:"setup",title:"آشنایی با برنامه‌نویسی و اجرای پایتون",description:"مفسر، ویرایشگر و نخستین برنامه"},
    {id:"data",title:"متغیرها و نوع داده",description:"رشته، عدد، بولی و ورودی و خروجی"},
    {id:"conditions",title:"شرط‌ها و تصمیم‌گیری",description:"استفاده از if، elif و else"},
    {id:"loops",title:"حلقه‌ها و تکرار",description:"تمرین for و while"},
    {id:"functions",title:"توابع و ساختاردهی کد",description:"پارامتر، مقدار بازگشتی و تقسیم مسئله"},
    {id:"project",title:"پروژهٔ پایانی کوچک",description:"ساخت برنامهٔ متنی با ورودی، شرط و تابع"}
  ]},
  { id: "web", level: "مقدماتی", title: "طراحی و توسعهٔ وب", description: "ساخت صفحات وب با فناوری‌های پایه و بدون نیاز به فریم‌ورک.", prerequisites: "آشنایی با رایانه", duration: "۴ تا ۶ هفته", href: "/academy/html", action: "مشاهدهٔ مسیر HTML و CSS", lessons: [
    {id:"html",title:"ساختار HTML",description:"عنصرها، پیوندها، فرم‌ها و ساختار معنایی"},
    {id:"css",title:"مبانی CSS",description:"رنگ، تایپوگرافی، فاصله‌گذاری و مدل جعبه‌ای"},
    {id:"layout",title:"چیدمان واکنش‌گرا",description:"Flexbox، Grid و طراحی برای موبایل"},
    {id:"js",title:"مبانی JavaScript",description:"متغیر، تابع، رویداد و DOM"},
    {id:"a11y",title:"دسترس‌پذیری و کیفیت",description:"صفحه‌کلید، کنتراست و HTML معنایی"},
    {id:"site",title:"ساخت و انتشار وب‌سایت",description:"آزمایش و انتشار یک وب‌سایت چندصفحه‌ای"}
  ]},
  { id: "security-ai", level: "مقدماتی تا متوسط", title: "امنیت دفاعی و هوش مصنوعی", description: "شناخت امنیت دیجیتال و مبانی هوش مصنوعی با تمرکز بر محافظت و استفاده مسئولانه.", prerequisites: "آشنایی مقدماتی با رایانه", duration: "۸ تا ۱۰ هفته", href: "/cybersecurity", action: "مشاهدهٔ مسیر امنیت دفاعی", lessons: [
    {id:"basics",title:"مبانی امنیت دیجیتال",description:"محرمانگی، یکپارچگی، دسترس‌پذیری و مدل تهدید"},
    {id:"accounts",title:"امنیت حساب و حریم خصوصی",description:"رمز منحصربه‌فرد و احراز هویت چندمرحله‌ای"},
    {id:"network",title:"مبانی شبکه و وب",description:"DNS، HTTP، HTTPS و ارتباطات پایه"},
    {id:"defense",title:"تفکر دفاعی و ارزیابی ریسک",description:"شناخت ضعف‌ها در محیط آزمایشگاهی مجاز"},
    {id:"ai",title:"مبانی هوش مصنوعی",description:"داده، مدل، آموزش و ارزیابی"},
    {id:"project",title:"پروژهٔ کوچک و مستندسازی",description:"ساخت ابزار آموزشی یا دفاعی و توضیح محدودیت‌ها"}
  ]}
];

const pageTitle = "مسیرهای یادگیری | فراسو";
const pageDescription = "مسیرهای مرحله‌به‌مرحله برای یادگیری Python، توسعهٔ وب، امنیت دفاعی و هوش مصنوعی؛ با ذخیرهٔ پیشرفت محلی در مرورگر.";
export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle }, { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];

function readLegacyProgress(track: TrackId): string[] {
  try {
    const raw = window.localStorage.getItem("mrsiavash-progress-" + track);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const validIds = new Set<string>(LEGACY_CHECKLIST_LESSON_IDS[track]);
    return parsed.filter((value): value is string => typeof value === "string" && validIds.has(value));
  } catch { return []; }
}

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "/page-content.css" },
];

export default function Learn() {
  const [completed, setCompleted] = useState<Record<TrackId, string[]>>({python:[],web:[],"security-ai":[]});
  const completedRef = useRef(completed);
  const [ready, setReady] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    const restored: Record<TrackId, string[]> = {
      python: readLegacyProgress("python"),
      web: readLegacyProgress("web"),
      "security-ai": readLegacyProgress("security-ai"),
    };
    completedRef.current = restored;
    setCompleted(restored);
    setReady(true);
  }, []);

  function toggleLesson(track: TrackId, lessonId: string, checked: boolean) {
    const current = completedRef.current[track];
    const next = checked ? [...new Set([...current, lessonId])] : current.filter((value) => value !== lessonId);
    const nextState = {...completedRef.current,[track]:next};
    completedRef.current = nextState;
    setCompleted(nextState);
    try {
      window.localStorage.setItem("mrsiavash-progress-" + track, JSON.stringify(next));
      setSaveMessage("پیشرفت در همین مرورگر ذخیره شد.");
    } catch {
      setSaveMessage("ذخیره‌سازی مرورگر در دسترس نیست؛ پیشرفت تا زمان بسته‌شدن صفحه در همین نشست نمایش داده می‌شود.");
    }
  }

  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">LEARNING PATHS / PERSONAL PROGRESS</span>
      <h1>مسیرهای <em>یادگیری.</em></h1>
      <p className="page-lead">{pageDescription} علامت‌زدن هر مرحله ثبت شخصی توست، نه ارزیابی یا گواهی مهارت.</p>
      <div className="closing-actions"><Link to="/academy" className="button button-primary">ورود به آکادمی <ArrowIcon /></Link><Link to="/projects" className="button button-outline">پروژه‌های اکوسیستم <ArrowIcon /></Link></div>
    </section>
    <section className="content-section learn-track-list">
      <div className="section-topline"><div><span className="eyebrow">PERSONAL CHECKLISTS</span><h2>چک‌لیست‌های <em>پیشرفت</em></h2></div></div>
      {tracks.map((track) => {
        const done = completed[track.id].length;
        const percent = track.lessons.length ? Math.round(done / track.lessons.length * 100) : 0;
        return <article className="about-statement learn-track-card" key={track.id}>
          <div className="learn-track-heading"><div><span className="card-overline">{track.level}</span><h3>{track.title}</h3><p>{track.description}</p><small>پیش‌نیاز: {track.prerequisites} · زمان تقریبی: {track.duration}</small></div>
            <div className="learn-track-progress"><strong>{ready ? percent.toLocaleString("fa-IR") + "٪" : "—"}</strong><span>{ready ? done.toLocaleString("fa-IR") + " از " + track.lessons.length.toLocaleString("fa-IR") + " مرحله" : "در حال بازیابی"}</span><div className="learn-progress-track" role="progressbar" aria-label={"پیشرفت مسیر " + track.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{width:percent + "%"}} /></div></div>
          </div>
          <ol className="learn-lesson-list">{track.lessons.map((lesson) => <li key={lesson.id}>
            <label><input type="checkbox" checked={completed[track.id].includes(lesson.id)} disabled={!ready} onChange={(event) => toggleLesson(track.id,lesson.id,event.target.checked)} /><span><strong>{lesson.title}</strong><small>{lesson.description}</small></span></label>
          </li>)}</ol>
          <Link className="text-link" to={track.href}>{track.action} <ArrowIcon /></Link>
        </article>;
      })}
    </section>
    <section className="content-section">
      <article className="about-statement"><span className="eyebrow">ADDITIONAL COURSE</span><h2>کالی لینوکس و امنیت دفاعی</h2><p>دوره‌ای مستقل برای شناخت Linux، شبکه و امنیت دفاعی؛ تمرین‌ها باید در محیط شخصی و مجاز انجام شوند.</p><a className="text-link" href="/kali-linux">ورود به دورهٔ کالی لینوکس ↗</a></article>
      <p className="card-meta" role="status" aria-live="polite">{saveMessage || "پیشرفت چک‌لیست‌ها در حافظهٔ محلی همین مرورگر نگهداری می‌شود؛ انتقال دستگاه به دستگاه را پشتیبانی نمی‌کند."}</p>
    </section>
  </div>;
}
function ArrowIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>;
}
