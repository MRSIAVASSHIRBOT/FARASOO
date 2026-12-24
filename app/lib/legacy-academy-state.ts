export const LEGACY_ACADEMY_PROGRESS_KEY = "mr-siavash-ai.academy.v1" as const;
export const LEGACY_ACADEMY_ASSESSMENTS_KEY = "mr-siavash-ai.academy.assessments.v1" as const;
export const LEGACY_ACADEMY_PRACTICE_KEY = "mr-siavash-ai.academy.practice.v1" as const;

export const LEGACY_ACADEMY_COURSE_IDS = [
  "html", "css", "javascript", "git", "linux", "web-security",
] as const;
export type LegacyAcademyCourseId = typeof LEGACY_ACADEMY_COURSE_IDS[number];

export const LEGACY_ACADEMY_PRACTICE_IDS = [
  "js-variables", "js-condition", "js-array", "js-function", "js-string", "js-object",
] as const;
export type LegacyAcademyPracticeId = typeof LEGACY_ACADEMY_PRACTICE_IDS[number];

export type LegacyAcademyProgress = {
  progress: Partial<Record<LegacyAcademyCourseId, number[]>>;
  meta: {
    lastCourse: LegacyAcademyCourseId | null;
    lastLesson: number;
    updatedAt: string | null;
  };
};
export type LegacyAcademyAssessmentHistory = {
  score: number;
  correct: number;
  total: number;
  passed: boolean;
  completedAt: string | null;
};
export type LegacyAcademyAssessmentResult = {
  score: number;
  passed: boolean;
  attempts: number;
  completedAt: string | null;
  history: LegacyAcademyAssessmentHistory[];
};
export type LegacyAcademyAssessments = {
  results: Partial<Record<LegacyAcademyCourseId, LegacyAcademyAssessmentResult>>;
  projects: Partial<Record<LegacyAcademyCourseId, number[]>>;
};
export type LegacyAcademyPractice = {
  version: 1;
  completed: LegacyAcademyPracticeId[];
  attempts: Partial<Record<LegacyAcademyPracticeId, number>>;
};
export type LegacyAcademyBackup = {
  progress: LegacyAcademyProgress | null;
  assessments: LegacyAcademyAssessments | null;
  practice: LegacyAcademyPractice | null;
};

const MAX_LEGACY_ACADEMY_STORE_BYTES = 64 * 1024;
const MAX_LEGACY_ACADEMY_HISTORY = 20;
const MAX_COURSE_LESSONS = 5;
const MAX_COURSE_DELIVERABLES = 5;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isCourseId(value: unknown): value is LegacyAcademyCourseId {
  return typeof value === "string" && (LEGACY_ACADEMY_COURSE_IDS as readonly string[]).includes(value);
}
function isPracticeId(value: unknown): value is LegacyAcademyPracticeId {
  return typeof value === "string" && (LEGACY_ACADEMY_PRACTICE_IDS as readonly string[]).includes(value);
}
function validDate(value: unknown): value is string {
  return typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value));
}
function optionalDate(value: unknown): value is string | null {
  return value === null || validDate(value);
}
function parseStore(raw: string | null, label: string): unknown {
  if (raw === null) return null;
  if (new TextEncoder().encode(raw).byteLength > MAX_LEGACY_ACADEMY_STORE_BYTES) {
    throw new RangeError("A legacy Academy store exceeds the backup size limit: " + label);
  }
  let parsed: unknown;
  try { parsed = JSON.parse(raw); }
  catch { throw new TypeError("A legacy Academy store contains invalid JSON: " + label); }
  if (!isRecord(parsed)) throw new TypeError("A legacy Academy store has an invalid structure: " + label);
  return parsed;
}

export function parseLegacyAcademyProgress(value: unknown): LegacyAcademyProgress | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new TypeError("Legacy Academy progress is invalid.");
  const progress: LegacyAcademyProgress["progress"] = {};
  for (const [key, entries] of Object.entries(value)) {
    if (key === "_meta") continue;
    if (!isCourseId(key) || !Array.isArray(entries) || entries.length > MAX_COURSE_LESSONS ||
      !entries.every((entry) => Number.isInteger(entry) && entry >= 0 && entry < MAX_COURSE_LESSONS)) {
      throw new TypeError("Legacy Academy course progress is invalid.");
    }
    progress[key] = [...new Set(entries as number[])].sort((a, b) => a - b);
  }
  const meta = isRecord(value._meta) ? value._meta : {};
  const lastCourse = meta.lastCourse === null || meta.lastCourse === undefined
    ? null
    : isCourseId(meta.lastCourse) ? meta.lastCourse : undefined;
  const lastLesson = meta.lastLesson === undefined ? 0 : meta.lastLesson;
  const updatedAt = meta.updatedAt === undefined ? null : meta.updatedAt;
  if (
    lastCourse === undefined ||
    !Number.isInteger(lastLesson) || Number(lastLesson) < 0 || Number(lastLesson) >= MAX_COURSE_LESSONS ||
    !optionalDate(updatedAt)
  ) {
    throw new TypeError("Legacy Academy last-visited lesson metadata is invalid.");
  }
  return {
    progress,
    meta: { lastCourse, lastLesson: Number(lastLesson), updatedAt },
  };
}

