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
];

let sqlite: DatabaseSync;

describe("AI and Systems lesson enrichment migration", () => {
  beforeEach(() => {
    sqlite = new DatabaseSync(":memory:");
    sqlite.exec("PRAGMA foreign_keys = ON");
    for (const migration of migrations) sqlite.exec(readFileSync(migration, "utf8"));
  });
  afterEach(() => sqlite.close());

  it("adds a practical example and an authoritative reference to all 35 AI/Systems lessons", () => {
    const rows = sqlite.prepare(
      "SELECT c.slug AS course, l.id, l.body_markdown FROM lessons l " +
      "JOIN courses c ON c.id=l.course_id WHERE c.slug IN ('ai','systems') " +
      "AND c.status='published' AND l.status='published' AND length(trim(l.body_markdown))>0"
    ).all() as Array<{course:string;id:string;body_markdown:string}>;

    expect(rows.filter(x => x.course === "ai")).toHaveLength(17);
    expect(rows.filter(x => x.course === "systems")).toHaveLength(18);
    for (const row of rows) {
      expect(row.body_markdown, row.id).toContain("## نمونهٔ اجرایی تکمیلی");
      expect(row.body_markdown, row.id).toContain("## منابع رسمی");
      expect(row.body_markdown, row.id).toMatch(/https:\/\//);
      const fences = (row.body_markdown.match(/\x60\x60\x60/g) ?? []).length;
      expect(fences, row.id).toBeGreaterThanOrEqual(2);
      expect(fences % 2, row.id).toBe(0);
    }
  });

  it("is idempotent and leaves the software track untouched", () => {
    const migration = readFileSync("migrations/0015_add_ai_systems_examples_sources.sql", "utf8");
    sqlite.exec(migration);
    sqlite.exec(migration);
    const ai = sqlite.prepare("SELECT body_markdown FROM lessons WHERE id='ai-lesson-1'").get() as {body_markdown:string};
    const software = sqlite.prepare("SELECT body_markdown FROM lessons WHERE id='software-lesson-1'").get() as {body_markdown:string};
    expect((ai.body_markdown.match(/## نمونهٔ اجرایی تکمیلی/g) ?? [])).toHaveLength(1);
    expect(software.body_markdown).not.toContain("## نمونهٔ اجرایی تکمیلی");
  });

  it("keeps Linux examples away from destructive and network-scanning commands", () => {
    const rows = sqlite.prepare(
      "SELECT l.slug, l.body_markdown FROM lessons l JOIN courses c ON c.id=l.course_id " +
      "WHERE c.slug='systems' AND l.status='published'"
    ).all() as Array<{slug:string;body_markdown:string}>;
    for (const row of rows) {
      const section = row.body_markdown.split("## نمونهٔ اجرایی تکمیلی").at(-1) ?? "";
      expect(section, row.slug).not.toMatch(/\bnmap\b|\brm\s+-rf\b|\biptables\s+-F\b|\bufw\s+(allow|deny|delete|reset)\b/i);
    }
  });
});
