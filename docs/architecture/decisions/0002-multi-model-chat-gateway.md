# ADR-0002: Multi-model chat gateway boundary

- **Status:** Proposed; isolated Chat Gateway, Guest-session, D1 quota, HTTP-boundary, and fail-closed resource-route foundations exist on this feature branch. Runtime gates remain off by default; no Provider is configured and nothing is deployed.
- **Decision date:** 2026-12-23
- **Scope:** Text-only multi-model chat for the FARASOO platform.
- **Target runtime:** The existing React Router application and Cloudflare Worker.
- **Related decisions:** [ADR-0001 — Authentication and identity foundation](./0001-authentication-provider.md).

## Context

FARASOO is already a modular full-stack application on Cloudflare Workers, with a D1-backed data layer and a defined preference for a modular monolith before introducing independently deployed services.

The repository also contains an older imported `MR_SIAVASH_AI` sub-application and its own Cloudflare Gateway source. That older Gateway serves a different product boundary: a knowledge-grounded website assistant, support workflows, and a narrowly scoped public-query relay. Its code and deployment are not the public multi-model chat service for the current FARASOO application.

The central ecosystem project, KHERADVAR (the current GitHub repository for the HUB runtime), already contains private owner-authenticated provider abstractions and local Ollama/Kimi adapters. Those capabilities are not a public guest API. Its model routes require HUB authentication, and its provider request/response contract is not the conversation/streaming contract required by FARASOO chat.

The active FARASOO Worker does not currently have a verified public multi-provider chat route or a verified provider binding. A separate legacy Worker has a Workers AI binding, but that does not make the binding available to FARASOO's main Worker. Existing source files, a model catalog, a preview, or a successful deployment in another Worker must not be presented as a live FARASOO chat capability.

## Decision

### 1. Keep the first Gateway inside the existing FARASOO Worker

Implement Chat Gateway as a separately testable application module within the existing FARASOO Worker. It owns the public chat API boundary, model catalog filtering, provider dispatch, quotas, usage metadata, streaming translation, and sanitized provider errors.

Do not create a new public Worker, service binding, database, or independently deployed microservice in the first implementation. This preserves the current modular-monolith architecture and avoids duplicating deployment, identity, observability, and data infrastructure before measured scale or security isolation requires it.

Keep module boundaries explicit so a later extraction to a dedicated Worker remains possible without changing the public Chat API contract. Extraction requires evidence of a concrete isolation, scaling, deployment, or operational need and a separate reviewed migration plan.

### 1.1 Route registration and fail-closed state

The versioned resource routes are registered in `app/routes.ts`. Guest-session creation requires the separate `CHAT_GUEST_SESSIONS_ENABLED=true` runtime flag; model listing requires `CHAT_API_ENABLED=true`. Neither flag is set in the current Worker configuration. The completion route returns a sanitized `503 gateway_not_configured` even if the catalogue flag is enabled, because there is no approved Provider, quota policy, or production-ready execution path. These source routes are not a release authorization.

The HTTP boundary requires an exact same-origin `Origin` header for state-changing requests, rejects contradictory Fetch Metadata, and standardizes no-store responses and request IDs. These controls still require full Preview integration and security testing before any runtime flag is enabled.

### 2. Establish a dedicated Chat domain boundary

The Chat module is independent from:
- the existing editorial/Academy routes and repositories;
- the imported legacy `apps/mr-siavash-ai` Gateway and its D1 database;
- HUB's private owner APIs, provider settings, memory, tasks, approvals, and tools;
- Telegram/DANIK message delivery and device-local/SIA operations.

Do not import the legacy Gateway's `index.js` or assistant-provider module into the root Worker. Reuse concepts and reviewed security patterns only where the contracts are compatible. Do not share databases or copy provider credentials between projects.

### 3. Treat the public Gateway as a provider-neutral control plane

The public Gateway accepts only a stable internal model ID. It resolves that ID through a server-owned model registry and dispatches through a typed provider adapter. Provider URLs, credentials, account identifiers, model names, and request parameters are never caller-controlled.

A provider adapter must:
- implement the versioned normalized text-chat request/response contract;
- declare text and streaming capabilities;
- enforce input/output bounds and a finite timeout;
- normalize provider errors and token usage;
- avoid logging prompts, responses, raw upstream bodies, or credentials;
- support cancellation where the underlying provider permits it;
- report usage as provider-reported or estimated, never fabricate exact usage.

The model registry is the authority for which models are exposed to guests, which are available, what capabilities they support, and which execution mode they use. Do not probe all providers on every catalog request.

### 4. Do not silently change the selected model

