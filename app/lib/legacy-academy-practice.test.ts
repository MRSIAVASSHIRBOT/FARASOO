import { describe, expect, it } from "vitest";
import {
  getAcademyChallenges,
  getAcademyChallenge,
  getAcademyPracticeStorageKey,
  gradeAcademyChallenge,
  normalizeAcademyPracticeState,
  recordAcademyPracticeAttempt,
  serializeAcademyPracticeState,
} from "./legacy-academy-practice.mjs";

describe("legacy JavaScript practice challenges", () => {
  it("preserves six challenges, prompts and starter examples", () => {
    const challenges = getAcademyChallenges();
    expect(challenges).toHaveLength(6);
    expect(challenges.map((challenge) => challenge.id)).toEqual([
      "js-variables","js-condition","js-array","js-function","js-string","js-object",
    ]);
    expect(challenges.every((challenge) => challenge.starter.length > 0 && challenge.hint.length > 0)).toBe(true);
  });

  it("grades supplied output text without executing user code", () => {
    expect(gradeAcademyChallenge("js-variables", ["20"]).passed).toBe(true);
    expect(gradeAcademyChallenge("js-variables", ["21"]).passed).toBe(false);
    expect(gradeAcademyChallenge("unknown", ["20"]).valid).toBe(false);
    expect(gradeAcademyChallenge("js-variables", ["x".repeat(501)]).valid).toBe(false);
  });

  it("records attempts and completed markers using the known challenge identifiers", () => {
    const first = recordAcademyPracticeAttempt({}, "js-variables", true);
    const next = recordAcademyPracticeAttempt(first, "js-variables", false);
    expect(next.completed).toEqual(["js-variables"]);
    expect(next.attempts["js-variables"]).toBe(2);
    expect(normalizeAcademyPracticeState({completed:["bad","js-object","js-object"],attempts:{"js-object":4}}))
      .toEqual({version:1,completed:["js-object"],attempts:{"js-object":4}});
    expect(getAcademyPracticeStorageKey()).toBe("mr-siavash-ai.academy.practice.v1");
    expect(JSON.parse(serializeAcademyPracticeState(next))).toEqual(next);
    expect(getAcademyChallenge("js-object")?.title).toBe("کار با شیء");
  });
});
