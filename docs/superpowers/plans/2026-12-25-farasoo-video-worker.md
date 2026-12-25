# FARASOO Video Worker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an independently deployable Cloudflare Worker that serializes ZSky video generation, persists state and stores completed scene assets privately.

**Architecture:** A dedicated Worker exposes authenticated job APIs. A single SQLite-backed Durable Object owns the queue and uses alarms to submit, poll, store and advance scenes sequentially. R2 stores MP4 assets; the existing public site Worker and its D1 database remain untouched.

**Tech Stack:** TypeScript, Cloudflare Workers, Durable Objects SQLite storage/alarms, R2, Vitest, ZSky developer REST API.

**Spec:** `docs/specs/farasoo-video-worker-design.md`

## Global Constraints

- Do not edit or deploy the public `mr-siavash-www-ai` Worker.
- Do not bind the video service to `fraso-production-db` or `fraso-preview-db`.
- Do not create or configure secrets, activate R2, enable paid API access, change spending caps, or deploy to production without separate account-owner approval.
- One account-wide ZSky generation may be active at a time.
- Never automatically retry an ambiguous video-generation POST.
- Telegram publishing remains exclusive to DANIK and is out of scope.

## Review Focus

- Provider accepts a POST but the response is lost: preserve an unknown state and block duplicate submission.
- A signed asset URL expires during a storage failure: expose storage failure and do not claim asset preservation.
- A provider returns an unexpected host or redirect: reject the download.
- Two jobs are enqueued close together: serialize through the same named Durable Object.
- A malformed or oversized request arrives: reject before queue insertion.

---

### Task 1: Provider contract and validation

**Files:**
- Create: `video-worker/src/contracts.ts`
- Create: `video-worker/src/zsky-client.ts`
- Test: `video-worker/tests/contracts.test.ts`
- Test: `video-worker/tests/zsky-client.test.ts`

**Interfaces:**
- Produces `parseCreateJobInput(value: unknown)`, `dimensionsForAspectRatio()`, `submitZskyVideo()`, `getZskyJob()`, and `ZskyApiError`.

- [ ] Write tests for valid and invalid storyboard input, explicit API-usage confirmation, API request headers/body, and ambiguous vs rejected submission errors.
- [ ] Run `npm --prefix video-worker run test`; expected initial failure until the provider contract is implemented.
- [ ] Implement the validation and ZSky REST adapter.
- [ ] Re-run the provider tests and the root typecheck.

### Task 2: Persistent sequential scheduler and API

**Files:**
- Create: `video-worker/src/scheduler.ts`
- Create: `video-worker/src/index.ts`
- Create: `video-worker/cloudflare.config.ts`
- Create: `video-worker/vite.config.ts`
- Create: `video-worker/vitest.config.ts`
- Create: `video-worker/package.json`
- Modify: root `package.json`, `tsconfig.json`
- Test: `video-worker/tests/*`

**Interfaces:**
- Produces `VideoScheduler.enqueue/getJob/listJobs/resume/reconcile/getAsset`.
- HTTP endpoints: `POST /v1/jobs`, `GET /v1/jobs`, `GET /v1/jobs/:id`, `GET /v1/jobs/:id/assets/:sceneIndex`, `POST /v1/jobs/:id/resume`, and `POST /v1/jobs/:id/reconcile`.

- [ ] Implement SQLite schema initialization and persistent queue ordering.
- [ ] Implement alarm-driven submission, polling, bounded retries and R2 asset storage.
- [ ] Implement bearer-authenticated API and bounded JSON parsing.
- [ ] Add a separate `video:check` command to the repository's quality gate.
- [ ] Run the worker build and tests through `npm run video:check`.

### Task 3: Operational documentation and handoff

**Files:**
- Create: `video-worker/README.md`
- Create: `docs/specs/farasoo-video-worker-design.md`
- Create: this plan.

- [ ] Document endpoints, state transitions, recovery semantics and activation prerequisites.
- [ ] Verify no site deployment, D1 migration, R2 activation, secret creation, billing change or Telegram publishing occurred.
- [ ] Review the full branch and report CI evidence and remaining activation gates.
