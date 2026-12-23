import { describe, expect, it } from "vitest";
import {
  PYTHON_FOUNDATION_LESSON_COUNT,
  PYTHON_FOUNDATION_PROGRESS_KEY,
  pythonFoundationLessons,
  pythonFoundationPractices,
} from "./python-foundation-course";

describe("native Python foundation curriculum", () => {
  it("preserves all 12 original lessons and matching practice tasks", () => {
    expect(PYTHON_FOUNDATION_LESSON_COUNT).toBe(12);
    expect(pythonFoundationLessons).toHaveLength(12);
    expect(pythonFoundationPractices).toHaveLength(12);
    for (const [index, lesson] of pythonFoundationLessons.entries()) {
      expect(lesson.title.length).toBeGreaterThan(3);
      expect(lesson.code.length).toBeGreaterThan(0);
      expect(lesson.sampleOutput.length).toBeGreaterThan(0);
      expect(lesson.choices).toHaveLength(4);
      expect(lesson.correctChoice).toBeGreaterThanOrEqual(0);
      expect(lesson.correctChoice).toBeLessThan(lesson.choices.length);
      expect(pythonFoundationPractices[index].steps.length).toBeGreaterThan(0);
      expect(pythonFoundationPractices[index].criteria.length).toBeGreaterThan(0);
    }
  });

  it("keeps the existing local progress key so saved lessons can be recovered", () => {
    expect(PYTHON_FOUNDATION_PROGRESS_KEY).toBe("mr-siavash-ai.python-course.v1");
  });

  it("keeps the foundation syllabus within beginner Python concepts", () => {
    const titles = pythonFoundationLessons.map((lesson) => lesson.title);
    expect(titles).toContain("متغیرها و انواع داده");
    expect(titles).toContain("شرط‌ها: if و elif و else");
    expect(titles).toContain("حلقه while");
    expect(titles).toContain("توابع");
    expect(titles).toContain("خطاها و پروژه پایانی");
  });
});
