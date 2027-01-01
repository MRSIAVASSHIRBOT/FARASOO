import type { Route } from "./+types/api.developer.run";
import { cloudflareContext } from "../lib/cloudflare-context";
import { decryptOwnedProviderCredential, recordProviderUsageEvent } from "../lib/provider-connections.server";
import { requestProviderChat, type ChatMessage, type ChatRole } from "../lib/provider-adapters.server";
import { apiJson, enforceProviderLimit, isSameOriginMutation, readBoundedJson, requireProviderAccess } from "../lib/provider-api-security.server";
const roles:ChatRole[]=["system","user","assistant"];
function validMessages(value:unknown):ChatMessage[]|null {
 if(!Array.isArray(value)||value.length<1||value.length>20)return null;
 let total=0;const messages:ChatMessage[]=[];
 for(const item of value){if(!item||typeof item!=="object"||Array.isArray(item))return null;const row=item as Record<string,unknown>;
  if(typeof row.role!=="string"||!roles.includes(row.role as ChatRole)||typeof row.content!=="string"||!row.content.trim()||row.content.length>12000)return null;
  total+=new TextEncoder().encode(row.content).byteLength;if(total>40000)return null;
  messages.push({role:row.role as ChatRole,content:row.content});
 }
 return messages.some(m=>m.role==="user")?messages:null;
}
export async function action({request,context}:Route.ActionArgs) {
 if(request.method!=="POST")return apiJson({error:"Method not allowed."},405);
 if(!isSameOriginMutation(request))return apiJson({error:"درخواست نامعتبر است."},403);
 const {env}=context.get(cloudflareContext),gate=await requireProviderAccess(request,env);
 if("response" in gate)return gate.response;
 const limited=await enforceProviderLimit(gate.access,"chat",10);if(limited)return limited;
 let body:unknown;try{body=await readBoundedJson(request,48*1024);}catch(error){return apiJson({error:"بدنهٔ درخواست معتبر نیست."},error instanceof Error&&error.message==="body_too_large"?413:400);}
 if(!body||typeof body!=="object"||Array.isArray(body))return apiJson({error:"درخواست توسعه‌دهنده معتبر نیست."},400);
 const data=body as Record<string,unknown>,messages=validMessages(data.messages);
 if(typeof data.connectionId!=="string"||typeof data.modelId!=="string"||!messages)return apiJson({error:"اتصال، مدل یا پیام‌ها معتبر نیستند."},400);
 const max=data.maxOutputTokens===undefined?1024:data.maxOutputTokens;
 if(typeof max!=="number"||!Number.isInteger(max)||max<128||max>4096)return apiJson({error:"سقف خروجی باید عدد صحیح بین ۱۲۸ تا ۴۰۹۶ باشد."},400);
 let saved:{providerKey:"openai"|"anthropic"|"google"|"deepseek";credential:string;defaultModel:string|null};
 try{saved=await decryptOwnedProviderCredential({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:data.connectionId,masterKeyBase64Url:gate.access.masterKey,expectedKeyId:gate.access.keyId});}catch{return apiJson({error:"اتصال انتخاب‌شده در دسترس نیست."},404);}
 const started=Date.now();let inputTokens=0,outputTokens=0;
 try{const result=await requestProviderChat({providerKey:saved.providerKey,credential:saved.credential,modelId:data.modelId,messages,maxOutputTokens:max});inputTokens=result.inputTokens??0;outputTokens=result.outputTokens??0;
  await recordProviderUsageEvent({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:data.connectionId,providerKey:saved.providerKey,modelId:data.modelId,inputTokens,outputTokens,status:"success",durationMs:Date.now()-started});
  return apiJson({text:result.text,providerKey:saved.providerKey,modelId:data.modelId,usage:{inputTokens,outputTokens},durationMs:Date.now()-started});
 }catch(error){try{await recordProviderUsageEvent({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:data.connectionId,providerKey:saved.providerKey,modelId:data.modelId,inputTokens,outputTokens,status:"error",durationMs:Date.now()-started});}catch{/* Preserve the provider failure. */}
  if(error instanceof TypeError||error instanceof RangeError)return apiJson({error:"مدل، پیام‌ها یا محدودیت خروجی معتبر نیستند."},400);
  return apiJson({error:"اجرای درخواست ناموفق بود؛ اتصال و مدل را بررسی کنید."},502);
 }
}