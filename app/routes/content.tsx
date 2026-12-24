import { Link } from "react-router";
import type { Route } from "./+types/content";
import { curatedArticles } from "../lib/content";
import { createSocialMetadata } from "../lib/seo";

const title = "مرکز محتوا | فراسو";
const description = "درگاه یکپارچهٔ خبرها، دانش‌نامه، پژوهش، دوره‌ها و پروژه‌های منتشرشدهٔ فراسو.";

export const meta: Route.MetaFunction = ({ location }) => [
  { title },
  { name: "description", content: description },
  ...createSocialMetadata(title, description, location.pathname),
];

const destinations = [
  { href: "/news", eyebrow: "NEWS & EDITORIAL", title: "خبر و مقاله", description: "خبرهای فناوری و تحلیل‌هایی که در تحریریهٔ فراسو منتشر شده‌اند.", action: "خواندن خبرها" },
  { href: "/knowledge", eyebrow: "KNOWLEDGE BASE", title: "دانش‌نامه", description: "راهنماها و یادداشت‌های ساختاریافته برای مرور و یادگیری مفاهیم.", action: "جست‌وجو در دانش‌نامه" },
  { href: "/research", eyebrow: "RESEARCH", title: "پژوهش", description: "پرسش‌های پژوهشی، روش ارزیابی، شواهد و محدودیت‌های فنی.", action: "مشاهدهٔ پژوهش‌ها" },
  { href: "/academy", eyebrow: "LEARNING", title: "آکادمی", description: "دوره‌ها، درس‌ها، تمرین‌ها و ارزیابی‌های مرحله‌ای.", action: "ورود به آکادمی" },
  { href: "/projects", eyebrow: "PROJECTS", title: "پروژه‌ها", description: "چهار محصول اصلی اکوسیستم با پیوند مستقیم به مخازن عمومی.", action: "بررسی پروژه‌ها" },
];

export default function ContentHub() {
  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">CONTENT / PUBLIC LIBRARY</span>
      <h1>دانش را پیدا کن؛<br /><em>به ساختن برسان.</em></h1>
      <p className="page-lead">{description} این مرکز، مسیرهای واقعی و در دسترس سایت را یک‌جا جمع می‌کند؛ پیش‌نویس‌ها یا محتوای منتشرنشده در این صفحه نمایش داده نمی‌شوند.</p>
    </section>

    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">EXPLORE BY PURPOSE</span><h2>از کجا <em>شروع کنیم؟</em></h2></div></div>
      <div className="path-grid">
        {destinations.map((item) => <article className="path-card" key={item.href}>
          <span className="card-overline">{item.eyebrow}</span>
          <h3>{item.title}</h3>
          <p>{item.description}</p>
          <Link className="text-link" to={item.href}>{item.action} <ArrowIcon /></Link>
        </article>)}
      </div>
    </section>

    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">CURATED EDITORIAL</span><h2>مطالب منتخب <em>فراسو</em></h2></div><Link className="text-link" to="/news">همهٔ خبرها <ArrowIcon /></Link></div>
      {curatedArticles.length ? <div className="path-grid">
        {curatedArticles.map((article) => <article className="path-card" key={article.slug}>
          <span className="card-overline">{article.category} · {article.readTime}</span>
          <h3>{article.title}</h3>
          <p>{article.excerpt}</p>
          <Link className="text-link" to={"/news/" + article.slug}>مطالعهٔ مطلب <ArrowIcon /></Link>
        </article>)}
      </div> : <p className="card-meta">در حال حاضر مطلب منتخب مستقلی ثبت نشده است؛ از مسیرهای بالا استفاده کن.</p>}
    </section>

    <section className="about-statement">
      <span className="eyebrow">EDITORIAL INTEGRITY</span>
      <h2>فقط چیزی را منتشر می‌کنیم که منبع و وضعیتش روشن باشد.</h2>
      <p>کتابخانهٔ محتوای قدیمی در حال حاضر رکورد منتشرشده‌ای در منبع دادهٔ خودش ندارد. برای جلوگیری از نمایش فهرست ساختگی، این صفحه به محتوای واقعی و مسیرهای بومی فراسو متکی است. انتشار مطلب جدید از این صفحه انجام نمی‌شود.</p>
      <div className="closing-actions">
        <Link to="/contact" className="button button-outline">ارتباط و پیشنهاد محتوا</Link>
        <Link to="/about" className="button button-primary">دربارهٔ فراسو <ArrowIcon /></Link>
      </div>
    </section>
  </div>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>;
}
