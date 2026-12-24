import { isLegacyChecklistLessonId, isLegacyChecklistTrackId, LEGACY_PYTHON_COURSE_KEY, LEGACY_PYTHON_COURSE_LESSON_COUNT, type LegacyChecklistTrackId } from "./legacy-learning-progress";
import { mergeLegacyAcademyBackup, parseLegacyAcademyBackup, readLegacyAcademyBackup, serializeLegacyAcademyProgress, type LegacyAcademyBackup } from "./legacy-academy-state";

export const LEARNING_BACKUP_FORMAT = "fraso-learning-backup" as const;
export const LEARNING_BACKUP_VERSION = 4 as const;
export const PREVIOUS_LEARNING_BACKUP_VERSION = 3 as const;
export const SECONDARY_LEARNING_BACKUP_VERSION = 2 as const;
export const LEGACY_LEARNING_BACKUP_VERSION = 1 as const;
export const MAX_LEARNING_BACKUP_LENGTH = 2_500_000;
export const MAX_LEARNING_BACKUP_FILE_BYTES = 7_500_000;

const MAX_COURSE_RECORDS = 50;
const MAX_PRACTICE_RECORDS = 500;
const MAX_ASSESSMENT_RECORDS = 50;
const MAX_COMPLETED_LESSONS = 500;
const MAX_LESSON_ID_LENGTH = 128;
const MAX_EXERCISE_ID_LENGTH = 128;
const MAX_PRACTICE_DRAFT_LENGTH = 100_000;
const MAX_TOTAL_DRAFT_LENGTH = 1_500_000;
const MAX_RUBRIC_CRITERIA = 100;
const MAX_ASSESSMENT_QUESTIONS = 50;
const PASSING_PERCENTAGE = 70;

const LESSON_KEY_PREFIX = "fraso-learning:v1:";
const PRACTICE_KEY_PREFIX = "fraso-practice:v1:";
const ASSESSMENT_KEY_PREFIX = "fraso-assessment:v1:";
const LAST_LESSON_KEY = "fraso-journey:v1:last-lesson";
const LEGACY_CHECKLIST_KEY_PREFIX = "mrsiavash-progress-";
const MAX_LEGACY_CHECKLIST_TRACKS = 3;
const MAX_LEGACY_CHECKLIST_LESSONS = 6;

const COURSE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LESSON_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const EXERCISE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

type StorageLike = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;

export type LessonProgressBackupRecord = {
  courseSlug: string;
  completedLessonIds: string[];
  updatedAt: string;
};

export type PracticeProgressBackupRecord = {
  exerciseId: string;
  draft: string;
  checkedCriteria: number[];
  updatedAt: string;
};

export type AssessmentProgressBackupRecord = {
  courseSlug: string;
  total: number;
  answered: number;
  correct: number;
  percentage: number;
  passed: boolean;
  completedAt: string;
};

export type LastLessonVisitBackupRecord = {
  courseSlug: string;
  lessonSlug: string;
  courseTitle: string;
  lessonTitle: string;
  visitedAt: string;
};

export type LegacyChecklistBackupRecord = {
  trackId: LegacyChecklistTrackId;
  completedLessonIds: string[];
};

export type LegacyPythonCourseBackupRecord = {
  current: number;
  done: number[];
};

export type LearningBackup = {
  format: typeof LEARNING_BACKUP_FORMAT;
  version: typeof LEARNING_BACKUP_VERSION;
  exportedAt: string;
  lessonProgress: LessonProgressBackupRecord[];
  practiceProgress: PracticeProgressBackupRecord[];
  assessmentResults: AssessmentProgressBackupRecord[];
  legacyChecklists: LegacyChecklistBackupRecord[];
  legacyPythonCourse: LegacyPythonCourseBackupRecord | null;
  legacyAcademy: LegacyAcademyBackup;
  lastLessonVisit: LastLessonVisitBackupRecord | null;
};

export type LearningBackupRestoreSummary = {
  lessonCourses: number;
  practiceExercises: number;
  assessmentResults: number;
  legacyChecklistTracks: number;
  legacyLessonMarkers: number;
  legacyPythonCourseLessons: number;
  legacyAcademyCourses: number;
  legacyAcademyAssessments: number;
  legacyAcademyPracticeChallenges: number;
  lastLessonVisit: boolean;
  updatedRecords: number;
};