function parseLegacyAcademyProgressRecord(value: unknown): LegacyAcademyProgress | null {
  if (value === null) return null;
  if (!isRecord(value) || !isRecord(value.progress) || !isRecord(value.meta)) {
    throw new TypeError("Legacy Academy progress backup record is invalid.");
  }
  return parseLegacyAcademyProgress({
    ...value.progress,
    _meta: value.meta,
  });
}

export function parseLegacyAcademyAssessments(value: unknown): LegacyAcademyAssessments | null {
  if (value === null) return null;
  if (!isRecord(value) || (value.results !== undefined && !isRecord(value.results)) ||
      (value.projects !== undefined && !isRecord(value.projects))) {
    throw new TypeError("Legacy Academy assessment state is invalid.");
  }
  const results: LegacyAcademyAssessments["results"] = {};
  const projects: LegacyAcademyAssessments["projects"] = {};
  const rawResults = isRecord(value.results) ? value.results : {};
  const rawProjects = isRecord(value.projects) ? value.projects : {};
  for (const [courseId, result] of Object.entries(rawResults)) {
    if (!isCourseId(courseId) || !isRecord(result) ||
      !Number.isInteger(result.score) || Number(result.score) < 0 || Number(result.score) > 100 ||
      !Number.isInteger(result.attempts) || Number(result.attempts) < 1 || Number(result.attempts) > 10000 ||
      !optionalDate(result.completedAt)) {
      throw new TypeError("Legacy Academy assessment result is invalid.");
    }
    const rawHistory = result.history === undefined ? [] : result.history;
    if (!Array.isArray(rawHistory) || rawHistory.length > MAX_LEGACY_ACADEMY_HISTORY) {
      throw new TypeError("Legacy Academy assessment history is invalid.");
    }
    const history: LegacyAcademyAssessmentHistory[] = rawHistory.map((item) => {
      if (!isRecord(item) ||
        !Number.isInteger(item.score) || Number(item.score) < 0 || Number(item.score) > 100 ||
        !Number.isInteger(item.total) || Number(item.total) < 1 || Number(item.total) > 100 ||
        !Number.isInteger(item.correct) || Number(item.correct) < 0 || Number(item.correct) > Number(item.total) ||
        !optionalDate(item.completedAt)) {
        throw new TypeError("Legacy Academy assessment history item is invalid.");
      }
      return {
        score: Number(item.score),
        correct: Number(item.correct),
        total: Number(item.total),
        passed: Number(item.score) >= 80,
        completedAt: item.completedAt,
      };
    });
    results[courseId] = {
      score: Number(result.score),
      passed: Number(result.score) >= 80,
      attempts: Number(result.attempts),
      completedAt: result.completedAt,
      history,
    };
  }
  for (const [courseId, entries] of Object.entries(rawProjects)) {
    if (!isCourseId(courseId) || !Array.isArray(entries) || entries.length > MAX_COURSE_DELIVERABLES ||
      !entries.every((entry) => Number.isInteger(entry) && entry >= 0 && entry < MAX_COURSE_DELIVERABLES)) {
      throw new TypeError("Legacy Academy capstone checklist is invalid.");
    }
    projects[courseId] = [...new Set(entries as number[])].sort((a, b) => a - b);
  }
  return { results, projects };
}

export function parseLegacyAcademyPractice(value: unknown): LegacyAcademyPractice | null {
  if (value === null) return null;
  if (!isRecord(value) || (value.version !== undefined && value.version !== 1)) {
    throw new TypeError("Legacy Academy practice state is invalid.");
  }
  const rawCompleted = value.completed === undefined ? [] : value.completed;
  if (!Array.isArray(rawCompleted) || rawCompleted.length > LEGACY_ACADEMY_PRACTICE_IDS.length ||
    !rawCompleted.every(isPracticeId) || new Set(rawCompleted).size !== rawCompleted.length) {
    throw new TypeError("Legacy Academy completed practice list is invalid.");
  }
  const rawAttempts = value.attempts === undefined ? {} : value.attempts;
  if (!isRecord(rawAttempts)) throw new TypeError("Legacy Academy practice attempts are invalid.");
  const attempts: LegacyAcademyPractice["attempts"] = {};
  for (const [id, count] of Object.entries(rawAttempts)) {
    if (!isPracticeId(id) || !Number.isSafeInteger(count) || Number(count) < 0 || Number(count) > 10000) {
      throw new TypeError("Legacy Academy practice attempt count is invalid.");
    }
    attempts[id] = Number(count);
  }
  return { version: 1, completed: [...rawCompleted], attempts };
}

