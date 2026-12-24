import {
  LEGACY_ACADEMY_COURSE_IDS,
  LEGACY_ACADEMY_PROGRESS_KEY,
  parseLegacyAcademyProgress,
  serializeLegacyAcademyProgress,
  type LegacyAcademyCourseId,
  type LegacyAcademyProgress,
} from "./legacy-academy-state";

export type LegacyAcademyCourseProgressSnapshot = {
  completed: number[];
  lastLesson: number;
  updatedAt: string | null;
};

function emptyProgress(): LegacyAcademyProgress {
  return { progress: {}, meta: { lastCourse: null, lastLesson: 0, updatedAt: null } };
}

function assertCourseAndLesson(courseId: string, lessonIndex: number): asserts courseId is LegacyAcademyCourseId {
  if (
    !(LEGACY_ACADEMY_COURSE_IDS as readonly string[]).includes(courseId) ||
    !Number.isInteger(lessonIndex) || lessonIndex < 0 || lessonIndex >= 5
  ) {
    throw new RangeError("Legacy Academy course or lesson index is invalid.");
  }
}

export function readLegacyAcademyCourseProgress(
  storage: Pick<Storage, "getItem">,
  courseId: LegacyAcademyCourseId,
): LegacyAcademyCourseProgressSnapshot {
  const raw = storage.getItem(LEGACY_ACADEMY_PROGRESS_KEY);
  const parsed = raw ? parseLegacyAcademyProgress(JSON.parse(raw)) : emptyProgress();
  if (!parsed) throw new TypeError("Legacy Academy progress is unavailable.");
  return {
    completed: parsed.progress[courseId] ?? [],
    lastLesson: parsed.meta.lastCourse === courseId ? parsed.meta.lastLesson : 0,
    updatedAt: parsed.meta.updatedAt,
  };
}

export function writeLegacyAcademyCourseLesson(
  storage: Pick<Storage, "getItem" | "setItem">,
  courseId: LegacyAcademyCourseId,
  lessonIndex: number,
  completed: boolean,
  now = new Date(),
): LegacyAcademyCourseProgressSnapshot {
  assertCourseAndLesson(courseId, lessonIndex);
  if (!Number.isFinite(now.getTime())) throw new TypeError("Legacy Academy progress timestamp is invalid.");
  const raw = storage.getItem(LEGACY_ACADEMY_PROGRESS_KEY);
  const current = raw ? parseLegacyAcademyProgress(JSON.parse(raw)) : emptyProgress();
  if (!current) throw new TypeError("Legacy Academy progress is unavailable.");
  const existing = current.progress[courseId] ?? [];
  const next = completed
    ? [...new Set([...existing, lessonIndex])].sort((a, b) => a - b)
    : existing.filter((item) => item !== lessonIndex);
  const nextState: LegacyAcademyProgress = {
    progress: { ...current.progress, [courseId]: next },
    meta: {
      lastCourse: courseId,
      lastLesson: lessonIndex,
      updatedAt: now.toISOString(),
    },
  };
  storage.setItem(LEGACY_ACADEMY_PROGRESS_KEY, serializeLegacyAcademyProgress(nextState));
  return { completed: next, lastLesson: lessonIndex, updatedAt: nextState.meta.updatedAt };
}
