import { describe, expect, it } from "vitest";
import {
  getPythonSceneAtTime,
  pythonClassChapters,
  pythonClassTotalDuration,
} from "./python-class";

describe("interactive Python class curriculum", () => {
  it("contains six chapters with four scenes each", () => {
    expect(pythonClassChapters).toHaveLength(6);
    expect(pythonClassChapters.every((chapter) => chapter.scenes.length === 4)).toBe(true);
    expect(pythonClassChapters.flatMap((chapter) => chapter.scenes)).toHaveLength(24);
  });

  it("has positive durations and complete teaching material for every scene", () => {
    for (const scene of pythonClassChapters.flatMap((chapter) => chapter.scenes)) {
      expect(scene.duration).toBeGreaterThan(0);
      expect(scene.title.trim().length).toBeGreaterThan(0);
      expect(scene.caption.trim().length).toBeGreaterThan(0);
      expect(scene.explanation.trim().length).toBeGreaterThan(0);
      expect(scene.code.trim().length).toBeGreaterThan(0);
      expect(scene.output.length).toBeGreaterThan(0);
    }
  });

  it("maps timestamps to the correct chapter and scene boundaries", () => {
    const first = getPythonSceneAtTime(0);
    expect(first.scene.id).toBe("welcome");
    expect(first.start).toBe(0);
    expect(getPythonSceneAtTime(first.end).scene.id).toBe("print");

    const last = getPythonSceneAtTime(pythonClassTotalDuration).scene;
    expect(last.id).toBe("wrap-up");
  });

  it("provides one formative checkpoint in every chapter", () => {
    expect(pythonClassChapters.every((chapter) =>
      chapter.scenes.filter((scene) => scene.activity).length === 1,
    )).toBe(true);
  });

  it("provides a 2 minute 55 second class timeline", () => {
    expect(pythonClassTotalDuration).toBe(175);
  });
});
