import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFile(new URL(path, import.meta.url), "utf8");

describe("self-hosted Vazirmatn font", () => {
  it("pins and imports the variable font locally without relying on a font CDN", async () => {
    const [packageSource, root, css, license] = await Promise.all([
      read("../../package.json"),
      read("../root.tsx"),
      read("../app.css"),
      read("../../public/fonts/OFL-vazirmatn.txt"),
    ]);
    const packageJson = JSON.parse(packageSource) as {
      dependencies?: Record<string, string>;
    };

    expect(packageJson.dependencies?.["@fontsource-variable/vazirmatn"]).toBe("5.3.1");
    expect(root).toContain('import "@fontsource-variable/vazirmatn";');
    expect(css).toContain('"Vazirmatn Variable",Vazirmatn,Tahoma,Arial,sans-serif');
    expect(css.includes("fonts.googleapis.com")).toBe(false);
    expect(css.includes("fonts.gstatic.com")).toBe(false);
    expect(license).toContain("Copyright 2015 The Vazirmatn Project Authors");
    expect(license).toContain("SIL OPEN FONT LICENSE Version 1.1");
  });
});
