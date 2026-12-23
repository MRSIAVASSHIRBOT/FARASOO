import type { AssessmentResult } from "./assessments";

export type SavedAssessmentResult = {
  total: number;
  answered: number;
  correct: number;
  percentage: number;
  passed: boolean;
  completedAt: string;
};

type StorageLike = Pick<Storage, "getItem" | "setItem">;

const KEY_PREFIX = "fraso-assessment:v1:";
const COURSE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_QUESTIONS = 50;
const PASSING_PERCENTAGE = 70;

function isValidCourseSlug(value: string): boolean {
  return COURSE_SLUG_PATTERN.test(value);
}

function storageKey(courseSlug: string): string {
  return KEY_PREFIX + encodeURIComponent(courseSlug);
}

function parseSavedResult(raw: string | null, expectedQuestionCount: number): SavedAssessmentResult | null {
  if (!raw) return null;

  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const record = value as Record<string, unknown>;

    if (
      record.version !== 1 ||
      !Number.isInteger(record.total) ||
      (record.total as number) < 1 ||
      (record.total as number) > MAX_QUESTIONS ||
      record.total !== expectedQuestionCount ||
      record.answered !== record.total ||
      !Number.isInteger(record.correct) ||
      (record.correct as number) < 0 ||
      (record.correct as number) > (record.total as number) ||
      record.percentage !== Math.round(((record.correct as number) / (record.total as number)) * 100) ||
      typeof record.passed !== "boolean" ||
      record.passed !== ((record.percentage as number) >= PASSING_PERCENTAGE) ||
      typeof record.completedAt !== "string" ||
      !Number.isFinite(Date.parse(record.completedAt))
    ) {
      return null;
    }

    return {
      total: record.total as number,
      answered: record.answered as number,
      correct: record.correct as number,
      percentage: record.percentage as number,
      passed: record.passed,
      completedAt: record.completedAt,
    };
  } catch {
    return null;
  }
}

/**
 * Store only the summary of a completed knowledge check in this browser.
 * Selected answers and explanations are deliberately not persisted.
 */
export function saveAssessmentResult(
  storage: StorageLike,
  courseSlug: string,
  result: Pick<AssessmentResult, "total" | "answered" | "correct" | "percentage" | "passed">,
): boolean {
  if (
    !isValidCourseSlug(courseSlug) ||
    !Number.isInteger(result.total) ||
    result.total < 1 ||
    result.total > MAX_QUESTIONS ||
    result.answered !== result.total ||
    !Number.isInteger(result.correct) ||
    result.correct < 0 ||
    result.correct > result.total ||
    result.percentage !== Math.round((result.correct / result.total) * 100) ||
    typeof result.passed !== "boolean" ||
    result.passed !== (result.percentage >= PASSING_PERCENTAGE)
  ) {
    return false;
  }

  try {
    storage.setItem(
      storageKey(courseSlug),
      JSON.stringify({
        version: 1,
        total: result.total,
        answered: result.answered,
        correct: result.correct,
        percentage: result.percentage,
        passed: result.passed,
        completedAt: new Date().toISOString(),
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function loadAssessmentResult(
  storage: StorageLike,
  courseSlug: string,
  expectedQuestionCount: number,
): SavedAssessmentResult | null {
  if (
    !isValidCourseSlug(courseSlug) ||
    !Number.isInteger(expectedQuestionCount) ||
    expectedQuestionCount < 1 ||
    expectedQuestionCount > MAX_QUESTIONS
  ) {
    return null;
  }

  try {
    return parseSavedResult(storage.getItem(storageKey(courseSlug)), expectedQuestionCount);
  } catch {
    return null;
  }
}
