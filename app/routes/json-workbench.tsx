import { useMemo, useState } from "react";
import type { Route } from "./+types/json-workbench";
import { createSocialMetadata } from "../lib/seo";
import { inspectJsonInput, serializeJsonValue, MAX_JSON_INPUT_BYTES } from "../lib/json-workbench";

const title = "کارگاه JSON | فراسو";
const description = "اعتبارسنجی، قالب‌بندی و فشرده‌سازی JSON به‌صورت کاملاً محلی در مرورگر؛ بدون ارسال یا ذخیرهٔ داده.";

const messages: Record<string, string> = {
  invalid_input: "ورودی متنی معتبر نیست.",
  input_too_large: "حجم ورودی بیشتر از ۶۴ کیبی‌بایت است.",
  empty_input: "ابتدا یک مقدار JSON وارد کن.",
  invalid_json: "ساختار JSON معتبر نیست؛ نقل‌قول‌ها، ویرگول‌ها و براکت‌ها را بررسی کن.",
  too_deep: "عمق داده از ۶۴ سطح بیشتر است.",
  too_many_nodes: "تعداد مقادیر از ۱۰٬۰۰۰ بیشتر است.",
};

function formatBytes(bytes: number) {
  return bytes.toLocaleString("fa-IR") + " بایت";
}

export const meta: Route.MetaFunction = ({ location }) => [
  { title }, { name: "description", content: description },
  ...createSocialMetadata(title, description, location.pathname),
];

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "/page-content.css" },
];

export default function JsonWorkbench() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState("JSON را وارد کن و یکی از عملیات را انتخاب کن.");
  const [statusKind, setStatusKind] = useState<"neutral" | "success" | "error">("neutral");
  const inputBytes = useMemo(() => new TextEncoder().encode(input).byteLength, [input]);

  function clearOutput() {
    setOutput("");
  }
  function showError(code: string) {
    clearOutput();
    setStatus(messages[code] ?? "JSON قابل پردازش نیست.");
    setStatusKind("error");
  }
  function processJson(mode: "validate" | "pretty" | "compact") {
    const result = inspectJsonInput(input);
    if (!result.ok) { showError(result.code); return; }
    if (mode === "validate") {
      clearOutput();
      setStatus("ساختار معتبر است · " + result.nodes.toLocaleString("fa-IR") + " مقدار · عمق " + result.depth.toLocaleString("fa-IR") + " سطح.");
      setStatusKind("success");
      return;
    }
    try {
      const serialized = serializeJsonValue(result.value, mode);
      setOutput(serialized.text);
      setStatus((mode === "pretty" ? "JSON با تورفتگی دو فاصله قالب‌بندی شد." : "JSON فشرده شد.") + " · " + result.nodes.toLocaleString("fa-IR") + " مقدار.");
      setStatusKind("success");
    } catch {
      clearOutput();
      setStatus("خروجی از محدودهٔ اندازهٔ مجاز فراتر می‌رود.");
      setStatusKind("error");
    }
  }
  async function copyOutput() {
    if (!output) return;
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      setStatus("کپی امن در این مرورگر در دسترس نیست؛ خروجی را انتخاب و دستی کپی کن.");
      setStatusKind("error");
      return;
    }
    try {
      await navigator.clipboard.writeText(output);
      setStatus("خروجی در کلیپ‌بورد کپی شد.");
      setStatusKind("success");
    } catch {
      setStatus("مرورگر اجازهٔ دسترسی به کلیپ‌بورد را نداد.");
      setStatusKind("error");
    }
  }
  function clearAll() {
    setInput("");
    clearOutput();
    setStatus("ورودی و خروجی پاک شدند.");
    setStatusKind("neutral");
  }

  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">LOCAL DEVELOPER UTILITY / JSON</span>
      <h1>کارگاه <em>JSON.</em></h1>
      <p className="page-lead">{description}</p>
    </section>
    <section className="content-section">
      <div className="json-workbench-panel">
        <div className="json-workbench-heading"><div><h2>ورودی JSON</h2><p>حداکثر حجم ورودی ۶۴ کیبی‌بایت، عمق ۶۴ سطح و ۱۰٬۰۰۰ مقدار است.</p></div><output aria-live="polite">{formatBytes(inputBytes)}</output></div>
        <label className="sr-only" htmlFor="json-input">متن JSON برای بررسی</label>
        <textarea id="json-input" className="json-editor" spellCheck={false} autoComplete="off" autoCapitalize="off" maxLength={MAX_JSON_INPUT_BYTES} rows={16} value={input} onChange={(event) => { setInput(event.target.value); clearOutput(); }} placeholder='{"name":"FARASOO","active":true}' />
        <div className="json-actions" role="group" aria-label="عملیات JSON">
          <button className="button button-primary" type="button" onClick={() => processJson("validate")}>اعتبارسنجی</button>
          <button className="button button-outline" type="button" onClick={() => processJson("pretty")}>قالب‌بندی</button>
          <button className="button button-outline" type="button" onClick={() => processJson("compact")}>فشرده‌سازی</button>
          <button className="button button-outline" type="button" disabled={!output} onClick={() => void copyOutput()}>کپی خروجی</button>
          <button className="button button-outline" type="button" onClick={clearAll}>پاک‌کردن</button>
        </div>
        <p className="json-status" data-kind={statusKind} role="status" aria-live="polite">{status}</p>
        <div className="json-output-heading"><h2>خروجی</h2><output>{formatBytes(new TextEncoder().encode(output).byteLength)}</output></div>
        <pre className="json-output" role="region" tabIndex={0} aria-label="خروجی JSON" aria-live="polite">{output}</pre>
      </div>
    </section>
    <aside className="json-privacy-note">
      <strong>پردازش محلی</strong>
      <p>متن JSON فقط در حافظهٔ همین صفحه پردازش می‌شود؛ ورودی و خروجی به Gateway، API یا سرور ارسال نمی‌شوند و در localStorage، sessionStorage یا IndexedDB ذخیره نمی‌شوند. این صفحه دادهٔ ورودی را در شبکه ارسال نمی‌کند.</p>
    </aside>
  </div>;
}
