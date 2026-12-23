# FARASOO Chat API Contract v1

- **Status:** Draft contract; route handlers are registered on the feature branch but fail closed by default. Guest-session and model-catalogue routes have separate opt-in runtime gates; completion remains unavailable until an approved Provider and quota policy are wired. Migrations `0017` and `0018` have been applied and exercised on the isolated `fraso-preview-db` only. Neither has been applied to Production. No route is enabled in the current Worker configuration.
- **Version:** `1.0`
- **Date:** 2026-12-23
- **Product scope:** Text-only multi-model chat.
- **Related decision:** [ADR-0002 — Multi-model chat gateway boundary](../architecture/decisions/0002-multi-model-chat-gateway.md).

This document defines the first public API boundary for FARASOO Chat. Isolated source modules now implement validation, Guest-session, D1 quota, and HTTP-boundary foundations. Versioned resource-route handlers are registered in `app/routes.ts`, but remain fail-closed by default: no current Worker configuration sets their opt-in flags, no Provider is approved/configured, and no Local Bridge is deployed.

## 1. Contract principles

1. The browser selects one stable internal `model_id`; it never selects an upstream URL or sends a provider credential.
2. The Gateway resolves the model through a server-owned registry and uses exactly that model. It never silently switches provider or model.
3. Each request is stateless with respect to conversation storage. The client sends a bounded message history; the server does not persist the transcript.
4. Cloud processing requires an explicit provider disclosure and consent signal.
5. The public API is text-only. No files, images, audio, video, tools, function calls, or autonomous actions are accepted in v1.
6. The Guest experience does not require public account registration.
7. Local inference uses a separate client adapter and is not proxied through this Cloud API.
8. All responses are non-cacheable and all errors use stable, sanitized codes.

## 2. Base path and transport

Base path:

`/api/chat/v1`

All routes are same-origin HTTPS routes on the existing FARASOO application Worker. The first implementation remains a module inside the existing Worker; this contract does not create a second public Worker.

Requests and non-streaming responses use `application/json; charset=utf-8`. Streaming responses use `text/event-stream; charset=utf-8`.

Every response must include:
- `Cache-Control: no-store`
- `X-Content-Type-Options: nosniff`
- `X-Request-ID: <server-generated UUID>`

No wildcard CORS. The browser client uses same-origin requests. The current HTTP helper requires an exact `Origin` match to the request URL origin on state-changing routes and rejects contradictory `Sec-Fetch-Site` metadata. Missing Origin is rejected. This is a conservative same-origin gate, not a substitute for the complete Preview security review.

## 3. Endpoints

| Method | Path | Purpose | v1 status |
|---|---|---|---|
| `POST` | `/guest-session` | Create or refresh a short-lived anonymous abuse-control session | Registered; disabled unless `CHAT_GUEST_SESSIONS_ENABLED=true` |
| `GET` | `/models` | List models currently exposed to Guest chat | Registered; disabled unless `CHAT_API_ENABLED=true`; current catalogue is empty |
| `POST` | `/completions` | Generate a response as JSON or SSE | Registered; deliberately returns `503 gateway_not_configured` until Provider and quota wiring is approved |

All three handlers are registered as React Router resource routes. The two runtime flags are not declared or enabled in `cloudflare.config.ts`; Guest-session creation and model listing remain fail-closed and return a sanitized `503 gateway_not_configured`. The completion route remains unavailable even if `CHAT_API_ENABLED` is set because no approved model, Provider adapter, or quota policy is wired. Do not set these flags or apply the migration as part of an ordinary source-only change.

There is deliberately no conversation CRUD endpoint in v1. Conversation titles, messages, drafts, and saved history remain in the current browser profile. Account-backed cloud history is a later opt-in feature after ADR-0001's authentication launch gates pass.

### 3.1 Create Guest session

`POST /api/chat/v1/guest-session`

Purpose:
- issue a random, opaque, short-lived first-party session used only for abuse controls and quota enforcement;
- do not create an account or a persistent visitor profile;
- do not expose the raw session value to JavaScript.

Successful response: `204 No Content` with a cookie:

`Set-Cookie: __Host-farasoo_chat_guest=<opaque-random-value>; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200`

