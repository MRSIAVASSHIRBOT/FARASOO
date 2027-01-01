import { describe, expect, it } from "vitest";
import { getGoogleSocialProviders, hasTrustedAdultEligibility, PUBLIC_SIGN_UP_ENABLED } from "./auth.server";

describe("Google OAuth provider configuration", () => {
  it("does not enable Google when the client ID is missing", () => {
    expect(getGoogleSocialProviders({ GOOGLE_CLIENT_SECRET: "secret" })).toBeUndefined();
  });

  it("does not enable Google when the client secret is missing", () => {
    expect(getGoogleSocialProviders({ GOOGLE_CLIENT_ID: "client-id" })).toBeUndefined();
  });

  it("requires a verified Google email before creating a session", () => {
    expect(getGoogleSocialProviders({
      GOOGLE_CLIENT_ID: "client-id",
      GOOGLE_CLIENT_SECRET: "secret",
    })).toEqual({
      google: {
        clientId: "client-id",
        clientSecret: "secret",
        requireEmailVerification: true,
        disableSignUp: true,
        disableImplicitSignUp: true,
      },
    });
  });
});

describe("public account creation policy", () => {
  it("keeps public sign-up disabled until trusted eligibility checks are reviewed", () => {
    expect(PUBLIC_SIGN_UP_ENABLED).toBe(false);
  });
});

describe("trusted adult eligibility", () => {
  it("accepts only a valid server-stored verification timestamp", () => {
    expect(hasTrustedAdultEligibility("2026-12-31T12:00:00.000Z")).toBe(true);
    expect(hasTrustedAdultEligibility("2026")).toBe(false);
    expect(hasTrustedAdultEligibility(null)).toBe(false);
    expect(hasTrustedAdultEligibility("")).toBe(false);
    expect(hasTrustedAdultEligibility("not-a-date")).toBe(false);
    expect(hasTrustedAdultEligibility(123)).toBe(false);
  });
});
