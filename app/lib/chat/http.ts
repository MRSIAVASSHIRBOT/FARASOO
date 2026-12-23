import { ChatGatewayError } from "./errors";

export const CHAT_API_CONTRACT_VERSION = "1.0";

export type ChatApiErrorBody = {
  error: {
    code: string;
    message: string;
    request_id: string;
    retryable: boolean;
    retry_after_seconds?: number;
  };
};

export function createChatRequestId(): string {
  return crypto.randomUUID();
}

export function chatJsonResponse(
  body: unknown,
  status: number,
  requestId: string,
  extraHeaders?: HeadersInit,
): Response {
  const headers = new Headers(extraHeaders);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Request-ID", requestId);
  return new Response(JSON.stringify(body), { status, headers });
}

export function chatNoContentResponse(requestId: string, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders);
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Request-ID", requestId);
  return new Response(null, { status: 204, headers });
}

export function chatErrorResponse(error: unknown, requestId: string): Response {
  const known = error instanceof ChatGatewayError
    ? error
    : new ChatGatewayError(
        "gateway_not_configured",
        "درگاه چت فعلاً در دسترس نیست.",
        { status: 503, retryable: false },
      );

  const body: ChatApiErrorBody = {
    error: {
      code: known.code,
      message: known.message,
      retryable: known.retryable,
      ...(known.retryAfterSeconds === undefined
        ? {}
        : { retry_after_seconds: known.retryAfterSeconds }),
    },
  };

  const headers = new Headers();
  if (known.retryAfterSeconds !== undefined) {
    headers.set("Retry-After", String(known.retryAfterSeconds));
  }
  return chatJsonResponse({ ...body, request_id: requestId }, known.status, requestId, headers);
}

/**
 * State-changing Chat API routes accept only a browser request carrying the
 * exact same Origin as the request URL. No wildcard or inferred proxy origin.
 */
export function hasTrustedSameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  if (!origin) return false;

  let requestOrigin: string;
  try {
    requestOrigin = new URL(request.url).origin;
  } catch {
    return false;
  }

  if (origin !== requestOrigin) return false;

  const fetchSite = request.headers.get("Sec-Fetch-Site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  return true;
}

/**
 * Reads a request body without ever buffering more than maxBytes + one chunk.
 * The caller still validates JSON and its schema after decoding.
 */
export async function readBoundedUtf8Body(request: Request, maxBytes: number): Promise<string> {
  const contentLength = request.headers.get("Content-Length");
  if (contentLength !== null) {
    if (!/^(0|[1-9][0-9]*)$/.test(contentLength) || Number(contentLength) > maxBytes) {
      throw new ChatGatewayError(
        "payload_too_large",
        "حجم درخواست از حد مجاز بیشتر است.",
        { status: 413, retryable: false },
      );
    }
  }

  if (!request.body) return "";

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel("chat_request_body_too_large");
        throw new ChatGatewayError(
          "payload_too_large",
          "حجم درخواست از حد مجاز بیشتر است.",
          { status: 413, retryable: false },
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new ChatGatewayError(
      "invalid_request",
      "متن درخواست باید UTF-8 معتبر باشد.",
      { status: 400, retryable: false },
    );
  }
}

export function isJsonContentType(request: Request): boolean {
  const contentType = request.headers.get("Content-Type") ?? "";
  return /^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(contentType.trim());
}