export class LearningBackupRestoreError extends Error {
  readonly rollbackSucceeded: boolean;

  constructor(rollbackSucceeded: boolean) {
    super(
      rollbackSucceeded
        ? "Learning backup restore failed; all changed records were rolled back."
        : "Learning backup restore failed and rollback could not fully restore the previous values.",
    );
    this.name = "LearningBackupRestoreError";
    this.rollbackSucceeded = rollbackSucceeded;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDate(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && Number.isFinite(Date.parse(value));
}

function isValidCourseSlug(value: unknown): value is string {
  return typeof value === "string" && COURSE_SLUG_PATTERN.test(value);
}

function isValidLessonId(value: unknown): value is string {
  return typeof value === "string" &&
    value.length <= MAX_LESSON_ID_LENGTH &&
    LESSON_ID_PATTERN.test(value);
}

function isValidExerciseId(value: unknown): value is string {
  return typeof value === "string" &&
    value.length <= MAX_EXERCISE_ID_LENGTH &&
    EXERCISE_ID_PATTERN.test(value);
}

function decodeKeySuffix(key: string, prefix: string, validator: (value: unknown) => value is string): string {
  const suffix = key.slice(prefix.length);
  let decoded: string;
  try {
    decoded = decodeURIComponent(suffix);
  } catch {
    throw new TypeError("A learning progress storage key is malformed.");
  }
  if (!validator(decoded) || encodeURIComponent(decoded) !== suffix) {
    throw new TypeError("A learning progress storage key is invalid.");
  }
  return decoded;
}

function parseStoredObject(raw: string | null, label: string): Record<string, unknown> {
  if (raw === null) throw new TypeError(`The ${label} record disappeared during backup.`);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new TypeError(`The ${label} record contains invalid JSON.`);
  }
  if (!isRecord(parsed)) throw new TypeError(`The ${label} record has an invalid structure.`);
  return parsed;
}

function parseLessonRecord(
  raw: string | null,
  courseSlug: string,
): LessonProgressBackupRecord {
  const record = parseStoredObject(raw, "lesson progress");
  if (
    record.version !== 1 ||
    !Array.isArray(record.completedLessonIds) ||
    record.completedLessonIds.length > MAX_COMPLETED_LESSONS ||
    !record.completedLessonIds.every(isValidLessonId) ||
    new Set(record.completedLessonIds).size !== record.completedLessonIds.length ||
    !isValidDate(record.updatedAt)
  ) {
    throw new TypeError("A lesson progress record is invalid.");
  }
  return {
    courseSlug,
    completedLessonIds: [...record.completedLessonIds],
    updatedAt: record.updatedAt,
  };
}

function parsePracticeRecord(
  raw: string | null,
  exerciseId: string,
): PracticeProgressBackupRecord {
  const record = parseStoredObject(raw, "practice progress");
  if (
    record.version !== 1 ||
    typeof record.draft !== "string" ||
    record.draft.length > MAX_PRACTICE_DRAFT_LENGTH ||
    !Array.isArray(record.checkedCriteria) ||
    record.checkedCriteria.length > MAX_RUBRIC_CRITERIA ||
    !record.checkedCriteria.every(
      (index) => Number.isInteger(index) && index >= 0 && index < MAX_RUBRIC_CRITERIA,
    ) ||
    new Set(record.checkedCriteria).size !== record.checkedCriteria.length ||
    !isValidDate(record.updatedAt)
  ) {
    throw new TypeError("A practice progress record is invalid.");
  }
  return {
    exerciseId,
    draft: record.draft,
    checkedCriteria: [...record.checkedCriteria] as number[],
    updatedAt: record.updatedAt,
  };
}

function parseAssessmentRecord(
  raw: string | null,
  courseSlug: string,
): AssessmentProgressBackupRecord {
  const record = parseStoredObject(raw, "assessment result");
  if (
    record.version !== 1 ||
    !Number.isInteger(record.total) ||
    (record.total as number) < 1 ||
    (record.total as number) > MAX_ASSESSMENT_QUESTIONS ||
    record.answered !== record.total ||
    !Number.isInteger(record.correct) ||
    (record.correct as number) < 0 ||
    (record.correct as number) > (record.total as number) ||
    record.percentage !== Math.round(((record.correct as number) / (record.total as number)) * 100) ||
    typeof record.passed !== "boolean" ||
    record.passed !== ((record.percentage as number) >= PASSING_PERCENTAGE) ||
    !isValidDate(record.completedAt)
  ) {
    throw new TypeError("An assessment result record is invalid.");
  }
  return {
    courseSlug,
    total: record.total as number,
    answered: record.answered as number,
    correct: record.correct as number,
    percentage: record.percentage as number,
    passed: record.passed,
    completedAt: record.completedAt,
  };
}

function parseLastLessonVisit(raw: string | null): LastLessonVisitBackupRecord | null {
  if (raw === null) return null;
  const record = parseStoredObject(raw, "last lesson visit");
  if (
    record.version !== 1 ||
    !isValidCourseSlug(record.courseSlug) ||
    !isValidCourseSlug(record.lessonSlug) ||
    typeof record.courseTitle !== "string" ||
    record.courseTitle.trim().length === 0 ||
    record.courseTitle.length > 160 ||
    typeof record.lessonTitle !== "string" ||
    record.lessonTitle.trim().length === 0 ||
    record.lessonTitle.length > 160 ||
    !isValidDate(record.visitedAt)
  ) {
    throw new TypeError("The last lesson visit record is invalid.");
  }
  return {
    courseSlug: record.courseSlug,
    lessonSlug: record.lessonSlug,
    courseTitle: record.courseTitle.trim(),
    lessonTitle: record.lessonTitle.trim(),
    visitedAt: record.visitedAt,
  };
}

function parseLegacyPythonCourseRecord(value: unknown): LegacyPythonCourseBackupRecord | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new TypeError("The legacy Python course progress is invalid.");
  const current = value.current;
  const done = value.done;
  if (
    !Number.isInteger(current) ||
    Number(current) < 0 ||
    Number(current) >= LEGACY_PYTHON_COURSE_LESSON_COUNT ||
    !Array.isArray(done) ||
    done.length > LEGACY_PYTHON_COURSE_LESSON_COUNT ||
    !done.every((index) =>
      Number.isInteger(index) && index >= 0 && index < LEGACY_PYTHON_COURSE_LESSON_COUNT
    ) ||
    new Set(done).size !== done.length
  ) {
    throw new TypeError("The legacy Python course progress is invalid.");
  }
  return { current: Number(current), done: [...done] as number[] };
}

