import { describe, expect, it } from "vitest";
import { getGoogleSocialProviders } from "./auth.server";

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
      },
    });
  });
});
