import { useEffect, useState, type FormEvent } from "react";
import type { Route } from "./+types/account";
import { createSocialMetadata } from "../lib/seo";

const title="حساب کاربری | FARASOO";
const description="ثبت‌نام و ورود با ایمیل و گذرواژه در فراسو.";
export const meta:Route.MetaFunction=({location})=>[
 {title},{name:"description",content:description},{name:"robots",content:"noindex,nofollow"},
 ...createSocialMetadata(title,description,location.pathname),
];
type User={id:string;name:string;email:string};
type AuthPayload={user?:User|null;session?:unknown};
type AuthMode="sign-in"|"sign-up";
const styles=".account-page{max-width:760px;margin:0 auto;padding:54px 24px 80px}.account-card{border:1px solid var(--line);border-radius:18px;background:var(--panel);padding:24px}.account-page h1{font-size:clamp(30px,4vw,46px);margin:12px 0}.account-muted{color:var(--muted);font-size:12px;line-height:2.1}.account-form{display:flex;flex-direction:column;gap:12px;margin-top:20px}.account-form label{font-size:11px;color:var(--muted)}.account-form input{width:100%;padding:12px;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--text);font:inherit;font-size:12px}.account-form button,.account-session button,.account-switch{padding:11px 14px;border:1px solid var(--accent);border-radius:9px;background:var(--accent);color:var(--accent-ink);font:inherit;font-size:11px;cursor:pointer}.account-form button:disabled{opacity:.5;cursor:not-allowed}.account-status{margin-top:18px;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--bg2);font-size:11px;line-height:2}.account-error{border-color:#b56b6b}.account-success{border-color:#579a76}.account-session{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}.account-session button,.account-switch{border-color:var(--line);background:var(--bg2);color:var(--text)}.account-mode-switches{display:flex;gap:8px;margin-top:14px}.account-mode-switches .account-switch{flex:1;margin-top:0}.account-mode-switches .account-switch[aria-pressed="true"]{border-color:var(--accent);background:var(--accent);color:var(--accent-ink)}.account-switch{margin-top:14px}.account-hint{font-size:11px;color:var(--muted);line-height:2;margin-top:12px}";
export default function AccountPage(){
 const [status,setStatus]=useState<"loading"|"disabled"|"signed-out"|"signed-in">("loading");
 const [mode,setMode]=useState<AuthMode>("sign-in");
 const [user,setUser]=useState<User|null>(null);
 const [name,setName]=useState("");
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [messageKind,setMessageKind]=useState<"error"|"success">("success");
 const [verificationPending,setVerificationPending]=useState(false);
 async function refreshSession(){
  try{
   const response=await fetch("/api/auth/get-session",{credentials:"same-origin",headers:{accept:"application/json"}});
   if(response.status===503){setStatus("disabled");setUser(null);return;}
   if(!response.ok){setStatus("signed-out");setUser(null);return;}
   const data=await response.json() as AuthPayload;
   if(data.user){setUser(data.user);setStatus("signed-in");}else{setUser(null);setStatus("signed-out");}
  }catch{setStatus("disabled");setUser(null);}
 }
 useEffect(()=>{void refreshSession();},[]);
 async function submitAuth(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;
  setBusy(true);setMessage("");
  const endpoint=mode==="sign-up"?"/api/auth/sign-up/email":"/api/auth/sign-in/email";
  const body=mode==="sign-up"?{name,email,password}:{email,password};
  try{
   const response=await fetch(endpoint,{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify(body)});
   const data=await response.json().catch(()=>({})) as {message?:string;error?:string;user?:User};
   if(!response.ok){setMessage(data.message||data.error||(mode==="sign-up"?"ثبت‌نام انجام نشد.":"ورود انجام نشد."));setMessageKind("error");return;}
   setPassword("");
   if(mode==="sign-up"){
    setMode("sign-in");setVerificationPending(true);
    const verifyResponse=await fetch("/api/auth/send-verification-email",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify({email,callbackURL:"https://farasoo.cv/account"})});
    if(verifyResponse.ok){setMessage("حساب ساخته شد. درخواست ارسال لینک تأیید ایمیل ثبت شد؛ صندوق ورودی و هرزنامه را بررسی کنید. سپس وارد شوید.");setMessageKind("success");}
    else{const verifyData=await verifyResponse.json().catch(()=>({})) as {message?:string;error?:string};setMessage("حساب ساخته شد، اما Cloudflare فعلاً ارسال به نشانی‌های تأییدنشده را محدود کرده است. می‌توانید وارد شوید؛ تأیید ایمیل و قابلیت‌های وابسته تا رفع محدودیت ارسال فعال نمی‌شوند. "+(verifyData.message||verifyData.error||""));setMessageKind("error");}
   }else{
    setPassword("");
    if(data.user){
     setUser(data.user);setStatus("signed-in");
     setMessage("ورود با موفقیت انجام شد.");setMessageKind("success");
    }else{
     setMessage("ورود انجام شد؛ وضعیت نشست در حال بررسی است.");setMessageKind("success");
     await refreshSession();
    }
   }
  }catch{setMessage("ارتباط با سرویس حساب کاربری برقرار نشد.");setMessageKind("error");}
  finally{setBusy(false);}
 }
 async function resendVerification(){
  if(!email||busy)return;
  setBusy(true);setMessage("");
  try{
   const response=await fetch("/api/auth/send-verification-email",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify({email,callbackURL:"https://farasoo.cv/account"})});
   const data=await response.json().catch(()=>({})) as {message?:string;error?:string};
   if(!response.ok){setMessage(data.message||data.error||"ارسال ایمیل تأیید ممکن نشد. محدودیت ارسال ایمیل Cloudflare را بررسی کنید.");setMessageKind("error");}
   else{setMessage("درخواست ارسال ایمیل تأیید ثبت شد. صندوق ورودی و پوشهٔ هرزنامه را بررسی کنید.");setMessageKind("success");}
  }catch{setMessage("ارتباط با سرویس ارسال ایمیل برقرار نشد.");setMessageKind("error");}
  finally{setBusy(false);}
 }
 async function signOut(){
  setBusy(true);setMessage("");
  try{
   const response=await fetch("/api/auth/sign-out",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"}});
   if(response.ok){setUser(null);setStatus("signed-out");setMessage("از حساب خارج شدید.");setMessageKind("success");}
   else{setMessage("خروج از حساب انجام نشد.");setMessageKind("error");}
  }catch{setMessage("ارتباط با سرویس حساب کاربری برقرار نشد.");setMessageKind("error");}
  finally{setBusy(false);}
 }
 return <main className="account-page">
  <style>{styles}</style>
  <span className="eyebrow">FARASOO / ACCOUNT</span><h1>حساب کاربری</h1>
  <p className="account-muted">ساخت حساب و ورود به فراسو با ایمیل و گذرواژه.</p>
  {status==="loading"&&<div className="account-card account-status">در حال بررسی وضعیت حساب…</div>}
  {status==="disabled"&&<div className="account-card account-status">سرویس حساب کاربری هنوز در سرور فعال نشده است. تنظیم کلید امنیتی سرور لازم است.</div>}
  {status==="signed-in"&&user&&<section className="account-card">
   <div className="account-session"><div><strong>{user.name}</strong><p className="account-muted">{user.email}</p></div><button type="button" disabled={busy} onClick={()=>void signOut()}>خروج از حساب</button></div>
   <p className="account-muted">ساخت حساب به‌تنهایی مجوز استفاده از قابلیت‌های دارای محدودیت سنی یا اتصال ارائه‌دهندگان را ایجاد نمی‌کند.</p>
  </section>}
  {status==="signed-out"&&<section className="account-card">
   <h2>{mode==="sign-up"?"ساخت حساب جدید":"ورود به حساب"}</h2>
   <form className="account-form" onSubmit={(event)=>void submitAuth(event)}>
    {mode==="sign-up"&&<label>نام نمایشی<input type="text" autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>}
    <label>ایمیل<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label>گذرواژه<input type="password" autoComplete={mode==="sign-up"?"new-password":"current-password"} required minLength={12} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/></label>
    <button type="submit" disabled={busy}>{busy?"لطفاً صبر کنید…":mode==="sign-up"?"ساخت حساب":"ورود به حساب"}</button>
   </form>
   <p className="account-hint">گذرواژه باید حداقل ۱۲ نویسه داشته باشد. از گذرواژه‌ای منحصربه‌فرد استفاده کنید.</p>
   {verificationPending&&<button className="account-switch" type="button" disabled={busy||!email} onClick={()=>void resendVerification()}>ارسال دوبارهٔ ایمیل تأیید</button>}
   <div className="account-mode-switches" role="group" aria-label="انتخاب ورود یا ثبت‌نام"><button className="account-switch" type="button" disabled={busy} aria-pressed={mode==="sign-in"} onClick={()=>{setMode("sign-in");setMessage("");setPassword("");}}>ورود</button><button className="account-switch" type="button" disabled={busy} aria-pressed={mode==="sign-up"} onClick={()=>{setMode("sign-up");setMessage("");setPassword("");}}>ثبت‌نام</button></div>
  </section>}
  {message&&<p className={"account-status "+(messageKind==="error"?"account-error":"account-success")} role="status">{message}</p>}
 </main>;
}
