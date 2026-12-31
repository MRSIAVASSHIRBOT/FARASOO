import type { Route } from "./+types/api.auth.register";
import { cloudflareContext } from "../lib/cloudflare-context";
import { ADULT_TERMS_VERSION, createAuth, isAuthReady } from "../lib/auth.server";

const MAX_BODY_BYTES=16*1024;
async function readBoundedJson(request:Request):Promise<unknown> {
  if(!request.headers.get("content-type")?.toLowerCase().includes("application/json")) throw new Error("invalid_content_type");
  const reader=request.body?.getReader();
  if(!reader) throw new Error("empty_body");
  const chunks:Uint8Array[]=[];
  let total=0;
  while(true) {
    const {done,value}=await reader.read();
    if(done) break;
    total+=value.byteLength;
    if(total>MAX_BODY_BYTES) { await reader.cancel(); throw new Error("body_too_large"); }
    chunks.push(value);
  }
  const bytes=new Uint8Array(total);
  let offset=0;
  for(const chunk of chunks) { bytes.set(chunk,offset); offset+=chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}
function json(payload:unknown,status=200):Response {
  return Response.json(payload,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'"}});
}
function allowedOrigin(request:Request):boolean {
  const origin=request.headers.get("origin");
  if(!origin) return false;
  try {
    const value=new URL(origin).origin;
    return value===new URL(request.url).origin && (value==="https://farasoo.cv" || value==="https://www.farasoo.cv");
  } catch { return false; }
}
export async function action({request,context}:Route.ActionArgs) {
  if(request.method!=="POST") return json({error:"Method not allowed."},405);
  const {env}=context.get(cloudflareContext);
  if(!isAuthReady(env)) return json({error:"ثبت‌نام هنوز فعال نشده است."},503);
  if(!allowedOrigin(request)) return json({error:"درخواست نامعتبر است."},403);
  const length=Number(request.headers.get("content-length")||0);
  if(length>MAX_BODY_BYTES) return json({error:"درخواست بیش از حد بزرگ است."},413);
  let body:unknown;
  try { body=await readBoundedJson(request); } catch(error) { return json({error:error instanceof Error && error.message==="body_too_large"?"درخواست بیش از حد بزرگ است.":"بدنهٔ درخواست معتبر نیست."},error instanceof Error && error.message==="body_too_large"?413:400); }
  if(!body || typeof body!=="object" || Array.isArray(body)) return json({error:"اطلاعات ثبت‌نام معتبر نیست."},400);
  const data=body as Record<string,unknown>;
  const name=typeof data.name==="string"?data.name.trim():"";
  const email=typeof data.email==="string"?data.email.trim().toLowerCase():"";
  const password=typeof data.password==="string"?data.password:"";
  if(name.length<1||name.length>80||/[\u0000-\u001f\u007f]/.test(name)) return json({error:"نام واردشده معتبر نیست."},400);
  if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({error:"نشانی ایمیل معتبر نیست."},400);
  if(password.length<12||password.length>128) return json({error:"گذرواژه باید بین ۱۲ تا ۱۲۸ نویسه باشد."},400);
  if(data.adultConfirmed!==true||data.termsAccepted!==true) return json({error:"برای ثبت‌نام باید خوداظهاری کنید که ۱۸ سال یا بیشتر دارید و شرایط استفاده را پذیرفته‌اید."},400);
  const headers=new Headers();
  for(const key of ["accept","origin","user-agent","cf-connecting-ip"]) {
    const value=request.headers.get(key);
    if(value) headers.set(key,value);
  }
  headers.set("content-type","application/json");
  const payload={name,email,password,adultConfirmedAt:new Date().toISOString(),termsVersion:ADULT_TERMS_VERSION};
  const internalRequest=new Request(new URL("/api/auth/sign-up/email",request.url),{method:"POST",headers,body:JSON.stringify(payload)});
  try {
    return await createAuth(env,true).handler(internalRequest);
  } catch {
    return json({error:"ثبت‌نام در حال حاضر انجام نشد. لطفاً بعداً تلاش کنید."},503);
  }
}
