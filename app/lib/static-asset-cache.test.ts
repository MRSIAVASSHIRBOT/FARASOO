import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("fingerprinted static asset cache policy", () => {
  it("applies immutable caching to Vite assets and the versioned course bundles", async () => {
    const headers = await readFile(new URL("../../public/_headers", import.meta.url), "utf8");

    expect(headers).toContain("/assets/*\n  Cache-Control: public, max-age=31536000, immutable");
    expect(headers).toMatch(
      /\/courses\/\*\.b64\s+Content-Type: text\/plain; charset=utf-8\s+Cache-Control: public, max-age=31536000, immutable\s+X-Content-Type-Options: nosniff/,
    );
  });
});
