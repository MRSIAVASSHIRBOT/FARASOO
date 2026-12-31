import { describe, expect, it } from "vitest";
import { consumeProviderRateLimit } from "./provider-rate-limit.server";
import type { PrivateVaultD1 } from "./provider-connections.server";

function fakeDb(row:{count:number;windowStartedAt:number}|null) {
  let sql="";
  let values:unknown[]=[];
  const db={
    prepare(query:string) {
      sql=query;
      const statement={
        bind(...args:unknown[]) { values=args; return statement; },
        async first<T>() { return row as T|null; },
      };
      return statement;
    },
  };
  return {db:db as unknown as PrivateVaultD1,getSql:()=>sql,getValues:()=>values};
}
describe("provider API rate limits",()=>{
  it("allows a request below the limit and returns remaining capacity",async()=>{
    const f=fakeDb({count:3,windowStartedAt:100_000});
    const result=await consumeProviderRateLimit({db:f.db,ownerUserId:"user_1",scope:"chat",limit:10,windowSeconds:60,now:120_000});
    expect(result).toEqual({allowed:true,remaining:7,resetAt:160_000});
    expect(f.getSql()).toContain("ON CONFLICT(bucketKey) DO UPDATE");
    expect(f.getSql()).toContain("RETURNING count,windowStartedAt");
    expect(f.getValues()[0]).toBe("user_1:chat");
  });
  it("blocks requests after the configured limit",async()=>{
    const f=fakeDb({count:6,windowStartedAt:100_000});
    const result=await consumeProviderRateLimit({db:f.db,ownerUserId:"user_1",scope:"test",limit:5,windowSeconds:60,now:120_000});
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });
  it("rejects invalid limit settings",async()=>{
    const f=fakeDb({count:1,windowStartedAt:100_000});
    await expect(consumeProviderRateLimit({db:f.db,ownerUserId:"user_1",scope:"chat",limit:0,windowSeconds:60,now:120_000})).rejects.toThrow("Invalid rate limit");
  });
});
