import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/academy-practice";
import { createSocialMetadata } from "../lib/seo";
import { getExercisesForCourse } from "../lib/practical-exercises";
import { loadPracticeProgress, savePracticeProgress } from "../lib/practice-storage";
import { LegacyJavascriptPracticeView } from "../components/legacy-javascript-practice";

const courseTitles = {
  software: "مهندسی نرم‌افزار و Python",
  ai: "هوش مصنوعی و داده",
  systems: "سیستم‌عامل و شبکه",
  javascript: "JavaScript",
} as const;

export async function loader({ params }: Route.LoaderArgs) {
  const courseId = params.courseId ?? "";
  if (courseId === "javascript") {
    return { mode: "legacy" as const, courseId: "javascript" as const };
  }
  if (courseId !== "software" && courseId !== "ai" && courseId !== "systems") {
    throw new Response("آزمایشگاه این مسیر پیدا نشد", { status: 404 });
  }

  const exercises = getExercisesForCourse(courseId);
  if (exercises.length === 0) {
    throw new Response("تمرینی برای این مسیر ثبت نشده است", { status: 404 });
  }
  const validatedCourseId = courseId as keyof typeof courseTitles;
  return { mode: "native" as const, courseId: validatedCourseId, exercises };
}

export const meta: Route.MetaFunction = ({ loaderData, location }) => {
  const title = loaderData
    ? "تمرین عملی " + courseTitles[loaderData.courseId] + " | فراسو"
    : "تمرین عملی | فراسو";
  const description = "محیط تمرین مرحله‌ای آکادمی فراسو با راهنما، فضای پاسخ و خودارزیابی؛ برای حل مسئله، مرور مفاهیم و تقویت مهارت برنامه‌نویسی.";
  return [
    { title },
    { name: "description", content: description },
    ...createSocialMetadata(title, description, location.pathname),
  ];
};

