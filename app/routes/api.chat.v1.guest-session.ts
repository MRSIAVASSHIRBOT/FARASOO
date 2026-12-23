import type { Route } from "./+types/api.chat.v1.guest-session";
import { cloudflareContext } from "../lib/cloudflare-context";
import type { ChatD1Database } from "../lib/chat/d1-types";
import {
  chatErrorResponse,
  chatNoContentResponse,
  createChatRequestId,
  hasTrustedSameOrigin,
} from "../lib/chat/http";
import { createGuestSession, resolveGuestSession } from "../lib/chat/guest-session";
import { ChatGatewayError } from "../lib/chat/errors";

export async function action({ request, context }: Route.ActionArgs) {
  const requestId = createChatRequestId();

  if (request.method !== "POST") {
    return chatErrorResponse(
      new ChatGatewayError("invalid_request", "روش درخواست پشتیبانی نمی‌شود.", {
        status: 405,
        retryable: false,
      }),
      requestId,
    );
  }

  if (!hasTrustedSameOrigin(request)) {
    return chatErrorResponse(
      new ChatGatewayError("origin_not_allowed", "مبدأ درخواست معتبر نیست.", {
        status: 403,
        retryable: false,
      }),
      requestId,
    );
  }

  const runtime = context.get(cloudflareContext);
  const env = runtime.env as typeof runtime.env & { CHAT_GUEST_SESSIONS_ENABLED?: string };

  // Routes remain disabled until a reviewed Preview environment explicitly
  // enables the flag after applying and validating the source migration.
  if (env.CHAT_GUEST_SESSIONS_ENABLED !== "true" || !env.DB) {
    return chatErrorResponse(
      new ChatGatewayError("gateway_not_configured", "درگاه چت هنوز در این محیط فعال نشده است.", {
        status: 503,
        retryable: false,
      }),
      requestId,
    );
  }

  try {
    const db = env.DB as unknown as ChatD1Database;
    // Reuse a valid first-party Guest session rather than creating a new D1
    // row for every repeated bootstrap request from the same browser.
    const existingSession = await resolveGuestSession(db, request.headers.get("Cookie"));
    if (existingSession) {
      return chatNoContentResponse(requestId);
    }

    const session = await createGuestSession(db);
    return chatNoContentResponse(requestId, {
      "Set-Cookie": session.setCookie,
    });
  } catch {
    // Do not leak database errors, binding names, or internal SQL details.
    return chatErrorResponse(
      new ChatGatewayError("gateway_not_configured", "ساخت نشست مهمان فعلاً ممکن نیست.", {
        status: 503,
        retryable: false,
      }),
      requestId,
    );
  }
}
