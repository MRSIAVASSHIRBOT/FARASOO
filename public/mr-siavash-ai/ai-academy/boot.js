(() => {
  "use strict";
  const status = document.getElementById("loadStatus");
  const appParts = [
    "./assets/academy-app.js.gz.b64",
    "./assets/academy-app-tail-19.b64",
    "./assets/academy-app-tail-20.b64",
    "./assets/academy-app-tail-21-23.b64",
  ];

  function showFailure(message) {
    if (!status) return;
    status.hidden = false;
    status.textContent = "بارگذاری مدرسهٔ هوش مصنوعی کامل نشد. اتصال اینترنت را بررسی و دوباره تلاش کن. جزئیات: " + message;
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "تلاش دوباره";
    retry.addEventListener("click", () => window.location.reload());
    status.append(document.createElement("br"), retry);
  }

  async function readBase64Text(path) {
    const response = await fetch(path, { cache: "no-cache", credentials: "same-origin" });
    if (!response.ok) throw new Error("دریافت فایل ناموفق بود (" + response.status + ")");
    const encoded = (await response.text()).replace(/\s/g, "");
    if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
      throw new Error("قالب فایل فشرده معتبر نیست: " + path);
    }
    return encoded;
  }

  async function decompressBase64(encoded) {
    const binary = atob(encoded);
    const compressed = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      compressed[index] = binary.charCodeAt(index);
    }
    if (typeof DecompressionStream !== "function") {
      throw new Error("مرورگر از بازکردن فایل فشرده پشتیبانی نمی‌کند");
    }
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function start() {
    try {
      const [styleEncoded, appChunks] = await Promise.all([
        readBase64Text("./assets/academy-styles.css.gz.b64"),
        Promise.all(appParts.map(readBase64Text)),
      ]);
      const appEncoded = appChunks.join("");
      if (appEncoded.length !== 177044) {
        throw new Error("باندل برنامه کامل دریافت نشد (" + appEncoded.length + "/177044)");
      }
      const [styleBytes, scriptBytes] = await Promise.all([
        decompressBase64(styleEncoded),
        decompressBase64(appEncoded),
      ]);
      const css = new TextDecoder("utf-8", { fatal: true }).decode(styleBytes);
      const style = document.createElement("style");
      style.dataset.aiAcademy = "true";
      style.textContent = css;
      document.head.append(style);
      const theme = document.createElement("style");
      theme.dataset.farasoAcademyTheme = "true";
      theme.textContent = "\n:root{color-scheme:dark!important;--bg:#0b1518!important;--bg-soft:#102125!important;--surface:#13282d!important;--surface-2:#19343a!important;--surface-3:#23434a!important;--line:rgba(195,223,215,.14)!important;--line-strong:rgba(195,223,215,.27)!important;--border:var(--line)!important;--text:#eef7f4!important;--muted:#a7bfba!important;--dim:#8aa49e!important;--accent:#42d6b0!important;--accent-strong:#69e8c7!important;--accent-soft:rgba(66,214,176,.14)!important;--accent-ink:#06211a!important;--shadow:0 22px 60px rgba(0,0,0,.24)!important}\nbody{background:#0b1518!important;color:#eef7f4!important}\n#root{color:#eef7f4}\n#loadStatus{color:#a7bfba!important}\n#loadStatus button{background:#42d6b0!important;color:#06211a!important}\n#root :where(h1,h2,h3,h4){color:#eef7f4}\n#root :where(p,li){color:#a7bfba}\n#root :where(a){color:#69e8c7}\n#root :where(button,.button){border-radius:12px}\n#root :where(button.primary,.button-primary,[data-primary]){background:#42d6b0;color:#06211a;border-color:#42d6b0}\n#root :where(input,textarea,select){border-color:rgba(195,223,215,.27);background:#102125;color:#eef7f4}\n.ai-academy-context{position:relative;z-index:5;max-width:1180px;width:calc(100% - 36px);margin:16px auto 0;padding:13px 16px;border:1px solid rgba(195,223,215,.16);border-radius:16px;background:linear-gradient(110deg,rgba(66,214,176,.09),#13282d);color:#eef7f4;font-family:Vazirmatn,sans-serif}\n.ai-academy-context nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap;color:#8aa49e;font-size:10px}\n.ai-academy-context a{color:#69e8c7;text-decoration:none;font-weight:700}\n.ai-academy-context div{display:flex;align-items:center;gap:12px;margin-top:5px}\n.ai-academy-context strong{flex:0 0 auto;color:#42d6b0;font-size:10px}\n.ai-academy-context p{flex:1 1 auto;margin:0;color:#a7bfba;font-size:10px;line-height:1.9}\n.ai-academy-context div>a{flex:0 0 auto;font-size:10px}\n@media(max-width:600px){.ai-academy-context{width:calc(100% - 24px);padding:11px 12px}.ai-academy-context div{align-items:flex-start;flex-wrap:wrap;gap:6px}.ai-academy-context p{flex-basis:100%}.ai-academy-context div>a{margin-inline-start:auto}}\n";
      document.head.append(theme);
      const moduleUrl = URL.createObjectURL(new Blob([scriptBytes], { type: "text/javascript" }));
      try {
        await import(moduleUrl);
      } finally {
        URL.revokeObjectURL(moduleUrl);
      }
      if (status) status.remove();
    } catch (error) {
      showFailure(error instanceof Error ? error.message : "خطای ناشناخته");
    }
  }

  start();
})();