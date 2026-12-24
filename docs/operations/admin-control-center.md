# FARASOO Admin Control Center

## Status

The source implementation is on the feature branch only. It is not deployed, the admin Access applications are not configured, and migration 0019_admin_control_center.sql has not been applied to Preview or Production.

The admin page is /admin. The Worker exposes its protected data/mutation resource route at /api/admin.

## Entry shortcut

Seven quick taps on the FARASOO brand mark in the site header navigate to /admin. This is only a convenience shortcut. The route and every API operation independently verify a signed Cloudflare Access assertion. Knowing the URL or shortcut does not grant access.

A single ordinary tap retains the usual home-navigation behavior after a short debounce interval.

## Cloudflare Access requirements

Create two self-hosted Access applications for the same canonical FARASOO hostname:

1. /admin* — protects the management page and its server-rendered loader.
2. /api/admin* — protects the management JSON API used by forms and mutations.

Use the same strict Allow policy on both applications, limited to the administrator identity. Leave all other identities denied. Keep the two Application Audience (AUD) tags available for the Worker configuration.

Configure these non-secret Worker variables for the target environment:

- CF_ACCESS_TEAM_DOMAIN — the Cloudflare Access team domain, without https://.
- CF_ACCESS_AUD — comma-separated AUD tags for the two Access applications.
- ADMIN_ALLOWED_EMAILS — comma-separated exact administrator email allowlist.

The Worker validates the JWT signature with the Cloudflare Access JWKS endpoint and checks the issuer, audience, expiry, not-before/issued-at timestamps, subject, email and allowlist. It fails closed when any required setting is missing or invalid.

Cloudflare Access shows the login method configured for the account/application (for example, an approved identity provider or email one-time PIN). This implementation does not invent or embed a local username/password pair. A separate application-managed password system would require the planned Better Auth integration and its email-verification, reset, session and recovery launch gates.

Official guidance:
- https://developers.cloudflare.com/cloudflare-one/access-controls/policies/app-paths/
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/

## Implemented admin modules

- Dashboard: article workflow counts, model records and current guest-session aggregate.
- Editorial: create and edit articles, sources/categories, draft/review/published workflow, and reversible archive (not hard delete).
- Academy: create and edit courses, prerequisites, learning outcomes and overview; create/edit course modules; create/edit lessons, Markdown body, content type, module assignment and order; publish/archive courses and lessons through explicit confirmation.
- Model catalogue: metadata-only provider/model draft creation and editing, per-model guest limits, review/disabled status, and permanent deletion of draft-only model records.
- Guest quotas: persist proposed daily request/input-character/output-token policy.
- Audit: view metadata-only administrator actions.

Academy publication rules:
- Course publication exposes its approved course outline; archiving hides the course without deleting its modules or lessons.
- A lesson can become public only when its parent course is published and its Markdown body is non-empty. The public lesson repository applies the same status/body gate.
- Lesson archive is reversible by editing its status; course archive is reversible by changing the course status.
- Modules are never hard-deleted through this panel because lessons are attached to them. Module IDs and parent course IDs remain stable during edits.
- Lesson IDs and parent course IDs remain stable during edits. A lesson may be moved only between modules belonging to its existing course.
- Publishing or archiving a course/lesson requires an explicit confirmation in the UI and is recorded as an administrator audit event.

Model edit rules:
- The internal model ID and Provider ID are immutable after creation.
- The Provider family is immutable; creating another model under an existing Provider must use the same family.
- Editing the Provider display name updates the shared name shown by all models attached to that Provider.
- Only a model whose current status is exactly `draft` can be permanently deleted. A pending-review or disabled model must not be deleted through this action.
- Draft deletion removes the model metadata row but keeps the Provider row and an append-only `chat_model.draft_deleted` audit event. It does not erase the audit trail or any Provider credential because credentials are not stored in D1.

The D1 repository records audit events with each article create/update, academy course/module/lesson create/update, model draft creation/update/deletion/status change and settings mutation. The existing D1 audit table is append-only.

## Provider credential boundary

The browser form deliberately has no API-key field. Model metadata rejects unknown fields such as apiKey. The D1 schema has no credential column, and the admin UI never reads or displays secret values.

A real provider adapter must be implemented and reviewed before any model can be served to visitors. A provider credential, after all provider terms, privacy, eligibility and guardian requirements have been reviewed, belongs in an encrypted Cloudflare Worker Secret—not in D1, source control, HTML, browser storage or a public settings form.

Official guidance: https://developers.cloudflare.com/workers/configuration/secrets/

The provider/model records created here remain in draft, pending_review or disabled status. There is intentionally no available status in migration 0019, and the public Chat Gateway does not load this metadata yet.

## Quota boundary

The admin panel saves a proposed Guest policy. It is not active against live traffic: /api/chat/v1/completions still fails closed with 503 gateway_not_configured, and the D1 quota manager still receives server-owned policy. Do not describe the stored settings as a live spend cap.

Request/input/output quotas are usage ceilings, not currency-denominated spending limits. A future release needs provider-specific rate-card calculations and a separate monetary circuit breaker before any shared key is used.

## Data and release boundaries

- Migration 0019_admin_control_center.sql is additive and is covered by local D1 migration tests only.
- It has not been applied to Preview or Production.
- No Cloudflare Access application, Worker variable, Worker Secret, Provider account, API credential or domain policy has been created or changed by this source work.
- No Preview or Production Worker has been deployed.
- No PR or merge has been created.
- The admin dashboard does not claim that public user accounts exist. FARASOO's current public chat identity is a Guest session, not a registered-user account.
- The saved site-maintenance setting is metadata only; it is not wired to block public traffic.

Before enabling a production admin release, independently verify both Access path applications, both audiences, the exact allowlist, Preview behavior, audit behavior, rollback and the current application security/privacy notices.
