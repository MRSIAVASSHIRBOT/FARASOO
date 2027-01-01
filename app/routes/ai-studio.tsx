import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Route } from "./+types/ai-studio";
import { createSocialMetadata } from "../lib/seo";

const title="FARASOO AI Studio | استودیوی هوش مصنوعی فراسو";
const description="محیط یکپارچهٔ گفت‌وگو و مدیریت اتصال‌های امن ارائه‌دهندگان هوش مصنوعی.";
export const meta:Route.MetaFunction=({location})=>[
 {title},{name:"description",content:description},{name:"robots",content:"noindex,follow"},
 ...createSocialMetadata(title,description,location.pathname),
];

const STORAGE_KEY="farasoo-ai-studio-v2";
type ProviderKey="openai"|"anthropic"|"google"|"deepseek";
type ProviderModel={id:string;name:string};
type ProviderConnection={
 id:string;providerKey:ProviderKey;displayName:string;defaultModel:string|null;
 status:"active"|"disabled"|"needs_reauth";lastTestAt:string|null;createdAt:string;updatedAt:string;
};
type ChatMessage={id:string;role:"user"|"assistant";content:string;createdAt:number;usage?:{inputTokens:number;outputTokens:number}};
type ChatSession={id:string;title:string;messages:ChatMessage[];updatedAt:number};
type CloudContextItem={id:string;title:string;sourceName?:string|null};
const PROVIDERS:{id:ProviderKey;name:string}[]=[
 {id:"openai",name:"OpenAI"},{id:"anthropic",name:"Anthropic"},{id:"google",name:"Google Gemini"},{id:"deepseek",name:"DeepSeek"},
];
const styles=".ai-studio-page{max-width:1280px;margin:0 auto;padding:48px 24px 80px}.ai-studio-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding-bottom:26px;border-bottom:1px solid var(--line)}.ai-studio-heading h1{margin:12px 0 8px;font-size:clamp(32px,5vw,54px);line-height:1.55;letter-spacing:-1px}.ai-studio-heading h1 em{color:var(--accent);font-style:normal}.ai-studio-heading p{margin:0;color:var(--muted);font-size:12px;line-height:2}.ai-studio-pill{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--line);border-radius:999px;color:var(--muted);font-size:10px;white-space:nowrap}.ai-studio-pill i{width:7px;height:7px;border-radius:50%;background:#579a76}.ai-studio-layout{display:grid;grid-template-columns:300px minmax(0,1fr);gap:18px;padding-top:20px}.ai-studio-sidebar,.ai-studio-chat{min-width:0;border:1px solid var(--line);border-radius:18px;background:var(--panel)}.ai-studio-sidebar{display:flex;flex-direction:column;gap:15px;padding:14px}.ai-studio-section{display:flex;flex-direction:column;gap:10px}.ai-studio-section h2{font-size:13px;margin:0}.ai-studio-new-chat,.ai-studio-button{padding:10px 12px;border:1px solid var(--accent);border-radius:9px;background:var(--accent-soft);color:var(--text);font:inherit;font-size:10px;cursor:pointer}.ai-studio-button.primary{background:var(--accent);color:var(--accent-ink)}.ai-studio-button:disabled{opacity:.45;cursor:not-allowed}.ai-studio-field{display:flex;flex-direction:column;gap:6px}.ai-studio-field label{color:var(--muted);font-size:10px}.ai-studio-field input,.ai-studio-field select{width:100%;min-width:0;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--bg2);color:var(--text);font:inherit;font-size:10px}.ai-studio-field input::placeholder{color:var(--faint)}.ai-studio-connections{display:flex;flex-direction:column;gap:8px}.ai-studio-connection{padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--bg2)}.ai-studio-connection.is-selected{border-color:var(--accent)}.ai-studio-connection-main{display:flex;align-items:center;justify-content:space-between;gap:8px}.ai-studio-connection-main button{border:0;background:transparent;color:var(--text);font:inherit;font-size:10px;text-align:right;cursor:pointer}.ai-studio-connection small{display:block;margin-top:5px;color:var(--muted);font-size:9px}.ai-studio-connection-actions{display:flex;gap:6px;margin-top:8px}.ai-studio-connection-actions button{padding:5px 7px;border:1px solid var(--line);border-radius:7px;background:transparent;color:var(--muted);font:inherit;font-size:9px;cursor:pointer}.ai-studio-history{display:flex;flex-direction:column;gap:5px;max-height:200px;overflow:auto}.ai-studio-history button{width:100%;padding:9px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--muted);font:inherit;font-size:10px;text-align:right;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ai-studio-history button[aria-current=true]{border-color:var(--line);background:var(--bg2);color:var(--text)}.ai-studio-status{padding:10px;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--muted);font-size:10px;line-height:2}.ai-studio-status.error{border-color:#b56b6b}.ai-studio-status.success{border-color:#579a76}.ai-studio-chat{display:flex;min-height:680px;flex-direction:column;overflow:hidden}.ai-studio-toolbar{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:13px 16px;border-bottom:1px solid var(--line)}.ai-studio-toolbar label{color:var(--muted);font-size:10px}.ai-studio-toolbar select{max-width:240px;min-width:120px;padding:9px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg2);color:var(--text);font:inherit;font-size:10px}.ai-studio-toolbar select:disabled{opacity:.5}.ai-studio-provider-state{margin-right:auto;color:var(--faint);font-size:9px}.ai-studio-actions{display:flex;gap:6px;flex-wrap:wrap}.ai-studio-actions button{padding:7px 8px;border:1px solid var(--line);border-radius:7px;background:var(--bg2);color:var(--muted);font:inherit;font-size:9px;cursor:pointer}.ai-studio-messages{display:flex;flex:1;flex-direction:column;gap:14px;padding:20px;overflow:auto}.ai-studio-message{max-width:min(90%,760px);padding:13px 15px;border:1px solid var(--line);border-radius:13px;background:var(--bg2)}.ai-studio-message.is-user{align-self:flex-start;background:var(--accent-soft)}.ai-studio-message.is-assistant{align-self:flex-end}.ai-studio-message-role{display:block;margin-bottom:6px;color:var(--accent);font-size:9px;font-weight:700}.ai-studio-message p{margin:0;color:var(--text);font-size:11px;line-height:2.2;white-space:pre-wrap;overflow-wrap:anywhere}.ai-studio-message-edit{margin-top:8px;padding:4px 7px;border:1px solid var(--line);border-radius:6px;background:transparent;color:var(--muted);font:inherit;font-size:9px;cursor:pointer}.ai-studio-message-edit:disabled{opacity:.4}.ai-studio-message small{display:block;margin-top:8px;color:var(--faint);font-size:8px}.ai-studio-composer{margin:0 14px 14px;padding:11px;border:1px solid var(--line2);border-radius:13px;background:var(--bg2)}.ai-studio-composer textarea{display:block;width:100%;min-height:78px;resize:vertical;border:0;outline:0;background:transparent;color:var(--text);font:inherit;font-size:12px;line-height:2}.ai-studio-composer textarea::placeholder{color:var(--faint)}.ai-studio-composer-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:9px;border-top:1px solid var(--line)}.ai-studio-composer-footer span{color:var(--faint);font-size:9px}.ai-studio-composer-footer button{padding:9px 13px;border:1px solid var(--accent);border-radius:8px;background:var(--accent);color:var(--accent-ink);font:inherit;font-size:10px;cursor:pointer}.ai-studio-composer-footer button:disabled{opacity:.45;cursor:not-allowed}.ai-studio-security-note{max-width:1000px;margin:16px 0 0;color:var(--faint);font-size:9px;line-height:2.2}.ai-studio-inline-link{color:var(--accent);text-decoration:underline;text-underline-offset:3px}@media(max-width:850px){.ai-studio-page{padding:32px 16px 56px}.ai-studio-heading{align-items:flex-start;flex-direction:column;gap:12px}.ai-studio-layout{grid-template-columns:1fr}.ai-studio-sidebar{gap:12px}.ai-studio-chat{min-height:560px}.ai-studio-toolbar select{flex:1;max-width:none}.ai-studio-provider-state{width:100%;margin-right:0}.ai-studio-messages{padding:14px}.ai-studio-message{max-width:97%}.ai-studio-composer{margin:0 9px 9px}}";

