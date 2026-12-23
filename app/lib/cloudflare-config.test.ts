import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const cloudflareConfig = readFileSync(
  new URL("../../cloudflare.config.ts", import.meta.url),
  "utf8",
);

describe("Cloudflare Worker privacy configuration", () => {
  it("keeps request query strings redacted from observability logs", () => {
    expect(cloudflareConfig).toMatch(/redactQueryString:\s*true/);
  });
});
