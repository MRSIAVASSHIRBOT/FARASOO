import { ChatGatewayError } from "./errors";
import { ChatModelRegistry, ChatProviderRegistry } from "./registry";
import { countChatInputCharacters, parseChatRequest } from "./validation";
import type {
  ChatCompletionResponse,
  ChatGatewayContext,
  ChatProviderResult,
  ChatQuotaManager,
  ChatQuotaReservation,
  ChatQuotaReservationResult,
  ChatUsage,
} from "./types";

export type ChatGatewayDependencies = {
  models: ChatModelRegistry;
  providers: ChatProviderRegistry;
  quota: ChatQuotaManager;
  defaultOutputTokens?: number;
  requestIdFactory?: () => string;
};

function unavailable(message = "مدل انتخاب‌شده موقتاً در دسترس نیست."): ChatGatewayError {
  return new ChatGatewayError("provider_unavailable", message, {
    status: 503,
    retryable: true,
  });
}

function mapProviderFailure(error: unknown): ChatGatewayError {
  if (error instanceof ChatGatewayError && error.code === "provider_timeout") {
    // The upstream may have completed or charged before timing out.
    // The client must not automatically retry an ambiguous timeout.
    return new ChatGatewayError("provider_timeout", "مدل در زمان مجاز پاسخ نداد.", {
      status: 504,
      retryable: false,
    });
  }

  if (error instanceof ChatGatewayError && error.code === "provider_invalid_response") {
    return new ChatGatewayError(
      "provider_invalid_response",
      "پاسخ مدل با قرارداد FARASOO سازگار نیست.",
      { status: 502, retryable: false },
    );
  }

  // Once an adapter has been invoked, the outcome may be ambiguous. Do not
  // invite an automatic retry that could duplicate an upstream charge.
  return new ChatGatewayError("provider_unavailable", "مدل انتخاب‌شده موقتاً در دسترس نیست.", {
    status: 503,
    retryable: false,
  });
}

function normalizeProviderResult(result: ChatProviderResult): {
  content: string;
  finishReason: ChatProviderResult["finishReason"];
  usage: ChatUsage;
} {
  if (
    !result ||
    typeof result.content !== "string" ||
    result.content.length === 0 ||
    new TextEncoder().encode(result.content).byteLength > 256 * 1024 ||
    !["stop", "length", "content_filter"].includes(result.finishReason)
  ) {
    throw new ChatGatewayError(
      "provider_invalid_response",
      "پاسخ مدل با قرارداد FARASOO سازگار نیست.",
      { status: 502, retryable: false },
    );
  }

  const source = result.usage?.source;
  const inputTokens = result.usage?.inputTokens;
  const outputTokens = result.usage?.outputTokens;
  const validCount = (value: unknown): value is number =>
    Number.isSafeInteger(value) && (value as number) >= 0;

  if (
    (source !== "provider_reported" && source !== "estimated" && source !== "unavailable") ||
    (inputTokens !== null && !validCount(inputTokens)) ||
    (outputTokens !== null && !validCount(outputTokens))
  ) {
    throw new ChatGatewayError(
      "provider_invalid_response",
      "اطلاعات مصرف مدل معتبر نیست.",
      { status: 502, retryable: false },
    );
  }

  if (source === "unavailable") {
    return {
      content: result.content,
      finishReason: result.finishReason,
      usage: {
        inputTokens: null,
        outputTokens: null,
        totalTokens: null,
        source,
      },
    };
  }

  if (inputTokens === null || outputTokens === null) {
    throw new ChatGatewayError(
      "provider_invalid_response",
      "اطلاعات مصرف مدل ناقص است.",
      { status: 502, retryable: false },
    );
  }

  const totalTokens = inputTokens + outputTokens;
  if (!validCount(totalTokens)) {
    throw new ChatGatewayError(
      "provider_invalid_response",
      "مجموع توکن‌های گزارش‌شده معتبر نیست.",
      { status: 502, retryable: false },
    );
  }

  return {
    content: result.content,
    finishReason: result.finishReason,
    usage: {
      inputTokens,
      outputTokens,
      totalTokens,
      source,
    },
  };
}

