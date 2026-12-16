import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./workers/app.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "mr-siavash-www-ai",
    entrypoint,
    compatibilityDate: "2026-12-16",
    compatibilityFlags: ["nodejs_compat"],
    observability: { enabled: true },
    env: {
      DB: bindings.d1({
        name: "fraso-editorial-db",
        // Local development must never silently connect to a remote database.
        dev: { remote: false },
      }),
    },
  },
});
