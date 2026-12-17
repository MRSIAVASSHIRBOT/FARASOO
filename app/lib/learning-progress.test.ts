import { describe, expect, it } from "vitest";
import {
  isLessonCompleted,
  loadCompletedLessonIds,
  setLessonCompletion,
} from "./learning-progress";

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    values,
  };
}

describe("local learning progress", () => {
  it("stores and restores completion per course and lesson", () => {
    const storage = createStorage();
    expect(setLessonCompletion(storage, "software", "software-lesson-1", true)).toBe(true);
    expect(isLessonCompleted(storage, "software", "software-lesson-1")).toBe(true);
    expect(isLessonCompleted(storage, "ai", "software-lesson-1")).toBe(false);
    expect(loadCompletedLessonIds(storage, "software", [
      "software-lesson-1",
      "software-lesson-2",
    ])).toEqual(["software-lesson-1"]);
  });

  it("does not count lesson IDs that are not currently published", () => {
    const storage = createStorage();
    setLessonCompletion(storage, "software", "software-lesson-1", true);
    setLessonCompletion(storage, "software", "software-lesson-2", true);

    expect(loadCompletedLessonIds(storage, "software", [
      "software-lesson-1",
    ])).toEqual(["software-lesson-1"]);
  });

  it("supports idempotent marking and unmarking", () => {
    const storage = createStorage();
    expect(setLessonCompletion(storage, "software", "software-lesson-1", true)).toBe(true);
    expect(setLessonCompletion(storage, "software", "software-lesson-1", true)).toBe(true);
    expect(loadCompletedLessonIds(storage, "software", ["software-lesson-1"])).toEqual([
      "software-lesson-1",
    ]);

    expect(setLessonCompletion(storage, "software", "software-lesson-1", false)).toBe(true);
    expect(isLessonCompleted(storage, "software", "software-lesson-1")).toBe(false);
  });

  it("ignores malformed, duplicate, oversized and unknown-version records", () => {
    const storage = createStorage();
    storage.values.set("fraso-learning:v1:bad-json", "{");
    storage.values.set("fraso-learning:v1:bad-index", JSON.stringify({
      version: 1,
      completedLessonIds: ["valid-id", "valid-id"],
      updatedAt: new Date().toISOString(),
    }));
    storage.values.set("fraso-learning:v1:bad-version", JSON.stringify({
      version: 2,
      completedLessonIds: [],
      updatedAt: new Date().toISOString(),
    }));
    storage.values.set("fraso-learning:v1:bad-date", JSON.stringify({
      version: 1,
      completedLessonIds: [],
      updatedAt: "not-a-date",
    }));

    expect(loadCompletedLessonIds(storage, "bad-json", [])).toEqual([]);
    expect(loadCompletedLessonIds(storage, "bad-index", ["valid-id"])).toEqual([]);
    expect(loadCompletedLessonIds(storage, "bad-version", [])).toEqual([]);
    expect(loadCompletedLessonIds(storage, "bad-date", [])).toEqual([]);
    expect(setLessonCompletion(storage, "bad-json", "new-id", true)).toBe(false);
    expect(storage.values.get("fraso-learning:v1:bad-json")).toBe("{");
  });

  it("rejects unsafe identifiers and handles unavailable storage", () => {
    const storage = createStorage();
    expect(setLessonCompletion(storage, "../software", "lesson-1", true)).toBe(false);
    expect(setLessonCompletion(storage, "software", "../lesson", true)).toBe(false);
    expect(loadCompletedLessonIds(storage, "software", ["../lesson"])).toEqual([]);

    const unavailable = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("quota"); },
    };
    expect(isLessonCompleted(unavailable, "software", "lesson-1")).toBe(false);
    expect(loadCompletedLessonIds(unavailable, "software", ["lesson-1"])).toEqual([]);
    expect(setLessonCompletion(unavailable, "software", "lesson-1", true)).toBe(false);
  });
});
