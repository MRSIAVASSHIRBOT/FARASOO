/**
 * Owner-scoped D1 repository for provider credentials.
 * Callers MUST derive ownerUserId from a verified server-side auth session.
 * List APIs never return encrypted or plaintext credentials.
 */
import { decryptProviderCredential, encryptProviderCredential, type CredentialEnvelopeV1 } from "./credential-vault.server";
import { PROVIDERS, type ProviderKey } from "./provider-adapters.server";
type ConnectionSummaryRow = {
  id:string; providerKey:ProviderKey; displayName:string; defaultModel:string|null;
  status:"active"|"disabled"|"needs_reauth"; lastTestAt:string|null; createdAt:string; updatedAt:string;
};
type ConnectionRow = {
  id:string; ownerUserId:string; providerKey:ProviderKey; displayName:string; keyId:string;
  credentialCiphertext:string; credentialNonce:string; wrappedDek:string; wrapNonce:string;
  defaultModel:string|null; status:"active"|"disabled"|"needs_reauth"; lastTestAt:string|null;
  createdAt:string; updatedAt:string;
};
export type ProviderConnectionSummary = {
  id:string; providerKey:ProviderKey; providerName:string; displayName:string; defaultModel:string|null;
  status:ConnectionRow["status"]; lastTestAt:string|null; createdAt:string; updatedAt:string;
};
export type PrivateVaultD1 = Pick<D1Database,"prepare">;
function assertOwner(owner:string){if(typeof owner!=="string"||owner.length<1||owner.length>128)throw new TypeError("Invalid owner identity");}
function assertProvider(key:string):asserts key is ProviderKey {if(!Object.prototype.hasOwnProperty.call(PROVIDERS,key))throw new TypeError("Unsupported provider");}
function displayName(value:string){const v=value.trim();if(!v||v.length>80||/[\u0000-\u001f\u007f]/.test(v))throw new TypeError("Invalid connection name");return v;}
function modelId(value:string|null|undefined):string|null {if(value==null||value==="")return null;if(typeof value!=="string"||!/^[A-Za-z0-9._:-]{1,160}$/.test(value))throw new TypeError("Invalid model identifier");return value;}
function summary(row:ConnectionSummaryRow):ProviderConnectionSummary{return {id:row.id,providerKey:row.providerKey,providerName:PROVIDERS[row.providerKey].name,displayName:row.displayName,defaultModel:row.defaultModel,status:row.status,lastTestAt:row.lastTestAt,createdAt:row.createdAt,updatedAt:row.updatedAt};}
function envelope(row:ConnectionRow):CredentialEnvelopeV1{return {version:1,keyId:row.keyId,ciphertext:row.credentialCiphertext,nonce:row.credentialNonce,wrappedDek:row.wrappedDek,wrapNonce:row.wrapNonce};}
export async function createProviderConnection(input:{
 db:PrivateVaultD1;ownerUserId:string;providerKey:ProviderKey;displayName:string;credential:string;
 defaultModel?:string|null;masterKeyBase64Url:string;keyId:string;
}):Promise<ProviderConnectionSummary>{
 assertOwner(input.ownerUserId);assertProvider(input.providerKey);
 const name=displayName(input.displayName),model=modelId(input.defaultModel),id=crypto.randomUUID(),now=new Date().toISOString();
 const context={ownerUserId:input.ownerUserId,connectionId:id,providerKey:input.providerKey};
 const enc=await encryptProviderCredential(input.credential,context,input.masterKeyBase64Url,input.keyId);
 await input.db.prepare("INSERT INTO provider_connections (id,ownerUserId,providerKey,displayName,keyId,credentialCiphertext,credentialNonce,wrappedDek,wrapNonce,defaultModel,status,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?,'active',?,?)")
 .bind(id,input.ownerUserId,input.providerKey,name,enc.keyId,enc.ciphertext,enc.nonce,enc.wrappedDek,enc.wrapNonce,model,now,now).run();
 return {id,providerKey:input.providerKey,providerName:PROVIDERS[input.providerKey].name,displayName:name,defaultModel:model,status:"active",lastTestAt:null,createdAt:now,updatedAt:now};
}
export async function listProviderConnections(db:PrivateVaultD1,ownerUserId:string):Promise<ProviderConnectionSummary[]>{
 assertOwner(ownerUserId);
 const result=await db.prepare("SELECT id,providerKey,displayName,defaultModel,status,lastTestAt,createdAt,updatedAt FROM provider_connections WHERE ownerUserId = ? ORDER BY updatedAt DESC")
 .bind(ownerUserId).all<ConnectionSummaryRow>();
 return result.results.map(summary);
}
export async function decryptOwnedProviderCredential(input:{
 db:PrivateVaultD1;ownerUserId:string;connectionId:string;masterKeyBase64Url:string;expectedKeyId:string;
}):Promise<{providerKey:ProviderKey;credential:string;defaultModel:string|null}>{
 assertOwner(input.ownerUserId);
 if(!/^[A-Za-z0-9_-]{1,128}$/.test(input.connectionId))throw new TypeError("Invalid connection id");
 const row=await input.db.prepare("SELECT id,ownerUserId,providerKey,displayName,keyId,credentialCiphertext,credentialNonce,wrappedDek,wrapNonce,defaultModel,status,lastTestAt,createdAt,updatedAt FROM provider_connections WHERE id = ? AND ownerUserId = ? LIMIT 1")
 .bind(input.connectionId,input.ownerUserId).first<ConnectionRow>();
 if(!row||row.status!=="active")throw new Error("Provider connection unavailable");
 assertProvider(row.providerKey);
 const credential=await decryptProviderCredential(envelope(row),{ownerUserId:input.ownerUserId,connectionId:row.id,providerKey:row.providerKey},input.masterKeyBase64Url,input.expectedKeyId);
 return {providerKey:row.providerKey,credential,defaultModel:row.defaultModel};
}
export async function deleteProviderConnection(db:PrivateVaultD1,ownerUserId:string,connectionId:string):Promise<boolean>{
 assertOwner(ownerUserId);if(!/^[A-Za-z0-9_-]{1,128}$/.test(connectionId))throw new TypeError("Invalid connection id");
 const result=await db.prepare("DELETE FROM provider_connections WHERE id = ? AND ownerUserId = ?").bind(connectionId,ownerUserId).run();
 return (result.meta?.changes??0)>0;
}
export async function updateProviderConnectionModel(input:{db:PrivateVaultD1;ownerUserId:string;connectionId:string;modelId:string|null}):Promise<boolean>{
 assertOwner(input.ownerUserId);if(!/^[A-Za-z0-9_-]{1,128}$/.test(input.connectionId))throw new TypeError("Invalid connection id");
 const model=modelId(input.modelId),now=new Date().toISOString();
 const result=await input.db.prepare("UPDATE provider_connections SET defaultModel = ?, updatedAt = ? WHERE id = ? AND ownerUserId = ?").bind(model,now,input.connectionId,input.ownerUserId).run();
 return (result.meta?.changes??0)>0;
}
export async function recordProviderConnectionTest(input:{db:PrivateVaultD1;ownerUserId:string;connectionId:string;succeeded:boolean}):Promise<boolean>{
 assertOwner(input.ownerUserId);if(!/^[A-Za-z0-9_-]{1,128}$/.test(input.connectionId))throw new TypeError("Invalid connection id");
 const now=new Date().toISOString(),status=input.succeeded?"active":"needs_reauth";
 const result=await input.db.prepare("UPDATE provider_connections SET status = ?, lastTestAt = ?, updatedAt = ? WHERE id = ? AND ownerUserId = ?").bind(status,now,now,input.connectionId,input.ownerUserId).run();
 return (result.meta?.changes??0)>0;
}

