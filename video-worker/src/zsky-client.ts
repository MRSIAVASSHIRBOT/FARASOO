const ZSKY_API_BASE = "https://zsky.ai/api";
const USER_AGENT = "FARASOO-Video-Worker/1.0";

export interface ZskyVideoRequest {
  prompt: string;
  duration: number;
  width: number;
  height: number;
}

export interface ZskyJobState {
  job_id: string;
  kind?: string;
  status: string;
  result_url?: string;
  error?: string;
}

export class ZskyApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly ambiguous: boolean,
  ) {
    super(message);
    this.name = "ZskyApiError";
  }
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ZskyApiError(
      "zsky_returned_invalid_json",
      response.status,
      response.ok || response.status >= 500,
    );
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new ZskyApiError(
      "zsky_returned_invalid_payload",
      response.status,
      response.ok || response.status >= 500,
    );
  }
  return payload as Record<string, unknown>;
}

function requestHeaders(apiKey: string): Headers {
  return new Headers({
    "X-API-Key": apiKey,
    "User-Agent": USER_AGENT,
    "Content-Type": "application/json",
  });
}

export async function submitZskyVideo(
  apiKey: string,
  input: ZskyVideoRequest,
  fetcher: typeof fetch = fetch,
): Promise<{ job_id: string }> {
  let response: Response;
  try {
    response = await fetcher(`${ZSKY_API_BASE}/v1/videos/generate`, {
      method: "POST",
      headers: requestHeaders(apiKey),
      body: JSON.stringify({
        prompt: input.prompt,
        duration: input.duration,
        width: input.width,
        height: input.height,
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new ZskyApiError("zsky_submission_result_unknown", null, true);
  }

  if (!response.ok) {
    throw new ZskyApiError(
      `zsky_submission_rejected_http_${response.status}`,
      response.status,
      response.status === 408 || response.status >= 500,
    );
  }

  const payload = await readJson(response);
  if (typeof payload.job_id !== "string" || !payload.job_id.trim()) {
    throw new ZskyApiError("zsky_job_id_missing_after_submission", response.status, true);
  }
  return { job_id: payload.job_id };
}

export async function getZskyJob(
  apiKey: string,
  jobId: string,
  fetcher: typeof fetch = fetch,
): Promise<ZskyJobState> {
  let response: Response;
  try {
    response = await fetcher(
      `${ZSKY_API_BASE}/v1/jobs/${encodeURIComponent(jobId)}`,
      {
        method: "GET",
        headers: requestHeaders(apiKey),
        signal: AbortSignal.timeout(20_000),
      },
    );
  } catch {
    throw new ZskyApiError("zsky_poll_request_failed", null, false);
  }

  if (!response.ok) {
    throw new ZskyApiError(
      `zsky_poll_http_${response.status}`,
      response.status,
      false,
    );
  }

  const payload = await readJson(response);
  if (
    typeof payload.job_id !== "string" ||
    typeof payload.status !== "string"
  ) {
    throw new ZskyApiError("zsky_poll_payload_invalid", response.status, false);
  }

  const resultUrl =
    typeof payload.result_url === "string" ? payload.result_url : undefined;
  if (resultUrl && !isTrustedResultUrl(resultUrl)) {
    throw new ZskyApiError("zsky_result_url_rejected", response.status, false);
  }

  return {
    job_id: payload.job_id,
    kind: typeof payload.kind === "string" ? payload.kind : undefined,
    status: payload.status,
    result_url: resultUrl,
    error: typeof payload.error === "string" ? payload.error.slice(0, 300) : undefined,
  };
}

export function isTrustedResultUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.endsWith(".r2.cloudflarestorage.com")
    );
  } catch {
    return false;
  }
}