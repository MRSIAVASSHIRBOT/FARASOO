import { ChatGatewayError } from "./errors";
import type {
  ChatQuotaManager,
  ChatQuotaReservation,
  ChatQuotaReservationResult,
  ChatUsage,
} from "./types";
import type { ChatD1Database } from "./d1-types";

export type DailyGuestChatQuotaLimits = {
  maxRequestsPerUtcDay: number;
  maxInputCharactersPerUtcDay: number;
  maxOutputTokensPerUtcDay: number;
};

export type D1ChatQuotaOptions = {
  now?: () => number;
  reservationTtlSeconds?: number;
  cleanupBatchSize?: number;
  /** Server-owned aggregate daily ceilings keyed by provider ID. */
  providerLimits?: Record<string, DailyGuestChatQuotaLimits>;
};

const IDENTIFIER = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,63}$/;
const SESSION_DIGEST = /^[a-f0-9]{64}$/;

function assertPositiveInteger(value: number, field: string, maximum = Number.MAX_SAFE_INTEGER): void {
  if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
    throw new RangeError(`Invalid chat quota setting: ${field}`);
  }
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

function secondsUntilNextUtcDay(now: number): number {
  const date = new Date(now);
  const nextUtcDay = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1);
  return Math.max(1, Math.ceil((nextUtcDay - now) / 1_000));
}

export class D1ChatQuotaManager implements ChatQuotaManager {
  private readonly now: () => number;
  private readonly reservationTtlSeconds: number;
  private readonly cleanupBatchSize: number;
  private readonly providerLimits: ReadonlyMap<string, DailyGuestChatQuotaLimits>;

  constructor(
    private readonly db: ChatD1Database,
    private readonly limits: DailyGuestChatQuotaLimits,
    options: D1ChatQuotaOptions = {},
  ) {
    assertPositiveInteger(limits.maxRequestsPerUtcDay, "maxRequestsPerUtcDay");
    assertPositiveInteger(limits.maxInputCharactersPerUtcDay, "maxInputCharactersPerUtcDay", 48_000);
    assertPositiveInteger(limits.maxOutputTokensPerUtcDay, "maxOutputTokensPerUtcDay", 100_000);

    this.now = options.now ?? Date.now;
    this.reservationTtlSeconds = options.reservationTtlSeconds ?? 10 * 60;
    this.cleanupBatchSize = options.cleanupBatchSize ?? 100;
    const providerLimits = options.providerLimits ?? {};
    for (const [providerId, providerLimit] of Object.entries(providerLimits)) {
      if (!IDENTIFIER.test(providerId)) {
        throw new RangeError("Invalid chat provider quota identifier.");
      }
      assertPositiveInteger(providerLimit.maxRequestsPerUtcDay, `${providerId}.maxRequestsPerUtcDay`);
      assertPositiveInteger(
        providerLimit.maxInputCharactersPerUtcDay,
        `${providerId}.maxInputCharactersPerUtcDay`,
        48_000_000,
      );
      assertPositiveInteger(
        providerLimit.maxOutputTokensPerUtcDay,
        `${providerId}.maxOutputTokensPerUtcDay`,
        100_000_000,
      );
    }
    this.providerLimits = new Map(Object.entries(providerLimits));

    assertPositiveInteger(this.reservationTtlSeconds, "reservationTtlSeconds", 60 * 60);
    assertPositiveInteger(this.cleanupBatchSize, "cleanupBatchSize", 500);
  }

