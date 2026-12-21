import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("fingerprinted static asset cache policy", () => {
  it("uses immutable caching for hashed bundles and revalidation for editable course sources", async () => {
    const headers = await readFile(new URL("../../public/_headers", import.meta.url), "utf8");

    expect(headers).toContain("/assets/*\n  Cache-Control: public, max-age=31536000, immutable");
    expect(headers).toMatch(
      /\/courses\/\*\.html\.txt\s+Content-Type: text\/plain; charset=utf-8\s+Cache-Control: public, max-age=3600, stale-while-revalidate=86400\s+X-Content-Type-Options: nosniff/,
    );
  });
});
