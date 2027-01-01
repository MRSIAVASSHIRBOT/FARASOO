import type {Route} from "./+types/api.ai-studio.data";
import {cloudflareContext} from "../lib/cloudflare-context";
import {apiJson,enforceProviderLimit,isSameOriginMutation,readBoundedJson,requireProviderAccess} from "../lib/provider-api-security.server";
type Kind="memory"|"knowledge";
const idPattern=/^[A-Za-z0-9_-]{8,128}$/;
function cleanText(value:unknown){return typeof value==="string"?value.trim():"";}
export async function loader({request,context}:Route.LoaderArgs){
 const {env}=context.get(cloudflareContext),gate=await requireProviderAccess(request,env);if("response" in gate)return gate.response;
 const kind=new URL(request.url).searchParams.get("kind")||"library";
 try{
  if(kind==="memory"){
   const id=new URL(request.url).searchParams.get("id");
   if(id){if(!idPattern.test(id))return apiJson({error:"شناسه معتبر نیست."},400);const item=await gate.access.db.prepare("SELECT id,title,content,tagsJson,createdAt,updatedAt FROM ai_studio_memories WHERE id=? AND ownerUserId=? LIMIT 1").bind(id,gate.access.owner.userId).first();return item?apiJson({item}):apiJson({error:"مورد پیدا نشد."},404);}
   const rows=await gate.access.db.prepare("SELECT id,title,tagsJson,createdAt,updatedAt FROM ai_studio_memories WHERE ownerUserId=? ORDER BY updatedAt DESC LIMIT 100").bind(gate.access.owner.userId).all();
   return apiJson({items:rows.results});
  }
  if(kind==="knowledge"){
   const id=new URL(request.url).searchParams.get("id");
   if(id){if(!idPattern.test(id))return apiJson({error:"شناسه معتبر نیست."},400);const item=await gate.access.db.prepare("SELECT id,title,content,sourceName,contentHash,createdAt,updatedAt FROM ai_studio_knowledge WHERE id=? AND ownerUserId=? LIMIT 1").bind(id,gate.access.owner.userId).first();return item?apiJson({item}):apiJson({error:"مورد پیدا نشد."},404);}
   const rows=await gate.access.db.prepare("SELECT id,title,sourceName,contentHash,createdAt,updatedAt FROM ai_studio_knowledge WHERE ownerUserId=? ORDER BY updatedAt DESC LIMIT 100").bind(gate.access.owner.userId).all();
   return apiJson({items:rows.results});
  }
  if(kind==="library"){
   const [memories,knowledge]=await Promise.all([
    gate.access.db.prepare("SELECT id,title,tagsJson,createdAt,updatedAt FROM ai_studio_memories WHERE ownerUserId=? ORDER BY updatedAt DESC LIMIT 100").bind(gate.access.owner.userId).all(),
    gate.access.db.prepare("SELECT id,title,sourceName,contentHash,createdAt,updatedAt FROM ai_studio_knowledge WHERE ownerUserId=? ORDER BY updatedAt DESC LIMIT 100").bind(gate.access.owner.userId).all()
   ]);
   return apiJson({memories:memories.results,knowledge:knowledge.results});
  }
  if(kind==="analytics"){
   const since=new Date(Date.now()-30*86400000).toISOString();
   const [totals,byProvider,daily]=await Promise.all([
    gate.access.db.prepare("SELECT COUNT(*) AS requests,COALESCE(SUM(inputTokens),0) AS inputTokens,COALESCE(SUM(outputTokens),0) AS outputTokens,COALESCE(SUM(durationMs),0) AS durationMs,COALESCE(SUM(CASE WHEN status='success' THEN 1 ELSE 0 END),0) AS successes,COALESCE(SUM(CASE WHEN status='error' THEN 1 ELSE 0 END),0) AS errors FROM provider_usage_events WHERE ownerUserId=? AND createdAt>=?").bind(gate.access.owner.userId,since).first(),
    gate.access.db.prepare("SELECT providerKey,COUNT(*) AS requests,COALESCE(SUM(inputTokens),0) AS inputTokens,COALESCE(SUM(outputTokens),0) AS outputTokens,COALESCE(AVG(durationMs),0) AS avgDurationMs,COALESCE(SUM(CASE WHEN status='success' THEN 1 ELSE 0 END),0) AS successes FROM provider_usage_events WHERE ownerUserId=? AND createdAt>=? GROUP BY providerKey ORDER BY requests DESC").bind(gate.access.owner.userId,since).all(),
    gate.access.db.prepare("SELECT substr(createdAt,1,10) AS day,COUNT(*) AS requests,COALESCE(SUM(inputTokens+outputTokens),0) AS tokens FROM provider_usage_events WHERE ownerUserId=? AND createdAt>=? GROUP BY substr(createdAt,1,10) ORDER BY day ASC").bind(gate.access.owner.userId,since).all()
   ]);
   return apiJson({totals:totals||{requests:0,inputTokens:0,outputTokens:0,durationMs:0,successes:0,errors:0},byProvider:byProvider.results,daily:daily.results,windowDays:30});
  }
  return apiJson({error:"نوع داده معتبر نیست."},400);
 }catch{return apiJson({error:"دریافت اطلاعات انجام نشد."},500);}
}
export async function action({request,context}:Route.ActionArgs){
 if(request.method!=="POST")return apiJson({error:"Method not allowed."},405);
 if(!isSameOriginMutation(request))return apiJson({error:"درخواست نامعتبر است."},403);
 const {env}=context.get(cloudflareContext),gate=await requireProviderAccess(request,env);if("response" in gate)return gate.response;
 const limited=await enforceProviderLimit(gate.access,"manage",30);if(limited)return limited;
 let body:unknown;try{body=await readBoundedJson(request,128*1024);}catch(e){return apiJson({error:"بدنهٔ درخواست معتبر نیست."},e instanceof Error&&e.message==="body_too_large"?413:400);}
 if(!body||typeof body!=="object"||Array.isArray(body))return apiJson({error:"درخواست معتبر نیست."},400);
 const data=body as Record<string,unknown>,kind=data.kind,operation=data.operation;
 if((kind!=="memory"&&kind!=="knowledge")||(operation!=="create"&&operation!=="update"&&operation!=="delete"))return apiJson({error:"عملیات معتبر نیست."},400);
 const owner=gate.access.owner.userId,now=new Date().toISOString();
 if(operation==="delete"){
  if(typeof data.id!=="string"||!idPattern.test(data.id))return apiJson({error:"شناسه معتبر نیست."},400);
  const table=kind==="memory"?"ai_studio_memories":"ai_studio_knowledge";
  const result=await gate.access.db.prepare("DELETE FROM "+table+" WHERE id=? AND ownerUserId=?").bind(data.id,owner).run();
  return (result.meta?.changes||0)>0?apiJson({deleted:true}):apiJson({error:"مورد پیدا نشد."},404);
 }
 const title=cleanText(data.title),content=cleanText(data.content);
 if(!title||!content)return apiJson({error:"عنوان و محتوا الزامی است."},400);
 if(title.length>120||content.length>(kind==="memory"?12000:32000))return apiJson({error:"اندازه محتوا بیش از حد مجاز است."},413);
 if(kind==="memory"){
  const tags=Array.isArray(data.tags)?data.tags.filter(x=>typeof x==="string").slice(0,8).map(x=>cleanText(x).slice(0,32)): [];
  if(operation==="create"){
   const id=crypto.randomUUID();await gate.access.db.prepare("INSERT INTO ai_studio_memories(id,ownerUserId,title,content,tagsJson,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?)").bind(id,owner,title,content,JSON.stringify(tags),now,now).run();
   return apiJson({item:{id,title,content,tagsJson:JSON.stringify(tags),createdAt:now,updatedAt:now}},201);
  }
  if(typeof data.id!=="string"||!idPattern.test(data.id))return apiJson({error:"شناسه معتبر نیست."},400);
  const result=await gate.access.db.prepare("UPDATE ai_studio_memories SET title=?,content=?,tagsJson=?,updatedAt=? WHERE id=? AND ownerUserId=?").bind(title,content,JSON.stringify(tags),now,data.id,owner).run();
  return (result.meta?.changes||0)>0?apiJson({updated:true}):apiJson({error:"مورد پیدا نشد."},404);
 }
 const sourceName=cleanText(data.sourceName).slice(0,160)||null;
 const contentHash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(content)))).map(x=>x.toString(16).padStart(2,"0")).join("");
 if(operation==="create"){
  const id=crypto.randomUUID();await gate.access.db.prepare("INSERT INTO ai_studio_knowledge(id,ownerUserId,title,content,sourceName,contentHash,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?,?)").bind(id,owner,title,content,sourceName,contentHash,now,now).run();
  return apiJson({item:{id,title,content,sourceName,contentHash,createdAt:now,updatedAt:now}},201);
 }
 if(typeof data.id!=="string"||!idPattern.test(data.id))return apiJson({error:"شناسه معتبر نیست."},400);
 const result=await gate.access.db.prepare("UPDATE ai_studio_knowledge SET title=?,content=?,sourceName=?,contentHash=?,updatedAt=? WHERE id=? AND ownerUserId=?").bind(title,content,sourceName,contentHash,now,data.id,owner).run();
 return (result.meta?.changes||0)>0?apiJson({updated:true}):apiJson({error:"مورد پیدا نشد."},404);
}
