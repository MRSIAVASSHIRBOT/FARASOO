import { describe, expect, it } from "vitest";
import { siteDirectorySections } from "./site-directory";

describe("native FARASOO site directory", () => {
  it("uses only root-relative native routes", () => {
    for (const section of siteDirectorySections) {
      expect(section.items.length).toBeGreaterThan(0);
      for (const item of section.items) {
        expect(item.href.startsWith("/")).toBe(true);
        expect(item.href.startsWith("/mr-siavash-ai/")).toBe(false);
        expect(item.href.startsWith("http")).toBe(false);
      }
    }
  });
  it("contains the routes migrated into the shared shell", () => {
    const paths = siteDirectorySections.flatMap((section) => section.items.map((item) => item.href));
    for (const route of ["/projects", "/content", "/studio", "/agent", "/knowledge", "/research", "/contact", "/ai-engineering", "/software-engineering", "/cybersecurity", "/lab", "/identity", "/site-map", "/learn", "/tools", "/json-workbench", "/subtitle-studio", "/academy/python", "/academy/javascript", "/academy/git", "/academy/linux", "/academy/web-security"]) {
      expect(paths).toContain(route);
    }
  });
});