The source helper in `app/lib/chat/guest-session.ts` currently defaults to a 12-hour lifetime and permits a bounded configuration between one minute and 24 hours. The cookie omits `Domain`. The raw token is not returned to application JavaScript; only its SHA-256 digest is stored by migration `0017`. The helper supports expiry and revocation checks. Do not reuse this identifier for analytics or cross-site tracking.

Reject untrusted origins. Do not use this cookie as proof of a named user, account, age, or authorization to access private data.

### 3.2 List Guest-accessible models

`GET /api/chat/v1/models`

Returns only models that the server currently permits for Guest chat. The catalog is metadata, not a live health probe of every provider.

Example response:

```json
{
  "contract_version": "1.0",
  "models": [
    {
      "id": "farasoo-model-example",
      "display_name": "Example Chat Model",
      "provider": {
        "id": "provider-example",
        "display_name": "Example Provider"
      },
      "execution": "cloud",
      "access": "guest",
      "status": "available",
      "capabilities": {
        "text": true,
        "multi_turn": true,
        "streaming": true
      },
      "limits": {
        "max_output_tokens": 1024,
        "context_window_tokens": null
      },
      "disclosure_version": "provider-notice-v1"
    }
  ]
}
```

The example identifiers and limits are illustrative only; they are not a selected provider or a claim about a live model.

Field requirements:
- `id`: stable, opaque internal model identifier. It is not an upstream provider model name.
- `display_name`: user-facing model name.
- `provider.id` and `provider.display_name`: identify the organization receiving a cloud request.
- `execution`: `cloud` in the public Gateway catalog.
- `access`: `guest` or `account`; v1 returns only `guest` models.
- `status`: `available` or `temporarily_unavailable`.
- `capabilities`: explicit supported text-chat capabilities.
- `limits`: server-enforced bounds. Unknown context limits are `null`, never guessed.
- `disclosure_version`: server-owned provider disclosure revision the UI must display/acknowledge for cloud processing.

Do not expose secret configuration, API keys, raw provider URLs, internal account identifiers, or models that are not configured and approved for the current access tier. Provider/model availability is sourced from the registry and bounded operational health state; do not make a billable inference call to populate the catalog.

### 3.3 Create a chat completion

`POST /api/chat/v1/completions`

For JSON output, send `stream: false` or omit the field. For SSE, send `stream: true`.

Example request:

```json
{
  "model_id": "farasoo-model-example",
  "messages": [
    { "role": "user", "content": "سلام، معماری API چیست؟" },
    { "role": "assistant", "content": "API قرارداد ارتباط میان نرم‌افزارهاست." },
    { "role": "user", "content": "یک مثال ساده بزن." }
  ],
  "stream": false,
  "max_output_tokens": 800,
  "locale": "fa",
  "cloud_data_consent": {
    "accepted": true,
    "provider_id": "provider-example",
    "disclosure_version": "provider-notice-v1"
  }
}
```

The example message content and model/provider identifiers are illustrative only.

Request schema:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `model_id` | string | Yes | Must match an enabled internal model ID in the server registry |
| `messages` | array | Yes | 1–40 messages; last message must have role `user` |
| `messages[].role` | string | Yes | Only `user` or `assistant`; client-supplied `system` and `developer` roles are rejected |
| `messages[].content` | string | Yes | Plain text only; 1–8,000 Unicode characters per message |
| `stream` | boolean | No | Defaults to `false` |
| `max_output_tokens` | integer | No | Defaults to a server-defined value; range 1–2,048 and never above the selected model's cap |
| `locale` | string | No | Allowlisted locale such as `fa` or `en`; not an instruction override |
| `cloud_data_consent` | object | Yes for Cloud | Must confirm the selected provider and current disclosure version |

Additional validation:
- Maximum UTF-8 request body: 256 KiB.
- Maximum combined message content: 48,000 Unicode characters.
- Reject unknown fields and malformed JSON.
- Treat all client-supplied message history, including assistant-role content, as untrusted data.
- The server appends its own system policy; it does not accept a client-supplied system prompt.
- Do not accept arbitrary provider options, model names, endpoint URLs, headers, tools, or function schemas.

