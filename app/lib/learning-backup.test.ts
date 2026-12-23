import { describe, expect, it } from "vitest";
import {
  createLearningBackup,
  LEARNING_BACKUP_FORMAT,
  LEARNING_BACKUP_VERSION,
  PREVIOUS_LEARNING_BACKUP_VERSION,
  LEGACY_LEARNING_BACKUP_VERSION,
  LearningBackupRestoreError,
  MAX_LEARNING_BACKUP_FILE_BYTES,
  MAX_LEARNING_BACKUP_LENGTH,
  parseLearningBackup,
  restoreLearningBackup,
} from "./learning-backup";

function createStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    get length() {
      return values.size;
    },
    key(index: number) {
      return [...values.keys()][index] ?? null;
    },
    getItem(key: string) {
      return values.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      values.set(key, value);
    },
    removeItem(key: string) {
      values.delete(key);
    },
    values,
  };
}

function lessonRecord(ids: string[], updatedAt = "2026-12-20T10:00:00.000Z") {
  return JSON.stringify({ version: 1, completedLessonIds: ids, updatedAt });
}

function practiceRecord(
  draft: string,
  checkedCriteria: number[],
  updatedAt = "2026-12-20T10:00:00.000Z",
) {
  return JSON.stringify({ version: 1, draft, checkedCriteria, updatedAt });
}

function assessmentRecord(
  percentage: number,
  completedAt = "2026-12-20T10:00:00.000Z",
) {
  const total = 5;
  const correct = Math.round((percentage / 100) * total);
  const normalizedPercentage = Math.round((correct / total) * 100);
  return JSON.stringify({
    version: 1,
    total,
    answered: total,
    correct,
    percentage: normalizedPercentage,
    passed: normalizedPercentage >= 70,
    completedAt,
  });
}

function visitRecord(lessonSlug: string, visitedAt = "2026-12-20T10:00:00.000Z") {
  return JSON.stringify({
    version: 1,
    courseSlug: "software",
    lessonSlug,
    courseTitle: "مهندسی نرم‌افزار و Python",
    lessonTitle: "درس نمونه",
    visitedAt,
  });
}

