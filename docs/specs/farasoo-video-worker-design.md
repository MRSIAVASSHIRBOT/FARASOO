# FARASOO Video Worker — Design

## Intent

Provide a persistent, independently running video-generation service for FARASOO. A user submits a storyboard once; the service continues after the caller disconnects, generates scenes sequentially, preserves each scene, and exposes verifiable progress.

## Goals

- Run separately from the public FARASOO website Worker.
- Persist job and scene state across Worker eviction and restarts.
- Enforce one active ZSky generation per connected account.
- Submit scenes sequentially and poll without requiring an open ChatGPT turn.
- Never repeat an ambiguous generation POST automatically.
- Preserve completed MP4 scenes in private object storage.
- Expose authenticated job inspection, asset retrieval, pause recovery and provider-job reconciliation.
- Keep API credentials server-side and require explicit per-job API-usage acknowledgement.

## Non-goals

- No automatic Telegram publishing; DANIK remains the only Telegram publisher.
- No final film editing or FFmpeg rendering in this first service.
- No public user accounts, browser-facing UI or anonymous API.
- No automatic API key creation, billing changes, paid-plan activation or production deployment.

## Architecture

A dedicated Cloudflare Worker exposes a small authenticated HTTP API. A single SQLite-backed Durable Object named `zsky-account` owns the provider-wide queue and persistent job state. Durable Object alarms wake the scheduler to submit one scene, poll its provider job, copy a completed MP4 to a private R2 bucket, and then move to the next scene. R2 stores the binary assets; Durable Object SQLite stores job metadata and scene manifests.

The provider adapter calls the documented ZSky developer REST API. The ChatGPT ZSky connector is not callable from a Cloudflare Worker and its free website allowance is not interchangeable with developer API access.

## State machine

`queued → running/submitting → running/polling → running/downloading → running/submitting … → ready_for_assembly`

Terminal or operator states:

- `failed`: provider or validation failure.
- `blocked`: provider safety block.
- `submission_unknown`: generation POST may have been accepted but no provider job ID was durably recorded. Queue pauses; no automatic resubmission.
- `polling_paused`: bounded GET retries exhausted; operator can resume.
- `asset_storage_failed`: bounded R2 copy attempts exhausted; operator can resume while the signed URL is valid.

## Security and cost controls

- All job and asset routes require a bearer token.
- API key and bearer token are Worker secrets, never source constants.
- Request size, scene count, prompt length and duration are bounded.
- Provider result URLs must be HTTPS R2 object URLs before download; redirects are rejected.
- R2 assets remain private and are streamed only through authenticated routes.
- Each create request must carry `allow_api_usage: true`; no generation request is made without it.
- The service does not create/rotate API keys, enable pay-per-use, change caps or spend credits during deployment.

## Activation gates

The account's R2 feature is currently disabled. The connected ZSky ChatGPT connector reports the Free website plan; developer REST API access is separate and requires its own API key and paid/prepaid access. The service can be built and checked without activating either. Production use requires explicit account-owner approval for R2 activation, API plan/usage, secrets and deployment.

## Acceptance criteria

- Tests cover request validation, explicit API usage acknowledgement, provider request shape, and ambiguity classification.
- The scheduler uses persistent SQLite state and alarm-driven execution.
- Provider generation is strictly sequential for the account.
- Ambiguous POSTs are never automatically retried.
- Completed scene assets are written to private R2 before the next scene starts.
- A job reports `ready_for_assembly` only after every scene asset is stored.
- Main FARASOO Worker, public D1 content database and DANIK publishing are not modified by runtime behavior.