export function parseLegacyAcademyBackup(value: unknown): LegacyAcademyBackup {
  if (!isRecord(value) ||
    !Object.hasOwn(value, "progress") ||
    !Object.hasOwn(value, "assessments") ||
    !Object.hasOwn(value, "practice")) {
    throw new TypeError("Legacy Academy backup section is invalid.");
  }
  return {
    progress: parseLegacyAcademyProgressRecord(value.progress),
    assessments: parseLegacyAcademyAssessments(value.assessments),
    practice: parseLegacyAcademyPractice(value.practice),
  };
}

export function serializeLegacyAcademyProgress(value: LegacyAcademyProgress): string {
  return JSON.stringify({ ...value.progress, _meta: value.meta });
}

export function readLegacyAcademyBackup(storage: Pick<Storage, "getItem">): LegacyAcademyBackup {
  const progress = parseStore(storage.getItem(LEGACY_ACADEMY_PROGRESS_KEY), "progress");
  const assessments = parseStore(storage.getItem(LEGACY_ACADEMY_ASSESSMENTS_KEY), "assessments");
  const practice = parseStore(storage.getItem(LEGACY_ACADEMY_PRACTICE_KEY), "practice");
  return {
    progress: parseLegacyAcademyProgress(progress),
    assessments: parseLegacyAcademyAssessments(assessments),
    practice: parseLegacyAcademyPractice(practice),
  };
}

function newerDate(left: string | null, right: string | null): boolean {
  if (left === null) return false;
  if (right === null) return true;
  return Date.parse(left) >= Date.parse(right);
}

export function mergeLegacyAcademyBackup(
  current: LegacyAcademyBackup,
  imported: LegacyAcademyBackup,
): LegacyAcademyBackup {
  const progress: LegacyAcademyBackup["progress"] =
    current.progress || imported.progress
      ? {
          progress: {},
          meta: current.progress?.meta ?? imported.progress!.meta,
        }
      : null;
  if (progress) {
    for (const id of LEGACY_ACADEMY_COURSE_IDS) {
      const completed = [...new Set([
        ...(current.progress?.progress[id] ?? []),
        ...(imported.progress?.progress[id] ?? []),
      ])].sort((a, b) => a - b);
      if (completed.length) progress.progress[id] = completed;
    }
    if (!current.progress && imported.progress) progress.meta = imported.progress.meta;
    else if (current.progress && imported.progress &&
      newerDate(imported.progress.meta.updatedAt, current.progress.meta.updatedAt)) {
      progress.meta = imported.progress.meta;
    }
  }

  const assessments: LegacyAcademyBackup["assessments"] =
    current.assessments || imported.assessments
      ? { results: {}, projects: {} }
      : null;
  if (assessments) {
    for (const id of LEGACY_ACADEMY_COURSE_IDS) {
      const currentResult = current.assessments?.results[id];
      const importedResult = imported.assessments?.results[id];
      const selected = currentResult && (!importedResult ||
        !newerDate(importedResult.completedAt, currentResult.completedAt))
        ? currentResult : importedResult;
      if (selected) {
        const history = [...(currentResult?.history ?? []), ...(importedResult?.history ?? [])];
        const unique = [...new Map(history.map((item) => [
          [item.score, item.correct, item.total, item.completedAt].join("|"), item,
        ])).values()].sort((a, b) =>
          Date.parse(a.completedAt ?? "") - Date.parse(b.completedAt ?? "")
        ).slice(-MAX_LEGACY_ACADEMY_HISTORY);
        assessments.results[id] = { ...selected, history: unique };
      }
      const projects = [...new Set([
        ...(current.assessments?.projects[id] ?? []),
        ...(imported.assessments?.projects[id] ?? []),
      ])].sort((a, b) => a - b);
      if (projects.length) assessments.projects[id] = projects;
    }
  }

  const practice: LegacyAcademyBackup["practice"] =
    current.practice || imported.practice
      ? {
          version: 1,
          completed: [...new Set([
            ...(current.practice?.completed ?? []),
            ...(imported.practice?.completed ?? []),
          ])],
          attempts: {},
        }
      : null;
  if (practice) {
    for (const id of LEGACY_ACADEMY_PRACTICE_IDS) {
      const count = Math.max(
        current.practice?.attempts[id] ?? 0,
        imported.practice?.attempts[id] ?? 0,
      );
      if (count) practice.attempts[id] = count;
    }
  }
  return { progress, assessments, practice };
}
