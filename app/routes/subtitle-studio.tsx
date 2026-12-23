import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import type { Route } from "./+types/subtitle-studio";
import { createSocialMetadata } from "../lib/seo";
import {
  MAX_CUE_TEXT_CHARS,
  MAX_SUBTITLE_FILE_BYTES,
  parseSubtitles,
  serializeSrt,
  serializeVtt,
  shiftCueTimings,
  validateCues,
  type SubtitleCue,
} from "../lib/subtitle-studio-core.mjs";
import "./subtitle-studio.css";

const pageTitle = "استودیوی زیرنویس | فراسو";
const pageDescription = "ویرایش محلی زیرنویس‌های SRT و WebVTT، پیش‌نمایش ویدئو، بازبینی کیفیت و خروجی گرفتن؛ بدون بارگذاری فایل‌ها.";

export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle },
  { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];

const formatBytes = (bytes: number) => bytes.toLocaleString("fa-IR") + " بایت";

export default function SubtitleStudio() {
  const [cues, setCues] = useState<SubtitleCue[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState("");
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [offset, setOffset] = useState("0");
  const [undoCues, setUndoCues] = useState<SubtitleCue[] | null>(null);
  const [status, setStatus] = useState("برای شروع، یک فایل زیرنویس وارد کن یا زیرنویس تازه بساز.");
  const [statusKind, setStatusKind] = useState<"neutral" | "success" | "error">("neutral");

  const quality = useMemo(
    () => validateCues(cues, { videoDurationSeconds: videoDuration ?? undefined }),
    [cues, videoDuration],
  );
  const activeCue = useMemo(
    () => cues.find((cue) => videoUrl && playbackTime >= cue.start && playbackTime < cue.end),
    [cues, playbackTime, videoUrl],
  );

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  function announce(message: string, kind: "neutral" | "success" | "error" = "neutral") {
    setStatus(message);
    setStatusKind(kind);
  }

  function updateCue(cueId: string, field: "start" | "end" | "text", value: string) {
    setCues((current) => current.map((cue) => cue.id !== cueId ? cue : {
      ...cue,
      [field]: field === "text" ? value : value.trim() ? Number(value) : Number.NaN,
    }));
    setUndoCues(null);
  }

  function addCue() {
    const previousEnd = cues.length ? Math.max(...cues.map((cue) => Number(cue.end) || 0)) : 0;
    const start = Math.max(0, previousEnd);
    setCues((current) => [...current, {
      id: "cue-" + String(Date.now()) + "-" + String(current.length + 1),
      start,
      end: start + 2,
      text: "",
    }]);
    setUndoCues(null);
    announce("زیرنویس جدید اضافه شد؛ زمان و متن آن را تکمیل کن.");
  }

  function removeCue(cueId: string) {
    setCues((current) => current.filter((cue) => cue.id !== cueId));
    setUndoCues(null);
    announce("زیرنویس حذف شد.");
  }

  function clearCues() {
    setCues([]);
    setUndoCues(null);
    announce("فهرست زیرنویس‌ها پاک شد.");
  }

  async function importSubtitles(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      if (file.size > MAX_SUBTITLE_FILE_BYTES) {
        throw new Error("حجم فایل زیرنویس از سقف ۲ مگابایت بیشتر است.");
      }
      const lowerName = file.name.toLowerCase();
      const format = lowerName.endsWith(".vtt") ? "vtt" : lowerName.endsWith(".srt") ? "srt" : null;
      if (!format) throw new Error("فقط فایل‌های SRT و WebVTT پشتیبانی می‌شوند.");
      const imported = parseSubtitles(await file.text(), format);
      setCues(imported);
      setUndoCues(null);
      announce(imported.length.toLocaleString("fa-IR") + " زیرنویس با موفقیت وارد شد.", "success");
    } catch (error) {
      announce(error instanceof Error ? error.message : "خواندن فایل زیرنویس ناموفق بود.", "error");
    } finally {
      input.value = "";
    }
  }

  function selectVideo(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const allowed = file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v|ogv)$/i.test(file.name);
    if (!allowed) {
      announce("فقط فایل ویدئویی محلی قابل انتخاب است.", "error");
      input.value = "";
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      announce("برای پیش‌نمایش محلی، فایل ویدئو باید حداکثر ۵۰۰ مگابایت باشد.", "error");
      input.value = "";
      return;
    }
    setVideoUrl(URL.createObjectURL(file));
    setVideoName(file.name);
    setVideoDuration(null);
    setPlaybackTime(0);
    announce("ویدئو فقط در همین مرورگر پیش‌نمایش می‌شود و بارگذاری شبکه‌ای ندارد.", "success");
    input.value = "";
  }

  function applyOffset() {
    if (!offset.trim()) {
      announce("مقدار جابه‌جایی را وارد کن.", "error");
      return;
    }
    const value = Number(offset);
    if (!Number.isFinite(value) || value === 0) {
      announce(value === 0 ? "مقدار صفر تغییری ایجاد نمی‌کند." : "مقدار جابه‌جایی معتبر نیست.", "error");
      return;
    }
    try {
      const previous = cues.map((cue) => ({ ...cue }));
      const shifted = shiftCueTimings(cues, value);
      setUndoCues(previous);
      setCues(shifted);
      announce("همهٔ " + shifted.length.toLocaleString("fa-IR") + " زیرنویس به اندازهٔ " + value.toLocaleString("fa-IR") + " ثانیه جابه‌جا شدند.", "success");
    } catch (error) {
      announce(error instanceof Error ? error.message : "جابه‌جایی گروهی انجام نشد.", "error");
    }
  }

  function undoOffset() {
    if (!undoCues) return;
    setCues(undoCues);
    setUndoCues(null);
    announce("آخرین جابه‌جایی گروهی بازگردانی شد.", "success");
  }

  function exportFile(format: "srt" | "vtt") {
    try {
      const content = format === "srt" ? serializeSrt(cues) : serializeVtt(cues);
      const blob = new Blob([content], {
        type: format === "srt" ? "application/x-subrip;charset=utf-8" : "text/vtt;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "subtitles." + format;
      link.hidden = true;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      announce(format === "srt" ? "فایل SRT آماده شد." : "فایل WebVTT آماده شد.", "success");
    } catch (error) {
      announce(error instanceof Error ? error.message : "ساخت خروجی ناموفق بود.", "error");
    }
  }

  const issueList = [...quality.errors, ...quality.warnings].slice(0, 30);

  return <div className="page-wrap subtitle-studio-page">
    <section className="page-hero">
      <span className="eyebrow">LOCAL CREATOR TOOL / SUBTITLES</span>
      <h1>استودیوی <em>زیرنویس.</em></h1>
      <p className="page-lead">{pageDescription} پیش‌نمایش ویدئو و پردازش زیرنویس روی دستگاه خودت انجام می‌شود.</p>
    </section>

    <section className="content-section">
      <div className="subtitle-toolbar" aria-label="ابزارهای زیرنویس">
        <label className="button button-outline subtitle-file-button">
          ورود SRT / VTT
          <input type="file" accept=".srt,.vtt,text/vtt,application/x-subrip" aria-label="انتخاب فایل زیرنویس" onChange={importSubtitles} />
        </label>
        <label className="button button-outline subtitle-file-button">
          پیش‌نمایش ویدئو
          <input type="file" accept="video/*,.mp4,.mov,.webm,.m4v,.ogv" aria-label="انتخاب ویدئوی محلی" onChange={selectVideo} />
        </label>
        <button className="button button-outline" type="button" onClick={addCue}>افزودن زیرنویس ＋</button>
        <button className="button button-outline" type="button" disabled={!cues.length} onClick={clearCues}>پاک‌کردن فهرست</button>
        <button className="button button-primary" type="button" disabled={!cues.length || !quality.valid} onClick={() => exportFile("srt")}>خروجی SRT ↓</button>
        <button className="button button-primary" type="button" disabled={!cues.length || !quality.valid} onClick={() => exportFile("vtt")}>خروجی WebVTT ↓</button>
      </div>
      <p className="subtitle-studio-status" data-kind={statusKind} role="status" aria-live="polite">{status}</p>

      <div className="subtitle-retiming">
        <label htmlFor="subtitle-offset">جابه‌جایی همهٔ زیرنویس‌ها (ثانیه)
          <input id="subtitle-offset" type="number" min="-86400" max="86400" step="0.001" value={offset} onChange={(event) => setOffset(event.target.value)} />
        </label>
        <button className="button button-outline" type="button" disabled={!cues.length} onClick={applyOffset}>اعمال جابه‌جایی گروهی</button>
        <button className="button button-outline" type="button" disabled={!undoCues} onClick={undoOffset}>بازگردانی آخرین جابه‌جایی</button>
        <p>عدد مثبت زیرنویس‌ها را دیرتر و عدد منفی آن‌ها را زودتر نمایش می‌دهد. اگر حتی یک زیرنویس به قبل از صفر منتقل شود، هیچ تغییری اعمال نمی‌شود.</p>
      </div>
    </section>

    <section className="content-section subtitle-studio-grid">
      <div className="about-statement subtitle-editor-panel">
        <div className="subtitle-panel-heading">
          <div><span className="eyebrow">CUE EDITOR</span><h2>ویرایش زمان‌بندی و متن</h2></div>
          <span className="subtitle-count">{cues.length.toLocaleString("fa-IR")} زیرنویس</span>
        </div>
        {!cues.length ? <div className="subtitle-empty" role="status">هنوز زیرنویسی وجود ندارد. از دکمهٔ «افزودن زیرنویس» شروع کن.</div> :
          <div className="subtitle-cue-list">{cues.map((cue, index) => <article className="subtitle-cue-card" key={cue.id}>
            <div className="subtitle-cue-heading">
              <strong>زیرنویس { (index + 1).toLocaleString("fa-IR") }</strong>
              <div className="subtitle-cue-actions">
                <button className="button button-outline subtitle-mini-button" type="button" disabled={!videoUrl} onClick={() => {
                  const video = document.getElementById("subtitle-preview") as HTMLVideoElement | null;
                  if (video) { video.currentTime = Math.max(0, cue.start); video.focus(); }
                }}>رفتن به زمان</button>
                <button className="button button-outline subtitle-mini-button" type="button" onClick={() => removeCue(cue.id)}>حذف</button>
              </div>
            </div>
            {(cue.vttIdentifier || cue.vttSettings?.length) && <p className="subtitle-cue-metadata">
              {cue.vttIdentifier ? "شناسه WebVTT: " + cue.vttIdentifier : ""}
              {cue.vttIdentifier && cue.vttSettings?.length ? " · " : ""}
              {cue.vttSettings?.length ? "تنظیمات: " + cue.vttSettings.join(" ") : ""}
            </p>}
            <div className="subtitle-time-fields">
              <label>شروع (ثانیه)
                <input type="number" min="0" step="0.001" required value={Number.isFinite(cue.start) ? cue.start.toFixed(3) : ""} onChange={(event) => updateCue(cue.id, "start", event.target.value)} />
              </label>
              <label>پایان (ثانیه)
                <input type="number" min="0" step="0.001" required value={Number.isFinite(cue.end) ? cue.end.toFixed(3) : ""} onChange={(event) => updateCue(cue.id, "end", event.target.value)} />
              </label>
            </div>
            <label className="subtitle-text-field">متن زیرنویس
              <textarea rows={3} maxLength={MAX_CUE_TEXT_CHARS} value={cue.text} onChange={(event) => updateCue(cue.id, "text", event.target.value)} />
            </label>
          </article>)}</div>}
      </div>

      <aside className="about-statement subtitle-preview-panel" aria-label="پیش‌نمایش و کنترل کیفیت">
        <div className="subtitle-panel-heading">
          <div><span className="eyebrow">LOCAL VIDEO PREVIEW</span><h2>پیش‌نمایش محلی</h2></div>
          <span className="subtitle-count">بدون آپلود</span>
        </div>
        <div className="subtitle-preview-stage">
          {videoUrl ? <video
            id="subtitle-preview"
            src={videoUrl}
            controls
            playsInline
            preload="metadata"
            aria-label="پیش‌نمایش ویدئوی انتخاب‌شده"
            onLoadedMetadata={(event) => setVideoDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : null)}
            onTimeUpdate={(event) => setPlaybackTime(event.currentTarget.currentTime)}
            onSeeked={(event) => setPlaybackTime(event.currentTarget.currentTime)}
          /> : <div className="subtitle-preview-placeholder">برای نمایش هم‌زمان، یک ویدئوی محلی انتخاب کن.</div>}
          {videoUrl && activeCue && <div className="subtitle-video-overlay">{activeCue.text}</div>}
        </div>
        {videoName && <p className="subtitle-cue-metadata">ویدئوی انتخاب‌شده: {videoName}</p>}
        <section className="subtitle-quality" aria-labelledby="subtitle-quality-title">
          <div className="subtitle-panel-heading"><h2 id="subtitle-quality-title">گزارش کیفیت زیرنویس</h2><span className={quality.valid ? "subtitle-quality-good" : "subtitle-quality-error"}>{quality.valid ? "قابل خروجی" : "نیازمند اصلاح"}</span></div>
          <p>{quality.cueCount.toLocaleString("fa-IR")} زیرنویس · {quality.errors.length.toLocaleString("fa-IR")} خطا · {quality.warnings.length.toLocaleString("fa-IR")} هشدار</p>
          {issueList.length > 0 ? <ul className="subtitle-quality-issues">{issueList.map((issue, index) => <li className={quality.errors.includes(issue) ? "is-error" : ""} key={issue.code + "-" + issue.cueId + "-" + index}>{issue.message}</li>)}</ul> : cues.length > 0 ? <p className="subtitle-quality-good">در بررسی‌های ساختاری و خواناییِ تعریف‌شده موردی پیدا نشد.</p> : <p>پس از واردکردن زیرنویس، گزارش اینجا نمایش داده می‌شود.</p>}
        </section>
      </aside>
    </section>

    <section className="about-statement subtitle-privacy-note">
      <span className="eyebrow">LOCAL FIRST / PRIVACY</span>
      <h2>فایل‌ها از دستگاه خارج نمی‌شوند.</h2>
      <p>فایل زیرنویس و ویدئو در حافظهٔ همین صفحه پردازش می‌شوند؛ هیچ درخواست بارگذاری انجام نمی‌شود و داده‌ها در localStorage یا پایگاه داده ذخیره نمی‌شوند. سقف زیرنویس ۲ مگابایت و ۱۰۰۰ cue و سقف ویدئوی پیش‌نمایش ۵۰۰ مگابایت است.</p>
    </section>
  </div>;
}
