# Chat Gateway Preview Environment

- **Status:** Preview D1 is isolated and Migration 0017 is applied. Preview Worker deployment has not been run. Chat feature gates remain closed.
- **Scope:** FARASOO Chat Gateway feature branch only.
- **Last verified:** 2026-12-24.

## Resource isolation

The Cloudflare project configuration selects the D1 database using the `isPreview` context:

- Preview builds read only `FRASO_PREVIEW_D1_DATABASE_ID`.
- Non-preview builds read `FRASO_D1_DATABASE_ID`.
- Local `development` and `test` modes use local D1.
- If the Preview ID is missing, the Preview receives no D1 binding. It must not fall back to the Production ID.

The intended Preview database is `fraso-preview-db`. Migration `0017_chat_guest_sessions_and_quota.sql` has been applied there and recorded in `d1_migrations`. Its three Guest Chat tables and quota triggers are present. Migration `0018_chat_provider_quota_windows.sql` is also applied and recorded in `d1_migrations`. Its Provider quota table and triggers are present in Preview. Synthetic D1 checks verified cross-Guest quota enforcement, separate Provider budgets, fail-closed behavior for missing Provider policy, and quota release after session cascade; all synthetic rows were removed. Production has no Migration 0017 or 0018 ledger entry and no Chat tables.

Set `FRASO_PREVIEW_D1_DATABASE_ID` in the trusted deployment environment to the UUID of `fraso-preview-db`. Do not put that value in source code or a public workflow file.

## Feature gates

The Preview configuration does not turn on the Chat routes. Until a separate security review approves an integration test:

- Do not set `CHAT_GUEST_SESSIONS_ENABLED=true`.
- Do not set `CHAT_API_ENABLED=true`.
- No Provider adapter or credentials are configured.
- The completion route remains unavailable and returns `503 gateway_not_configured`.

The absence of a D1 binding must also leave the Guest-session route fail-closed. A Provider without a server-owned daily quota policy must fail closed before any upstream call.

## Legacy Gateway boundary

The root Worker has a service binding named `GATEWAY` that targets `mr-siavash-ai-gateway`. That binding is currently used by the published-content proxy routes; it is not the Provider Adapter for the new Guest Chat API.

The legacy Worker endpoint `/v1/assistant/chat` is a separate website-support flow: it requires its own `DB` binding, retrieves answers from the site's verified FAQ/module knowledge, and may optionally use its own Workers AI binding. Its request and response contract does not implement the new Chat API's model registry, validated Guest-session digest, provider-specific cloud consent, or D1 quota reservation/settlement contract.

Therefore, do not proxy `/api/chat/v1/completions` to the legacy endpoint or assume that the `GATEWAY` service binding is a ready chat provider. A future integration must add a dedicated adapter that explicitly maps the new contract, preserves Guest-session validation and consent, and passes the server-owned quota checks before any upstream inference. Until then, the completion route remains deliberately unavailable with `503 gateway_not_configured`, including when `CHAT_API_ENABLED=true`.

## Validation

The normal verification pipeline runs:

```sh
npm run check
npx cf previews deploy --preview-name farasoo-chat-gateway-v1 --dry-run
```

The second command validates the Preview command arguments without building or uploading a Preview. It is not a deployment or a live HTTP test.

## Actual Preview deployment

A manual-only GitHub Actions workflow is available at `.github/workflows/chat-preview-manual.yml`. It runs only when manually dispatched on the Chat feature branch and the operator selects `DEPLOY_PREVIEW`. It requires the GitHub Actions secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `FRASO_PREVIEW_D1_DATABASE_ID`, and `FRASO_D1_DATABASE_ID`. It explicitly rejects identical Preview and Production D1 IDs, runs the full verification, checks the Preview command, and then deploys only a Worker Preview. Ordinary pushes and the standard Verify workflow do not deploy.

A real Preview deployment requires Cloudflare authentication and the Preview D1 environment variable. The command is:

```sh
npx cf previews deploy --preview-name farasoo-chat-gateway-v1
```

This creates an addressable Worker Preview. Treat its URL as externally reachable unless an access-control policy is verified. Do not deploy it automatically from ordinary branch pushes. Before deploying, verify the intended Preview D1 ID, keep Chat feature gates closed, and review whether the branch content is suitable for external exposure.

A Preview deployment is not a Production deployment. Do not use `cf deploy`, apply Migration 0017 to Production, or set Production secrets as part of this procedure.