function readLegacyPythonCourseProgress(storage: StorageLike): LegacyPythonCourseBackupRecord | null {
  const raw = storage.getItem(LEGACY_PYTHON_COURSE_KEY);
  if (raw === null) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); }
  catch { throw new TypeError("The legacy Python course progress contains invalid JSON."); }
  if (!isRecord(parsed) || parsed.v !== 1) {
    throw new TypeError("The legacy Python course progress has an unsupported version.");
  }
  return parseLegacyPythonCourseRecord(parsed);
}

function collectLocalRecords(storage: StorageLike): Omit<LearningBackup, "format" | "version" | "exportedAt"> {
  const lessonProgress: LessonProgressBackupRecord[] = [];
  const practiceProgress: PracticeProgressBackupRecord[] = [];
  const assessmentResults: AssessmentProgressBackupRecord[] = [];
  const legacyChecklists: LegacyChecklistBackupRecord[] = [];
  let totalDraftLength = 0;

  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key === null) continue;

    if (key.startsWith(LESSON_KEY_PREFIX)) {
      const courseSlug = decodeKeySuffix(key, LESSON_KEY_PREFIX, isValidCourseSlug);
      lessonProgress.push(parseLessonRecord(storage.getItem(key), courseSlug));
    } else if (key.startsWith(PRACTICE_KEY_PREFIX)) {
      const exerciseId = decodeKeySuffix(key, PRACTICE_KEY_PREFIX, isValidExerciseId);
      const record = parsePracticeRecord(storage.getItem(key), exerciseId);
      totalDraftLength += record.draft.length;
      practiceProgress.push(record);
    } else if (key.startsWith(ASSESSMENT_KEY_PREFIX)) {
      const courseSlug = decodeKeySuffix(key, ASSESSMENT_KEY_PREFIX, isValidCourseSlug);
      assessmentResults.push(parseAssessmentRecord(storage.getItem(key), courseSlug));
    } else if (key.startsWith(LEGACY_CHECKLIST_KEY_PREFIX)) {
      const trackId = key.slice(LEGACY_CHECKLIST_KEY_PREFIX.length);
      // Only the three explicitly supported public checklists are included.
      if (!isLegacyChecklistTrackId(trackId)) continue;
      const raw = storage.getItem(key);
      if (raw === null) throw new TypeError("A legacy learning checklist disappeared during backup.");
      let parsed: unknown;
      try { parsed = JSON.parse(raw); }
      catch { throw new TypeError("A legacy learning checklist contains invalid JSON."); }
      if (
        !Array.isArray(parsed) ||
        parsed.length > MAX_LEGACY_CHECKLIST_LESSONS ||
        !parsed.every((id) => isLegacyChecklistLessonId(trackId, id)) ||
        new Set(parsed).size !== parsed.length
      ) {
        throw new TypeError("A legacy learning checklist is invalid.");
      }
      if (parsed.length > 0) legacyChecklists.push({
        trackId,
        completedLessonIds: [...parsed],
      });
    }
  }

  lessonProgress.sort((a, b) => a.courseSlug.localeCompare(b.courseSlug));
  practiceProgress.sort((a, b) => a.exerciseId.localeCompare(b.exerciseId));
  assessmentResults.sort((a, b) => a.courseSlug.localeCompare(b.courseSlug));
  legacyChecklists.sort((a, b) => a.trackId.localeCompare(b.trackId));

  if (
    lessonProgress.length > MAX_COURSE_RECORDS ||
    practiceProgress.length > MAX_PRACTICE_RECORDS ||
    assessmentResults.length > MAX_ASSESSMENT_RECORDS ||
    totalDraftLength > MAX_TOTAL_DRAFT_LENGTH
  ) {
    throw new RangeError("Learning progress exceeds the backup limits.");
  }

  return {
    lessonProgress,
    practiceProgress,
    assessmentResults,
    legacyChecklists,
    legacyPythonCourse: readLegacyPythonCourseProgress(storage),
    legacyAcademy: readLegacyAcademyBackup(storage),
    lastLessonVisit: parseLastLessonVisit(storage.getItem(LAST_LESSON_KEY)),
  };
}

