import { DurableObject } from "cloudflare:workers";
import {
  dimensionsForAspectRatio,
  type CreateJobInput,
  type JobStatus,
  type SceneAsset,
  type VideoJobView,
} from "./contracts";
import { getZskyJob, submitZskyVideo, ZskyApiError } from "./zsky-client";

interface Env {
  SCHEDULER: DurableObjectNamespace<VideoScheduler>;
  ASSETS: R2Bucket;
  ZSKY_API_KEY: string;
  WORKER_API_TOKEN: string;
}

interface JobRow {
  id: string;
  title: string;
  status: JobStatus;
  aspect_ratio: CreateJobInput["aspect_ratio"];
  scenes_json: string;
  scene_index: number;
  phase: "idle" | "submitting" | "polling" | "downloading";
  provider_job_id: string | null;
  provider_result_url: string | null;
  poll_attempts: number;
  storage_attempts: number;
  results_json: string;
  error: string | null;
  created_at: number;
  updated_at: number;
}

const MAX_POLL_FAILURES = 8;
const MAX_STORAGE_FAILURES = 3;
const MAX_ASSET_BYTES = 250 * 1024 * 1024;

function parseArray<T>(value: string): T[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function delayForAttempt(attempt: number): number {
  return Math.min(60_000, 2 ** Math.min(attempt, 6) * 1_000);
}

export class VideoScheduler extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS video_jobs (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          status TEXT NOT NULL,
          aspect_ratio TEXT NOT NULL,
          scenes_json TEXT NOT NULL,
          scene_index INTEGER NOT NULL DEFAULT 0,
          phase TEXT NOT NULL DEFAULT 'idle',
          provider_job_id TEXT,
          provider_result_url TEXT,
          poll_attempts INTEGER NOT NULL DEFAULT 0,
          storage_attempts INTEGER NOT NULL DEFAULT 0,
          results_json TEXT NOT NULL DEFAULT '[]',
          error TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);
      ctx.storage.sql.exec(
        "CREATE INDEX IF NOT EXISTS video_jobs_queue_idx ON video_jobs(status, created_at)",
      );
    });
  }

  private getRow(id: string): JobRow | null {
    return (
      this.ctx.storage.sql
        .exec<JobRow>("SELECT * FROM video_jobs WHERE id = ?", id)
        .toArray()[0] ?? null
    );
  }

  private getActiveRow(): JobRow | null {
    return (
      this.ctx.storage.sql
        .exec<JobRow>(
          "SELECT * FROM video_jobs WHERE status IN ('running', 'submission_unknown', 'polling_paused', 'asset_storage_failed') ORDER BY created_at LIMIT 1",
        )
        .toArray()[0] ?? null
    );
  }

  private getQueuedRow(): JobRow | null {
    return (
      this.ctx.storage.sql
        .exec<JobRow>(
          "SELECT * FROM video_jobs WHERE status = 'queued' ORDER BY created_at LIMIT 1",
        )
        .toArray()[0] ?? null
    );
  }

  private update(
    id: string,
    values: Partial<
      Pick<
        JobRow,
        | "status"
        | "scene_index"
        | "phase"
        | "provider_job_id"
        | "provider_result_url"
        | "poll_attempts"
        | "storage_attempts"
        | "results_json"
        | "error"
      >
    >,
  ): void {
    const current = this.getRow(id);
    if (!current) return;
    const next = { ...current, ...values, updated_at: Date.now() };
    this.ctx.storage.sql.exec(
      `UPDATE video_jobs SET
        status = ?, scene_index = ?, phase = ?, provider_job_id = ?,
        provider_result_url = ?, poll_attempts = ?, storage_attempts = ?,
        results_json = ?, error = ?, updated_at = ?
       WHERE id = ?`,
      next.status,
      next.scene_index,
      next.phase,
      next.provider_job_id,
      next.provider_result_url,
      next.poll_attempts,
      next.storage_attempts,
      next.results_json,
      next.error,
      next.updated_at,
      id,
    );
  }

  private async schedule(delayMs: number): Promise<void> {
    await this.ctx.storage.setAlarm(Date.now() + Math.max(1_000, delayMs));
  }

  private toView(row: JobRow): VideoJobView {
    const scenes = parseArray<CreateJobInput["scenes"][number]>(row.scenes_json);
    const results = parseArray<SceneAsset>(row.results_json);
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      aspect_ratio: row.aspect_ratio,
      scenes,
      scene_index: row.scene_index,
      progress_percent: Math.round((results.length / Math.max(scenes.length, 1)) * 100),
      results,
      error: row.error,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  async enqueue(input: CreateJobInput): Promise<VideoJobView> {
    const id = crypto.randomUUID();
    const now = Date.now();
    this.ctx.storage.sql.exec(
      `INSERT INTO video_jobs (
        id, title, status, aspect_ratio, scenes_json, scene_index, phase,
        provider_job_id, provider_result_url, poll_attempts, storage_attempts,
        results_json, error, created_at, updated_at
      ) VALUES (?, ?, 'queued', ?, ?, 0, 'idle', NULL, NULL, 0, 0, '[]', NULL, ?, ?)`,
      id,
      input.title,
      input.aspect_ratio,
      JSON.stringify(input.scenes),
      now,
      now,
    );
    await this.schedule(1_000);
    const row = this.getRow(id);
    if (!row) throw new Error("job_insert_failed");
    return this.toView(row);
  }

  async getJob(id: string): Promise<VideoJobView | null> {
    const row = this.getRow(id);
    return row ? this.toView(row) : null;
  }

  async listJobs(limit = 20): Promise<VideoJobView[]> {
    const boundedLimit = Math.max(1, Math.min(50, Math.floor(limit)));
    return this.ctx.storage.sql
      .exec<JobRow>(
        "SELECT * FROM video_jobs ORDER BY created_at DESC LIMIT ?",
        boundedLimit,
      )
      .toArray()
      .map((row) => this.toView(row));
  }

  async resume(id: string): Promise<VideoJobView | null> {
    const row = this.getRow(id);
    if (!row) return null;
    if (row.status === "polling_paused") {
      this.update(id, { status: "running", phase: "polling", poll_attempts: 0, error: null });
    } else if (row.status === "asset_storage_failed") {
      this.update(id, {
        status: "running",
        phase: "downloading",
        storage_attempts: 0,
        error: null,
      });
    } else {
      throw new Error("job_not_resumable");
    }
    await this.schedule(1_000);
    return this.getJob(id);
  }

  async reconcile(id: string, providerJobId: string): Promise<VideoJobView | null> {
    const row = this.getRow(id);
    if (!row) return null;
    if (row.status !== "submission_unknown") {
      throw new Error("job_not_awaiting_reconciliation");
    }
    const providerState = await getZskyJob(this.env.ZSKY_API_KEY, providerJobId);
    if (providerState.kind && providerState.kind !== "video") {
      throw new Error("provider_job_is_not_video");
    }
    this.update(id, {
      status: "running",
      phase: providerState.status === "completed" ? "downloading" : "polling",
      provider_job_id: providerJobId,
      provider_result_url: providerState.result_url ?? null,
      poll_attempts: 0,
      storage_attempts: 0,
      error: null,
    });
    await this.schedule(1_000);
    return this.getJob(id);
  }

  async getAsset(jobId: string, sceneIndex: number): Promise<R2ObjectBody | null> {
    const row = this.getRow(jobId);
    if (!row) return null;
    const asset = parseArray<SceneAsset>(row.results_json).find(
      (item) => item.scene_index === sceneIndex,
    );
    return asset ? this.env.ASSETS.get(asset.object_key) : null;
  }

  async alarm(): Promise<void> {
    let row = this.getActiveRow();

    if (
      row &&
      (row.status === "submission_unknown" ||
        row.status === "polling_paused" ||
        row.status === "asset_storage_failed")
    ) {
      return;
    }

    if (!row) {
      row = this.getQueuedRow();
      if (!row) return;
      this.update(row.id, {
        status: "running",
        phase: "submitting",
        error: null,
      });
      row = this.getRow(row.id);
      if (!row) return;
    }

    if (row.phase === "submitting") {
      // A previous execution may have stopped after persisting this phase.
      // Never repeat a generation POST whose outcome may be unknown.
      if (row.provider_job_id) {
        this.update(row.id, { phase: "polling" });
        await this.schedule(1_000);
      } else if (row.updated_at < Date.now() - 30_000) {
        this.update(row.id, {
          status: "submission_unknown",
          error: "submission_interrupted_before_provider_job_id_was_saved",
        });
      } else {
        await this.submitCurrentScene(row);
      }
      return;
    }

    if (row.phase === "polling") {
      await this.pollCurrentScene(row);
      return;
    }

    if (row.phase === "downloading") {
      await this.downloadCurrentScene(row);
      return;
    }

    const scenes = parseArray<CreateJobInput["scenes"][number]>(row.scenes_json);
    if (row.scene_index >= scenes.length) {
      this.update(row.id, { status: "ready_for_assembly", phase: "idle" });
      await this.schedule(1_000);
      return;
    }

    this.update(row.id, { phase: "submitting" });
    const refreshed = this.getRow(row.id);
    if (refreshed) await this.submitCurrentScene(refreshed);
  }

  private async submitCurrentScene(row: JobRow): Promise<void> {
    const scenes = parseArray<CreateJobInput["scenes"][number]>(row.scenes_json);
    const scene = scenes[row.scene_index];
    if (!scene) {
      this.update(row.id, { status: "failed", phase: "idle", error: "scene_missing" });
      await this.schedule(1_000);
      return;
    }

    const dimensions = dimensionsForAspectRatio(row.aspect_ratio);
    try {
      const submitted = await submitZskyVideo(this.env.ZSKY_API_KEY, {
        prompt: scene.prompt,
        duration: scene.duration_seconds,
        ...dimensions,
      });
      this.update(row.id, {
        status: "running",
        phase: "polling",
        provider_job_id: submitted.job_id,
        provider_result_url: null,
        poll_attempts: 0,
        error: null,
      });
      await this.schedule(10_000);
    } catch (error) {
      if (error instanceof ZskyApiError && !error.ambiguous) {
        this.update(row.id, {
          status: "failed",
          phase: "idle",
          error: error.message,
        });
        await this.schedule(1_000);
        return;
      }
      this.update(row.id, {
        status: "submission_unknown",
        phase: "submitting",
        error: error instanceof Error ? error.message : "zsky_submission_unknown",
      });
    }
  }

  private async pollCurrentScene(row: JobRow): Promise<void> {
    if (!row.provider_job_id) {
      this.update(row.id, {
        status: "submission_unknown",
        error: "provider_job_id_missing",
      });
      return;
    }

    try {
      const state = await getZskyJob(this.env.ZSKY_API_KEY, row.provider_job_id);
      if (state.status === "queued" || state.status === "generating" || state.status === "running") {
        this.update(row.id, { poll_attempts: 0 });
        await this.schedule(10_000);
        return;
      }
      if (state.status === "completed" && state.result_url) {
        this.update(row.id, {
          phase: "downloading",
          provider_result_url: state.result_url,
          storage_attempts: 0,
          error: null,
        });
        await this.schedule(1_000);
        return;
      }
      if (state.status === "blocked" || state.status === "failed") {
        this.update(row.id, {
          status: state.status === "blocked" ? "blocked" : "failed",
          phase: "idle",
          error: state.error ?? `zsky_job_${state.status}`,
        });
        await this.schedule(1_000);
        return;
      }
      throw new ZskyApiError("zsky_job_status_unrecognized", null, false);
    } catch (error) {
      const attempts = row.poll_attempts + 1;
      if (attempts >= MAX_POLL_FAILURES) {
        this.update(row.id, {
          status: "polling_paused",
          poll_attempts: attempts,
          error: error instanceof Error ? error.message : "zsky_poll_failed",
        });
        return;
      }
      this.update(row.id, {
        poll_attempts: attempts,
        error: error instanceof Error ? error.message : "zsky_poll_failed",
      });
      await this.schedule(delayForAttempt(attempts));
    }
  }

  private async downloadCurrentScene(row: JobRow): Promise<void> {
    if (!row.provider_result_url) {
      this.update(row.id, {
        status: "asset_storage_failed",
        error: "provider_result_url_missing",
      });
      return;
    }

    try {
      const response = await fetch(row.provider_result_url, {
        method: "GET",
        redirect: "error",
        signal: AbortSignal.timeout(120_000),
      });
      if (!response.ok || !response.body) {
        throw new Error(`asset_download_http_${response.status}`);
      }
      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().startsWith("video/")) {
        throw new Error("asset_content_type_rejected");
      }
      const contentLength = Number(response.headers.get("content-length") ?? 0);
      if (contentLength > MAX_ASSET_BYTES) {
        throw new Error("asset_exceeds_size_limit");
      }

      const objectKey = `jobs/${row.id}/scenes/${String(row.scene_index + 1).padStart(2, "0")}.mp4`;
      await this.env.ASSETS.put(objectKey, response.body, {
        httpMetadata: { contentType: "video/mp4" },
        customMetadata: {
          jobId: row.id,
          sceneIndex: String(row.scene_index),
          providerJobId: row.provider_job_id ?? "",
        },
      });

      const results = parseArray<SceneAsset>(row.results_json);
      results.push({
        scene_index: row.scene_index,
        object_key: objectKey,
        provider_job_id: row.provider_job_id ?? "",
        completed_at: Date.now(),
      });
      const nextSceneIndex = row.scene_index + 1;
      const finished =
        nextSceneIndex >= parseArray<CreateJobInput["scenes"][number]>(row.scenes_json).length;
      this.update(row.id, {
        status: finished ? "ready_for_assembly" : "running",
        phase: finished ? "idle" : "submitting",
        scene_index: nextSceneIndex,
        provider_job_id: null,
        provider_result_url: null,
        poll_attempts: 0,
        storage_attempts: 0,
        results_json: JSON.stringify(results),
        error: null,
      });
      await this.schedule(1_000);
    } catch (error) {
      const attempts = row.storage_attempts + 1;
      this.update(row.id, {
        status: attempts >= MAX_STORAGE_FAILURES ? "asset_storage_failed" : "running",
        phase: "downloading",
        storage_attempts: attempts,
        error: error instanceof Error ? error.message : "asset_storage_failed",
      });
      if (attempts < MAX_STORAGE_FAILURES) {
        await this.schedule(delayForAttempt(attempts));
      }
    }
  }
}