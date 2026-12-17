import { describe, expect, it } from "vitest";
import { getExercisesForCourse, practicalExercises } from "./practical-exercises";

describe("practical academy exercises", () => {
  it("provides a progressively leveled exercise set for each learning path", () => {
    const expectedCounts = { software: 5, ai: 4, systems: 4 };
    for (const courseId of ["software", "ai", "systems"] as const) {
      const exercises = getExercisesForCourse(courseId);
      expect(exercises).toHaveLength(expectedCounts[courseId]);
      expect(exercises[0]?.level).toBe("beginner");
      expect(exercises.slice(1).every((item) => item.level === "intermediate")).toBe(true);
    }
  });

  it("keeps every exercise self-contained and assessable", () => {
    expect(new Set(practicalExercises.map((item) => item.id)).size).toBe(practicalExercises.length);
    for (const exercise of practicalExercises) {
      expect(exercise.objective.length).toBeGreaterThan(10);
      expect(exercise.task.length).toBeGreaterThan(30);
      expect(exercise.starter.length).toBeGreaterThan(10);
      expect(exercise.expectedBehavior.length).toBeGreaterThanOrEqual(3);
      expect(exercise.hints).toHaveLength(2);
      expect(exercise.referenceSolution.length).toBeGreaterThan(20);
      expect(exercise.rubric.reduce((sum, item) => sum + item.points, 0)).toBe(5);
      expect(exercise.safetyNote.length).toBeGreaterThan(20);
    }
  });


  it("makes the age-boundary debugging exercise contain the stated bug", () => {
    const exercise = practicalExercises.find((item) => item.id === "py-02");
    expect(exercise).toBeDefined();
    expect(exercise?.starter).toContain("if age <= 18:");
    expect(exercise?.referenceSolution).toContain("if age < 18:");
    expect(exercise?.expectedBehavior).toContain("سن 18 باید adult باشد.");
  });

  it("keeps the imbalanced-class example numerically consistent", () => {
    const exercise = practicalExercises.find((item) => item.id === "ai-04");
    expect(exercise).toBeDefined();
    expect(exercise?.expectedBehavior).toContain("accuracy برابر 0.99 است اما recall برابر صفر است.");
    expect(exercise?.expectedBehavior).toContain("balanced accuracy برابر 0.5 است.");
  });

  it("covers branch and loop boundaries in the score-classification exercise", () => {
    const exercise = practicalExercises.find((item) => item.id === "py-05");
    expect(exercise).toBeDefined();
    expect(exercise?.starter).toContain("TODO: inspect each score");
    expect(exercise?.referenceSolution).toContain("for score in scores:");
    expect(exercise?.referenceSolution).toContain("elif score >= 18:");
    expect(exercise?.referenceSolution).toContain("elif score >= 10:");
    expect(exercise?.expectedBehavior).toContain("برای [20, 18, 17, 10, 9, 0, -1, 21, \"10\", True] خروجی (2, 2, 2, 4) است.");
  });

  it("does not execute learner-provided source code", () => {
    expect(practicalExercises.every((exercise) => typeof exercise.referenceSolution === "string")).toBe(true);
    expect(practicalExercises.some((exercise) => "run" in exercise || "execute" in exercise)).toBe(false);
  });
});
