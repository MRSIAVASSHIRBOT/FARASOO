export const PUBLIC_HTML_CACHE_TTL_SECONDS = 30;

const PUBLIC_HTML_CACHE_PATHS = new Set([
  "/",
  "/resume",
  "/projects",
  "/content",
  "/studio",
  "/agent",
  "/knowledge",
  "/research",
  "/contact",
  "/ai-engineering",
  "/software-engineering",
  "/cybersecurity",
  "/lab",
  "/identity",
  "/site-map",
  "/learn",
  "/tools",
  "/json-workbench",
  "/subtitle-studio",
  "/academy",
  "/news",
  "/about",
  "/privacy",
  "/terms",
  "/telegram",
]);

/** Only anonymous, query-free public HTML may enter the short-lived edge cache. */
export function isPublicHtmlCacheCandidate(request: Request): boolean {
  if (request.method !== "GET") return false;
  if (request.headers.has("cookie") || request.headers.has("authorization")) return false;
  if (!request.headers.get("accept")?.toLowerCase().includes("text/html")) return false;

  const url = new URL(request.url);
  if (url.search) return false;

  return PUBLIC_HTML_CACHE_PATHS.has(url.pathname)
    || /^\/academy\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?$/.test(url.pathname)
    || /^\/news\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(url.pathname);
}
