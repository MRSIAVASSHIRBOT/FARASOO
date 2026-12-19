# Workspace data boundary

The current browser workspace is a multi-document library stored in localStorage in the current browser profile. It is not a cloud-synced account feature and does not provide application-level encryption. It supports versioned backup/restore and imports the prior single-note backup format.

The D1 repository in \`app/lib/workspace-repository.ts\` prepares the server-side document data layer. Every operation requires an explicit owner ID and applies that owner ID in the SQL predicate. A document ID alone is never sufficient to read, modify or delete a document.

The repository deliberately has no public route or UI integration yet. A future route must:

1. Validate the server-side session.
2. Obtain the user ID from that verified session, never from a request field.
3. Call the owner-scoped repository.
4. Return only the authenticated user's documents.
5. Apply CSRF/rate-limit controls to write operations and record the appropriate audit events.

The D1 integration tests verify cross-owner read/update/delete isolation using Miniflare's local Workers runtime. They do not create or access a remote database.


The identity framework and rollout gates are documented in [ADR-0001](decisions/0001-authentication-provider.md). Do not wire this repository to route handlers until the session helper returns a verified server-side user ID.
