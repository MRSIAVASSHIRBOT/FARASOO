# Fraso release readiness

Last verified: 2026-12-23  
Target source branch: `main`
- The main-branch deployment was confirmed successful in Cloudflare Workers Builds on 2026-12-20.

## Production deployment

The main branch is deployed to the Cloudflare Worker `mr-siavash-www-ai`.

- Public home: https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/
- Kali course: https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/kali-linux.html
- Academy: https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/academy
- Imported MR_SIAVASH_AI sub-app: https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/mr-siavash-ai/
- Production deployment `5079a55c-3f14-4678-ab73-2d48d0b4e0de` (2026-12-23 05:23:19 UTC) assigns 100% of traffic to Worker version 10: `8e7bf166-0bff-4023-8b45-31cc258acec6`.
- The production Worker has the D1 binding `DB`, backed by the separate `fraso-production-db` database.
- A read-only check on 2026-12-23 found 16 applied migrations, 3 published courses, and 49 non-empty published lessons in Production D1.
- The public endpoint is currently a Cloudflare `workers.dev` hostname. No canonical Fraso custom domain is connected yet.

Production D1 is separate from the Preview database. Do not repurpose Preview data or run migrations against Production from a local development shell.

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

The 2026-12-23 Cloudflare Preview build completed successfully, but the build log reported that no committed package-manager lockfile was detected. The build environment selected Bun 1.4.4 for dependency installation, generated only a temporary lockfile, and skipped dependency caching. The repository currently has no root `package-lock.json`, `bun.lock`, `pnpm-lock.yaml` or `yarn.lock`.

This is not a failed build, but it means dependency resolution is not yet fully reproducible and later builds may resolve different versions within declared semver ranges. Before calling the release toolchain production-hardened, commit one canonical lockfile and make the Cloudflare build use that same package manager deterministically. Do not invent lockfile contents manually.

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
