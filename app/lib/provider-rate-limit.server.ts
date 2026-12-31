import type { PrivateVaultD1 } from "./provider-connections.server";

/** Atomic per-user sliding-window counter stored in the private D1 database. */
export async function consumeProviderRateLimit(input:{
  db:PrivateVaultD1;ownerUserId:string;scope:"connect"|"models"|"test"|"chat"|"manage";
  limit:number;windowSeconds:number;now?:number;
}):Promise<{allowed:boolean;remaining:number;resetAt:number}> {
  if(!input.ownerUserId||input.ownerUserId.length>128)throw new TypeError("Invalid owner identity");
  if(!Number.isInteger(input.limit)||input.limit<1||input.limit>1000)throw new RangeError("Invalid rate limit");
  if(!Number.isInteger(input.windowSeconds)||input.windowSeconds<1||input.windowSeconds>86400)throw new RangeError("Invalid rate window");
  const now=input.now??Date.now();
  const windowMs=input.windowSeconds*1000;
  const key=input.ownerUserId+":"+input.scope;
  const row=await input.db.prepare(
    "INSERT INTO provider_rate_limits (bucketKey,count,windowStartedAt) VALUES (?,1,?) " +
    "ON CONFLICT(bucketKey) DO UPDATE SET " +
    "count=CASE WHEN provider_rate_limits.windowStartedAt <= ? THEN 1 ELSE provider_rate_limits.count+1 END, " +
    "windowStartedAt=CASE WHEN provider_rate_limits.windowStartedAt <= ? THEN ? ELSE provider_rate_limits.windowStartedAt END " +
    "RETURNING count,windowStartedAt",
  ).bind(key,now,now-windowMs,now-windowMs,now).first<{count:number;windowStartedAt:number}>();
  if(!row)throw new Error("Rate limit store unavailable");
  const resetAt=row.windowStartedAt+windowMs;
  return {allowed:row.count<=input.limit,remaining:Math.max(0,input.limit-row.count),resetAt};
}
