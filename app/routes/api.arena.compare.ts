import type {Route} from "./+types/api.arena.compare";
import {cloudflareContext} from "../lib/cloudflare-context";
import {decryptOwnedProviderCredential,recordProviderUsageEvent} from "../lib/provider-connections.server";
import {requestProviderChat,type ChatMessage} from "../lib/provider-adapters.server";
import {apiJson,enforceProviderLimit,isSameOriginMutation,readBoundedJson,requireProviderAccess} from "../lib/provider-api-security.server";
type Candidate={connectionId:string;modelId:string};
export async function action({request,context}:Route.ActionArgs){
 if(request.method!=="POST")return apiJson({error:"Method not allowed."},405);
 if(!isSameOriginMutation(request))return apiJson({error:"درخواست نامعتبر است."},403);
 const {env}=context.get(cloudflareContext),gate=await requireProviderAccess(request,env);if("response" in gate)return gate.response;
 const limited=await enforceProviderLimit(gate.access,"chat",5);if(limited)return limited;
 let body:unknown;try{body=await readBoundedJson(request,16*1024);}catch(e){return apiJson({error:"بدنهٔ درخواست معتبر نیست."},e instanceof Error&&e.message==="body_too_large"?413:400);}
 if(!body||typeof body!=="object"||Array.isArray(body))return apiJson({error:"درخواست مقایسه معتبر نیست."},400);
 const data=body as Record<string,unknown>,prompt=typeof data.prompt==="string"?data.prompt.trim():"";
 if(!prompt||prompt.length>8000||!Array.isArray(data.candidates)||data.candidates.length<2||data.candidates.length>3)return apiJson({error:"یک prompt معتبر و ۲ تا ۳ مدل لازم است."},400);
 const candidates:Candidate[]=[];
 for(const item of data.candidates){if(!item||typeof item!=="object"||Array.isArray(item))return apiJson({error:"مدل مقایسه معتبر نیست."},400);const c=item as Record<string,unknown>;
  if(typeof c.connectionId!=="string"||typeof c.modelId!=="string"||!/^[A-Za-z0-9._:-]{1,160}$/.test(c.modelId))return apiJson({error:"اتصال یا مدل معتبر نیست."},400);
  candidates.push({connectionId:c.connectionId,modelId:c.modelId});
 }
 if(new Set(candidates.map(c=>c.connectionId+"|"+c.modelId)).size!==candidates.length)return apiJson({error:"مدل‌های مقایسه باید متفاوت باشند."},400);
 const messages:ChatMessage[]=[{role:"user",content:prompt}];
 const results=await Promise.all(candidates.map(async candidate=>{
  const started=Date.now();let providerKey:"openai"|"anthropic"|"google"|"deepseek"|null=null;
  try{
   const saved=await decryptOwnedProviderCredential({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:candidate.connectionId,masterKeyBase64Url:gate.access.masterKey,expectedKeyId:gate.access.keyId});providerKey=saved.providerKey;
   const result=await requestProviderChat({providerKey:saved.providerKey,credential:saved.credential,modelId:candidate.modelId,messages,maxOutputTokens:1024});
   await recordProviderUsageEvent({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:candidate.connectionId,providerKey:saved.providerKey,modelId:candidate.modelId,inputTokens:result.inputTokens||0,outputTokens:result.outputTokens||0,status:"success",durationMs:Date.now()-started});
   return {connectionId:candidate.connectionId,modelId:candidate.modelId,providerKey:saved.providerKey,text:result.text,usage:{inputTokens:result.inputTokens||0,outputTokens:result.outputTokens||0},durationMs:Date.now()-started,status:"success" as const};
  }catch(error){
   if(providerKey)try{await recordProviderUsageEvent({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:candidate.connectionId,providerKey,modelId:candidate.modelId,inputTokens:0,outputTokens:0,status:"error",durationMs:Date.now()-started});}catch{/* Keep provider failure private. */}
   return {connectionId:candidate.connectionId,modelId:candidate.modelId,providerKey,error:error instanceof TypeError||error instanceof RangeError?"مدل یا ورودی معتبر نیست.":"پاسخ این مدل دریافت نشد.",durationMs:Date.now()-started,status:"error" as const};
  }
 }));
 return apiJson({results,completed:results.filter(r=>r.status==="success").length,total:results.length});
}
