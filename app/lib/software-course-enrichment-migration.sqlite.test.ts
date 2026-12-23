import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const migrations = [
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
  "migrations/0014_publish_reviewed_micro_lessons.sql",
  "migrations/0015_add_ai_systems_examples_sources.sql",
  "migrations/0016_enrich_software_lessons_sources_examples.sql",
];

let sqlite: DatabaseSync;

describe("Software lesson enrichment migration", () => {
  beforeEach(() => {
    sqlite = new DatabaseSync(":memory:");
    sqlite.exec("PRAGMA foreign_keys = ON");
    for (const migration of migrations) sqlite.exec(readFileSync(migration, "utf8"));
  });
  afterEach(() => sqlite.close());

  it("adds official sources to all 14 published Software lessons", () => {
    const rows = sqlite.prepare(
      "SELECT l.id, l.body_markdown FROM lessons l JOIN courses c ON c.id=l.course_id " +
      "WHERE c.slug='software' AND c.status='published' AND l.status='published'"
    ).all() as Array<{id:string;body_markdown:string}>;

    expect(rows).toHaveLength(14);
    for (const row of rows) {
      expect(row.body_markdown, row.id).toContain("## منابع رسمی و مطالعهٔ بیشتر");
      expect(row.body_markdown, row.id).toMatch(/https:\/\//);
    }
  });

  it("adds examples to the four software lessons that previously had none", () => {
    const rows = sqlite.prepare(
      "SELECT id, body_markdown FROM lessons WHERE id IN (" +
      "'software-lesson-1','software-lesson-2','software-lesson-12','software-lesson-14')"
    ).all() as Array<{id:string;body_markdown:string}>;

    expect(rows).toHaveLength(4);
    for (const row of rows) {
      expect(row.body_markdown, row.id).toContain("## نمونهٔ تکمیلی");
      expect(row.body_markdown, row.id).toContain("```python");
    }
  });

  it("is idempotent and preserves the published lesson count", () => {
    const migration = readFileSync("migrations/0016_enrich_software_lessons_sources_examples.sql", "utf8");
    sqlite.exec(migration);
    sqlite.exec(migration);
    const count = sqlite.prepare(
      "SELECT COUNT(*) AS n FROM lessons l JOIN courses c ON c.id=l.course_id " +
      "WHERE c.slug='software' AND c.status='published' AND l.status='published'"
    ).get() as {n:number};
    const target = sqlite.prepare("SELECT body_markdown FROM lessons WHERE id='software-lesson-1'").get() as {body_markdown:string};
    expect(count.n).toBe(14);
    expect((target.body_markdown.match(/## نمونهٔ تکمیلی/g) ?? [])).toHaveLength(1);
    expect((target.body_markdown.match(/## منابع رسمی و مطالعهٔ بیشتر/g) ?? [])).toHaveLength(1);
  });
});