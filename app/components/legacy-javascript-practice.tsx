import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  getAcademyChallenges,
  gradeAcademyChallenge,
  type LegacyAcademyChallenge,
  type LegacyAcademyPracticeId,
} from "../lib/legacy-academy-practice.mjs";
import {
  readLegacyAcademyPractice,
  recordLegacyAcademyPracticeAttempt,
} from "../lib/legacy-academy-practice-storage";

const styles=String.raw`
.legacy-js-practice{display:grid;grid-template-columns:minmax(210px,.7fr) minmax(0,1.8fr);gap:17px;margin:28px 0}
.legacy-js-sidebar,.legacy-js-main-card{min-width:0;padding:18px;border:1px solid var(--line);border-radius:var(--r-lg);background:var(--panel)}
.legacy-js-sidebar{position:sticky;top:18px;height:fit-content}
.legacy-js-list{display:grid;gap:7px;margin:14px 0;padding:0;list-style:none}
.legacy-js-choice{width:100%;display:flex;align-items:center;gap:9px;padding:11px;border:1px solid transparent;border-radius:11px;background:transparent;color:var(--text);text-align:right;font:inherit;cursor:pointer}
.legacy-js-choice[aria-pressed="true"],.legacy-js-choice:hover{border-color:var(--line2);background:var(--bg2)}
.legacy-js-choice small{display:block;color:var(--muted);font-size:10px}
.legacy-js-main{display:grid;gap:14px;min-width:0}
.legacy-js-main-card h2{margin:8px 0 12px;font-size:clamp(18px,2.4vw,25px)}
.legacy-js-main-card p{color:var(--muted);font-size:12px;line-height:2.1}
.legacy-js-code{overflow:auto;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--bg2);direction:ltr;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.9 ui-monospace,SFMono-Regular,Consolas,monospace}
.legacy-js-output{width:100%;min-height:110px;padding:13px;border:1px solid var(--line2);border-radius:12px;background:var(--bg2);color:var(--text);font:12px/1.9 ui-monospace,SFMono-Regular,Consolas,monospace;direction:auto;resize:vertical}
.legacy-js-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:12px}
.legacy-js-feedback{margin-top:12px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--bg2);font-size:11px;line-height:2}
.legacy-js-feedback[data-kind="success"]{border-color:var(--accent);background:var(--accent-soft)}
.legacy-js-feedback[data-kind="error"]{border-color:#b65b55}
.legacy-js-hint{padding:12px;border-inline-start:3px solid var(--accent);background:var(--accent-soft);font-size:11px;line-height:2}
.legacy-js-state{color:var(--muted);font-size:10px;line-height:2}
@media(max-width:820px){.legacy-js-practice{grid-template-columns:1fr}.legacy-js-sidebar{position:static}.legacy-js-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:580px){.legacy-js-list{grid-template-columns:1fr}.legacy-js-sidebar,.legacy-js-main-card{padding:14px}}
`;

