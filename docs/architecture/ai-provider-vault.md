# AI Studio multi-provider API and credential-vault architecture

- **Status:** Accepted design; implementation is gated on verified consumer identity and isolated private storage.
- **Scope:** User-managed connections to multiple compatible AI providers, model selection, connection checks, and server-mediated inference.
- **Non-goal:** A public arbitrary-URL proxy, shared project API keys, or browser-held production credentials.

## Product behavior

Each authenticated account can create multiple provider connections. A connection has a user-facing label, provider adapter, selected model, non-secret configuration, encrypted credential reference, status, timestamps, and optional usage metadata. The user can add, edit, test, enable/disable, select, rotate, and delete connections. The chat composer selects one connection and a model available through that adapter.

Provider adapters are explicit and versioned. Initial adapters should be added only after their official API contracts, data handling, rate limits, and applicable eligibility/terms have been reviewed. Support OpenAI-compatible APIs only through a controlled adapter contract; do not assume every vendor is fully compatible. Provider-specific adapters handle authentication headers, request/response mapping, streaming, error normalization, model discovery where officially supported, and usage reporting.

## Trust boundaries and secrets

1. Browser forms submit a credential once over HTTPS to a same-origin authenticated endpoint. The raw value must not be written to localStorage, sessionStorage, IndexedDB, analytics, logs, error telemetry, URLs, or client-visible HTML.
2. The server derives the owner exclusively from the verified Better Auth session. Never accept owner IDs, roles, or credential ownership from client input.
3. Encrypt credentials before persistence using envelope encryption. A dedicated high-entropy encryption key is held only as a Cloudflare Worker secret (or a managed KMS with equivalent controls); per-record data-encryption keys are wrapped by that key. Use authenticated encryption with unique nonces, versioned key identifiers, and a documented rotation/re-encryption process.
4. Store ciphertext, nonce, wrapped data key, algorithm/version, key ID, provider metadata, and owner ID in a private D1 database. Never reuse the public editorial database for private credentials.
5. Decrypt only inside the request-scoped server execution path immediately before calling the selected provider. Do not return decrypted credentials to the browser. Minimize plaintext lifetime and never include it in thrown errors.
6. Every read, update, test, use, rotate, and delete query must include the verified owner ID. Cross-account access must be indistinguishable from a missing resource.
7. Credential deletion must remove the encrypted record and related metadata; backups and retention policy must be documented. Revocation at the upstream provider remains the user's responsibility and must be explained in the UI.

## API and network controls

- Expose fixed same-origin routes for connection CRUD, connection test, model listing, and chat completion/streaming.
- Enforce CSRF protection and exact Origin validation for cookie-authenticated writes, request-size limits, schema validation, per-user and per-IP rate limits, timeouts, bounded response sizes, and audit events that exclude secrets and prompt contents unless explicitly needed.
- Never implement a fetch proxy that accepts an arbitrary user-supplied URL. Provider hosts and paths must be selected by a reviewed adapter registry; reject private, loopback, link-local, metadata, non-HTTPS, and unexpected redirect destinations. Do not let users override adapter egress destinations.
- Apply per-user quotas and concurrency limits. Do not silently retry non-idempotent or billable inference requests. Connection tests must be bounded and must not send user prompts.
- Streaming must preserve cancellation, enforce a maximum duration, normalize provider errors, and avoid caching private responses.
- Provider API keys are user-supplied secrets; the service must not expose them to other users, administrators, logs, or support tooling.

## Data model (logical)

- `provider_connections`: `id`, `owner_user_id`, `provider_key`, `label`, `base_config_json` (strictly validated non-secret fields), `credential_ciphertext`, `credential_nonce`, `wrapped_dek`, `encryption_key_id`, `encryption_version`, `created_at`, `updated_at`, `last_tested_at`, `status`.
- `provider_usage` (optional after launch): bounded counters and timestamps only; no raw prompt or credential data.
- Add unique/index constraints for owner-scoped connection IDs and query patterns. Keep migrations additive and tested against isolated local D1 before staging.

