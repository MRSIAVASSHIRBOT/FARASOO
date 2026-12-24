import { describe, expect, it } from "vitest";
import {
  readLegacyAcademyCourseProgress,
  writeLegacyAcademyCourseLesson,
} from "./legacy-academy-course-progress";
import { LEGACY_ACADEMY_PROGRESS_KEY } from "./legacy-academy-state";

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key: string) { return values.get(key) ?? null; },
    setItem(key: string, value: string) { values.set(key, value); },
  };
}

describe("legacy Academy course progress adapter", () => {
  it("reads old progress for the selected course and ignores other course markers", () => {
    const storage = memoryStorage({
      [LEGACY_ACADEMY_PROGRESS_KEY]: JSON.stringify({
        javascript: [0, 2],
        git: [1],
        _meta: { lastCourse: "git", lastLesson: 1, updatedAt: "2026-12-22T00:00:00.000Z" },
      }),
    });
    expect(readLegacyAcademyCourseProgress(storage, "javascript")).toEqual({
      completed: [0, 2], lastLesson: 0, updatedAt: "2026-12-22T00:00:00.000Z",
    });
    expect(readLegacyAcademyCourseProgress(storage, "git").lastLesson).toBe(1);
  });

  it("writes progress without deleting other courses or changing the legacy data contract", () => {
    const storage = memoryStorage({
      [LEGACY_ACADEMY_PROGRESS_KEY]: JSON.stringify({
        html: [0, 1], git: [1],
        _meta: { lastCourse: "html", lastLesson: 1, updatedAt: "2026-12-21T00:00:00.000Z" },
      }),
    });
    const result = writeLegacyAcademyCourseLesson(
      storage, "javascript", 2, true, new Date("2026-12-24T00:00:00.000Z"),
    );
    const saved = JSON.parse(storage.getItem(LEGACY_ACADEMY_PROGRESS_KEY) ?? "{}");
    expect(result.completed).toEqual([2]);
    expect(saved.html).toEqual([0, 1]);
    expect(saved.git).toEqual([1]);
    expect(saved.javascript).toEqual([2]);
    expect(saved._meta.lastCourse).toBe("javascript");
    expect(saved._meta.lastLesson).toBe(2);
  });

  it("supports unchecking a lesson and validates unknown course or lesson identifiers", () => {
    const storage = memoryStorage({
      [LEGACY_ACADEMY_PROGRESS_KEY]: JSON.stringify({ linux: [0, 1, 2], _meta: {} }),
    });
    const result = writeLegacyAcademyCourseLesson(storage, "linux", 1, false);
    expect(result.completed).toEqual([0, 2]);
    expect(() => writeLegacyAcademyCourseLesson(storage, "unknown" as never, 0, true)).toThrow(/invalid/);
    expect(() => writeLegacyAcademyCourseLesson(storage, "linux", 5, true)).toThrow(/invalid/);
  });
});