function isQuotaReservationResult(value: unknown): value is ChatQuotaReservationResult {
  if (typeof value !== "object" || value === null || !("allowed" in value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  if (candidate.allowed === false) {
    return (
      candidate.retryAfterSeconds === undefined ||
      (typeof candidate.retryAfterSeconds === "number" &&
        Number.isInteger(candidate.retryAfterSeconds))
    );
  }

  if (candidate.allowed !== true || typeof candidate.reservation !== "object" || candidate.reservation === null) {
    return false;
  }

  const reservation = candidate.reservation as Record<string, unknown>;
  return typeof reservation.commit === "function" && typeof reservation.release === "function";
}

/**
 * Orchestrates one explicitly selected cloud model.
 *
 * This module deliberately has no default provider and is not connected to an
 * HTTP route. The caller must validate the Guest cookie and pass only its
 * one-way digest in the context.
 */
export class ChatGateway {
  private readonly defaultOutputTokens: number;
  private readonly requestIdFactory: () => string;

  constructor(private readonly dependencies: ChatGatewayDependencies) {
    this.defaultOutputTokens = dependencies.defaultOutputTokens ?? 1_024;
    if (
      !Number.isInteger(this.defaultOutputTokens) ||
      this.defaultOutputTokens < 1 ||
      this.defaultOutputTokens > 2_048
    ) {
      throw new Error("Chat Gateway default output limit is invalid.");
    }

    this.requestIdFactory = dependencies.requestIdFactory ?? (() => crypto.randomUUID());
  }

  async complete(body: string, context: ChatGatewayContext): Promise<ChatCompletionResponse> {
    const requestId = this.requestIdFactory();

    if (!context.guestSessionDigest) {
      throw new ChatGatewayError(
        "guest_session_required",
        "نشست مهمان معتبر لازم است.",
        { status: 401, retryable: false },
      );
    }

    const request = parseChatRequest(body);

    if (request.stream) {
      throw new ChatGatewayError(
        "invalid_request",
        "پخش جریانی در این مرحله فعال نشده است.",
        { status: 400, retryable: false },
      );
    }

    const model = this.dependencies.models.getGuestModel(request.model_id);
    if (!model) {
      throw new ChatGatewayError("model_not_found", "مدل انتخاب‌شده در دسترس این حساب نیست.", {
        status: 404,
        retryable: false,
      });
    }

    if (model.status !== "available") {
      throw unavailable();
    }

    if (
      request.cloud_data_consent.provider_id !== model.providerId ||
      request.cloud_data_consent.disclosure_version !== model.disclosureVersion
    ) {
      throw new ChatGatewayError(
        "consent_required",
        "تأییدیهٔ پردازش ابری با ارائه‌دهندهٔ انتخاب‌شده مطابقت ندارد.",
        { status: 400, retryable: false },
      );
    }

    const provider = this.dependencies.providers.get(model.providerId);
    if (!provider || provider.providerId !== model.providerId) {
      throw new ChatGatewayError(
        "gateway_not_configured",
        "اتصال مدل انتخاب‌شده هنوز پیکربندی نشده است.",
        { status: 503, retryable: false },
      );
    }

    if (!model.capabilities.text || !model.capabilities.multiTurn) {
      throw new ChatGatewayError(
        "gateway_not_configured",
        "قابلیت چت این مدل هنوز پیکربندی نشده است.",
        { status: 503, retryable: false },
      );
    }

    if (
      request.max_output_tokens !== undefined &&
      request.max_output_tokens > model.limits.maxOutputTokens
    ) {
      throw new ChatGatewayError(
        "invalid_request",
        "حداکثر توکن خروجی از سقف مدل انتخاب‌شده بیشتر است.",
        { status: 400, retryable: false },
      );
    }

    const maxOutputTokens =
      request.max_output_tokens ?? Math.min(this.defaultOutputTokens, model.limits.maxOutputTokens);

    let reservationResult: ChatQuotaReservationResult;
    try {
      const result: unknown = await this.dependencies.quota.reserve({
        guestSessionDigest: context.guestSessionDigest,
        modelId: model.id,
        providerId: model.providerId,
        maxOutputTokens,
        inputCharacters: countChatInputCharacters(request.messages),
      });
      if (!isQuotaReservationResult(result)) {
        throw new Error("Invalid quota reservation result.");
      }
      reservationResult = result;
    } catch (error) {
      // Preserve typed session/quota errors. Unknown storage failures stay closed.
      if (error instanceof ChatGatewayError) throw error;
      throw new ChatGatewayError(
        "gateway_not_configured",
        "سامانهٔ کنترل سهمیه در دسترس نیست؛ درخواست اجرا نشد.",
        { status: 503, retryable: false },
      );
    }

    if (!reservationResult.allowed) {
      const retryAfterSeconds =
        Number.isInteger(reservationResult.retryAfterSeconds) &&
        (reservationResult.retryAfterSeconds ?? 0) > 0
          ? reservationResult.retryAfterSeconds
          : undefined;
      throw new ChatGatewayError("quota_exceeded", "سهمیهٔ فعلی درخواست کافی نیست.", {
        status: 429,
        retryable: true,
        ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
      });
    }
    const reservation: ChatQuotaReservation = reservationResult.reservation;

    let normalized: ReturnType<typeof normalizeProviderResult>;
    try {
      const providerResult = await provider.generate({
        modelId: model.id,
        messages: request.messages,
        maxOutputTokens,
        locale: request.locale,
        ...(context.signal ? { signal: context.signal } : {}),
      });
      normalized = normalizeProviderResult(providerResult);
    } catch (error) {
      // The adapter was invoked, so the upstream may already have processed
      // or charged for the request. Settle conservatively at the reserved
      // output ceiling instead of releasing quota on an ambiguous outcome.
      try {
        await reservation.commit({
          inputTokens: null,
          outputTokens: null,
          totalTokens: null,
          source: "unavailable",
        });
      } catch {
        // The upstream outcome is still ambiguous. Do not release capacity or
        // encourage an automatic retry when settlement could not be recorded.
        throw new ChatGatewayError(
          "gateway_not_configured",
          "ثبت وضعیت مصرف کامل نشد؛ برای جلوگیری از اجرای دوباره، درخواست را خودکار تکرار نکنید.",
          { status: 503, retryable: false },
        );
      }

      throw mapProviderFailure(error);
    }

    try {
      await reservation.commit(normalized.usage);
    } catch {
      // The provider may already have processed the request. Do not release
      // the reservation or invite an automatic retry after a settlement error.
      throw new ChatGatewayError(
        "gateway_not_configured",
        "ثبت مصرف درخواست کامل نشد؛ برای جلوگیری از اجرای دوباره، درخواست را خودکار تکرار نکنید.",
        { status: 503, retryable: false },
      );
    }

    return {
      request_id: requestId,
      model: {
        id: model.id,
        provider_id: model.providerId,
      },
      message: {
        role: "assistant",
        content: normalized.content,
      },
      finish_reason: normalized.finishReason,
      usage: normalized.usage,
    };
  }
}
