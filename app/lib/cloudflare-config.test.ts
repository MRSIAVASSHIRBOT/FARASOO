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
  it("uses a typed environment-specific gateway service binding", () => {
    expect(cloudflareConfig).toContain("const gatewayBinding = bindings.worker({");
    expect(cloudflareConfig).toContain('"mr-siavash-ai-gateway"');
    expect(cloudflareConfig).toContain('"mr-siavash-ai-gateway"');
    expect(cloudflareConfig).not.toContain('"mr-siavash-ai-gateway-production"');
    expect(cloudflareConfig).not.toContain('type: "unsafe:service"');
  });

});
