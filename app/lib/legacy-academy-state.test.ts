import { describe, expect, it } from "vitest";
import {
  LEGACY_ACADEMY_ASSESSMENTS_KEY,
  LEGACY_ACADEMY_PRACTICE_KEY,
  LEGACY_ACADEMY_PROGRESS_KEY,
  mergeLegacyAcademyBackup,
  parseLegacyAcademyAssessments,
  parseLegacyAcademyPractice,
  parseLegacyAcademyProgress,
  parseLegacyAcademyBackup,
  readLegacyAcademyBackup,
} from "./legacy-academy-state";

describe("legacy Academy local state", () => {
  it("parses the six old learning tracks and their last-visited metadata", () => {
    const value = parseLegacyAcademyProgress({
      html: [0, 1, 1],
      javascript: [2, 4],
      _meta: { lastCourse: "javascript", lastLesson: 3, updatedAt: "2026-12-23T12:00:00.000Z" },
    });
    expect(value?.progress.html).toEqual([0, 1]);
    expect(value?.progress.javascript).toEqual([2, 4]);
    expect(value?.meta.lastCourse).toBe("javascript");
    expect(() => parseLegacyAcademyProgress({ unknown: [0] })).toThrow(/progress is invalid/);
  });

  it("validates assessment results, history and project checklists", () => {
    const state = parseLegacyAcademyAssessments({
      results: {
        html: {
          score: 80, attempts: 2, completedAt: "2026-12-20T10:00:00.000Z",
          history: [{ score: 80, correct: 4, total: 5, completedAt: "2026-12-20T10:00:00.000Z" }],
        },
      },
      projects: { html: [0, 2, 2] },
    });
    expect(state?.results.html?.passed).toBe(true);
    expect(state?.projects.html).toEqual([0, 2]);
    expect(() => parseLegacyAcademyAssessments({ projects: { html: [5] } })).toThrow(/checklist is invalid/);
  });

  it("validates the old JavaScript practice store against known challenge IDs", () => {
    const state = parseLegacyAcademyPractice({
      version: 1, completed: ["js-variables", "js-object"],
      attempts: { "js-variables": 4, "js-object": 2 },
    });
    expect(state?.completed).toEqual(["js-variables", "js-object"]);
    expect(state?.attempts["js-variables"]).toBe(4);
    expect(() => parseLegacyAcademyPractice({ completed: ["unknown"] })).toThrow(/completed practice list/);
  });

  it("reads only the three known Academy keys from browser storage", () => {
    const storage = {
      getItem(key: string) {
        if (key === LEGACY_ACADEMY_PROGRESS_KEY) return JSON.stringify({ html: [1], _meta: {} });
        if (key === LEGACY_ACADEMY_ASSESSMENTS_KEY) return JSON.stringify({ results: {}, projects: {} });
        if (key === LEGACY_ACADEMY_PRACTICE_KEY) return JSON.stringify({ version: 1, completed: [], attempts: {} });
        return "unrelated";
      },
    };
    expect(readLegacyAcademyBackup(storage).progress?.progress.html).toEqual([1]);
    expect(readLegacyAcademyBackup(storage).practice?.completed).toEqual([]);
  });

  it("round-trips normalized legacy Academy state through a backup record", () => {
    const backup = parseLegacyAcademyBackup({
      progress: {
        progress: { html: [0, 1], javascript: [2] },
        meta: { lastCourse: "javascript", lastLesson: 3, updatedAt: "2026-12-22T10:00:00.000Z" },
      },
      assessments: {
        results: { html: { score: 80, attempts: 2, completedAt: "2026-12-20T10:00:00.000Z", history: [] } },
        projects: { html: [0, 2] },
      },
      practice: { version: 1, completed: ["js-variables"], attempts: { "js-variables": 4 } },
    });
    expect(backup.progress?.progress.html).toEqual([0, 1]);
    expect(backup.progress?.meta.lastCourse).toBe("javascript");
    expect(backup.assessments?.results.html?.passed).toBe(true);
    expect(backup.assessments?.projects.html).toEqual([0, 2]);
    expect(backup.practice?.completed).toEqual(["js-variables"]);
  });

  it("merges completed lessons and practice without discarding current progress", () => {
    const merged = mergeLegacyAcademyBackup(
      {
        progress: { progress: { html: [0, 1] }, meta: { lastCourse: "html", lastLesson: 2, updatedAt: "2026-12-20T00:00:00.000Z" } },
        assessments: { results: {}, projects: {} },
        practice: { version: 1, completed: ["js-variables"], attempts: { "js-variables": 2 } },
      },
      {
        progress: { progress: { html: [1, 2], css: [0] }, meta: { lastCourse: "css", lastLesson: 1, updatedAt: "2026-12-22T00:00:00.000Z" } },
        assessments: { results: {}, projects: {} },
        practice: { version: 1, completed: ["js-object"], attempts: { "js-variables": 3, "js-object": 1 } },
      },
    );
    expect(merged.progress?.progress.html).toEqual([0, 1, 2]);
    expect(merged.progress?.progress.css).toEqual([0]);
    expect(merged.progress?.meta.lastCourse).toBe("css");
    expect(merged.practice?.completed).toEqual(["js-variables", "js-object"]);
    expect(merged.practice?.attempts["js-variables"]).toBe(3);
  });
});
