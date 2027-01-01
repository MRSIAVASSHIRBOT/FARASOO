# FARASOO — Site-wide UI Refresh (2027)

## Goal

Create one consistent visual and navigational language across the React Router application and the standalone legacy pages, while preserving the existing page content, local-first behaviors, API contracts, and access controls.

## Visual system

- Dark mode: deep graphite-green surfaces with emerald accent.
- Light mode: pale green-white surfaces with dark forest-green text and accessible emerald accent.
- Persian-first typography and RTL layout remain the default.
- Shared spacing, card radius, button shape, borders, input states, page widths, and focus treatments.
- Reduced-motion preferences remain respected.
- Navigation and context strips are responsive and keyboard accessible.

## React Router coverage

The shared `SiteShell` now supplies a page-purpose strip for non-home public routes. It shows the current page, its parent when relevant, its content family, a concise description, and a link to public search.

Covered route families include:
- Public identity and overview: resume, projects, about, identity, contact, terms, privacy, and site map.
- Learning: academy, course detail, lessons, assessment, practice, and learning paths.
- Editorial: news index, article detail, knowledge, and research.
- Engineering: AI engineering, software engineering, defensive cybersecurity, and lab.
- Tools and workspaces: tools, JSON workbench, subtitle studio, local workspace, and all AI Studio subroutes.
- Account: sign-in and account-related views retain their existing server-side authorization requirements.

Unmatched non-API routes receive a neutral fallback context; API endpoints and the home page do not receive an extra strip.

## Standalone site coverage

- The legacy public site's shared rebuild stylesheet and its source mirror use the emerald token system.
- The final integration stylesheet also defines the same tokens because it loads after some route-specific legacy styles.
- Legacy route navigation now adds page-specific context descriptions for the learning, tools, editorial, engineering, and project sections.
- Standalone environments use the same context-description component.
- The standalone Python course uses matching emerald tokens in its isolated stylesheet.
- The AI Academy's independently bundled app receives a post-load emerald theme layer and its own contextual page strip; its lesson bundle remains intact.
- Both Kali Linux course entry points use the shared emerald palette and aligned controls while retaining the existing course lessons and local progress behavior.
- The support entry page uses the shared visual layer and keeps the actual ticket data behind Cloudflare Access.
- The isolated academy runner is intentionally unchanged; its restrictive Content Security Policy and execution boundary must not be widened for visual work.

## Integrity and non-goals

- No lessons, articles, or course content were removed.
- No API routes, provider adapters, data models, migrations, credentials, or authorization rules were changed as part of the UI refresh.
- Local notes and local learning progress continue to use their existing storage behavior.
- AI provider connections remain subject to existing server-side session, authorization, and policy checks.
- No private admin data is embedded into the public support entry page.
- This document describes source changes; production status is determined only by the deployment workflow and post-deploy smoke checks.

## Validation

The GitHub Verify workflow runs the production build, CSS/JS/font performance budgets, TypeScript, application tests, and D1 tests. UI contrast regression tests cover dark and light emerald tokens and the new nested-route context strip.
