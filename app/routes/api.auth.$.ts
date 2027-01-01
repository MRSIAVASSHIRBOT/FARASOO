import type { Route } from "./+types/api.auth.$";
import { cloudflareContext } from "../lib/cloudflare-context";
import { createAuth, isAuthReady } from "../lib/auth.server";

function unavailable():Response {
  return Response.json({error:"Authentication is not available yet."},{status:503,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
async function handle(request:Request,context:Route.LoaderArgs["context"]):Promise<Response> {
  const {env}=context.get(cloudflareContext);
  if(!isAuthReady(env)) return unavailable();
  try {
    return await createAuth(env).handler(request);
  } catch (error) {
    console.error("FARASOO_AUTH_HANDLER_FAILED",error instanceof Error?{name:error.name,message:error.message.slice(0,240)}:{name:"UnknownError"});
    return Response.json({error:"Authentication service is temporarily unavailable."},{status:503,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  }
}
export async function loader({request,context}:Route.LoaderArgs) { return handle(request,context); }
export async function action({request,context}:Route.ActionArgs) { return handle(request,context); }
