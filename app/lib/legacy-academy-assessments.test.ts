import { describe, expect, it } from "vitest";
import {
  getAcademyAssessment,
  getAcademyAssessmentStats,
  getAcademyCourseIds,
  gradeAcademyAssessment,
  normalizeAcademyAssessmentState,
  serializeAcademyAssessmentState,
} from "./legacy-academy-assessments.mjs";

describe("legacy Academy assessments", () => {
  it("preserves all six course assessment sets and project criteria", () => {
    expect(getAcademyCourseIds()).toEqual(["html","css","javascript","git","linux","web-security"]);
    const stats = getAcademyAssessmentStats();
    expect(stats.courses).toBe(6);
    expect(stats.questions).toBeGreaterThanOrEqual(30);
    expect(stats.projects).toBe(6);
    for (const id of getAcademyCourseIds()) {
      const assessment = getAcademyAssessment(id);
      expect(assessment?.questions).toHaveLength(5);
      expect(assessment?.project.deliverables.length).toBeGreaterThan(0);
      expect(assessment?.project.rubric.length).toBeGreaterThan(0);
    }
  });

  it("grades answers with the original 80 percent pass threshold", () => {
    const assessment = getAcademyAssessment("javascript");
    if (!assessment) throw new Error("Missing JavaScript assessment");
    const perfect = Object.fromEntries(assessment.questions.map((question) => [question.id, question.answer]));
    const result = gradeAcademyAssessment("javascript", perfect);
    expect(result?.score).toBe(100);
    expect(result?.passed).toBe(true);
    expect(result?.passPercentage).toBe(80);
    const incomplete = gradeAcademyAssessment("javascript", {});
    expect(incomplete?.score).toBe(0);
    expect(incomplete?.passed).toBe(false);
  });

  it("normalizes invalid stored results and keeps only known project deliverables", () => {
    const normalized = normalizeAcademyAssessmentState({
      results: {
        html: {score:120,attempts:1},
        css: {score:80,attempts:2,history:[{score:80,correct:4,total:5,completedAt:"2026-12-20T00:00:00.000Z"}]},
      },
      projects: {html:[0,0,100,-1],unknown:[0]},
    });
    expect(normalized.results.html).toBeUndefined();
    expect(normalized.results.css?.passed).toBe(true);
    expect(normalized.projects.html).toEqual([0]);
    expect(Object.hasOwn(normalized.projects, "unknown")).toBe(false);
    expect(JSON.parse(serializeAcademyAssessmentState(normalized))).toEqual(normalized);
  });
});
