import { Link } from "react-router";
import type { Route } from "./+types/academy";
import { learningPaths } from "../lib/content";

export const meta: Route.MetaFunction = () => [
  { title: "آکادمی | فراسو" },
  { name: "description", content: "مسیرهای یادگیری پروژه‌محور در نرم‌افزار، هوش مصنوعی و سیستم‌ها." },
];

export default function Academy() {
  return <div className="page-wrap">
    <section className="page-hero academy-hero"><span className="eyebrow">FRASO ACADEMY / LEARN BY BUILDING</span><h1>یادگیری را<br /><em>به مهارت تبدیل کن.</em></h1><p className="page-lead">آکادمی فراسو برای یادگیری مرحله‌به‌مرحله طراحی شده است؛ هر مسیر از پیش‌نیازها شروع می‌شود و به تمرین، پروژه و بازبینی می‌رسد.</p><div className="academy-callout"><span className="callout-number">A / 01</span><span>اول فهمیدن، بعد تمرین، سپس ساختن.</span><span className="callout-arrow">↙</span></div></section>
    <section className="content-section academy-section"><div className="section-topline"><div><span className="eyebrow">CURRICULUM</span><h2>مسیرهای <em>یادگیری</em></h2></div><span className="section-count">03 مسیر پیشنهادی</span></div>
      <div className="academy-path-list">{learningPaths.map((path, index) => <article className={`academy-path ${path.accent}`} key={path.id}><div className="academy-path-index"><span>0{index + 1}</span><small>PATH</small></div><div className="academy-path-content"><div className="academy-path-tags"><span>{path.level}</span><span>مسیر مرحله‌ای</span></div><h3>{path.title}</h3><p>{path.description}</p></div><div className="academy-path-meta"><strong>{String(path.lessons).padStart(2, "0")}</strong><span>درس پیشنهادی</span><Link to="/workspace" aria-label={`آماده‌سازی یادداشت برای ${path.title}`}>↗</Link></div></article>)}</div>
    </section>
    <section className="learning-method"><span className="eyebrow">THE LEARNING LOOP</span><h2>چرخهٔ یادگیری <em>فراسو</em></h2><div className="method-steps"><div><b>01</b><strong>مفهوم</strong><span>درک ایدهٔ اصلی</span></div><i>←</i><div><b>02</b><strong>تمرین</strong><span>حل مسئلهٔ کوچک</span></div><i>←</i><div><b>03</b><strong>پروژه</strong><span>ساخت خروجی واقعی</span></div><i>←</i><div><b>04</b><strong>بازبینی</strong><span>اصلاح و مستندسازی</span></div></div></section>
    <section className="academy-note"><span className="note-icon">✳</span><div><h3>محتوا باید کیفیت داشته باشد، نه فقط تعداد.</h3><p>این نسخه ساختار آکادمی را آماده کرده است. درس‌ها، آزمون‌ها، ویدئوها و ثبت پیشرفت باید در فاز محتوایی و پس از تعریف منبع معتبر هر درس تکمیل شوند.</p></div></section>
  </div>;
}