export function LegacyJavascriptPracticeView(){
 const challenges=getAcademyChallenges();
 const [selectedId,setSelectedId]=useState<LegacyAcademyPracticeId>(challenges[0].id);
 const [completed,setCompleted]=useState<LegacyAcademyPracticeId[]>([]);
 const [attempts,setAttempts]=useState<Partial<Record<LegacyAcademyPracticeId,number>>>({});
 const [output,setOutput]=useState("");
 const [hintVisible,setHintVisible]=useState(false);
 const [feedback,setFeedback]=useState<{message:string;passed:boolean}|null>(null);
 const [ready,setReady]=useState(false);
 const challenge=useMemo(()=>challenges.find(item=>item.id===selectedId)??challenges[0],[challenges,selectedId]);

 useEffect(()=>{
  try{
   const stored=readLegacyAcademyPractice(window.localStorage);
   setCompleted(stored.completed);
   setAttempts(stored.attempts);
  }catch{
   setFeedback({message:"پیشرفت قبلی قابل خواندن نبود؛ تمرین در همین نشست ادامه پیدا می‌کند.",passed:false});
  }finally{setReady(true);}
 },[]);

 function selectChallenge(id:LegacyAcademyPracticeId){
  setSelectedId(id);
  setOutput("");
  setHintVisible(false);
  setFeedback(null);
 }

 function checkOutput(){
  const actual=output.trim()?output.trim().split(/\r?\n/):[];
  const result=gradeAcademyChallenge(challenge.id,actual);
  if(!result.valid){
   setFeedback({message:result.message,passed:false});
   return;
  }
  try{
   const state=recordLegacyAcademyPracticeAttempt(window.localStorage,challenge.id,result.passed);
   setCompleted(state.completed);
   setAttempts(state.attempts);
  }catch{
   setFeedback({message:result.message+" نتیجهٔ این تلاش در مرورگر ذخیره نشد.",passed:result.passed});
   return;
  }
  setFeedback({message:result.message,passed:result.passed});
 }

 return <div className="page-wrap">
  <style>{styles}</style>
  <section className="page-hero">
   <span className="eyebrow">FRASO ACADEMY / JAVASCRIPT PRACTICE</span>
   <h1>تمرینگاه <em>JavaScript.</em></h1>
   <p className="page-lead">شش چالش کوتاه از متغیرها تا شیء. کد را در محیط محلی خودت اجرا کن و خروجی را برای بررسی وارد کن؛ این صفحه کد را اجرا یا به سرور ارسال نمی‌کند.</p>
   <div className="closing-actions"><Link to="/academy/javascript" className="button button-outline">بازگشت به دوره</Link><Link to="/academy" className="button button-primary">همهٔ مسیرها</Link></div>
  </section>
  <div className="legacy-js-practice">
   <aside className="legacy-js-sidebar" aria-label="فهرست تمرین‌های JavaScript">
    <span className="eyebrow">YOUR CHALLENGES</span><h2>۶ تمرین</h2>
    <p>{completed.length.toLocaleString("fa-IR")} تمرین تکمیل‌شده از ۶</p>
    <ol className="legacy-js-list">
     {challenges.map((item,index)=><li key={item.id}>
      <button type="button" className="legacy-js-choice" aria-pressed={selectedId===item.id} onClick={()=>selectChallenge(item.id)}>
       <span>{String(index+1).toLocaleString("fa-IR")}.</span><span>{item.title}<small>{completed.includes(item.id)?"تکمیل‌شده":(attempts[item.id]??0).toLocaleString("fa-IR")+" تلاش"}</small></span>
      </button>
     </li>)}
    </ol>
    <p className="legacy-js-state" role="status">{ready?"پیشرفت قبلی در مرورگر بازیابی شد.":"در حال بازیابی پیشرفت..."}</p>
   </aside>
   <section className="legacy-js-main">
    <article className="legacy-js-main-card">
     <span className="eyebrow">CHALLENGE / {String(challenges.findIndex(item=>item.id===selectedId)+1).padStart(2,"0")}</span>
     <h2>{challenge.title}</h2><p>{challenge.brief}</p>
     <h3>کد آغازین</h3><pre className="legacy-js-code"><code>{challenge.starter}</code></pre>
     <div className="legacy-js-actions"><button type="button" className="button button-outline" onClick={()=>setHintVisible(value=>!value)}>{hintVisible?"پنهان‌کردن راهنما":"نمایش راهنما"}</button></div>
     {hintVisible&&<p className="legacy-js-hint">{challenge.hint}</p>}
    </article>
    <article className="legacy-js-main-card">
     <span className="eyebrow">MANUAL OUTPUT CHECK</span><h2>خروجی اجرای محلی</h2>
     <p>کد را در محیط JavaScript خودت اجرا کن و هر خط خروجی را در یک خط جداگانه وارد کن.</p>
     <label htmlFor="legacy-js-output">خروجی برنامه</label>
     <textarea id="legacy-js-output" className="legacy-js-output" rows={4} maxLength={2000} value={output} onChange={event=>setOutput(event.target.value)} placeholder="خروجی را اینجا وارد کن..." />
     <div className="legacy-js-actions"><button type="button" className="button button-primary" disabled={!ready} onClick={checkOutput}>بررسی خروجی</button><button type="button" className="button button-outline" onClick={()=>{setOutput("");setFeedback(null);}}>پاک‌کردن</button></div>
     {feedback&&<div className="legacy-js-feedback" data-kind={feedback.passed?"success":"error"} role="status" aria-live="polite">{feedback.message}</div>}
     <p className="legacy-js-state">تعداد تلاش‌های این تمرین: {(attempts[challenge.id]??0).toLocaleString("fa-IR")} · فقط وضعیت تکمیل و شمارندهٔ تلاش ذخیره می‌شود؛ متن خروجی ذخیره نمی‌شود.</p>
    </article>
   </section>
  </div>
 </div>;
}
