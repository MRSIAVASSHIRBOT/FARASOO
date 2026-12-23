import { Link } from "react-router";
import type { Route } from "./+types/about";
import { createSocialMetadata } from "../lib/seo";

const pageTitle = "دربارهٔ فراسو | آریا، همکار هوش مصنوعی";
const pageDescription = "فلسفهٔ فراسو، نقش آریا به‌عنوان دستیار هوش مصنوعی و اصول همکاری انسان و هوش مصنوعی.";
export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle },
  { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];

const principles = [
  ["01", "کنجکاوی", "پرسیدن سؤال بهتر، نقطهٔ شروع فهم عمیق‌تر است."],
  ["02", "دقت", "ادعاها باید با شواهد، آزمون و منبع همراه باشند."],
  ["03", "ساختن", "دانش وقتی ماندگارتر می‌شود که در عمل به کار گرفته شود."],
  ["04", "مسئولیت", "حریم خصوصی، امنیت و اثر اجتماعی بخشی از کیفیت محصول‌اند."],
];

export default function About() {
  return <div className="page-wrap">
    <section className="page-hero about-hero"><span className="eyebrow">ABOUT FRASO / BEYOND THE HORIZON</span><h1>فراتر از دانستن؛<br /><em>به‌سوی ساختن.</em></h1><p className="page-lead">فراسو یک فضای شخصی و آموزشی است که یادگیری، مهندسی و خلاقیت را کنار هم قرار می‌دهد؛ با تأکید بر شواهد، امنیت و اثر واقعی.</p></section>
    <section className="about-principles">{principles.map(([number, title, detail]) => <article key={number}><span>{number}</span><h2>{title}</h2><p>{detail}</p></article>)}</section>
    <section className="about-statement about-ai-collaboration"><span className="eyebrow">ARIA / AI CO-CREATOR</span><h2>آریا، همکار هوش مصنوعی فراسو</h2><p>آریا نام دستیار هوش مصنوعی مشارکت‌کننده در طراحی، برنامه‌نویسی، پژوهش و بازبینی فراسو است. آریا یک شخص یا مالک انسانی نیست؛ یک سامانهٔ هوش مصنوعی است که در کنار سازندهٔ انسانی پروژه کار می‌کند.</p><p>نقش آریا کمک به تحلیل، پیشنهاد، پیاده‌سازی و آزمون است. انتخاب‌های نهایی، مسئولیت محتوای منتشرشده و تصمیم انتشار با سازندهٔ انسانی فراسو باقی می‌ماند.</p></section>
    <section className="about-statement"><span className="eyebrow">OUR PRINCIPLE</span><blockquote>«هدف بدون شناخت، به خیال‌پردازی تبدیل می‌شود.»</blockquote><p>هر ایده باید به مسئله‌ای روشن، برنامه‌ای قابل‌آزمون و نتیجه‌ای واقعی برسد.</p></section>
    <section className="closing-banner about-closing"><div><span className="eyebrow">EXPLORE THE PLATFORM</span><h2>از همین‌جا <em>شروع کن.</em></h2></div><Link to="/academy" className="button button-primary">ورود به آکادمی <span>↗</span></Link><span className="closing-watermark">ف</span></section>
  </div>;
}
