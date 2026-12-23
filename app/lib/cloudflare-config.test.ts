import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { selectCloudflareD1DatabaseId } from "./cloudflare-database-selection";

const cloudflareConfig = readFileSync(
  new URL("../../cloudflare.config.ts", import.meta.url),
  "utf8",
);

describe("Cloudflare Worker privacy configuration", () => {
  it("selects a dedicated Preview D1 id instead of reusing the Production id", () => {
    expect(cloudflareConfig).toContain("FRASO_PREVIEW_D1_DATABASE_ID");
    expect(cloudflareConfig).toContain("selectCloudflareD1DatabaseId");
    expect(
      selectCloudflareD1DatabaseId(
        { mode: "production", isPreview: true },
        { preview: "preview-db-id", production: "production-db-id" },
      ),
    ).toBe("preview-db-id");
  });

  it("never falls back to Production when a Preview D1 id is missing", () => {
    expect(
      selectCloudflareD1DatabaseId(
        { mode: "production", isPreview: true },
        { production: "production-db-id" },
      ),
    ).toBeUndefined();
  });

  it("keeps local development and test modes on local D1", () => {
    const ids = { preview: "preview-db-id", production: "production-db-id" };
    expect(selectCloudflareD1DatabaseId({ mode: "development" }, ids)).toBeUndefined();
    expect(selectCloudflareD1DatabaseId({ mode: "test" }, ids)).toBeUndefined();
  });

  it("keeps request query strings redacted from observability logs", () => {
    expect(cloudflareConfig).toMatch(/redactQueryString:\s*true/);
    expect(cloudflareConfig).toMatch(/logs:\s*\{[\s\S]*enabled:\s*true/);
    expect(cloudflareConfig).toMatch(/invocationLogs:\s*true/);
    expect(cloudflareConfig).toMatch(/persist:\s*true/);
    expect(cloudflareConfig).toMatch(/traces:\s*\{[\s\S]*?enabled:\s*false/);
  });
});
