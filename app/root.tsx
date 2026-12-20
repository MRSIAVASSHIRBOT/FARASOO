import type { ReactNode } from "react";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import type { Route } from "./+types/root";
import { SiteShell } from "./components/site-shell";
import "@fontsource-variable/vazirmatn";
import "./app.css";

const SITE_ORIGIN = "https://mr-siavash-www-ai.mrsiavashirbot.workers.dev";

export const meta: Route.MetaFunction = ({ location }) => {
  // Keep canonical URLs route-aware and independent of query-string variants.
  const canonicalUrl = new URL(location.pathname, SITE_ORIGIN).toString();

  return [
    { title: "فراسو | یادگیری، ساختن، اندیشیدن" },
    { name: "description", content: "فضایی برای مسیر یادگیری، ساخت پروژه‌های نرم‌افزاری، آکادمی و یادداشت‌های فناوری." },
    { name: "theme-color", content: "#102b31" },
    { property: "og:site_name", content: "فراسو" },
    { property: "og:locale", content: "fa_IR" },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonicalUrl },
    { name: "twitter:card", content: "summary" },
    { tagName: "link", rel: "canonical", href: canonicalUrl },
  ];
};

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
];

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" data-mode="dark" data-theme="lagoon" data-atmosphere="studio">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="dark light" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <SiteShell><Outlet /></SiteShell>;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "مشکلی پیش آمد";
  let detail = "بارگذاری این صفحه با خطا روبه‌رو شد.";
  if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? "این صفحه پیدا نشد" : `خطای ${error.status}`;
    detail = error.status === 404
      ? "آدرس واردشده وجود ندارد یا جابه‌جا شده است."
      : error.statusText || detail;
  }
  return (
    <main className="error-page">
      <span className="eyebrow">FRASO / SYSTEM</span>
      <h1>{title}</h1>
      <p>{detail}</p>
      <a className="button button-primary" href="/">بازگشت به خانه</a>
    </main>
  );
}
