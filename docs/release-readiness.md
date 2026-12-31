# FARASOO release readiness

Last verified: 2027-01-01

## Current implementation snapshot — 2027-01-01

- The canonical production site is `https://farasoo.cv`, served by Worker `mr-siavash-www-ai`.
- The dedicated private D1 database `farasoo-private-auth-vault` is provisioned and bound as `PRIVATE_DB`. It is separate from the public editorial D1.
- The private D1 schema now includes Better Auth tables, the encrypted provider-credential vault, usage/audit records, Better Auth rate limits, and per-user provider API rate limits. Migrations 0003–0005 have been applied and the schema was re-read.
- Better Auth 1.7.32, owner-scoped provider connection APIs, server-side model discovery/tests, the authenticated chat proxy, the account sign-in page, and the live AI Studio interface are merged into `main` (PRs #23, #24 and #26).
- The latest merged source passed GitHub Verify (run 53040872232).
- **These merged changes are not yet deployed to the Production Worker.** The active Worker version is still `f302a363-fe44-41a7-9d2a-f8015ab52eea`, created before PRs #23–#26. Do not describe the new account/API UI as live.
- Public registration is disabled. The server requires a trusted age-verification integration to set `adultEligibilityVerifiedAt`; the former self-attestation registration route was removed. No age-verification provider is connected.
- Authentication and provider APIs remain guarded until a transactional email sender is configured and delivery-tested, `AUTH_ENABLED` and `AUTH_EMAIL_VERIFIED` are deliberately enabled, and the Worker secrets `BETTER_AUTH_SECRET` and `CREDENTIAL_MASTER_KEY` are installed.
- No live provider credentials have been supplied or tested. No real inference request has been verified. The vault code and endpoints are present in source, but no customer key can be accepted while the guard is closed.
- A guarded Production deploy workflow is prepared. It requires the GitHub Actions repository variable `CLOUDFLARE_DEPLOY_ENABLED=true` and repository secret `CLOUDFLARE_API_TOKEN`. Never paste the token into chat. The workflow runs the full check suite, deploys, then smoke-tests public routes and protected API guard responses.

## Production deployment

## Production deployment

The public site is served by the Cloudflare Worker `mr-siavash-www-ai`.

- Public home: https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/
- Kali course: https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/kali-linux
- Academy: https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/academy
- Imported MR_SIAVASH_AI sub-app: https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/mr-siavash-ai/
- **Baseline checkpoint before PR #8:** deployment `5079a55c-3f14-4678-ab73-2d48d0b4e0de` (2026-12-23 05:23:19 UTC) assigned 100% of traffic to Worker version 10, `8e7bf166-0bff-4023-8b45-31cc258acec6`. This is a historical baseline, not a claim about a deployment performed by PR #8.
- The Production Worker uses binding `DB` backed by the separate `fraso-production-db` database.
- The verified Production baseline had 16 applied migrations, 3 published courses, and 49 non-empty published lessons.
- The public endpoint currently uses a Cloudflare `workers.dev` hostname; a canonical Fraso custom domain has not been connected.

Production D1 is separate from the Preview database. Do not repurpose Preview data or run migrations against Production from a local development shell.

## Latest verified Production release — 2026-12-23

- Merged source commit: `45145ff7e2849c4b4a5fe32d6d5e50b4d9775c35` (PR #8, squash merge).
- Active Worker version: **11**, ID `1572d832-0ef0-4a6f-85fc-2377c23edf7d`.
- Active deployment: `a9045d80-c1d3-4c94-bf86-aad9b95636f4`, with 100% of traffic assigned to version 11.
- The successful Cloudflare Workers Builds run was `c9cd1c69-c5b1-4bfb-b526-f49749be79f3` on the actual Worker script tag `07c1697e29f148f59c40985ce0dd450b`; its logs end with `Deploy complete` and `Success: Build completed.`
- The active Production Build trigger is `187df053-62b1-4035-b2af-2b66e5a65ade`, branch `main`, using `npm run build` then `npm run deploy` and the explicit Production D1 binding.
- A second orphaned Build configuration referenced a script tag that did not exist in the Worker account. It caused a duplicate build and a misleading Worker-name mismatch failure. That orphaned Build configuration was deleted; the real Worker Build configuration and its existing Preview settings were left intact.
- GitHub Verify completed successfully on the merged commit.
- Production post-deploy smoke checks returned HTTP 200 for the homepage, privacy, Workspace, Academy, HTML, CSS, Software, AI, Systems, one lesson, search, robots and sitemap; an unknown route returned HTTP 404.
- Open Graph and Twitter metadata on the live homepage point to the Fraso 1200×630 SVG social artwork.
- Production D1 was re-read after release: 16 migrations, 3 published courses and 49 published lessons with non-empty bodies. All 17 AI lessons and 18 Systems lessons retain their supplemental examples and official sources; all 14 Software lessons retain the added official references.

## Deployed features and verification

The following functionality is present on the deployed main Worker:

- Shared Persian RTL shell, responsive horizontal mobile navigation, four color palettes, light/dark mode, and two visual atmospheres.
- Main, resume, About, Academy, News, Search, Workspace, Privacy, and Terms routes.
- Academy reads published courses and lessons from the environment's D1 binding. Production currently reports 3 published courses and 49 published lessons.
- Public search excludes non-published content and uses bound SQL parameters.
- News detail works both with published D1 content and with the static fallback when no article is available.
- Workspace is a local multi-document library with bounded data, autosave, title editing, create/delete/search, versioned full-library backup/restore, and compatibility import for the older single-note backup format. It is not cloud-synchronized.
- Security headers and real 404 behavior are enabled.
- Standalone Kali Linux / Defensive Security course at `/kali-linux`: 8 chapters, 43 lessons and 8 chapter quizzes. The last opened lesson and lesson-completion state are saved in the current browser's localStorage.
- The Kali terminal is a browser-only teaching simulator; it does not execute OS shell commands or send network traffic.
- Live browser QA on Production opened a lesson in chapter 2, reloaded the page, and confirmed the same lesson was restored. Marking that lesson complete also survived a second full reload. All 8 chapters and 43 lessons appeared in navigation.
- The Kali course is linked from Home and Academy.
- The main branch also serves the imported MR_SIAVASH_AI public sub-app at `/mr-siavash-ai/`. The source repository and its old GitHub Pages site remain intact.

The live browser QA changed only its isolated browser session's local progress state; it did not alter course content or send external data.

## Live smoke checks — 2026-12-23

A live page-fetch audit received HTTP 200 and readable Persian content/metadata for the following Production URLs: `/`, `/academy`, `/academy/html`, `/academy/css`, `/search?q=python`, `/privacy`, one published AI lesson, one published Systems lesson, `/robots.txt`, and `/sitemap.xml`. The two independent HTML/CSS course assets contain 93 and 48 scene objects respectively. The HTML source previously displayed 96 in two strings; this has been corrected to 93 in the remediation branch and is guarded by a regression test.

Read-only Production D1 checks confirmed all 49 published lessons have non-empty bodies; all 17 AI and 18 Systems lessons carry the expected supplemental example/source sections; all 14 Software lessons carry the expected additional reference section. The four targeted Software lessons contain fenced code examples.

This audit verified live HTTP responses and extracted page content/metadata. It did **not** complete a visual screenshot review, human keyboard/screen-reader review, physical-device test, or Core Web Vitals measurement. Those remain open release-readiness items.

## Build reproducibility

The root `package-lock.json` (lockfileVersion 3) is now committed and was generated by npm `11.19.1` on Node.js 24 from the current `package.json`. The repository declares `"packageManager": "npm@11.19.1"`. GitHub Verify uses `npm ci`, and the Cloudflare Preview build detected the committed lockfile and ran `npm clean-install --progress=false` rather than resolving with Bun. That build restored the dependency cache, installed 149 packages, and reported zero npm audit vulnerabilities.

The Cloudflare build also warned that install scripts for `esbuild@0.28.2` and `workerd@1.20261217.1` are not approved by npm's `allowScripts` policy. The build completed successfully without approving those scripts. They remain blocked pending a separate review; do not broaden lifecycle-script permissions just to silence the warning.

## Production observability privacy gate

The active Worker has invocation logs enabled, 100% sampling and persistence enabled. On 2026-12-23, `redact_query_string` was set to `true` through the Cloudflare Worker Script Settings API and immediately re-read to verify the effective setting. The same behavior is now declared in `cloudflare.config.ts` so future deployments retain it. Public search still sends `q` to the Worker for search processing, but Cloudflare removes the query string from request URLs in stored invocation logs; traces remain disabled. This does not anonymize other request metadata such as IP addresses. Do not enter personal or confidential information in public search.

## Imported MR_SIAVASH_AI sub-app

- The public snapshot from `MRSIAVASSHIRBOT/MR_SIAVASH_AI` is hosted at `public/mr-siavash-ai/`; the source repository was not deleted or rewritten.
- 142 public interface and web asset files were copied. The 31 imported HTML pages include a return link to the main Fraso site.
- The sub-app's local Service Worker was advanced to v110.
- The Gateway source and independent MR_SIAVASH_AI database were not copied or modified. Requests that rely on the old Gateway still require a separate CORS allow-list review for the new origin before online behavior can be considered verified.
- Browser-local notes, lesson progress, and workspace data do not automatically migrate from the old origin to the new site origin.

## Telegram connection

- The Fraso site links directly to the official `@MR_SIAVASH_EL_AI_BOT` through the `/telegram` page and shared site navigation.
- Published article pages prepare a user-editable Telegram message containing the article title, short summary and absolute article URL. The user must press Send in Telegram; the website does not send chat messages automatically.
- The EL_AI Worker owns bot commands, Telegram identity, and message delivery. Its owner-only `/post` command creates a 15-minute encrypted draft and requires explicit owner confirmation before publishing to the Fraso channel.
- Site login and Telegram identity are not linked. Local Workspace notes and private bot data are not synchronized.
- The live Worker currently has no `CHATGPT_BRIDGE_SECRET` binding. The unauthenticated public site is therefore not allowed to invoke the server-to-server publishing endpoint; automatic website publishing remains disabled.

## Deliberately out of scope

- Cloudflare R2/object storage. The current Workspace is text-only; it does not accept user file uploads.
- Actual Python execution in the browser. The interactive Python class is a teaching player with sample output; it is not a Python runtime or sandbox.
- AI inference through HUB_AI or another provider. AI chat remains visibly disabled until a server-side provider integration is configured and tested.
- Automatic article-to-Telegram publishing from the site's editorial UI.
- Public user registration, login, account profiles, and cloud workspace sync.

## Remaining production gates

The Worker is deployed, but the following product capabilities must remain disabled until their prerequisites are satisfied:

1. Choose and connect a domain dedicated to Fraso; do not repoint the unrelated existing domain or overwrite the older GitHub Pages site.
2. Keep the existing Production D1 separate from Preview; review all future migrations and apply them to the intended environment only.
3. Pin and install the approved Better Auth version; generate the schema with that exact version, review it, and test it against isolated local and staging D1.
4. Configure a high-entropy `BETTER_AUTH_SECRET` as a Worker secret and set one canonical `BETTER_AUTH_URL`.
5. Configure a real transactional email sender, verify its sender domain, and test email verification and password-reset delivery end to end.
6. Verify HTTPS, trusted origins, secure HttpOnly/SameSite cookies, rate limiting, CSRF/origin validation, sign-out, expiry, revocation, and cross-user document isolation.
7. Provide a reviewed data-retention, account-deletion, and export procedure before collecting account data.
8. Add browser/API integration tests for registration, verification, login, logout, reset, and owner-scoped Workspace CRUD in the React Router 8 Worker runtime.
9. Only after all gates pass, enable public accounts and cloud Workspace synchronization.

Never enable sign-up with a fake email sender or a client-trusted owner ID.

## Repository integration and verification

- Platform foundation and imported MR_SIAVASH_AI sub-app: [PR #1](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_WWW_AI/pull/1), merged into `main`.
- Last-opened-lesson persistence for the Kali course: [PR #2](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_WWW_AI/pull/2), merged into `main`.
- GitHub quality workflow: successful for the merged source commit.
- Cloudflare production Build: successful, followed by a confirmed deployment to the Worker. The temporary force-deploy flag was removed from the Build trigger afterward; the regular deploy command is restored.
