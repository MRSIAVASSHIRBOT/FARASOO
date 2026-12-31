import { useEffect, useState, type FormEvent } from "react";
import type { Route } from "./+types/ai-studio";
import { createSocialMetadata } from "../lib/seo";

const AI_STUDIO_STYLES = `
.ai-studio-page{max-width:1180px;margin:0 auto;padding:55px 24px 80px}
.ai-studio-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding-bottom:30px;border-bottom:1px solid var(--line)}
.ai-studio-heading h1{margin:14px 0 8px;font-size:clamp(34px,5vw,56px);line-height:1.55;letter-spacing:-1px}
.ai-studio-heading h1 em{color:var(--accent);font-style:normal}
.ai-studio-heading p{margin:0;color:var(--muted);font-size:12px;line-height:2}
.ai-studio-demo-pill{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--line);border-radius:999px;color:var(--muted);font-size:10px;white-space:nowrap}
.ai-studio-demo-pill i{width:7px;height:7px;border-radius:50%;background:#c89a60}
.ai-studio-layout{display:grid;grid-template-columns:250px minmax(0,1fr);gap:18px;padding-top:22px}
.ai-studio-sidebar,.ai-studio-chat{min-width:0;border:1px solid var(--line);border-radius:18px;background:var(--panel)}
.ai-studio-sidebar{display:flex;flex-direction:column;gap:16px;padding:15px}
.ai-studio-new-chat,.ai-studio-small-button{padding:11px;border:1px solid var(--accent);border-radius:10px;background:var(--accent-soft);color:var(--text);font:inherit;font-size:11px;cursor:pointer}
.ai-studio-history{display:flex;flex-direction:column;gap:6px;max-height:320px;overflow:auto}
.ai-studio-history button{display:flex;align-items:center;gap:8px;width:100%;padding:10px;border:1px solid transparent;border-radius:9px;background:transparent;color:var(--muted);font:inherit;font-size:10px;text-align:right;cursor:pointer}
.ai-studio-history button[aria-current=true]{border-color:var(--line);background:var(--bg2);color:var(--text)}
.ai-studio-history button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ai-studio-history-empty,.ai-studio-side-note p{margin:0;color:var(--muted);font-size:10px;line-height:2.1}
.ai-studio-side-note{margin-top:auto;padding:13px;border:1px solid var(--line);border-radius:12px;background:var(--bg2)}
.ai-studio-side-note strong{display:block;margin-bottom:7px;font-size:11px}
.ai-studio-chat{display:flex;min-height:620px;flex-direction:column;overflow:hidden}
.ai-studio-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 18px;border-bottom:1px solid var(--line)}
.ai-studio-toolbar label{color:var(--muted);font-size:10px}
.ai-studio-toolbar select{max-width:260px;padding:9px 12px;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--text);font:inherit;font-size:10px}
.ai-studio-toolbar select option{background:var(--panel);color:var(--text)}
.ai-studio-provider-state{margin-right:auto;color:var(--faint);font-size:9px}
.ai-studio-messages{display:flex;flex:1;flex-direction:column;gap:15px;padding:22px;overflow:auto}
.ai-studio-message{max-width:min(88%,720px);padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--bg2)}
.ai-studio-message.is-user{align-self:flex-start;border-color:var(--line2);background:var(--accent-soft)}
.ai-studio-message.is-assistant{align-self:flex-end}
.ai-studio-message-role{display:block;margin-bottom:7px;color:var(--accent);font-size:9px;font-weight:700}
.ai-studio-message p{margin:0;color:var(--text);font-size:11px;line-height:2.2;white-space:pre-wrap;overflow-wrap:anywhere}
.ai-studio-composer{margin:0 16px 16px;padding:12px;border:1px solid var(--line2);border-radius:14px;background:var(--bg2)}
.ai-studio-composer textarea{display:block;width:100%;min-height:72px;resize:vertical;border:0;outline:0;background:transparent;color:var(--text);font:inherit;font-size:12px;line-height:2}
.ai-studio-composer textarea::placeholder{color:var(--faint)}
.ai-studio-composer-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:10px;border-top:1px solid var(--line)}
.ai-studio-composer-footer span{color:var(--faint);font-size:9px}
.ai-studio-composer-footer button{padding:9px 14px;border:1px solid var(--accent);border-radius:9px;background:var(--accent);color:var(--accent-ink);font:inherit;font-size:10px;cursor:pointer}
.ai-studio-composer-footer button:disabled{opacity:.45;cursor:not-allowed}
.ai-studio-actions{display:flex;gap:7px;flex-wrap:wrap}
.ai-studio-actions button{padding:7px 9px;border:1px solid var(--line);border-radius:8px;background:var(--bg2);color:var(--muted);font:inherit;font-size:9px;cursor:pointer}
.ai-studio-security-note{max-width:850px;margin:18px 0 0;color:var(--faint);font-size:9px;line-height:2.2}
@media(max-width:760px){.ai-studio-page{padding:35px 18px 60px}.ai-studio-heading{align-items:flex-start;flex-direction:column;gap:15px}.ai-studio-layout{grid-template-columns:1fr}.ai-studio-sidebar{gap:12px}.ai-studio-history{max-height:180px}.ai-studio-chat{min-height:560px}.ai-studio-toolbar{gap:8px}.ai-studio-toolbar select{flex:1;min-width:0}.ai-studio-provider-state{width:100%;margin-right:0}.ai-studio-message{max-width:96%}.ai-studio-messages{padding:15px}.ai-studio-composer{margin:0 10px 10px}}
`;

