import { useEffect, useMemo, useRef, useState } from "react";
import type { Route } from "./+types/ai-studio-prompts";
import { createSocialMetadata } from "../lib/seo";
import {
  createPromptTemplate, createStarterPrompts, extractPromptVariables, parsePromptLibraryImport,
  renderPromptTemplate, savePromptVersion, serializePromptLibrary, validatePromptLibrary,
  type PromptCategory, type PromptTemplate,
} from "../lib/ai-prompt-lab";

const pageTitle="FARASOO Prompt Lab | آزمایشگاه پرامپت فراسو";
const pageDescription="کتابخانهٔ پرامپت، قالب‌های متغیرپذیر، نسخه‌بندی و آزمایش کنترل‌شدهٔ پرامپت‌ها.";
export const meta:Route.MetaFunction=({location})=>[
  {title:pageTitle},{name:"description",content:pageDescription},{name:"robots",content:"noindex,follow"},
  ...createSocialMetadata(pageTitle,pageDescription,location.pathname),
];
const STORAGE_KEY="farasoo-ai-prompt-library-v1";
type ProviderConnection={id:string;providerKey:string;displayName:string;status:string;defaultModel:string|null};
type ProviderModel={id:string;name:string};
type AuthState="loading"|"ready"|"signed-out"|"not-eligible"|"disabled"|"error";
type RunResult={content:string;durationMs:number;versionLabel:string};
const CATEGORIES:{id:PromptCategory;label:string}[]=[
  {id:"research",label:"پژوهش"},{id:"writing",label:"نویسندگی"},{id:"learning",label:"یادگیری"},
  {id:"engineering",label:"مهندسی"},{id:"planning",label:"برنامه‌ریزی"},{id:"general",label:"عمومی"},
];
const styles=".prompt-lab{max-width:1380px;margin:0 auto;padding:42px 24px 80px;color:var(--text)}.prompt-lab *{box-sizing:border-box}.prompt-lab-head{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;padding-bottom:24px;border-bottom:1px solid var(--line)}.prompt-lab-head h1{margin:12px 0 7px;font-size:clamp(30px,4.5vw,48px);line-height:1.5}.prompt-lab-head h1 em{color:var(--accent);font-style:normal}.prompt-lab-head p{margin:0;color:var(--muted);font-size:12px;line-height:2}.prompt-lab-links,.prompt-lab-top-actions{display:flex;gap:7px;flex-wrap:wrap}.prompt-lab-link,.prompt-lab-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:9px 12px;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--text);font:inherit;font-size:10px;text-decoration:none;cursor:pointer}.prompt-lab-btn.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}.prompt-lab-btn:disabled{opacity:.45;cursor:not-allowed}.prompt-lab-layout{display:grid;grid-template-columns:285px minmax(0,1fr);gap:16px;padding-top:18px}.prompt-lab-panel,.prompt-lab-section{min-width:0;border:1px solid var(--line);border-radius:16px;background:var(--panel);padding:16px}.prompt-lab-library,.prompt-lab-main,.prompt-lab-section{display:flex;flex-direction:column;gap:12px}.prompt-lab-library h2,.prompt-lab-section h2{margin:0;font-size:14px}.prompt-lab-input,.prompt-lab-select,.prompt-lab-textarea{width:100%;min-width:0;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--text);font:inherit;font-size:11px;padding:10px}.prompt-lab-textarea{min-height:220px;resize:vertical;line-height:2;direction:auto}.prompt-lab-input::placeholder,.prompt-lab-textarea::placeholder{color:var(--faint)}.prompt-lab-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.prompt-lab-list{display:flex;flex-direction:column;gap:6px;max-height:680px;overflow:auto}.prompt-lab-item{width:100%;display:flex;flex-direction:column;gap:4px;padding:10px;border:1px solid transparent;border-radius:9px;background:transparent;color:var(--text);text-align:right;font:inherit;cursor:pointer}.prompt-lab-item[aria-current=true]{border-color:var(--accent);background:var(--accent-soft)}.prompt-lab-item strong{font-size:11px}.prompt-lab-item small,.prompt-lab-muted{font-size:9px;color:var(--muted);line-height:1.9}.prompt-lab-field{display:flex;flex-direction:column;gap:6px;min-width:0}.prompt-lab-field label{font-size:10px;color:var(--muted)}.prompt-lab-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.prompt-lab-status,.prompt-lab-warning{padding:10px 12px;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--muted);font-size:10px;line-height:2}.prompt-lab-status.error{border-color:#b56b6b}.prompt-lab-status.success{border-color:#579a76}.prompt-lab-warning{border-right:3px solid var(--accent)}.prompt-lab-version-list{display:flex;gap:7px;flex-wrap:wrap}.prompt-lab-version{padding:7px 9px;border:1px solid var(--line);border-radius:8px;background:var(--bg2);color:var(--muted);font:inherit;font-size:9px;cursor:pointer}.prompt-lab-version[aria-pressed=true]{border-color:var(--accent);color:var(--text);background:var(--accent-soft)}.prompt-lab-result{padding:14px;border:1px solid var(--line);border-radius:11px;background:var(--bg2);min-width:0}.prompt-lab-result h3{margin:0 0 8px;font-size:11px}.prompt-lab-result p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:11px;line-height:2}@media(max-width:900px){.prompt-lab{padding:30px 15px 55px}.prompt-lab-head{align-items:flex-start;flex-direction:column}.prompt-lab-layout{grid-template-columns:1fr}.prompt-lab-list{max-height:260px}.prompt-lab-grid{grid-template-columns:1fr}}";

