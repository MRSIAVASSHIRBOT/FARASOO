# AI provider vault candidate verification

This branch is a validation snapshot of the candidate changes proposed in PR #17.

The repository's `Verify` workflow is expected to run the normal project gate:

1. `npm ci`
2. `npm run check` (Cloudflare build, performance budget, React Router type generation, TypeScript, Vitest and local D1 tests)

This validation must not provision or connect a remote D1 database, deploy a Worker, create credentials, or change production traffic. A green workflow is required before merging the candidate.