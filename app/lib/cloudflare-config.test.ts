import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const cloudflareConfig = readFileSync(
  new URL("../../cloudflare.config.ts", import.meta.url),
  "utf8",
);

describe("Cloudflare Worker privacy configuration", () => {
  it("keeps request query strings redacted from observability logs", () => {
    expect(cloudflareConfig).toMatch(/redactQueryString:\s*true/);
    expect(cloudflareConfig).toMatch(/logs:\s*\{[\s\S]*enabled:\s*true/);
    expect(cloudflareConfig).toMatch(/invocationLogs:\s*true/);
    expect(cloudflareConfig).toMatch(/persist:\s*true/);
    expect(cloudflareConfig).toMatch(/traces:\s*\{[\s\S]*?enabled:\s*false/);
  });
});
