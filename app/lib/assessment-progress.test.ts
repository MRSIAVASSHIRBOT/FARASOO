import { describe, expect, it } from "vitest";
import { courseAssessments, scoreAssessment } from "./assessments";
import { loadAssessmentResult, saveAssessmentResult } from "./assessment-progress";

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    values,
  };
}

describe("browser-local assessment result", () => {
  it("stores only the summary of a completed attempt and restores it", () => {
    const storage = createStorage();
    const assessment = courseAssessments.software;
    const result = scoreAssessment(
      assessment,
      Object.fromEntries(assessment.questions.map((question) => [question.id, question.correctIndex])),
    );

    expect(saveAssessmentResult(storage, assessment.courseId, result)).toBe(true);
    const restored = loadAssessmentResult(storage, "software", assessment.questions.length);
    expect(restored).toMatchObject({
      total: 5,
      answered: 5,
      correct: 5,
      percentage: 100,
      passed: true,
    });
    expect(restored?.completedAt).toBeTruthy();
    expect(storage.values.get("fraso-assessment:v1:software")).not.toContain("questionId");
    expect(storage.values.get("fraso-assessment:v1:software")).not.toContain("correctIndex");
  });

  it("overwrites the latest result for the same course", () => {
    const storage = createStorage();
    const assessment = courseAssessments.ai;
    const perfect = scoreAssessment(
      assessment,
      Object.fromEntries(assessment.questions.map((question) => [question.id, question.correctIndex])),
    );
    const retry = scoreAssessment(assessment, Object.fromEntries(
      assessment.questions.map((question, index) => [
        question.id,
        index === 0 ? question.correctIndex : (question.correctIndex + 1) % question.options.length,
      ]),
    ));

    expect(saveAssessmentResult(storage, "ai", perfect)).toBe(true);
    expect(saveAssessmentResult(storage, "ai", retry)).toBe(true);
    expect(loadAssessmentResult(storage, "ai", 5)?.percentage).toBe(retry.percentage);
  });

  it("ignores malformed, invalid, old-version, and mismatched records", () => {
    const storage = createStorage();
    const key = "fraso-assessment:v1:software";
    const valid = {
      version: 1, total: 5, answered: 5, correct: 4, percentage: 80,
      passed: true, completedAt: new Date().toISOString(),
    };

    for (const raw of [
      "{",
      JSON.stringify({ ...valid, version: 2 }),
      JSON.stringify({ ...valid, correct: 8 }),
      JSON.stringify({ ...valid, percentage: 40 }),
      JSON.stringify({ ...valid, completedAt: "not-a-date" }),
    ]) {
      storage.values.set(key, raw);
      expect(loadAssessmentResult(storage, "software", 5)).toBeNull();
    }

    storage.values.set(key, JSON.stringify(valid));
    expect(loadAssessmentResult(storage, "software", 6)).toBeNull();
  });

  it("rejects incomplete or inconsistent writes and unsafe course slugs", () => {
    const storage = createStorage();
    expect(saveAssessmentResult(storage, "software", {
      total: 5, answered: 4, correct: 4, percentage: 80, passed: true,
    })).toBe(false);
    expect(saveAssessmentResult(storage, "../software", {
      total: 5, answered: 5, correct: 5, percentage: 100, passed: true,
    })).toBe(false);
    expect(saveAssessmentResult(storage, "software", {
      total: 5, answered: 5, correct: 5, percentage: 100, passed: false,
    })).toBe(false);
  });

  it("handles unavailable browser storage", () => {
    const unavailable = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("quota"); },
    };
    expect(loadAssessmentResult(unavailable, "software", 5)).toBeNull();
    expect(saveAssessmentResult(unavailable, "software", {
      total: 5, answered: 5, correct: 5, percentage: 100, passed: true,
    })).toBe(false);
  });
});