Before sending, the UI must show the selected model/provider and explain that the submitted conversation context (the messages in the request, not just the last message) is sent to that provider. When the provider changes, show the relevant disclosure again. The API's `cloud_data_consent` field is a request-level assertion, not a substitute for the actual UI disclosure, provider terms, audience-eligibility review, age/guardian requirements, or any legally required consent record. Do not expose a provider to an audience it is not permitted to serve.

### 3.4 JSON success response

HTTP `200 OK`

```json
{
  "request_id": "2e0e1e9d-29f5-4c75-90db-07c8d07372e5",
  "model": {
    "id": "farasoo-model-example",
    "provider_id": "provider-example"
  },
  "message": {
    "role": "assistant",
    "content": "یک مثال ساده از API..."
  },
  "finish_reason": "stop",
  "usage": {
    "input_tokens": 120,
    "output_tokens": 34,
    "total_tokens": 154,
    "source": "provider_reported"
  }
}
```

Usage rules:
- `source` is one of `provider_reported`, `estimated`, or `unavailable`.
- If a provider does not return token usage, set token fields to `null` and mark the source `unavailable`, or use a documented estimator and mark it `estimated`.
- Never present estimated usage or cost as exact provider billing.
- Do not return an exact monetary cost unless the current provider rate card and returned usage support a reproducible calculation.

### 3.5 Streaming response

For `stream: true`, return HTTP `200` with `Content-Type: text/event-stream`. Emit UTF-8 Server-Sent Events in this order where applicable:

```text
event: meta
data: {"request_id":"2e0e1e9d-29f5-4c75-90db-07c8d07372e5","model_id":"farasoo-model-example"}

event: delta
data: {"text":"یک مثال"}

event: delta
data: {"text":" ساده از API..."}

event: usage
data: {"input_tokens":120,"output_tokens":34,"total_tokens":154,"source":"provider_reported"}

event: done
data: {"finish_reason":"stop"}
```

Rules:
- `meta` is emitted once before generated content.
- Each `delta` contains only the next text fragment.
- `usage` may be omitted when unavailable; it must not be fabricated.
- `done` is emitted once after a successful completion.
- If generation fails after headers have been sent, emit one `error` event with the stable error envelope and close the stream. Do not emit `done` after an error.
- Do not put prompts, provider credentials, raw upstream errors, or private headers in event data.
- Bound stream duration and output length. Propagate client cancellation where the provider adapter supports it.
- Do not automatically retry or switch providers after streaming starts.

### 3.6 Local execution is not a Cloud API request

Local models do not appear in the Cloud Gateway catalog. A paired Local Bridge/client adapter may expose a compatible local model list to the Chat UI and translate the same normalized Chat request into its local execution protocol.

The public Cloud API must never accept a caller-supplied `localhost`, private IP, arbitrary LAN URL, or user-controlled upstream endpoint. A Local request must not be sent to a cloud provider as an automatic fallback. The Local Bridge protocol is a separate versioned contract and is not defined by this v1 API.

## 4. Error contract

All JSON errors use:

```json
{
  "error": {
    "code": "provider_unavailable",
    "message": "مدل انتخاب‌شده موقتاً در دسترس نیست.",
    "retryable": true
  },
  "request_id": "2e0e1e9d-29f5-4c75-90db-07c8d07372e5"
}
```

For rate-limit responses, an optional `retry_after_seconds` may be included in the error object and the HTTP `Retry-After` header.

| HTTP status | Stable error codes (examples) | Meaning |
|---:|---|---|
| 400 | `invalid_request`, `invalid_messages`, `consent_required` | Request or provider disclosure is invalid/missing |
| 401 | `guest_session_required`, `guest_session_expired` | Valid short-lived Guest session is required |
| 403 | `origin_not_allowed` | Request origin is not allowed |
| 404 | `model_not_found` | Internal model ID is unknown or not exposed |
| 413 | `payload_too_large` | Request exceeds the body limit |
| 429 | `quota_exceeded`, `rate_limited` | Request budget or rate limit was rejected before inference |
| 502 | `provider_invalid_response`, `provider_contract_violation` | Upstream response could not satisfy the normalized contract |
| 503 | `provider_unavailable`, `model_disabled`, `gateway_not_configured` | Selected service is unavailable or not configured |
| 504 | `provider_timeout` | Provider exceeded the request deadline |

