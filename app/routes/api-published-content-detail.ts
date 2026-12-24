import type { Route } from "./+types/api-published-content-detail";
import { cloudflareContext } from "../lib/cloudflare-context";

const UPSTREAM_PATH = "/v1/content";
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;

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

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  if (request.method !== "GET") return jsonResponse({ error: "Method not allowed." }, 405);
  const slug = params.slug || "";
  if (slug.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return jsonResponse({ error: "Invalid content identifier." }, 400);
  }

  try {
    const upstreamRequest = new Request("https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev" + UPSTREAM_PATH + "/" + encodeURIComponent(slug), {
      method: "GET",
      headers: { Accept: "application/json", Origin: "https://farasoo.cv" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    const upstream = await env.GATEWAY.fetch(upstreamRequest);
    if (!upstream.ok) {
      return jsonResponse(
        { error: upstream.status === 404 ? "Content not found." : "Published content service is unavailable." },
        upstream.status === 404 ? 404 : 502,
      );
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
    if (typeof record.item !== "object" || record.item === null || Array.isArray(record.item)) {
      return jsonResponse({ error: "Upstream response shape is invalid." }, 502);
    }
    return jsonResponse(record);
  } catch (error) {
    console.warn("[farasoo-content-proxy] detail-fetch-error", {
      name: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return jsonResponse({ error: "Published content service is temporarily unreachable." }, 502);
  }
}
