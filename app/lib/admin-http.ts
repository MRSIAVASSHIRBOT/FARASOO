export function createAdminRequestId(): string {
  return crypto.randomUUID();
}

export function adminJsonResponse(
  body: unknown,
  status = 200,
  requestId = createAdminRequestId(),
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Request-ID": requestId,
    },
  });
}

export function adminErrorResponse(
  status: number,
  code: string,
  requestId = createAdminRequestId(),
): Response {
  return adminJsonResponse({ error: { code }, request_id: requestId }, status, requestId);
}

export function hasTrustedAdminOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  if (!origin || origin !== new URL(request.url).origin) return false;
  const fetchSite = request.headers.get("Sec-Fetch-Site");
  return fetchSite === null || fetchSite === "same-origin";
}

export async function readAdminJson(request: Request, maximumBytes = 64 * 1024): Promise<unknown> {
  const contentType = request.headers.get("Content-Type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new TypeError("json_content_type_required");
  }
  const declaredLength = Number(request.headers.get("Content-Length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > maximumBytes) {
    throw new RangeError("request_body_too_large");
  }
  const body = await request.text();
  if (new TextEncoder().encode(body).byteLength > maximumBytes) throw new RangeError("request_body_too_large");
  return JSON.parse(body) as unknown;
}
