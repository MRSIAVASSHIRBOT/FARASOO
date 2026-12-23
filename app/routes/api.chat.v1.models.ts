import type { Route } from "./+types/api.chat.v1.models";
import { cloudflareContext } from "../lib/cloudflare-context";
import { ChatGatewayError } from "../lib/chat/errors";
import {
  CHAT_API_CONTRACT_VERSION,
  chatErrorResponse,
  chatJsonResponse,
  createChatRequestId,
} from "../lib/chat/http";
import { ChatModelRegistry } from "../lib/chat/registry";

export async function loader({ context }: Route.LoaderArgs) {
  const requestId = createChatRequestId();
  const runtime = context.get(cloudflareContext);
  const env = runtime.env as typeof runtime.env & { CHAT_API_ENABLED?: string };

  if (env.CHAT_API_ENABLED !== "true") {
    return chatErrorResponse(
      new ChatGatewayError("gateway_not_configured", "درگاه چت هنوز در این محیط فعال نشده است.", {
        status: 503,
        retryable: false,
      }),
      requestId,
    );
  }

  // No provider has been approved/configured yet. An empty catalogue is safer
  // than advertising a placeholder or an unverified model.
  const models = new ChatModelRegistry().listGuestModels();
  return chatJsonResponse(
    { contract_version: CHAT_API_CONTRACT_VERSION, models },
    200,
    requestId,
  );
}