const title = "FARASOO AI Studio | استودیوی هوش مصنوعی فراسو";
const description = "محیط یکپارچهٔ گفت‌وگو و مدیریت نشست‌های هوش مصنوعی در فراسو.";
export const meta: Route.MetaFunction = ({ location }) => [
  { title }, { name: "description", content: description },
  { name: "robots", content: "noindex,follow" },
  ...createSocialMetadata(title, description, location.pathname),
];

const models = [
  { id: "openai", provider: "OpenAI", model: "GPT" },
  { id: "anthropic", provider: "Anthropic", model: "Claude" },
  { id: "google", provider: "Google", model: "Gemini" },
  { id: "deepseek", provider: "DeepSeek", model: "DeepSeek" },
];
type ChatMessage = { id: string; role: "user" | "assistant"; content: string; createdAt: number };
type ChatSession = { id: string; title: string; modelId: string; messages: ChatMessage[]; updatedAt: number };
const STORAGE_KEY = "farasoo-ai-studio-v1";
const createWelcome = (): ChatMessage => ({
  id: "welcome-" + Date.now(), role: "assistant", createdAt: Date.now(),
  content: "به FARASOO AI Studio خوش آمدی. نشست‌ها و پیام‌ها در همین مرورگر ذخیره می‌شوند. این نسخه هنوز به مدل زنده متصل نیست و پاسخ‌های آن نمایشی‌اند.",
});
const createSession = (): ChatSession => ({
  id: "chat-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
  title: "گفت‌وگوی تازه", modelId: "openai", messages: [createWelcome()], updatedAt: Date.now(),
});

