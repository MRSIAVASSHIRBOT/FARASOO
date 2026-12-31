import type { Route } from "./+types/api.provider-connections.$connectionId.verify";
import { cloudflareContext } from "../lib/cloudflare-context";
import { decryptOwnedProviderCredential, recordProviderConnectionTest } from "../lib/provider-connections.server";
import { testProviderCredential } from "../lib/provider-adapters.server";
import { apiJson, enforceProviderLimit, isSameOriginMutation, requireProviderAccess } from "../lib/provider-api-security.server";

export async function action({request,context,params}:Route.ActionArgs) {
  if(request.method!=="POST") return apiJson({error:"Method not allowed."},405);
  if(!isSameOriginMutation(request)) return apiJson({error:"درخواست نامعتبر است."},403);
  const connectionId=params.connectionId;
  if(!connectionId) return apiJson({error:"اتصال پیدا نشد."},404);
  const {env}=context.get(cloudflareContext);
  const gate=await requireProviderAccess(request,env);
  if("response" in gate) return gate.response;
  const limited=await enforceProviderLimit(gate.access,"test",5);
  if(limited) return limited;
  try {
    const saved=await decryptOwnedProviderCredential({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:connectionId,masterKeyBase64Url:gate.access.masterKey,expectedKeyId:gate.access.keyId});
    const result=await testProviderCredential(saved.providerKey,saved.credential);
    if(result.ok) {
      await recordProviderConnectionTest({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:connectionId,succeeded:true});
      return apiJson({ok:true,modelsAvailable:result.modelsAvailable});
    }
    if(result.status===401||result.status===403) {
      await recordProviderConnectionTest({db:gate.access.db,ownerUserId:gate.access.owner.userId,connectionId:connectionId,succeeded:false});
    }
    return apiJson({ok:false,error:"آزمون اتصال موفق نبود."},result.status===401||result.status===403?400:502);
  } catch {
    return apiJson({ok:false,error:"آزمون اتصال انجام نشد."},502);
  }
}
