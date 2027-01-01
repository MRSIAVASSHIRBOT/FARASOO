import type { Route } from "./+types/api.chat.stream";
import { cloudflareContext } from "../lib/cloudflare-context";
import { decryptOwnedProviderCredential, recordProviderUsageEvent } from "../lib/provider-connections.server";
import { streamProviderChat, type ChatMessage } from "../lib/provider-adapters.server";
import { apiJson, enforceProviderLimit, isSameOriginMutation, readBoundedJson, requireProviderAccess } from "../lib/provider-api-security.server";

export async function action({request,context}:Route.ActionArgs) {
  if(request.method!=="POST") return apiJson({error:"Method not allowed."},405);
  if(!isSameOriginMutation(request)) return apiJson({error:"درخواست نامعتبر است."},403);
  const {env}=context.get(cloudflareContext);
  const gate=await requireProviderAccess(request,env);
  if("response" in gate) return gate.response;
  const limited=await enforceProviderLimit(gate.access,"chat",20);
  if(limited) return limited;
  let body:unknown;
  try { body=await readBoundedJson(request,64*1024); }
  catch(error) { return apiJson({error:"بدنهٔ درخواست معتبر نیست."},error instanceof Error&&error.message==="body_too_large"?413:400); }
  if(!body||typeof body!=="object"||Array.isArray(body)) return apiJson({error:"درخواست گفت‌وگو معتبر نیست."},400);
  const data=body as Record<string,unknown>;
  if(typeof data.connectionId!=="string"||!Array.isArray(data.messages)) return apiJson({error:"اتصال یا پیام‌ها مشخص نشده‌اند."},400);
  const started=Date.now();
  let saved:{providerKey:"openai"|"anthropic"|"google"|"deepseek";credential:string;defaultModel:string|null};
  try {
    saved=await decryptOwnedProviderCredential({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:data.connectionId,masterKeyBase64Url:gate.access.masterKey,expectedKeyId:gate.access.keyId});
  } catch { return apiJson({error:"اتصال انتخاب‌شده در دسترس نیست."},404); }
  const modelId=typeof data.modelId==="string"?data.modelId:saved.defaultModel;
  if(!modelId) return apiJson({error:"ابتدا یک مدل برای این اتصال انتخاب کنید."},400);
  let upstream:ReadableStream<Uint8Array>;
  try {
    upstream=await streamProviderChat({providerKey:saved.providerKey,credential:saved.credential,modelId,messages:data.messages as ChatMessage[],maxOutputTokens:typeof data.maxOutputTokens==="number"?data.maxOutputTokens:1024,signal:request.signal});
  } catch(error) {
    if(error instanceof TypeError||error instanceof RangeError) return apiJson({error:"مدل یا پیام‌های ارسالی معتبر نیستند."},400);
    return apiJson({error:"اتصال جریانی به ارائه‌دهنده برقرار نشد."},502);
  }
  const decoder=new TextDecoder();
  let pending="";
  let usage={inputTokens:0,outputTokens:0};
  let terminal:"success"|"error"|"rejected"="success";
  const tracked=upstream.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({
    transform(chunk,controller) {
      pending+=decoder.decode(chunk,{stream:true});
      const lines=pending.split("\n");
      pending=lines.pop()||"";
      for(const line of lines) if(line.startsWith("data:")) {
        try {
          const event=JSON.parse(line.slice(5).trim()) as {type?:string;usage?:{inputTokens?:number;outputTokens?:number}};
          if(event.type==="done"&&event.usage) usage={inputTokens:event.usage.inputTokens||0,outputTokens:event.usage.outputTokens||0};
          if(event.type==="error") terminal="error";
        } catch { /* Ignore non-JSON SSE lines. */ }
      }
      controller.enqueue(chunk);
    },
    async flush() {
      try { await recordProviderUsageEvent({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:data.connectionId as string,providerKey:saved.providerKey,modelId,inputTokens:usage.inputTokens,outputTokens:usage.outputTokens,status:terminal,durationMs:Date.now()-started}); }
      catch { /* Usage persistence must not corrupt an already delivered stream. */ }
    },
  }));
  return new Response(tracked,{headers:{"Content-Type":"text/event-stream; charset=utf-8","Cache-Control":"private, no-store, no-transform","Connection":"keep-alive","X-Accel-Buffering":"no","X-Content-Type-Options":"nosniff"}});
}
