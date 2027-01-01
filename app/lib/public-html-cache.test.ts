import { describe, expect, it } from "vitest";
import { isPublicHtmlCacheCandidate, PUBLIC_HTML_CACHE_TTL_SECONDS } from "./public-html-cache";

function request(path: string, init: RequestInit = {}): Request {
  const headers = new Headers({ accept: "text/html" });
  new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  return new Request(`https://farasoo.cv${path}`, { ...init, headers });
}

describe("anonymous public HTML edge cache policy", () => {
  it("uses a deliberately short TTL", () => {
    expect(PUBLIC_HTML_CACHE_TTL_SECONDS).toBe(30);
  });

  it("allows public pages and published-content route shapes", () => {
    for (const path of ["/", "/academy", "/academy/ai", "/academy/ai/lesson-one", "/news", "/news/a-public-article", "/about"]) {
      expect(isPublicHtmlCacheCandidate(request(path)), path).toBe(true);
    }
  });

  it("excludes account, AI Studio, workspace, search and API surfaces", () => {
    for (const path of ["/account", "/ai-studio", "/workspace", "/search", "/api/auth/get-session"]) {
      expect(isPublicHtmlCacheCandidate(request(path)), path).toBe(false);
    }
  });

  it("bypasses personalized, parameterized and non-HTML requests", () => {
    expect(isPublicHtmlCacheCandidate(request("/", { headers: { cookie: "session=opaque" } }))).toBe(false);
    expect(isPublicHtmlCacheCandidate(request("/", { headers: { authorization: "Bearer opaque" } }))).toBe(false);
    expect(isPublicHtmlCacheCandidate(request("/?preview=1"))).toBe(false);
    expect(isPublicHtmlCacheCandidate(request("/", { headers: { accept: "application/json" } }))).toBe(false);
    expect(isPublicHtmlCacheCandidate(request("/", { method: "POST" }))).toBe(false);
  });
});
