import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/python-course";
import { createSocialMetadata } from "../lib/seo";
import {
  PYTHON_FOUNDATION_LESSON_COUNT,
  PYTHON_FOUNDATION_PROGRESS_KEY,
  pythonFoundationLessons,
  pythonFoundationPractices,
} from "../lib/python-foundation-course";

const pageTitle = "Python از صفر | آکادمی فراسو";
const pageDescription = "دورهٔ مقدماتی Python با ۱۲ درس، نمونه‌کد، خروجی، پرسش مفهومی و تمرین عملی مرحله‌به‌مرحله.";

const styles = String.raw`
.python-course-shell{display:grid;grid-template-columns:minmax(220px,.7fr) minmax(0,1.8fr);gap:18px;align-items:start}
.python-course-sidebar,.python-course-content{min-width:0;padding:20px;border:1px solid var(--line);border-radius:var(--r-lg);background:var(--panel)}
.python-course-sidebar{position:sticky;top:18px}
.python-course-sidebar h2,.python-course-content h2{margin:0 0 12px;font-size:17px}
.python-course-progress{height:8px;overflow:hidden;border-radius:20px;background:var(--line);margin:12px 0}
.python-course-progress span{display:block;height:100%;background:var(--accent);transition:width .2s ease}
.python-course-progress-label{display:flex;justify-content:space-between;gap:10px;color:var(--muted);font-size:10px}
.python-course-lesson-list{display:grid;gap:6px;max-height:620px;overflow:auto;margin:18px 0 0;padding:0;list-style:none}
.python-course-lesson-button{width:100%;display:grid;grid-template-columns:30px minmax(0,1fr) 18px;align-items:center;gap:9px;padding:10px;border:1px solid transparent;border-radius:11px;background:transparent;color:var(--text);text-align:right;cursor:pointer}
.python-course-lesson-button:hover,.python-course-lesson-button[aria-current="step"]{border-color:var(--line2);background:var(--bg2)}
.python-course-lesson-index{color:var(--muted);font-size:10px;font-variant-numeric:tabular-nums}
.python-course-lesson-title{font-size:11px;line-height:1.9}
.python-course-lesson-state{color:var(--accent);font-weight:800}
.python-course-content-top{display:flex;justify-content:space-between;align-items:center;gap:12px;color:var(--muted);font-size:10px}
.python-course-content h2{margin:15px 0;font-size:clamp(22px,3vw,30px)}
.python-course-explanation{color:var(--muted);font-size:13px;line-height:2.2}
.python-course-code-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:18px 0}
.python-course-code-panel{min-width:0;overflow:hidden;border:1px solid var(--line);border-radius:13px;background:var(--bg2)}
.python-course-code-panel h3{margin:0;padding:10px 13px;border-bottom:1px solid var(--line);font-size:11px}
.python-course-code-panel pre{margin:0;min-height:145px;overflow:auto;padding:14px;direction:ltr;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--text);font:11px/1.9 ui-monospace,SFMono-Regular,Consolas,monospace}
.python-course-quiz,.python-course-practice{margin-top:20px;padding:17px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.python-course-quiz h3,.python-course-practice h3{margin:0 0 12px;font-size:15px}
.python-course-choice-list{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.python-course-choice{min-height:44px;padding:10px;border:1px solid var(--line2);border-radius:10px;background:var(--bg2);color:var(--text);text-align:right;font:inherit;font-size:11px;cursor:pointer}
.python-course-choice[aria-pressed="true"]{border-color:var(--accent);background:var(--accent-soft)}
.python-course-answer{margin:12px 0 0;color:var(--muted);font-size:11px;line-height:2}
.python-course-practice p,.python-course-practice li{color:var(--muted);font-size:11px;line-height:2.1}
.python-course-practice ol,.python-course-practice ul{padding-inline-start:22px}
.python-course-practice pre{overflow:auto;padding:12px;border:1px solid var(--line);border-radius:10px;direction:ltr;text-align:left;white-space:pre-wrap;background:var(--bg2);font:11px/1.8 ui-monospace,SFMono-Regular,Consolas,monospace}
.python-course-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.python-course-actions .button{font-size:11px}
.python-course-storage-note{margin-top:14px;color:var(--muted);font-size:10px;line-height:2}
@media(max-width:850px){.python-course-shell{grid-template-columns:1fr}.python-course-sidebar{position:static}.python-course-lesson-list{grid-template-columns:repeat(2,minmax(0,1fr));max-height:none}}
@media(max-width:560px){.python-course-code-grid,.python-course-choice-list{grid-template-columns:1fr}.python-course-sidebar,.python-course-content{padding:14px}}
`;

