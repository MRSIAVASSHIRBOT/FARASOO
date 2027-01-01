import { createRequestHandler, RouterContextProvider } from "react-router";
import { cloudflareContext } from "../app/lib/cloudflare-context";
import { applySecurityHeaders } from "../app/lib/security-headers";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

const PUBLIC_HTML_CACHE_TTL_SECONDS = 30;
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

function isPublicHtmlCacheCandidate(request: Request): boolean {
  if (request.method !== "GET") return false;
  if (request.headers.has("cookie") || request.headers.has("authorization")) return false;
  if (!request.headers.get("accept")?.toLowerCase().includes("text/html")) return false;

  const url = new URL(request.url);
  if (url.search) return false;

  return PUBLIC_HTML_CACHE_PATHS.has(url.pathname)
    || /^\/academy\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?$/.test(url.pathname)
    || /^\/news\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(url.pathname);
}

export default {
  async fetch(request, env, ctx) {
    const cacheCandidate = isPublicHtmlCacheCandidate(request);
    const cacheKey = cacheCandidate
      ? new Request(new URL(request.url).toString(), { method: "GET" })
      : null;

    if (cacheKey) {
      try {
        const cached = await caches.default.match(cacheKey);
        if (cached) return cached;
      } catch {
        // Cache failures must never make public pages unavailable.
      }
    }

    const routerContext = new RouterContextProvider();
    routerContext.set(cloudflareContext, { env, ctx });

    const response = applySecurityHeaders(
      request,
      await requestHandler(request, routerContext),
    );

    if (
      cacheKey
      && response.status === 200
      && response.headers.get("Content-Type")?.toLowerCase().includes("text/html")
      && !response.headers.has("Set-Cookie")
    ) {
      const headers = new Headers(response.headers);
      headers.set(
        "Cache-Control",
        `public, max-age=${PUBLIC_HTML_CACHE_TTL_SECONDS}, stale-while-revalidate=${PUBLIC_HTML_CACHE_TTL_SECONDS * 2}`,
      );
      const cacheableResponse = new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });

      ctx.waitUntil(caches.default.put(cacheKey, cacheableResponse.clone()).catch(() => {
        // Cache writes are best-effort; the freshly rendered page is still returned.
      }));
      return cacheableResponse;
    }

    return response;
  },
} satisfies ExportedHandler<Env>;
