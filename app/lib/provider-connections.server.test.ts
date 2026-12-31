import { beforeEach, describe, expect, it } from "vitest";
import {
  createProviderConnection, decryptOwnedProviderCredential, deleteProviderConnection,
  listProviderConnections, recordProviderConnectionTest, updateProviderConnectionModel,
  type PrivateVaultD1,
} from "./provider-connections.server";

function b64(bytes: Uint8Array): string {
  let raw=""; for(const byte of bytes) raw+=String.fromCharCode(byte);
  return btoa(raw).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
}
const masterKey=b64(Uint8Array.from({length:32},(_,i)=>i+7));
const ownerId="user_owner_01";
type Row={
 id:string;ownerUserId:string;providerKey:"openai"|"anthropic"|"google"|"deepseek";displayName:string;
 keyId:string;credentialCiphertext:string;credentialNonce:string;wrappedDek:string;wrapNonce:string;
 defaultModel:string|null;status:"active"|"disabled"|"needs_reauth";lastTestAt:string|null;createdAt:string;updatedAt:string;
};
function mockDb(){
 const rows:Row[]=[];
 const calls:{sql:string;values:unknown[]}[]=[];
 const db={
  prepare(sql:string){
   const call={sql,values:[] as unknown[]};calls.push(call);
   const statement={
    bind(...values:unknown[]){call.values=values;return statement;},
    async run(){
     if(call.sql.startsWith("INSERT INTO provider_connections")){
      const v=call.values as (string|null)[];
      rows.push({id:v[0]!,ownerUserId:v[1]!,providerKey:v[2]! as Row["providerKey"],displayName:v[3]!,keyId:v[4]!,credentialCiphertext:v[5]!,credentialNonce:v[6]!,wrappedDek:v[7]!,wrapNonce:v[8]!,defaultModel:v[9]??null,status:"active",lastTestAt:null,createdAt:v[10]!,updatedAt:v[11]!});
      return {meta:{changes:1}};
     }
     if(call.sql.startsWith("DELETE FROM provider_connections")){
      const i=rows.findIndex(r=>r.id===call.values[0]&&r.ownerUserId===call.values[1]);
      if(i<0)return {meta:{changes:0}};rows.splice(i,1);return {meta:{changes:1}};
     }
     if(call.sql.startsWith("UPDATE provider_connections")){
      const owner=call.values[call.values.length-1],id=call.values[call.values.length-2];
      const row=rows.find(r=>r.id===id&&r.ownerUserId===owner);if(!row)return {meta:{changes:0}};
      if(call.sql.includes("defaultModel")){row.defaultModel=call.values[0] as string|null;row.updatedAt=call.values[1] as string;}
      else {row.status=call.values[0] as Row["status"];row.lastTestAt=call.values[1] as string;row.updatedAt=call.values[2] as string;}
      return {meta:{changes:1}};
     }
     return {meta:{changes:0}};
    },
    async all<T>(){return {results:rows.filter(r=>r.ownerUserId===call.values[0]) as T[]};},
    async first<T>(){return (rows.find(r=>r.id===call.values[0]&&r.ownerUserId===call.values[1]) as T|undefined)??null;},
   };
   return statement;
  },
 };
 return {db:db as unknown as PrivateVaultD1,rows,calls};
}
describe("owner-scoped provider credential repository",()=>{
 let f:ReturnType<typeof mockDb>;
 beforeEach(()=>{f=mockDb();});
 it("stores only encrypted envelope fields and returns safe metadata",async()=>{
  const c=await createProviderConnection({db:f.db,ownerUserId:ownerId,providerKey:"openai",displayName:"Personal OpenAI",credential:"sk-test-secret-value",defaultModel:"gpt-4.1-mini",masterKeyBase64Url:masterKey,keyId:"vault-1"});
  expect(c.providerName).toBe("OpenAI");expect(f.rows).toHaveLength(1);
  expect(f.rows[0].credentialCiphertext).not.toContain("sk-test-secret-value");
  expect(f.rows[0].credentialNonce).toBeTruthy();expect(f.rows[0].wrappedDek).toBeTruthy();
  expect(JSON.stringify(c)).not.toContain("credential");
 });
 it("lists only the requested owner's safe connection metadata",async()=>{
  await createProviderConnection({db:f.db,ownerUserId:ownerId,providerKey:"deepseek",displayName:"DeepSeek",credential:"sk-test-secret-value",masterKeyBase64Url:masterKey,keyId:"vault-1"});
  const list=await listProviderConnections(f.db,ownerId);
  expect(list).toHaveLength(1);expect(list[0].providerKey).toBe("deepseek");
  expect(JSON.stringify(list)).not.toContain("sk-test-secret-value");
  expect(f.calls.at(-1)?.sql).toContain("WHERE ownerUserId = ?");
 });
 it("does not decrypt a connection owned by another user",async()=>{
  const c=await createProviderConnection({db:f.db,ownerUserId:ownerId,providerKey:"anthropic",displayName:"Claude",credential:"sk-ant-test-secret",masterKeyBase64Url:masterKey,keyId:"vault-1"});
  await expect(decryptOwnedProviderCredential({db:f.db,ownerUserId:"another_user",connectionId:c.id,masterKeyBase64Url:masterKey,expectedKeyId:"vault-1"})).rejects.toThrow("Provider connection unavailable");
 });
 it("decrypts only after an owner-scoped lookup",async()=>{
  const c=await createProviderConnection({db:f.db,ownerUserId:ownerId,providerKey:"google",displayName:"Gemini",credential:"google-test-secret",masterKeyBase64Url:masterKey,keyId:"vault-1"});
  const result=await decryptOwnedProviderCredential({db:f.db,ownerUserId:ownerId,connectionId:c.id,masterKeyBase64Url:masterKey,expectedKeyId:"vault-1"});
  expect(result).toEqual({providerKey:"google",credential:"google-test-secret",defaultModel:null});
 });
 it("updates model and test status only for the owner",async()=>{
  const c=await createProviderConnection({db:f.db,ownerUserId:ownerId,providerKey:"openai",displayName:"OpenAI",credential:"sk-test-secret-value",masterKeyBase64Url:masterKey,keyId:"vault-1"});
  await expect(updateProviderConnectionModel({db:f.db,ownerUserId:ownerId,connectionId:c.id,modelId:"gpt-4.1-mini"})).resolves.toBe(true);
  await expect(recordProviderConnectionTest({db:f.db,ownerUserId:ownerId,connectionId:c.id,succeeded:false})).resolves.toBe(true);
  expect(f.rows[0].defaultModel).toBe("gpt-4.1-mini");expect(f.rows[0].status).toBe("needs_reauth");
  await expect(deleteProviderConnection(f.db,"another_user",c.id)).resolves.toBe(false);
 });
 it("rejects unsupported providers and invalid names or model ids",async()=>{
  await expect(createProviderConnection({db:f.db,ownerUserId:ownerId,providerKey:"unknown" as never,displayName:"Name",credential:"some-valid-secret",masterKeyBase64Url:masterKey,keyId:"vault-1"})).rejects.toThrow("Unsupported provider");
  await expect(createProviderConnection({db:f.db,ownerUserId:ownerId,providerKey:"openai",displayName:"   ",credential:"some-valid-secret",masterKeyBase64Url:masterKey,keyId:"vault-1"})).rejects.toThrow("Invalid connection name");
  await expect(updateProviderConnectionModel({db:f.db,ownerUserId:ownerId,connectionId:"conn_1",modelId:"bad model !"})).rejects.toThrow("Invalid model identifier");
 });
});
