import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { EditorialD1 } from "./editorial-repository";
import { normalizePublicSearchQuery, searchPublicContent } from "./search-repository";

const migrationFiles = [
  "migrations/0001_initial.sql",
  "migrations/0002_editorial_workflow.sql",
  "migrations/0003_operational_ledger.sql",
  "migrations/0004_academy_curriculum.sql",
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
          return { results: database.prepare(query).all(...values) as T[] };
        },
        async first<T>() {
          return (database.prepare(query).get(...values) as T | undefined) ?? null;
        },
      };
      return statement;
    },
  };
}

function insertCourse(
  id: string,
  slug: string,
  title: string,
  summary: string,
  status: "draft" | "published",
  overview = "",
) {
  sqlite.prepare(
    "INSERT INTO courses (id, slug, title, summary, status, overview) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(id, slug, title, summary, status, overview);
}

function insertLesson(
  id: string,
  courseId: string,
  slug: string,
  title: string,
  summary: string,
  body: string,
  status: "draft" | "published",
) {
  sqlite.prepare(
    "INSERT INTO lessons (id, course_id, slug, title, summary, body_markdown, status) " +
    "VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).run(id, courseId, slug, title, summary, body, status);
}

function insertArticle(
  id: string,
  slug: string,
  title: string,
  excerpt: string,
  body: string,
  status: "draft" | "published",
  publishedAt: string | null,
) {
  sqlite.prepare(
    "INSERT INTO articles (id, slug, title, excerpt, body_markdown, telegram_teaser, status, published_at) " +
    "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(id, slug, title, excerpt, body, "خلاصه", status, publishedAt);
}

describe("public content search", () => {
  beforeEach(() => {
    sqlite = new DatabaseSync(":memory:");
    sqlite.exec("PRAGMA foreign_keys = ON");
    for (const migration of migrationFiles) {
      sqlite.exec(readFileSync(migration, "utf8"));
    }

    insertCourse(
      "course-public",
      "search-systems",
      "سیستم‌عامل و شبکه",
      "یادگیری شبکه و Linux",
      "published",
      "مفاهیم DNS، TCP و امنیت ارتباطات",
    );
    insertCourse(
      "course-draft",
      "private-systems",
      "شبکهٔ محرمانه",
      "این محتوا نباید در جست‌وجو باشد",
      "draft",
      "شبکه و DNS",
    );

    insertLesson(
      "lesson-public",
      "course-public",
      "dns-basics",
      "مبانی DNS",
      "آشنایی با نام دامنه",
      "DNS نام دامنه را به رکوردهای شبکه نگاشت می‌کند.",
      "published",
    );
    insertLesson(
      "lesson-draft",
      "course-public",
      "dns-draft",
      "پیش‌نویس DNS",
      "متن پیش‌نویس",
      "DNS پیش‌نویس و منتشرنشده",
      "draft",
    );
    insertLesson(
      "lesson-hidden-course",
      "course-draft",
      "dns-private",
      "درس یک دورهٔ خصوصی",
      "DNS و شبکه",
      "DNS",
      "published",
    );

    insertArticle(
      "article-public",
      "verify-network",
      "راهنمای بررسی شبکه",
      "DNS و اتصال امن",
      "در این راهنما دربارهٔ شبکه و امنیت ارتباط توضیح داده می‌شود.",
      "published",
      "2026-12-19T00:00:00.000Z",
    );
    insertArticle(
      "article-draft",
      "private-network",
      "پیش‌نویس شبکه",
      "DNS و دادهٔ خصوصی",
      "محتوای منتشرنشده",
      "draft",
      null,
    );
    insertArticle(
      "article-percent",
      "literal-percent",
      "سهم ۵۰٪",
      "یک مقدار شامل درصد",
      "این متن نویسهٔ درصد دارد: 50%.",
      "published",
      "2026-12-19T00:00:00.000Z",
    );
  });

  afterEach(() => sqlite.close());

  it("normalizes whitespace and rejects too-short or too-long input", () => {
    expect(normalizePublicSearchQuery("  شبکه\n\tایمن  ")).toBe("شبکه ایمن");
    expect(normalizePublicSearchQuery("x")).toBe("");
    expect(normalizePublicSearchQuery("x".repeat(81))).toBe("");
    expect(normalizePublicSearchQuery(null)).toBe("");
  });

  it("finds public articles, courses and published lessons", async () => {
    const results = await searchPublicContent(createD1Adapter(sqlite), "شبکه");

    expect(results.map((result) => result.kind)).toEqual(
      expect.arrayContaining(["article", "course", "lesson"]),
    );
    expect(results.find((result) => result.kind === "article")?.href).toBe(
      "/news/verify-network",
    );
    expect(results.some((result) => result.kind === "course" && result.href === "/academy/search-systems")).toBe(true);
    expect(results.find((result) => result.kind === "lesson")?.href).toBe(
      "/academy/search-systems/dns-basics",
    );
  });

  it("never returns draft articles, draft lessons or lessons in draft courses", async () => {
    const results = await searchPublicContent(createD1Adapter(sqlite), "پیش‌نویس DNS");

    expect(results.some((result) => result.href.includes("private-network"))).toBe(false);
    expect(results.some((result) => result.href.includes("dns-draft"))).toBe(false);
    expect(results.some((result) => result.href.includes("dns-private"))).toBe(false);
  });

  it("treats SQL wildcard characters as literal text and keeps values bound", async () => {
    const percent = await searchPublicContent(createD1Adapter(sqlite), "50%");
    expect(percent.map((result) => result.href)).toContain("/news/literal-percent");

    const injection = await searchPublicContent(
      createD1Adapter(sqlite),
      "' OR 1=1 --",
    );
    expect(injection).toHaveLength(0);
  });

  it("enforces the result limit", async () => {
    const results = await searchPublicContent(createD1Adapter(sqlite), "شبکه", 1);
    expect(results).toHaveLength(1);
    await expect(searchPublicContent(createD1Adapter(sqlite), "شبکه", 51)).rejects.toThrow(
      /between 1 and 50/,
    );
  });
});