describe("learning backup", () => {
  it("exports and parses all supported local learning stores", () => {
    const storage = createStorage({
      "fraso-learning:v1:software": lessonRecord(["lesson-1", "lesson-2"]),
      "fraso-practice:v1:py-01": practiceRecord("print('hello')", [0]),
      "fraso-assessment:v1:software": assessmentRecord(80),
      "fraso-journey:v1:last-lesson": visitRecord("conditions-loops"),
      "mrsiavash-progress-python": JSON.stringify(["setup", "data"]),
      "mrsiavash-progress-web": JSON.stringify(["html"]),
      "mr-siavash-ai.python-course.v1": JSON.stringify({ v: 1, current: 5, done: [0, 1, 4] }),
      "mr-siavash-ai.python-course.v1": JSON.stringify({ v: 1, current: 5, done: [0, 1, 4] }),
      "unrelated-setting": "dark",
    });

    const serialized = createLearningBackup(storage, "2026-12-24T00:00:00.000Z");
    const backup = parseLearningBackup(serialized);

    expect(JSON.parse(serialized)).toMatchObject({
      format: LEARNING_BACKUP_FORMAT,
      version: LEARNING_BACKUP_VERSION,
      exportedAt: "2026-12-24T00:00:00.000Z",
    });
    expect(backup.lessonProgress).toEqual([{
      courseSlug: "software",
      completedLessonIds: ["lesson-1", "lesson-2"],
      updatedAt: "2026-12-20T10:00:00.000Z",
    }]);
    expect(backup.practiceProgress[0].draft).toBe("print('hello')");
    expect(backup.assessmentResults[0].percentage).toBe(80);
    expect(backup.legacyChecklists).toEqual([
      { trackId: "python", completedLessonIds: ["setup", "data"] },
      { trackId: "web", completedLessonIds: ["html"] },
    ]);
    expect(backup.legacyPythonCourse).toEqual({ current: 5, done: [0, 1, 4] });
    expect(backup.legacyPythonCourse).toEqual({ current: 5, done: [0, 1, 4] });
    expect(backup.lastLessonVisit?.lessonSlug).toBe("conditions-loops");
    expect(serialized).not.toContain("dark");
  });

  it("round-trips Unicode drafts and accepts an empty learning profile", () => {
    const storage = createStorage({
      "fraso-practice:v1:py-01": practiceRecord("ایدهٔ تازه ✨\nprint('سلام')", []),
    });
    const parsed = parseLearningBackup(createLearningBackup(storage));
    expect(parsed.practiceProgress[0].draft).toContain("ایدهٔ تازه ✨");

    const empty = parseLearningBackup(createLearningBackup(createStorage()));
    expect(empty.lessonProgress).toEqual([]);
    expect(empty.practiceProgress).toEqual([]);
    expect(empty.assessmentResults).toEqual([]);
    expect(empty.legacyChecklists).toEqual([]);
    expect(empty.legacyPythonCourse).toBeNull();
    expect(empty.legacyPythonCourse).toBeNull();
    expect(empty.lastLessonVisit).toBeNull();
  });

  it("rejects malformed, unrelated, unsupported, oversized, and duplicate backups", () => {
    expect(() => parseLearningBackup("{")).toThrow(/valid JSON/);
    expect(() => parseLearningBackup(JSON.stringify({ notes: "unrelated" }))).toThrow(/Unsupported/);
    expect(() => parseLearningBackup(" ".repeat(MAX_LEARNING_BACKUP_LENGTH + 1))).toThrow(/too large/);

    const valid = JSON.parse(createLearningBackup(createStorage()));
    expect(() => parseLearningBackup(JSON.stringify({ ...valid, version: 4 }))).toThrow(/Unsupported/);
    expect(() => parseLearningBackup(JSON.stringify({
      ...valid,
      lessonProgress: [
        { courseSlug: "software", completedLessonIds: [], updatedAt: "2026-12-20T10:00:00.000Z" },
        { courseSlug: "software", completedLessonIds: [], updatedAt: "2026-12-20T10:00:00.000Z" },
      ],
    }))).toThrow(/duplicate/);
  });

  it("rejects invalid lesson, practice, assessment, and navigation records", () => {
    const valid = JSON.parse(createLearningBackup(createStorage()));
    expect(() => parseLearningBackup(JSON.stringify({
      ...valid,
      lessonProgress: [{ courseSlug: "../private", completedLessonIds: [], updatedAt: "2026-12-20T10:00:00.000Z" }],
    }))).toThrow(/lesson record/);
    expect(() => parseLearningBackup(JSON.stringify({
      ...valid,
      practiceProgress: [{ exerciseId: "py-01", draft: "x", checkedCriteria: [0, 0], updatedAt: "2026-12-20T10:00:00.000Z" }],
    }))).toThrow(/practice record/);
    expect(() => parseLearningBackup(JSON.stringify({
      ...valid,
      assessmentResults: [{
        courseSlug: "software", total: 5, answered: 5, correct: 5,
        percentage: 80, passed: true, completedAt: "2026-12-20T10:00:00.000Z",
      }],
    }))).toThrow(/assessment record/);
    expect(() => parseLearningBackup(JSON.stringify({
      ...valid,
      lastLessonVisit: { courseSlug: "software", lessonSlug: "../private", courseTitle: "Course", lessonTitle: "Lesson", visitedAt: "2026-12-20T10:00:00.000Z" },
    }))).toThrow(/lesson visit/);
  });

  it("refuses to create a backup when an existing local record is malformed", () => {
    const storage = createStorage({
      "fraso-learning:v1:software": "{",
    });
    expect(() => createLearningBackup(storage)).toThrow(/invalid JSON/);
  });

  it("refuses to export a malformed legacy checklist instead of silently dropping it", () => {
    const storage = createStorage({
      "mrsiavash-progress-python": JSON.stringify(["setup", "unknown-lesson"]),
    });
    expect(() => createLearningBackup(storage)).toThrow(/legacy learning checklist is invalid/);
  });

  it("merges lesson markers and keeps the newest practice, assessment, and last-visit records", () => {
    const storage = createStorage({
      "fraso-learning:v1:software": lessonRecord(["lesson-1", "lesson-2"], "2026-12-21T10:00:00.000Z"),
      "fraso-practice:v1:py-01": practiceRecord("newer local draft", [1], "2026-12-23T10:00:00.000Z"),
      "fraso-assessment:v1:software": assessmentRecord(80, "2026-12-23T10:00:00.000Z"),
      "fraso-journey:v1:last-lesson": visitRecord("newer-lesson", "2026-12-23T10:00:00.000Z"),
      "unrelated-setting": "light",
    });
    const source = createStorage({
      "fraso-learning:v1:software": lessonRecord(["lesson-2", "lesson-3"], "2026-12-22T10:00:00.000Z"),
      "fraso-practice:v1:py-01": practiceRecord("older external draft", [0], "2026-12-22T10:00:00.000Z"),
      "fraso-practice:v1:py-02": practiceRecord("new exercise draft", [], "2026-12-22T10:00:00.000Z"),
      "fraso-assessment:v1:software": assessmentRecord(100, "2026-12-22T10:00:00.000Z"),
      "fraso-journey:v1:last-lesson": visitRecord("older-lesson", "2026-12-22T10:00:00.000Z"),
    });

    const summary = restoreLearningBackup(storage, createLearningBackup(source));

    expect(JSON.parse(storage.getItem("fraso-learning:v1:software") ?? "{}").completedLessonIds)
      .toEqual(["lesson-1", "lesson-2", "lesson-3"]);
    expect(JSON.parse(storage.getItem("fraso-practice:v1:py-01") ?? "{}").draft).toBe("newer local draft");
    expect(JSON.parse(storage.getItem("fraso-practice:v1:py-02") ?? "{}").draft).toBe("new exercise draft");
    expect(JSON.parse(storage.getItem("fraso-assessment:v1:software") ?? "{}").percentage).toBe(80);
    expect(JSON.parse(storage.getItem("fraso-journey:v1:last-lesson") ?? "{}").lessonSlug).toBe("newer-lesson");
    expect(storage.getItem("unrelated-setting")).toBe("light");
    expect(summary).toMatchObject({
      lessonCourses: 1,
      practiceExercises: 2,
      assessmentResults: 1,
      lastLessonVisit: false,
      updatedRecords: 2,
    });
  });


  it("imports version-1 backups without legacy checklist records", () => {
    const legacy = JSON.parse(createLearningBackup(createStorage()));
    legacy.version = LEGACY_LEARNING_BACKUP_VERSION;
    delete legacy.legacyChecklists;
    delete legacy.legacyPythonCourse;

    const parsed = parseLearningBackup(JSON.stringify(legacy));
    expect(parsed.version).toBe(LEARNING_BACKUP_VERSION);
    expect(parsed.legacyChecklists).toEqual([]);
  });

  it("imports version-2 backups without the Python course field", () => {
    const previous = JSON.parse(createLearningBackup(createStorage()));
    previous.version = PREVIOUS_LEARNING_BACKUP_VERSION;
    delete previous.legacyPythonCourse;
    const parsed = parseLearningBackup(JSON.stringify(previous));
    expect(parsed.version).toBe(LEARNING_BACKUP_VERSION);
    expect(parsed.legacyPythonCourse).toBeNull();
  });

  it("rejects malformed or duplicate legacy Python course progress", () => {
    const valid = JSON.parse(createLearningBackup(createStorage()));
    for (const legacyPythonCourse of [
      { current: 12, done: [] },
      { current: 0, done: [12] },
      { current: 0, done: [1, 1] },
      { current: 0, done: "not-an-array" },
    ]) {
      expect(() => parseLearningBackup(JSON.stringify({
        ...valid, legacyPythonCourse,
      }))).toThrow(/legacy Python course progress/);
    }
    const storage = createStorage({
      "mr-siavash-ai.python-course.v1": JSON.stringify({ v: 2, current: 0, done: [] }),
    });
    expect(() => createLearningBackup(storage)).toThrow(/unsupported version/);
  });

  it("merges legacy Python course completions and preserves the current local lesson", () => {
    const storage = createStorage({
      "mr-siavash-ai.python-course.v1": JSON.stringify({ v: 1, current: 2, done: [0, 1] }),
    });
    const source = createStorage({
      "mr-siavash-ai.python-course.v1": JSON.stringify({ v: 1, current: 8, done: [1, 3, 5] }),
    });
    const summary = restoreLearningBackup(storage, createLearningBackup(source));
    expect(JSON.parse(storage.getItem("mr-siavash-ai.python-course.v1") ?? "{}"))
      .toEqual({ v: 1, current: 2, done: [0, 1, 3, 5] });
    expect(summary.legacyPythonCourseLessons).toBe(3);
    expect(summary.updatedRecords).toBe(1);
  });

  it("rejects unknown tracks, unknown lesson IDs, and duplicate legacy checklist records", () => {
    const valid = JSON.parse(createLearningBackup(createStorage()));
    expect(() => parseLearningBackup(JSON.stringify({
      ...valid,
      legacyChecklists: [{ trackId: "admin", completedLessonIds: ["setup"] }],
    }))).toThrow(/legacy checklist/);
    expect(() => parseLearningBackup(JSON.stringify({
      ...valid,
      legacyChecklists: [{ trackId: "python", completedLessonIds: ["not-a-lesson"] }],
    }))).toThrow(/legacy checklist/);
    expect(() => parseLearningBackup(JSON.stringify({
      ...valid,
      legacyChecklists: [
        { trackId: "python", completedLessonIds: ["setup"] },
        { trackId: "python", completedLessonIds: ["data"] },
      ],
    }))).toThrow(/duplicate legacy checklist/);
  });

  it("merges legacy checklist markers by union without removing current progress", () => {
    const storage = createStorage({
      "mrsiavash-progress-python": JSON.stringify(["setup", "data"]),
    });
    const source = createStorage({
      "mrsiavash-progress-python": JSON.stringify(["data", "conditions"]),
      "mrsiavash-progress-web": JSON.stringify(["html", "css"]),
    });

    const summary = restoreLearningBackup(storage, createLearningBackup(source));

    expect(JSON.parse(storage.getItem("mrsiavash-progress-python") ?? "[]"))
      .toEqual(["setup", "data", "conditions"]);
    expect(JSON.parse(storage.getItem("mrsiavash-progress-web") ?? "[]"))
      .toEqual(["html", "css"]);
    expect(summary.legacyChecklistTracks).toBe(2);
    expect(summary.legacyLessonMarkers).toBe(4);
    expect(summary.updatedRecords).toBe(2);
  });

  it("adds missing records and imports a newer last-lesson visit", () => {
    const storage = createStorage();
    const source = createStorage({
      "fraso-learning:v1:software": lessonRecord(["lesson-1"]),
      "fraso-journey:v1:last-lesson": visitRecord("conditions-loops"),
    });
    const summary = restoreLearningBackup(storage, createLearningBackup(source));
    expect(storage.getItem("fraso-learning:v1:software")).not.toBeNull();
    expect(storage.getItem("fraso-journey:v1:last-lesson")).not.toBeNull();
    expect(summary.updatedRecords).toBe(2);
    expect(summary.lastLessonVisit).toBe(true);
  });

  it("aborts before writing when the current local learning data is malformed", () => {
    const storage = createStorage({
      "fraso-learning:v1:software": "{",
    });
    const source = createStorage({
      "fraso-practice:v1:py-01": practiceRecord("imported", []),
    });
    expect(() => restoreLearningBackup(storage, createLearningBackup(source))).toThrow(/invalid JSON/);
    expect(storage.getItem("fraso-practice:v1:py-01")).toBeNull();
  });

  it("rolls back previously written records when a storage write fails", () => {
    const values = new Map<string, string>();
    const storage = {
      get length() { return values.size; },
      key(index: number) { return [...values.keys()][index] ?? null; },
      getItem(key: string) { return values.get(key) ?? null; },
      setItem(key: string, value: string) {
        if (key === "mrsiavash-progress-python") throw new Error("quota");
        values.set(key, value);
      },
      removeItem(key: string) { values.delete(key); },
    };
    const source = createStorage({
      "fraso-learning:v1:software": lessonRecord(["lesson-1"]),
      "fraso-practice:v1:py-01": practiceRecord("one", []),
      "fraso-practice:v1:py-02": practiceRecord("two", []),
      "mrsiavash-progress-python": JSON.stringify(["setup"]),
    });

    expect(() => restoreLearningBackup(storage, createLearningBackup(source))).toThrow(
      LearningBackupRestoreError,
    );
    expect(values.size).toBe(0);
  });


  it("rejects a merged profile above the aggregate practice-data limit before writing", () => {
    const currentEntries: Record<string, string> = {};
    const backupEntries: Record<string, string> = {};
    for (let index = 0; index < 10; index += 1) {
      currentEntries[`fraso-practice:v1:local-${index}`] = practiceRecord("c".repeat(90_000), []);
      backupEntries[`fraso-practice:v1:remote-${index}`] = practiceRecord("b".repeat(90_000), []);
    }
    const storage = createStorage(currentEntries);
    const source = createStorage(backupEntries);

    expect(() => restoreLearningBackup(storage, createLearningBackup(source))).toThrow(/Merged practice progress/);
    expect(storage.getItem("fraso-practice:v1:remote-0")).toBeNull();
    expect(storage.length).toBe(10);
  });

  it("exposes the backup file byte limit for the UI file picker", () => {
    expect(MAX_LEARNING_BACKUP_FILE_BYTES).toBeGreaterThan(MAX_LEARNING_BACKUP_LENGTH);
  });
});
