import type { ChatD1Database } from "./d1-types";

export const CHAT_GUEST_COOKIE_NAME = "__Host-farasoo_chat_guest";
export const CHAT_GUEST_SESSION_TTL_SECONDS = 12 * 60 * 60;

export type CreatedGuestSession = {
  /** One-way SHA-256 digest; the raw cookie value is never returned. */
  sessionDigest: string;
  setCookie: string;
  expiresAt: string;
};

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

async function digestToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return toHex(new Uint8Array(digest));
}

function readGuestCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;

  let token: string | null = null;
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;

    const name = part.slice(0, separator).trim();
    if (name !== CHAT_GUEST_COOKIE_NAME) continue;

    // Duplicate cookie names are ambiguous and fail closed.
    if (token !== null) return null;
    token = part.slice(separator + 1).trim();
  }

  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}

/**
 * Issues a 256-bit opaque Guest cookie and stores only its SHA-256 digest.
 * The cookie is first-party, HttpOnly, Secure, SameSite=Lax and host-only.
 */
export async function createGuestSession(
  db: ChatD1Database,
  options: { now?: number; ttlSeconds?: number } = {},
): Promise<CreatedGuestSession> {
  const now = options.now ?? Date.now();
  const ttlSeconds = options.ttlSeconds ?? CHAT_GUEST_SESSION_TTL_SECONDS;

  if (
    !Number.isSafeInteger(now) ||
    !Number.isInteger(ttlSeconds) ||
    ttlSeconds < 60 ||
    ttlSeconds > 24 * 60 * 60
  ) {
    throw new RangeError("Guest session time configuration is invalid.");
  }

  const createdAt = new Date(now).toISOString();
  await pruneExpiredGuestSessions(db, now);

  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = toBase64Url(bytes);
  const sessionDigest = await digestToken(token);
  const expiresAt = new Date(now + ttlSeconds * 1_000).toISOString();

  await db
    .prepare(
      "INSERT INTO chat_guest_sessions (session_digest, created_at, expires_at) VALUES (?, ?, ?)",
    )
    .bind(sessionDigest, createdAt, expiresAt)
    .run();

  return {
    sessionDigest,
    expiresAt,
    setCookie:
      `${CHAT_GUEST_COOKIE_NAME}=${token}; Path=/; Max-Age=${ttlSeconds}; Secure; HttpOnly; SameSite=Lax`,
  };
}

/**
 * Returns only the digest of a valid session. It never returns the cookie token.
 */
export async function resolveGuestSession(
  db: ChatD1Database,
  cookieHeader: string | null,
  now = Date.now(),
): Promise<string | null> {
  const token = readGuestCookie(cookieHeader);
  if (!token || !Number.isSafeInteger(now)) return null;

  const sessionDigest = await digestToken(token);
  const nowIso = new Date(now).toISOString();
  const row = await db
    .prepare(
      `SELECT session_digest
       FROM chat_guest_sessions
       WHERE session_digest = ?
         AND revoked_at IS NULL
         AND expires_at > ?
       LIMIT 1`,
    )
    .bind(sessionDigest, nowIso)
    .first<{ session_digest: string }>();

  return row?.session_digest ?? null;
}

/**
 * Removes expired reservations and expired sessions in bounded batches.
 * Sessions with still-active reservations are preserved until those
 * reservations expire, so cleanup cannot erase an in-flight quota claim.
 */
export async function pruneExpiredGuestSessions(
  db: ChatD1Database,
  now = Date.now(),
  limit = 100,
): Promise<number> {
  if (
    !Number.isSafeInteger(now) ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 500
  ) {
    throw new RangeError("Guest session cleanup configuration is invalid.");
  }

  const nowIso = new Date(now).toISOString();

  await db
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
    .bind(nowIso, nowIso, limit)
    .run();

  const result = await db
    .prepare(
      `DELETE FROM chat_guest_sessions
       WHERE session_digest IN (
         SELECT sessions.session_digest
         FROM chat_guest_sessions AS sessions
         WHERE sessions.expires_at <= ?
           AND NOT EXISTS (
             SELECT 1
             FROM chat_guest_quota_reservations AS reservations
             WHERE reservations.session_digest = sessions.session_digest
               AND reservations.state = 'reserved'
               AND reservations.expires_at > ?
           )
         ORDER BY sessions.expires_at ASC
         LIMIT ?
       )
       RETURNING session_digest`,
    )
    .bind(nowIso, nowIso, limit)
    .all<{ session_digest: string }>();

  // D1 meta.changes includes cascaded deletes and trigger updates. Count the
  // rows returned by DELETE itself to report the number of sessions pruned.
  return result.results.length;
}

export async function revokeGuestSession(
  db: ChatD1Database,
  sessionDigest: string,
  now = Date.now(),
): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/.test(sessionDigest) || !Number.isSafeInteger(now)) return false;

  const nowIso = new Date(now).toISOString();
  const result = await db
    .prepare(
      `UPDATE chat_guest_sessions
       SET revoked_at = ?
       WHERE session_digest = ?
         AND revoked_at IS NULL`,
    )
    .bind(nowIso, sessionDigest)
    .run();

  return (result.meta?.changes ?? 0) === 1;
}
