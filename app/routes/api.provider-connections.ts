import type { Route } from "./+types/api.provider-connections";
import { cloudflareContext } from "../lib/cloudflare-context";
import { createProviderConnection, listProviderConnections } from "../lib/provider-connections.server";
import { listProviderModels, type ProviderKey } from "../lib/provider-adapters.server";
import { apiJson, enforceProviderLimit, isSameOriginMutation, readBoundedJson, requireProviderAccess } from "../lib/provider-api-security.server";

export async function loader({request,context}:Route.LoaderArgs) {
  const {env}=context.get(cloudflareContext);
  const gate=await requireProviderAccess(request,env);
  if("response" in gate) return gate.response;
  try {
    const connections=await listProviderConnections(gate.access.db,gate.access.owner.userId);
    return apiJson({connections});
  } catch {
    return apiJson({error:"امکان دریافت اتصال‌ها وجود ندارد."},500);
  }
}
export async function action({request,context}:Route.ActionArgs) {
  if(request.method!=="POST") return apiJson({error:"Method not allowed."},405);
  if(!isSameOriginMutation(request)) return apiJson({error:"درخواست نامعتبر است."},403);
  const {env}=context.get(cloudflareContext);
  const gate=await requireProviderAccess(request,env);
  if("response" in gate) return gate.response;
  const limited=await enforceProviderLimit(gate.access,"connect",5);
  if(limited) return limited;
  let body:unknown;
  try { body=await readBoundedJson(request,16*1024); }
  catch(error) { return apiJson({error:error instanceof Error&&error.message==="body_too_large"?"درخواست بیش از حد بزرگ است.":"بدنهٔ درخواست معتبر نیست."},error instanceof Error&&error.message==="body_too_large"?413:400); }
  if(!body||typeof body!=="object"||Array.isArray(body)) return apiJson({error:"اطلاعات اتصال معتبر نیست."},400);
  const data=body as Record<string,unknown>;
  if(typeof data.providerKey!=="string"||typeof data.displayName!=="string"||typeof data.credential!=="string") return apiJson({error:"اطلاعات اتصال ناقص است."},400);
  try {
    const models=await listProviderModels(data.providerKey as ProviderKey,data.credential);
    if(models.length===0) return apiJson({error:"برای این اتصال مدل قابل استفاده‌ای پیدا نشد."},422);
    const defaultModel=typeof data.defaultModel==="string"?data.defaultModel:null;
    if(defaultModel&&!models.some(model=>model.id===defaultModel)) return apiJson({error:"مدل انتخاب‌شده متعلق به این ارائه‌دهنده نیست."},400);
    const connection=await createProviderConnection({
      db:gate.access.db,
      ownerUserId:gate.access.owner.userId,
      providerKey:data.providerKey as ProviderKey,
      displayName:data.displayName,
      credential:data.credential,
      defaultModel,
      masterKeyBase64Url:gate.access.masterKey,
      keyId:gate.access.keyId,
    });
    return apiJson({connection,models},201);
  } catch {
    return apiJson({error:"اتصال تأیید نشد. ارائه‌دهنده و کلید را بررسی کنید."},400);
  }
}
