import { describe, expect, it } from "vitest";
import { articles, buildTelegramTeaser, getArticleBySlug } from "./content";

describe("content helpers", () => {
  it("finds an article by its exact slug", () => {
    expect(getArticleBySlug(articles[0].slug)?.title).toBe(articles[0].title);
  });

  it("returns undefined for an unknown or missing slug", () => {
    expect(getArticleBySlug("missing")).toBeUndefined();
    expect(getArticleBySlug(undefined)).toBeUndefined();
  });

  it("builds an absolute article URL for Telegram", () => {
    const output = buildTelegramTeaser(articles[0], "https://example.test");
    expect(output).toContain("https://example.test/news/publish-with-evidence");
    expect(output).toContain(articles[0].telegramTeaser);
    expect(output).toContain("فراسو");
  });

  it("throws for an invalid base URL", () => {
    expect(() => buildTelegramTeaser(articles[0], "not a url")).toThrow();
  });
});
