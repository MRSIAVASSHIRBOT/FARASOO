import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();

describe("public native surfaces", () => {
  it("keeps Agent discovery read-only and excludes private workspace routes", () => {
    const route = readFileSync(resolve(root, "app/routes/agent.tsx"), "utf8");
    const index = JSON.parse(readFileSync(resolve(root, "public/agent-index.json"), "utf8")) as {
      access: string;
      pages: { url: string; visibility: string }[];
    };
    expect(index.access).toBe("public_read_only");
    expect(index.pages.length).toBeGreaterThan(5);
    expect(index.pages.every((page) => page.visibility === "public")).toBe(true);
    expect(index.pages.some((page) => page.url.includes("workspace"))).toBe(false);
    expect(route).toContain("فقط‌خواندنی");
    expect(route).toContain("هیچ مجوزی برای اجرای ابزار");
  });

  it("keeps private AI Workspace explicitly noindex", () => {
    const legacy = readFileSync(resolve(root, "public/mr-siavash-ai/ai-workspace.html"), "utf8");
    expect(legacy).toMatch(/name=["']robots["'][^>]*content=["']noindex,nofollow["']/i);
  });

  it("uses the legacy studio bookmark key and only known project mappings", () => {
    const studio = readFileSync(resolve(root, "app/routes/studio.tsx"), "utf8");
    expect(studio).toContain("mr-siavash-ai.studio.saved.v1");
    expect(studio).toContain('FARASOO: "site"');
    expect(studio).toContain('SIA: "agent"');
    expect(studio).toContain('DANIK: "telegram"');
    expect(studio).toContain('KHERADVAR: "hub"');
  });
});