const createSession=():ChatSession=>({
 id:"chat-"+Date.now()+"-"+Math.random().toString(36).slice(2,8),
 title:"گفت‌وگوی تازه",
 messages:[{id:"welcome-"+Date.now(),role:"assistant",createdAt:Date.now(),content:"به FARASOO AI Studio خوش آمدید. برای شروع، یک اتصال API امن انتخاب کنید. کلیدها در مرورگر ذخیره نمی‌شوند و فقط به‌صورت رمزگذاری‌شده در سمت سرور نگهداری خواهند شد."}],
 updatedAt:Date.now(),
});
function providerName(key:ProviderKey):string{return PROVIDERS.find(p=>p.id===key)?.name||key;}

export default function AiStudio(){
 const [sessions,setSessions]=useState<ChatSession[]>([]);
 const [activeId,setActiveId]=useState("");
 const [draft,setDraft]=useState("");
 const [editingMessageId,setEditingMessageId]=useState("");
 const [hydrated,setHydrated]=useState(false);
 const [authState,setAuthState]=useState<"loading"|"disabled"|"access-required"|"signed-in"|"error">("loading");
 const [connections,setConnections]=useState<ProviderConnection[]>([]);
 const [selectedConnectionId,setSelectedConnectionId]=useState("");
 const [models,setModels]=useState<ProviderModel[]>([]);
 const [selectedModelId,setSelectedModelId]=useState("");
 const [cloudMemories,setCloudMemories]=useState<CloudContextItem[]>([]);
 const [cloudKnowledge,setCloudKnowledge]=useState<CloudContextItem[]>([]);
 const [selectedMemoryIds,setSelectedMemoryIds]=useState<string[]>([]);
 const [selectedKnowledgeIds,setSelectedKnowledgeIds]=useState<string[]>([]);
 const [providerKey,setProviderKey]=useState<ProviderKey>("openai");
 const [displayName,setDisplayName]=useState("");
 const [apiKey,setApiKey]=useState("");
 const [connectionBusy,setConnectionBusy]=useState(false);
 const [sending,setSending]=useState(false);
 const abortControllerRef=useRef<AbortController|null>(null);
 const [statusMessage,setStatusMessage]=useState("");
 const [statusKind,setStatusKind]=useState<"error"|"success"|"info">("info");

 useEffect(()=>{
  try{
   const raw=window.localStorage.getItem(STORAGE_KEY);
   const saved=raw?JSON.parse(raw) as {sessions?:ChatSession[];activeId?:string}:null;
   if(saved?.sessions?.length){
    setSessions(saved.sessions);
    setActiveId(saved.sessions.some(s=>s.id===saved.activeId)?saved.activeId!:saved.sessions[0].id);
   }else{const first=createSession();setSessions([first]);setActiveId(first.id);}
  }catch{const first=createSession();setSessions([first]);setActiveId(first.id);}
  finally{setHydrated(true);}
 },[]);
 useEffect(()=>{
  if(!hydrated)return;
  try{window.localStorage.setItem(STORAGE_KEY,JSON.stringify({sessions,activeId}));}
  catch{/* Current chat remains available when browser storage is disabled or full. */}
 },[sessions,activeId,hydrated]);

 async function refreshConnections(){
  setAuthState("loading");
  try{
   // The provider endpoint already verifies the session and eligibility.
   // Avoid a serial get-session request for authenticated users.
   const response=await fetch("/api/provider-connections",{credentials:"same-origin",headers:{accept:"application/json"}});
   if(response.status===503){setAuthState("disabled");return;}
   if(response.status===401){
    // Keep the UI independent from eligibility internals. The server remains
    // authoritative and applies all account and provider eligibility checks.
    setAuthState("access-required");
    return;
   }
   if(!response.ok){setAuthState("error");return;}
   const data=await response.json() as {connections:ProviderConnection[]};
   setConnections(data.connections||[]);
   setAuthState("signed-in");
   if(!selectedConnectionId&&data.connections?.length){
    setSelectedConnectionId(data.connections[0].id);
    setSelectedModelId(data.connections[0].defaultModel||"");
   }
  }catch{setAuthState("error");}
 }
 useEffect(()=>{void refreshConnections();},[]);
 useEffect(()=>{
  if(authState!=="signed-in")return;
  let cancelled=false;
  void(async()=>{
   try{
    const response=await fetch("/api/ai-studio/data?kind=library",{credentials:"same-origin",headers:{accept:"application/json"}});
    if(!response.ok)return;
    const data=await response.json() as {memories?:CloudContextItem[];knowledge?:CloudContextItem[]};
    if(cancelled)return;
    setCloudMemories(data.memories||[]);setCloudKnowledge(data.knowledge||[]);
   }catch{/* Cloud context remains optional when the private library is unavailable. */}
  })();
  return()=>{cancelled=true;};
 },[authState]);

 async function loadModels(connectionId:string){
  setModels([]);setSelectedModelId("");
  if(!connectionId)return;
  try{
   const response=await fetch("/api/provider-connections/"+encodeURIComponent(connectionId)+"/models",{credentials:"same-origin",headers:{accept:"application/json"}});
   if(!response.ok){setModels([]);setStatusMessage("دریافت فهرست مدل‌ها انجام نشد.");setStatusKind("error");return;}
   const data=await response.json() as {models:ProviderModel[];defaultModel:string|null};
   setModels(data.models||[]);
   const selected=(data.defaultModel&&data.models?.some(m=>m.id===data.defaultModel)?data.defaultModel:"")||(data.models?.[0]?.id||"");
   setSelectedModelId(selected);
  }catch{setModels([]);setStatusMessage("ارتباط با فهرست مدل‌ها برقرار نشد.");setStatusKind("error");}
 }
 useEffect(()=>{if(authState==="signed-in"&&selectedConnectionId)void loadModels(selectedConnectionId);},[authState,selectedConnectionId]);

 const active=sessions.find(s=>s.id===activeId)||sessions[0];
 const selectedConnection=connections.find(c=>c.id===selectedConnectionId)||null;

 function newChat(){
  const next=createSession();setSessions(current=>[next,...current]);setActiveId(next.id);setDraft("");
 }
 async function addConnection(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(connectionBusy||!apiKey.trim())return;
  setConnectionBusy(true);setStatusMessage("");
  try{
   const response=await fetch("/api/provider-connections",{
    method:"POST",credentials:"same-origin",headers:{"content-type":"application/json",accept:"application/json"},
    body:JSON.stringify({providerKey,displayName:displayName.trim()||providerName(providerKey),credential:apiKey}),
   });
   const data=await response.json().catch(()=>({})) as {connection?:ProviderConnection;models?:ProviderModel[];error?:string};
   if(!response.ok||!data.connection){
    setStatusMessage(data.error||"ذخیرهٔ اتصال انجام نشد.");setStatusKind("error");return;
   }
   setConnections(current=>[data.connection!,...current]);
   setSelectedConnectionId(data.connection.id);
   setModels(data.models||[]);
   setSelectedModelId(data.connection.defaultModel||(data.models?.[0]?.id||""));
   setDisplayName("");
   setStatusMessage("اتصال با موفقیت آزموده و به‌صورت رمزگذاری‌شده ذخیره شد.");
   setStatusKind("success");
  }catch{setStatusMessage("ارتباط با سرویس اتصال برقرار نشد.");setStatusKind("error");}
  finally{setApiKey("");setConnectionBusy(false);}
 }
 async function testConnection(connectionId:string){
  setConnectionBusy(true);setStatusMessage("");
  try{
   const response=await fetch("/api/provider-connections/"+encodeURIComponent(connectionId)+"/test",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"}});
   const data=await response.json().catch(()=>({})) as {ok?:boolean;error?:string;modelsAvailable?:number};
   if(response.ok&&data.ok){
    setStatusMessage("اتصال فعال است؛ "+String(data.modelsAvailable||0)+" مدل در دسترس است.");
    setStatusKind("success");
    setConnections(current=>current.map(c=>c.id===connectionId?{...c,status:"active",lastTestAt:new Date().toISOString()}:c));
   }else{setStatusMessage(data.error||"آزمون اتصال موفق نبود.");setStatusKind("error");}
  }catch{setStatusMessage("آزمون اتصال انجام نشد.");setStatusKind("error");}
  finally{setConnectionBusy(false);}
 }
 async function deleteConnection(connectionId:string){
  if(!window.confirm("این اتصال و کلید رمزگذاری‌شدهٔ آن حذف شود؟"))return;
  setConnectionBusy(true);setStatusMessage("");
  try{
   const response=await fetch("/api/provider-connections/"+encodeURIComponent(connectionId),{method:"DELETE",credentials:"same-origin",headers:{"content-type":"application/json"}});
   if(!response.ok){setStatusMessage("حذف اتصال انجام نشد.");setStatusKind("error");return;}
   const remaining=connections.filter(c=>c.id!==connectionId);
   setConnections(remaining);
   if(selectedConnectionId===connectionId){setSelectedConnectionId(remaining[0]?.id||"");setModels([]);setSelectedModelId("");}
   setStatusMessage("اتصال حذف شد.");setStatusKind("success");
  }catch{setStatusMessage("حذف اتصال انجام نشد.");setStatusKind("error");}
  finally{setConnectionBusy(false);}
 }
 async function chooseModel(modelId:string){
  setSelectedModelId(modelId);
  if(!selectedConnectionId)return;
  try{
   const response=await fetch("/api/provider-connections/"+encodeURIComponent(selectedConnectionId),{
    method:"PATCH",credentials:"same-origin",headers:{"content-type":"application/json"},
    body:JSON.stringify({defaultModel:modelId}),
   });
   if(!response.ok){setStatusMessage("ذخیرهٔ مدل پیش‌فرض انجام نشد.");setStatusKind("error");}
   else setConnections(current=>current.map(c=>c.id===selectedConnectionId?{...c,defaultModel:modelId}:c));
  }catch{setStatusMessage("ذخیرهٔ مدل پیش‌فرض انجام نشد.");setStatusKind("error");}
 }
 async function submitMessage(rawContent:string,requestedEditId=""){
  const content=rawContent.trim();
  if(!content||!active||sending)return;
  if(!selectedConnectionId||!selectedModelId){setStatusMessage("ابتدا اتصال و مدل را انتخاب کنید.");setStatusKind("error");return;}
  const now=Date.now();
  const editIndex=requestedEditId?active.messages.findIndex(m=>m.id===requestedEditId&&m.role==="user"):-1;
  const userMessage:ChatMessage={id:editIndex>=0?requestedEditId:"msg-"+now,role:"user",content,createdAt:now};
  const priorMessages=editIndex>=0?active.messages.slice(0,editIndex):active.messages;
  const fullConversation:ChatMessage[]=[...priorMessages.filter(m=>!m.id.startsWith("welcome-")),userMessage];
  const conversation:ChatMessage[]=[];
  let contextBytes=48*1024;
  for(let index=fullConversation.length-1;index>=0&&conversation.length<50;index--){
   const message=fullConversation[index];
   const bytes=new TextEncoder().encode(message.content).byteLength+32;
   if(bytes>contextBytes)break;
   contextBytes-=bytes;conversation.unshift(message);
  }
  const providerConversation=conversation.map(({role,content})=>({role,content}));
  setSessions(current=>current.map(s=>s.id===active.id?{...s,title:s.messages.length<=1?content.slice(0,42):s.title,messages:editIndex>=0?[...s.messages.slice(0,editIndex),userMessage]:[...s.messages,userMessage],updatedAt:now}:s));
  setEditingMessageId("");setDraft("");setSending(true);setStatusMessage("");
  try{
   const controller=new AbortController();
   abortControllerRef.current=controller;
   const response=await fetch("/api/chat/stream",{
    method:"POST",credentials:"same-origin",signal:controller.signal,
    headers:{"content-type":"application/json",accept:"text/event-stream"},
    body:JSON.stringify({connectionId:selectedConnectionId,modelId:selectedModelId,messages:providerConversation,maxOutputTokens:1024,memoryIds:selectedMemoryIds,knowledgeIds:selectedKnowledgeIds}),
   });
   if(!response.ok||!response.body){
    const data=await response.json().catch(()=>({})) as {error?:string};
    throw new Error(data.error||"پاسخ از ارائه‌دهنده دریافت نشد.");
   }
   const replyId="reply-"+Date.now();
   setSessions(current=>current.map(s=>s.id===active.id?{...s,messages:[...s.messages,{id:replyId,role:"assistant",content:"",createdAt:Date.now()}],updatedAt:Date.now()}:s));
   const reader=response.body.getReader(),decoder=new TextDecoder();
   let buffer="",reply="",usage:{inputTokens:number;outputTokens:number}|undefined;
   const applyLine=(line:string)=>{
    if(!line.startsWith("data:"))return;
    let event:{type?:string;text?:string;error?:string;usage?:{inputTokens:number;outputTokens:number}};
    try{event=JSON.parse(line.slice(5).trim()) as typeof event;}catch{return;}
    if(event.type==="delta"&&typeof event.text==="string"){
     reply+=event.text;
     setSessions(current=>current.map(s=>s.id===active.id?{...s,messages:s.messages.map(m=>m.id===replyId?{...m,content:reply}:m),updatedAt:Date.now()}:s));
    }else if(event.type==="done")usage=event.usage;
    else if(event.type==="error")throw new Error(event.error||"پاسخ‌دهی مدل با خطا مواجه شد.");
   };
   while(true){
    const {done,value}=await reader.read();if(done)break;
    buffer+=decoder.decode(value,{stream:true});
    const lines=buffer.split("\n");buffer=lines.pop()||"";
    for(const line of lines)applyLine(line.replace(/\r$/,""));
   }
   if(buffer.trim())applyLine(buffer.trim());
   setSessions(current=>current.map(s=>s.id===active.id?{...s,messages:s.messages.map(m=>m.id===replyId?{...m,usage}:m),updatedAt:Date.now()}:s));
  }catch(error){
   if(!(error instanceof DOMException&&error.name==="AbortError")){
    setStatusMessage(error instanceof Error?error.message:"ارتباط با سرویس گفت‌وگو برقرار نشد.");setStatusKind("error");
   }
  }finally{abortControllerRef.current=null;setSending(false);}
 }
 function sendMessage(event:FormEvent<HTMLFormElement>){event.preventDefault();void submitMessage(draft,editingMessageId);}
 function regenerateResponse(messageId:string){const message=active?.messages.find(m=>m.id===messageId&&m.role==="user");if(message&&!sending)void submitMessage(message.content,message.id);}
 function editMessage(message:ChatMessage){if(sending)return;setEditingMessageId(message.id);setDraft(message.content);}
 function stopGeneration(){abortControllerRef.current?.abort();}
 function deleteSession(id:string){
  const remaining=sessions.filter(s=>s.id!==id);
  if(remaining.length){setSessions(remaining);if(activeId===id)setActiveId(remaining[0].id);}
  else{const fresh=createSession();setSessions([fresh]);setActiveId(fresh.id);}
 }
 function clearCurrent(){
  if(!active)return;
  setSessions(current=>current.map(s=>s.id===active.id?{...s,messages:[createSession().messages[0]],title:"گفت‌وگوی تازه",updatedAt:Date.now()}:s));
 }
 function exportCurrent(){
  if(!active)return;
  const text=active.messages.map(m=>(m.role==="user"?"شما":"دستیار")+":\n"+m.content).join("\n\n");
  const blob=new Blob([text],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download="farasoo-chat.txt";anchor.click();URL.revokeObjectURL(url);
 }

 return <div className="ai-studio-page">
  <style>{styles}</style>
  <header className="ai-studio-heading">
   <div><span className="eyebrow">FARASOO / AI STUDIO</span><h1>یک فضا؛ <em>چند ارائه‌دهنده.</em></h1><p>اتصال امن مدل‌ها، انتخاب مدل و گفت‌وگوی واقعی در یک محیط.</p></div>
   <span className="ai-studio-pill"><i/> {authState==="signed-in"?"اتصال‌های حساب آمادهٔ بررسی":authState==="disabled"?"سرویس هنوز فعال نشده":"نیازمند ورود و دسترسی"}</span>
  </header>
  <div style={{display:"flex",justifyContent:"flex-start",gap:8,flexWrap:"wrap",paddingTop:16}}><a className="ai-studio-button" href="/ai-studio/memory">AS2 · حافظهٔ ابری ↗</a><a className="ai-studio-button" href="/ai-studio/prompts">AS3 · آزمایشگاه پرامپت ↗</a><a className="ai-studio-button" href="/ai-studio/arena">AS4 · میدان مقایسه ↗</a><a className="ai-studio-button" href="/ai-studio/agent">AS5 · عامل هوشمند و ابزارها ↗</a><a className="ai-studio-button" href="/ai-studio/knowledge">AS6 · کتابخانهٔ دانش ↗</a><a className="ai-studio-button" href="/ai-studio/developer">AS7 · استودیوی توسعه‌دهنده ↗</a><a className="ai-studio-button" href="/ai-studio/analytics">AS8 · تحلیل‌گر ↗</a></div>
  <div className="ai-studio-layout">
   <aside className="ai-studio-sidebar">
    <button type="button" className="ai-studio-new-chat" onClick={newChat}>＋ گفت‌وگوی تازه</button>
    <section className="ai-studio-section">
     <span className="eyebrow">API CONNECTIONS</span><h2>اتصال‌های من</h2>
     {authState==="loading"&&<p className="ai-studio-status">در حال بررسی حساب…</p>}
     {authState==="disabled"&&<p className="ai-studio-status">احراز هویت، ارسال ایمیل و کلیدهای امنیتی هنوز در Production فعال نشده‌اند.</p>}
     {authState==="access-required"&&<p className="ai-studio-status">برای مدیریت اتصال‌های خصوصی، ابتدا <a className="ai-studio-inline-link" href="/account">وارد حساب</a> شوید. دسترسی API تابع شرایط لازم حساب و ارائه‌دهنده است؛ FARASOO از شما تصویر مدرک هویتی یا اطلاعات غیرضروری درخواست نمی‌کند.</p>}
     {authState==="error"&&<p className="ai-studio-status error">دریافت وضعیت اتصال‌ها ناموفق بود.</p>}
     {authState==="signed-in"&&<>
      <div className="ai-studio-connections">
       {connections.map(c=><div className={"ai-studio-connection"+(c.id===selectedConnectionId?" is-selected":"")} key={c.id}>
        <div className="ai-studio-connection-main"><button type="button" onClick={()=>setSelectedConnectionId(c.id)}>{c.displayName}</button><span aria-label={c.status}>{c.status==="active"?"●":"○"}</span></div>
        <small>{providerName(c.providerKey)} · {c.defaultModel||"مدل انتخاب نشده"}</small>
        <div className="ai-studio-connection-actions">
         <button type="button" disabled={connectionBusy} onClick={()=>void testConnection(c.id)}>آزمون</button>
         <button type="button" disabled={connectionBusy} onClick={()=>void deleteConnection(c.id)}>حذف</button>
        </div>
       </div>)}
       {!connections.length&&<p className="ai-studio-status">هنوز اتصالی ثبت نشده است.</p>}
      </div>
      <form className="ai-studio-section" onSubmit={(event)=>void addConnection(event)}>
       <h2>افزودن اتصال جدید</h2>
       <div className="ai-studio-field"><label htmlFor="provider-key">ارائه‌دهنده</label><select id="provider-key" value={providerKey} onChange={e=>setProviderKey(e.target.value as ProviderKey)}>{PROVIDERS.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></div>
       <div className="ai-studio-field"><label htmlFor="connection-name">نام اتصال</label><input id="connection-name" value={displayName} onChange={e=>setDisplayName(e.target.value)} maxLength={80} placeholder="مثلاً حساب کاری"/></div>
       <div className="ai-studio-field"><label htmlFor="provider-api-key">کلید API</label><input id="provider-api-key" type="password" autoComplete="off" value={apiKey} onChange={e=>setApiKey(e.target.value)} maxLength={8192} placeholder="کلید فقط برای ارسال امن به سرور"/></div>
       <button className="ai-studio-button primary" type="submit" disabled={connectionBusy||!apiKey.trim()}>{connectionBusy?"در حال بررسی…":"آزمون و ذخیرهٔ رمزگذاری‌شده"}</button>
      </form>
     </>}
     {statusMessage&&<p className={"ai-studio-status "+(statusKind==="error"?"error":statusKind==="success"?"success":"")} role="status">{statusMessage}</p>}
    </section>
    <section className="ai-studio-section">
     <span className="eyebrow">CLOUD CONTEXT</span><h2>حافظه و دانش انتخاب‌شده</h2>
     <p className="ai-studio-security-note">موارد انتخاب‌شده فقط برای همین درخواست به مدل فرستاده می‌شوند.</p>
     {cloudMemories.length>0&&<div className="ai-studio-history">{cloudMemories.map(item=><label key={"m-"+item.id} style={{display:"flex",gap:7,alignItems:"center",fontSize:10}}><input type="checkbox" checked={selectedMemoryIds.includes(item.id)} onChange={e=>setSelectedMemoryIds(old=>e.target.checked?[...old,item.id].slice(-8):old.filter(id=>id!==item.id))}/>{item.title}</label>)}</div>}
     {cloudKnowledge.length>0&&<div className="ai-studio-history">{cloudKnowledge.map(item=><label key={"k-"+item.id} style={{display:"flex",gap:7,alignItems:"center",fontSize:10}}><input type="checkbox" checked={selectedKnowledgeIds.includes(item.id)} onChange={e=>setSelectedKnowledgeIds(old=>e.target.checked?[...old,item.id].slice(-8):old.filter(id=>id!==item.id))}/>{item.title}</label>)}</div>}
     {!cloudMemories.length&&!cloudKnowledge.length&&<p className="ai-studio-status">برای افزودن زمینه، ابتدا در حافظهٔ ابری یا کتابخانهٔ دانش موردی بسازید.</p>}
    </section>
    <section className="ai-studio-section">
     <span className="eyebrow">HISTORY</span><h2>گفت‌وگوهای اخیر</h2>
     <div className="ai-studio-history" aria-label="تاریخچهٔ گفت‌وگوها">
      {sessions.map(s=><button type="button" key={s.id} aria-current={s.id===active?.id} onClick={()=>{setActiveId(s.id);setDraft("");setEditingMessageId("");}}>{s.title}</button>)}
     </div>
    </section>
    <div className="ai-studio-status">تاریخچهٔ گفت‌وگو فقط در همین مرورگر ذخیره می‌شود. کلیدهای API در localStorage ذخیره نمی‌شوند.</div>
   </aside>
   <main className="ai-studio-chat">
    <div className="ai-studio-toolbar">
     <label htmlFor="ai-connection-select">اتصال</label>
     <select id="ai-connection-select" value={selectedConnectionId} disabled={authState!=="signed-in"||!connections.length} onChange={e=>setSelectedConnectionId(e.target.value)}>
      <option value="">انتخاب اتصال</option>{connections.map(c=><option value={c.id} key={c.id}>{c.displayName} · {providerName(c.providerKey)}</option>)}
     </select>
     <label htmlFor="ai-model-select">مدل</label>
     <select id="ai-model-select" value={selectedModelId} disabled={!models.length} onChange={e=>void chooseModel(e.target.value)}>
      <option value="">انتخاب مدل</option>{models.map(m=><option value={m.id} key={m.id}>{m.name}</option>)}
     </select>
     <span className="ai-studio-provider-state">{selectedConnection?providerName(selectedConnection.providerKey):"بدون اتصال انتخاب‌شده"}</span>
     <div className="ai-studio-actions">
      <button type="button" onClick={exportCurrent} disabled={!active}>خروجی TXT</button>
      <button type="button" onClick={clearCurrent} disabled={!active}>پاک‌کردن</button>
      <button type="button" onClick={()=>active&&deleteSession(active.id)} disabled={!active}>حذف نشست</button>
     </div>
    </div>
    <div className="ai-studio-messages" aria-live="polite" aria-label="پیام‌های گفت‌وگو">
     {active?.messages.map(m=><article className={"ai-studio-message "+(m.role==="user"?"is-user":"is-assistant")} key={m.id}>
      <span className="ai-studio-message-role">{m.role==="user"?"شما":providerName(selectedConnection?.providerKey||"openai")}</span>
      <p>{m.content}</p>
      {m.role==="user"&&<button type="button" className="ai-studio-message-edit" disabled={sending} onClick={()=>editMessage(m)}>ویرایش پیام</button>}
      {m.role==="assistant"&&!m.id.startsWith("welcome-")&&<button type="button" className="ai-studio-message-edit" disabled={sending} onClick={()=>{const index=active?.messages.findIndex(item=>item.id===m.id)??-1;const previous=index>=0?active?.messages.slice(0,index).reverse().find(item=>item.role==="user"):undefined;if(previous)regenerateResponse(previous.id);}}>بازسازی پاسخ</button>}
      {m.usage&&<small>ورودی: {m.usage.inputTokens} توکن · خروجی: {m.usage.outputTokens} توکن</small>}
     </article>)}
    </div>
    <form className="ai-studio-composer" onSubmit={(event)=>void sendMessage(event)}>
     <label className="sr-only" htmlFor="ai-studio-prompt">پیام شما</label>
     <textarea id="ai-studio-prompt" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="پیامت را بنویس…" rows={3} maxLength={8000}/>
     <div className="ai-studio-composer-footer"><span>{sending?"در حال دریافت پاسخ…":editingMessageId?"در حال ویرایش پیام قبلی":"پاسخ مدل به‌صورت زنده نمایش داده می‌شود."}</span>{sending&&<button type="button" onClick={stopGeneration}>توقف پاسخ</button>}<button type="submit" disabled={!draft.trim()||!selectedConnectionId||!selectedModelId||sending}>{sending?"در حال ارسال…":editingMessageId?"ارسال مجدد پیام ↗":"ارسال پیام ↗"}</button></div>
    </form>
   </main>
  </div>
  <p className="ai-studio-security-note">دسترسی به اتصال API بر اساس وضعیت حساب و شرایط ارائه‌دهنده کنترل می‌شود. کلیدها فقط در درخواست HTTPS به سرور ارسال و با AES-256-GCM رمزگذاری می‌شوند؛ کلید خام در مرورگر یا تاریخچه ذخیره نمی‌شود. تاریخچهٔ گفت‌وگو در این نسخه محلی است و برای دریافت پاسخ، متن پیام به ارائه‌دهندهٔ انتخاب‌شده ارسال می‌شود.</p>
 </div>;
}
