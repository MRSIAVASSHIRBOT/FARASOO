import { RouterContextProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cloudflareContext } from "../lib/cloudflare-context";
import { loader as listLoader } from "./api-published-content";
import { loader as detailLoader } from "./api-published-content-detail";

function createContext(fetch: ReturnType<typeof vi.fn>) {
  const context = new RouterContextProvider();
  context.set(cloudflareContext, {
    env: { GATEWAY: { fetch } } as never,
    ctx: {} as never,
  });
  return context;
}

describe("published-content proxy error privacy", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not log search queries or upstream exception details", async () => {
    const privateQuery = "private-search-term-do-not-log";
    const fetch = vi.fn().mockRejectedValue(
      new Error(`upstream request failed: https://gateway.invalid/v1/content?q=${privateQuery}`),
    );
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    const response = await listLoader({
      request: new Request(`https://farasoo.cv/api/published-content?q=${privateQuery}`),
      params: {},
      context: createContext(fetch),
    } as never);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      error: "Published content service is temporarily unreachable.",
    });
    expect(warn).toHaveBeenCalledWith(
      "[farasoo-content-proxy] fetch-error",
      { name: "Error" },
    );
    expect(JSON.stringify(warn.mock.calls)).not.toContain(privateQuery);
  });

  it("returns a stable size error when the upstream declares an oversized body", async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response("ignored", {
        headers: { "Content-Length": String(1024 * 1024 + 1) },
      }),
    );

    const response = await listLoader({
      request: new Request("https://farasoo.cv/api/published-content"),
      params: {},
      context: createContext(fetch),
    } as never);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      error: "Upstream response is too large.",
    });
  });

  it("does not log upstream exception details for content detail requests", async () => {
    const privateDetail = "private-document-slug";
    const fetch = vi.fn().mockRejectedValue(
      new Error(`upstream failure for ${privateDetail}: internal trace data`),
    );
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    const response = await detailLoader({
      request: new Request(`https://farasoo.cv/api/published-content/${privateDetail}`),
      params: { slug: privateDetail },
      context: createContext(fetch),
    } as never);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      error: "Published content service is temporarily unreachable.",
    });
    expect(warn).toHaveBeenCalledWith(
      "[farasoo-content-proxy] detail-fetch-error",
      { name: "Error" },
    );
    expect(JSON.stringify(warn.mock.calls)).not.toContain(privateDetail);
    expect(JSON.stringify(warn.mock.calls)).not.toContain("internal trace data");
  });
});
