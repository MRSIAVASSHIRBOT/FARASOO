import { useMemo, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/tools";
import { filterTools, type ToolFilter } from "../lib/tools-catalog";
import { createSocialMetadata } from "../lib/seo";

const title = "ابزارها و محیط‌ها | فراسو";
const description = "فهرست ابزارها و محیط‌های بومی فراسو برای یادگیری، توسعه، هوش مصنوعی و کار محلی.";
const filters: {value:ToolFilter;label:string}[] = [
  {value:"all",label:"همه"},{value:"learning",label:"آموزش"},{value:"developer",label:"ابزار توسعه"},
  {value:"ai",label:"هوش مصنوعی"},{value:"security",label:"امنیت دفاعی"},{value:"workspace",label:"فضای کار"}
];
export const meta: Route.MetaFunction = ({location}) => [
  {title},{name:"description",content:description},
  ...createSocialMetadata(title,description,location.pathname)
];
export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "/page-content.css" },
];

export default function Tools() {
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState<ToolFilter>("all");
  const items = useMemo(()=>filterTools(query,category),[query,category]);
  return <div className="page-wrap">
    <section className="page-hero"><span className="eyebrow">TOOLS / LEARNING UTILITIES</span><h1>ابزارهای <em>کاربردی.</em></h1><p className="page-lead">{description} وضعیت هر ابزار روشن است و صفحه‌ای که هنوز منتقل نشده، به‌عنوان ابزار بومی معرفی نمی‌شود.</p></section>
    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">NATIVE TOOL DIRECTORY</span><h2>فهرست <em>ابزارها</em></h2></div><span className="text-link" aria-live="polite">{items.length.toLocaleString("fa-IR")} ابزار</span></div>
      <div className="tools-toolbar">
        <label className="tools-search-label"><span>جست‌وجو در ابزارها</span><input type="search" maxLength={100} value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="نام یا کاربرد ابزار را جست‌وجو کن" /></label>
        <div className="tools-filters" role="group" aria-label="دسته‌بندی ابزارها">{filters.map((filter)=><button type="button" key={filter.value} className={category===filter.value?"button button-primary":"button button-outline"} aria-pressed={category===filter.value} onClick={()=>setCategory(filter.value)}>{filter.label}</button>)}</div>
      </div>
      {items.length ? <div className="path-grid tool-directory-grid">{items.map((tool)=><article className="path-card tool-directory-card" key={tool.id}>
        <div><span className="card-overline">{tool.categoryLabel} · {tool.status}</span><h3>{tool.title}</h3><p>{tool.description}</p></div>
        <Link className="text-link" to={tool.href}>ورود به ابزار <ArrowIcon /></Link>
      </article>)}</div> : <div className="empty-state" role="status"><h2>ابزاری پیدا نشد.</h2><p>عبارت جست‌وجو یا دسته‌بندی را تغییر بده.</p><button className="button button-outline" type="button" onClick={()=>{setQuery("");setCategory("all");}}>پاک‌کردن فیلترها</button></div>}
    </section>
    <section className="about-statement">
      <span className="eyebrow">LOCAL FIRST / PRIVACY</span><h2>محلی یعنی داده بی‌دلیل از دستگاه خارج نشود.</h2><p>کارگاه JSON، چک‌لیست مسیرهای یادگیری و فضای کار از دادهٔ محلی مرورگر استفاده می‌کنند. هر قابلیتی که به سرویس آنلاین نیاز داشته باشد باید پیش از ارسال داده، مقصد و رضایت لازم را روشن کند.</p>
      <div className="closing-actions"><Link to="/contact" className="button button-outline">کانال‌های ارتباط <ArrowIcon /></Link><Link to="/projects" className="button button-primary">مشاهدهٔ اکوسیستم <ArrowIcon /></Link></div>
    </section>
  </div>;
}
function ArrowIcon(){return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4"/></svg>}
