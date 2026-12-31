import { useState, type FormEvent } from "react";
import type { Route } from "./+types/ai-studio";
import { createSocialMetadata } from "../lib/seo";
import "./ai-studio.css";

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
