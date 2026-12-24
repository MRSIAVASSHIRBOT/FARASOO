import { describe, expect, it } from "vitest";
import {
  articles,
  curatedArticles,
  buildTelegramArticleChatUrl,
  buildTelegramBotStartUrl,
  buildTelegramTeaser,
  getArticleBySlug,
  projectShowcase,
} from "./content";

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

  it("includes the migrated GPT-Live article exactly once with ordered source content", () => {
    const matches = articles.filter((article) => article.slug === "gpt-live-1-2-full-duplex-video");
    expect(matches).toHaveLength(1);
    expect(curatedArticles).toHaveLength(1);
    expect(matches[0].publishedAt).toBe("2026-12-20");
    expect(matches[0].category).toBe("هوش مصنوعی");
    expect(matches[0].sources.some((source) => source.url === "https://openai.com/index/introducing-gpt-live-1-2/")).toBe(true);
    const blocks = matches[0].paragraphs;
    expect(blocks[0].startsWith("**")).toBe(false);
    expect(blocks.indexOf("**«تمام‌دوطرفه» بودن این تجربه یعنی چه؟**")).toBeGreaterThan(0);
    expect(blocks.indexOf("**چه کسانی به کدام قابلیت‌ها دسترسی دارند؟**"))
      .toBeGreaterThan(blocks.indexOf("**«تمام‌دوطرفه» بودن این تجربه یعنی چه؟**"));
    expect(getArticleBySlug("gpt-live-1-2-full-duplex-video")?.title).toBe(matches[0].title);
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

  it("builds a direct Fraso bot start link with a stable referral marker", () => {
    const url = new URL(buildTelegramBotStartUrl());
    expect(url.origin + url.pathname).toBe("https://t.me/MR_SIAVASH_EL_AI_BOT");
    expect(url.searchParams.get("start")).toBe("from_fraso");
  });

  it("prepares a user-reviewed article question in the bot chat draft", () => {
    const url = new URL(buildTelegramArticleChatUrl(articles[0], "https://fraso.example"));
    expect(url.origin + url.pathname).toBe("https://t.me/MR_SIAVASH_EL_AI_BOT");
    const prompt = url.searchParams.get("text") ?? "";
    expect(prompt).toContain(articles[0].title);
    expect(prompt).toContain("https://fraso.example/news/verify-before-share");
    expect(prompt).not.toContain("/post ");
  });

  it("rejects unsafe article slugs and insecure remote website origins", () => {
    expect(() => buildTelegramArticleChatUrl(
      { slug: "../admin", title: "x", excerpt: "y" },
      "https://fraso.example",
    )).toThrow(/slug/);
    expect(() => buildTelegramArticleChatUrl(
      { slug: "safe-slug", title: "x", excerpt: "y" },
      "http://fraso.example",
    )).toThrow(/HTTPS/);
  });

  it("publishes the four current ecosystem project names and canonical repositories", () => {
    expect(projectShowcase).toEqual([
      expect.objectContaining({ title: "FARASOO", repository: "https://github.com/MRSIAVASSHIRBOT/FARASOO" }),
      expect.objectContaining({ title: "SIA", repository: "https://github.com/MRSIAVASSHIRBOT/SIA" }),
      expect.objectContaining({ title: "DANIK", repository: "https://github.com/MRSIAVASSHIRBOT/DANIK" }),
      expect.objectContaining({ title: "KHERADVAR", repository: "https://github.com/MRSIAVASSHIRBOT/KHERADVAR" }),
    ]);
  });

  it("throws for an invalid base URL", () => {
    expect(() => buildTelegramTeaser(articles[0], "not a url")).toThrow();
  });
});
