import { describe, expect, it } from "vitest";
import { createSitemapXml } from "./sitemap";

describe("dynamic sitemap XML", () => {
  it("creates absolute URLs, removes duplicates and escapes XML-sensitive characters", () => {
    const xml = createSitemapXml("https://example.test", ["/", "/academy/ai", "/academy/ai", "/news/a&b"]);
    expect(xml).toContain("<loc>https://example.test/</loc>");
    expect(xml).toContain("<loc>https://example.test/academy/ai</loc>");
    expect(xml.match(/\/academy\/ai/g)).toHaveLength(1);
    expect(xml).toContain("https://example.test/news/a&amp;b");
  });

  it("rejects insecure, non-origin and cross-site sitemap paths", () => {
    expect(() => createSitemapXml("http://example.test", ["/"])).toThrow(TypeError);
    expect(() => createSitemapXml("https://example.test/base", ["/"])).toThrow(TypeError);
    expect(() => createSitemapXml("https://example.test", ["//attacker.test/path"])).toThrow(TypeError);
    expect(() => createSitemapXml("https://example.test", ["/?draft=true"])).toThrow(TypeError);
  });
});
