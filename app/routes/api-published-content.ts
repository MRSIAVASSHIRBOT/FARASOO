import type { Route } from "./+types/api-published-content";
import { cloudflareContext } from "../lib/cloudflare-context";

const UPSTREAM_PATH = "/v1/content";
const ALLOWED_TYPES = new Set(["lesson", "article", "research-note", "project-showcase", "tool-guide"]);
const MAX_RESPONSE_BYTES = 1024 * 1024;

function jsonResponse(payload: unknown, status = 200): Response {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    },
  });
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  if (request.method !== "GET") return jsonResponse({ error: "Method not allowed." }, 405);
  const incoming = new URL(request.url);
  const query = (incoming.searchParams.get("q") || "").trim();
  const contentType = incoming.searchParams.get("type") || "";
  const cursor = incoming.searchParams.get("cursor") || "";
  if (query.length > 100 || cursor.length > 512 || (contentType && !ALLOWED_TYPES.has(contentType))) {
    return jsonResponse({ error: "Invalid query parameters." }, 400);
  }

  const params = new URLSearchParams({ limit: "30" });
  if (query) params.set("q", query);
  if (contentType) params.set("type", contentType);
  if (cursor) params.set("cursor", cursor);

  try {
    const upstreamRequest = new Request("https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev" + UPSTREAM_PATH + "?" + params.toString(), {
      method: "GET",
      headers: { Accept: "application/json", Origin: "https://farasoo.cv" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    const upstream = await env.GATEWAY.fetch(upstreamRequest);
    if (!upstream.ok) {
      console.warn("[farasoo-content-proxy] upstream-response", {
        status: upstream.status,
        contentType: upstream.headers.get("content-type"),
      });
      return jsonResponse({ error: "Published content service is unavailable." }, 502);
    }
    const length = Number(upstream.headers.get("content-length") || 0);
    if (length > MAX_RESPONSE_BYTES) return jsonResponse({ error: "Upstream response is too large." }, 502);
    const raw = await upstream.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_RESPONSE_BYTES) {
      return jsonResponse({ error: "Upstream response is too large." }, 502);
    }
    const payload: unknown = JSON.parse(raw);
    if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
      return jsonResponse({ error: "Upstream response shape is invalid." }, 502);
    }
    const record = payload as Record<string, unknown>;
    if (!Array.isArray(record.items) || record.items.length > 30) {
      return jsonResponse({ error: "Upstream response shape is invalid." }, 502);
    }
    return jsonResponse(record);
  } catch (error) {
    console.warn("[farasoo-content-proxy] fetch-error", {
      name: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return jsonResponse({ error: "Published content service is temporarily unreachable." }, 502);
  }
}
