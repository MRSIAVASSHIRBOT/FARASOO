import {
  getAcademyAssessment,
  normalizeAcademyAssessmentState,
  serializeAcademyAssessmentState,
  type LegacyAcademyAssessmentCourseId,
  type LegacyAcademyAssessmentResult,
  type LegacyAcademyAssessmentState,
  type LegacyAcademyAssessmentHistory,
} from "./legacy-academy-assessments.mjs";

export const LEGACY_ACADEMY_ASSESSMENTS_KEY = "mr-siavash-ai.academy.assessments.v1" as const;

export function readLegacyAcademyAssessmentState(
  storage: Pick<Storage,"getItem">,
): LegacyAcademyAssessmentState {
  return normalizeAcademyAssessmentState(storage.getItem(LEGACY_ACADEMY_ASSESSMENTS_KEY));
}

export function saveLegacyAcademyAssessmentResult(
  storage: Pick<Storage,"getItem"|"setItem">,
  courseId: LegacyAcademyAssessmentCourseId,
  result: Pick<LegacyAcademyAssessmentResult,"score"|"correct"|"total"|"passed">,
  now = new Date(),
): LegacyAcademyAssessmentState {
  if (!Number.isFinite(now.getTime())) throw new TypeError("Assessment timestamp is invalid.");
  const assessment = getAcademyAssessment(courseId);
  if (!assessment || !Number.isInteger(result.score) || result.score < 0 || result.score > 100 ||
      !Number.isInteger(result.correct) || result.correct < 0 || result.correct > assessment.questions.length ||
      result.total !== assessment.questions.length ||
      typeof result.passed !== "boolean" ||
      result.passed !== (result.score >= 80)) {
    throw new TypeError("Legacy Academy assessment result is invalid.");
  }
  const current = readLegacyAcademyAssessmentState(storage);
  const completedAt = now.toISOString();
  const previous = current.results[courseId];
  const history: LegacyAcademyAssessmentHistory[] = [
    ...(previous?.history ?? []),
    { score: result.score, correct: result.correct, total: result.total, passed: result.passed, completedAt },
  ].slice(-20);
  const next = normalizeAcademyAssessmentState({
    ...current,
    results: {
      ...current.results,
      [courseId]: {
        score: result.score,
        passed: result.passed,
        attempts: Math.min(10000,(previous?.attempts ?? 0)+1),
        completedAt,
        history,
      },
    },
  });
  storage.setItem(LEGACY_ACADEMY_ASSESSMENTS_KEY,serializeAcademyAssessmentState(next));
  return next;
}

export function toggleLegacyAcademyProjectDeliverable(
  storage: Pick<Storage,"getItem"|"setItem">,
  courseId: LegacyAcademyAssessmentCourseId,
  deliverableIndex: number,
  checked: boolean,
): LegacyAcademyAssessmentState {
  const assessment = getAcademyAssessment(courseId);
  if (!assessment || !Number.isInteger(deliverableIndex) || deliverableIndex < 0 ||
      deliverableIndex >= assessment.project.deliverables.length || typeof checked !== "boolean") {
    throw new RangeError("Legacy Academy project deliverable is invalid.");
  }
  const current = readLegacyAcademyAssessmentState(storage);
  const indexes = new Set(current.projects[courseId] ?? []);
  if (checked) indexes.add(deliverableIndex);
  else indexes.delete(deliverableIndex);
  const next = normalizeAcademyAssessmentState({
    ...current,
    projects: { ...current.projects, [courseId]: [...indexes] },
  });
  storage.setItem(LEGACY_ACADEMY_ASSESSMENTS_KEY,serializeAcademyAssessmentState(next));
  return next;
}
