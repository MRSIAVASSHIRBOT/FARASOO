# ADR-0001: Authentication and identity foundation

- **Status:** Accepted for implementation planning; runtime integration is not yet enabled.
- **Decision date:** 2026-12-17
- **Scope:** Public account registration, verified sessions, private Workspace ownership and future learner progress.
- **Current application:** React Router 8.5.4 on Cloudflare Workers with an optional D1 binding.

## Context

The Workspace repository already enforces \`owner_user_id\` in every list, read, update and delete query. It deliberately does not decide who the caller is. A verified server-side identity is required before that repository can be exposed through a route.

The application currently has no authentication endpoint, no dedicated private D1 database, no canonical application domain, no email-delivery provider and no Worker authentication secret. A separate Production D1 database already serves public editorial and academy content; it must not be reused for authentication tables, sessions, private Workspace documents or API credentials. Activating registration before these pieces exist would create an incomplete identity flow and could misrepresent account security.

## Decision

### Authentication framework

Use **Better Auth 1.7.32** as the current stable baseline (released 2026-12-23; checked 2026-12-31). Pin the exact version; do not use the 1.8 beta line. Reconfirm the release and migration behavior immediately before installation. Review the 1.7.32 migration notes, including email-OTP sign-in API changes and adapter delete semantics, before enabling any affected feature.

Better Auth is preferred over a hand-built password/session system. It also provides native Cloudflare D1 support, so a separate third-party Cloudflare adapter is not required for the initial D1-backed account model.

### Database

Provision a **dedicated private D1 database** for authentication tables and private Workspace documents. Bind it separately from the public editorial D1 (for example, `PRIVATE_DB`); never repurpose the existing `DB` binding that serves public articles and academy content. Better Auth's native D1 support can use this dedicated binding directly. Do not introduce a KV session store before there is a measured need. Keep provider API credentials in a separate encrypted credential table within this private database only after the envelope-encryption design and tests are ready.

**Object storage is out of scope.** The product does not currently need user file uploads or media attachments, so do not enable or provision Cloudflare R2. Keep the first account/workspace release text-only and store bounded documents in D1. Revisit object storage only if a concrete file-upload requirement appears.

Generate the authentication schema with the exact installed Better Auth version. Review the generated output, commit it as a numbered SQL migration, and test it against a fresh local D1 database and the Workers/Miniflare integration suite. Do not let an install or CLI command mutate production data.

Cloudflare D1 does not provide interactive transactions. Better Auth's native D1 dialect uses D1 batch operations for its supported atomic workflows; this behavior must remain covered by integration tests.

### Server integration

Create the Better Auth instance from the request's Worker environment, rather than capturing a per-request D1 binding in a module-global singleton. The server configuration must receive the explicit D1 binding, base URL and secret from the Worker environment.

Mount the Better Auth handler under the same-origin \`/api/auth/*\` resource route using React Router loader/action handlers and the standard \`Request\`/\`Response\` interface.

The official Better Auth integration guide currently documents React Router v7. This project uses React Router 8.5.4, so the route pattern must be compiled and integration-tested against the installed v8 framework before the endpoint is considered ready. Do not infer framework compatibility solely from the v7 guide.

### Initial sign-in method

Begin with email and password only. Do not add social OAuth, passkeys, anonymous account creation, public comments, or other identity providers until there is a concrete product need and the corresponding callback/domain configuration is ready.

Require email verification before an email/password account can sign in. The application must provide a real \`sendVerificationEmail\` implementation, plus password-reset email delivery, before enabling sign-up. A placeholder mail callback is not an acceptable production substitute.

### Minimum personal data

Collect only:
- email address for account access and verification;
- a display name needed by the account experience;
- server-generated account and session identifiers.

Do not require a phone number, date of birth, home address, school, or public biography for a basic account. A profile is private by default; any public profile or public activity is a separate opt-in feature.

### Session and origin controls

- Keep CSRF and origin validation enabled.
- Use an explicit allowlist of production origins; do not use wildcard origins.
- Use HTTPS and secure, HttpOnly, SameSite cookies.
- Keep Better Auth's built-in rate limiting enabled and test the actual limits on sign-in, sign-up, verification and reset endpoints.
- Configure trusted proxy/IP handling only after the actual Worker/proxy path is known. Never assume a client-supplied forwarding header is trustworthy.
- Use a high-entropy secret of at least 32 characters from a Worker secret. Never commit it, return it to the browser or store it in source control.
- Set one canonical \`BETTER_AUTH_URL\`; do not derive redirect trust from an arbitrary incoming Host header.

The Worker already enables \`nodejs_compat\`, which is required by Better Auth's use of Node.js APIs.

### Authorization boundary

Authentication only establishes the caller's identity. It does not automatically grant privileges.

- Obtain \`user.id\` from the verified server-side session.
- Pass that value to Workspace repositories as the owner ID.
- Never accept an owner ID or role from a request body, query string, localStorage or other client-controlled field.
- Implement editor/admin permissions as server-side policy checks before adding write routes for content or publishing.
- Log sensitive administrative actions through the existing audit-event model.

## Launch gates — all required

Public registration remains disabled until all of these are true:

1. A deliberate D1 database has been provisioned and its identifier bound to the correct environment.
2. A permanent canonical application domain and \`BETTER_AUTH_URL\` are configured.
3. A high-entropy \`BETTER_AUTH_SECRET\` has been stored as a Worker secret.
4. A transactional email provider is configured, its sender domain is verified, and verification/reset delivery is tested end-to-end.
5. The exact production trusted-origin allowlist and secure-cookie behavior are tested over HTTPS.
6. The authentication migration generated by the locked package version has been reviewed and tested on a fresh local D1 database and a staging database.
7. React Router 8 resource-route compatibility is proven by tests.
8. Privacy, Terms, data-retention, account-deletion and data-export pages/processes have been reviewed before collecting public user data.
9. Rate limiting, brute-force responses, session revocation, expired sessions, verification replay and cross-user Workspace isolation have automated tests.
10. A backup and restore procedure exists for the D1 database.

Until these gates pass, public registration and login are not enabled. The current browser-only scratchpad remains local and is not represented as a synchronized or encrypted account workspace.

## Implementation sequence

1. Confirm the current stable Better Auth release and install the exact version.
2. Generate and review the auth schema migration; run it in isolated local D1.
3. Implement a request-scoped server auth factory with explicit environment inputs.
4. Add the \`/api/auth/*\` resource route and verify loader/action behavior on React Router 8.
5. Implement server-side session helpers and typed session/owner context.
6. Test sign-up verification, sign-in, sign-out, session expiry/revocation and password reset with a test mail transport.
7. Add route guards and admin policy checks; only then connect private Workspace routes.
8. Enable the production feature only after the launch gates and staging checks pass.

## References

- Better Auth installation and schema-generation guide: https://better-auth.com/docs/installation
- Better Auth React Router resource-route pattern: https://better-auth.com/docs/integrations/react-router
- Better Auth email verification: https://better-auth.com/docs/concepts/email
- Better Auth security controls: https://better-auth.com/docs/reference/security
- Better Auth Cloudflare guide: https://better-auth.com/docs/guides/cloudflare
- Better Auth changelog (stable v1.7.32, 2026-12-23): https://better-auth.com/changelog
- Better Auth D1 support announcement: https://better-auth.com/blog/1-5
