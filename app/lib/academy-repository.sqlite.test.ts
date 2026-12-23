import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getPublishedCourseBySlug,
  listPublishedCourses,
  listPublishedLessonPaths,
  type PublishedCourse,
} from "./academy-repository";
import type { EditorialD1 } from "./editorial-repository";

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

describe("academy repository against SQLite migrations", () => {
  beforeEach(() => {
    sqlite = new DatabaseSync(":memory:");
    sqlite.exec("PRAGMA foreign_keys = ON");
    for (const migration of migrationFiles) {
      sqlite.exec(readFileSync(migration, "utf8"));
    }
  });

  afterEach(() => {
    sqlite.close();
  });

  it("seeds three published course outlines with counts derived from lesson rows", async () => {
    const courses = await listPublishedCourses(createD1Adapter(sqlite));
    expect(courses).toHaveLength(3);
    expect(courses.map((course: PublishedCourse) => course.slug)).toEqual([
      "software",
      "ai",
      "systems",
    ]);
    expect(courses.map((course) => course.lessons)).toEqual([9, 9, 9]);
  });

  it("returns grouped modules and public outline titles without exposing draft lesson bodies", async () => {
    const course = await getPublishedCourseBySlug(createD1Adapter(sqlite), "software");
    expect(course).toBeDefined();
    expect(course?.modules).toHaveLength(3);
    expect(course?.modules[0]).toMatchObject({
      title: "تفکر محاسباتی",
      outcome: "تبدیل مسئله به الگوریتم",
      lessons: [
        { title: "صورت‌بندی مسئله", available: false, statusLabel: "در حال تدوین" },
        { title: "الگوریتم و شبه‌کد", available: false, statusLabel: "در حال تدوین" },
        { title: "متغیر و نوع داده", available: false, statusLabel: "در حال تدوین" },
      ],
    });
    expect(course?.prerequisites).toContain("آشنایی مقدماتی با رایانه");
    expect(course?.outcomes).toContain("نوشتن برنامه‌های خوانا با Python");
  });

  it("lists only published lesson paths with non-empty bodies in published courses", async () => {
    sqlite.prepare("UPDATE lessons SET status = 'published', body_markdown = ? WHERE id = ?")
      .run("متن واقعی درس", "software-lesson-1");
    sqlite.prepare("UPDATE lessons SET status = 'published', body_markdown = '' WHERE id = ?")
      .run("software-lesson-2");
    sqlite.prepare("UPDATE lessons SET status = 'draft', body_markdown = ? WHERE id = ?")
      .run("محتوای پیش‌نویس", "software-lesson-3");

    const paths = await listPublishedLessonPaths(createD1Adapter(sqlite));
    expect(paths).toEqual([{ courseSlug: "software", lessonSlug: "problem-framing" }]);
  });

  it("does not return unpublished courses or malformed slugs", async () => {
    sqlite
      .prepare(
        "INSERT INTO courses (id, slug, title, summary, status) VALUES (?, ?, ?, ?, 'draft')",
      )
      .run("private-course", "private-course", "دورهٔ خصوصی", "نباید عمومی شود");

    const db = createD1Adapter(sqlite);
    expect(await getPublishedCourseBySlug(db, "private-course")).toBeUndefined();
    expect(await getPublishedCourseBySlug(db, "../private-course")).toBeUndefined();
    const courses = await listPublishedCourses(db);
    expect(courses.some((course) => course.slug === "private-course")).toBe(false);
  });

  it("keeps a published lesson unavailable until its body is non-empty", async () => {
    sqlite.prepare("UPDATE lessons SET status = 'published' WHERE id = ?").run("software-lesson-1");

    const course = await getPublishedCourseBySlug(createD1Adapter(sqlite), "software");
    expect(course?.modules[0].lessons[0]).toMatchObject({
      available: false,
      statusLabel: "در حال تدوین",
    });

    sqlite.prepare("UPDATE lessons SET body_markdown = ? WHERE id = ?")
      .run("متن کامل درس", "software-lesson-1");

    const updated = await getPublishedCourseBySlug(createD1Adapter(sqlite), "software");
    expect(updated?.modules[0].lessons[0]).toMatchObject({
      available: true,
      statusLabel: "آمادهٔ یادگیری",
    });
  });
});