export async function recordProviderUsageEvent(input:{
 db:PrivateVaultD1;ownerUserId:string;connectionId:string|null;providerKey:ProviderKey;modelId:string;
 inputTokens:number;outputTokens:number;status:"success"|"error"|"rejected";durationMs:number;
}):Promise<void>{
 assertOwner(input.ownerUserId);
 if(input.connectionId!==null&&!/^[A-Za-z0-9_-]{1,128}$/.test(input.connectionId))throw new TypeError("Invalid connection id");
 assertProvider(input.providerKey);
 if(!/^[A-Za-z0-9._:-]{1,160}$/.test(input.modelId))throw new TypeError("Invalid model identifier");
 const safeTokens=(n:number)=>Number.isInteger(n)&&n>=0&&n<=10_000_000?n:0;
 const duration=Number.isInteger(input.durationMs)&&input.durationMs>=0&&input.durationMs<=300_000?input.durationMs:0;
 await input.db.prepare("INSERT INTO provider_usage_events (id,ownerUserId,connectionId,providerKey,modelId,inputTokens,outputTokens,status,durationMs,createdAt) VALUES (?,?,(SELECT id FROM provider_connections WHERE id = ? AND ownerUserId = ?),?,?,?,?,?,?,?)")
  .bind(crypto.randomUUID(),input.ownerUserId,input.connectionId,input.ownerUserId,input.providerKey,input.modelId,safeTokens(input.inputTokens),safeTokens(input.outputTokens),input.status,duration,new Date().toISOString()).run();
}
