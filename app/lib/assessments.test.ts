import { describe, expect, it } from "vitest";
import { courseAssessments, scoreAssessment } from "./assessments";

describe("course assessments", () => {
  it("provides a balanced five-question diagnostic for each learning path", () => {
    expect(Object.keys(courseAssessments).sort()).toEqual(["ai", "software", "systems"]);
    for (const assessment of Object.values(courseAssessments)) {
      expect(assessment.questions).toHaveLength(5);
      expect(new Set(assessment.questions.map((item) => item.id)).size).toBe(5);
      for (const item of assessment.questions) {
        expect(item.options).toHaveLength(4);
        expect(item.correctIndex).toBeGreaterThanOrEqual(0);
        expect(item.correctIndex).toBeLessThan(4);
        expect(item.explanation.length).toBeGreaterThan(35);
        expect(item.skill.length).toBeGreaterThan(2);
      }
    }
  });

  it("does not pass an incomplete attempt even if all submitted answers are correct", () => {
    const assessment = courseAssessments.software;
    const answers = Object.fromEntries(assessment.questions.slice(0, 4).map((item) => [item.id, item.correctIndex]));
    const result = scoreAssessment(assessment, answers);
    expect(result.correct).toBe(4);
    expect(result.answered).toBe(4);
    expect(result.passed).toBe(false);
  });

  it("scores a complete attempt and returns explanations for review", () => {
    const assessment = courseAssessments.ai;
    const answers = Object.fromEntries(assessment.questions.map((item) => [item.id, item.correctIndex]));
    const result = scoreAssessment(assessment, answers);
    expect(result.percentage).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.details.every((item) => item.correct && item.explanation.length > 0)).toBe(true);
  });

  it("rejects invalid passing thresholds and ignores invalid answer indexes", () => {
    const assessment = courseAssessments.systems;
    expect(() => scoreAssessment(assessment, {}, 101)).toThrow(RangeError);
    const result = scoreAssessment(assessment, { "sys-1": 99 });
    expect(result.answered).toBe(0);
    expect(result.correct).toBe(0);
  });
});
