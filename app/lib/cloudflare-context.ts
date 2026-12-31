import { createContext } from "react-router";
import type { EditorialD1 } from "./editorial-repository";

export type CloudflareRuntimeContext = {
  // D1 is optional until a local binding or an explicitly configured
  // production database is available.
  env: Env & { DB?: EditorialD1; PRIVATE_DB?: D1Database };
  ctx: ExecutionContext;
};

export const cloudflareContext = createContext<CloudflareRuntimeContext>();
