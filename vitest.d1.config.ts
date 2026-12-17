import path from "node:path";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig(async () => {
  const migrations = await readD1Migrations(path.join(process.cwd(), "migrations"));

  return {
    plugins: [
      cloudflareTest({
        miniflare: {
          compatibilityDate: "2026-12-16",
          compatibilityFlags: ["nodejs_compat"],
          d1Databases: {
            DB: "fraso-d1-integration-tests",
          },
          bindings: {
            TEST_MIGRATIONS: migrations,
          },
        },
      }),
    ],
    test: {
      include: ["test-d1/**/*.test.ts"],
      setupFiles: ["./test-d1/apply-migrations.ts"],
      clearMocks: true,
    },
  };
});
