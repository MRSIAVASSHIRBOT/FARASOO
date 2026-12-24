import { useEffect, useState } from "react";
import type { LegacyAcademyCourse } from "../lib/legacy-academy-courses";
import {
  LEGACY_ACADEMY_PROGRESS_KEY,
  parseLegacyAcademyProgress,
  serializeLegacyAcademyProgress,
  type LegacyAcademyProgress,
} from "../lib/legacy-academy-state";

const styles = String.raw`
.legacy-course-view{display:grid;gap:18px;margin:34px 0}
.legacy-course-summary{padding:18px;border:1px solid var(--line);border-radius:var(--r-lg);background:var(--panel)}
.legacy-course-summary p,.legacy-course-summary li{font-size:11px;line-height:2;color:var(--muted)}
.legacy-course-summary ul{padding-inline-start:22px}
.legacy-course-progress{display:flex;justify-content:space-between;align-items:center;gap:12px;color:var(--muted);font-size:11px}
.legacy-course-progress strong{color:var(--accent);font-size:20px}
.legacy-course-progress-track{height:7px;overflow:hidden;border-radius:20px;background:var(--line);margin-top:10px}
.legacy-course-progress-track span{display:block;height:100%;background:var(--accent)}
.legacy-course-lesson{padding:20px;border:1px solid var(--line);border-radius:var(--r-lg);background:var(--panel);min-width:0}
.legacy-course-lesson-top{display:flex;align-items:flex-start;justify-content:space-between;gap:14px}
.legacy-course-lesson h2{margin:8px 0;font-size:clamp(18px,2.4vw,25px)}
.legacy-course-lesson p,.legacy-course-lesson li{color:var(--muted);font-size:11px;line-height:2.1}
.legacy-course-lesson h3{margin:18px 0 8px;font-size:13px}
.legacy-course-lesson ul,.legacy-course-lesson ol{padding-inline-start:22px}
.legacy-course-code{overflow:auto;max-width:100%;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--bg2);direction:ltr;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.9 ui-monospace,SFMono-Regular,Consolas,monospace}
.legacy-course-complete{display:flex;align-items:center;gap:10px;margin-top:18px;padding-top:14px;border-top:1px solid var(--line);color:var(--text);font-size:11px}
.legacy-course-complete input{width:18px;height:18px;accent-color:var(--accent)}
.legacy-course-status{margin:0;color:var(--muted);font-size:10px;line-height:1.9}
@media(max-width:600px){.legacy-course-lesson{padding:15px}.legacy-course-lesson-top{display:grid}}
`;

function emptyProgress(): LegacyAcademyProgress {
  return { progress: {}, meta: { lastCourse: null, lastLesson: 0, updatedAt: null } };
}

export function LegacyAcademyCourseView({ course }: { course: LegacyAcademyCourse }) {
  const [completed, setCompleted] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("پیشرفت این دوره از کلید قدیمی آکادمی بازیابی می‌شود.");

  const progressPercent = Math.round(completed.length / course.lessons.length * 100);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LEGACY_ACADEMY_PROGRESS_KEY);
      const parsed = raw ? parseLegacyAcademyProgress(JSON.parse(raw)) : emptyProgress();
      setCompleted(parsed?.progress[course.id] ?? []);
      setStatus("پیشرفت قبلی همین دوره در این مرورگر بازیابی شد.");
    } catch {
      setCompleted([]);
      setStatus("دادهٔ پیشین قابل خواندن نبود؛ وضعیت جدید فقط تا زمان بسته‌شدن این صفحه نمایش داده می‌شود.");
    } finally {
      setReady(true);
    }
  }, [course.id]);

  function toggleLesson(index: number, checked: boolean) {
    const next = checked
      ? [...new Set([...completed, index])].sort((a, b) => a - b)
      : completed.filter((item) => item !== index);
    setCompleted(next);
    try {
      const raw = window.localStorage.getItem(LEGACY_ACADEMY_PROGRESS_KEY);
      const current = raw ? parseLegacyAcademyProgress(JSON.parse(raw)) : emptyProgress();
      if (!current) throw new TypeError("Legacy Academy progress is unavailable.");
      const nextState: LegacyAcademyProgress = {
        progress: { ...current.progress, [course.id]: next },
        meta: {
          lastCourse: course.id,
          lastLesson: index,
          updatedAt: new Date().toISOString(),
        },
      };
      window.localStorage.setItem(LEGACY_ACADEMY_PROGRESS_KEY, serializeLegacyAcademyProgress(nextState));
      setStatus("پیشرفت با همان کلید و ساختار قدیمی آکادمی ذخیره شد.");
    } catch {
      setStatus("ذخیره‌سازی محلی در دسترس نبود؛ تغییر تا پایان این نشست نمایش داده می‌شود.");
    }
  }

  return <section className="legacy-course-view" aria-label="درس‌های دورهٔ قدیمی آکادمی">
    <style>{styles}</style>
    <article className="legacy-course-summary">
      <span className="eyebrow">LEGACY CURRICULUM / PRESERVED CONTENT</span>
      <h2>{course.title}</h2><p>{course.overview}</p><h3>پیشرفت و درس‌های این مسیر</h3>
      <div className="legacy-course-progress"><span>{completed.length.toLocaleString("fa-IR")} از {course.lessons.length.toLocaleString("fa-IR")} درس تکمیل‌شده</span><strong>{ready ? progressPercent.toLocaleString("fa-IR") + "٪" : "—"}</strong></div>
      <div className="legacy-course-progress-track" role="progressbar" aria-label={"پیشرفت دورهٔ " + course.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent}><span style={{ width: progressPercent + "%" }} /></div>
      <h3>خروجی‌های یادگیری</h3>
      <ul>{course.outcomes.map((item) => <li key={item}>{item}</li>)}</ul>
      <p className="legacy-course-status" role="status" aria-live="polite">{status}</p>
    </article>
    {course.lessons.map((lesson, index) => <article className="legacy-course-lesson" id={"legacy-lesson-" + (index + 1)} key={lesson.title}>
      <div className="legacy-course-lesson-top"><div><span className="eyebrow">LESSON {String(index + 1).padStart(2, "0")} / 05</span><h2>{lesson.title}</h2><p>{lesson.description}</p></div><span className="card-overline">{course.level}</span></div>
      <h3>نمونه‌کد</h3><pre className="legacy-course-code"><code>{lesson.code}</code></pre>
      <h3>مفاهیم اصلی</h3><ul>{lesson.guide.concepts.map((item) => <li key={item}>{item}</li>)}</ul>
      <h3>تمرین هدایت‌شده</h3><p>{lesson.guide.practice}</p>
      <h3>چالش تکمیلی</h3><p>{lesson.guide.challenge}</p>
      <h3>معیارهای بررسی</h3><ul>{lesson.guide.checklist.map((item) => <li key={item}>{item}</li>)}</ul>
      <h3>خطاهای رایج</h3><ul>{lesson.guide.pitfalls.map((item) => <li key={item}>{item}</li>)}</ul>
      <label className="legacy-course-complete"><input type="checkbox" checked={completed.includes(index)} disabled={!ready} onChange={(event) => toggleLesson(index, event.target.checked)} /><span>این درس را به‌عنوان تکمیل‌شده علامت بزن</span></label>
    </article>)}
  </section>;
}
