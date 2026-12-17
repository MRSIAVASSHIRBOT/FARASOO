import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getPublishedCourseBySlug,
  getPublishedLessonBySlug,
} from "./academy-repository";
import type { EditorialD1 } from "./editorial-repository";

const migrationFiles = [
  "migrations/0001_initial.sql",
  "migrations/0002_editorial_workflow.sql",
  "migrations/0003_operational_ledger.sql",
  "migrations/0004_academy_curriculum.sql",
  "migrations/0005_publish_initial_software_lessons.sql",
  "migrations/0006_seed_editorial_guide.sql",
  "migrations/0007_prepare_conditions_loops_lesson.sql",
  "migrations/0008_prepare_functions_modules_lesson.sql",
  "migrations/0009_prepare_data_structures_lesson.sql",
  "migrations/0010_prepare_git_lesson.sql",
  "migrations/0011_comprehensive_academy_curriculum.sql",
  "migrations/0012_lesson_prerequisites_and_common_errors.sql",
  "migrations/0013_complete_conditions_loops_lesson_draft.sql",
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

describe("conditions and loops lesson content migration", () => {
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

  it("provides the full teaching structure and runnable-looking examples", () => {
    const row = sqlite
      .prepare("SELECT summary, body_markdown, status FROM lessons WHERE id = ?")
      .get("software-lesson-4") as {
        summary: string;
        body_markdown: string;
        status: string;
      };

    expect(row.summary).toContain("جریان اجرای برنامه");
    expect(row.status).toBe("draft");
    for (const section of [
      "## هدف‌های یادگیری",
      "## پیش‌نیاز و واژگان",
      "## ۶. مثال هدایت‌شده: محاسبهٔ مجموع",
      "## تمرین مرحله‌ای",
      "## خودارزیابی",
      "## خطاهای رایج و روش تشخیص",
      "## معیار تسلط",
      "## منابع تکمیلی",
    ]) {
      expect(row.body_markdown).toContain(section);
    }
    expect(row.body_markdown).toContain("while count <= 3:");
    expect(row.body_markdown).toContain("range(1, 4)");
    expect(row.body_markdown).toContain("https://docs.python.org/3/tutorial/controlflow.html");
    expect((row.body_markdown.match(/```python/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });

  it("keeps the authored lesson hidden until a human publication review", async () => {
    const db = createD1Adapter(sqlite);
    const course = await getPublishedCourseBySlug(db, "software");
    const lesson = course?.modules.flatMap((module) => module.lessons)
      .find((item) => item.slug === "conditions-loops");

    expect(lesson).toMatchObject({
      available: false,
      statusLabel: "در حال تدوین",
    });
    expect(await getPublishedLessonBySlug(db, "software", "conditions-loops")).toBeUndefined();
    expect(await getPublishedLessonBySlug(db, "software", "problem-framing")).toBeDefined();
  });
});
