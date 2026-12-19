/**
 * Adds a conservative baseline of browser security headers to every Worker response.
 *
 * A strict Content-Security-Policy is intentionally not set here yet: the SSR
 * hydration output and any future asset origins must be inventoried first.
 */
export function applySecurityHeaders(request: Request, response: Response): Response {
  const headers = new Headers(response.headers);
  const requestUrl = new URL(request.url);

  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  headers.set("X-Permitted-Cross-Domain-Policies", "none");

  // Server-rendered HTML must be revalidated so mobile browsers do not keep
  // an old document that references assets from a previous build. Hashed
  // static assets are served outside this handler and keep their own cache policy.
  const contentType = headers.get("Content-Type")?.toLowerCase() ?? "";
  if (contentType.includes("text/html")) {
    headers.set("Cache-Control", "no-store, max-age=0, must-revalidate");
    headers.set("Pragma", "no-cache");
    headers.set("Expires", "0");
  }

  // Versioned and branch Preview workers.dev hostnames must not be indexed.
  // The stable Fraso production workers.dev hostname remains indexable until a
  // dedicated custom domain is connected.
  const frasoProductionHost = "mr-siavash-www-ai.mrsiavashirbot.workers.dev";
  if (requestUrl.hostname.endsWith(".workers.dev") && requestUrl.hostname !== frasoProductionHost) {
    headers.set("X-Robots-Tag", "noindex");
  }

  // HSTS is only meaningful over HTTPS. Avoid affecting local HTTP development.
  if (requestUrl.protocol === "https:") {
    headers.set("Strict-Transport-Security", "max-age=31536000");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