type StoredProgress = { v: 1; current: number; done: number[] };

function parseProgress(raw: string | null): StoredProgress {
  if (!raw) return { v: 1, current: 0, done: [] };
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object") return { v: 1, current: 0, done: [] };
  const record = value as Record<string, unknown>;
  if (record.v !== 1 || !Array.isArray(record.done)) return { v: 1, current: 0, done: [] };
  const done = record.done.filter((item): item is number =>
    Number.isInteger(item) && item >= 0 && item < PYTHON_FOUNDATION_LESSON_COUNT,
  );
  const uniqueDone = [...new Set(done)];
  const current = Number.isInteger(record.current) &&
    Number(record.current) >= 0 &&
    Number(record.current) < PYTHON_FOUNDATION_LESSON_COUNT
    ? Number(record.current)
    : 0;
  return { v: 1, current, done: uniqueDone };
}

export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle },
  { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];

export default function PythonFoundationCourse() {
  const [current, setCurrent] = useState(0);
  const [done, setDone] = useState<number[]>([]);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [answerShown, setAnswerShown] = useState(false);
  const [ready, setReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [message, setMessage] = useState("پیشرفت این دوره در همین مرورگر ذخیره می‌شود.");

  const lesson = pythonFoundationLessons[current];
  const practice = pythonFoundationPractices[current];
  const percent = Math.round(done.length / PYTHON_FOUNDATION_LESSON_COUNT * 100);

  useEffect(() => {
    try {
      const saved = parseProgress(window.localStorage.getItem(PYTHON_FOUNDATION_PROGRESS_KEY));
      setCurrent(saved.current);
      setDone(saved.done);
    } catch {
      setStorageAvailable(false);
      setMessage("دادهٔ قبلی قابل خواندن نبود یا ذخیره‌سازی مرورگر در دسترس نیست؛ ادامه فقط در همین نشست نمایش داده می‌شود.");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    setSelectedChoice(null);
    setAnswerShown(false);
  }, [current]);

  function persist(nextCurrent: number, nextDone: number[]) {
    setCurrent(nextCurrent);
    setDone(nextDone);
    try {
      window.localStorage.setItem(PYTHON_FOUNDATION_PROGRESS_KEY, JSON.stringify({
        v: 1,
        current: nextCurrent,
        done: nextDone,
      }));
      setStorageAvailable(true);
      setMessage("پیشرفت با همان ساختار قدیمی در همین مرورگر ذخیره شد.");
    } catch {
      setStorageAvailable(false);
      setMessage("ذخیره‌سازی مرورگر در دسترس نیست؛ تغییرات فقط تا زمان بسته‌شدن صفحه باقی می‌مانند.");
    }
  }

  function selectLesson(index: number) {
    if (!Number.isInteger(index) || index < 0 || index >= PYTHON_FOUNDATION_LESSON_COUNT) return;
    persist(index, done);
  }

  function toggleCompletion() {
    const nextDone = done.includes(current)
      ? done.filter((item) => item !== current)
      : [...done, current].sort((a, b) => a - b);
    persist(current, nextDone);
  }

  function checkAnswer() {
    if (selectedChoice === null) return;
    setAnswerShown(true);
  }

  return <div className="page-wrap python-foundation-page">
    <style>{styles}</style>
    <section className="page-hero">
      <span className="eyebrow">FRASO ACADEMY / PYTHON FOUNDATION</span>
      <h1>Python از <em>صفر.</em></h1>
      <p className="page-lead">{pageDescription} پیش‌نمایش کد و خروجی نمونه است؛ خود کد در این صفحه اجرا نمی‌شود.</p>
      <div className="closing-actions">
        <Link to="/academy" className="button button-outline">بازگشت به آکادمی</Link>
        <Link to="/learn" className="button button-primary">چک‌لیست پیشرفت</Link>
      </div>
    </section>
    <section className="python-course-shell">
      <aside className="python-course-sidebar" aria-label="فهرست درس‌های Python">
        <div className="python-course-content-top"><span>۱۲ درس مقدماتی</span><span>{ready ? "بازیابی شد" : "در حال بازیابی"}</span></div>
        <h2>پیشرفت دوره</h2>
        <div className="python-course-progress-label"><span>{done.length} از ۱۲ درس</span><strong>{ready ? percent.toLocaleString("fa-IR") + "٪" : "—"}</strong></div>
        <div className="python-course-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="پیشرفت دوره Python"><span style={{ width: percent + "%" }} /></div>
        <ol className="python-course-lesson-list">
          {pythonFoundationLessons.map((item, index) => <li key={index}>
            <button type="button" className="python-course-lesson-button" aria-current={current === index ? "step" : undefined} onClick={() => selectLesson(index)} disabled={!ready}>
              <span className="python-course-lesson-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="python-course-lesson-title">{item.title}</span>
              <span className="python-course-lesson-state">{done.includes(index) ? "✓" : "·"}</span>
            </button>
          </li>)}
        </ol>
      </aside>

      <article className="python-course-content">
        <div className="python-course-content-top"><span>درس { (current + 1).toLocaleString("fa-IR") } از ۱۲</span><span>{done.includes(current) ? "تکمیل‌شده" : "در حال یادگیری"}</span></div>
        <h2>{lesson.title}</h2>
        <p className="python-course-explanation">{lesson.explanation}</p>
        <div className="python-course-code-grid">
          <section className="python-course-code-panel"><h3>نمونه‌کد Python 3</h3><pre><code>{lesson.code.join("\n")}</code></pre></section>
          <section className="python-course-code-panel"><h3>خروجی مورد انتظار</h3><pre>{lesson.sampleOutput.join("\n")}</pre></section>
        </div>

        <section className="python-course-quiz">
          <h3>پرسش مفهومی</h3>
          <p className="python-course-explanation">{lesson.question}</p>
          <div className="python-course-choice-list" role="group" aria-label="گزینه‌های پرسش">
            {lesson.choices.map((choice, index) => <button key={index} className="python-course-choice" type="button" aria-pressed={selectedChoice === index} onClick={() => { setSelectedChoice(index); setAnswerShown(false); }} disabled={!ready}>{String.fromCharCode(65 + index)}. {choice}</button>)}
          </div>
          <div className="python-course-actions"><button type="button" className="button button-primary" disabled={selectedChoice === null || answerShown || !ready} onClick={checkAnswer}>بررسی پاسخ</button></div>
          {answerShown && <p className="python-course-answer" role="status">{selectedChoice === lesson.correctChoice ? "درست است. " : "این گزینه درست نیست. "} {lesson.answerExplanation}</p>}
        </section>

        <section className="python-course-practice">
          <span className="eyebrow">PRACTICAL TASK / APPLY THE CONCEPT</span>
          <h3>{practice.title}</h3>
          <p>{practice.prompt}</p>
          <strong>مراحل انجام</strong><ol>{practice.steps.map((item) => <li key={item}>{item}</li>)}</ol>
          <strong>معیارهای بررسی</strong><ul>{practice.criteria.map((item) => <li key={item}>{item}</li>)}</ul>
          <strong>نمونهٔ خروجی</strong><pre>{practice.example}</pre>
        </section>

        <div className="python-course-actions">
          <button type="button" className="button button-outline" disabled={current === 0 || !ready} onClick={() => selectLesson(current - 1)}>درس قبلی</button>
          <button type="button" className="button button-primary" disabled={!ready} onClick={toggleCompletion}>{done.includes(current) ? "لغو علامت تکمیل" : "علامت‌گذاری درس به‌عنوان آموخته‌شده"}</button>
          <button type="button" className="button button-outline" disabled={current === PYTHON_FOUNDATION_LESSON_COUNT - 1 || !ready} onClick={() => selectLesson(current + 1)}>درس بعدی</button>
        </div>
        <p className="python-course-storage-note" role="status" aria-live="polite">{message} {storageAvailable ? "" : "برای حفظ پیشرفت، دسترسی به ذخیره‌سازی محلی را بررسی کن."}</p>
      </article>
    </section>
  </div>;
}
