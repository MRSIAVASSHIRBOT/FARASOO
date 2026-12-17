import { describe, expect, it } from "vitest";
import { getExercisesForCourse, practicalExercises } from "./practical-exercises";

describe("practical academy exercises", () => {
  it("provides four progressively leveled exercises for each learning path", () => {
    for (const courseId of ["software", "ai", "systems"] as const) {
      const exercises = getExercisesForCourse(courseId);
      expect(exercises).toHaveLength(4);
      expect(exercises.map((item) => item.level)).toEqual(["beginner", "intermediate", "intermediate", "intermediate"]);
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

  it("does not execute learner-provided source code", () => {
    expect(practicalExercises.every((exercise) => typeof exercise.referenceSolution === "string")).toBe(true);
    expect(practicalExercises.some((exercise) => "run" in exercise || "execute" in exercise)).toBe(false);
  });
});
