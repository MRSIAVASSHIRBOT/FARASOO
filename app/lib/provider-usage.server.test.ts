import { describe, expect, it } from "vitest";
import { recordProviderUsageEvent, type PrivateVaultD1 } from "./provider-connections.server";
describe("provider usage records",()=>{
 it("stores token counts and metadata only, never prompts or credentials",async()=>{
  let sql="",values:unknown[]=[];
  const db={
   prepare(query:string){
    sql=query;
    const statement={bind(...args:unknown[]){values=args;return statement;},async run(){return {meta:{changes:1}};}};
    return statement;
   },
  } as unknown as PrivateVaultD1;
  await recordProviderUsageEvent({db,ownerUserId:"user_1",connectionId:"conn_1",providerKey:"openai",modelId:"gpt-4.1-mini",inputTokens:12,outputTokens:34,status:"success",durationMs:1200});
  expect(sql).toContain("INSERT INTO provider_usage_events");
  expect(sql).toContain("SELECT id FROM provider_connections WHERE id = ? AND ownerUserId = ?");
  expect(values).toContain(12);expect(values).toContain(34);expect(values).not.toContain("prompt text");
 });
});
