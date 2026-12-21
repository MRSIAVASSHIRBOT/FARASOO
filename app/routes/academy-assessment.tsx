import { useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/academy-assessment";
import { createSocialMetadata } from "../lib/seo";
import { courseAssessments, scoreAssessment } from "../lib/assessments";

export async function loader({ params }: Route.LoaderArgs) {
  const courseId = params.courseId;
  if (courseId !== "software" && courseId !== "ai" && courseId !== "systems") {
    throw new Response("ارزیابی پیدا نشد", { status: 404 });
  }
  return { assessment: courseAssessments[courseId] };
}

export const meta: Route.MetaFunction = ({ loaderData, location }) => {
  const title = (loaderData?.assessment.title ?? "ارزیابی مفهومی") + " | فراسو";
  const description = "ارزیابی مفهومی و بازخورد آموزشی آکادمی فراسو.";
  return [
    { title },
    { name: "description", content: description },
    ...createSocialMetadata(title, description, location.pathname),
  ];
};

export default function AcademyAssessment({ loaderData }: Route.ComponentProps) {
  const { assessment } = loaderData;
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const result = submitted ? scoreAssessment(assessment, answers) : null;

  function choose(questionId: string, optionIndex: number) {
    if (submitted) return;
    setAnswers((current) => ({ ...current, [questionId]: optionIndex }));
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

      <form className="assessment-form" onSubmit={(event) => { event.preventDefault(); if (Object.keys(answers).length === assessment.questions.length) setSubmitted(true); }}>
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
            <button className="button button-outline" type="button" onClick={() => { setAnswers({}); setSubmitted(false); }}>تلاش دوباره</button>
          </section>
        )}
      </form>
    </div>
  );
}
