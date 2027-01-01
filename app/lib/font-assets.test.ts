import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFile(new URL(path, import.meta.url), "utf8");

describe("self-hosted Vazirmatn font", () => {
  it("pins and imports the variable font locally without relying on a font CDN", async () => {
    const [packageSource, root, css, fontCss, license] = await Promise.all([
      read("../../package.json"),
      read("../root.tsx"),
      read("../app.css"),
      read("../fonts.css"),
      read("../../public/fonts/OFL-vazirmatn.txt"),
    ]);
    const packageJson = JSON.parse(packageSource) as {
      dependencies?: Record<string, string>;
    };

    expect(packageJson.dependencies?.["@fontsource-variable/vazirmatn"]).toBe("5.3.1");
    expect(root).not.toContain('vazirmatnArabicFont');
    expect(root).toContain('import "./fonts.css";');
    expect(root).toContain('vazirmatn-arabic-wght-normal.woff2?url');
    expect(root).toContain('rel: "preload"');
    expect(root).toContain('as: "font"');
    expect(root).toContain('crossOrigin: "anonymous"');
    expect(fontCss).toContain('font-display: swap');
    expect(fontCss).toContain('font-weight: 100 900');
    expect(fontCss).toContain('vazirmatn-arabic-wght-normal.woff2');
    expect(fontCss).toContain('unicode-range: U+0600-06FF');
    expect(fontCss).not.toContain('vazirmatn-latin-wght-normal');
    expect(fontCss).not.toContain('vazirmatn-latin-ext-wght-normal');
    expect(css).toContain('"Vazirmatn Variable",Vazirmatn,Tahoma,Arial,sans-serif');
    expect(root.includes("fonts.googleapis.com")).toBe(false);
    expect(root.includes("fonts.gstatic.com")).toBe(false);
    expect(license).toContain("Copyright 2015 The Vazirmatn Project Authors");
    expect(license).toContain("SIL OPEN FONT LICENSE Version 1.1");
  });
});
