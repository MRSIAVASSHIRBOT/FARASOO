import type { Route } from "./+types/api.chat.v1.completions";
import { ChatGatewayError } from "../lib/chat/errors";
import {
  chatErrorResponse,
  createChatRequestId,
  hasTrustedSameOrigin,
} from "../lib/chat/http";
import { cloudflareContext } from "../lib/cloudflare-context";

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
  const env = runtime.env as typeof runtime.env & { CHAT_API_ENABLED?: string };

  // The endpoint is deliberately fail-closed until a provider, eligibility
  // review, quota policy and Preview acceptance are complete.
  if (env.CHAT_API_ENABLED !== "true") {
    return chatErrorResponse(
      new ChatGatewayError("gateway_not_configured", "درگاه چت هنوز در این محیط فعال نشده است.", {
        status: 503,
        retryable: false,
      }),
      requestId,
    );
  }

  return chatErrorResponse(
    new ChatGatewayError("gateway_not_configured", "هیچ مدل تأییدشده‌ای برای تولید پاسخ پیکربندی نشده است.", {
      status: 503,
      retryable: false,
    }),
    requestId,
  );
}
