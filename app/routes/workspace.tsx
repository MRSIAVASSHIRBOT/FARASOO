import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { createWorkspaceBackup, MAX_WORKSPACE_BACKUP_FILE_LENGTH, parseWorkspaceBackup } from "../lib/workspace-backup";
import type { Route } from "./+types/workspace";

export const meta: Route.MetaFunction = () => [
  { title: "فضای کار | فراسو" },
  { name: "description", content: "فضای شخصی برای یادداشت‌ها، پیش‌نویس‌ها و شکل‌دادن به ایده‌ها." },
];

const STORAGE_KEY = "fraso-workspace-draft";

const starters = [
  "ایده‌ام را به مسئله و راه‌حل تبدیل کن",
  "برای یک پروژه، محدوده و مراحل اجرا را مشخص کن",
  "یک موضوع را با مثال‌های ساده توضیح بده",
];

type SaveState = "loading" | "saved" | "unavailable";

export default function Workspace() {
  const [draft, setDraft] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("loading");
  const [backupMessage, setBackupMessage] = useState("");
  const backupInputRef = useRef<HTMLInputElement>(null);

  // Restore the existing draft before enabling writes. Without this gate,
  // the initial empty React state can overwrite the saved draft on mount.
  useEffect(() => {
    try {
      setDraft(window.localStorage.getItem(STORAGE_KEY) ?? "");
    } catch {
      setSaveState("unavailable");
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    try {
      window.localStorage.setItem(STORAGE_KEY, draft);
      setSaveState("saved");
    } catch {
      // Storage can be disabled or full; keep the editor usable regardless.
      setSaveState("unavailable");
    }
  }, [draft, hydrated]);

  function handleBackupExport() {
    try {
      const serialized = createWorkspaceBackup(draft);
      const blob = new Blob([serialized], { type: "application/json;charset=utf-8" });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `fraso-workspace-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setBackupMessage("نسخهٔ پشتیبان دانلود شد؛ فایل شامل متن خام یادداشت است و رمزنگاری نشده است.");
    } catch {
      setBackupMessage("ساخت نسخهٔ پشتیبان انجام نشد. فضای ذخیره‌سازی یا مرورگر را بررسی کن.");
    }
  }

  async function handleBackupImport(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    try {
      if (file.size > MAX_WORKSPACE_BACKUP_FILE_LENGTH) {
        throw new RangeError("Backup file is too large");
      }
      const importedDraft = parseWorkspaceBackup(await file.text());
      if (
        draft.trim().length > 0 &&
        !window.confirm("یادداشت فعلی با محتوای نسخهٔ پشتیبان جایگزین می‌شود. ادامه می‌دهی؟")
      ) {
        setBackupMessage("بازیابی لغو شد؛ یادداشت فعلی تغییر نکرد.");
        return;
      }
      setDraft(importedDraft);
      setBackupMessage("یادداشت از فایل پشتیبان بازیابی شد. وضعیت ذخیره‌سازی مرورگر را هم بررسی کن.");
    } catch {
      setBackupMessage("این فایل نسخهٔ پشتیبان معتبر فراسو نیست یا اندازهٔ آن بیش از حد مجاز است.");
    } finally {
      input.value = "";
    }
  }

  const saveLabel = saveState === "saved"
    ? "ذخیره شد"
    : saveState === "unavailable"
      ? "ذخیره‌سازی در دسترس نیست"
      : "در حال بازیابی";

  return <div className="page-wrap workspace-wrap">
    <section className="page-hero workspace-hero"><span className="eyebrow">PERSONAL STUDIO / WORKSPACE</span><h1>جایی برای<br /><em>فکرهایی که می‌سازند.</em></h1><p className="page-lead">یادداشت کن، ایده را روشن‌تر کن و قدم بعدی را مشخص کن. در این نسخه یادداشت‌ها فقط در فضای ذخیره‌سازی همین مرورگر روی همین دستگاه نگهداری می‌شوند؛ حساب کاربری، پروفایل ابری و همگام‌سازی بین دستگاه‌ها هنوز فعال نیست.</p></section>
    <section className="workspace-grid">
      <div className="workspace-editor"><div className="workspace-toolbar"><div><span className="eyebrow">SCRATCHPAD / 001</span><h2>دفتر ایده‌ها</h2></div><span className={`save-indicator ${saveState === "saved" ? "is-saving" : ""}`} role="status" aria-live="polite"><i />{saveLabel}</span></div>
        <label className="sr-only" htmlFor="workspace-draft">یادداشت شخصی</label>
        <textarea id="workspace-draft" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="ایده، مسئله یا طرح اولیه‌ات را اینجا بنویس..." rows={16} />
        <div className="workspace-editor-footer"><span>{draft.length.toLocaleString("fa-IR")} نویسه</span><button type="button" className="copy-link-button" onClick={() => {
          if (window.confirm("یادداشت فعلی پاک شود؟")) setDraft("");
        }}>پاک‌کردن یادداشت</button></div>
        <div className="workspace-backup-tools">
          <button type="button" className="copy-link-button" onClick={handleBackupExport}>دانلود نسخهٔ پشتیبان</button>
          <input
            id="workspace-backup-file"
            ref={backupInputRef}
            className="sr-only"
            type="file"
            accept=".json,application/json"
            onChange={handleBackupImport}
          />
          <label className="copy-link-button workspace-backup-import" htmlFor="workspace-backup-file">بازیابی از فایل</label>
        </div>
        <p className="workspace-backup-status" role="status" aria-live="polite">
          {backupMessage || "می‌توانی یادداشت را به فایل JSON پشتیبان تبدیل کنی و بعداً در همین مرورگر بازیابی کنی."}
        </p>
      </div>
      <aside className="workspace-side">
        <div className="ai-status-card"><div className="ai-status-top"><span className="ai-orb">✳</span><span className="connection-badge"><i /> اتصال در انتظار تنظیم</span></div><span className="eyebrow">AI ENGINE</span><h3>همکاری هوشمند، با اتصال واقعی.</h3><p>موتور AI هنوز به سرویس امن متصل نشده است. پس از تکمیل اتصال سمت سرور به HUB_AI یا ارائه‌دهندهٔ منتخب، این بخش فعال می‌شود.</p><button className="button button-disabled" type="button" disabled>گفت‌وگو با AI — در فاز بعد</button></div>
        <div className="quick-prompts"><span className="eyebrow">IDEA STARTERS</span><h3>از کجا شروع کنیم؟</h3>{starters.map((prompt, index) => <button type="button" key={prompt} onClick={() => setDraft((current) => current ? `${current}\n\n${prompt}:\n` : `${prompt}:\n`)}><span>0{index + 1}</span>{prompt}<b>↙</b></button>)}</div>
        <div className="privacy-note"><span>◇</span><p>یادداشت‌ها در همین مرورگر و بدون رمزنگاری اختصاصی ذخیره می‌شوند. رمز عبور، کلید API یا اطلاعات حساس را اینجا ننویس؛ همگام‌سازی حساب کاربری هنوز فعال نیست.</p></div>
      </aside>
    </section>
  </div>;
}
