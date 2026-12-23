import { describe, expect, it } from "vitest";
import { courseAssessments, scoreAssessment } from "./assessments";
import { saveAssessmentResult } from "./assessment-progress";
import { loadCourseLearningSnapshot } from "./learning-dashboard";
import { setLessonCompletion } from "./learning-progress";
import { savePracticeProgress } from "./practice-storage";

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}

describe("course learning dashboard", () => {
  it("combines lesson, started-practice, and latest-assessment signals", () => {
    const storage = createStorage();
    setLessonCompletion(storage, "software", "lesson-1", true);
    savePracticeProgress(storage, "py-01", { draft: "print('hello')", checkedCriteria: [] });
    savePracticeProgress(storage, "py-02", { draft: "", checkedCriteria: [0] });
    savePracticeProgress(storage, "py-03", { draft: "", checkedCriteria: [] });

    const assessment = courseAssessments.software;
    const result = scoreAssessment(
      assessment,
      Object.fromEntries(assessment.questions.map((question) => [question.id, question.correctIndex])),
    );
    saveAssessmentResult(storage, "software", result);

    const snapshot = loadCourseLearningSnapshot(storage, {
      courseSlug: "software",
      availableLessonIds: ["lesson-1", "lesson-2", "lesson-2"],
      exercises: [
        { id: "py-01", rubricCount: 3 },
        { id: "py-02", rubricCount: 2 },
        { id: "py-03", rubricCount: 2 },
      ],
      assessmentQuestionCount: 5,
    });

    expect(snapshot).toMatchObject({
      completedLessons: 1,
      totalLessons: 2,
      startedExercises: 2,
      totalExercises: 3,
      latestAssessment: { percentage: 100, passed: true },
    });
  });

  it("does not treat a blank opened exercise or stale assessment as progress", () => {
    const storage = createStorage();
    savePracticeProgress(storage, "py-01", { draft: "  ", checkedCriteria: [] });

    const snapshot = loadCourseLearningSnapshot(storage, {
      courseSlug: "software",
      availableLessonIds: [],
      exercises: [{ id: "py-01", rubricCount: 2 }],
      assessmentQuestionCount: 6,
    });

    expect(snapshot.startedExercises).toBe(0);
    expect(snapshot.latestAssessment).toBeNull();
  });

  it("treats storage failures as an empty local snapshot without throwing", () => {
    const unavailable = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("quota"); },
      removeItem: () => { throw new Error("blocked"); },
    };
    expect(() => loadCourseLearningSnapshot(unavailable, {
      courseSlug: "software",
      availableLessonIds: ["lesson-1"],
      exercises: [],
      assessmentQuestionCount: 5,
    })).not.toThrow();
  });
});
