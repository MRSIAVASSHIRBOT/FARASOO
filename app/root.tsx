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
import vazirmatnFontUrl from "@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2?url";
import { SiteShell } from "./components/site-shell";
import { createWebsiteStructuredData, SITE_CONFIG } from "./lib/site-config";
import "./fonts.css";
import "./app.css";
import "./performance.css";


export const meta: Route.MetaFunction = ({ location }) => {
  // Keep canonical URLs route-aware and independent of query-string variants.
  const canonicalUrl = new URL(location.pathname, SITE_CONFIG.origin).toString();

  return [
    { title: "فراسو | یادگیری، ساختن، اندیشیدن" },
    { name: "description", content: SITE_CONFIG.description },
    { name: "theme-color", content: "#0b1518" },
    { property: "og:site_name", content: SITE_CONFIG.name },
    { property: "og:locale", content: SITE_CONFIG.locale },
    { property: "og:title", content: "فراسو | یادگیری، ساختن، اندیشیدن" },
    { property: "og:description", content: SITE_CONFIG.description },
    { name: "twitter:title", content: "فراسو | یادگیری، ساختن، اندیشیدن" },
    { name: "twitter:description", content: SITE_CONFIG.description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonicalUrl },
    { name: "twitter:card", content: "summary" },
    { tagName: "link", rel: "canonical", href: canonicalUrl },
  ];
};

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "preload", href: vazirmatnFontUrl, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
];

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" data-mode="dark">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="dark light" />
        <Meta />
        <Links />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(createWebsiteStructuredData()).replace(/</g, "\\u003c"),
          }}
        />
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