Messages are user-safe and localized where practical. Raw provider response bodies, stack traces, endpoint URLs, credentials, and account details are never returned.

For a streaming request, errors detected before response headers use the normal HTTP error response. Errors after the stream begins use an SSE `error` event with the same stable `code` and safe `message`.

## 5. Quota, usage, and cost rules

- Validate the request and verify the Guest session before provider invocation.
- Reserve quota/budget before the upstream call. If reservation fails, do not call the provider.
- The source foundation stores a per-Guest-session, per-UTC-day quota bucket in the existing root D1 database. The bucket is shared across model selections and counts requests, input characters, and output tokens.
- Migration `0017_chat_guest_sessions_and_quota.sql` creates Guest-session digests and per-session quota/reservation metadata. It stores no conversation content. It is applied only to the isolated `fraso-preview-db`; Production has no `0017` ledger entry or Chat tables.
- Migration `0018_chat_provider_quota_windows.sql` adds shared per-Provider, per-UTC-day request/input/output-token windows. It is applied only to `fraso-preview-db`; Production has no `0018` ledger entry or Provider quota table.
- A single guarded reservation INSERT checks the active Guest session, its per-session limits, and the selected Provider's shared daily limits. SQL triggers reserve both windows atomically; commit/release transitions settle both. Do not implement quota as a separate SELECT followed by UPDATE.
- Provider quota policy is server-owned and keyed by provider ID. A missing Provider policy fails closed. Numeric Guest and Provider limits remain unset; no free-tier or premium policy is activated.
- Preview D1 validation exercised cross-Guest Provider quota denial before and after commit, independent budgets for distinct Providers, fail-closed behavior for an unconfigured Provider, and release of reserved Provider capacity on Guest-session cascade deletion. All synthetic sessions, reservations, and Provider windows were removed after the checks.
- These usage ceilings are not a monetary spend cap. Provider-specific dollar budgets, rate-card calculations, and broader abuse-rate controls remain separate requirements before a real Provider is connected.
- Do not assume a guest is a unique human based on a cookie, IP address, or browser attribute. Do not create a persistent device fingerprint.
- Once the Provider adapter has been invoked, an error or invalid response may still represent billable upstream work. Conservatively commit the reserved request/input allowance and the full reserved output-token ceiling with usage marked `unavailable`; do not release that reservation merely because the response failed.
- Ambiguous Provider failures are non-retryable. Never retry automatically after timeout, cancellation, malformed output, or an unknown adapter error; the upstream may already have processed or charged for the request.
- Do not implement subscription checkout or payment processing in v1.

## 6. Provider adapter contract

Each server-side adapter implements the conceptual interface:

```ts
type ChatRole = "user" | "assistant";

type ChatMessage = {
  role: ChatRole;
  content: string;
};

type ChatGenerationRequest = {
  modelId: string;
  messages: ChatMessage[];
  maxOutputTokens: number;
  locale: "fa" | "en";
  stream: boolean;
};

type ChatUsage = {
  inputTokens: number | null;
  outputTokens: number | null;
  source: "provider_reported" | "estimated" | "unavailable";
};

interface ChatProviderAdapter {
  readonly providerId: string;
  readonly capabilities: {
    text: true;
    multiTurn: boolean;
    streaming: boolean;
  };
  generate(request: ChatGenerationRequest): Promise<ChatGenerationResult>;
  stream?(request: ChatGenerationRequest): Promise<ReadableStream<Uint8Array>>;
}
```

The source-level foundation now lives under `app/lib/chat/`: `types.ts`, `validation.ts`, `registry.ts`, `gateway.ts`, `guest-session.ts`, `d1-quota.ts`, and `http.ts`. Resource routes are registered in `app/routes.ts`; the route handlers are fail-closed behind runtime flags, and the completion route has no Provider execution path yet. The additive database schema is `migrations/0017_chat_guest_sessions_and_quota.sql`. No real Provider adapter, quota policy values, enabled runtime route, or production migration is active. The implementation may refine the exact types while preserving this wire contract.

