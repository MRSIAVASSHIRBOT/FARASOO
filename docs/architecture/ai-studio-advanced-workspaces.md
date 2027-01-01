# FARASOO AI Studio advanced workspaces

## AS2 — Cloud Memory
- Stores user-authored memory records in the dedicated private D1 database.
- Every read, update and delete is scoped to the owner from the verified server session.
- The main chat UI lets the owner explicitly select up to eight memory records per request.
- Selected records are retrieved server-side and added as bounded, clearly marked untrusted reference context.
- Records are not automatically inferred from conversations and are not end-to-end encrypted by this feature. Do not store credentials or highly sensitive data.

## AS4 — Model Arena
- Runs the same bounded prompt against two or three distinct connection/model pairs in parallel.
- Each connection credential is decrypted only after owner-scoped lookup in the server runtime.
- Returns each response, provider/model identifier, latency and available token usage.
- A failed model does not hide successful peer results. Each successful/failed call is recorded in the existing usage ledger.
- The endpoint uses a strict provider allowlist; callers cannot supply an upstream URL.

## AS6 — Knowledge
- Stores bounded text/Markdown/CSV/JSON content and an optional source label in the private D1 database.
- The browser may import a local text file up to 128 KiB; the user reviews the content and explicitly saves it.
- The server computes a SHA-256 content hash. Binary/PDF parsing, embeddings, vector search and automatic crawling are not included.
- The owner explicitly selects up to eight records in AI Studio. Their contents are fetched server-side and capped before being supplied to the selected provider as untrusted reference context.

## AS8 — Analytics
- Reads only the current owner's existing provider usage events.
- Shows a rolling 30-day summary, provider breakdown, daily request counts, token totals and average latency.
- Does not persist or display prompts, model responses, API keys or provider credentials.
- Token counts are usage indicators, not a price estimate; provider billing rules and model pricing vary.

## API and data boundaries
- Private data APIs: `GET /api/ai-studio/data?kind=memory|knowledge|library|analytics`, `POST /api/ai-studio/data`.
- Arena API: `POST /api/arena/compare`.
- Chat streaming accepts optional `memoryIds` and `knowledgeIds`, validates their bounds and loads records by both ID and verified owner ID.
- Mutations require the exact same-origin check and use the existing per-owner rate limiter and adult-eligibility provider access gate.
- The new tables live only in the dedicated `PRIVATE_DB`; they must never be created in the public editorial database.
- Production deployment applies the additive, idempotent private schema only after CI passes. The migration runner hard-checks the known private D1 ID and uses the existing Cloudflare Actions secret; no credential is committed to the repository.