  async reserve(input: {
    guestSessionDigest: string;
    modelId: string;
    providerId: string;
    maxOutputTokens: number;
    inputCharacters: number;
  }): Promise<ChatQuotaReservationResult> {
    if (
      !SESSION_DIGEST.test(input.guestSessionDigest) ||
      !IDENTIFIER.test(input.modelId) ||
      !IDENTIFIER.test(input.providerId)
    ) {
      throw new ChatGatewayError("guest_session_required", "نشست مهمان معتبر لازم است.", {
        status: 401,
        retryable: false,
      });
    }

    assertPositiveInteger(input.maxOutputTokens, "maxOutputTokens", 2_048);
    assertPositiveInteger(input.inputCharacters, "inputCharacters", 48_000);

    const providerLimit = this.providerLimits.get(input.providerId);
    if (!providerLimit) {
      throw new ChatGatewayError(
        "gateway_not_configured",
        "سهمیهٔ سراسری Provider برای این مدل پیکربندی نشده است.",
        { status: 503, retryable: false },
      );
    }

    const now = this.now();
    if (!Number.isSafeInteger(now)) {
      throw new Error("Quota clock returned an invalid timestamp.");
    }

    const nowIso = new Date(now).toISOString();
    const windowDate = nowIso.slice(0, 10);
    const expiresAt = new Date(now + this.reservationTtlSeconds * 1_000).toISOString();

    // Expired reservations are released in bounded batches. The migration
    // triggers return their reserved counters to the daily quota bucket.
    await this.db
      .prepare(
        `UPDATE chat_guest_quota_reservations
         SET state = 'released', updated_at = ?
         WHERE reservation_id IN (
           SELECT reservation_id
           FROM chat_guest_quota_reservations
           WHERE state = 'reserved' AND expires_at <= ?
           ORDER BY expires_at ASC
           LIMIT ?
         )`,
      )
      .bind(nowIso, nowIso, this.cleanupBatchSize)
      .run();

    // This upsert creates the per-session UTC-day bucket or refreshes policy
    // limits without resetting any already-used or reserved counters.
    await this.db
      .prepare(
        `INSERT INTO chat_guest_quota_windows (
           window_date, session_digest,
           max_requests, max_input_characters, max_output_tokens,
           updated_at
         ) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(window_date, session_digest) DO UPDATE SET
           max_requests = excluded.max_requests,
           max_input_characters = excluded.max_input_characters,
           max_output_tokens = excluded.max_output_tokens,
           updated_at = excluded.updated_at`,
      )
      .bind(
        windowDate,
        input.guestSessionDigest,
        this.limits.maxRequestsPerUtcDay,
        this.limits.maxInputCharactersPerUtcDay,
        this.limits.maxOutputTokensPerUtcDay,
        nowIso,
      )
      .run();

    // A provider-wide UTC-day window is shared by every Guest session. This
    // prevents clearing the Guest cookie from resetting the upstream budget.
    await this.db
      .prepare(
        `INSERT INTO chat_provider_quota_windows (
           window_date, provider_id,
           max_requests, max_input_characters, max_output_tokens,
           updated_at
         ) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(window_date, provider_id) DO UPDATE SET
           max_requests = excluded.max_requests,
           max_input_characters = excluded.max_input_characters,
           max_output_tokens = excluded.max_output_tokens,
           updated_at = excluded.updated_at`,
      )
      .bind(
        windowDate,
        input.providerId,
        providerLimit.maxRequestsPerUtcDay,
        providerLimit.maxInputCharactersPerUtcDay,
        providerLimit.maxOutputTokensPerUtcDay,
        nowIso,
      )
      .run();

    const reservationId = crypto.randomUUID();

    try {
      // The BEFORE INSERT trigger performs the session and quota checks and
      // the AFTER INSERT trigger increments counters in this same SQL write.
      await this.db
        .prepare(
          `INSERT INTO chat_guest_quota_reservations (
             reservation_id, window_date, session_digest,
             model_id, provider_id, input_characters, max_output_tokens,
             state, actual_output_tokens, created_at, expires_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, 'reserved', NULL, ?, ?, ?)`,
        )
        .bind(
          reservationId,
          windowDate,
          input.guestSessionDigest,
          input.modelId,
          input.providerId,
          input.inputCharacters,
          input.maxOutputTokens,
          nowIso,
          expiresAt,
          nowIso,
        )
        .run();
    } catch (error) {
      const message = errorMessage(error);
      if (message.includes("provider_quota_unconfigured")) {
        throw new ChatGatewayError(
          "gateway_not_configured",
          "سهمیهٔ سراسری Provider هنوز در D1 آماده نشده است.",
          { status: 503, retryable: false },
        );
      }
      if (message.includes("quota_exceeded") || message.includes("provider_quota_exceeded")) {
        return {
          allowed: false,
          retryAfterSeconds: secondsUntilNextUtcDay(now),
        };
      }
      if (message.includes("guest_session_invalid")) {
        throw new ChatGatewayError("guest_session_required", "نشست مهمان منقضی یا لغو شده است.", {
          status: 401,
          retryable: false,
        });
      }
      throw new Error("Chat quota reservation could not be stored.");
    }

    let finalized = false;
    const reservation: ChatQuotaReservation = {
      commit: async (usage: ChatUsage) => {
        if (finalized) throw new Error("Chat quota reservation is already finalized.");

        // When token usage is unavailable, conservatively charge the entire
        // reserved output amount. Never invent a lower token count.
        const actualOutputTokens = usage.outputTokens ?? input.maxOutputTokens;
        if (
          !Number.isSafeInteger(actualOutputTokens) ||
          actualOutputTokens < 0 ||
          actualOutputTokens > input.maxOutputTokens
        ) {
          throw new Error("Provider output exceeded its reserved quota.");
        }

        const completedAt = new Date(this.now()).toISOString();
        // RETURNING reports only the target reservation row. D1's
        // meta.changes also includes trigger side effects on quota windows.
        const updated = await this.db
          .prepare(
            `UPDATE chat_guest_quota_reservations
             SET state = 'committed', actual_output_tokens = ?, updated_at = ?
             WHERE reservation_id = ?
               AND state = 'reserved'
               AND expires_at > ?
             RETURNING reservation_id`,
          )
          .bind(actualOutputTokens, completedAt, reservationId, completedAt)
          .first<{ reservation_id: string }>();

        if (!updated) {
          throw new Error("Chat quota reservation expired or was already finalized.");
        }
        finalized = true;
      },
      release: async () => {
        if (finalized) return;
        const releasedAt = new Date(this.now()).toISOString();
        // RETURNING distinguishes a direct reservation transition from
        // trigger updates to the aggregate quota counters. A concurrent expiry
        // sweep may already have released it; a missing row is an idempotent no-op.
        await this.db
          .prepare(
            `UPDATE chat_guest_quota_reservations
             SET state = 'released', updated_at = ?
             WHERE reservation_id = ? AND state = 'reserved'
             RETURNING reservation_id`,
          )
          .bind(releasedAt, reservationId)
          .first<{ reservation_id: string }>();
        finalized = true;
      },
    };

    return { allowed: true, reservation };
  }
}
