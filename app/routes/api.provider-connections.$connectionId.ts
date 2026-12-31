import type { Route } from "./+types/api.provider-connections.$connectionId";
import { cloudflareContext } from "../lib/cloudflare-context";
import { deleteProviderConnection, listProviderConnections, updateProviderConnectionModel, decryptOwnedProviderCredential } from "../lib/provider-connections.server";
import { listProviderModels } from "../lib/provider-adapters.server";
import { apiJson, enforceProviderLimit, isSameOriginMutation, readBoundedJson, requireProviderAccess } from "../lib/provider-api-security.server";

export async function loader({request,context,params}:Route.LoaderArgs) {
  const connectionId=params.connectionId;
  if(!connectionId) return apiJson({error:"اتصال پیدا نشد."},404);
  const {env}=context.get(cloudflareContext);
  const gate=await requireProviderAccess(request,env);
  if("response" in gate) return gate.response;
  const rows=await listProviderConnections(gate.access.db,gate.access.owner.userId);
  const connection=rows.find(row=>row.id===connectionId);
  return connection?apiJson({connection}):apiJson({error:"اتصال پیدا نشد."},404);
}
export async function action({request,context,params}:Route.ActionArgs) {
  const connectionId=params.connectionId;
  if(!connectionId) return apiJson({error:"اتصال پیدا نشد."},404);
  if(!isSameOriginMutation(request)) return apiJson({error:"درخواست نامعتبر است."},403);
  const {env}=context.get(cloudflareContext);
  const gate=await requireProviderAccess(request,env);
  if("response" in gate) return gate.response;
  const limited=await enforceProviderLimit(gate.access,"manage",10);
  if(limited) return limited;
  if(request.method==="DELETE") {
    const deleted=await deleteProviderConnection(gate.access.db,gate.access.owner.userId,connectionId);
    return deleted?apiJson({ok:true}):apiJson({error:"اتصال پیدا نشد."},404);
  }
  if(request.method!=="PATCH") return apiJson({error:"Method not allowed."},405);
  let body:unknown;
  try { body=await readBoundedJson(request,4*1024); }
  catch { return apiJson({error:"بدنهٔ درخواست معتبر نیست."},400); }
  if(!body||typeof body!=="object"||Array.isArray(body)) return apiJson({error:"مدل معتبر نیست."},400);
  const modelId=(body as Record<string,unknown>).defaultModel;
  if(modelId!==null&&typeof modelId!=="string") return apiJson({error:"مدل معتبر نیست."},400);
  try {
    if(typeof modelId==="string") {
      const saved=await decryptOwnedProviderCredential({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:connectionId,masterKeyBase64Url:gate.access.masterKey,expectedKeyId:gate.access.keyId});
      const models=await listProviderModels(saved.providerKey,saved.credential);
      if(!models.some(model=>model.id===modelId)) return apiJson({error:"مدل انتخاب‌شده معتبر نیست."},400);
    }
    const updated=await updateProviderConnectionModel({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:connectionId,modelId:typeof modelId==="string"?modelId:null});
    return updated?apiJson({ok:true}):apiJson({error:"اتصال پیدا نشد."},404);
  } catch {
    return apiJson({error:"به‌روزرسانی اتصال انجام نشد."},400);
  }
}
