import { describe, expect, it } from "vitest";
import { mapPublishedArticle } from "./editorial-repository";

const row = {
  id: "article-1",
  slug: "reliable-news",
  title: "خبر قابل اعتماد",
  excerpt: "خلاصه",
  body_markdown: "پاراگراف اول.\n\nپاراگراف دوم با چند واژه.",
  telegram_teaser: "خلاصه تلگرام",
  published_at: "2026-12-16T10:00:00.000Z",
  canonical_url: "https://fraso.example/news/reliable-news",
  revision_number: 3,
};

describe("D1 editorial article mapping", () => {
  it("maps persisted article fields and splits Markdown paragraphs", () => {
    const article = mapPublishedArticle(row, [
      { id: "s1", article_id: "article-1", label: "منبع اصلی", url: "https://example.org/source" },
    ]);

    expect(article).toMatchObject({
      id: "article-1",
      slug: "reliable-news",
      revision: 3,
      canonicalUrl: "https://fraso.example/news/reliable-news",
      paragraphs: ["پاراگراف اول.", "پاراگراف دوم با چند واژه."],
      sources: [{ label: "منبع اصلی", url: "https://example.org/source" }],
    });
  });

  it("does not expose unsafe or unrelated source URLs", () => {
    const article = mapPublishedArticle(row, [
      { id: "s1", article_id: "article-1", label: "نامعتبر", url: "javascript:alert(1)" },
      { id: "s2", article_id: "other-article", label: "نامرتبط", url: "https://example.org/other" },
    ]);

    expect(article.sources).toEqual([]);
  });

  it("calculates a minimum reading-time estimate for empty text", () => {
    const article = mapPublishedArticle({ ...row, body_markdown: "" }, []);
    expect(article.readTime).toBe("1 دقیقه");
    expect(article.paragraphs).toEqual([]);
  });
});
