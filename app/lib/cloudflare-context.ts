import { createContext } from "react-router";

export type CloudflareRuntimeContext = {
  env: Env;
  ctx: ExecutionContext;
};

export const cloudflareContext = createContext<CloudflareRuntimeContext>();
