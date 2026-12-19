# Fraso release readiness

Last verified: 2026-12-20  
Target branch: `rebuild/platform-foundation`  
Verified head: `ab9698e5f7de6418c40bd0a51de3b9145faaee6b`

## Preview release

The following items are implemented in the Preview build and passed the latest GitHub quality workflow (build, TypeScript, unit/integration tests) and Cloudflare Preview build:

- Shared Persian RTL shell, responsive horizontal mobile navigation, four color palettes, light/dark mode, and two visual atmospheres.
- Main, resume, About, Academy, News, Search, Workspace, Privacy, and Terms routes.
- Academy reads only published courses/lessons from the Preview D1 database. The Preview database currently has 49 published micro-lessons: 14 software/Python, 17 AI/data, and 18 Linux/network.
- Public search excludes non-published content and uses bound SQL parameters.
- News detail works both with the Preview D1 published article and with the static fallback article when no D1 binding is present.
- Workspace is a local multi-document library with bounded data, autosave, title editing, create/delete/search, versioned full-library backup/restore, and compatibility import for the older single-note backup format.
- Privacy/Terms pages explain the current Preview and its local storage boundary.
- HTML responses request revalidation; hash-named assets retain their separate cache behavior.
- Security headers and real 404 behavior are enabled.

## Deliberately out of scope

- Cloudflare R2/object storage. The current Workspace is text-only; it does not accept user file uploads.
- R2 is not provisioned or bound and no R2 setup is required for this product scope.
- Actual Python execution in the browser. The interactive Python class is a teaching player with sample output; it is not a Python runtime or sandbox.
- AI inference through HUB_AI or another provider. AI chat remains visibly disabled until a server-side provider integration is configured and tested.
- Automatic article-to-Telegram publishing from the site's editorial UI. One Preview announcement was published separately; the website does not claim that its editorial flow sends Telegram posts.
- Public user registration, login, account profiles, and cloud workspace sync.

## Production blockers

Production remains intentionally untouched. The production Worker currently has no D1 binding and no canonical Fraso domain is connected to it. The existing Preview D1 database must not be repurposed as Production.

Before enabling public accounts or cloud Workspace:

1. Choose and connect a domain dedicated to Fraso; do not repoint the unrelated existing domain or overwrite the older GitHub Pages site.
2. Provision a separate production D1 database and review/apply migrations only to that database.
3. Pin and install the approved Better Auth version; generate the schema with that exact version, review it, and test it against isolated local and staging D1.
4. Configure a high-entropy `BETTER_AUTH_SECRET` as a Worker secret and set one canonical `BETTER_AUTH_URL`.
5. Configure a real transactional email sender, verify its sender domain, and test email verification and password-reset delivery end to end.
6. Verify HTTPS, trusted origins, secure HttpOnly/SameSite cookies, rate limiting, CSRF/origin validation, sign-out, expiry, revocation, and cross-user document isolation.
7. Provide a reviewed data-retention, account-deletion, and export procedure before collecting account data.
8. Add browser/API integration tests for registration, verification, login, logout, reset, and owner-scoped Workspace CRUD in the React Router 8 Worker runtime.
9. Only after all gates pass, deploy to the Fraso Production Worker and connect its dedicated domain.

Never enable sign-up with a fake email sender or a client-trusted owner ID.

## Repository integration

- The changes are grouped in draft PR #1: https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_WWW_AI/pull/1
- The PR targets `main` but is not merged.
- The Production Worker, production D1, existing domains, HUB databases, EL databases, and the previous GitHub Pages site remain unchanged.
- Latest verified CI: https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_WWW_AI/actions/runs/50548696105
- Preview: https://rebuild-platform-foundation-mr-siavash-www-ai.mrsiavashirbot.workers.dev/?build=ab9698e5f7de6418c40bd0a51de3b9145faaee6b
