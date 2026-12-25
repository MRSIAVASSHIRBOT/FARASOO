import { describe, expect, it, vi } from "vitest";
import { isTrustedResultUrl, submitZskyVideo, ZskyApiError } from "../src/zsky-client";

describe("ZSky API client", () => {
  it("sends the documented video payload with the API key header", async () => {
    const mockFetch = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        Response.json({ job_id: "provider-job-1", status: "queued", kind: "video" }),
    );
    const fetcher = mockFetch as unknown as typeof fetch;

    const result = await submitZskyVideo(
      "test-api-key",
      {
        prompt: "A cinematic laboratory scene",
        duration: 5,
        width: 1280,
        height: 720,
      },
      fetcher,
    );

    expect(result.job_id).toBe("provider-job-1");
    const [url, init] = mockFetch.mock.calls[0];
    expect(String(url)).toBe("https://zsky.ai/api/v1/videos/generate");
    expect(new Headers(init?.headers).get("X-API-Key")).toBe("test-api-key");
    expect(new Headers(init?.headers).get("User-Agent")).toContain("FARASOO");
    expect(JSON.parse(String(init?.body))).toEqual({
      prompt: "A cinematic laboratory scene",
      duration: 5,
      width: 1280,
      height: 720,
    });
  });

  it("marks server errors as ambiguous so generation is never auto-submitted again", async () => {
    const fetcher = vi.fn(async () =>
      new Response("temporarily unavailable", { status: 503 }),
    ) as unknown as typeof fetch;

    await expect(
      submitZskyVideo(
        "test-api-key",
        { prompt: "scene", duration: 5, width: 1280, height: 720 },
        fetcher,
      ),
    ).rejects.toMatchObject({
      status: 503,
      ambiguous: true,
    });
  });

  it("accepts only HTTPS signed R2 result URLs", () => {
    expect(isTrustedResultUrl("https://bucket.r2.cloudflarestorage.com/path?signature=x")).toBe(true);
    expect(isTrustedResultUrl("https://attacker.example/video.mp4")).toBe(false);
    expect(isTrustedResultUrl("http://bucket.r2.cloudflarestorage.com/video.mp4")).toBe(false);
  });

  it("treats an explicit client rejection as non-ambiguous", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({ error: "invalid_request" }, { status: 422 }),
    ) as unknown as typeof fetch;

    await expect(
      submitZskyVideo(
        "test-api-key",
        { prompt: "scene", duration: 5, width: 1280, height: 720 },
        fetcher,
      ),
    ).rejects.toMatchObject<Partial<ZskyApiError>>({
      status: 422,
      ambiguous: false,
    });
  });
});