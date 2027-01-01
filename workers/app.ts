import { createRequestHandler, RouterContextProvider } from "react-router";
import { cloudflareContext } from "../app/lib/cloudflare-context";
import { applySecurityHeaders } from "../app/lib/security-headers";
import {
  isPublicHtmlCacheCandidate,
  PUBLIC_HTML_CACHE_TTL_SECONDS,
} from "../app/lib/public-html-cache";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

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
