import { readFile } from "node:fs/promises";

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const token = process.env.CLOUDFLARE_API_TOKEN;
const databaseId = process.env.PRIVATE_D1_DATABASE_ID;
const expectedDatabaseId = "9e790ac3-5159-4883-a1ef-70dcfd6ddbeb";
if (!accountId || !token || databaseId !== expectedDatabaseId) {
  throw new Error("Private D1 migration preflight failed: expected the dedicated production PRIVATE_DB binding and Cloudflare credentials.");
}
const sql = await readFile(new URL("../migrations/private/0001_ai_studio_cloud.sql", import.meta.url), "utf8");
const statements = sql.split(";").map((part) => part.replace(/^--.*$/gm, "").trim()).filter(Boolean);
for (const statement of statements) {
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ sql: statement }),
    signal: AbortSignal.timeout(30_000),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    const errors = Array.isArray(payload?.errors) ? payload.errors.map((item) => String(item?.message || "D1 query failed")).join("; ") : "D1 migration request failed";
    throw new Error(`Private D1 migration failed safely: ${errors.slice(0, 500)}`);
  }
}
process.stdout.write(`Applied ${statements.length} idempotent AI Studio schema statements to the dedicated private D1.\n`);
