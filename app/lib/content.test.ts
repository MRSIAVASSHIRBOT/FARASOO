import { describe, expect, it } from "vitest";
import { articles, buildTelegramTeaser, getArticleBySlug } from "./content";

describe("content helpers", () => {
  it("finds an article by its exact slug", () => {
    expect(getArticleBySlug(articles[0].slug)?.title).toBe(articles[0].title);
  });

  it("keeps the published fallback article available to the no-D1 news route", () => {
    const fallback = getArticleBySlug("verify-before-share");
    expect(fallback).toMatchObject({
      slug: "verify-before-share",
      category: "سواد رسانه‌ای",
      publishedAt: "2026-12-17",
    });
    expect(fallback?.paragraphs.length).toBeGreaterThan(0);
    expect(fallback?.sources.length).toBeGreaterThan(0);
  });

  it("returns undefined for an unknown or missing slug", () => {
    expect(getArticleBySlug("missing")).toBeUndefined();
    expect(getArticleBySlug(undefined)).toBeUndefined();
  });

  it("builds an absolute article URL for Telegram", () => {
    const output = buildTelegramTeaser(articles[0], "https://example.test");
    expect(output).toContain("https://example.test/news/verify-before-share");
    expect(output).toContain(articles[0].telegramTeaser);
    expect(output).toContain("فراسو");
  });

  it("throws for an invalid base URL", () => {
    expect(() => buildTelegramTeaser(articles[0], "not a url")).toThrow();
  });
});
