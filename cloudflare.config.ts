import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./workers/app.ts" with { type: "cf-worker" };

export default defineConfig(({ mode }) => {
  const localDevelopment = mode === "development" || mode === "test";
  const databaseId = process.env.FRASO_D1_DATABASE_ID;
  // Dedicated private D1 for authentication and encrypted provider credentials.
  // This database is separate from the public editorial DB by design.
  const privateDatabaseId = "9e790ac3-5159-4883-a1ef-70dcfd6ddbeb";

  // Local development gets an isolated local D1 binding.
  // Production is deliberately unbound until an existing database ID is
  // explicitly supplied; this prevents an accidental deploy from provisioning
  // a remote database as a side effect.
  const databaseBinding = localDevelopment
    ? bindings.d1({
        name: "fraso-editorial-db",
        dev: { remote: false },
      })
    : databaseId
      ? bindings.d1({
          id: databaseId,
          name: "fraso-editorial-db",
        })
      : undefined;

  // Private identity/workspace data must never share the public editorial DB.
  // Local development gets its own isolated local D1; remote environments stay
  // unbound until a dedicated private database ID is explicitly provisioned.
  const privateDatabaseBinding = localDevelopment
    ? bindings.d1({
        name: "fraso-private-db",
        dev: { remote: false },
      })
    : privateDatabaseId
      ? bindings.d1({
          id: privateDatabaseId,
          name: "fraso-private-db",
        })
      : undefined;

  const gatewayBinding = bindings.worker({
    // Cloudflare targets named Worker environments using the
    // <worker-name>-<environment-name> service name. The existing production
    // binding is checked by the deploy preflight before any conflict override.
    worker: localDevelopment
      ? "mr-siavash-ai-gateway"
      : "mr-siavash-ai-gateway-production",
  });

  return {
    worker: {
      name: "mr-siavash-www-ai",
      entrypoint,
      compatibilityDate: "2026-12-16",
      compatibilityFlags: ["nodejs_compat", "fetch_redirect_error"],
      observability: {
        enabled: true,
        redactQueryString: true,
        logs: {
          enabled: true,
          headSamplingRate: 1,
          invocationLogs: true,
          persist: true,
        },
        traces: {
          enabled: false,
        },
      },
      env: {
        GATEWAY: gatewayBinding,
        EMAIL: bindings.sendEmail({}),
        ...(databaseBinding ? { DB: databaseBinding } : {}),
        ...(privateDatabaseBinding ? { PRIVATE_DB: privateDatabaseBinding } : {}),
      },
    },
  };
});
