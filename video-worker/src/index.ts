import type { CreateJobInput } from "./contracts";
import { parseCreateJobInput } from "./contracts";
import { VideoScheduler } from "./scheduler";

interface Env {
  SCHEDULER: DurableObjectNamespace<VideoScheduler>;
  ASSETS: R2Bucket;
  ZSKY_API_KEY: string;
  WORKER_API_TOKEN: string;
}

function constantTimeEqual(left: string, right: string): boolean {
  const encoder = new TextEncoder();
  const a = encoder.encode(left);
  const b = encoder.encode(right);
  let difference = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    difference |= (a[index] ?? 0) ^ (b[index] ?? 0);
  }
  return difference === 0;
}

function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function readBoundedJson(request: Request): Promise<unknown> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > 65_536) throw new Error("request_too_large");
  if (!request.body) throw new Error("invalid_json");

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > 65_536) {
      await reader.cancel();
      throw new Error("request_too_large");
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error("invalid_json");
  }
}

function isAuthorized(request: Request, token: string): boolean {
  const authorization = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(authorization);
  return Boolean(match && token && constantTimeEqual(match[1], token));
}

function isCreateInput(value: unknown): value is CreateJobInput {
  return parseCreateJobInput(value).ok;
}

export { VideoScheduler };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return json({
        ok: true,
        service: "farasoo-video-worker",
        generation_configured: Boolean(env.ZSKY_API_KEY),
        asset_storage_configured: Boolean(env.ASSETS),
      });
    }

    if (!env.WORKER_API_TOKEN) {
      return json({ error: "worker_auth_not_configured" }, 503);
    }
    if (!isAuthorized(request, env.WORKER_API_TOKEN)) {
      return json({ error: "unauthorized" }, 401);
    }

    const scheduler = env.SCHEDULER.getByName("zsky-account");

    if (request.method === "POST" && url.pathname === "/v1/jobs") {
      if (!env.ZSKY_API_KEY) {
        return json({ error: "zsky_api_key_not_configured" }, 503);
      }
      let body: unknown;
      try {
        body = await readBoundedJson(request);
      } catch (error) {
        return json(
          { error: error instanceof Error ? error.message : "invalid_request" },
          400,
        );
      }
      const parsed = parseCreateJobInput(body);
      if (!parsed.ok) return json({ error: parsed.error }, 400);
      const job = await scheduler.enqueue(parsed.value);
      return json(job, 202);
    }

    if (request.method === "GET" && url.pathname === "/v1/jobs") {
      return json({ jobs: await scheduler.listJobs(20) });
    }

    const assetMatch = /^\/v1\/jobs\/([^/]+)\/assets\/(\d+)$/.exec(url.pathname);
    if (request.method === "GET" && assetMatch) {
      const jobId = decodeURIComponent(assetMatch[1]);
      const sceneIndex = Number(assetMatch[2]);
      if (!Number.isSafeInteger(sceneIndex) || sceneIndex < 0) {
        return json({ error: "invalid_scene_index" }, 400);
      }
      const asset = await scheduler.getAsset(jobId, sceneIndex);
      if (!asset) return json({ error: "asset_not_found" }, 404);
      return new Response(asset.body, {
        headers: {
          "Content-Type": asset.httpMetadata?.contentType ?? "video/mp4",
          "Cache-Control": "private, no-store",
          "Content-Length": String(asset.size),
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const actionMatch = /^\/v1\/jobs\/([^/]+)\/(resume|reconcile)$/.exec(url.pathname);
    if (request.method === "POST" && actionMatch) {
      const jobId = decodeURIComponent(actionMatch[1]);
      if (actionMatch[2] === "resume") {
        try {
          const job = await scheduler.resume(jobId);
          return job ? json(job) : json({ error: "job_not_found" }, 404);
        } catch (error) {
          return json(
            { error: error instanceof Error ? error.message : "resume_failed" },
            409,
          );
        }
      }

      let body: unknown;
      try {
        body = await readBoundedJson(request);
      } catch (error) {
        return json(
          { error: error instanceof Error ? error.message : "invalid_request" },
          400,
        );
      }
      const providerJobId =
        body && typeof body === "object" && "provider_job_id" in body
          ? (body as { provider_job_id?: unknown }).provider_job_id
          : undefined;
      if (typeof providerJobId !== "string" || !providerJobId.trim()) {
        return json({ error: "provider_job_id_required" }, 400);
      }
      try {
        const job = await scheduler.reconcile(jobId, providerJobId.trim());
        return job ? json(job) : json({ error: "job_not_found" }, 404);
      } catch (error) {
        return json(
          { error: error instanceof Error ? error.message : "reconciliation_failed" },
          409,
        );
      }
    }

    const jobMatch = /^\/v1\/jobs\/([^/]+)$/.exec(url.pathname);
    if (request.method === "GET" && jobMatch) {
      const job = await scheduler.getJob(decodeURIComponent(jobMatch[1]));
      return job ? json(job) : json({ error: "job_not_found" }, 404);
    }

    return json({ error: "not_found" }, 404);
  },
};