The user selects a specific model. The Gateway either dispatches to that model or returns a stable, sanitized error. It must not silently route the prompt to a different provider or model. The UI may offer another model after showing the failure, but the user makes that choice.

The existing knowledge-grounded assistant fallback in the legacy Gateway is not a suitable fallback for a general multi-model conversation and must not be copied into this contract.

### 5. Keep provider credentials server-side

Cloud model credentials are configured only in the server-side secret store for the FARASOO runtime. They must never be embedded in the browser bundle, HTML, query strings, localStorage, IndexedDB, service-worker caches, logs, or analytics.

The first version is not a browser BYOK vault. It does not accept a provider API key from the visitor. Any future user-managed credential feature requires a separate threat model, consent flow, storage design, provider eligibility review, and explicit decision.

A cloud-provider adapter is not selected by this ADR. The initial provider set must be chosen by a documented evaluation of API compatibility, privacy/data handling, availability, cost controls, terms, operational support, and eligibility for the intended audience (including applicable age and guardian requirements). Do not expose a provider to an audience it is not permitted to serve. Existing provider bindings in other Workers do not count as an approved FARASOO integration.

### 6. Preserve Guest-first use and defer cloud accounts

The base chat experience must work without public account registration. Guest conversations are client-owned and stored locally only when the user explicitly saves them. The Cloud Gateway is stateless with respect to conversation history: it receives the bounded message list for one generation request and does not persist the transcript.

A short-lived, opaque first-party guest session may be used for abuse controls and quota enforcement. It must not become a cross-site identifier or a behavioral analytics ID. Store only a one-way digest or equivalent non-reversible reference where server-side state is required, with a documented expiry.

Account-backed cloud history and cross-device sync are a later, optional capability. They must use the authentication/session boundary in ADR-0001 after all its launch gates pass. Do not enable public registration or cloud sync as a prerequisite for guest chat.

### 7. Separate Cloud and Local execution

Cloud generation uses the public Chat Gateway and a server-side provider adapter.

Local generation is a separate client execution adapter. The browser must not send a request to an arbitrary user-supplied LAN address, and the public Gateway must not attempt to connect to a visitor's localhost or private network. A future local mode requires an explicit, user-initiated, paired local bridge with origin checks, narrow scopes, short-lived credentials, revocation, replay protection, bounded payloads, and negative security tests.

The common Chat UI may expose a Local option only after the local adapter reports a valid, user-authorized connection. A Local request must remain local and must not silently fall back to Cloud. The initial Gateway implementation may ship Cloud before Local Bridge acceptance; this is a staged delivery decision, not a change to the product's Local + Cloud direction.

### 8. Keep the first release text-only

In scope:
- text messages with user and assistant roles;
- explicit model selection;
- JSON and Server-Sent Events responses;
- bounded multi-turn context supplied by the client;
- Guest mode and short-lived abuse controls;
- model catalog and capability metadata;
- quota checks and privacy-minimized usage accounting;
- local conversation history in the browser.

Out of scope:
- image, audio, video, file, and document input;
- image/video/music generation;
- tool/function calling and autonomous agents;
- direct HUB memory, task, approval, or tool access;
- public account registration, billing, payment, and subscription checkout;
- server-side transcript storage and automatic cloud sync;
- arbitrary user-defined provider endpoints or browser BYOK.

Model comparison may be implemented by the client as separate explicit requests to each chosen model. The UI must disclose that each request can consume quota and send the supplied conversation context to a different provider. A multi-provider fan-out endpoint is not part of v1.

### 9. Apply privacy, abuse, and cost controls before inference

The Gateway must validate the request and consent, resolve the selected model, enforce guest/session and provider quotas, and reserve the usage budget before making an upstream provider call.

The UI must identify the selected provider and explain that the submitted conversation context is sent to that provider before the first cloud request and whenever the provider changes. Do not claim that a provider does not retain or train on data unless current contractual evidence supports that exact claim.

#### Initial Guest-session and quota persistence decision

The first source implementation uses the existing root FARASOO D1 binding rather than creating a second database. Migration `0017_chat_guest_sessions_and_quota.sql` is applied only to the isolated `fraso-preview-db`; it has not been applied to Production. Migration `0018_chat_provider_quota_windows.sql` is source-only pending Preview validation. `cloudflare.config.ts` selects `FRASO_PREVIEW_D1_DATABASE_ID` when `isPreview` is true and never falls back to the Production database ID.

