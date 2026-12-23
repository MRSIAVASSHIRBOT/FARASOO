import { describe, expect, it } from "vitest";
import { createWebsiteStructuredData, SITE_CONFIG } from "./site-config";

describe("Fraso site identity", () => {
  it("uses one explicit HTTPS canonical origin and a Persian-first identity", () => {
    const origin = new URL(SITE_CONFIG.origin);
    expect(origin.protocol).toBe("https:");
    expect(origin.pathname).toBe("/");
    expect(SITE_CONFIG.name).toBe("فراسو");
    expect(SITE_CONFIG.alternateName).toBe("FARASOO");
    expect(SITE_CONFIG.language).toBe("fa-IR");
  });

  it("emits conservative WebSite structured data without invented organization claims", () => {
    expect(createWebsiteStructuredData()).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": "https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/#website",
      url: "https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/",
      name: "فراسو",
      alternateName: "FARASOO",
      description: SITE_CONFIG.description,
      inLanguage: "fa-IR",
    });
  });
});
