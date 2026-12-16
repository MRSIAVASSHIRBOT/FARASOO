import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getPublishedArticleBySlug,
  listPublishedArticles,
  type EditorialD1,
} from "./editorial-repository";

const migrationFiles = [
  "migrations/0001_initial.sql",
  "migrations/0002_editorial_workflow.sql",
  "migrations/0003_operational_ledger.sql",
];

let sqlite: DatabaseSync;

function createD1Adapter(database: DatabaseSync): EditorialD1 {
  return {
    prepare(query: string) {
      let values: (string | number)[] = [];
      const statement = {
        bind(...nextValues: (string | number)[]) {
          values = nextValues;
          return statement;
        },
        async all<T>() {
          const results = database.prepare(query).all(...values) as T[];
          return { results };
        },
        async first<T>() {
          return (database.prepare(query).get(...values) as T | undefined) ?? null;
        },
      };
      return statement;
    },
  };
}

function insertArticle(
  id: string,
  slug: string,
  status: "draft" | "review" | "published" | "archived",
  publishedAt: string | null,
) {
  sqlite
    .prepare(
      `INSERT INTO articles
        (id, slug, title, excerpt, body_markdown, telegram_teaser, status, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      slug,
      `عنوان ${slug}`,
      "خلاصهٔ آزمایشی",
      "پاراگراف اول.\n\nپاراگراف دوم.",
      "خلاصه تلگرام",
      status,
      publishedAt,
    );
}

describe("editorial repository against SQLite migrations", () => {
  beforeEach(() => {
    sqlite = new DatabaseSync(":memory:");
    for (const migration of migrationFiles) {
      sqlite.exec(readFileSync(migration, "utf8"));
    }
  });

  afterEach(() => {
    sqlite.close();
  });

  it("applies every migration and creates the editorial and operations schema", () => {
    const tables = sqlite
      .prepare("SELECT name FROM sqlite_schema WHERE type = 'table'")
      .all()
      .map((row) => (row as { name: string }).name);

    expect(tables).toEqual(
      expect.arrayContaining([
        "articles",
        "article_sources",
        "article_tags",
        "article_tag_links",
        "article_corrections",
        "audit_events",
        "telegram_deliveries",
      ]),
    );
  });

  it("returns only published articles and loads their tags and safe sources", async () => {
    insertArticle("public-1", "public-story", "published", "2026-12-16T12:00:00.000Z");
    insertArticle("draft-1", "draft-story", "draft", null);
    insertArticle("unpublished-1", "missing-date", "published", null);

    sqlite.prepare("INSERT INTO article_tags (id, slug, label) VALUES (?, ?, ?)").run(
      "tag-1",
      "technology",
      "فناوری",
    );
    sqlite.prepare("INSERT INTO article_tag_links (article_id, tag_id) VALUES (?, ?)").run(
      "public-1",
      "tag-1",
    );
    sqlite
      .prepare(
        "INSERT INTO article_sources (id, article_id, label, url) VALUES (?, ?, ?, ?)",
      )
      .run("source-1", "public-1", "منبع معتبر", "https://example.org/report");
    sqlite
      .prepare(
        "INSERT INTO article_sources (id, article_id, label, url) VALUES (?, ?, ?, ?)",
      )
      .run("source-2", "public-1", "نشانی نامعتبر", "javascript:alert(1)");

    const articles = await listPublishedArticles(createD1Adapter(sqlite));

    expect(articles).toHaveLength(1);
    expect(articles[0]).toMatchObject({
      id: "public-1",
      slug: "public-story",
      category: "فناوری",
      sources: [{ label: "منبع معتبر", url: "https://example.org/report" }],
      paragraphs: ["پاراگراف اول.", "پاراگراف دوم."],
    });
  });

  it("looks up a published article by a bound slug and hides non-public records", async () => {
    insertArticle("public-1", "public-story", "published", "2026-12-16T12:00:00.000Z");
    insertArticle("draft-1", "draft-story", "draft", null);

    const db = createD1Adapter(sqlite);
    expect((await getPublishedArticleBySlug(db, "public-story"))?.id).toBe("public-1");
    expect(await getPublishedArticleBySlug(db, "draft-story")).toBeUndefined();
    expect(await getPublishedArticleBySlug(db, "../draft-story")).toBeUndefined();
  });

  it("enforces append-only audit events and valid actor identity", () => {
    sqlite
      .prepare(
        `INSERT INTO audit_events (id, actor_type, actor_id, action, resource_type)
         VALUES (?, 'user', ?, ?, ?)`,
      )
      .run("audit-1", "editor-1", "article.publish", "article");

    expect(() => sqlite.exec("UPDATE audit_events SET action = 'tampered'")).toThrow(
      /append-only/,
    );
    expect(() => sqlite.exec("DELETE FROM audit_events")).toThrow(/append-only/);
    expect(() =>
      sqlite
        .prepare(
          `INSERT INTO audit_events (id, actor_type, actor_id, action, resource_type)
           VALUES (?, 'user', NULL, ?, ?)`,
        )
        .run("audit-invalid", "article.publish", "article"),
    ).toThrow();
  });

  it("prevents a sent Telegram delivery without receipt data and duplicate revision delivery", () => {
    insertArticle("public-1", "public-story", "published", "2026-12-16T12:00:00.000Z");

    expect(() =>
      sqlite
        .prepare(
          `INSERT INTO telegram_deliveries
           (id, article_id, destination, status, idempotency_key)
           VALUES (?, ?, ?, 'sent', ?)`,
        )
        .run("delivery-invalid", "public-1", "channel", "key-invalid"),
    ).toThrow();

    sqlite
      .prepare(
        `INSERT INTO telegram_deliveries
         (id, article_id, destination, status, idempotency_key,
          telegram_message_id, sent_at)
         VALUES (?, ?, ?, 'sent', ?, ?, ?)`,
      )
      .run(
        "delivery-1",
        "public-1",
        "channel",
        "key-1",
        "message-123",
        "2026-12-16T12:01:00.000Z",
      );

    expect(() =>
      sqlite
        .prepare(
          `INSERT INTO telegram_deliveries
           (id, article_id, destination, idempotency_key)
           VALUES (?, ?, ?, ?)`,
        )
        .run("delivery-duplicate", "public-1", "channel", "key-2"),
    ).toThrow();
  });
});
