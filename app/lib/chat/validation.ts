import { ChatGatewayError, invalidRequest } from "./errors";
import type { ChatMessage, ChatRequest } from "./types";

export const CHAT_LIMITS = {
  maxBodyBytes: 256 * 1024,
  maxMessages: 40,
  maxMessageCharacters: 8_000,
  maxTotalCharacters: 48_000,
  maxOutputTokens: 2_048,
} as const;

const REQUEST_KEYS = new Set([
  "model_id",
  "messages",
  "stream",
  "max_output_tokens",
  "locale",
  "cloud_data_consent",
]);
const MESSAGE_KEYS = new Set(["role", "content"]);
const CONSENT_KEYS = new Set(["accepted", "provider_id", "disclosure_version"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(record: Record<string, unknown>, allowed: Set<string>): boolean {
  return Object.keys(record).every((key) => allowed.has(key));
}

function characterCount(value: string): number {
  return Array.from(value).length;
}

function isBoundedIdentifier(value: unknown, maxLength = 100): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength &&
    /^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(value)
  );
}

export function parseChatRequest(body: string): ChatRequest {
  if (new TextEncoder().encode(body).byteLength > CHAT_LIMITS.maxBodyBytes) {
    throw new ChatGatewayError(
      "payload_too_large",
      "حجم درخواست از حد مجاز بیشتر است.",
      { status: 413, retryable: false },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(body) as unknown;
  } catch {
    throw invalidRequest("ساختار JSON درخواست معتبر نیست.");
  }

  return validateChatRequest(parsed);
}

export function validateChatRequest(value: unknown): ChatRequest {
  if (!isRecord(value) || !hasOnlyKeys(value, REQUEST_KEYS)) {
    throw invalidRequest("ساختار درخواست یا فیلدهای آن معتبر نیست.");
  }

  const modelId = value.model_id;
  if (!isBoundedIdentifier(modelId, 64)) {
    throw invalidRequest("شناسهٔ مدل معتبر نیست.");
  }

  if (!Array.isArray(value.messages) || value.messages.length < 1 || value.messages.length > CHAT_LIMITS.maxMessages) {
    throw new ChatGatewayError("invalid_messages", "تعداد پیام‌ها باید بین ۱ تا ۴۰ باشد.", {
      status: 400,
      retryable: false,
    });
  }

  const messages: ChatMessage[] = [];
  let totalCharacters = 0;

  for (const candidate of value.messages) {
    if (!isRecord(candidate) || !hasOnlyKeys(candidate, MESSAGE_KEYS)) {
      throw new ChatGatewayError("invalid_messages", "ساختار یکی از پیام‌ها معتبر نیست.", {
        status: 400,
        retryable: false,
      });
    }

    if (candidate.role !== "user" && candidate.role !== "assistant") {
      throw new ChatGatewayError("invalid_messages", "نقش پیام پشتیبانی نمی‌شود.", {
        status: 400,
        retryable: false,
      });
    }

    if (typeof candidate.content !== "string") {
      throw new ChatGatewayError("invalid_messages", "متن پیام باید رشته باشد.", {
        status: 400,
        retryable: false,
      });
    }

    const length = characterCount(candidate.content);
    if (length < 1 || length > CHAT_LIMITS.maxMessageCharacters) {
      throw new ChatGatewayError("invalid_messages", "طول یکی از پیام‌ها خارج از محدوده است.", {
        status: 400,
        retryable: false,
      });
    }

    totalCharacters += length;
    if (totalCharacters > CHAT_LIMITS.maxTotalCharacters) {
      throw new ChatGatewayError("invalid_messages", "حجم مجموع پیام‌ها بیش از حد مجاز است.", {
        status: 400,
        retryable: false,
      });
    }

    messages.push({ role: candidate.role, content: candidate.content });
  }

  if (messages[messages.length - 1]?.role !== "user") {
    throw new ChatGatewayError("invalid_messages", "آخرین پیام باید از طرف کاربر باشد.", {
      status: 400,
      retryable: false,
    });
  }

  if (value.stream !== undefined && typeof value.stream !== "boolean") {
    throw invalidRequest("مقدار stream باید boolean باشد.");
  }

  if (
    value.max_output_tokens !== undefined &&
    (!Number.isInteger(value.max_output_tokens) ||
      (value.max_output_tokens as number) < 1 ||
      (value.max_output_tokens as number) > CHAT_LIMITS.maxOutputTokens)
  ) {
    throw invalidRequest("محدودهٔ max_output_tokens معتبر نیست.");
  }

  const locale = value.locale === undefined ? "fa" : value.locale;
  if (locale !== "fa" && locale !== "en") {
    throw invalidRequest("زبان درخواست پشتیبانی نمی‌شود.");
  }

  const consent = value.cloud_data_consent;
  if (!isRecord(consent) || !hasOnlyKeys(consent, CONSENT_KEYS)) {
    throw new ChatGatewayError("consent_required", "تأیید پردازش ابری معتبر نیست.", {
      status: 400,
      retryable: false,
    });
  }

  const providerId = consent.provider_id;
  const disclosureVersion = consent.disclosure_version;
  if (
    consent.accepted !== true ||
    !isBoundedIdentifier(providerId) ||
    !isBoundedIdentifier(disclosureVersion)
  ) {
    throw new ChatGatewayError("consent_required", "تأیید پردازش ابری کامل نیست.", {
      status: 400,
      retryable: false,
    });
  }

  return {
    model_id: modelId,
    messages,
    stream: value.stream === true,
    ...(value.max_output_tokens === undefined
      ? {}
      : { max_output_tokens: value.max_output_tokens as number }),
    locale,
    cloud_data_consent: {
      accepted: true,
      provider_id: providerId,
      disclosure_version: disclosureVersion,
    },
  };
}

export function countChatInputCharacters(messages: ChatMessage[]): number {
  return messages.reduce((total, message) => total + characterCount(message.content), 0);
}
