import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";

type MigrationEnv = {
  DB: Parameters<typeof applyD1Migrations>[0];
  TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1];
};

const bindings = env as unknown as MigrationEnv;
await applyD1Migrations(bindings.DB, bindings.TEST_MIGRATIONS);
