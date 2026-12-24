import { describe, expect, it } from "vitest";
import { createSitemapXml, SITEMAP_STATIC_PUBLIC_PATHS } from "./sitemap";

describe("dynamic sitemap XML", () => {
  it("creates absolute URLs, removes duplicates and escapes XML-sensitive characters", () => {
    const xml = createSitemapXml("https://example.test", ["/", "/academy/ai", "/academy/ai", "/news/a&b"]);
    expect(xml).toContain("<loc>https://example.test/</loc>");
    expect(xml).toContain("<loc>https://example.test/academy/ai</loc>");
    expect(xml.match(/\/academy\/ai/g)).toHaveLength(1);
    expect(xml).toContain("https://example.test/news/a&amp;b");
  });

  it("includes the migrated native GPT-Live article and excludes legacy news URLs", () => {
    expect(SITEMAP_STATIC_PUBLIC_PATHS).toContain("/news/gpt-live-1-2-full-duplex-video");
    for (const route of ["/content", "/studio", "/agent"]) expect(SITEMAP_STATIC_PUBLIC_PATHS).toContain(route);
    expect(SITEMAP_STATIC_PUBLIC_PATHS).toContain("/academy/python");
    for (const route of [
      "/academy/html/assessment", "/academy/css/assessment",
      "/academy/javascript/assessment", "/academy/git/assessment",
      "/academy/linux/assessment", "/academy/web-security/assessment",
      "/academy/javascript/practice",
    ]) {
      expect(SITEMAP_STATIC_PUBLIC_PATHS).toContain(route);
    }
    for (const route of ["/academy/javascript", "/academy/git", "/academy/linux", "/academy/web-security"]) {
      expect(SITEMAP_STATIC_PUBLIC_PATHS).toContain(route);
    }
    expect(SITEMAP_STATIC_PUBLIC_PATHS).not.toContain("/mr-siavash-ai/news/index.html");
    expect(SITEMAP_STATIC_PUBLIC_PATHS).not.toContain("/mr-siavash-ai/news/gpt-live-1-2-full-duplex-video.html");
  });

  it("rejects insecure, non-origin and cross-site sitemap paths", () => {
    expect(() => createSitemapXml("http://example.test", ["/"])).toThrow(TypeError);
    expect(() => createSitemapXml("https://example.test/base", ["/"])).toThrow(TypeError);
    expect(() => createSitemapXml("https://example.test", ["//attacker.test/path"])).toThrow(TypeError);
    expect(() => createSitemapXml("https://example.test", ["/?draft=true"])).toThrow(TypeError);
  });
});
