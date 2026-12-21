import { describe, expect, it } from "vitest";
import { createSocialMetadata } from "./seo";

describe("createSocialMetadata", () => {
  it("adds a route-aware canonical URL and consistent Open Graph defaults", () => {
    expect(createSocialMetadata(
      "آکادمی | فراسو",
      "مسیرهای یادگیری پروژه‌محور.",
      "/academy/ai",
    )).toEqual([
      { tagName: "link", rel: "canonical", href: "https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/academy/ai" },
      { property: "og:site_name", content: "فراسو" },
      { property: "og:locale", content: "fa_IR" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/academy/ai" },
      { property: "og:title", content: "آکادمی | فراسو" },
      { property: "og:description", content: "مسیرهای یادگیری پروژه‌محور." },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "آکادمی | فراسو" },
      { name: "twitter:description", content: "مسیرهای یادگیری پروژه‌محور." },
    ]);
  });

  it("supports article cards without changing the route canonical", () => {
    const metadata = createSocialMetadata("خبر | فراسو", "خلاصهٔ خبر.", "/news/example", "article");
    expect(metadata).toContainEqual({ property: "og:type", content: "article" });
    expect(metadata).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/news/example",
    });
  });
});