function parseBackupLessonRecord(value: unknown): LessonProgressBackupRecord {
  if (!isRecord(value)) throw new TypeError("A backup lesson record is invalid.");
  if (
    !isValidCourseSlug(value.courseSlug) ||
    !Array.isArray(value.completedLessonIds) ||
    value.completedLessonIds.length > MAX_COMPLETED_LESSONS ||
    !value.completedLessonIds.every(isValidLessonId) ||
    new Set(value.completedLessonIds).size !== value.completedLessonIds.length ||
    !isValidDate(value.updatedAt)
  ) {
    throw new TypeError("A backup lesson record is invalid.");
  }
  return {
    courseSlug: value.courseSlug,
    completedLessonIds: [...value.completedLessonIds],
    updatedAt: value.updatedAt,
  };
}

function parseBackupPracticeRecord(value: unknown): PracticeProgressBackupRecord {
  if (!isRecord(value)) throw new TypeError("A backup practice record is invalid.");
  if (
    !isValidExerciseId(value.exerciseId) ||
    typeof value.draft !== "string" ||
    value.draft.length > MAX_PRACTICE_DRAFT_LENGTH ||
    !Array.isArray(value.checkedCriteria) ||
    value.checkedCriteria.length > MAX_RUBRIC_CRITERIA ||
    !value.checkedCriteria.every(
      (index) => Number.isInteger(index) && index >= 0 && index < MAX_RUBRIC_CRITERIA,
    ) ||
    new Set(value.checkedCriteria).size !== value.checkedCriteria.length ||
    !isValidDate(value.updatedAt)
  ) {
    throw new TypeError("A backup practice record is invalid.");
  }
  return {
    exerciseId: value.exerciseId,
    draft: value.draft,
    checkedCriteria: [...value.checkedCriteria] as number[],
    updatedAt: value.updatedAt,
  };
}