- Guest cookies contain a random 256-bit opaque token, use the `__Host-` prefix with Secure/HttpOnly/SameSite=Lax/Path=/, and have a configurable short lifetime. Only the SHA-256 digest is stored in D1.
- The per-Guest daily quota bucket is keyed by Guest-session digest and UTC date, shared across models, and tracks requests, input characters, and output tokens. It stores no prompts or responses.
- Migration 0018 adds a second window keyed by Provider ID and UTC date. It tracks aggregate requests, input characters, and output tokens across all Guest sessions using that Provider, so clearing a Guest cookie does not reset the shared Provider usage ceiling.
- One guarded reservation INSERT and SQL triggers check both windows atomically. Reservation transitions move both sets of counters from reserved to used or release them.
- Guest and Provider limits are injected server-side policy. They remain deliberately unset until a Provider is approved; this source foundation is not an active production quota policy.
- Token/request ceilings are not monetary spend caps. Provider-specific dollar budgets, rate-card calculations, and broader abuse-rate controls remain separate requirements. A Guest cookie is not a unique-person identity and can be reset; do not add persistent device fingerprinting as a workaround.

Do not use a read-then-write quota check. D1 must perform the quota predicate and reservation atomically in the guarded INSERT/trigger path. The source module remains disconnected from Worker routes until Preview validation and the remaining privacy, origin, and operational controls are complete.

Logs and usage records may contain only the minimum operational metadata: request ID, internal model/provider IDs, result category, duration, token counts and their source, quota outcome, and timestamps. Do not log message text, response text, API keys, raw provider error bodies, or a stable device fingerprint.

Exact pricing is not assumed. Cost calculation may be recorded only when the selected provider's current rate card and returned usage support it. If pricing or token counts are unavailable, mark the value unknown or estimated rather than inventing a charge.

### 10. Keep product economics separate from the API contract

The intended product model is free access with an optional paid tier later. This ADR does not authorize payment processing, a subscription provider, pricing, or a financial commitment. V1 must enforce configurable server-side quotas and must fail closed when a provider budget or quota cannot be reserved.

## Consequences

Positive:
- FARASOO gains a stable public multi-model API without exposing private HUB routes.
- The current modular-monolith deployment remains the first implementation target.
- Provider changes do not require changes to the Chat UI or conversation format.
- Guest usage and local-first history remain possible without public accounts.
- A later Local Bridge and optional cloud sync can be added behind explicit contracts.

Trade-offs:
- The initial cloud provider set remains undecided until evaluation is complete.
- Cloud chat is not available until the main FARASOO Worker has a reviewed provider adapter, server-side credentials, quotas, and Preview acceptance.
- Local mode requires a separate paired client bridge and is not delivered merely by adding an Ollama adapter to HUB.
- Conversation history is resent as bounded context for each generation; the UI must make this data flow clear.

## Implementation sequence

1. Finalize and review [Chat API Contract v1](../../specs/chat-api-v1.md).
2. Add a Chat module skeleton, typed model/provider interfaces, validation, and deterministic mock adapter.
3. Add model registry and policy/usage interfaces with no production credentials.
4. Evaluate candidate cloud providers and select an initial set; record the choice and data-processing disclosures.
5. Implement the first cloud adapter with server-side secrets and bounded timeouts.
6. Implement JSON and SSE response normalization, cancellation, safe errors, and usage reporting.
7. Guest-session and shared Provider D1 quota-reservation source foundations are present; exact limit policy, monetary spend caps, route wiring, and Preview acceptance remain outstanding.
8. Add Chat UI and local-only conversation history.
9. Add Local Bridge in a separately reviewed phase.
10. Add optional account sync only after ADR-0001 launch gates pass.

## Acceptance criteria

- The public model catalog exposes only allowlisted guest-accessible models.
- Every generation request names one internal model ID and is dispatched only to that model.
- Unknown, disabled, unavailable, over-quota, or unconfigured models fail with stable errors before unintended provider usage.
- Provider credentials never reach the browser or logs.
- Request size, message count, message length, output tokens, timeout, concurrency, and quota are bounded.
- Streaming events are normalized, ordered, and terminated with a documented success or error event.
- Client cancellation is propagated where supported; no hidden retry or provider fallback occurs.
- Guest transcripts are not stored by the server.
- No prompt, response, or raw provider error body appears in normal logs.
- Same-origin policy, cookie settings, CSRF/origin validation, and rate limits are tested.
- Cloud requests require explicit provider/data-processing disclosure.
- Local mode cannot contact arbitrary LAN hosts and cannot silently fall back to Cloud.
- CI, Preview integration tests, security tests, and rollback checks pass before production release.

## Non-goals of this ADR

This document does not implement routes, provision a provider, add secrets, apply D1 migrations, alter Cloudflare bindings, deploy a Worker, enable billing, or activate Local Bridge. Those actions require their own reviewed implementation and release gates.
