import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./workers/app.ts" with { type: "cf-worker" };
import { selectCloudflareD1DatabaseId } from "./app/lib/cloudflare-database-selection.ts";

export default defineConfig(({ mode, isPreview }) => {
  const localDevelopment = mode === "development" || mode === "test";
  // Preview deployments must never inherit the Production database ID.
  // The Preview database is supplied independently by the deployment environment.
  const databaseId = selectCloudflareD1DatabaseId(
    { mode, isPreview },
    {
      preview: process.env.FRASO_PREVIEW_D1_DATABASE_ID,
      production: process.env.FRASO_D1_DATABASE_ID,
    },
  );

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
        GATEWAY: bindings.worker({ worker: "mr-siavash-ai-gateway" }),
        ...(databaseBinding ? { DB: databaseBinding } : {}),
      },
    },
  };
});