export default function AiStudio() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState("");
  const [draft, setDraft] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const saved = raw ? JSON.parse(raw) as { sessions?: ChatSession[]; activeId?: string } : null;
      if (saved?.sessions?.length) {
        setSessions(saved.sessions);
        setActiveId(saved.sessions.some((s) => s.id === saved.activeId) ? saved.activeId! : saved.sessions[0].id);
      } else {
        const first = createSession();
        setSessions([first]);
        setActiveId(first.id);
      }
    } catch {
      const first = createSession();
      setSessions([first]);
      setActiveId(first.id);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessions, activeId })); }
    catch { /* Storage can be disabled or full; the current session remains usable. */ }
  }, [sessions, activeId, hydrated]);

  const active = sessions.find((session) => session.id === activeId) ?? sessions[0];
  const activeModel = models.find((model) => model.id === active?.modelId) ?? models[0];

  function newChat() {
    const next = createSession();
    setSessions((current) => [next, ...current]);
    setActiveId(next.id);
    setDraft("");
  }
  function selectModel(modelId: string) {
    if (!active) return;
    setSessions((current) => current.map((session) => session.id === active.id ? { ...session, modelId, updatedAt: Date.now() } : session));
  }
  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || !active) return;
    const now = Date.now();
    const userMessage: ChatMessage = { id: "msg-" + now, role: "user", content, createdAt: now };
    const reply: ChatMessage = {
      id: "reply-" + now, role: "assistant", createdAt: now + 1,
      content: "این پاسخ صرفاً نمایشی است. برای دریافت پاسخ واقعی باید یک ارائه‌دهندهٔ مجاز انتخاب و اتصال امن سمت سرور آن فعال شود.",
    };
    setSessions((current) => current.map((session) => session.id === active.id ? {
      ...session,
      title: session.messages.length <= 1 ? content.slice(0, 42) : session.title,
      messages: [...session.messages, userMessage, reply],
      updatedAt: now,
    } : session));
    setDraft("");
  }
  function deleteSession(id: string) {
    const remaining = sessions.filter((session) => session.id !== id);
    if (remaining.length) {
      setSessions(remaining);
      if (activeId === id) setActiveId(remaining[0].id);
    } else {
      const fresh = createSession();
      setSessions([fresh]);
      setActiveId(fresh.id);
    }
  }
  function clearCurrent() {
    if (!active) return;
    setSessions((current) => current.map((session) => session.id === active.id
      ? { ...session, messages: [createWelcome()], title: "گفت‌وگوی تازه", updatedAt: Date.now() }
      : session));
  }
  function exportCurrent() {
    if (!active) return;
    const text = active.messages.map((message) => (message.role === "user" ? "شما" : "دستیار") + ":\n" + message.content).join("\n\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "farasoo-chat.txt"; anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="ai-studio-page">
      <style>{AI_STUDIO_STYLES}</style>
      <header className="ai-studio-heading">
        <div><span className="eyebrow">FARASOO / AI STUDIO</span><h1>یک فضا؛ <em>مدل‌های گوناگون.</em></h1><p>محیط یکپارچه برای گفت‌وگو و مدیریت نشست‌های هوش مصنوعی.</p></div>
        <span className="ai-studio-demo-pill"><i /> اتصال زنده هنوز فعال نیست</span>
      </header>
      <div className="ai-studio-layout">
        <aside className="ai-studio-sidebar">
          <button type="button" className="ai-studio-new-chat" onClick={newChat}>＋ گفت‌وگوی تازه</button>
          <div className="ai-studio-side-section">
            <span className="eyebrow">HISTORY</span><h2>گفت‌وگوهای اخیر</h2>
            <div className="ai-studio-history" aria-label="تاریخچهٔ گفتگوها">
              {sessions.map((session) => <button type="button" key={session.id} aria-current={session.id === active?.id} onClick={() => { setActiveId(session.id); setDraft(""); }}>
                <span>{session.title}</span><span aria-hidden="true">›</span>
              </button>)}
              {!sessions.length && <p className="ai-studio-history-empty">هنوز گفت‌وگویی وجود ندارد.</p>}
            </div>
          </div>
          <div className="ai-studio-side-note"><strong>ذخیره‌سازی محلی</strong><p>تاریخچه در حافظهٔ مرورگر همین دستگاه نگهداری می‌شود؛ هنوز همگام‌سازی ابری فعال نیست.</p></div>
        </aside>
        <main className="ai-studio-chat">
          <div className="ai-studio-toolbar">
            <label htmlFor="ai-studio-model">ارائه‌دهندهٔ نمایشی</label>
            <select id="ai-studio-model" value={active?.modelId ?? "openai"} onChange={(event) => selectModel(event.target.value)}>
              {models.map((model) => <option value={model.id} key={model.id}>{model.provider} — {model.model}</option>)}
            </select>
            <span className="ai-studio-provider-state">حالت آزمایشی · بدون درخواست شبکه</span>
            <div className="ai-studio-actions">
              <button type="button" onClick={exportCurrent} disabled={!active}>خروجی TXT</button>
              <button type="button" onClick={clearCurrent} disabled={!active}>پاک‌کردن پیام‌ها</button>
              <button type="button" onClick={() => active && deleteSession(active.id)} disabled={!active}>حذف نشست</button>
            </div>
          </div>
          <div className="ai-studio-messages" aria-live="polite" aria-label="پیام‌های گفت‌وگو">
            {active?.messages.map((message) => <article className={`ai-studio-message ${message.role === "user" ? "is-user" : "is-assistant"}`} key={message.id}>
              <span className="ai-studio-message-role">{message.role === "user" ? "شما" : activeModel.provider + " · پاسخ نمایشی"}</span><p>{message.content}</p>
            </article>)}
          </div>
          <form className="ai-studio-composer" onSubmit={sendMessage}>
            <label className="sr-only" htmlFor="ai-studio-prompt">پیام شما</label>
            <textarea id="ai-studio-prompt" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="پیامت را بنویس..." rows={3} maxLength={8000} />
            <div className="ai-studio-composer-footer"><span>تاریخچه ذخیره می‌شود · پاسخ‌ها فعلاً نمایشی‌اند</span><button type="submit" disabled={!draft.trim() || !active}>ارسال پیام ↗</button></div>
          </form>
        </main>
      </div>
      <p className="ai-studio-security-note">این نسخه تاریخچهٔ محلی، مدیریت نشست و خروجی TXT دارد. هیچ کلید API دریافت یا ذخیره نمی‌شود و هیچ پیام به سرویس خارجی ارسال نمی‌شود. اتصال واقعی فقط پس از تأیید شرایط ارائه‌دهنده و پیاده‌سازی کنترل دسترسی، نگهداری امن اسرار و محدودیت مصرف در سمت سرور فعال خواهد شد.</p>
    </div>
  );
}
