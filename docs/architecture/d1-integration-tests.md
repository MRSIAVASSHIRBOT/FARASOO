# D1 integration tests

The project uses two complementary test layers:

- Node + SQLite tests apply the same SQL migration files and exercise repository behavior using a lightweight adapter.
- Workers Vitest tests run inside the Cloudflare Workers runtime with a local Miniflare D1 binding. They use the actual D1 API and apply migrations through \`applyD1Migrations()\`.

The Workers test configuration does not load the production Worker configuration or local developer secrets. It defines only an isolated D1 database binding and a test-only migration binding. No Cloudflare account, remote database ID, or network resource is required.

Run the suite with:

\`\`\`bash
npm run test:d1
\`\`\`

The complete project check runs both test layers after build and typecheck:

\`\`\`bash
npm run check
\`\`\`

The D1 integration suite checks:

- public editorial queries and parameterized slug lookups;
- draft exclusion and relational tags/sources;
- seeded public academy course outlines and counts;
- module and lesson grouping;
- the requirement for both published state and non-empty lesson content.

This is a local Workers-runtime integration test. It is not a production D1 deployment and does not apply migrations to an account database.
