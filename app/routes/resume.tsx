import { Link } from "react-router";
import type { Route } from "./+types/resume";
import { createSocialMetadata } from "../lib/seo";

const pageTitle = "رزومه و مسیر حرفه‌ای | فراسو";
const pageDescription = "معرفی، مسیر یادگیری و حوزه‌های تمرکز در فراسو؛ همراه با پروژه‌ها، مهارت‌های در حال توسعه و برنامهٔ رشد فنی.";
export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle },
  { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];

const focusAreas = [
  ["01", "مهندسی نرم‌افزار", "حل مسئله، طراحی ساختار، کدنویسی قابل‌نگهداری و آزمون نرم‌افزار."],
  ["02", "هوش مصنوعی", "مبانی ریاضی و داده، مدل‌های هوشمند و طراحی عامل‌های نرم‌افزاری."],
  ["03", "سیستم و شبکه", "Linux، شبکه، زیرساخت وب و اصول امنیت در توسعهٔ مسئولانه."],
];

export default function Resume() {
  return <div className="page-wrap">
    <section className="page-hero resume-hero"><span className="eyebrow">PROFILE / PROFESSIONAL JOURNEY</span><h1>مسیر من،<br /><em>در حال ساخته‌شدن.</em></h1><p className="page-lead">علاقه‌مند به مهندسی نرم‌افزار و هوش مصنوعی؛ با تمرکز بر یادگیری پایه‌ای، ساخت پروژه‌های واقعی و تبدیل ایده به محصول قابل‌استفاده.</p><div className="resume-meta"><span>SOFTWARE ENGINEERING</span><span>AI & SYSTEMS</span><span>PROJECT-BASED LEARNING</span></div></section>
    <section className="resume-layout">
      <aside className="resume-sidebar"><div className="profile-monogram" aria-hidden="true"><svg className="profile-symbol" viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" /><circle cx="50" cy="50" r="9" /><circle cx="22" cy="25" r="6" /><circle cx="78" cy="25" r="6" /><circle cx="22" cy="75" r="6" /><circle cx="78" cy="75" r="6" /><path d="M28 29 44 44m28-15L56 44M28 71l16-15m28 15L56 56" /></svg></div><span className="eyebrow">CURRENT FOCUS</span><h2>یادگیری دقیق؛ ساختن مسئولانه.</h2><p>این صفحه نسخهٔ عمومی رزومه است. اطلاعات تماس، مدارک و جزئیات شخصی فقط پس از بازبینی و تأیید نهایی اضافه می‌شوند.</p><Link to="/about" className="text-link">دربارهٔ رویکرد فراسو <span>↗</span></Link></aside>
      <div className="resume-main">
        <section className="resume-block"><div className="resume-block-heading"><span className="eyebrow">01 / PROFILE</span><h2>معرفی کوتاه</h2></div><p className="resume-body">مسیر حرفه‌ای در اینجا به‌عنوان فرایندی مستمر ثبت می‌شود: یادگیری مفاهیم، تمرین، ساخت نمونهٔ کاربردی، دریافت بازخورد و بهبود. هدف، نمایش ادعاهای بزرگ نیست؛ هدف ارائهٔ شواهد واقعی از آن چیزی است که ساخته و آموخته شده است.</p></section>
        <section className="resume-block"><div className="resume-block-heading"><span className="eyebrow">02 / FOCUS AREAS</span><h2>حوزه‌های تمرکز</h2></div><div className="focus-list">{focusAreas.map(([number, title, detail]) => <article className="focus-item" key={number}><span>{number}</span><div><h3>{title}</h3><p>{detail}</p></div></article>)}</div></section>
        <section className="resume-block"><div className="resume-block-heading"><span className="eyebrow">03 / PRINCIPLES</span><h2>اصول کاری</h2></div><div className="principle-chips">{["دقت و راستی‌آزمایی", "امنیت و حریم خصوصی", "یادگیری مستمر", "تفکر انتقادی", "مستندسازی", "ساخت محصول مفید"].map((item) => <span key={item}>{item}</span>)}</div></section>
        <section className="resume-block resume-block-last"><div className="resume-block-heading"><span className="eyebrow">04 / NEXT</span><h2>قدم بعدی</h2></div><p className="resume-body">این بخش با تکمیل پروژه‌ها، تمرین‌ها و خروجی‌های قابل‌مشاهده به‌روزرسانی می‌شود. هیچ مهارت یا تجربه‌ای بدون نمونه‌کار یا شواهد روشن به‌عنوان تخصص قطعی معرفی نخواهد شد.</p><Link to="/academy" className="button button-outline">مشاهدهٔ مسیرهای یادگیری <span>↗</span></Link></section>
      </div>
    </section>
  </div>;
}
