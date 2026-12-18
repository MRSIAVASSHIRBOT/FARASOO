import { useEffect, useState } from "react";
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

  const saveLabel = saveState === "saved"
    ? "ذخیره شد"
    : saveState === "unavailable"
      ? "ذخیره‌سازی در دسترس نیست"
      : "در حال بازیابی";

  return <div className="page-wrap workspace-wrap">
    <section className="page-hero workspace-hero"><span className="eyebrow">PERSONAL STUDIO / WORKSPACE</span><h1>جایی برای<br /><em>فکرهایی که می‌سازند.</em></h1><p className="page-lead">یادداشت کن، ایده را روشن‌تر کن و قدم بعدی را مشخص کن. این نسخه یادداشت‌ها را فقط در پروفایل همین مرورگر ذخیره می‌کند و هنوز همگام‌سازی ابری ندارد.</p></section>
    <section className="workspace-grid">
      <div className="workspace-editor"><div className="workspace-toolbar"><div><span className="eyebrow">SCRATCHPAD / 001</span><h2>دفتر ایده‌ها</h2></div><span className={`save-indicator ${saveState === "saved" ? "is-saving" : ""}`} role="status" aria-live="polite"><i />{saveLabel}</span></div>
        <label className="sr-only" htmlFor="workspace-draft">یادداشت شخصی</label>
        <textarea id="workspace-draft" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="ایده، مسئله یا طرح اولیه‌ات را اینجا بنویس..." rows={16} />
        <div className="workspace-editor-footer"><span>{draft.length.toLocaleString("fa-IR")} نویسه</span><button type="button" className="copy-link-button" onClick={() => setDraft("")}>پاک‌کردن یادداشت</button></div>
      </div>
      <aside className="workspace-side">
        <div className="ai-status-card"><div className="ai-status-top"><span className="ai-orb">✳</span><span className="connection-badge"><i /> اتصال در انتظار تنظیم</span></div><span className="eyebrow">AI ENGINE</span><h3>همکاری هوشمند، با اتصال واقعی.</h3><p>موتور AI هنوز به سرویس امن متصل نشده است. پس از تکمیل اتصال سمت سرور به HUB_AI یا ارائه‌دهندهٔ منتخب، این بخش فعال می‌شود.</p><button className="button button-disabled" type="button" disabled>گفت‌وگو با AI — در فاز بعد</button></div>
        <div className="quick-prompts"><span className="eyebrow">IDEA STARTERS</span><h3>از کجا شروع کنیم؟</h3>{starters.map((prompt, index) => <button type="button" key={prompt} onClick={() => setDraft((current) => current ? `${current}\\n\\n${prompt}:\\n` : `${prompt}:\\n`)}><span>0{index + 1}</span>{prompt}<b>↙</b></button>)}</div>
        <div className="privacy-note"><span>◇</span><p>یادداشت‌ها در همین مرورگر و بدون رمزنگاری اختصاصی ذخیره می‌شوند. رمز عبور، کلید API یا اطلاعات حساس را اینجا ننویس؛ همگام‌سازی حساب کاربری هنوز فعال نیست.</p></div>
      </aside>
    </section>
  </div>;
}
