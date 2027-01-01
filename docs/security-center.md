# AS9 — Security Center

**Status:** implementation in review on `feat/as9-security-center-2027-01-01`  
**Scope:** account-creation policy, trusted eligibility enforcement for provider APIs, and regression coverage.

## Security changes in this phase

1. **Public registration is closed by default.** Better Auth is configured with `disableSignUp`; the account page no longer offers an email registration flow. Existing-account sign-in, sign-out, and password recovery remain separate.
2. **Provider access fails closed without trusted eligibility.** The server first requires a valid Better Auth session with a verified email, then reads `adultEligibilityVerifiedAt` directly from the private D1 `user` row. The value must be a valid timestamp. No browser field, request body, cookie claim, or user-supplied date can satisfy this check.
3. **Provider APIs retain independent request controls.** Mutations require an exact allowlisted same-origin Origin; JSON bodies are streamed with byte limits; provider operations use owner-scoped D1 records and per-user rate limits; private API responses use `Cache-Control: no-store`.
4. **Regression tests cover the registration default and trusted timestamp validation.**

## Data and trust boundaries

- The eligibility timestamp is introduced by migration `0005_adult_eligibility_verified_at.sql` and is server-owned.
- A timestamp is not proof by itself that a verification provider has been integrated. The application must only write it after a trusted, reviewed verification process succeeds.
- Until such an integration is connected and tested, no new user can self-assert eligibility and provider access remains unavailable to accounts without the server-stored timestamp.
- Do not collect identity documents or additional sensitive data unless a reviewed provider and retention policy require it.
- Never put API credentials, session secrets, verification tokens, or customer prompts in logs or source control.

## Existing controls retained

- Better Auth email verification and database-backed rate limits.
- Dedicated private D1 for authentication and provider credentials, separate from public editorial data.
- Server-side owner scoping for provider connections and usage records.
- AES-GCM credential vault and fixed provider adapter allowlist.
- Same-origin mutation checks, bounded request bodies, per-user provider rate limits, and no-store API responses.
- Production deployment remains gated by the repository's Cloudflare deployment variable and secret; secrets must be configured in GitHub/Cloudflare, never pasted into chat.

## Required verification before merge

- Run the exact-head GitHub Verify workflow and inspect every job result.
- Confirm auth unit tests, provider API security tests, provider ownership tests, D1 tests, typecheck, performance budget, and production build pass.
- Review open PRs for overlapping changes before merging this branch.
- Keep public registration and provider access disabled until a trusted eligibility integration and its negative/positive acceptance tests are complete.
- Do not treat a successful source CI run as proof of Production deployment or provider acceptance. Verify the deployed Worker and protected API behavior separately.

## Explicit non-goals

- No age-verification vendor was connected in this phase.
- No Production D1 migration, secret, Cloudflare setting, account record, or live provider credential was changed.
- No provider access is granted by this documentation or by a client-side UI state.
