# Platform Foundation Implementation Plan

> Work is executed on branch `rebuild/platform-foundation`; do not write directly to `main`.

**Goal:** Establish a tested Persian RTL full-stack platform foundation for the Fraso website.

**Architecture:** React Router 8 SSR runs on Cloudflare Workers through the Cloudflare Vite plugin and `cf` CLI. Public sections consume typed content modules; D1/R2, identity, editorial administration, and AI/Telegram adapters are introduced after the corresponding resources and credentials are configured.

**Tech Stack:** React 19.2.7, React Router 8.5.4, TypeScript, Vite 8, Cloudflare Vite Plugin 2, Cloudflare CLI, Vitest, D1 SQL migrations.

**Spec:** `docs/specs/2026-12-16-platform-design.md`

## Global constraints
- Node.js >=22.22.0.
- React and React DOM >=19.2.7 to satisfy React Router 8.5.4 peer requirements.
- Persian and RTL are first-class requirements.
- No secrets or personal credentials in source control.
- No deployment, domain binding, production resource provisioning, or schema application in this phase.
- AI, Telegram, account, and admin features must not be presented as working before implementation and verification.
- Keep public portfolio copy factual and avoid publishing private project implementation details.
- All work remains on `rebuild/platform-foundation`.

## Review focus
- Direct navigation to nested SSR routes must return the correct page or 404.
- Article slug and canonical URL generation must reject malformed input.
- Clipboard access must fail gracefully when browser permission is unavailable.
- Local workspace storage must not execute during server rendering.
- Theme persistence must not break initial hydration or keyboard navigation.

## Tasks
### 1. Repository and runtime foundation
Files: package/config files, Worker entrypoint, React Router entry files and GitHub Actions workflow.  
Deliverable: React Router SSR application configured for Workers.  
Verification: `npm run build`, `npm run typecheck`.

### 2. Content domain and data model
Files: `app/lib/content.ts`, tests, SQL migration and data model docs.  
Deliverable: typed article/academy data, safe slug lookup, Telegram teaser generation and initial schema.  
Verification: `npm run test`; inspect migration constraints and foreign keys.

### 3. Public website experience
Files: route modules, shared shell, styles and favicon.  
Deliverable: responsive home, resume, academy, news, article details, workspace starter and about pages.  
Verification: build/typecheck plus manual viewport, route, keyboard and reduced-motion review.

### 4. Operational baseline
Files: GitHub Actions, README and security docs.  
Deliverable: automated install/build/typecheck/test workflow and documented security boundaries.  
Verification: CI workflow passes; no secrets or real deployment credentials exist in tracked files.

## Not included in this foundation commit
- Better Auth setup and verified email delivery.
- Administrator roles and editorial CRUD.
- D1/R2 resource creation or migration execution.
- Telegram bot API calls or automatic publishing.
- AI Gateway / HUB_AI integration.
- Production domain, preview promotion or deployment.
