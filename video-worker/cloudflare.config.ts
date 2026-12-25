import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "farasoo-video-worker",
    entrypoint,
    compatibilityDate: "2026-12-25",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      headSamplingRate: 1,
      logs: {
        enabled: true,
        headSamplingRate: 1,
        invocationLogs: true,
        persist: true,
      },
      traces: {
        enabled: true,
        headSamplingRate: 0.1,
        persist: true,
      },
    },
    env: {
      SCHEDULER: bindings.durableObject({
        worker: "farasoo-video-worker",
        exportName: "VideoScheduler",
      }),
      ASSETS: bindings.r2({
        name: "farasoo-video-assets",
      }),
    },
    exports: {
      VideoScheduler: exports.durableObject({
        storage: "sqlite",
      }),
    },
  },
});