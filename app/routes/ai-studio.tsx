import { useState, type FormEvent } from "react";
import type { Route } from "./+types/ai-studio";
import { createSocialMetadata } from "../lib/seo";

const AI_STUDIO_STYLES = "/* FARASOO AI Studio — local interactive preview */\n.ai-studio-page{max-width:1180px;margin:0 auto;padding:55px 24px 80px}\n.ai-studio-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding-bottom:30px;border-bottom:1px solid var(--line)}\n.ai-studio-heading h1{margin:14px 0 8px;font-size:clamp(34px,5vw,56px);line-height:1.55;letter-spacing:-1px}\n.ai-studio-heading h1 em{color:var(--accent);font-style:normal}\n.ai-studio-heading p{margin:0;color:var(--muted);font-size:12px;line-height:2}\n.ai-studio-demo-pill{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--line);border-radius:999px;color:var(--muted);font-size:10px;white-space:nowrap}\n.ai-studio-demo-pill i{width:7px;height:7px;border-radius:50%;background:#c89a60}\n.ai-studio-layout{display:grid;grid-template-columns:235px minmax(0,1fr);gap:18px;padding-top:22px}\n.ai-studio-sidebar,.ai-studio-chat{min-width:0;border:1px solid var(--line);border-radius:18px;background:var(--panel)}\n.ai-studio-sidebar{display:flex;flex-direction:column;gap:24px;padding:17px}\n.ai-studio-new-chat{width:100%;padding:13px;border:1px solid var(--accent);border-radius:11px;background:var(--accent-soft);color:var(--text);font:inherit;font-size:11px;cursor:pointer}\n.ai-studio-side-section h2{margin:10px 0;font-size:15px}\n.ai-studio-side-section p,.ai-studio-side-note p{margin:0;color:var(--muted);font-size:10px;line-height:2.1}\n.ai-studio-side-note{margin-top:auto;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--bg2)}\n.ai-studio-side-note strong{display:block;margin-bottom:7px;font-size:11px}\n.ai-studio-chat{display:flex;min-height:590px;flex-direction:column;overflow:hidden}\n.ai-studio-toolbar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:14px 18px;border-bottom:1px solid var(--line)}\n.ai-studio-toolbar label{color:var(--muted);font-size:10px}\n.ai-studio-toolbar select{max-width:260px;padding:9px 12px;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--text);font:inherit;font-size:10px}\n.ai-studio-toolbar select option{background:var(--panel);color:var(--text)}\n.ai-studio-provider-state{margin-right:auto;color:var(--faint);font-size:9px}\n.ai-studio-messages{display:flex;flex:1;flex-direction:column;gap:15px;padding:22px;overflow:auto}\n.ai-studio-message{max-width:min(88%,720px);padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--bg2)}\n.ai-studio-message.is-user{align-self:flex-start;border-color:var(--line2);background:var(--accent-soft)}\n.ai-studio-message.is-assistant{align-self:flex-end}\n.ai-studio-message-role{display:block;margin-bottom:7px;color:var(--accent);font-size:9px;font-weight:700}\n.ai-studio-message p{margin:0;color:var(--text);font-size:11px;line-height:2.2;white-space:pre-wrap;overflow-wrap:anywhere}\n.ai-studio-composer{margin:0 16px 16px;padding:12px;border:1px solid var(--line2);border-radius:14px;background:var(--bg2)}\n.ai-studio-composer textarea{display:block;width:100%;min-height:72px;resize:vertical;border:0;outline:0;background:transparent;color:var(--text);font:inherit;font-size:12px;line-height:2}\n.ai-studio-composer textarea::placeholder{color:var(--faint)}\n.ai-studio-composer-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:10px;border-top:1px solid var(--line)}\n.ai-studio-composer-footer span{color:var(--faint);font-size:9px}\n.ai-studio-composer-footer button{padding:9px 14px;border:1px solid var(--accent);border-radius:9px;background:var(--accent);color:var(--accent-ink);font:inherit;font-size:10px;cursor:pointer}\n.ai-studio-composer-footer button:disabled{opacity:.45;cursor:not-allowed}\n.ai-studio-security-note{max-width:850px;margin:18px 0 0;color:var(--faint);font-size:9px;line-height:2.2}\n@media(max-width:760px){.ai-studio-page{padding:35px 18px 60px}.ai-studio-heading{align-items:flex-start;flex-direction:column;gap:15px}.ai-studio-layout{grid-template-columns:1fr}.ai-studio-sidebar{gap:14px}.ai-studio-side-note{margin-top:0}.ai-studio-chat{min-height:560px}.ai-studio-toolbar{gap:8px}.ai-studio-toolbar select{flex:1;min-width:0}.ai-studio-provider-state{width:100%;margin-right:0}.ai-studio-message{max-width:96%}.ai-studio-messages{padding:15px}.ai-studio-composer{margin:0 10px 10px}}\n";

