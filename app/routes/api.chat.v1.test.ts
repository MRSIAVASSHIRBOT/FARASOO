import { RouterContextProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { cloudflareContext } from "../lib/cloudflare-context";
import { action as createGuestSession } from "./api.chat.v1.guest-session";
import { action as createCompletion } from "./api.chat.v1.completions";
import { loader as listModels } from "./api.chat.v1.models";

function makeContext(env: Record<string, unknown> = {}) {
  const context = new RouterContextProvider();
  context.set(cloudflareContext, {
    env: env as never,
    ctx: {} as never,
  });
  return context;
}

function postRequest(path: string, origin = "https://farasoo.example") {
  return new Request("https://farasoo.example" + path, {
    method: "POST",
    headers: {
      Origin: origin,
      "Sec-Fetch-Site": origin === "https://farasoo.example" ? "same-origin" : "cross-site",
    },
  });
}

describe("FARASOO Chat API resource routes", () => {
  it("keeps Guest session creation disabled unless its dedicated flag is enabled", async () => {
    const response = await createGuestSession({
      request: postRequest("/api/chat/v1/guest-session"),
      context: makeContext(),
    } as never);

    expect(response.status).toBe(503);
    expect(response.headers.get("Set-Cookie")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      error: { code: "gateway_not_configured" },
    });
  });

  it("rejects cross-origin Guest session requests before feature-gate evaluation", async () => {
    const response = await createGuestSession({
      request: postRequest("/api/chat/v1/guest-session", "https://attacker.example"),
      context: makeContext({ CHAT_GUEST_SESSIONS_ENABLED: "true" }),
    } as never);

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      error: { code: "origin_not_allowed" },
    });
  });

  it("keeps the model catalogue disabled by default", async () => {
    const response = await listModels({
      context: makeContext(),
    } as never);

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      error: { code: "gateway_not_configured" },
    });
  });

  it("returns an empty catalogue rather than inventing a model when enabled without providers", async () => {
    const response = await listModels({
      context: makeContext({ CHAT_API_ENABLED: "true" }),
    } as never);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      contract_version: "1.0",
      models: [],
    });
  });

  it("keeps completion unavailable even when the catalogue flag is enabled", async () => {
    const response = await createCompletion({
      request: postRequest("/api/chat/v1/completions"),
      context: makeContext({ CHAT_API_ENABLED: "true" }),
    } as never);

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      error: { code: "gateway_not_configured", retryable: false },
    });
  });

  it("rejects cross-origin completion requests", async () => {
    const response = await createCompletion({
      request: postRequest("/api/chat/v1/completions", "https://attacker.example"),
      context: makeContext({ CHAT_API_ENABLED: "true" }),
    } as never);

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      error: { code: "origin_not_allowed" },
    });
  });
});
