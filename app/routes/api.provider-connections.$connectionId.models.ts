import type { Route } from "./+types/api.provider-connections.$connectionId.models";
import { cloudflareContext } from "../lib/cloudflare-context";
import { decryptOwnedProviderCredential } from "../lib/provider-connections.server";
import { listProviderModels } from "../lib/provider-adapters.server";
import { apiJson, enforceProviderLimit, requireProviderAccess } from "../lib/provider-api-security.server";

export async function loader({request,context,params}:Route.LoaderArgs) {
  const connectionId=params.connectionId;
  if(!connectionId) return apiJson({error:"اتصال پیدا نشد."},404);
  const {env}=context.get(cloudflareContext);
  const gate=await requireProviderAccess(request,env);
  if("response" in gate) return gate.response;
  const limited=await enforceProviderLimit(gate.access,"models",10);
  if(limited) return limited;
  try {
    const saved=await decryptOwnedProviderCredential({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:connectionId,masterKeyBase64Url:gate.access.masterKey,expectedKeyId:gate.access.keyId});
    const models=await listProviderModels(saved.providerKey,saved.credential);
    return apiJson({models,defaultModel:saved.defaultModel});
  } catch {
    return apiJson({error:"فهرست مدل‌ها در دسترس نیست."},502);
  }
}
