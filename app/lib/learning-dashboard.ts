import { loadCompletedLessonIds } from "./learning-progress";
import { loadPracticeProgress } from "./practice-storage";
import { loadAssessmentResult, type SavedAssessmentResult } from "./assessment-progress";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type PracticeProgressSource = {
  id: string;
  rubricCount: number;
};

export type CourseLearningSnapshotInput = {
  courseSlug: string;
  availableLessonIds: readonly string[];
  exercises: readonly PracticeProgressSource[];
  assessmentQuestionCount: number;
};

export type CourseLearningSnapshot = {
  completedLessons: number;
  totalLessons: number;
  startedExercises: number;
  totalExercises: number;
  latestAssessment: SavedAssessmentResult | null;
};

/**
 * Read a privacy-preserving, browser-local overview from the existing stores.
 * A practice draft or checked rubric item means "started", never "completed".
 */
export function loadCourseLearningSnapshot(
  storage: StorageLike,
  input: CourseLearningSnapshotInput,
): CourseLearningSnapshot {
  const lessonIds = [...new Set(input.availableLessonIds)];
  const exerciseById = new Map<string, PracticeProgressSource>();
  for (const exercise of input.exercises) exerciseById.set(exercise.id, exercise);
  const exercises = [...exerciseById.values()];
  const completedLessons = loadCompletedLessonIds(storage, input.courseSlug, lessonIds).length;

  const startedExercises = exercises.filter((exercise) => {
    if (!exercise.id || !Number.isInteger(exercise.rubricCount) || exercise.rubricCount < 1) {
      return false;
    }
    const progress = loadPracticeProgress(storage, exercise.id, exercise.rubricCount);
    return Boolean(progress && (progress.draft.trim().length > 0 || progress.checkedCriteria.length > 0));
  }).length;

  return {
    completedLessons,
    totalLessons: lessonIds.length,
    startedExercises,
    totalExercises: exercises.length,
    latestAssessment: loadAssessmentResult(
      storage,
      input.courseSlug,
      input.assessmentQuestionCount,
    ),
  };
}