function parseBackupAssessmentRecord(value: unknown): AssessmentProgressBackupRecord {
  if (!isRecord(value)) throw new TypeError("A backup assessment record is invalid.");
  if (
    !isValidCourseSlug(value.courseSlug) ||
    !Number.isInteger(value.total) ||
    (value.total as number) < 1 ||
    (value.total as number) > MAX_ASSESSMENT_QUESTIONS ||
    value.answered !== value.total ||
    !Number.isInteger(value.correct) ||
    (value.correct as number) < 0 ||
    (value.correct as number) > (value.total as number) ||
    value.percentage !== Math.round(((value.correct as number) / (value.total as number)) * 100) ||
    typeof value.passed !== "boolean" ||
    value.passed !== ((value.percentage as number) >= PASSING_PERCENTAGE) ||
    !isValidDate(value.completedAt)
  ) {
    throw new TypeError("A backup assessment record is invalid.");
  }
  return {
    courseSlug: value.courseSlug,
    total: value.total as number,
    answered: value.answered as number,
    correct: value.correct as number,
    percentage: value.percentage as number,
    passed: value.passed,
    completedAt: value.completedAt,
  };
}

function parseBackupLegacyChecklist(value: unknown): LegacyChecklistBackupRecord {
  if (!isRecord(value) || !isLegacyChecklistTrackId(value.trackId)) {
    throw new TypeError("A backup legacy checklist record is invalid.");
  }
  const trackId = value.trackId;
  if (
    !Array.isArray(value.completedLessonIds) ||
    value.completedLessonIds.length > MAX_LEGACY_CHECKLIST_LESSONS ||
    !value.completedLessonIds.every((id) => isLegacyChecklistLessonId(trackId, id)) ||
    new Set(value.completedLessonIds).size !== value.completedLessonIds.length
  ) {
    throw new TypeError("A backup legacy checklist record is invalid.");
  }
  return {
    trackId,
    completedLessonIds: [...value.completedLessonIds],
  };
}

function parseBackupLastLessonVisit(value: unknown): LastLessonVisitBackupRecord | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new TypeError("A backup lesson visit is invalid.");
  if (
    !isValidCourseSlug(value.courseSlug) ||
    !isValidCourseSlug(value.lessonSlug) ||
    typeof value.courseTitle !== "string" ||
    value.courseTitle.trim().length === 0 ||
    value.courseTitle.length > 160 ||
    typeof value.lessonTitle !== "string" ||
    value.lessonTitle.trim().length === 0 ||
    value.lessonTitle.length > 160 ||
    !isValidDate(value.visitedAt)
  ) {
    throw new TypeError("A backup lesson visit is invalid.");
  }
  return {
    courseSlug: value.courseSlug,
    lessonSlug: value.lessonSlug,
    courseTitle: value.courseTitle.trim(),
    lessonTitle: value.lessonTitle.trim(),
    visitedAt: value.visitedAt,
  };
}

function assertNoDuplicates<T>(values: readonly T[], keyOf: (value: T) => string, label: string): void {
  if (new Set(values.map(keyOf)).size !== values.length) {
    throw new TypeError(`The backup contains duplicate ${label} records.`);
  }
}

function compareDates(a: string, b: string): number {
  return Date.parse(a) - Date.parse(b);
}

export function createLearningBackup(
  storage: StorageLike,
  exportedAt = new Date().toISOString(),
): string {
  if (!isValidDate(exportedAt)) throw new TypeError("A valid backup timestamp is required.");

  const records = collectLocalRecords(storage);
  const backup: LearningBackup = {
    format: LEARNING_BACKUP_FORMAT,
    version: LEARNING_BACKUP_VERSION,
    exportedAt,
    ...records,
  };
  const serialized = JSON.stringify(backup, null, 2);
  if (serialized.length > MAX_LEARNING_BACKUP_LENGTH) {
    throw new RangeError("The learning backup exceeds the file size limit.");
  }
  return serialized;
}

