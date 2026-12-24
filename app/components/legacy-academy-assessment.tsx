import { useEffect, useState } from "react";
import type { LegacyAcademyAssessment, LegacyAcademyAssessmentCourseId, LegacyAcademyAssessmentResult } from "../lib/legacy-academy-assessments.mjs";
import {
  readLegacyAcademyAssessmentState,
  saveLegacyAcademyAssessmentResult,
  toggleLegacyAcademyProjectDeliverable,
} from "../lib/legacy-academy-assessment-storage";

const styles=String.raw`
.legacy-assessment{display:grid;gap:16px;margin:28px 0}
.legacy-assessment-card{padding:20px;border:1px solid var(--line);border-radius:var(--r-lg);background:var(--panel)}
.legacy-assessment-card h2{margin:8px 0 14px;font-size:clamp(18px,2.4vw,25px)}
.legacy-assessment-progress{display:flex;justify-content:space-between;gap:12px;color:var(--muted);font-size:11px}
.legacy-assessment-progress strong{color:var(--accent)}
.legacy-assessment-bar{height:7px;margin:10px 0;background:var(--line);border-radius:20px;overflow:hidden}
.legacy-assessment-bar span{display:block;height:100%;background:var(--accent)}
.legacy-assessment-question{padding:16px 0;border-top:1px solid var(--line)}
.legacy-assessment-question:first-child{border-top:0}
.legacy-assessment-question h3{margin:0 0 12px;font-size:13px;line-height:2}
.legacy-assessment-options{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.legacy-assessment-option{display:flex;gap:9px;align-items:flex-start;padding:11px;border:1px solid var(--line);border-radius:11px;background:var(--bg2);font-size:11px;line-height:1.9;cursor:pointer}
.legacy-assessment-option.is-selected{border-color:var(--accent);background:var(--accent-soft)}
.legacy-assessment-option input{margin-top:4px;accent-color:var(--accent)}
.legacy-assessment-feedback{margin-top:10px;padding:12px;border-radius:10px;background:var(--bg2);font-size:11px;line-height:2}
.legacy-assessment-feedback strong{color:var(--accent)}
.legacy-assessment-feedback p{margin:5px 0 0;color:var(--muted)}
.legacy-assessment-result{padding:18px;border:1px solid var(--accent);border-radius:14px;background:var(--accent-soft)}
.legacy-assessment-result>strong{display:block;font-size:32px;color:var(--accent)}
.legacy-assessment-result h3{margin:5px 0;font-size:17px}
.legacy-assessment-result p{font-size:11px;line-height:2;color:var(--muted)}
.legacy-project-list{display:grid;gap:9px;margin:14px 0;padding:0;list-style:none}
.legacy-project-list label{display:flex;gap:10px;align-items:flex-start;padding:11px;border:1px solid var(--line);border-radius:11px;font-size:11px;line-height:1.9}
.legacy-project-list input{margin-top:4px;accent-color:var(--accent)}
.legacy-assessment-note{margin-top:12px;color:var(--muted);font-size:10px;line-height:2}
@media(max-width:600px){.legacy-assessment-card{padding:15px}.legacy-assessment-options{grid-template-columns:1fr}}
`;

