const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const apiToken = process.env.CLOUDFLARE_API_TOKEN;

if (!accountId || !apiToken) {
  throw new Error("Cloudflare deployment credentials are not configured.");
}

const response = await fetch(
  `https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts/mr-siavash-www-ai/settings`,
  { headers: { Authorization: `Bearer ${apiToken}`, Accept: "application/json" } },
);
if (!response.ok) {
  throw new Error(`Could not inspect current Worker settings (HTTP ${response.status}).`);
}

const payload = await response.json();
if (payload.success !== true || !Array.isArray(payload.result?.bindings)) {
  throw new Error("Cloudflare did not return valid Worker binding metadata.");
}

const bindings = payload.result.bindings;
const byName = new Map(bindings.map((binding) => [binding.name, binding]));
if (byName.size !== bindings.length) {
  throw new Error("Duplicate Worker binding names detected; refusing force upload.");
}

function requireBinding(name, predicate, description) {
  const binding = byName.get(name);
  if (!binding || !predicate(binding)) {
    throw new Error(`Production binding ${name} does not match the verified state: ${description}.`);
  }
}

requireBinding("DB", (b) =>
  b.type === "d1" && b.database_id === "068ba2ba-73ed-4cd7-8a24-ccb11f0fbe18",
"expected existing editorial D1 database");
requireBinding("PRIVATE_DB", (b) =>
  b.type === "d1" && b.database_id === "9e790ac3-5159-4883-a1ef-70dcfd6ddbeb",
"expected existing private auth D1 database");
requireBinding("GATEWAY", (b) =>
  b.type === "service"
    && b.service === "mr-siavash-ai-gateway"
    && b.environment === "production",
"expected existing production gateway service and environment");
requireBinding("EMAIL", (b) => b.type === "send_email", "expected email sending binding");

for (const name of ["BETTER_AUTH_SECRET", "CREDENTIAL_MASTER_KEY", "GOOGLE_CLIENT_ID", "RESEND_API_KEY"]) {
  requireBinding(name, (b) => b.type === "secret_text", "expected existing secret binding");
}

const unexpectedNonSecretBindings = bindings.filter((b) =>
  !["DB", "PRIVATE_DB", "GATEWAY", "EMAIL"].includes(b.name) && b.type !== "secret_text",
);
if (unexpectedNonSecretBindings.length > 0) {
  throw new Error("Unexpected non-secret Worker bindings detected; refusing force upload.");
}

console.log("Preflight passed: existing D1 IDs, EMAIL, production GATEWAY target, and required secret names match the verified state. No secret values were read.");
