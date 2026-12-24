import { afterEach, describe, expect, it } from "vitest";
import { clearAdminJwksCache, verifyAdminAccess } from "./admin-access";

const team = "fraso-team.cloudflareaccess.com";
const audience = "admin-audience-example";
const allowed = "owner@example.test";
const now = Date.parse("2026-12-24T00:00:00.000Z");

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function jsonPart(value: unknown): string {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(value)));
}
async function createSignedToken(email = allowed, overrides: Record<string, unknown> = {}) {
  const pair = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  );
  const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  const kid = "test-key-1";
  const header = jsonPart({ alg: "RS256", typ: "JWT", kid });
  const payload = jsonPart({
    iss: "https://" + team, aud: [audience], sub: "access-subject-1", email,
    exp: Math.floor(now / 1_000) + 300, nbf: Math.floor(now / 1_000) - 5, ...overrides,
  });
  const signingInput = header + "." + payload;
  const signature = await crypto.subtle.sign(
    { name: "RSASSA-PKCS1-v1_5" }, pair.privateKey, new TextEncoder().encode(signingInput),
  );
  return { token: signingInput + "." + toBase64Url(new Uint8Array(signature)), jwk: { ...jwk, kid, alg: "RS256", use: "sig" } };
}
function request(token?: string) {
  return new Request("https://farasoo.example/admin", {
    headers: token ? { "CF-Access-Jwt-Assertion": token } : {},
  });
}
const environment = {
  CF_ACCESS_TEAM_DOMAIN: team,
  CF_ACCESS_AUD: audience,
  ADMIN_ALLOWED_EMAILS: allowed,
};
afterEach(clearAdminJwksCache);

describe("Cloudflare Access admin authentication", () => {
  it("fails closed when Access configuration is missing", async () => {
    await expect(verifyAdminAccess(request(), {})).resolves.toEqual({
      ok: false, status: 503, code: "admin_access_not_configured",
    });
  });
  it("requires a signed Access assertion", async () => {
    await expect(verifyAdminAccess(request(), environment, { now })).resolves.toEqual({
      ok: false, status: 401, code: "admin_auth_required",
    });
  });
  it("accepts a signed assertion only for an allowlisted email and exact audience", async () => {
    const signed = await createSignedToken();
    const fetcher: typeof fetch = async () => new Response(
      JSON.stringify({ keys: [signed.jwk] }),
      { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "max-age=300" } },
    );
    await expect(verifyAdminAccess(request(signed.token), environment, { now, fetcher })).resolves.toMatchObject({
      ok: true, identity: { email: allowed, subject: "access-subject-1", issuer: "https://" + team },
    });
  });
  it("rejects a validly signed identity outside the admin allowlist", async () => {
    const signed = await createSignedToken("other@example.test");
    const fetcher: typeof fetch = async () => new Response(JSON.stringify({ keys: [signed.jwk] }));
    await expect(verifyAdminAccess(request(signed.token), environment, { now, fetcher })).resolves.toEqual({
      ok: false, status: 403, code: "admin_identity_not_allowed",
    });
  });
  it("rejects the wrong audience even when the signature is valid", async () => {
    const signed = await createSignedToken(allowed, { aud: ["another-app"] });
    const fetcher: typeof fetch = async () => new Response(JSON.stringify({ keys: [signed.jwk] }));
    await expect(verifyAdminAccess(request(signed.token), environment, { now, fetcher })).resolves.toEqual({
      ok: false, status: 401, code: "admin_auth_invalid",
    });
  });
  it("rejects expired tokens and altered signatures", async () => {
    const expired = await createSignedToken(allowed, { exp: Math.floor(now / 1_000) - 1 });
    const fetcher: typeof fetch = async () => new Response(JSON.stringify({ keys: [expired.jwk] }));
    await expect(verifyAdminAccess(request(expired.token), environment, { now, fetcher })).resolves.toMatchObject({
      ok: false, status: 401,
    });
    clearAdminJwksCache();
    const altered = expired.token.slice(0, -2) + "AA";
    await expect(verifyAdminAccess(request(altered), environment, { now, fetcher })).resolves.toMatchObject({
      ok: false, status: 401,
    });
  });
  it("supports the two separate page and API audiences configured for the admin surface", async () => {
    const signed = await createSignedToken(allowed, { aud: ["other-audience", audience] });
    const fetcher: typeof fetch = async () => new Response(JSON.stringify({ keys: [signed.jwk] }));
    const multiAudienceEnvironment = { ...environment, CF_ACCESS_AUD: "other-audience, " + audience };
    await expect(verifyAdminAccess(request(signed.token), multiAudienceEnvironment, { now, fetcher })).resolves.toMatchObject({
      ok: true,
      identity: { email: allowed },
    });
  });

});