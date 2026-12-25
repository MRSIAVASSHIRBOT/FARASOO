# FARASOO Video Worker

A separate Cloudflare Worker that accepts a storyboard, serializes all ZSky generation for one account, stores each completed scene in a private R2 bucket, and exposes job progress and private asset retrieval.

## Current boundary

- This service is separate from the public FARASOO site Worker.
- It uses Cloudflare Durable Objects with SQLite-backed state and alarms. The account-wide scheduler is a single named object, so only one provider generation is submitted at a time.
- ZSky generation uses the developer REST API, not the free ChatGPT connector session. A server-side `ZSKY_API_KEY` is required.
- Every new job must include `allow_api_usage: true`. This is an explicit per-job acknowledgement because developer API usage may consume prepaid credit or paid allowance.
- `ZSKY_API_KEY` and `WORKER_API_TOKEN` must be configured as Worker secrets. Never commit either value.
- Generated MP4 scenes are copied from the provider's expiring signed URL into the private `farasoo-video-assets` R2 bucket.
- A completed job is marked `ready_for_assembly`; it is not a rendered final film. Editing, narration mixing, transitions, subtitles and final export remain a separate assembly stage.
- This Worker never publishes to Telegram. Telegram publication remains exclusive to DANIK and requires a separate explicit publishing request.

## API

All routes except `GET /health` require `Authorization: Bearer <WORKER_API_TOKEN>`.

- `POST /v1/jobs` — enqueue a storyboard with 1–10 scenes.
- `GET /v1/jobs` — list the 20 most recent jobs.
- `GET /v1/jobs/:id` — inspect progress and scene asset keys.
- `GET /v1/jobs/:id/assets/:sceneIndex` — stream a private scene from R2.
- `POST /v1/jobs/:id/resume` — resume a paused poll or asset-storage operation.
- `POST /v1/jobs/:id/reconcile` — attach a provider job ID after an ambiguous submission.

Example request:

```json
{
  "title": "AI independence",
  "aspect_ratio": "16:9",
  "allow_api_usage": true,
  "scenes": [
    { "prompt": "A researcher enters a question into an AI interface.", "duration_seconds": 5 },
    { "prompt": "The system organizes evidence in a cinematic laboratory.", "duration_seconds": 5 }
  ]
}
```

Supported aspect ratios are `16:9`, `9:16`, and `1:1`. Each prompt is limited to 5,000 characters; each scene duration is 1–10 seconds.

## Failure and duplicate protection

- Before a generation POST, the scheduler persists the `submitting` phase.
- If the POST response is ambiguous (network timeout, server error, malformed success response, or interrupted execution), the job enters `submission_unknown`. It is never automatically submitted again, and the account queue pauses until an operator reconciles the provider job ID.
- Polling is a safe GET and uses bounded exponential backoff. After repeated failures it enters `polling_paused`; use the resume endpoint after the provider is reachable.
- Asset downloads are retried a bounded number of times. A job that exhausts those attempts enters `asset_storage_failed` and can be resumed while the provider's signed URL remains valid.
- Provider failure or safety block terminates the video job and advances the account queue.

## Local development and checks

From the repository root:

```bash
npm run video:check
```

From this directory:

```bash
npm run dev
npm run check
```

The worker is not deployed by the main FARASOO site's deployment command.

## Activation prerequisites

The following are intentionally not performed by this code change:

1. Enable R2 for the Cloudflare account and create the named private bucket.
2. Configure the `ZSKY_API_KEY` secret using an account-owner-approved developer API plan and spending controls.
3. Configure a high-entropy `WORKER_API_TOKEN` secret and keep it in the authorized caller's secret store.
4. Deploy this Worker only after reviewing the R2 and API usage implications.

The connected ZSky ChatGPT tool currently reports a Free website plan. That connector allowance does not grant the Worker a REST API key or developer API allowance. Do not assume the Worker can use the connector's free generation quota.