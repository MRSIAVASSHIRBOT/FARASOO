export type LearningProgress = {
  completedLessonIds: string[];
  updatedAt: string;
};

type StorageLike = Pick<Storage, "getItem" | "setItem">;

const KEY_PREFIX = "fraso-learning:v1:";
const MAX_COMPLETED_LESSONS = 500;
const COURSE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LESSON_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

function storageKey(courseSlug: string): string {
  return KEY_PREFIX + encodeURIComponent(courseSlug);
}

function isValidCourseSlug(value: string): boolean {
  return COURSE_SLUG_PATTERN.test(value);
}

function isValidLessonId(value: unknown): value is string {
  return typeof value === "string" && LESSON_ID_PATTERN.test(value);
}

function parseProgress(raw: string | null): LearningProgress | null {
  if (!raw) return { completedLessonIds: [], updatedAt: "" };

  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;

    const record = value as Record<string, unknown>;
    if (
      record.version !== 1 ||
      !Array.isArray(record.completedLessonIds) ||
      record.completedLessonIds.length > MAX_COMPLETED_LESSONS ||
      typeof record.updatedAt !== "string" ||
      !Number.isFinite(Date.parse(record.updatedAt))
    ) {
      return null;
    }

    const ids = record.completedLessonIds;
    if (
      !ids.every(isValidLessonId) ||
      new Set(ids).size !== ids.length
    ) {
      return null;
    }

    return {
      completedLessonIds: [...ids],
      updatedAt: record.updatedAt,
    };
  } catch {
    return null;
  }
}

/**
 * Read progress for the current browser profile only.
 * Unknown IDs are ignored when the caller supplies the currently published
 * lesson IDs, so removed or unpublished lessons never inflate course progress.
 */
export function loadCompletedLessonIds(
  storage: StorageLike,
  courseSlug: string,
  availableLessonIds: readonly string[],
): string[] {
  if (!isValidCourseSlug(courseSlug)) return [];

  try {
    const progress = parseProgress(storage.getItem(storageKey(courseSlug)));
    if (!progress) return [];

    const available = new Set(availableLessonIds.filter(isValidLessonId));
    return progress.completedLessonIds.filter((id) => available.has(id));
  } catch {
    return [];
  }
}

export function isLessonCompleted(
  storage: StorageLike,
  courseSlug: string,
  lessonId: string,
): boolean {
  if (!isValidCourseSlug(courseSlug) || !isValidLessonId(lessonId)) return false;

  try {
    const progress = parseProgress(storage.getItem(storageKey(courseSlug)));
    return progress?.completedLessonIds.includes(lessonId) ?? false;
  } catch {
    return false;
  }
}

/**
 * Update a local completion marker. This is a learner-controlled bookmark,
 * not server-verified evidence or an authenticated account record.
 */
export function setLessonCompletion(
  storage: StorageLike,
  courseSlug: string,
  lessonId: string,
  completed: boolean,
): boolean {
  if (
    !isValidCourseSlug(courseSlug) ||
    !isValidLessonId(lessonId) ||
    typeof completed !== "boolean"
  ) {
    return false;
  }

  try {
    const key = storageKey(courseSlug);
    const raw = storage.getItem(key);
    const current = parseProgress(raw);
    // Preserve malformed user data rather than silently overwriting it.
    if (!current) return false;

    const ids = new Set(current.completedLessonIds);
    if (completed) ids.add(lessonId);
    else ids.delete(lessonId);

    if (ids.size > MAX_COMPLETED_LESSONS) return false;

    storage.setItem(
      key,
      JSON.stringify({
        version: 1,
        completedLessonIds: [...ids],
        updatedAt: new Date().toISOString(),
      }),
    );
    return true;
  } catch {
    return false;
  }
}