const title = "FARASOO AI Studio | استودیوی هوش مصنوعی فراسو";
const description = "محیط آزمایشی گفت‌وگوی چندمدلی فراسو؛ پیش‌نمایش رابط کاربری بدون اتصال به سرویس خارجی.";
export const meta: Route.MetaFunction = ({ location }) => [
  { title },
  { name: "description", content: description },
  { name: "robots", content: "noindex,follow" },
  ...createSocialMetadata(title, description, location.pathname),
];

const models = [
  { provider: "OpenAI", model: "GPT · نمونه" },
  { provider: "Anthropic", model: "Claude · نمونه" },
  { provider: "Google", model: "Gemini · نمونه" },
  { provider: "DeepSeek", model: "DeepSeek · نمونه" },
];

type ChatMessage = { id: number; role: "user" | "assistant"; content: string };

const welcome: ChatMessage = {
  id: 1,
  role: "assistant",
  content: "به پیش‌نمایش FARASOO AI Studio خوش آمدی. این نسخه فقط رفتار رابط را نمایش می‌دهد؛ هنوز به هیچ مدل واقعی یا API متصل نیست.",
};

export default function AiStudio() {
  const [selectedModel, setSelectedModel] = useState("0");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([welcome]);
  const [nextId, setNextId] = useState(2);

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content) return;
    setMessages((current) => [
      ...current,
      { id: nextId, role: "user", content },
      {
        id: nextId + 1,
        role: "assistant",
        content: "این یک پاسخ نمایشی است، نه خروجی مدل هوش مصنوعی. رابط آمادهٔ آزمون است؛ اتصال واقعی پس از بررسی شرایط سرویس‌دهنده و پیاده‌سازی امن سمت سرور انجام می‌شود.",
      },
    ]);
    setNextId((value) => value + 2);
    setDraft("");
  }

  function newChat() {
    setMessages([{ ...welcome, id: nextId }]);
    setNextId((value) => value + 1);
    setDraft("");
  }

  const activeModel = models[Number(selectedModel)] ?? models[0];

  return (
    <div className="ai-studio-page">
      <style>{AI_STUDIO_STYLES}</style>
      <header className="ai-studio-heading">
        <div>
          <span className="eyebrow">FARASOO / AI STUDIO</span>
          <h1>یک فضا؛ <em>مدل‌های گوناگون.</em></h1>
          <p>محیط یکپارچه برای گفت‌وگو و کار با دستیارهای هوشمند.</p>
        </div>
        <span className="ai-studio-demo-pill"><i /> پیش‌نمایش محلی</span>
      </header>

      <div className="ai-studio-layout">
        <aside className="ai-studio-sidebar">
          <button type="button" className="ai-studio-new-chat" onClick={newChat}>＋ گفت‌وگوی تازه</button>
          <div className="ai-studio-side-section">
            <span className="eyebrow">WORKSPACE</span>
            <h2>فضای گفت‌وگو</h2>
            <p>گفت‌وگوی فعلی در حافظهٔ همین صفحه نگهداری می‌شود و با بارگذاری دوباره پاک خواهد شد.</p>
          </div>
          <div className="ai-studio-side-note">
            <strong>حالت آزمایشی</strong>
            <p>هیچ پیام یا اطلاعاتی به سرویس خارجی ارسال نمی‌شود.</p>
          </div>
        </aside>

        <main className="ai-studio-chat">
          <div className="ai-studio-toolbar">
            <label htmlFor="ai-studio-model">مدل نمایشی</label>
            <select id="ai-studio-model" value={selectedModel} onChange={(event) => setSelectedModel(event.target.value)}>
              {models.map((item, index) => <option value={String(index)} key={item.provider}>{item.provider} — {item.model}</option>)}
            </select>
            <span className="ai-studio-provider-state">بدون اتصال زنده</span>
          </div>

          <div className="ai-studio-messages" aria-live="polite" aria-label="پیام‌های گفت‌وگو">
            {messages.map((message) => <article className={`ai-studio-message ${message.role === "user" ? "is-user" : "is-assistant"}`} key={message.id}>
              <span className="ai-studio-message-role">{message.role === "user" ? "شما" : activeModel.provider + " · نمونه"}</span>
              <p>{message.content}</p>
            </article>)}
          </div>

          <form className="ai-studio-composer" onSubmit={sendMessage}>
            <label className="sr-only" htmlFor="ai-studio-prompt">پیام شما</label>
            <textarea
              id="ai-studio-prompt"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="پیامت را بنویس..."
              rows={3}
              maxLength={4000}
            />
            <div className="ai-studio-composer-footer">
              <span>پیش‌نمایش تعاملی · پاسخ‌ها ساختگی‌اند</span>
              <button type="submit" disabled={!draft.trim()}>ارسال پیام ↗</button>
            </div>
          </form>
        </main>
      </div>

      <p className="ai-studio-security-note">امنیت پیش‌فرض: این پیش‌نمایش هیچ فیلد کلید API ندارد و هیچ درخواست شبکه‌ای ارسال نمی‌کند. اتصال واقعی باید از طریق Worker سمت سرور، با مدیریت امن اعتبارنامه‌ها و کنترل دسترسی انجام شود.</p>
    </div>
  );
}