export function parseLearningBackup(serialized: string): LearningBackup {
  if (typeof serialized !== "string") throw new TypeError("Backup file must contain text.");
  if (serialized.length > MAX_LEARNING_BACKUP_LENGTH) {
    throw new RangeError("The learning backup file is too large.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new TypeError("The learning backup is not valid JSON.");
  }
  if (!isRecord(parsed)) throw new TypeError("The learning backup has an invalid structure.");

  if (
    parsed.format !== LEARNING_BACKUP_FORMAT ||
    typeof parsed.version !== "number" ||
    (
      parsed.version !== LEGACY_LEARNING_BACKUP_VERSION &&
      parsed.version !== SECONDARY_LEARNING_BACKUP_VERSION &&
      parsed.version !== PREVIOUS_LEARNING_BACKUP_VERSION &&
      parsed.version !== LEARNING_BACKUP_VERSION
    ) ||
    !isValidDate(parsed.exportedAt) ||
    !Array.isArray(parsed.lessonProgress) ||
    !Array.isArray(parsed.practiceProgress) ||
    !Array.isArray(parsed.assessmentResults) ||
    !Object.hasOwn(parsed, "lastLessonVisit") ||
    (parsed.version >= SECONDARY_LEARNING_BACKUP_VERSION && !Array.isArray(parsed.legacyChecklists)) ||
    (Object.hasOwn(parsed, "legacyChecklists") && !Array.isArray(parsed.legacyChecklists)) ||
    (parsed.version >= PREVIOUS_LEARNING_BACKUP_VERSION && !Object.hasOwn(parsed, "legacyPythonCourse")) ||
    (parsed.version === LEARNING_BACKUP_VERSION && !Object.hasOwn(parsed, "legacyAcademy")) ||
    parsed.lessonProgress.length > MAX_COURSE_RECORDS ||
    parsed.practiceProgress.length > MAX_PRACTICE_RECORDS ||
    parsed.assessmentResults.length > MAX_ASSESSMENT_RECORDS ||
    (Array.isArray(parsed.legacyChecklists) && parsed.legacyChecklists.length > MAX_LEGACY_CHECKLIST_TRACKS)
  ) {
    throw new TypeError("Unsupported or invalid Fraso learning backup format.");
  }

  const lessonProgress = parsed.lessonProgress.map(parseBackupLessonRecord);
  const practiceProgress = parsed.practiceProgress.map(parseBackupPracticeRecord);
  const assessmentResults = parsed.assessmentResults.map(parseBackupAssessmentRecord);
  const legacyChecklists = Array.isArray(parsed.legacyChecklists)
    ? parsed.legacyChecklists.map(parseBackupLegacyChecklist)
    : [];
  const legacyPythonCourse = Object.hasOwn(parsed, "legacyPythonCourse")
    ? parseLegacyPythonCourseRecord(parsed.legacyPythonCourse)
    : null;
  const legacyAcademy = Object.hasOwn(parsed, "legacyAcademy")
    ? parseLegacyAcademyBackup(parsed.legacyAcademy)
    : { progress: null, assessments: null, practice: null };
  const lastLessonVisit = parseBackupLastLessonVisit(parsed.lastLessonVisit);
  const totalDraftLength = practiceProgress.reduce((total, item) => total + item.draft.length, 0);

  if (totalDraftLength > MAX_TOTAL_DRAFT_LENGTH) {
    throw new RangeError("The learning backup contains too much practice text.");
  }

  assertNoDuplicates(lessonProgress, (item) => item.courseSlug, "lesson progress");
  assertNoDuplicates(practiceProgress, (item) => item.exerciseId, "practice progress");
  assertNoDuplicates(assessmentResults, (item) => item.courseSlug, "assessment result");
  assertNoDuplicates(legacyChecklists, (item) => item.trackId, "legacy checklist");

  return {
    format: LEARNING_BACKUP_FORMAT,
    version: LEARNING_BACKUP_VERSION,
    exportedAt: parsed.exportedAt,
    lessonProgress,
    practiceProgress,
    assessmentResults,
    legacyChecklists,
    legacyPythonCourse,
    legacyAcademy,
    lastLessonVisit,
  };
}

function serializeLessonRecord(record: LessonProgressBackupRecord): string {
  return JSON.stringify({
    version: 1,
    completedLessonIds: record.completedLessonIds,
    updatedAt: record.updatedAt,
  });
}

function serializePracticeRecord(record: PracticeProgressBackupRecord): string {
  return JSON.stringify({
    version: 1,
    draft: record.draft,
    checkedCriteria: record.checkedCriteria,
    updatedAt: record.updatedAt,
  });
}

function serializeAssessmentRecord(record: AssessmentProgressBackupRecord): string {
  return JSON.stringify({
    version: 1,
    total: record.total,
    answered: record.answered,
    correct: record.correct,
    percentage: record.percentage,
    passed: record.passed,
    completedAt: record.completedAt,
  });
}

function serializeLastLessonVisit(record: LastLessonVisitBackupRecord): string {
  return JSON.stringify({
    version: 1,
    courseSlug: record.courseSlug,
    lessonSlug: record.lessonSlug,
    courseTitle: record.courseTitle,
    lessonTitle: record.lessonTitle,
    visitedAt: record.visitedAt,
  });
}

export function restoreLearningBackup(
  storage: StorageLike,
  serialized: string,
): LearningBackupRestoreSummary {
  const backup = parseLearningBackup(serialized);
  const current = collectLocalRecords(storage);
  const writes = new Map<string, string>();

  const currentLessons = new Map(current.lessonProgress.map((record) => [record.courseSlug, record]));
  const mergedLessonCourses = new Set(currentLessons.keys());
  for (const imported of backup.lessonProgress) mergedLessonCourses.add(imported.courseSlug);
  if (mergedLessonCourses.size > MAX_COURSE_RECORDS) {
    throw new RangeError("Merged lesson progress exceeds the supported course limit.");
  }

  for (const imported of backup.lessonProgress) {
    const existing = currentLessons.get(imported.courseSlug);
    const completedLessonIds = [...new Set([
      ...(existing?.completedLessonIds ?? []),
      ...imported.completedLessonIds,
    ])];
    if (completedLessonIds.length > MAX_COMPLETED_LESSONS) {
      throw new RangeError("Merged lesson progress exceeds the supported limit.");
    }
    const merged: LessonProgressBackupRecord = {
      courseSlug: imported.courseSlug,
      completedLessonIds,
      updatedAt: existing && compareDates(existing.updatedAt, imported.updatedAt) > 0
        ? existing.updatedAt
        : imported.updatedAt,
    };
    writes.set(LESSON_KEY_PREFIX + encodeURIComponent(merged.courseSlug), serializeLessonRecord(merged));
  }

  const currentPractice = new Map(current.practiceProgress.map((record) => [record.exerciseId, record]));
  for (const imported of backup.practiceProgress) {
    const existing = currentPractice.get(imported.exerciseId);
    const selected = existing && compareDates(existing.updatedAt, imported.updatedAt) >= 0
      ? existing
      : imported;
    currentPractice.set(selected.exerciseId, selected);
    if (selected === imported) {
      writes.set(PRACTICE_KEY_PREFIX + encodeURIComponent(selected.exerciseId), serializePracticeRecord(selected));
    }
  }
  const mergedDraftLength = [...currentPractice.values()].reduce(
    (total, record) => total + record.draft.length,
    0,
  );
  if (currentPractice.size > MAX_PRACTICE_RECORDS || mergedDraftLength > MAX_TOTAL_DRAFT_LENGTH) {
    throw new RangeError("Merged practice progress exceeds the supported backup limits.");
  }

  const currentAssessments = new Map(current.assessmentResults.map((record) => [record.courseSlug, record]));
  for (const imported of backup.assessmentResults) {
    const existing = currentAssessments.get(imported.courseSlug);
    const selected = existing && compareDates(existing.completedAt, imported.completedAt) >= 0
      ? existing
      : imported;
    currentAssessments.set(selected.courseSlug, selected);
    if (selected === imported) {
      writes.set(ASSESSMENT_KEY_PREFIX + encodeURIComponent(selected.courseSlug), serializeAssessmentRecord(selected));
    }
  }
  if (currentAssessments.size > MAX_ASSESSMENT_RECORDS) {
    throw new RangeError("Merged assessment progress exceeds the supported course limit.");
  }

  const currentLegacyChecklists = new Map(
    current.legacyChecklists.map((record) => [record.trackId, record]),
  );
  for (const imported of backup.legacyChecklists) {
    const existing = currentLegacyChecklists.get(imported.trackId);
    const completedLessonIds = [...new Set([
      ...(existing?.completedLessonIds ?? []),
      ...imported.completedLessonIds,
    ])];
    if (completedLessonIds.length > MAX_LEGACY_CHECKLIST_LESSONS) {
      throw new RangeError("Merged legacy checklist progress exceeds the supported limit.");
    }
    if (completedLessonIds.length > 0) {
      writes.set(
        LEGACY_CHECKLIST_KEY_PREFIX + imported.trackId,
        JSON.stringify(completedLessonIds),
      );
    }
  }

  if (backup.legacyPythonCourse) {
    const existing = current.legacyPythonCourse;
    const done = [...new Set([
      ...(existing?.done ?? []),
      ...backup.legacyPythonCourse.done,
    ])].sort((a, b) => a - b);
    const currentLesson = existing?.current ?? backup.legacyPythonCourse.current;
    writes.set(LEGACY_PYTHON_COURSE_KEY, JSON.stringify({
      v: 1,
      current: currentLesson,
      done,
    }));
  }

  const mergedLegacyAcademy = mergeLegacyAcademyBackup(
    current.legacyAcademy,
    backup.legacyAcademy,
  );
  if (mergedLegacyAcademy.progress) {
    writes.set(
      "mr-siavash-ai.academy.v1",
      serializeLegacyAcademyProgress(mergedLegacyAcademy.progress),
    );
  }
  if (mergedLegacyAcademy.assessments) {
    writes.set(
      "mr-siavash-ai.academy.assessments.v1",
      JSON.stringify(mergedLegacyAcademy.assessments),
    );
  }
  if (mergedLegacyAcademy.practice) {
    writes.set(
      "mr-siavash-ai.academy.practice.v1",
      JSON.stringify(mergedLegacyAcademy.practice),
    );
  }

  let restoreLastLessonVisit = false;
  let mergedVisit: LastLessonVisitBackupRecord | null = current.lastLessonVisit;
  if (backup.lastLessonVisit) {
    if (
      !current.lastLessonVisit ||
      compareDates(backup.lastLessonVisit.visitedAt, current.lastLessonVisit.visitedAt) > 0
    ) {
      mergedVisit = backup.lastLessonVisit;
      restoreLastLessonVisit = true;
      writes.set(LAST_LESSON_KEY, serializeLastLessonVisit(backup.lastLessonVisit));
    }
  }

  const previousValues = new Map<string, string | null>();
  for (const key of writes.keys()) previousValues.set(key, storage.getItem(key));

  const appliedKeys: string[] = [];
  try {
    for (const [key, value] of writes) {
      if (previousValues.get(key) === value) continue;
      storage.setItem(key, value);
      appliedKeys.push(key);
    }
  } catch {
    let rollbackSucceeded = true;
    for (const key of appliedKeys.reverse()) {
      try {
        const previous = previousValues.get(key);
        if (previous === null || previous === undefined) storage.removeItem(key);
        else storage.setItem(key, previous);
      } catch {
        rollbackSucceeded = false;
      }
    }
    throw new LearningBackupRestoreError(rollbackSucceeded);
  }

  return {
    lessonCourses: backup.lessonProgress.length,
    practiceExercises: backup.practiceProgress.length,
    assessmentResults: backup.assessmentResults.length,
    legacyChecklistTracks: backup.legacyChecklists.length,
    legacyLessonMarkers: backup.legacyChecklists.reduce((total, item) => total + item.completedLessonIds.length, 0),
    legacyPythonCourseLessons: backup.legacyPythonCourse?.done.length ?? 0,
    legacyAcademyCourses: Object.keys(backup.legacyAcademy.progress?.progress ?? {}).length,
    legacyAcademyAssessments: Object.keys(backup.legacyAcademy.assessments?.results ?? {}).length,
    legacyAcademyPracticeChallenges: backup.legacyAcademy.practice?.completed.length ?? 0,
    lastLessonVisit: restoreLastLessonVisit && mergedVisit !== null,
    updatedRecords: appliedKeys.length,
  };
}
