import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("fingerprinted static asset cache policy", () => {
  it("applies immutable caching only to the Vite asset directory", async () => {
    const headers = await readFile(new URL("../../public/_headers", import.meta.url), "utf8");

    expect(headers.trim()).toBe(
      "/assets/*\n  Cache-Control: public, max-age=31536000, immutable",
    );
  });
});
