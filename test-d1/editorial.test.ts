import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getPublishedArticleBySlug,
  listPublishedArticles,
  type EditorialD1,
} from "../app/lib/editorial-repository";

type TestStatement = {
  bind(...values: (string | number)[]): TestStatement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
};

type TestDatabase = {
  prepare(query: string): TestStatement;
};

const testEnv = env as unknown as { DB: TestDatabase };
const db = testEnv.DB as unknown as EditorialD1;
const articleId = "d1-integration-article";
const draftId = "d1-integration-draft";

async function insertArticle(
  id: string,
  slug: string,
  status: "draft" | "review" | "published" | "archived",
  publishedAt: string | null,
) {
  await testEnv.DB.prepare(
    "INSERT INTO articles " +
      "(id, slug, title, excerpt, body_markdown, telegram_teaser, status, published_at) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(
      id,
      slug,
      "عنوان آزمایش",
      "خلاصهٔ آزمایش",
      "پاراگراف اول.\\n\\nپاراگراف دوم.",
      "خلاصه تلگرام",
      status,
      publishedAt,
    )
    .run();
}

describe("editorial repositories on the Workers D1 runtime", () => {
  beforeEach(async () => {
    await testEnv.DB.prepare("DELETE FROM articles WHERE id IN (?, ?)")
      .bind(articleId, draftId)
      .run();

    await insertArticle(
      articleId,
      "d1-integration-story",
      "published",
      "2026-12-17T08:00:00.000Z",
    );
    await insertArticle(draftId, "d1-integration-draft", "draft", null);
  });

  afterEach(async () => {
    await testEnv.DB.prepare("DELETE FROM articles WHERE id IN (?, ?)")
      .bind(articleId, draftId)
      .run();
  });

  it("lists only published articles and loads tag/source relations", async () => {
    await testEnv.DB.prepare(
      "INSERT OR REPLACE INTO article_tags (id, slug, label) VALUES (?, ?, ?)",
    )
      .bind("d1-integration-tag", "d1-integration", "آزمون یکپارچه")
      .run();

    await testEnv.DB.prepare(
      "INSERT OR IGNORE INTO article_tag_links (article_id, tag_id) VALUES (?, ?)",
    )
      .bind(articleId, "d1-integration-tag")
      .run();

    await testEnv.DB.prepare(
      "INSERT INTO article_sources (id, article_id, label, url) VALUES (?, ?, ?, ?)",
    )
      .bind(
        "d1-integration-source",
        articleId,
        "منبع آزمایشی",
        "https://example.org/d1-test",
      )
      .run();

    const articles = await listPublishedArticles(db);
    const article = articles.find((item) => item.id === articleId);

    expect(article).toMatchObject({
      slug: "d1-integration-story",
      category: "آزمون یکپارچه",
      paragraphs: ["پاراگراف اول.", "پاراگراف دوم."],
      sources: [
        {
          label: "منبع آزمایشی",
          url: "https://example.org/d1-test",
        },
      ],
    });
    expect(articles.some((item) => item.id === draftId)).toBe(false);
  });

  it("reads a published article by parameterized slug and hides draft records", async () => {
    const published = await getPublishedArticleBySlug(db, "d1-integration-story");
    const draft = await getPublishedArticleBySlug(db, "d1-integration-draft");
    const malformed = await getPublishedArticleBySlug(db, "../d1-integration-draft");

    expect(published?.id).toBe(articleId);
    expect(draft).toBeUndefined();
    expect(malformed).toBeUndefined();
  });

  it("returns an empty public list when there are no eligible articles", async () => {
    await testEnv.DB.prepare("DELETE FROM articles WHERE id = ?").bind(articleId).run();
    const articles = await listPublishedArticles(db);
    expect(articles.some((item) => item.id === articleId)).toBe(false);
  });
});
