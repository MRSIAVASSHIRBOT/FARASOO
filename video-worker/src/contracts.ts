export const MAX_SCENES = 10;
export const MAX_PROMPT_LENGTH = 5_000;

export type AspectRatio = "16:9" | "9:16" | "1:1";

export interface SceneInput {
  prompt: string;
  duration_seconds: number;
}

export interface CreateJobInput {
  title: string;
  aspect_ratio: AspectRatio;
  scenes: SceneInput[];
}

export type JobStatus =
  | "queued"
  | "running"
  | "submission_unknown"
  | "polling_paused"
  | "asset_storage_failed"
  | "ready_for_assembly"
  | "failed"
  | "blocked";

export interface SceneAsset {
  scene_index: number;
  object_key: string;
  provider_job_id: string;
  completed_at: number;
}

export interface VideoJobView {
  id: string;
  title: string;
  status: JobStatus;
  aspect_ratio: AspectRatio;
  scenes: SceneInput[];
  scene_index: number;
  progress_percent: number;
  results: SceneAsset[];
  error: string | null;
  created_at: number;
  updated_at: number;
}

export type ParseJobResult =
  | { ok: true; value: CreateJobInput }
  | { ok: false; error: string };

export function dimensionsForAspectRatio(aspectRatio: AspectRatio): {
  width: number;
  height: number;
} {
  switch (aspectRatio) {
    case "16:9":
      return { width: 1280, height: 720 };
    case "9:16":
      return { width: 720, height: 1280 };
    case "1:1":
      return { width: 1024, height: 1024 };
  }
}

export function parseCreateJobInput(value: unknown): ParseJobResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "body_must_be_an_object" };
  }

  const body = value as Record<string, unknown>;
  if (body.allow_api_usage !== true) {
    return { ok: false, error: "explicit_api_usage_confirmation_required" };
  }

  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 120)
      : "FARASOO video";

  const aspectRatio = body.aspect_ratio ?? "16:9";
  if (
    aspectRatio !== "16:9" &&
    aspectRatio !== "9:16" &&
    aspectRatio !== "1:1"
  ) {
    return { ok: false, error: "unsupported_aspect_ratio" };
  }

  if (!Array.isArray(body.scenes) || body.scenes.length < 1) {
    return { ok: false, error: "at_least_one_scene_required" };
  }
  if (body.scenes.length > MAX_SCENES) {
    return { ok: false, error: "too_many_scenes" };
  }

  const scenes: SceneInput[] = [];
  for (const rawScene of body.scenes) {
    if (!rawScene || typeof rawScene !== "object" || Array.isArray(rawScene)) {
      return { ok: false, error: "invalid_scene" };
    }
    const scene = rawScene as Record<string, unknown>;
    if (
      typeof scene.prompt !== "string" ||
      !scene.prompt.trim() ||
      scene.prompt.length > MAX_PROMPT_LENGTH
    ) {
      return { ok: false, error: "invalid_scene_prompt" };
    }
    const duration = scene.duration_seconds ?? 5;
    if (
      typeof duration !== "number" ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 10
    ) {
      return { ok: false, error: "invalid_scene_duration" };
    }
    scenes.push({
      prompt: scene.prompt.trim(),
      duration_seconds: duration,
    });
  }

  return {
    ok: true,
    value: {
      title,
      aspect_ratio: aspectRatio,
      scenes,
    },
  };
}