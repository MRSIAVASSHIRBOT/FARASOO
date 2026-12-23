import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
import type { ChatD1Database } from "../app/lib/chat/d1-types";
import { D1ChatQuotaManager } from "../app/lib/chat/d1-quota";
import type { D1ChatQuotaOptions } from "../app/lib/chat/d1-quota";
import {
  createGuestSession,
  pruneExpiredGuestSessions,
  resolveGuestSession,
  revokeGuestSession,
} from "../app/lib/chat/guest-session";
import type { ChatQuotaReservation } from "../app/lib/chat/types";

const db = (env as unknown as { DB: ChatD1Database }).DB;
const baseNow = Date.parse("2026-12-24T00:00:00.000Z");
const createdDigests: string[] = [];

type QuotaWindowRow = {
  used_requests: number;
  reserved_requests: number;
  used_input_characters: number;
  reserved_input_characters: number;
  used_output_tokens: number;
  reserved_output_tokens: number;
};

async function newSession(options: { ttlSeconds?: number; now?: number } = {}) {
  const session = await createGuestSession(db, {
    now: options.now ?? baseNow,
    ...(options.ttlSeconds === undefined ? {} : { ttlSeconds: options.ttlSeconds }),
  });
  createdDigests.push(session.sessionDigest);
  return session;
}

function cookiePair(setCookie: string): string {
  return setCookie.split(";", 1)[0] ?? "";
}

function quotaManager(
  sessionLimits: {
    maxRequestsPerUtcDay: number;
    maxInputCharactersPerUtcDay: number;
    maxOutputTokensPerUtcDay: number;
  },
  options: D1ChatQuotaOptions = {},
) {
  return new D1ChatQuotaManager(db, sessionLimits, {
    ...options,
    providerLimits: options.providerLimits ?? { "test-provider": sessionLimits },
  });
}

async function successfulReservation(
  manager: D1ChatQuotaManager,
  sessionDigest: string,
  inputCharacters = 10,
  maxOutputTokens = 10,
): Promise<ChatQuotaReservation> {
  const result = await manager.reserve({
    guestSessionDigest: sessionDigest,
    modelId: "test-model",
    providerId: "test-provider",
    inputCharacters,
    maxOutputTokens,
  });
  if (!result.allowed) throw new Error("Expected the test quota reservation to be allowed.");
  return result.reservation;
}

afterEach(async () => {
  for (const digest of createdDigests.splice(0)) {
    await db
      .prepare("DELETE FROM chat_guest_sessions WHERE session_digest = ?")
      .bind(digest)
      .run();
  }

  await db
    .prepare("DELETE FROM chat_provider_quota_windows WHERE window_date = ?")
    .bind(new Date(baseNow).toISOString().slice(0, 10))
    .run();
});

