import type { Route } from "./+types/api.chat";
import { cloudflareContext } from "../lib/cloudflare-context";
import { decryptOwnedProviderCredential, recordProviderUsageEvent } from "../lib/provider-connections.server";
import { requestProviderChat, type ChatMessage } from "../lib/provider-adapters.server";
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
  catch(error) { return apiJson({error:error instanceof Error&&error.message==="body_too_large"?"درخواست بیش از حد بزرگ است.":"بدنهٔ درخواست معتبر نیست."},error instanceof Error&&error.message==="body_too_large"?413:400); }
  if(!body||typeof body!=="object"||Array.isArray(body)) return apiJson({error:"درخواست گفت‌وگو معتبر نیست."},400);
  const data=body as Record<string,unknown>;
  if(typeof data.connectionId!=="string"||!Array.isArray(data.messages)) return apiJson({error:"اتصال یا پیام‌ها مشخص نشده‌اند."},400);
  const started=Date.now();
  let saved:{providerKey:"openai"|"anthropic"|"google"|"deepseek";credential:string;defaultModel:string|null};
  try {
    saved=await decryptOwnedProviderCredential({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:data.connectionId,masterKeyBase64Url:gate.access.masterKey,expectedKeyId:gate.access.keyId});
  } catch {
    return apiJson({error:"اتصال انتخاب‌شده در دسترس نیست."},404);
  }
  const modelId=typeof data.modelId==="string"?data.modelId:saved.defaultModel;
  if(!modelId) return apiJson({error:"ابتدا یک مدل برای این اتصال انتخاب کنید."},400);
  try {
    const result=await requestProviderChat({
      providerKey:saved.providerKey,
      credential:saved.credential,
      modelId,
      messages:data.messages as ChatMessage[],
      maxOutputTokens:typeof data.maxOutputTokens==="number"?data.maxOutputTokens:1024,
    });
    await recordProviderUsageEvent({
      db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:data.connectionId,
      providerKey:saved.providerKey,modelId,inputTokens:result.inputTokens??0,
      outputTokens:result.outputTokens??0,status:"success",durationMs:Date.now()-started,
    });
    return apiJson({text:result.text,providerKey:saved.providerKey,modelId,usage:{inputTokens:result.inputTokens??0,outputTokens:result.outputTokens??0}});
  } catch(error) {
    try {
      await recordProviderUsageEvent({
        db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:data.connectionId,
        providerKey:saved.providerKey,modelId,inputTokens:0,outputTokens:0,status:"error",durationMs:Date.now()-started,
      });
    } catch { /* Never expose or log provider credentials or prompt contents. */ }
    if(error instanceof TypeError||error instanceof RangeError) return apiJson({error:"مدل یا پیام‌های ارسالی معتبر نیستند."},400);
    return apiJson({error:"درخواست به ارائه‌دهنده ناموفق بود."},502);
  }
}