Adapters must use fixed, reviewed HTTPS provider origins and server-managed credentials. Redirects are rejected unless explicitly reviewed for a provider's documented behavior. Apply finite connect/request/stream deadlines, response-size limits, output bounds, and sanitized error mapping. Do not allow adapters to log prompt text or raw provider payloads.

## 7. Privacy and data lifecycle

| Data | Guest v1 handling |
|---|---|
| Message content | Sent to the selected provider for generation; not stored by the FARASOO server |
| Conversation history | Stored locally by the browser only when the user saves it |
| Guest cookie | Opaque, HttpOnly, first-party, short-lived; used only for abuse/quota controls |
| Provider/model IDs | May appear in bounded usage metadata |
| Token counts | Store only when required for quota/cost operations; record whether provider-reported or estimated |
| Request/response logs | Metadata only; no message text or raw provider body |
| API credentials | Server-side secret store only; never returned to the browser |

The UI must explain that provider data processing is governed by the selected provider's current terms and privacy disclosures. Do not claim universal zero retention, training opt-out, or regional processing without current provider-specific evidence.

Server-side transcript retention is disabled in v1. Optional cloud history requires an authenticated account, separate opt-in, an export/delete design, a retention policy, and a reviewed privacy update before implementation.

## 8. Security requirements

- Same-origin HTTPS; no wildcard credentialed CORS.
- Secure, HttpOnly, SameSite guest cookie with the `__Host-` prefix and no Domain attribute.
- Exact Origin validation for state-changing requests; CSRF protections must be tested for cookie-authenticated routes.
- Strict schema validation, unknown-field rejection, UTF-8 body-size limits, message-count/length bounds, and output-token caps.
- Server-owned model registry; never accept arbitrary provider URLs, request headers, or upstream parameters.
- Provider API keys and credentials remain server-side.
- No prompt/response logging, no raw upstream error disclosure, and no secret-bearing traces.
- Pre-inference quota reservation, provider budget checks, concurrency bounds, and finite timeouts.
- No automatic provider fallback, hidden retry, or client-controlled routing policy.
- Local Bridge must reject arbitrary LAN targets and prove pairing/revocation/replay protections independently.
- All new routes must be disabled until Preview acceptance succeeds.

## 9. Acceptance tests

### Contract and validation
- A valid bounded request is normalized into the provider adapter contract.
- Empty messages, non-final user turn, unsupported roles, unknown fields, oversized body, too many messages, and excessive aggregate content are rejected.
- Unknown or disabled model IDs are rejected before provider invocation.
- Client-supplied provider URLs, credentials, system prompts, and provider-specific options are rejected.

### Privacy and consent
- Cloud generation without consent is rejected before provider invocation.
- Consent for a different provider or stale disclosure version is rejected.
- No conversation content appears in application logs, usage records, analytics, or error responses.
- Guest transcripts are not stored server-side.

### Quota and provider behavior
- Quota reservation happens before provider invocation.
- A rejected quota reservation results in zero provider calls.
- A provider failure returns a stable error and never silently invokes another model.
- Provider token usage is validated; missing usage is marked unavailable or estimated.
- Timeouts and client cancellation do not trigger hidden retries.

### Streaming
- Event order is valid and every successful stream has exactly one `done`.
- A post-header failure emits `error` and no `done`.
- Output length and stream duration are bounded.
- Client disconnect cancels upstream work where supported.

### Security and integration
- Wrong-origin and missing/expired Guest sessions are rejected.
- No secret appears in browser assets, response bodies, logs, or traces.
- Rate-limit, concurrency, and provider-budget limits are enforced.
- Preview Worker tests use synthetic requests and test credentials only.
- Production routes remain disabled until all required checks and a separate release approval are complete.

## 10. Explicitly undecided items

These items are intentionally not invented by this contract:
- initial cloud provider(s) and model IDs;
- provider account/secret provisioning and current provider terms;
- exact free quota and rate limits;
- exact daily Guest and Provider usage ceilings, provider-specific monetary budget and abuse-rate policy;
- model price table and currency presentation;
- Local Bridge protocol and pairing UX;
- optional consumer account and cloud-sync rollout;
- premium tier design and payment provider.

A decision record and a reviewed implementation plan are required before these choices become active configuration or production behavior.
