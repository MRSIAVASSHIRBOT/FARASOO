export const LEGACY_PYTHON_COURSE_KEY = "mr-siavash-ai.python-course.v1" as const;
export const LEGACY_PYTHON_COURSE_LESSON_COUNT = 12 as const;

export const LEGACY_CHECKLIST_LESSON_IDS = {
  python: ["setup", "data", "conditions", "loops", "functions", "project"],
  web: ["html", "css", "layout", "js", "a11y", "site"],
  "security-ai": ["basics", "accounts", "network", "defense", "ai", "project"],
} as const;

export type LegacyChecklistTrackId = keyof typeof LEGACY_CHECKLIST_LESSON_IDS;

export function isLegacyChecklistTrackId(value: unknown): value is LegacyChecklistTrackId {
  return typeof value === "string" && Object.hasOwn(LEGACY_CHECKLIST_LESSON_IDS, value);
}

export function isLegacyChecklistLessonId(
  trackId: LegacyChecklistTrackId,
  value: unknown,
): value is string {
  return typeof value === "string" &&
    (LEGACY_CHECKLIST_LESSON_IDS[trackId] as readonly string[]).includes(value);
}
