import { useEffect, useState, type FormEvent } from "react";
import type { Route } from "./+types/account";
import { createSocialMetadata } from "../lib/seo";

const title="حساب کاربری | FARASOO";
const description="ورود و مدیریت حساب کاربری فراسو.";
export const meta:Route.MetaFunction=({location})=>[
 {title},{name:"description",content:description},{name:"robots",content:"noindex,nofollow"},
 ...createSocialMetadata(title,description,location.pathname),
];
type User={id:string;name:string;email:string};
type AuthPayload={user?:User|null;session?:unknown};
const styles=".account-page{max-width:880px;margin:0 auto;padding:54px 24px 80px}.account-card{border:1px solid var(--line);border-radius:18px;background:var(--panel);padding:24px}.account-page h1{font-size:clamp(30px,4vw,46px);margin:12px 0}.account-muted{color:var(--muted);font-size:12px;line-height:2.1}.account-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:22px}.account-form{display:flex;flex-direction:column;gap:12px}.account-form h2{font-size:17px;margin:0 0 4px}.account-form label{font-size:11px;color:var(--muted)}.account-form input{width:100%;padding:12px;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--text);font:inherit;font-size:12px}.account-form button{padding:11px 14px;border:1px solid var(--accent);border-radius:9px;background:var(--accent);color:var(--accent-ink);font:inherit;font-size:11px;cursor:pointer}.account-form button:disabled{opacity:.5;cursor:not-allowed}.account-check{display:flex;align-items:flex-start;gap:9px;color:var(--muted);font-size:10px;line-height:1.9}.account-check input{width:auto;margin-top:4px}.account-status{margin-top:18px;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--bg2);font-size:11px;line-height:2}.account-error{border-color:#b56b6b}.account-success{border-color:#579a76}.account-session{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}.account-session button{padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--bg2);color:var(--text);font:inherit;font-size:11px;cursor:pointer}@media(max-width:700px){.account-page{padding:35px 18px 60px}.account-grid{grid-template-columns:1fr}.account-card{padding:18px}}";
export default function AccountPage(){
 const [status,setStatus]=useState<"loading"|"disabled"|"signed-out"|"signed-in">("loading");
 const [user,setUser]=useState<User|null>(null);
 const [name,setName]=useState("");
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [adultConfirmed,setAdultConfirmed]=useState(false);
 const [termsAccepted,setTermsAccepted]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [messageKind,setMessageKind]=useState<"error"|"success">("success");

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

 async function submit(event:FormEvent<HTMLFormElement>,kind:"register"|"signin"){
  event.preventDefault();if(busy)return;
  setBusy(true);setMessage("");
  try{
   const response=await fetch(kind==="register"?"/api/auth/register":"/api/auth/sign-in/email",{
    method:"POST",credentials:"same-origin",headers:{"content-type":"application/json",accept:"application/json"},
    body:JSON.stringify(kind==="register"?{name,email,password,adultConfirmed,termsAccepted}:{email,password}),
   });
   const data=await response.json().catch(()=>({})) as {message?:string;error?:string};
   if(!response.ok){
    setMessage(data.message||data.error||(response.status===503?"سرویس حساب کاربری هنوز فعال نشده است.":"درخواست انجام نشد."));
    setMessageKind("error");return;
   }
   if(kind==="register"){
    setMessage("درخواست ثبت‌نام ثبت شد. برای فعال‌سازی، ایمیل تأیید را بررسی کنید.");
    setMessageKind("success");setPassword("");setAdultConfirmed(false);setTermsAccepted(false);
   }else{
    setMessage("ورود موفق بود.");setMessageKind("success");setPassword("");await refreshSession();
   }
  }catch{
   setMessage("ارتباط با سرویس حساب کاربری برقرار نشد.");setMessageKind("error");
  }finally{setBusy(false);}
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
  <span className="eyebrow">FARASOO / ACCOUNT</span>
  <h1>حساب کاربری</h1>
  <p className="account-muted">برای مدیریت اتصال‌های API و استفاده از قابلیت‌های شخصی‌سازی‌شدهٔ هوش مصنوعی، حساب تأییدشده لازم است.</p>
  {status==="loading"&&<div className="account-card account-status">در حال بررسی وضعیت حساب…</div>}
  {status==="disabled"&&<div className="account-card account-status">ثبت‌نام و ورود هنوز در محیط Production فعال نشده‌اند. ابتدا باید ارسال ایمیل تأیید، کلیدهای امنیتی و کنترل‌های لازم آزمایش و تأیید شوند.</div>}
  {status==="signed-in"&&user&&<section className="account-card">
   <div className="account-session"><div><strong>{user.name}</strong><p className="account-muted">{user.email}</p></div><button type="button" disabled={busy} onClick={()=>void signOut()}>خروج از حساب</button></div>
   <p className="account-muted">قابلیت‌های اتصال ارائه‌دهندگان فقط برای حساب‌های واجد شرایط ۱۸+ فعال می‌شوند و تابع شرایط سنی مستقل هر ارائه‌دهنده هستند.</p>
  </section>}
  {status==="signed-out"&&<div className="account-grid">
   <section className="account-card">
    <h2>ورود</h2>
    <form className="account-form" onSubmit={(event)=>void submit(event,"signin")}>
     <label>ایمیل<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
     <label>گذرواژه<input type="password" autoComplete="current-password" required minLength={12} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/></label>
     <button type="submit" disabled={busy}>ورود به حساب</button>
    </form>
   </section>
   <section className="account-card">
    <h2>ثبت‌نام کاربران بزرگسال</h2>
    <p className="account-muted">این بخش فقط برای افراد ۱۸ سال یا بیشتر است. اگر زیر ۱۸ سال هستید، ثبت‌نام نکنید.</p>
    <form className="account-form" onSubmit={(event)=>void submit(event,"register")}>
     <label>نام نمایشی<input autoComplete="name" required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
     <label>ایمیل<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
     <label>گذرواژه<input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/></label>
     <label className="account-check"><input type="checkbox" checked={adultConfirmed} onChange={e=>setAdultConfirmed(e.target.checked)}/> تأیید می‌کنم ۱۸ سال یا بیشتر دارم.</label>
     <label className="account-check"><input type="checkbox" checked={termsAccepted} onChange={e=>setTermsAccepted(e.target.checked)}/> <span>شرایط <a href="/terms">استفاده از فراسو</a> و سیاست حریم خصوصی را می‌پذیرم.</span></label>
     <button type="submit" disabled={busy||!adultConfirmed||!termsAccepted}>ایجاد حساب</button>
    </form>
   </section>
  </div>}
  {message&&<p className={"account-status "+(messageKind==="error"?"account-error":"account-success")} role="status">{message}</p>}
 </main>;
}
