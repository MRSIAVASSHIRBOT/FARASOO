import { Link } from "react-router";
import type { Route } from "./+types/site-map";
import { siteDirectorySections } from "../lib/site-directory";
import { createSocialMetadata } from "../lib/seo";

const title = "نقشهٔ سایت | فراسو";
const description = "فهرست دسته‌بندی‌شدهٔ مسیرها و بخش‌های عمومی وب‌سایت فراسو.";

export const meta: Route.MetaFunction = ({ location }) => [
  { title },
  { name: "description", content: description },
  ...createSocialMetadata(title, description, location.pathname),
];

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "/page-content.css" },
];

export default function SiteMap() {
  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">SITE DIRECTORY / PUBLIC ROUTES</span>
      <h1>نقشهٔ <em>فراسو.</em></h1>
      <p className="page-lead">{description} این فهرست فقط صفحه‌های عمومی و قابل دسترس را نشان می‌دهد؛ مسیرهای مدیریتی و نشست‌های خصوصی در آن قرار نمی‌گیرند.</p>
    </section>
    <section className="content-section site-directory-grid">
      {siteDirectorySections.map((section) => <article className="about-statement site-directory-group" key={section.title}>
        <span className="eyebrow">FARASOO / DIRECTORY</span>
        <h2>{section.title}</h2><p>{section.description}</p>
        <nav aria-label={section.title} className="site-directory-links">
          {section.items.map((item) => <Link to={item.href} key={item.href} className="site-directory-link">
            <span><strong>{item.label}</strong><small>{item.description}</small></span><span aria-hidden="true">↗</span>
          </Link>)}
        </nav>
      </article>)}
    </section>
  </div>;
}
