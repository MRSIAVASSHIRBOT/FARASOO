import { describe, expect, it } from "vitest";
import {
  loadLastLessonVisit,
  recordLastLessonVisit,
} from "./learning-journey";

const publishedLessons = [
  { courseSlug: "software", lessonSlug: "conditions-loops" },
  { courseSlug: "ai", lessonSlug: "language-models" },
];

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    values,
  };
}

describe("local learning journey", () => {
  it("records and restores the last published lesson for this browser", () => {
    const storage = createStorage();
    expect(recordLastLessonVisit(storage, {
      courseSlug: "software",
      lessonSlug: "conditions-loops",
      courseTitle: "مهندسی نرم‌افزار و Python",
      lessonTitle: "شرط و تکرار",
    })).toBe(true);

    const restored = loadLastLessonVisit(storage, publishedLessons);
    expect(restored?.courseSlug).toBe("software");
    expect(restored?.lessonSlug).toBe("conditions-loops");
    expect(restored?.courseTitle).toBe("مهندسی نرم‌افزار و Python");
    expect(restored?.lessonTitle).toBe("شرط و تکرار");
    expect(Number.isFinite(Date.parse(restored?.visitedAt ?? ""))).toBe(true);
  });

  it("updates the bookmark when a later lesson is visited", () => {
    const storage = createStorage();
    recordLastLessonVisit(storage, {
      courseSlug: "software",
      lessonSlug: "conditions-loops",
      courseTitle: "نرم‌افزار",
      lessonTitle: "شرط و تکرار",
    });
    recordLastLessonVisit(storage, {
      courseSlug: "ai",
      lessonSlug: "language-models",
      courseTitle: "هوش مصنوعی",
      lessonTitle: "مدل‌های زبانی",
    });

    expect(loadLastLessonVisit(storage, publishedLessons)?.lessonSlug).toBe("language-models");
  });

  it("ignores a saved lesson that is no longer published", () => {
    const storage = createStorage();
    recordLastLessonVisit(storage, {
      courseSlug: "software",
      lessonSlug: "conditions-loops",
      courseTitle: "نرم‌افزار",
      lessonTitle: "شرط و تکرار",
    });

    expect(loadLastLessonVisit(storage, [
      { courseSlug: "software", lessonSlug: "variables-data-types" },
    ])).toBeNull();
    expect(storage.values.size).toBe(1);
  });

  it("rejects malformed, unsupported, or invalid stored records", () => {
    const storage = createStorage();
    const key = "fraso-journey:v1:last-lesson";
    const valid = {
      version: 1,
      courseSlug: "software",
      lessonSlug: "conditions-loops",
      courseTitle: "نرم‌افزار",
      lessonTitle: "شرط و تکرار",
      visitedAt: new Date().toISOString(),
    };

    for (const [name, value] of [
      ["malformed", "{"],
      ["version", JSON.stringify({ ...valid, version: 2 })],
      ["slug", JSON.stringify({ ...valid, lessonSlug: "../private" })],
      ["title", JSON.stringify({ ...valid, lessonTitle: "" })],
      ["date", JSON.stringify({ ...valid, visitedAt: "not-a-date" })],
    ]) {
      storage.values.set(key, value);
      expect(loadLastLessonVisit(storage, publishedLessons), name).toBeNull();
    }
  });

  it("rejects unsafe writes and handles unavailable storage", () => {
    const storage = createStorage();
    expect(recordLastLessonVisit(storage, {
      courseSlug: "../software",
      lessonSlug: "conditions-loops",
      courseTitle: "نرم‌افزار",
      lessonTitle: "شرط و تکرار",
    })).toBe(false);
    expect(recordLastLessonVisit(storage, {
      courseSlug: undefined,
      lessonSlug: "conditions-loops",
      courseTitle: "نرم‌افزار",
      lessonTitle: "شرط و تکرار",
    } as unknown as Parameters<typeof recordLastLessonVisit>[1])).toBe(false);
    expect(recordLastLessonVisit(storage, {
      courseSlug: "software",
      lessonSlug: "conditions-loops",
      courseTitle: "نرم‌افزار",
      lessonTitle: "x".repeat(161),
    })).toBe(false);

    const unavailable = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("quota"); },
    };
    expect(loadLastLessonVisit(unavailable, publishedLessons)).toBeNull();
    expect(recordLastLessonVisit(unavailable, {
      courseSlug: "software",
      lessonSlug: "conditions-loops",
      courseTitle: "نرم‌افزار",
      lessonTitle: "شرط و تکرار",
    })).toBe(false);
  });
});
