import { describe, expect, it } from "vitest";
import {
  dimensionsForAspectRatio,
  parseCreateJobInput,
} from "../src/contracts";

const sixScenes = Array.from({ length: 6 }, (_, index) => ({
  prompt: `cinematic scene ${index + 1}`,
  duration_seconds: 5,
}));

describe("FARASOO video job contract", () => {
  it("accepts a six-scene job only with explicit API-usage confirmation", () => {
    const result = parseCreateJobInput({
      title: "AI independence",
      aspect_ratio: "16:9",
      allow_api_usage: true,
      scenes: sixScenes,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.scenes).toHaveLength(6);
      expect(result.value.scenes[0].duration_seconds).toBe(5);
    }
  });

  it("rejects generation requests without explicit API-usage confirmation", () => {
    const result = parseCreateJobInput({
      allow_api_usage: false,
      scenes: sixScenes,
    });

    expect(result).toEqual({
      ok: false,
      error: "explicit_api_usage_confirmation_required",
    });
  });

  it("rejects more than ten scenes", () => {
    const result = parseCreateJobInput({
      allow_api_usage: true,
      scenes: Array.from({ length: 11 }, () => ({ prompt: "scene" })),
    });

    expect(result).toEqual({ ok: false, error: "too_many_scenes" });
  });

  it("rejects blank prompts and durations outside the API range", () => {
    expect(
      parseCreateJobInput({
        allow_api_usage: true,
        scenes: [{ prompt: "   ", duration_seconds: 5 }],
      }),
    ).toEqual({ ok: false, error: "invalid_scene_prompt" });

    expect(
      parseCreateJobInput({
        allow_api_usage: true,
        scenes: [{ prompt: "scene", duration_seconds: 11 }],
      }),
    ).toEqual({ ok: false, error: "invalid_scene_duration" });
  });

  it("maps only the supported aspect ratios to bounded output dimensions", () => {
    expect(dimensionsForAspectRatio("16:9")).toEqual({ width: 1280, height: 720 });
    expect(dimensionsForAspectRatio("9:16")).toEqual({ width: 720, height: 1280 });
    expect(dimensionsForAspectRatio("1:1")).toEqual({ width: 1024, height: 1024 });
  });
});