describe("Guest chat sessions on D1", () => {
  it("issues a host-only HttpOnly cookie and stores only a SHA-256 digest", async () => {
    const session = await newSession();

    expect(session.sessionDigest).toMatch(/^[a-f0-9]{64}$/);
    expect(session.setCookie).toMatch(/^__Host-farasoo_chat_guest=[A-Za-z0-9_-]{43};/);
    expect(session.setCookie).toContain("Path=/");
    expect(session.setCookie).toContain("Secure");
    expect(session.setCookie).toContain("HttpOnly");
    expect(session.setCookie).toContain("SameSite=Lax");
    expect(session.setCookie).toContain("Max-Age=43200");
    expect(session.setCookie).not.toContain("Domain=");
    expect(session.setCookie).not.toContain(session.sessionDigest);
  });

  it("resolves a valid cookie but rejects missing, duplicate and expired cookies", async () => {
    const session = await newSession();
    const cookie = cookiePair(session.setCookie);

    await expect(resolveGuestSession(db, cookie, baseNow + 1)).resolves.toBe(session.sessionDigest);
    await expect(resolveGuestSession(db, null, baseNow + 1)).resolves.toBeNull();
    await expect(resolveGuestSession(db, `${cookie}; ${cookie}`, baseNow + 1)).resolves.toBeNull();
    await expect(
      resolveGuestSession(db, cookie, baseNow + 12 * 60 * 60 * 1_000 + 1),
    ).resolves.toBeNull();
  });

  it("rejects a revoked session even when the cookie has not expired", async () => {
    const session = await newSession();
    const revoked = await revokeGuestSession(db, session.sessionDigest, baseNow + 1);

    expect(revoked).toBe(true);
    await expect(
      resolveGuestSession(db, cookiePair(session.setCookie), baseNow + 2),
    ).resolves.toBeNull();
    await expect(revokeGuestSession(db, session.sessionDigest, baseNow + 3)).resolves.toBe(false);
  });

  it("supports a bounded configurable session lifetime", async () => {
    const session = await newSession({ ttlSeconds: 120 });
    await expect(
      resolveGuestSession(db, cookiePair(session.setCookie), baseNow + 119_000),
    ).resolves.toBe(session.sessionDigest);
    await expect(
      resolveGuestSession(db, cookiePair(session.setCookie), baseNow + 121_000),
    ).resolves.toBeNull();
  });

  it("prunes expired sessions and cascades their quota metadata", async () => {
    const session = await newSession({ ttlSeconds: 120 });
    const removed = await pruneExpiredGuestSessions(db, baseNow + 121_000);

    expect(removed).toBeGreaterThanOrEqual(1);
    const row = await db
      .prepare("SELECT session_digest FROM chat_guest_sessions WHERE session_digest = ?")
      .bind(session.sessionDigest)
      .first<{ session_digest: string }>();
    expect(row).toBeNull();
  });

  it("keeps an expired session while its quota reservation is still active", async () => {
    const session = await newSession({ ttlSeconds: 60 });
    const manager = quotaManager(
      {
        maxRequestsPerUtcDay: 2,
        maxInputCharactersPerUtcDay: 500,
        maxOutputTokensPerUtcDay: 50,
      },
      { now: () => baseNow, reservationTtlSeconds: 600 },
    );
    const reservation = await successfulReservation(manager, session.sessionDigest, 12, 12);

    const whileInFlight = await pruneExpiredGuestSessions(db, baseNow + 61_000);
    expect(whileInFlight).toBe(0);

    const stillStored = await db
      .prepare("SELECT session_digest FROM chat_guest_sessions WHERE session_digest = ?")
      .bind(session.sessionDigest)
      .first<{ session_digest: string }>();
    expect(stillStored?.session_digest).toBe(session.sessionDigest);

    const afterReservationExpiry = await pruneExpiredGuestSessions(db, baseNow + 601_000);
    expect(afterReservationExpiry).toBe(1);

    const removed = await db
      .prepare("SELECT session_digest FROM chat_guest_sessions WHERE session_digest = ?")
      .bind(session.sessionDigest)
      .first<{ session_digest: string }>();
    expect(removed).toBeNull();

    // The local reservation handle is now finalized by the bounded expiry sweep.
    await reservation.release();
  });
});

