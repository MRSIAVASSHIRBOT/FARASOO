export type AdminIdentity = {
  email: string;
  subject: string;
  issuer: string;
};
export type AdminAccessEnvironment = {
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  ADMIN_ALLOWED_EMAILS?: string;
};
export type AdminAccessResult =
  | { ok: true; identity: AdminIdentity }
  | { ok: false; status: 401 | 403 | 503; code: string };
type AccessJwk = JsonWebKey & { kid?: string; alg?: string; use?: string };
type JsonWebKeySet = { keys?: AccessJwk[] };
type JwtRecord = Record<string, unknown>;

let cachedJwks: { url: string; expiresAt: number; keys: AccessJwk[] } | null = null;
const encoder = new TextEncoder();

function decodeBase64Url(value: string): ArrayBuffer {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new TypeError("invalid_base64url");
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0)).buffer as ArrayBuffer;
}
function decodeJsonSegment(value: string): JwtRecord {
  const decoded = new TextDecoder().decode(decodeBase64Url(value));
  const parsed: unknown = JSON.parse(decoded);
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new TypeError("invalid_jwt_record");
  }
  return parsed as JwtRecord;
}
function allowedEmails(value: string): Set<string> {
  return new Set(value.split(",").map((email) => email.trim().toLowerCase())
    .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)));
}
function isTeamDomain(value: string): boolean {
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.cloudflareaccess\.com$/i.test(value);
}
async function loadJwks(url: string, fetcher: typeof fetch, now: number): Promise<AccessJwk[]> {
  if (cachedJwks && cachedJwks.url === url && cachedJwks.expiresAt > now) return cachedJwks.keys;
  const response = await fetcher(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    redirect: "error",
  });
  if (!response.ok) throw new Error("jwks_unavailable");
  const body: unknown = await response.json();
  if (body === null || typeof body !== "object" || !Array.isArray((body as JsonWebKeySet).keys)) {
    throw new Error("jwks_invalid");
  }
  const keys = (body as JsonWebKeySet).keys!.filter((key) =>
    key.kty === "RSA" && typeof key.kid === "string" && key.alg === "RS256",
  );
  if (keys.length === 0) throw new Error("jwks_no_signing_keys");
  const cacheControl = response.headers.get("Cache-Control") ?? "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSeconds = maxAgeMatch ? Math.min(600, Math.max(60, Number(maxAgeMatch[1]))) : 300;
  cachedJwks = { url, keys, expiresAt: now + maxAgeSeconds * 1_000 };
  return keys;
}

/** Verifies Cloudflare Access's signed assertion at the Worker boundary. */
export async function verifyAdminAccess(
  request: Request,
  environment: AdminAccessEnvironment,
  options: { now?: number; fetcher?: typeof fetch } = {},
): Promise<AdminAccessResult> {
  const teamDomain = environment.CF_ACCESS_TEAM_DOMAIN?.trim().toLowerCase() ?? "";
  const audiences = new Set(
    (environment.CF_ACCESS_AUD ?? "").split(",").map((value) => value.trim()).filter(Boolean),
  );
  const allowlist = allowedEmails(environment.ADMIN_ALLOWED_EMAILS ?? "");
  if (!isTeamDomain(teamDomain) || audiences.size === 0 || allowlist.size === 0) {
    return { ok: false, status: 503, code: "admin_access_not_configured" };
  }

  const token = request.headers.get("CF-Access-Jwt-Assertion");
  if (!token || token.length > 12_000) {
    return { ok: false, status: 401, code: "admin_auth_required" };
  }

  try {
    const parts = token.split(".");
    if (parts.length !== 3 || parts.some((part) => part.length === 0)) throw new TypeError("invalid_jwt");
    const header = decodeJsonSegment(parts[0]);
    const claims = decodeJsonSegment(parts[1]);
    if (header.alg !== "RS256" || typeof header.kid !== "string") throw new TypeError("invalid_jwt_algorithm");

    const now = options.now ?? Date.now();
    const nowSeconds = Math.floor(now / 1_000);
    const issuer = "https://" + teamDomain;
    const tokenAudiences = typeof claims.aud === "string"
      ? [claims.aud]
      : Array.isArray(claims.aud)
        ? claims.aud.filter((value): value is string => typeof value === "string")
        : [];

    if (
      claims.iss !== issuer ||
      !tokenAudiences.some((value) => audiences.has(value)) ||
      typeof claims.exp !== "number" ||
      claims.exp <= nowSeconds ||
      (typeof claims.nbf === "number" && claims.nbf > nowSeconds + 60) ||
      (typeof claims.iat === "number" && claims.iat > nowSeconds + 60) ||
      typeof claims.sub !== "string" ||
      claims.sub.length < 1 ||
      claims.sub.length > 512 ||
      typeof claims.email !== "string"
    ) throw new TypeError("invalid_jwt_claims");

    const email = claims.email.trim().toLowerCase();
    if (!allowlist.has(email)) return { ok: false, status: 403, code: "admin_identity_not_allowed" };

    const jwksUrl = "https://" + teamDomain + "/cdn-cgi/access/certs";
    const keys = await loadJwks(jwksUrl, options.fetcher ?? fetch, now);
    const jwk = keys.find((key) => key.kid === header.kid);
    if (!jwk) throw new TypeError("unknown_jwt_key");
    const publicKey = await crypto.subtle.importKey(
      "jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"],
    );
    const verified = await crypto.subtle.verify(
      { name: "RSASSA-PKCS1-v1_5" },
      publicKey,
      decodeBase64Url(parts[2]),
      encoder.encode(parts[0] + "." + parts[1]),
    );
    if (!verified) throw new TypeError("invalid_jwt_signature");
    return { ok: true, identity: { email, subject: claims.sub, issuer } };
  } catch {
    return { ok: false, status: 401, code: "admin_auth_invalid" };
  }
}
export function clearAdminJwksCache(): void {
  cachedJwks = null;
}
