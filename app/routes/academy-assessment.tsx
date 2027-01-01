import { lazy, Suspense, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/academy-assessment";
import { createSocialMetadata } from "../lib/seo";
import { courseAssessments, scoreAssessment } from "../lib/assessments";
import { saveAssessmentResult } from "../lib/assessment-progress";
import { getAcademyAssessment, getAcademyCourseIds } from "../lib/legacy-academy-assessments.mjs";
const LegacyAcademyAssessmentView = lazy(() =>
  import("../components/legacy-academy-assessment").then((module) => ({
    default: module.LegacyAcademyAssessmentView,
  })),
);

export async function loader({ params }: Route.LoaderArgs) {
  const courseId = params.courseId ?? "";
  const legacyCourseId = getAcademyCourseIds().find((id) => id === courseId);
  if (legacyCourseId) {
    const assessment = getAcademyAssessment(legacyCourseId);
    if (assessment) return { mode: "legacy" as const, courseId: legacyCourseId, assessment };
  }
  if (courseId !== "software" && courseId !== "ai" && courseId !== "systems") {
    throw new Response("ارزیابی پیدا نشد", { status: 404 });
  }
  return { mode: "native" as const, assessment: courseAssessments[courseId] };
}

export const meta: Route.MetaFunction = ({ loaderData, location }) => {
  const title = (loaderData?.assessment.title ?? "ارزیابی مفهومی") + " | فراسو";
  const description = `${loaderData?.assessment.title ?? "ارزیابی مفهومی"} در آکادمی فراسو؛ سنجش درک مفاهیم، دریافت بازخورد آموزشی و تعیین گام بعدی برای تمرین و پیشرفت.`;
  return [
    { title },
    { name: "description", content: description },
    ...createSocialMetadata(title, description, location.pathname),
  ];
};

export default function AcademyAssessment({ loaderData }: Route.ComponentProps) {
  if (loaderData.mode === "legacy") {
    return <Suspense fallback={<div className="page-wrap assessment-page" role="status" aria-busy="true">در حال آماده‌سازی ارزیابی…</div>}><div className="page-wrap assessment-page">
      <nav className="article-breadcrumb"><Link to="/academy">آکادمی</Link><span>/</span><Link to={"/academy/" + loaderData.courseId}>مسیر آموزشی</Link><span>/</span><span>ارزیابی</span></nav>
      <header className="page-hero assessment-hero"><span className="eyebrow">FRASO ACADEMY / LEGACY KNOWLEDGE CHECK</span><h1>{loaderData.assessment.title}</h1><p className="page-lead">آزمون پنج‌پرسشی این مسیر با حدنصاب اصلی ۸۰٪، همراه با چک‌لیست تحویل‌دادنی‌های پروژه.</p></header>
      <LegacyAcademyAssessmentView courseId={loaderData.courseId} assessment={loaderData.assessment} />
    </div></Suspense>;
  }
  const { assessment } = loaderData;
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const result = submitted ? scoreAssessment(assessment, answers) : null;

  function choose(questionId: string, optionIndex: number) {
    if (submitted) return;
    setAnswers((current) => ({ ...current, [questionId]: optionIndex }));
  }

  function submitAssessment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (Object.keys(answers).length !== assessment.questions.length) return;

    const scored = scoreAssessment(assessment, answers);
    let saved = false;
    try {
      saved = saveAssessmentResult(window.localStorage, assessment.courseId, scored);
    } catch {
      saved = false;
    }
    setSaveMessage(saved
      ? "خلاصهٔ نتیجه در همین مرورگر ذخیره شد؛ پاسخ‌های انتخابی ذخیره نشده‌اند."
      : "نتیجه نمایش داده شد، اما ذخیره‌سازی محلی این مرورگر در دسترس نبود.");
    setSubmitted(true);
  }

  return (
    <div className="page-wrap assessment-page">
      <nav className="article-breadcrumb"><Link to="/academy">آکادمی</Link><span>/</span><Link to={"/academy/" + assessment.courseId}>مسیر آموزشی</Link><span>/</span><span>ارزیابی</span></nav>
      <header className="page-hero assessment-hero">
        <span className="eyebrow">FRASO ACADEMY / KNOWLEDGE CHECK</span>
        <h1>{assessment.title}</h1>
        <p className="page-lead">{assessment.introduction}</p>
        <div className="assessment-progress" role="status" aria-live="polite" aria-atomic="true"><span>{Object.keys(answers).length.toLocaleString("fa-IR")} از {assessment.questions.length.toLocaleString("fa-IR")} پرسش پاسخ داده شده</span><span>حد نصاب پیشنهادی: ۷۰٪</span></div>
      </header>

      <form className="assessment-form" onSubmit={submitAssessment}>
        {assessment.questions.map((item, index) => {
          const detail = result?.details[index];
          return (
            <fieldset className="assessment-question" key={item.id}>
              <legend><span className="assessment-number">۰{index + 1}</span>{item.prompt}</legend>
              <div className="assessment-options">
                {item.options.map((option, optionIndex) => (
                  <label className={"assessment-option" + (answers[item.id] === optionIndex ? " is-selected" : "") + (detail && optionIndex === detail.correctIndex ? " is-correct" : "") + (submitted && answers[item.id] === optionIndex && !detail?.correct ? " is-incorrect" : "")} key={optionIndex}>
                    <input type="radio" name={item.id} value={optionIndex} checked={answers[item.id] === optionIndex} disabled={submitted} onChange={() => choose(item.id, optionIndex)} />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
              {detail && <div className="assessment-feedback"><strong>{detail.correct ? "پاسخ درست" : "برای مرور دوباره"}</strong><p>{detail.explanation}</p><small>مهارت: {detail.skill}</small></div>}
            </fieldset>
          );
        })}
        {!submitted ? (
          <button className="button button-primary assessment-submit" type="submit" disabled={Object.keys(answers).length !== assessment.questions.length}>ثبت پاسخ‌ها و دیدن بازخورد</button>
        ) : (
          <section className="assessment-result" aria-live="polite">
            <span className="eyebrow">YOUR RESULT</span>
            <strong>{result?.percentage}٪</strong>
            <h2>{result?.passed ? "ارزیابی را با موفقیت گذراندی" : "نیاز به مرور و تمرین بیشتر داری"}</h2>
            <p>از {result?.total} پرسش، {result?.correct} پاسخ درست بود. توضیح هر پرسش را مرور کن و سپس دوباره ارزیابی را انجام بده.</p>
            <p className="assessment-save-status" role="status">{saveMessage}</p>
            <button className="button button-outline" type="button" onClick={() => { setAnswers({}); setSubmitted(false); setSaveMessage(""); }}>تلاش دوباره</button>
          </section>
        )}
      </form>
    </div>
  );
}