## Acceptance tests required before enabling credentials

- Anonymous requests cannot create, list, test, use, or delete connections.
- User A cannot enumerate or access User B's connections by ID, list filters, model selection, test route, or chat route.
- The server ignores client-supplied owner IDs and roles.
- Credentials never appear in browser storage, HTML, URLs, logs, telemetry, audit events, or response bodies.
- Encryption round-trip, wrong-key rejection, nonce uniqueness, malformed ciphertext handling, key rotation, and deletion are tested.
- SSRF tests cover localhost, private IPv4/IPv6, link-local, metadata targets, redirects, DNS rebinding defenses, unexpected ports, and non-HTTPS schemes.
- CSRF/origin, rate-limit, request-size, timeout, cancellation, concurrency, quota, and provider error tests pass.
- Each adapter has contract fixtures for normal, streaming, malformed, unauthorized, rate-limited, and upstream-failure responses.
- The service's privacy notice explains provider data transfer, upstream retention, billing/usage responsibility, deletion limitations, and the fact that provider terms apply.

## Rollout sequence

1. Complete the authentication launch gates in ADR-0001; keep public registration disabled until staging acceptance is complete.
2. Provision a dedicated private D1 database and the encryption Worker secret through the authorized Cloudflare environment. Never place secret values in GitHub or chat.
3. Add credential schema and migrations; test local and staging migration/restore.
4. Implement the envelope-encryption module and owner-scoped repository.
5. Implement authenticated CRUD and connection-test routes; keep UI credential submission disabled until tests pass.
6. Implement one reviewed provider adapter end-to-end, then add providers incrementally.
7. Implement model selection and server-mediated chat/streaming with quotas and observability.
8. Complete the acceptance suite and privacy review before enabling the feature for eligible users.

## Existing experimental browser BYOK

The imported `/mr-siavash-ai/ai-workspace.html` currently contains experimental browser-direct connections for a limited provider set. Its IndexedDB encryption is not a server-side credential vault and does not protect keys from malicious same-origin JavaScript, browser extensions, malware, or compromise while unlocked. Do not describe it as cloud-secure, do not reuse its stored keys as server credentials, and do not broaden the shared public Gateway to accept arbitrary model prompts. Preserve the existing experiment until a separately tested migration path exists; clearly label its limitations.

## Eligibility and provider terms

The application must not bypass a provider's minimum-age, identity, geographic, billing, or other eligibility requirements. Before a provider adapter is offered, review that provider's current official terms and API policy. The site must make clear that users are responsible for complying with the provider's requirements. Do not collect identity documents or unnecessary age data merely to enable API connections.

## Current code checkpoint

The branch now contains an isolated server-only primitive at `app/lib/credential-vault.server.ts`:

- AES-256-GCM encryption with a fresh 256-bit DEK per credential.
- The DEK is wrapped with a 256-bit master key supplied only by Worker secret configuration.
- 96-bit random nonces and 128-bit authentication tags are used for both encryption layers.
- Authenticated additional data binds ciphertext and wrapped DEK to the owner ID, connection ID, provider key, and purpose.
- Temporary raw key and plaintext byte buffers are cleared in `finally` blocks where possible.

This is a cryptographic primitive only. It is not connected to a database, authentication route, credential form, provider adapter, or inference endpoint. A key ring, key rotation/re-encryption workflow, schema, repository, audit events, and runtime integration tests are still required. Automated CI verification completed successfully on 2026-12-31 in GitHub Actions run 53027688381: production build, performance budget, React Router type generation and TypeScript typecheck, 57 unit-test files (260 tests), and 3 local D1 integration-test files (22 tests) all passed. This verifies the current branch's build and test suite, not production credential handling or deployment. Do not treat the module as production-ready or accept real credentials until those gates pass.
