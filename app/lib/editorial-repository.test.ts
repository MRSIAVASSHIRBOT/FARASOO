import { describe, expect, it } from "vitest";
import {
  getPublishedArticleBySlug,
  listPublishedArticles,
  mapPublishedArticle,
  type EditorialD1,
} from "./editorial-repository";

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
  category: "فناوری",
};

type SourceFixture = { id: string; article_id: string; label: string; url: string };

function createMockDb(
  articleRows: typeof row[] = [row],
  sourceRows: SourceFixture[] = [],
) {
  const calls: { query: string; values: (string | number)[] }[] = [];
  const db: EditorialD1 = {
    prepare(query: string) {
      const call = { query, values: [] as (string | number)[] };
      calls.push(call);
      const statement = {
        bind(...values: (string | number)[]) {
          call.values = values;
          return statement;
        },
        async all<T>() {
          const results = query.includes("FROM article_sources")
            ? sourceRows
            : articleRows;
          return { results: results as T[] };
        },
        async first<T>() {
          return (articleRows[0] as T | undefined) ?? null;
        },
      };
      return statement;
    },
  };
  return { db, calls };
}

describe("D1 editorial article mapping", () => {
  it("maps persisted article fields, categories and Markdown paragraphs", () => {
    const article = mapPublishedArticle(row, [
      { id: "s1", article_id: "article-1", label: "منبع اصلی", url: "https://example.org/source" },
    ]);

    expect(article).toMatchObject({
      id: "article-1",
      slug: "reliable-news",
      revision: 3,
      category: "فناوری",
      canonicalUrl: "https://fraso.example/news/reliable-news",
      paragraphs: ["پاراگراف اول.", "پاراگراف دوم با چند واژه."],
      sources: [{ label: "منبع اصلی", url: "https://example.org/source" }],
    });
  });

  it("uses a generic category when no editorial tag exists", () => {
    const article = mapPublishedArticle({ ...row, category: null }, []);
    expect(article.category).toBe("خبر");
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

  it("lists articles with a bounded query and reads their sources", async () => {
    const { db, calls } = createMockDb(
      [row],
      [{ id: "s1", article_id: "article-1", label: "منبع", url: "https://example.org" }],
    );

    const articles = await listPublishedArticles(db, 12);
    expect(articles).toHaveLength(1);
    expect(articles[0].sources).toHaveLength(1);
    expect(calls[0].query).toContain("status = 'published'");
    expect(calls[0].values).toEqual([12]);
  });

  it("uses a parameterized slug and never queries for malformed slugs", async () => {
    const { db, calls } = createMockDb([row]);
    const article = await getPublishedArticleBySlug(db, "reliable-news");
    expect(article?.slug).toBe("reliable-news");
    expect(calls[0].query).toContain("status = 'published'");
    expect(calls[0].values).toEqual(["reliable-news"]);

    const invalid = await getPublishedArticleBySlug(db, "../draft");
    expect(invalid).toBeUndefined();
    expect(calls).toHaveLength(2); // only the source lookup was added after the valid article lookup
  });

  it("rejects unsafe pagination limits before querying D1", async () => {
    const { db, calls } = createMockDb();
    await expect(listPublishedArticles(db, 0)).rejects.toThrow(RangeError);
    await expect(listPublishedArticles(db, 51)).rejects.toThrow(RangeError);
    expect(calls).toHaveLength(0);
  });
});
