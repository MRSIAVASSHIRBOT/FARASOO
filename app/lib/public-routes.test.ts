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

  it("keeps the migrated content library read-only and renders untrusted content as text", async () => {
    const route = readFileSync(resolve(root, "app/routes/content.tsx"), "utf8");
    expect(route).toContain('const CONTENT_API = "/api/published-content"');
    expect(route).toContain('method: "GET"');
    expect(route).toContain('credentials: "omit"');
    expect(route).toContain('mode: "cors"');
    expect(route).toContain("1024 * 1024");
    expect(route).toContain("2 * 1024 * 1024");
    expect(route).toContain("body: string");
    expect(route).not.toContain("dangerouslySetInnerHTML");
    expect(route).not.toContain("method: \"POST\"");
    expect(route).not.toContain("method: \"PUT\"");
    expect(route).not.toContain("method: \"DELETE\"");
  });

  it("proxies published content server-side and exposes only bounded GET routes", () => {
    const listRoute = readFileSync(resolve(root, "app/routes/api-published-content.ts"), "utf8");
    const detailRoute = readFileSync(resolve(root, "app/routes/api-published-content-detail.ts"), "utf8");
    const cloudflareConfig = readFileSync(resolve(root, "cloudflare.config.ts"), "utf8");
    expect(cloudflareConfig).toContain("GATEWAY: gatewayBinding");
    expect(cloudflareConfig).toContain('"mr-siavash-ai-gateway"');
    expect(cloudflareConfig).not.toContain('"mr-siavash-ai-gateway-production"');
    expect(cloudflareConfig).not.toContain('type: "unsafe:service"');
    expect(cloudflareConfig).toContain('"fetch_redirect_error"');
    for (const route of [listRoute, detailRoute]) {
      expect(route).toContain('method: "GET"');
      expect(route).toContain('redirect: "error"');
      expect(route).toContain("AbortSignal.timeout(10_000)");
      expect(route).toContain("Cache-Control");
      expect(route).toContain("env.GATEWAY.fetch");
      expect(route).not.toContain('method: "POST"');
    }
    expect(listRoute).toContain('limit: "30"');
    expect(listRoute).toContain("ALLOWED_TYPES");
    expect(detailRoute).toContain("Invalid content identifier");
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