describe("D1 daily Guest quota reservations", () => {
  it("commits bounded usage and denies another request after the daily request cap", async () => {
    const session = await newSession();
    const manager = quotaManager(
      {
        maxRequestsPerUtcDay: 1,
        maxInputCharactersPerUtcDay: 500,
        maxOutputTokensPerUtcDay: 50,
      },
      { now: () => baseNow },
    );

    const reservation = await successfulReservation(manager, session.sessionDigest, 15, 20);
    await reservation.commit({
      inputTokens: 9,
      outputTokens: 7,
      totalTokens: 16,
      source: "provider_reported",
    });

    const bucket = await db
      .prepare(
        `SELECT used_requests, reserved_requests,
                used_input_characters, reserved_input_characters,
                used_output_tokens, reserved_output_tokens
         FROM chat_guest_quota_windows
         WHERE window_date = ? AND session_digest = ?`,
      )
      .bind("2026-12-24", session.sessionDigest)
      .first<QuotaWindowRow>();

    expect(bucket).toMatchObject({
      used_requests: 1,
      reserved_requests: 0,
      used_input_characters: 15,
      reserved_input_characters: 0,
      used_output_tokens: 7,
      reserved_output_tokens: 0,
    });

    const denied = await manager.reserve({
      guestSessionDigest: session.sessionDigest,
      modelId: "test-model",
      providerId: "test-provider",
      inputCharacters: 1,
      maxOutputTokens: 1,
    });
    expect(denied).toMatchObject({ allowed: false });
  });

  it("releases unused reservation capacity exactly once", async () => {
    const session = await newSession();
    const manager = quotaManager(
      {
        maxRequestsPerUtcDay: 1,
        maxInputCharactersPerUtcDay: 500,
        maxOutputTokensPerUtcDay: 50,
      },
      { now: () => baseNow },
    );

    const first = await successfulReservation(manager, session.sessionDigest, 20, 20);
    await first.release();
    await first.release();

    const bucket = await db
      .prepare(
        `SELECT used_requests, reserved_requests,
                used_input_characters, reserved_input_characters,
                used_output_tokens, reserved_output_tokens
         FROM chat_guest_quota_windows
         WHERE window_date = ? AND session_digest = ?`,
      )
      .bind("2026-12-24", session.sessionDigest)
      .first<QuotaWindowRow>();

    expect(bucket).toMatchObject({
      used_requests: 0,
      reserved_requests: 0,
      used_input_characters: 0,
      reserved_input_characters: 0,
      used_output_tokens: 0,
      reserved_output_tokens: 0,
    });

    await expect(successfulReservation(manager, session.sessionDigest)).resolves.toBeDefined();
  });

  it("enforces the cap atomically under concurrent requests", async () => {
    const session = await newSession();
    const manager = quotaManager(
      {
        maxRequestsPerUtcDay: 2,
        maxInputCharactersPerUtcDay: 1_000,
        maxOutputTokensPerUtcDay: 100,
      },
      { now: () => baseNow },
    );

    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        manager.reserve({
          guestSessionDigest: session.sessionDigest,
          modelId: "test-model",
          providerId: "test-provider",
          inputCharacters: 10,
          maxOutputTokens: 5,
        }),
      ),
    );

    const granted = results.filter(
      (result): result is Extract<typeof result, { allowed: true }> => result.allowed,
    );
    const denied = results.filter((result) => !result.allowed);

    expect(granted).toHaveLength(2);
    expect(denied).toHaveLength(6);
    await Promise.all(granted.map((result) => result.reservation.release()));
  });

  it("releases expired reservations before evaluating a new request", async () => {
    const session = await newSession();
    const managerAtStart = quotaManager(
      {
        maxRequestsPerUtcDay: 1,
        maxInputCharactersPerUtcDay: 500,
        maxOutputTokensPerUtcDay: 50,
      },
      { now: () => baseNow, reservationTtlSeconds: 60 },
    );
    const expired = await successfulReservation(managerAtStart, session.sessionDigest, 10, 10);

    const managerAfterExpiry = quotaManager(
      {
        maxRequestsPerUtcDay: 1,
        maxInputCharactersPerUtcDay: 500,
        maxOutputTokensPerUtcDay: 50,
      },
      { now: () => baseNow + 61_000, reservationTtlSeconds: 60 },
    );

    const next = await successfulReservation(managerAfterExpiry, session.sessionDigest, 10, 10);
    await expired.release();
    await next.release();
  });

  it("rejects output usage above the reservation ceiling at the D1 trigger boundary", async () => {
    const session = await newSession();
    const manager = quotaManager(
      {
        maxRequestsPerUtcDay: 2,
        maxInputCharactersPerUtcDay: 500,
        maxOutputTokensPerUtcDay: 50,
      },
      { now: () => baseNow },
    );
    const reservation = await successfulReservation(manager, session.sessionDigest, 10, 8);
    const row = await db
      .prepare(
        `SELECT reservation_id
         FROM chat_guest_quota_reservations
         WHERE session_digest = ? AND state = 'reserved'`,
      )
      .bind(session.sessionDigest)
      .first<{ reservation_id: string }>();

    expect(row).not.toBeNull();
    await expect(
      db
        .prepare(
          `UPDATE chat_guest_quota_reservations
           SET state = 'committed', actual_output_tokens = ?, updated_at = ?
           WHERE reservation_id = ? AND state = 'reserved'`,
        )
        .bind(9, new Date(baseNow + 1_000).toISOString(), row!.reservation_id)
        .run(),
    ).rejects.toThrow(/chat_quota_output_overrun/);

    await reservation.release();
  });

  it("fails closed when no server-owned Provider quota policy exists", async () => {
    const session = await newSession();
    const manager = new D1ChatQuotaManager(
      db,
      {
        maxRequestsPerUtcDay: 5,
        maxInputCharactersPerUtcDay: 1_000,
        maxOutputTokensPerUtcDay: 100,
      },
      { now: () => baseNow },
    );

    await expect(
      manager.reserve({
        guestSessionDigest: session.sessionDigest,
        modelId: "test-model",
        providerId: "test-provider",
        inputCharacters: 10,
        maxOutputTokens: 10,
      }),
    ).rejects.toMatchObject({ code: "gateway_not_configured", status: 503 });

    const window = await db
      .prepare("SELECT provider_id FROM chat_provider_quota_windows WHERE window_date = ?")
      .bind(new Date(baseNow).toISOString().slice(0, 10))
      .first<{ provider_id: string }>();
    expect(window).toBeNull();
  });

  it("enforces one shared daily Provider budget across different Guest sessions", async () => {
    const firstSession = await newSession();
    const secondSession = await newSession();
    const manager = quotaManager(
      {
        maxRequestsPerUtcDay: 5,
        maxInputCharactersPerUtcDay: 1_000,
        maxOutputTokensPerUtcDay: 100,
      },
      {
        now: () => baseNow,
        providerLimits: {
          "test-provider": {
            maxRequestsPerUtcDay: 1,
            maxInputCharactersPerUtcDay: 100,
            maxOutputTokensPerUtcDay: 20,
          },
          "other-provider": {
            maxRequestsPerUtcDay: 1,
            maxInputCharactersPerUtcDay: 100,
            maxOutputTokensPerUtcDay: 20,
          },
        },
      },
    );

    const first = await successfulReservation(manager, firstSession.sessionDigest, 12, 10);
    const blockedWhileReserved = await manager.reserve({
      guestSessionDigest: secondSession.sessionDigest,
      modelId: "test-model",
      providerId: "test-provider",
      inputCharacters: 12,
      maxOutputTokens: 10,
    });
    expect(blockedWhileReserved).toMatchObject({ allowed: false });

    await first.release();
    const afterRelease = await successfulReservation(manager, secondSession.sessionDigest, 12, 10);
    await afterRelease.commit({
      inputTokens: 4,
      outputTokens: 6,
      totalTokens: 10,
      source: "provider_reported",
    });

    const blockedAfterCommit = await manager.reserve({
      guestSessionDigest: firstSession.sessionDigest,
      modelId: "test-model",
      providerId: "test-provider",
      inputCharacters: 1,
      maxOutputTokens: 1,
    });
    expect(blockedAfterCommit).toMatchObject({ allowed: false });

    const window = await db
      .prepare(
        `SELECT used_requests, reserved_requests,
                used_input_characters, reserved_input_characters,
                used_output_tokens, reserved_output_tokens
         FROM chat_provider_quota_windows
         WHERE window_date = ? AND provider_id = ?`,
      )
      .bind(new Date(baseNow).toISOString().slice(0, 10), "test-provider")
      .first<QuotaWindowRow>();

    expect(window).toMatchObject({
      used_requests: 1,
      reserved_requests: 0,
      used_input_characters: 12,
      reserved_input_characters: 0,
      used_output_tokens: 6,
      reserved_output_tokens: 0,
    });

    const otherProvider = await manager.reserve({
      guestSessionDigest: firstSession.sessionDigest,
      modelId: "other-model",
      providerId: "other-provider",
      inputCharacters: 12,
      maxOutputTokens: 10,
    });
    expect(otherProvider).toMatchObject({ allowed: true });
    if (otherProvider.allowed) {
      await otherProvider.reservation.release();
    }
  });

  it("enforces a shared Provider cap atomically across concurrent Guest sessions", async () => {
    const sessions = await Promise.all(
      Array.from({ length: 8 }, () => newSession()),
    );
    const manager = quotaManager(
      {
        maxRequestsPerUtcDay: 10,
        maxInputCharactersPerUtcDay: 10_000,
        maxOutputTokensPerUtcDay: 1_000,
      },
      {
        now: () => baseNow,
        providerLimits: {
          "test-provider": {
            maxRequestsPerUtcDay: 2,
            maxInputCharactersPerUtcDay: 100,
            maxOutputTokensPerUtcDay: 20,
          },
        },
      },
    );

    const results = await Promise.all(
      sessions.map((session) =>
        manager.reserve({
          guestSessionDigest: session.sessionDigest,
          modelId: "test-model",
          providerId: "test-provider",
          inputCharacters: 10,
          maxOutputTokens: 5,
        }),
      ),
    );

    const granted = results.filter(
      (result): result is Extract<typeof result, { allowed: true }> => result.allowed,
    );
    const denied = results.filter((result) => !result.allowed);
    expect(granted).toHaveLength(2);
    expect(denied).toHaveLength(6);

    await Promise.all(granted.map((result) => result.reservation.release()));

    const window = await db
      .prepare(
        `SELECT used_requests, reserved_requests,
                used_input_characters, reserved_input_characters,
                used_output_tokens, reserved_output_tokens
         FROM chat_provider_quota_windows
         WHERE window_date = ? AND provider_id = ?`,
      )
      .bind(new Date(baseNow).toISOString().slice(0, 10), "test-provider")
      .first<QuotaWindowRow>();

    expect(window).toMatchObject({
      used_requests: 0,
      reserved_requests: 0,
      used_input_characters: 0,
      reserved_input_characters: 0,
      used_output_tokens: 0,
      reserved_output_tokens: 0,
    });
  });

  it("releases Provider budget when a Guest session cascades a pending reservation", async () => {
    const session = await newSession();
    const manager = quotaManager(
      {
        maxRequestsPerUtcDay: 3,
        maxInputCharactersPerUtcDay: 500,
        maxOutputTokensPerUtcDay: 50,
      },
      { now: () => baseNow },
    );

    await successfulReservation(manager, session.sessionDigest, 12, 12);

    const beforeDelete = await db
      .prepare(
        `SELECT used_requests, reserved_requests,
                used_input_characters, reserved_input_characters,
                used_output_tokens, reserved_output_tokens
         FROM chat_provider_quota_windows
         WHERE window_date = ? AND provider_id = ?`,
      )
      .bind(new Date(baseNow).toISOString().slice(0, 10), "test-provider")
      .first<QuotaWindowRow>();
    expect(beforeDelete).toMatchObject({
      used_requests: 0,
      reserved_requests: 1,
      used_input_characters: 0,
      reserved_input_characters: 12,
      used_output_tokens: 0,
      reserved_output_tokens: 12,
    });

    await db
      .prepare("DELETE FROM chat_guest_sessions WHERE session_digest = ?")
      .bind(session.sessionDigest)
      .run();

    const afterDelete = await db
      .prepare(
        `SELECT used_requests, reserved_requests,
                used_input_characters, reserved_input_characters,
                used_output_tokens, reserved_output_tokens
         FROM chat_provider_quota_windows
         WHERE window_date = ? AND provider_id = ?`,
      )
      .bind(new Date(baseNow).toISOString().slice(0, 10), "test-provider")
      .first<QuotaWindowRow>();

    expect(afterDelete).toMatchObject({
      used_requests: 0,
      reserved_requests: 0,
      used_input_characters: 0,
      reserved_input_characters: 0,
      used_output_tokens: 0,
      reserved_output_tokens: 0,
    });
  });

  it("charges the reserved output ceiling when provider token usage is unavailable", async () => {
    const session = await newSession();
    const manager = quotaManager(
      {
        maxRequestsPerUtcDay: 2,
        maxInputCharactersPerUtcDay: 500,
        maxOutputTokensPerUtcDay: 50,
      },
      { now: () => baseNow },
    );

    const reservation = await successfulReservation(manager, session.sessionDigest, 10, 12);
    await reservation.commit({
      inputTokens: null,
      outputTokens: null,
      totalTokens: null,
      source: "unavailable",
    });

    const bucket = await db
      .prepare(
        "SELECT used_output_tokens FROM chat_guest_quota_windows WHERE window_date = ? AND session_digest = ?",
      )
      .bind("2026-12-24", session.sessionDigest)
      .first<{ used_output_tokens: number }>();

    expect(bucket?.used_output_tokens).toBe(12);
  });
});
