export type PublishedLessonPath = {
  courseSlug: string;
  lessonSlug: string;
};

export type LastLessonVisit = PublishedLessonPath & {
  courseTitle: string;
  lessonTitle: string;
  visitedAt: string;
};

type StorageLike = Pick<Storage, "getItem" | "setItem">;

const STORAGE_KEY = "fraso-journey:v1:last-lesson";
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_TITLE_LENGTH = 160;

function isValidSlug(value: unknown): value is string {
  return typeof value === "string" && SLUG_PATTERN.test(value);
}

function isValidTitle(value: unknown): value is string {
  return typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= MAX_TITLE_LENGTH;
}

function parseLastLessonVisit(raw: string | null): LastLessonVisit | null {
  if (!raw) return null;

  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;

    const record = value as Record<string, unknown>;
    if (
      record.version !== 1 ||
      !isValidSlug(record.courseSlug) ||
      !isValidSlug(record.lessonSlug) ||
      !isValidTitle(record.courseTitle) ||
      !isValidTitle(record.lessonTitle) ||
      typeof record.visitedAt !== "string" ||
      !Number.isFinite(Date.parse(record.visitedAt))
    ) {
      return null;
    }

    return {
      courseSlug: record.courseSlug,
      lessonSlug: record.lessonSlug,
      courseTitle: record.courseTitle.trim(),
      lessonTitle: record.lessonTitle.trim(),
      visitedAt: record.visitedAt,
    };
  } catch {
    return null;
  }
}

/**
 * Store only the last published lesson visited in this browser profile.
 * This is a local navigation convenience, not proof of completion or mastery.
 */
export function recordLastLessonVisit(
  storage: StorageLike,
  visit: PublishedLessonPath & { courseTitle: string; lessonTitle: string },
): boolean {
  if (
    !isValidSlug(visit.courseSlug) ||
    !isValidSlug(visit.lessonSlug) ||
    !isValidTitle(visit.courseTitle) ||
    !isValidTitle(visit.lessonTitle)
  ) {
    return false;
  }

  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        courseSlug: visit.courseSlug,
        lessonSlug: visit.lessonSlug,
        courseTitle: visit.courseTitle.trim(),
        lessonTitle: visit.lessonTitle.trim(),
        visitedAt: new Date().toISOString(),
      }),
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Restore the last visit only when the exact course/lesson pair is still
 * published with a non-empty body. Stale data is ignored, not deleted.
 */
export function loadLastLessonVisit(
  storage: StorageLike,
  publishedLessonPaths: readonly PublishedLessonPath[],
): LastLessonVisit | null {
  try {
    const visit = parseLastLessonVisit(storage.getItem(STORAGE_KEY));
    if (!visit) return null;

    const isStillPublished = publishedLessonPaths.some(
      (path) =>
        path.courseSlug === visit.courseSlug &&
        path.lessonSlug === visit.lessonSlug,
    );
    return isStillPublished ? visit : null;
  } catch {
    return null;
  }
}