export default function AiStudioPrompts(){
  const [prompts,setPrompts]=useState<PromptTemplate[]>([]);
  const [selectedId,setSelectedId]=useState("");
  const [ready,setReady]=useState(false);
  const [name,setName]=useState("");const [category,setCategory]=useState<PromptCategory>("general");
  const [description,setDescription]=useState("");const [content,setContent]=useState("");const [versionNote,setVersionNote]=useState("");
  const [query,setQuery]=useState("");const [categoryFilter,setCategoryFilter]=useState<"all"|PromptCategory>("all");
  const [variables,setVariables]=useState<Record<string,string>>({});const [testInput,setTestInput]=useState("");
  const [authState,setAuthState]=useState<AuthState>("loading");const [connections,setConnections]=useState<ProviderConnection[]>([]);
  const [connectionId,setConnectionId]=useState("");const [models,setModels]=useState<ProviderModel[]>([]);const [modelId,setModelId]=useState("");
  const [experimentVersion,setExperimentVersion]=useState("");const [running,setRunning]=useState(false);
  const [resultA,setResultA]=useState<RunResult|null>(null);const [resultB,setResultB]=useState<RunResult|null>(null);
  const [status,setStatus]=useState("");const [statusKind,setStatusKind]=useState<"info"|"success"|"error">("info");
  const fileRef=useRef<HTMLInputElement|null>(null);const abortRef=useRef<AbortController|null>(null);

  useEffect(()=>{
    try{
      const raw=window.localStorage.getItem(STORAGE_KEY);
      const loaded=raw?validatePromptLibrary(JSON.parse(raw)):createStarterPrompts();
      const initial=loaded.length?loaded:createStarterPrompts();setPrompts(initial);setSelectedId(initial[0]?.id||"");
    }catch{
      const initial=createStarterPrompts();setPrompts(initial);setSelectedId(initial[0]?.id||"");
      setStatus("کتابخانهٔ قبلی قابل‌خواندن نبود؛ یک کتابخانهٔ سالم تازه ساخته شد.");setStatusKind("error");
    }finally{setReady(true);}
  },[]);
  useEffect(()=>{
    if(!ready)return;
    try{window.localStorage.setItem(STORAGE_KEY,JSON.stringify(prompts));}
    catch{setStatus("فضای ذخیره‌سازی مرورگر در دسترس نیست؛ از خروجی JSON نسخهٔ پشتیبان بگیرید.");setStatusKind("error");}
  },[prompts,ready]);
  useEffect(()=>{
    let cancelled=false;
    async function loadConnections(){
      try{
        const response=await fetch("/api/provider-connections",{credentials:"same-origin",headers:{accept:"application/json"}});
        if(cancelled)return;
        if(response.status===503){setAuthState("disabled");return;}
        if(response.status===401){
          const session=await fetch("/api/auth/get-session",{credentials:"same-origin",headers:{accept:"application/json"}});
          if(cancelled)return;
          if(session.status===503){setAuthState("disabled");return;}
          const data=await session.json().catch(()=>({})) as {user?:unknown};
          setAuthState(data.user?"not-eligible":"signed-out");return;
        }
        if(!response.ok){setAuthState("error");return;}
        const data=await response.json() as {connections?:ProviderConnection[]};
        if(cancelled)return;
        const active=(data.connections||[]).filter(item=>item.status==="active");
        setConnections(active);setConnectionId(active[0]?.id||"");setAuthState("ready");
      }catch{if(!cancelled)setAuthState("error");}
    }
    void loadConnections();return ()=>{cancelled=true;};
  },[]);
  useEffect(()=>{
    let cancelled=false;
    async function loadModels(){
      setModels([]);setModelId("");
      if(!connectionId||authState!=="ready")return;
      try{
        const response=await fetch("/api/provider-connections/"+encodeURIComponent(connectionId)+"/models",{credentials:"same-origin",headers:{accept:"application/json"}});
        const data=await response.json().catch(()=>({})) as {models?:ProviderModel[];defaultModel?:string|null};
        if(cancelled)return;
        if(response.ok){
          const available=data.models||[];setModels(available);
          setModelId(data.defaultModel&&available.some(item=>item.id===data.defaultModel)?data.defaultModel:(available[0]?.id||""));
        }
      }catch{if(!cancelled)setStatus("دریافت مدل‌ها انجام نشد.");}
    }
    void loadModels();return ()=>{cancelled=true;};
  },[connectionId,authState]);

  const selected=prompts.find(item=>item.id===selectedId)||null;
  const filtered=useMemo(()=>prompts.filter(item=>
    (categoryFilter==="all"||item.category===categoryFilter)&&
    (item.name+" "+item.description+" "+item.content).toLocaleLowerCase().includes(query.toLocaleLowerCase())
  ),[prompts,query,categoryFilter]);
  const promptVariables=useMemo(()=>extractPromptVariables(content),[content]);
  const selectedVersion=selected?.versions.find(item=>String(item.version)===experimentVersion)||null;
  useEffect(()=>{
    if(!selected)return;
    setName(selected.name);setCategory(selected.category);setDescription(selected.description);setContent(selected.content);
    setVersionNote("");setExperimentVersion("");setVariables({});setResultA(null);setResultB(null);
  },[selectedId]);

  function announce(message:string,kind:"info"|"success"|"error"="info"){setStatus(message);setStatusKind(kind);}
  function newPrompt(){
    if(prompts.length>=60){announce("حداکثر ۶۰ پرامپت در کتابخانه نگه‌داری می‌شود.","error");return;}
    const item=createPromptTemplate({name:"پرامپت تازه",category:"general",description:"",content:"هدف: {{goal}}\n\nزمینه و محدودیت‌ها را مشخص کن و پاسخ را ساختاریافته ارائه بده."});
    setPrompts(current=>[item,...current]);setSelectedId(item.id);announce("قالب تازه ساخته شد.","success");
  }
  function savePrompt(){
    if(!selected){announce("ابتدا یک قالب انتخاب کنید.","error");return;}
    try{
      const updated=savePromptVersion(selected,{name,category,description,content,note:versionNote});
      setPrompts(current=>current.map(item=>item.id===selected.id?updated:item));
      announce(updated.versions.length===selected.versions.length?"مشخصات ذخیره شد؛ محتوای نسخه تغییر نکرد.":"نسخهٔ جدید ثبت شد.","success");
    }catch(error){announce(error instanceof Error?error.message:"ذخیره انجام نشد.","error");}
  }
  function deletePrompt(){
    if(!selected||!window.confirm("این قالب و تاریخچهٔ نسخه‌های آن حذف شود؟"))return;
    const next=prompts.filter(item=>item.id!==selected.id);
    if(!next.length){const fresh=createStarterPrompts();setPrompts(fresh);setSelectedId(fresh[0].id);}
    else{setPrompts(next);setSelectedId(next[0].id);}
    announce("قالب حذف شد.","success");
  }
  function duplicatePrompt(){
    if(!selected)return;
    if(prompts.length>=60){announce("حداکثر ۶۰ پرامپت در کتابخانه نگه‌داری می‌شود.","error");return;}
    const copy=createPromptTemplate({name:selected.name+" — کپی",category:selected.category,description:selected.description,content:selected.content,note:"کپی از "+selected.name});
    setPrompts(current=>[copy,...current]);setSelectedId(copy.id);announce("یک کپی مستقل ساخته شد.","success");
  }
  function restoreVersion(version:number){
    if(!selected)return;
    const snapshot=selected.versions.find(item=>item.version===version);if(!snapshot)return;
    try{
      const updated=savePromptVersion(selected,{name,category,description,content:snapshot.content,note:"بازیابی نسخهٔ "+version});
      setPrompts(current=>current.map(item=>item.id===selected.id?updated:item));
      setContent(snapshot.content);setExperimentVersion("");announce("نسخه بازیابی و به‌عنوان نسخهٔ تازه ثبت شد.","success");
    }catch(error){announce(error instanceof Error?error.message:"بازیابی نسخه انجام نشد.","error");}
  }
  function exportLibrary(){
    try{
      const blob=new Blob([serializePromptLibrary(prompts)],{type:"application/json;charset=utf-8"});
      const url=URL.createObjectURL(blob);const anchor=document.createElement("a");
      anchor.href=url;anchor.download="farasoo-prompt-library-v1.json";anchor.click();URL.revokeObjectURL(url);
      announce("خروجی نسخه‌بندی‌شده آماده شد.","success");
    }catch(error){announce(error instanceof Error?error.message:"خروجی ساخته نشد.","error");}
  }
  async function importLibrary(file:File|null){
    if(!file)return;
    if(file.size>100*1024){announce("فایل واردشده بیش از ۱۰۰ کیلوبایت است.","error");return;}
    try{
      const imported=parsePromptLibraryImport(await file.text());
      const merged=new Map(prompts.map(item=>[item.id,item]));
      for(const item of imported)merged.set(item.id,item);
      const next=[...merged.values()];
      if(next.length>60)throw new Error("ترکیب فایل و کتابخانه از سقف ۶۰ قالب عبور می‌کند.");
      setPrompts(next);if(imported[0])setSelectedId(imported[0].id);
      announce(imported.length+" قالب با اعتبارسنجی کامل وارد شد.","success");
    }catch(error){announce(error instanceof Error?error.message:"واردکردن فایل انجام نشد.","error");}
    finally{if(fileRef.current)fileRef.current.value="";}
  }
  async function runPrompt(promptContent:string,label:string):Promise<RunResult>{
    if(authState!=="ready"||!connectionId||!modelId)throw new Error("برای اجرای آزمایش، حساب واجد شرایط، اتصال فعال و مدل انتخاب‌شده لازم است.");
    if(!testInput.trim())throw new Error("متن ورودی آزمایش را بنویسید.");
    const system=renderPromptTemplate(promptContent,variables);
    const controller=new AbortController();abortRef.current=controller;const started=performance.now();
    const response=await fetch("/api/chat/stream",{
      method:"POST",credentials:"same-origin",signal:controller.signal,
      headers:{"content-type":"application/json",accept:"text/event-stream"},
      body:JSON.stringify({connectionId,modelId,messages:[{role:"system",content:system},{role:"user",content:testInput.trim()}],maxOutputTokens:768}),
    });
    if(!response.ok||!response.body){
      const data=await response.json().catch(()=>({})) as {error?:string};throw new Error(data.error||"اجرای آزمایش ناموفق بود.");
    }
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer="",answer="";
    const apply=(line:string)=>{
      if(!line.startsWith("data:"))return;
      let event:{type?:string;text?:string;error?:string};
      try{event=JSON.parse(line.slice(5).trim()) as typeof event;}catch{return;}
      if(event.type==="delta"&&typeof event.text==="string")answer+=event.text;
      if(event.type==="error")throw new Error(event.error||"مدل در اجرای آزمایش خطا داد.");
    };
    while(true){
      const {done,value}=await reader.read();if(done)break;
      buffer+=decoder.decode(value,{stream:true});const lines=buffer.split("\n");buffer=lines.pop()||"";
      for(const line of lines)apply(line.replace(/\r$/,""));
    }
    buffer+=decoder.decode();if(buffer.trim())apply(buffer.trim());
    if(!answer.trim())throw new Error("مدل پاسخ متنی برنگرداند.");
    return {content:answer,durationMs:Math.round(performance.now()-started),versionLabel:label};
  }
  async function runSingle(){
    if(!selected||running)return;
    setRunning(true);setResultA(null);setResultB(null);announce("در حال اجرای نسخهٔ فعلی…");
    try{setResultA(await runPrompt(content,"نسخهٔ فعلی"));}
    catch(error){announce(error instanceof Error?error.message:"آزمایش انجام نشد.","error");}
    finally{abortRef.current=null;setRunning(false);}
  }
  async function runComparison(){
    if(!selected||!selectedVersion||running)return;
    setRunning(true);setResultA(null);setResultB(null);announce("در حال اجرای آزمایش A/B؛ دو درخواست مستقل ارسال می‌شود.");
    try{
      const a=await runPrompt(content,"A · نسخهٔ فعلی");setResultA(a);
      const b=await runPrompt(selectedVersion.content,"B · نسخهٔ "+selectedVersion.version);setResultB(b);
      announce("هر دو نسخه اجرا شدند؛ خروجی‌ها را کنار هم بررسی کنید.","success");
    }catch(error){announce(error instanceof Error?error.message:"مقایسه انجام نشد.","error");}
    finally{abortRef.current=null;setRunning(false);}
  }
  function stopRun(){abortRef.current?.abort();setRunning(false);announce("درخواست توقف شد.");}

  return <div className="prompt-lab">
    <style>{styles}</style>
    <header className="prompt-lab-head">
      <div><span className="eyebrow">FARASOO / AI STUDIO / AS3</span><h1>آزمایشگاه <em>پرامپت</em></h1><p>کتابخانه، قالب‌های متغیرپذیر، تاریخچهٔ نسخه‌ها و آزمایش A/B با مدل انتخاب‌شده.</p></div>
      <div className="prompt-lab-links"><a className="prompt-lab-link" href="/ai-studio">بازگشت به گفت‌وگو ↗</a></div>
    </header>
    <div className="prompt-lab-warning">کتابخانه و نسخه‌ها فعلاً فقط در همین مرورگر ذخیره می‌شوند و همگام‌سازی ابری ندارند. برای جابه‌جایی دستگاه از خروجی JSON استفاده کنید. اجرای مدل از همان کنترل دسترسی و شرایط سنی موجود در AI Studio پیروی می‌کند.</div>
    <div className="prompt-lab-layout">
      <aside className="prompt-lab-panel prompt-lab-library">
        <div className="prompt-lab-row" style={{justifyContent:"space-between"}}><h2>کتابخانهٔ من</h2><span className="prompt-lab-muted">{prompts.length}/۶۰</span></div>
        <input className="prompt-lab-input" aria-label="جست‌وجوی پرامپت" placeholder="جست‌وجو در قالب‌ها…" value={query} onChange={event=>setQuery(event.target.value)}/>
        <select className="prompt-lab-select" aria-label="دسته‌بندی" value={categoryFilter} onChange={event=>setCategoryFilter(event.target.value as "all"|PromptCategory)}>
          <option value="all">همهٔ دسته‌ها</option>{CATEGORIES.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
        <div className="prompt-lab-list">
          {filtered.map(item=><button type="button" className="prompt-lab-item" aria-current={item.id===selectedId} key={item.id} onClick={()=>setSelectedId(item.id)}>
            <strong>{item.name}</strong><small>{CATEGORIES.find(option=>option.id===item.category)?.label} · {item.versions.length} نسخه</small>
          </button>)}
          {!filtered.length&&<p className="prompt-lab-muted">قالبی با این جست‌وجو پیدا نشد.</p>}
        </div>
        <div className="prompt-lab-top-actions">
          <button className="prompt-lab-btn primary" type="button" onClick={newPrompt} disabled={prompts.length>=60}>＋ قالب تازه</button>
          <button className="prompt-lab-btn" type="button" onClick={exportLibrary}>خروجی JSON</button>
          <button className="prompt-lab-btn" type="button" onClick={()=>fileRef.current?.click()}>ورود JSON</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={event=>void importLibrary(event.target.files?.[0]||null)}/>
        </div>
      </aside>
      <main className="prompt-lab-main">
        {selected?<>
          <section className="prompt-lab-section">
            <div className="prompt-lab-row" style={{justifyContent:"space-between"}}><h2>ویرایش قالب</h2><span className="prompt-lab-muted">شناسه: {selected.id}</span></div>
            <div className="prompt-lab-grid">
              <div className="prompt-lab-field"><label htmlFor="prompt-name">نام</label><input id="prompt-name" className="prompt-lab-input" maxLength={100} value={name} onChange={event=>setName(event.target.value)}/></div>
              <div className="prompt-lab-field"><label htmlFor="prompt-category">دسته‌بندی</label><select id="prompt-category" className="prompt-lab-select" value={category} onChange={event=>setCategory(event.target.value as PromptCategory)}>{CATEGORIES.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></div>
            </div>
            <div className="prompt-lab-field"><label htmlFor="prompt-description">توضیح کوتاه</label><input id="prompt-description" className="prompt-lab-input" maxLength={240} value={description} onChange={event=>setDescription(event.target.value)}/></div>
            <div className="prompt-lab-field"><label htmlFor="prompt-content">متن پرامپت · از متغیرهایی مثل {"{{topic}}"} استفاده کن</label><textarea id="prompt-content" className="prompt-lab-textarea" maxLength={12000} value={content} onChange={event=>setContent(event.target.value)}/></div>
            <div className="prompt-lab-field"><label htmlFor="prompt-version-note">یادداشت نسخه</label><input id="prompt-version-note" className="prompt-lab-input" maxLength={240} value={versionNote} onChange={event=>setVersionNote(event.target.value)} placeholder="چه چیزی در این نسخه تغییر کرده؟"/></div>
            <div className="prompt-lab-top-actions">
              <button className="prompt-lab-btn primary" type="button" onClick={savePrompt}>ذخیره / ثبت نسخه</button>
              <button className="prompt-lab-btn" type="button" onClick={duplicatePrompt}>ساخت کپی</button>
              <button className="prompt-lab-btn" type="button" onClick={deletePrompt}>حذف قالب</button>
            </div>
          </section>
          <section className="prompt-lab-section">
            <h2>تاریخچهٔ نسخه‌ها</h2>
            <div className="prompt-lab-version-list">
              {selected.versions.map(item=><button type="button" className="prompt-lab-version" key={item.version} aria-pressed={experimentVersion===String(item.version)} onClick={()=>setExperimentVersion(String(item.version))}>نسخهٔ {item.version}</button>)}
            </div>
            {selectedVersion&&<div className="prompt-lab-result"><h3>نسخهٔ انتخاب‌شده برای مقایسه · {selectedVersion.version}</h3><p>{selectedVersion.note||"بدون یادداشت"} · {new Date(selectedVersion.createdAt).toLocaleString()}</p><div className="prompt-lab-top-actions" style={{marginTop:10}}><button className="prompt-lab-btn" type="button" onClick={()=>restoreVersion(selectedVersion.version)}>بازیابی به‌عنوان نسخهٔ تازه</button><button className="prompt-lab-btn" type="button" onClick={()=>setExperimentVersion("")}>لغو انتخاب</button></div></div>}
            <p className="prompt-lab-muted">تا ۲۰ نسخهٔ اخیر نگه‌داری می‌شود. بازیابی، نسخهٔ قبلی را بازنویسی نمی‌کند و یک نسخهٔ تازه می‌سازد.</p>
          </section>
          <section className="prompt-lab-section">
            <h2>آزمایش پرامپت</h2>
            <p className="prompt-lab-muted">مقادیر متغیرها فقط برای همین آزمایش استفاده می‌شوند و داخل متن اصلی قالب ذخیره نمی‌شوند.</p>
            {promptVariables.length>0&&<div className="prompt-lab-grid">{promptVariables.map(variable=><div className="prompt-lab-field" key={variable}><label htmlFor={"prompt-var-"+variable}>{"{{"+variable+"}}"}</label><input id={"prompt-var-"+variable} className="prompt-lab-input" value={variables[variable]||""} onChange={event=>setVariables(current=>({...current,[variable]:event.target.value}))} placeholder={"مقدار "+variable}/></div>)}</div>}
            <div className="prompt-lab-field"><label htmlFor="prompt-test-input">ورودی آزمایش</label><textarea id="prompt-test-input" className="prompt-lab-textarea" style={{minHeight:110}} maxLength={8000} value={testInput} onChange={event=>setTestInput(event.target.value)} placeholder="درخواست نمونه‌ای که می‌خواهی با این پرامپت آزمایش شود…"/></div>
            <div className="prompt-lab-grid">
              <div className="prompt-lab-field"><label htmlFor="prompt-connection">اتصال API</label><select id="prompt-connection" className="prompt-lab-select" value={connectionId} onChange={event=>setConnectionId(event.target.value)} disabled={authState!=="ready"}><option value="">انتخاب اتصال</option>{connections.map(item=><option key={item.id} value={item.id}>{item.displayName} · {item.providerKey}</option>)}</select></div>
              <div className="prompt-lab-field"><label htmlFor="prompt-model">مدل</label><select id="prompt-model" className="prompt-lab-select" value={modelId} onChange={event=>setModelId(event.target.value)} disabled={!models.length}><option value="">انتخاب مدل</option>{models.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
            </div>
            {authState==="loading"&&<p className="prompt-lab-status">در حال بررسی دسترسی…</p>}
            {authState==="signed-out"&&<p className="prompt-lab-status">برای اجرای مدل، ابتدا وارد حساب شوید. <a href="/account">ورود به حساب</a></p>}
            {authState==="not-eligible"&&<p className="prompt-lab-status">اجرای API ارائه‌دهندگان تابع شرط احراز صلاحیت ۱۸+ موجود در AI Studio است. ویرایش و مدیریت کتابخانه همچنان در دسترس است.</p>}
            {(authState==="disabled"||authState==="error")&&<p className="prompt-lab-status">اتصال امن مدل در حال حاضر در دسترس نیست؛ می‌توانی قالب‌ها را به‌صورت محلی مدیریت کنی.</p>}
            <div className="prompt-lab-top-actions">
              <button className="prompt-lab-btn primary" type="button" disabled={running||authState!=="ready"||!connectionId||!modelId||!testInput.trim()} onClick={()=>void runSingle()}>اجرای نسخهٔ فعلی</button>
              <button className="prompt-lab-btn" type="button" disabled={running||authState!=="ready"||!connectionId||!modelId||!testInput.trim()||!selectedVersion||selectedVersion.content===content} onClick={()=>void runComparison()}>مقایسهٔ A/B با نسخهٔ انتخاب‌شده</button>
              {running&&<button className="prompt-lab-btn" type="button" onClick={stopRun}>توقف</button>}
            </div>
            {resultA&&<div className="prompt-lab-result"><h3>{resultA.versionLabel} · {resultA.durationMs} ms</h3><p>{resultA.content}</p></div>}
            {resultB&&<div className="prompt-lab-result"><h3>{resultB.versionLabel} · {resultB.durationMs} ms</h3><p>{resultB.content}</p></div>}
          </section>
        </>:<section className="prompt-lab-section"><h2>کتابخانه خالی است</h2><p className="prompt-lab-muted">یک قالب تازه بساز یا کتابخانهٔ JSON را وارد کن.</p><button className="prompt-lab-btn primary" type="button" onClick={newPrompt}>ساخت قالب</button></section>}
        {status&&<p className={"prompt-lab-status "+(statusKind==="error"?"error":statusKind==="success"?"success":"")} role="status">{status}</p>}
      </main>
    </div>
  </div>;
}