export function LegacyAcademyAssessmentView({
  courseId,
  assessment,
}:{
  courseId: LegacyAcademyAssessmentCourseId;
  assessment: LegacyAcademyAssessment;
}) {
  const [answers,setAnswers]=useState<Record<string,number>>({});
  const [result,setResult]=useState<LegacyAcademyAssessmentResult|null>(null);
  const [projectChecks,setProjectChecks]=useState<number[]>([]);
  const [attemptCount,setAttemptCount]=useState(0);
  const [ready,setReady]=useState(false);
  const [saveMessage,setSaveMessage]=useState("نتایج قبلی از حافظهٔ محلی همین مرورگر بازیابی می‌شوند.");

  useEffect(()=>{
    try{
      const state=readLegacyAcademyAssessmentState(window.localStorage);
      const previous=state.results[courseId];
      setAttemptCount(previous?.attempts??0);
      setProjectChecks(state.projects[courseId]??[]);
    }catch{
      setSaveMessage("نتیجهٔ قبلی قابل خواندن نبود؛ ارزیابی فعلی فقط در همین نشست نمایش داده می‌شود.");
    }finally{setReady(true);}
  },[courseId]);

  const answeredCount=Object.keys(answers).length;
  const percent=Math.round(answeredCount/assessment.questions.length*100);

  function submit(){
    if(!ready||answeredCount!==assessment.questions.length)return;
    const gradedModule = requireGrade(assessment,answers);
    setResult(gradedModule);
    try{
      const state=saveLegacyAcademyAssessmentResult(window.localStorage,courseId,gradedModule);
      setAttemptCount(state.results[courseId]?.attempts??attemptCount+1);
      setSaveMessage("خلاصهٔ نتیجه در حافظهٔ محلی ذخیره شد؛ پاسخ‌های انتخابی ذخیره نشده‌اند.");
    }catch{
      setSaveMessage("نتیجه نمایش داده شد، اما ذخیره‌سازی محلی در دسترس نبود.");
    }
  }

  function toggleProject(index:number,checked:boolean){
    const next=checked?[...new Set([...projectChecks,index])]:projectChecks.filter(value=>value!==index);
    setProjectChecks(next);
    try{
      const state=toggleLegacyAcademyProjectDeliverable(window.localStorage,courseId,index,checked);
      setProjectChecks(state.projects[courseId]??[]);
      setSaveMessage("چک‌لیست پروژه در مرورگر ذخیره شد.");
    }catch{
      setSaveMessage("تغییر نمایش داده شد، اما ذخیرهٔ محلی در دسترس نبود.");
    }
  }

  function retry(){
    setAnswers({});
    setResult(null);
  }

  return <section className="legacy-assessment">
    <style>{styles}</style>
    <article className="legacy-assessment-card">
      <span className="eyebrow">KNOWLEDGE CHECK / LEGACY CURRICULUM</span>
      <h2>{assessment.title}</h2>
      <p className="page-lead">{assessment.introduction??"به پنج پرسش این مسیر پاسخ بده. حدنصاب قبولی مطابق نسخهٔ پیشین ۸۰٪ است."}</p>
      <div className="legacy-assessment-progress"><span>{answeredCount.toLocaleString("fa-IR")} از {assessment.questions.length.toLocaleString("fa-IR")} پرسش پاسخ داده شده</span><strong>حدنصاب: ۸۰٪</strong></div>
      <div className="legacy-assessment-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{width:percent+"%"}}/></div>
      {assessment.questions.map((question,index)=>{
        const detail=result?.details[index];
        return <fieldset className="legacy-assessment-question" key={question.id} disabled={Boolean(result)}>
          <legend><h3>{String(index+1).toLocaleString("fa-IR")}. {question.prompt}</h3></legend>
          <div className="legacy-assessment-options">
            {question.options.map((option,optionIndex)=><label className={"legacy-assessment-option"+(answers[question.id]===optionIndex?" is-selected":"")} key={optionIndex}>
              <input type="radio" name={question.id} checked={answers[question.id]===optionIndex} onChange={()=>setAnswers(current=>({...current,[question.id]:optionIndex}))}/>
              <span>{option}</span>
            </label>)}
          </div>
          {detail&&<div className="legacy-assessment-feedback"><strong>{detail.correct?"پاسخ درست":"برای مرور دوباره"}</strong><p>{detail.explanation}</p></div>}
        </fieldset>;
      })}
      {!result?<button className="button button-primary" type="button" disabled={!ready||answeredCount!==assessment.questions.length} onClick={submit}>ثبت پاسخ‌ها و دیدن نتیجه</button>:
        <section className="legacy-assessment-result" aria-live="polite">
          <span className="eyebrow">ASSESSMENT RESULT</span>
          <strong>{result.score.toLocaleString("fa-IR")}٪</strong>
          <h3>{result.passed?"ارزیابی را با موفقیت گذراندی":"نیاز به مرور و تمرین بیشتر داری"}</h3>
          <p>از {result.total} پرسش، {result.correct} پاسخ درست بود. حدنصاب قبولی نسخهٔ قدیمی این آزمون ۸۰٪ است.</p>
          <p>تعداد تلاش‌های ذخیره‌شده: {attemptCount.toLocaleString("fa-IR")}</p>
          <button type="button" className="button button-outline" onClick={retry}>تلاش دوباره</button>
        </section>}
      <p className="legacy-assessment-note" role="status" aria-live="polite">{saveMessage} پاسخ‌های انتخابی برای حفظ حریم خصوصی در ذخیره‌سازی باقی نمی‌مانند.</p>
    </article>

    <article className="legacy-assessment-card">
      <span className="eyebrow">CAPSTONE / PROJECT CHECKLIST</span>
      <h2>{assessment.project.title}</h2>
      <p className="page-lead">{assessment.project.brief}</p>
      <div className="legacy-assessment-progress"><span>{projectChecks.length.toLocaleString("fa-IR")} از {assessment.project.deliverables.length.toLocaleString("fa-IR")} تحویل‌دادنی بررسی شده</span><strong>{Math.round(projectChecks.length/assessment.project.deliverables.length*100).toLocaleString("fa-IR")}٪</strong></div>
      <div className="legacy-assessment-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(projectChecks.length/assessment.project.deliverables.length*100)}><span style={{width:Math.round(projectChecks.length/assessment.project.deliverables.length*100)+"%"}}/></div>
      <ul className="legacy-project-list">{assessment.project.deliverables.map((item,index)=><li key={item}><label><input type="checkbox" checked={projectChecks.includes(index)} disabled={!ready} onChange={event=>toggleProject(index,event.target.checked)}/><span>{item}</span></label></li>)}</ul>
      <h3>معیارهای بازبینی پروژه</h3>
      <ul>{assessment.project.rubric.map(item=><li key={item}>{item}</li>)}</ul>
      <p className="legacy-assessment-note">این چک‌لیست خودارزیابی است؛ تیک‌زدن موارد به معنی تأیید خودکار کیفیت پروژه نیست.</p>
    </article>
  </section>;
}

function requireGrade(assessment: LegacyAcademyAssessment,answers:Record<string,number>):LegacyAcademyAssessmentResult{
  const {gradeAcademyAssessment}=requireLegacyAssessmentModule();
  const result=gradeAcademyAssessment(getCourseId(assessment),answers);
  if(!result)throw new Error("Assessment course was not found.");
  return result;
}
function getCourseId(assessment:LegacyAcademyAssessment):LegacyAcademyAssessmentCourseId {
  const {getAcademyCourseIds,getAcademyAssessment}=requireLegacyAssessmentModule();
  const course=getAcademyCourseIds().find(id=>getAcademyAssessment(id)===assessment||getAcademyAssessment(id)?.title===assessment.title);
  if(!course)throw new Error("Assessment course id is unavailable.");
  return course;
}
function requireLegacyAssessmentModule(){
  // Functions are supplied by the statically imported module below.
  return {gradeAcademyAssessment, getAcademyCourseIds, getAcademyAssessment};
}
import {gradeAcademyAssessment,getAcademyCourseIds,getAcademyAssessment} from "../lib/legacy-academy-assessments.mjs";
