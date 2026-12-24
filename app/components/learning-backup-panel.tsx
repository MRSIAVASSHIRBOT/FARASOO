import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  createLearningBackup,
  LearningBackupRestoreError,
  MAX_LEARNING_BACKUP_FILE_BYTES,
  parseLearningBackup,
  restoreLearningBackup,
} from "../lib/learning-backup";

export function LearningBackupPanel() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function handleExport() {
    try {
      const serialized = createLearningBackup(window.localStorage);
      const blob = new Blob([serialized], { type: "application/json;charset=utf-8" });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `fraso-learning-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setMessage("نسخهٔ پشتیبان پیشرفت یادگیری دانلود شد. فایل JSON رمزنگاری نشده است؛ آن را در جای امن نگه دار.");
    } catch {
      setMessage("ساخت نسخهٔ پشتیبان انجام نشد. ممکن است یکی از داده‌های محلی نامعتبر یا فضای ذخیره‌سازی در دسترس نباشد.");
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setBusy(true);
    try {
      if (file.size > MAX_LEARNING_BACKUP_FILE_BYTES) {
        throw new RangeError("Backup file is too large.");
      }
      const serialized = await file.text();
      const backup = parseLearningBackup(serialized);
      const description = [
        `درس‌ها: ${backup.lessonProgress.length}`,
        `تمرین‌ها: ${backup.practiceProgress.length}`,
        `ارزیابی‌ها: ${backup.assessmentResults.length}`,
        `چک‌لیست‌های قدیمی: ${backup.legacyChecklists.length} مسیر · ${backup.legacyChecklists.reduce((total, item) => total + item.completedLessonIds.length, 0)} نشانگر`,
        `دورهٔ Python قدیمی: ${backup.legacyPythonCourse?.done.length ?? 0} از ۱۲ درس`,
        `آکادمی قدیمی: ${Object.keys(backup.legacyAcademy.progress?.progress ?? {}).length} مسیر · ${Object.keys(backup.legacyAcademy.assessments?.results ?? {}).length} ارزیابی · ${backup.legacyAcademy.practice?.completed.length ?? 0} تمرین تکمیل‌شده`,
        `آخرین درس بازشده: ${backup.lastLessonVisit ? "دارد" : "ندارد"}`,
      ].join("\n");
      const confirmed = window.confirm(
        "محتوای فایل پشتیبان معتبر است.\n\n" +
        description +
        "\n\nاطلاعات با داده‌های فعلی ادغام می‌شوند؛ هیچ رکوردی حذف نمی‌شود. " +
        "برای هر تمرین و ارزیابی، نسخهٔ دارای زمان جدیدتر نگه داشته می‌شود؛ پیشرفت دوره‌های قدیمی، ارزیابی‌ها و تمرینگاه نیز با داده‌های فعلی ادغام می‌شوند. ادامه می‌دهی؟",
      );
      if (!confirmed) {
        setMessage("بازیابی لغو شد؛ داده‌های فعلی تغییری نکردند.");
        return;
      }

      const summary = restoreLearningBackup(window.localStorage, serialized);
      setMessage(
        `ادغام انجام شد: ${summary.lessonCourses} مسیر، ${summary.practiceExercises} تمرین، ${summary.assessmentResults} ارزیابی، ${summary.legacyChecklistTracks} چک‌لیست قدیمی و ${summary.legacyPythonCourseLessons} درس Python قدیمی، ${summary.legacyAcademyCourses} مسیر آکادمی قدیمی، ${summary.legacyAcademyAssessments} ارزیابی قدیمی و ${summary.legacyAcademyPracticeChallenges} تمرین JavaScript بررسی شد؛ ${summary.legacyLessonMarkers} نشانگر چک‌لیست و در مجموع ${summary.updatedRecords} رکورد به‌روزرسانی شد. داده‌های فعلی حذف نشدند.`,
      );
    } catch (error) {
      if (error instanceof LearningBackupRestoreError) {
        setMessage(error.rollbackSucceeded
          ? "بازیابی کامل نشد؛ تغییرات انجام‌شده به وضعیت قبلی بازگردانده شدند."
          : "بازیابی کامل نشد و بازگردانی همهٔ تغییرات ممکن نبود. فضای ذخیره‌سازی مرورگر را بررسی کن و دوباره وضعیت را بازبینی کن.");
      } else {
        setMessage("فایل پشتیبان معتبر نیست، بیش از حد بزرگ است یا داده‌های محلی فعلی قابل ادغام نیستند. هیچ تغییری اعمال نشد.");
      }
    } finally {
      setBusy(false);
      input.value = "";
    }
  }

  return (
    <section className="learning-backup-panel" aria-labelledby="learning-backup-title">
      <div className="learning-backup-copy">
        <span className="eyebrow">YOUR DATA / LOCAL BACKUP</span>
        <h2 id="learning-backup-title">پیشرفتت را همراه خودت نگه دار.</h2>
        <p>
          نشانگر درس‌ها، چک‌لیست‌های قدیمی، دورهٔ Python قبلی، پیشرفت آکادمی قدیمی، نتایج ارزیابی‌ها، تمرینگاه JavaScript و آخرین درس بازشده را
          در یک فایل ذخیره کن یا روی همین مرورگر بازیابی کن. این فایل فقط روی دستگاه
          تو ساخته می‌شود و به حساب ابری ارسال نمی‌شود.
        </p>
        <small>
          فایل شامل متن پیش‌نویس تمرین‌هاست و رمزنگاری نشده؛ آن را عمومی یا در دستگاه
          مشترک رها نکن. واردکردن فایل، داده‌های فعلی را حذف نمی‌کند.
        </small>
      </div>
      <div className="learning-backup-actions">
        <button type="button" className="button button-primary" onClick={handleExport}>
          دانلود نسخهٔ پشتیبان
        </button>
        <button
          type="button"
          className="button button-outline"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          {busy ? "در حال بررسی فایل…" : "بازیابی از فایل پشتیبان"}
        </button>
        <input
          ref={inputRef}
          className="sr-only"
          type="file"
          accept="application/json,.json"
          aria-label="انتخاب فایل پشتیبان یادگیری فراسو"
          onChange={handleImport}
        />
        {message && <p className="learning-backup-message" role="status" aria-live="polite">{message}</p>}
      </div>
    </section>
  );
}
