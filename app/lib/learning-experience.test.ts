import { describe, expect, it } from "vitest";
import {
  evaluateLearningChoice,
  getLearningExperienceTotalDuration,
  getLearningSceneAtTime,
} from "./learning-experience";
import type { LearningChoiceActivity, LearningExperience } from "./learning-experience";

const activity: LearningChoiceActivity = {
  id: "sample-choice",
  kind: "single-choice",
  prompt: "کدام گزینه درست است؟",
  options: [
    { id: "yes", label: "گزینهٔ درست" },
    { id: "no", label: "گزینهٔ نادرست" },
  ],
  correctOptionId: "yes",
  correctFeedback: "پاسخ درست است.",
  incorrectFeedback: "یک بار دیگر فکر کن.",
  explanation: "بازخورد باید دلیل آموزشی را روشن کند.",
};

const experience: LearningExperience = {
  id: "sample-course",
  title: "نمونه",
  track: "software",
  chapters: [
    {
      id: "chapter-one",
      title: "فصل اول",
      scenes: [
        { id: "scene-one", title: "اول", caption: "شرح اول", explanation: "توضیح اول", duration: 3 },
        { id: "scene-two", title: "دوم", caption: "شرح دوم", explanation: "توضیح دوم", duration: 2 },
      ],
    },
  ],
};

describe("shared interactive learning experience", () => {
  it("calculates a complete timeline across chapters and scenes", () => {
    expect(getLearningExperienceTotalDuration(experience)).toBe(5);
  });

  it("maps timestamps to scenes and treats exact boundaries as the next scene", () => {
    expect(getLearningSceneAtTime(experience, 0).scene.id).toBe("scene-one");
    expect(getLearningSceneAtTime(experience, 3).scene.id).toBe("scene-two");
    expect(getLearningSceneAtTime(experience, 5).scene.id).toBe("scene-two");
  });

  it("clamps negative and non-finite timestamps safely", () => {
    expect(getLearningSceneAtTime(experience, -10).scene.id).toBe("scene-one");
    expect(getLearningSceneAtTime(experience, Number.NaN).scene.id).toBe("scene-one");
  });

  it("rejects an experience with no scenes", () => {
    expect(() => getLearningSceneAtTime({
      id: "empty",
      title: "خالی",
      track: "ai",
      chapters: [],
    }, 0)).toThrow(/at least one scene/i);
  });

  it("validates single-choice answers and returns instructional feedback", () => {
    expect(evaluateLearningChoice(activity, "yes")).toEqual({
      correct: true,
      feedback: "پاسخ درست است.",
      explanation: "بازخورد باید دلیل آموزشی را روشن کند.",
    });
    expect(evaluateLearningChoice(activity, "no")?.correct).toBe(false);
    expect(evaluateLearningChoice(activity, "unknown")).toBeNull();
  });
});
