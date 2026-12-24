import type { Route } from "./+types/research";
import { createSocialMetadata } from "../lib/seo";

const pageTitle = "پژوهش و یادداشت‌های فنی | فراسو";
const pageDescription = "دفتر ثبت پرسش‌های فنی، منابع، فرضیه‌ها و روش بررسی؛ با تفکیک روشن ایده، آزمایش و نتیجه.";
const method = [
  ["01", "پرسش", "چه چیزی را نمی‌دانیم؟"], ["02", "منبع", "چه چیزی قبلاً منتشر شده؟"],
  ["03", "فرضیه", "چه توضیحی قابل آزمون است؟"], ["04", "روش", "چه چیزی را ثابت نگه می‌داریم؟"],
  ["05", "شواهد", "چه داده‌ای واقعاً جمع شد؟"], ["06", "بازبینی", "محدودیت و تکرارپذیری چیست؟"],
];
const questions = [
  { id: "RQ-01", title: "چه زمانی استنادِ یک پاسخ واقعاً از ادعای آن پشتیبانی می‌کند؟", scope: "پرسش، قطعهٔ بازیابی‌شده، ادعای پاسخ و مرجع متن", evidence: "مجموعهٔ ثابت پرسش–منبع و بازبینی مستقلِ پشتیبانی هر ادعا", next: "تعریف معیار داوری و ساخت نمونهٔ ارزیابیِ بدون دادهٔ شخصی" },
  { id: "RQ-02", title: "کدام ساختار ناوبری کاربر تازه‌وارد را زودتر به مقصد درست می‌رساند؟", scope: "سناریوهای جست‌وجوی مسیر و گروه‌بندی صفحات عمومی", evidence: "تکمیل وظیفه، مسیر انتخاب‌شده، خطا و بازخورد داوطلبانه", next: "تعریف سناریو و پروتکل آزمون کاربردپذیری پیش از جمع‌آوری داده" },
  { id: "RQ-03", title: "چطور پیشرفت محلی را قابل بازیابی نگه داریم، بدون جمع‌آوری دادهٔ اضافی؟", scope: "نسخهٔ داده، سازگاری، بازیابی و حذف از دستگاه", evidence: "نمونه‌های مصنوعیِ معتبر و خراب، گزارش بازیابی و آزمون مهاجرت", next: "تهیهٔ طرح آزمون با دادهٔ ساختگی و معیارهای پذیرش روشن" },
];
export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle }, { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];
export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "/page-content.css" },
];

export default function Research() {
  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">RESEARCH NOTEBOOK / QUESTIONS BEFORE CONCLUSIONS</span>
      <h1>پرسش، پیش از <em>نتیجه.</em></h1>
      <p className="page-lead">{pageDescription} یک ایدهٔ جالب هنوز پژوهش نیست؛ نتیجه هم فقط وقتی منتشر می‌شود که روش و شواهد آن قابل بازبینی باشند.</p>
      <p className="research-status">وضعیت فعلی: دفتر پرسش‌ها و طرح‌ها؛ نتیجهٔ آزمایش منتشرشده در این صفحه وجود ندارد.</p>
    </section>
    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">METHOD / 06 STEPS</span><h2>هر ادعا باید از یک مسیر <em>روشن</em> عبور کند.</h2></div></div>
      <div className="path-grid">{method.map(([number, title, description]) => <article className="path-card research-step" key={number}><span className="path-number">{number}</span><div><h3>{title}</h3><p>{description}</p></div></article>)}</div>
    </section>
    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">OPEN QUESTIONS</span><h2>دفتر پرسش‌های <em>باز</em></h2></div></div>
      <p className="page-lead">سه موضوع زیر پیشنهاد پژوهش‌اند؛ اجرا نشده‌اند و هیچ نتیجه یا اندازه‌گیری برایشان ادعا نمی‌شود.</p>
      <div className="research-question-list">{questions.map((question) => <article className="about-statement research-question" key={question.id}>
        <span className="eyebrow">{question.id} / PROPOSAL</span><h3>{question.title}</h3>
        <dl><div><dt>دامنهٔ بررسی</dt><dd>{question.scope}</dd></div><div><dt>شواهد موردنیاز</dt><dd>{question.evidence}</dd></div><div><dt>گام بعدی</dt><dd>{question.next}</dd></div></dl>
      </article>)}</div>
    </section>
    <section className="about-statement research-reproducibility">
      <span className="eyebrow">REPRODUCIBILITY</span><h2>چه چیزی باید همراه نتیجه منتشر شود؟</h2>
      <p>یک نمودار یا عدد بدون زمینه قابل تفسیر نیست. یادداشت قابل بازبینی باید راهی برای بازسازی شرایط و دیدن محدودیت‌ها فراهم کند.</p>
      <ul><li>پرسش، دامنه و معیار پذیرش</li><li>نسخهٔ مخزن یا شناسهٔ commit</li><li>محیط اجرا و نسخهٔ وابستگی‌ها</li><li>منشأ و نسخهٔ داده؛ بدون اطلاعات شخصی غیرضروری</li><li>روش، پارامترها و خروجی خامِ قابل انتشار</li><li>محدودیت‌ها، خطاها و مواردی که بررسی نشده‌اند</li></ul>
    </section>
    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">REFERENCE FRAMEWORKS</span><h2>چارچوب‌های <em>مرتبط</em></h2></div></div>
      <div className="path-grid">
        <a className="path-card" href="https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10" target="_blank" rel="noopener noreferrer"><span className="card-overline">NIST</span><h3>AI Risk Management Framework 1.0</h3><p>برای ساختاردهی به شناسایی و مدیریت ریسک سیستم‌های هوش مصنوعی.</p></a>
        <a className="path-card" href="https://huggingface.co/docs/evaluate/index" target="_blank" rel="noopener noreferrer"><span className="card-overline">HUGGING FACE</span><h3>Evaluation tools and model cards</h3><p>برای آشنایی با ابزارهای ارزیابی و مستندسازی مدل‌ها.</p></a>
      </div>
      <p className="card-meta">ارجاع به این منابع به‌معنی انجام آزمایش یا تأیید نتیجه نیست.</p>
    </section>
  </div>;
}