export default function AcademyPractice({ loaderData }: Route.ComponentProps) {
  if (loaderData.mode === "legacy") return <LegacyJavascriptPracticeView />;
  const { courseId, exercises } = loaderData;
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [visibleHints, setVisibleHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [draft, setDraft] = useState("");
  const [checkedCriteria, setCheckedCriteria] = useState<number[]>([]);
  const [restoredExerciseId, setRestoredExerciseId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "error">("idle");
  const exercise = exercises[selectedIndex] ?? exercises[0];

  useEffect(() => {
    if (!exercise) return;
    setRestoredExerciseId(null);
    try {
      const progress = loadPracticeProgress(window.localStorage, exercise.id, exercise.rubric.length);
      setDraft(progress?.draft ?? "");
      setCheckedCriteria(progress?.checkedCriteria ?? []);
      setSaveState(progress ? "saved" : "idle");
    } catch {
      setDraft("");
      setCheckedCriteria([]);
      setSaveState("error");
    }
    setRestoredExerciseId(exercise.id);
  }, [exercise?.id]);

  useEffect(() => {
    if (!exercise || restoredExerciseId !== exercise.id) return;
    try {
      const saved = savePracticeProgress(window.localStorage, exercise.id, {
        draft,
        checkedCriteria,
      });
      setSaveState(saved ? "saved" : "error");
    } catch {
      setSaveState("error");
    }
  }, [exercise?.id, draft, checkedCriteria, restoredExerciseId]);

  if (!exercise) {
    return <div className="page-wrap practice-page"><p>فعلاً تمرینی برای نمایش وجود ندارد.</p></div>;
  }

  const earnedPoints = exercise.rubric.reduce(
    (total, criterion, index) => total + (checkedCriteria.includes(index) ? criterion.points : 0),
    0,
  );
  const possiblePoints = exercise.rubric.reduce((total, criterion) => total + criterion.points, 0);

  function selectExercise(index: number) {
    if (index === selectedIndex) return;
    setRestoredExerciseId(null);
    setSelectedIndex(index);
    setVisibleHints(0);
    setShowSolution(false);
  }

  function toggleCriterion(index: number, checked: boolean) {
    setCheckedCriteria((current) =>
      checked ? [...current, index] : current.filter((item) => item !== index),
    );
  }

  return (
    <div className="page-wrap practice-page">
      <nav className="article-breadcrumb">
        <Link to="/academy">آکادمی</Link><span>/</span>
        <Link to={"/academy/" + courseId}>مسیر آموزشی</Link><span>/</span>
        <span>تمرین عملی</span>
      </nav>

      <header className="page-hero practice-hero">
        <span className="eyebrow">FRASO ACADEMY / PRACTICE LAB</span>
        <h1>یادگیری با <em>تمرین</em></h1>
        <p className="page-lead">
          {courseTitles[courseId]}؛ مسئله را تحلیل کن، راهنماها را به‌ترتیب باز کن و در پایان با معیارهای مشخص، کار خودت را مرور کن.
        </p>
        <div className="practice-notice">
          <span className="practice-notice-mark">i</span>
          <p>این نسخه کد را اجرا نمی‌کند و پاسخت را به سرور نمی‌فرستد. پیش‌نویس و معیارهای خودارزیابی فقط در حافظهٔ محلی همین مرورگر ذخیره می‌شوند؛ اطلاعات حساس وارد نکن.</p>
        </div>
      </header>

      <div className="practice-layout">
        <aside className="practice-sidebar" aria-label="فهرست تمرین‌ها">
          <div className="practice-sidebar-heading">
            <span className="eyebrow">YOUR WORKBENCH</span>
            <strong>تمرین‌های این مسیر</strong>
            <small>{exercises.length} تمرین مرحله‌بندی‌شده</small>
          </div>
          <div className="practice-exercise-list">
            {exercises.map((item, index) => (
              <button
                className={"practice-exercise-choice" + (selectedIndex === index ? " is-active" : "")}
                type="button"
                key={item.id}
                aria-pressed={selectedIndex === index}
                onClick={() => selectExercise(index)}
              >
                <span className="practice-choice-number">۰{index + 1}</span>
                <span className="practice-choice-copy">
                  <strong>{item.title}</strong>
                  <small>{item.level === "beginner" ? "مقدماتی" : "میانی"}</small>
                </span>
                <span className="practice-choice-arrow" aria-hidden="true">←</span>
              </button>
            ))}
          </div>
          <Link className="practice-back-link" to={"/academy/" + courseId}>بازگشت به نقشهٔ مسیر ↗</Link>
        </aside>

        <section className="practice-main" aria-label="تمرین انتخاب‌شده">
          <section className="practice-card">
            <div className="practice-card-topline">
              <span className="eyebrow">EXERCISE 0{selectedIndex + 1}</span>
              <span className={"practice-level " + exercise.level}>{exercise.level === "beginner" ? "مقدماتی" : "میانی"}</span>
            </div>
            <h2>{exercise.title}</h2>
            <p className="practice-objective"><strong>هدف تمرین:</strong> {exercise.objective}</p>
            <div className="practice-divider" />
            <h3>صورت مسئله</h3>
            <p className="practice-task">{exercise.task}</p>
            <h3>کد یا دادهٔ آغازین</h3>
            <pre className="practice-code"><code>{exercise.starter}</code></pre>
            <div className="practice-expectations">
              <strong>از کجا بفهمی به نتیجه رسیده‌ای؟</strong>
              <ul>{exercise.expectedBehavior.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
            <aside className="practice-safety-note" role="note">
              <strong>نکتهٔ ایمنی و محدودهٔ تمرین</strong>
              <p>{exercise.safetyNote}</p>
            </aside>
          </section>

          <section className="practice-card">
            <span className="eyebrow">YOUR WORKSPACE</span>
            <h2>فضای پاسخ تو</h2>
            <p className="practice-muted">راه‌حل، تحلیل یا کد خودت را اینجا یادداشت کن. این فضا برای تمرین و بازبینی شخصی است و اجرای برنامه در آن فعال نیست.</p>
            <label className="practice-field-label" htmlFor="practice-draft">پاسخ و روند فکری</label>
            <textarea
              id="practice-draft"
              className="practice-draft"
              rows={7}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="اول مسئله را با زبان خودت توضیح بده؛ بعد راه‌حل یا کدت را بنویس..."
            />
            <div className="practice-draft-footer">
              <span>{draft.length.toLocaleString("fa-IR")} نویسه در پیش‌نویس</span><span className="practice-save-status" aria-live="polite">{saveState === "saved" ? "در این مرورگر ذخیره شد" : saveState === "error" ? "ذخیره‌سازی محلی در دسترس نیست" : "در حال آماده‌سازی..."}</span>
              <button className="button button-outline practice-reset" type="button" onClick={() => setDraft("")} disabled={!draft}>پاک‌کردن پیش‌نویس</button>
            </div>
          </section>

          <section className="practice-card practice-hint-card">
            <span className="eyebrow">STEP-BY-STEP GUIDANCE</span>
            <h2>راهنمای تدریجی</h2>
            <p className="practice-muted">ابتدا خودت فکر کن. هر بار فقط یک راهنما را باز کن تا فرصت حل مسئله از بین نرود.</p>
            {visibleHints > 0 && (
              <ol className="practice-hint-list" aria-live="polite">
                {exercise.hints.slice(0, visibleHints).map((hint, index) => <li key={index}><span>۰{index + 1}</span>{hint}</li>)}
              </ol>
            )}
            <button
              className="button button-primary"
              type="button"
              onClick={() => setVisibleHints((current) => Math.min(current + 1, exercise.hints.length))}
              disabled={visibleHints >= exercise.hints.length}
            >
              {visibleHints === 0 ? "نمایش راهنمای اول" : visibleHints < exercise.hints.length ? "نمایش راهنمای بعدی" : "همهٔ راهنماها نمایش داده شد"}
            </button>
          </section>

          <section className="practice-card practice-rubric-card">
            <span className="eyebrow">SELF REVIEW / RUBRIC</span>
            <h2>خودارزیابی پاسخ</h2>
            <p className="practice-muted">پس از حل تمرین، معیارهایی را که واقعاً رعایت کرده‌ای علامت بزن. این امتیاز، خودارزیابی توست و نمره‌دهی خودکار یا تأیید مهارت محسوب نمی‌شود.</p>
            <div className="practice-rubric-list">
              {exercise.rubric.map((criterion, index) => (
                <label className="practice-rubric-item" key={criterion.criterion}>
                  <input
                    type="checkbox"
                    checked={checkedCriteria.includes(index)}
                    onChange={(event) => toggleCriterion(index, event.target.checked)}
                  />
                  <span>{criterion.criterion}</span>
                  <small>{criterion.points} امتیاز</small>
                </label>
              ))}
            </div>
            <div className="practice-self-score" aria-live="polite">
              <span>امتیاز خودارزیابی</span>
              <strong>{earnedPoints} <small>/ {possiblePoints}</small></strong>
            </div>
          </section>

          <section className="practice-solution-card">
            <div>
              <span className="eyebrow">REFERENCE / REVIEW</span>
              <h2>پاسخ مرجع</h2>
              <p>فقط بعد از تلاش خودت آن را ببین و تفاوت روش‌ها را بررسی کن.</p>
            </div>
            <button className="button button-outline" type="button" onClick={() => setShowSolution((current) => !current)}>
              {showSolution ? "پنهان‌کردن پاسخ" : "نمایش پاسخ مرجع"}
            </button>
            {showSolution && <pre className="practice-code practice-solution-code"><code>{exercise.referenceSolution}</code></pre>}
          </section>
        </section>
      </div>
    </div>
  );
}
