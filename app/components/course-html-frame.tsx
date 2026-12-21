import { useEffect, useState } from "react";

type CourseHtmlFrameProps = {
  contentUrl: string;
  title: string;
  className?: string;
};

const loadingDocument = `<!doctype html>
<html lang="fa" dir="rtl">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a1010;color:#a9c5c0;font:16px system-ui,sans-serif}p{padding:24px;text-align:center;line-height:2}</style></head>
<body><p>در حال آماده‌سازی محیط تعاملی دوره…</p></body></html>`;

export function CourseHtmlFrame({ contentUrl, title, className }: CourseHtmlFrameProps) {
  const [documentHtml, setDocumentHtml] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadCourse() {
      try {
        const response = await fetch(contentUrl, {
          signal: controller.signal,
          credentials: "omit",
          cache: "force-cache",
        });
        if (!response.ok) throw new Error("دریافت فایل دوره با خطا روبه‌رو شد.");
        const encoded = (await response.text()).trim();
        if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
          throw new Error("فایل دوره معتبر نیست.");
        }
        if (typeof DecompressionStream === "undefined") {
          throw new Error("این مرورگر از بازکردن بستهٔ فشردهٔ دوره پشتیبانی نمی‌کند.");
        }

        const binary = atob(encoded);
        const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
        const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
        const decompressed = new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip"));
        const html = await new Response(decompressed).text();
        if (!html.toLowerCase().includes("<html")) throw new Error("محتوای HTML دوره قابل تشخیص نیست.");
        if (active) setDocumentHtml(html);
      } catch (cause) {
        if (controller.signal.aborted) return;
        if (active) setError(cause instanceof Error ? cause.message : "بارگذاری دوره ناموفق بود.");
      }
    }

    void loadCourse();
    return () => {
      active = false;
      controller.abort();
    };
  }, [contentUrl]);

  return (
    <div className="academy-course-frame-wrap" data-course-url={contentUrl} aria-busy={!documentHtml && !error}>
      {!documentHtml && !error && <p className="academy-course-frame-status" role="status">در حال بارگذاری و آماده‌سازی محتوای دوره…</p>}
      {error && <p className="academy-course-frame-error" role="alert">{error}</p>}
      <iframe
        className={className ?? "academy-embedded-course-frame"}
        srcDoc={documentHtml ?? loadingDocument}
        title={title}
        loading="lazy"
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}
