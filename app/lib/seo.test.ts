import { describe, expect, it } from "vitest";
import { createSocialMetadata } from "./seo";

describe("createSocialMetadata", () => {
  it("uses the page title and description for Open Graph and Twitter previews", () => {
    expect(createSocialMetadata("آکادمی | فراسو", "مسیرهای یادگیری پروژه‌محور.")).toEqual([
      { property: "og:title", content: "آکادمی | فراسو" },
      { property: "og:description", content: "مسیرهای یادگیری پروژه‌محور." },
      { name: "twitter:title", content: "آکادمی | فراسو" },
      { name: "twitter:description", content: "مسیرهای یادگیری پروژه‌محور." },
    ]);
  });
});
