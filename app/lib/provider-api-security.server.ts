import { getAuthenticatedAdultOwner, isAuthReady } from "./auth.server";
import type { CloudflareRuntimeContext } from "./cloudflare-context";
import { consumeProviderRateLimit } from "./provider-rate-limit.server";

export type ProviderEnv = CloudflareRuntimeContext["env"] & {
  CREDENTIAL_MASTER_KEY?: string;
  CREDENTIAL_KEY_ID?: string;
};
export type ProviderAccess = {
  env:ProviderEnv;
  db:D1Database;
  owner:{userId:string;email:string};
  masterKey:string;
  keyId:string;
};
export function apiJson(payload:unknown,status=200,headers?:HeadersInit):Response {
  const result=new Headers(headers);
  result.set("Cache-Control","no-store");
  result.set("X-Content-Type-Options","nosniff");
  result.set("Referrer-Policy","no-referrer");
  return Response.json(payload,{status,headers:result});
}
export function isSameOriginMutation(request:Request):boolean {
  const origin=request.headers.get("origin");
  if(!origin) return false;
  try {
    const parsed=new URL(origin);
    return parsed.origin===new URL(request.url).origin
      && (parsed.origin==="https://farasoo.cv"||parsed.origin==="https://www.farasoo.cv");
  } catch { return false; }
}
export async function readBoundedJson(request:Request,maxBytes=16*1024):Promise<unknown> {
  if(!request.headers.get("content-type")?.toLowerCase().includes("application/json")) throw new Error("invalid_content_type");
  const reader=request.body?.getReader();
  if(!reader) throw new Error("empty_body");
  const chunks:Uint8Array[]=[];
  let total=0;
  while(true) {
    const {done,value}=await reader.read();
    if(done) break;
    total+=value.byteLength;
    if(total>maxBytes) { await reader.cancel(); throw new Error("body_too_large"); }
    chunks.push(value);
  }
  const bytes=new Uint8Array(total);
  let offset=0;
  for(const chunk of chunks) { bytes.set(chunk,offset); offset+=chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}
export async function requireProviderAccess(request:Request,env:ProviderEnv):Promise<{access:ProviderAccess}|{response:Response}> {
  if(!isAuthReady(env)) return {response:apiJson({error:"Authentication and email verification are not enabled."},503)};
  if(!env.PRIVATE_DB) return {response:apiJson({error:"Private database is unavailable."},503)};
  if(typeof env.CREDENTIAL_MASTER_KEY!=="string"||env.CREDENTIAL_MASTER_KEY.length<40) {
    return {response:apiJson({error:"Credential vault is not configured."},503)};
  }
  let owner:Awaited<ReturnType<typeof getAuthenticatedAdultOwner>>;
  try {
    owner=await getAuthenticatedAdultOwner(request,env);
  } catch(error) {
    console.error("FARASOO_PROVIDER_AUTH_GUARD_FAILED",error instanceof Error?{name:error.name,message:error.message.slice(0,240)}:{name:"UnknownError"});
    return {response:apiJson({error:"Authentication service is temporarily unavailable."},503)};
  }
  if(!owner) return {response:apiJson({error:"Authentication required."},401)};
  return {access:{env,db:env.PRIVATE_DB,owner,masterKey:env.CREDENTIAL_MASTER_KEY,keyId:env.CREDENTIAL_KEY_ID||"vault-1"}};
}
export async function enforceProviderLimit(access:ProviderAccess,scope:"connect"|"models"|"test"|"chat"|"manage",limit:number):Promise<Response|null> {
  const result=await consumeProviderRateLimit({db:access.db,ownerUserId:access.owner.userId,scope,limit,windowSeconds:60});
  if(result.allowed) return null;
  return apiJson({error:"درخواست‌های زیادی ارسال شده است. کمی بعد دوباره تلاش کنید."},429,{"Retry-After":String(Math.max(1,Math.ceil((result.resetAt-Date.now())/1000)))});
}
