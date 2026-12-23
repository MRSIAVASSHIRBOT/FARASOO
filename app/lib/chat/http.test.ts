import { describe, expect, it } from "vitest";
import {
  chatErrorResponse,
  chatJsonResponse,
  chatNoContentResponse,
  hasTrustedSameOrigin,
  isJsonContentType,
  readBoundedUtf8Body,
} from "./http";
import { ChatGatewayError } from "./errors";

describe("Chat API HTTP boundary", () => {
  it("accepts only the exact same Origin on state-changing requests", () => {
    const sameOrigin = new Request("https://farasoo.example/api/chat/v1/guest-session", {
      method: "POST",
      headers: { Origin: "https://farasoo.example", "Sec-Fetch-Site": "same-origin" },
    });
    const crossOrigin = new Request("https://farasoo.example/api/chat/v1/guest-session", {
      method: "POST",
      headers: { Origin: "https://attacker.example", "Sec-Fetch-Site": "cross-site" },
    });
    const missingOrigin = new Request("https://farasoo.example/api/chat/v1/guest-session", {
      method: "POST",
    });
    const contradictoryFetchMetadata = new Request("https://farasoo.example/api/chat/v1/guest-session", {
      method: "POST",
      headers: { Origin: "https://farasoo.example", "Sec-Fetch-Site": "cross-site" },
    });

    expect(hasTrustedSameOrigin(sameOrigin)).toBe(true);
    expect(hasTrustedSameOrigin(crossOrigin)).toBe(false);
    expect(hasTrustedSameOrigin(missingOrigin)).toBe(false);
    expect(hasTrustedSameOrigin(contradictoryFetchMetadata)).toBe(false);
  });

  it("does not allow lookalike or subdomain Origins", () => {
    const request = new Request("https://farasoo.example/api/chat/v1/guest-session", {
      method: "POST",
      headers: { Origin: "https://farasoo.example.attacker.test" },
    });
    expect(hasTrustedSameOrigin(request)).toBe(false);
  });

  it("reads a bounded UTF-8 request body", async () => {
    const request = new Request("https://farasoo.example/api/chat/v1/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "سلام" }),
    });
    await expect(readBoundedUtf8Body(request, 128)).resolves.toContain("سلام");
  });

  it("rejects declared and streamed bodies over the limit", async () => {
    const declared = new Request("https://farasoo.example/api/chat/v1/completions", {
      method: "POST",
      headers: { "Content-Length": "129" },
      body: "x".repeat(129),
    });
    await expect(readBoundedUtf8Body(declared, 128)).rejects.toMatchObject({
      code: "payload_too_large",
      status: 413,
    });

    const streamed = new Request("https://farasoo.example/api/chat/v1/completions", {
      method: "POST",
      body: "x".repeat(129),
    });
    await expect(readBoundedUtf8Body(streamed, 128)).rejects.toMatchObject({
      code: "payload_too_large",
      status: 413,
    });
  });

  it("rejects invalid UTF-8", async () => {
    const body = new Uint8Array([0xc3, 0x28]);
    const request = new Request("https://farasoo.example/api/chat/v1/completions", {
      method: "POST",
      body,
    });
    await expect(readBoundedUtf8Body(request, 128)).rejects.toMatchObject({
      code: "invalid_request",
      status: 400,
    });
  });

  it("requires JSON content type", () => {
    const valid = new Request("https://farasoo.example/api/chat/v1/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
    const invalid = new Request("https://farasoo.example/api/chat/v1/completions", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
    });
    expect(isJsonContentType(valid)).toBe(true);
    expect(isJsonContentType(invalid)).toBe(false);
  });

  it("adds no-store and request identifiers to success and error responses", async () => {
    const success = chatJsonResponse({ ok: true }, 200, "request-1");
    expect(success.headers.get("Cache-Control")).toBe("no-store");
    expect(success.headers.get("X-Request-ID")).toBe("request-1");
    expect(success.headers.get("X-Content-Type-Options")).toBe("nosniff");

    const noContent = chatNoContentResponse("request-2");
    expect(noContent.status).toBe(204);
    expect(noContent.headers.get("X-Request-ID")).toBe("request-2");

    const failure = chatErrorResponse(
      new ChatGatewayError("quota_exceeded", "سهمیه تمام شده است.", {
        status: 429,
        retryable: true,
        retryAfterSeconds: 30,
      }),
      "request-3",
    );
    expect(failure.status).toBe(429);
    expect(failure.headers.get("Retry-After")).toBe("30");
    expect(await failure.json()).toMatchObject({
      error: { code: "quota_exceeded", retryable: true },
      request_id: "request-3",
    });
  });
});
