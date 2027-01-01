import { createContext } from "react-router";
import type { EditorialD1 } from "./editorial-repository";

export type CloudflareRuntimeContext = {
  // D1 is optional until a local binding or an explicitly configured
  // production database is available.
  env: Env & {
    DB?: EditorialD1;
    PRIVATE_DB?: D1Database;
    BETTER_AUTH_SECRET?: string;
    RESEND_API_KEY?: string;
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
    CREDENTIAL_MASTER_KEY?: string;
    CREDENTIAL_KEY_ID?: string;
    AUTH_ENABLED?: string;
    AUTH_BASE_URL?: string;
    AUTH_EMAIL_FROM?: string;
    AUTH_EMAIL_VERIFIED?: string;
    EMAIL?: { send(message: { from: string; to: string; subject: string; html: string; text: string }): Promise<{ messageId: string }> };
  };
  ctx: ExecutionContext;
};

export const cloudflareContext = createContext<CloudflareRuntimeContext>();
