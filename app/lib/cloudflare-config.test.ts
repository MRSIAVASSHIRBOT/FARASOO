import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const cloudflareConfig = readFileSync(
  new URL("../../cloudflare.config.ts", import.meta.url),
  "utf8",
);

describe("Cloudflare Worker privacy configuration", () => {
  it("selects a dedicated Preview D1 id instead of reusing the Production id", () => {
    expect(cloudflareConfig).toMatch(/defineConfig\(\(\{\s*mode,\s*isPreview\s*\}\)/);
    expect(cloudflareConfig).toMatch(/isPreview\s*\?\s*process\.env\.FRASO_PREVIEW_D1_DATABASE_ID\s*:\s*process\.env\.FRASO_D1_DATABASE_ID/);
  });

  it("keeps request query strings redacted from observability logs", () => {
    expect(cloudflareConfig).toMatch(/redactQueryString:\s*true/);
    expect(cloudflareConfig).toMatch(/logs:\s*\{[\s\S]*enabled:\s*true/);
    expect(cloudflareConfig).toMatch(/invocationLogs:\s*true/);
    expect(cloudflareConfig).toMatch(/persist:\s*true/);
    expect(cloudflareConfig).toMatch(/traces:\s*\{[\s\S]*?enabled:\s*false/);
  });
});
