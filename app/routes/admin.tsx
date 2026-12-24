import { useState } from "react";
import { useRevalidator } from "react-router";
import type { Route } from "./+types/admin";
import { cloudflareContext } from "../lib/cloudflare-context";
import { verifyAdminAccess } from "../lib/admin-access";
import type { AdminAccessEnvironment } from "../lib/admin-access";
import type { AdminDatabase } from "../lib/admin-repository";
import {
  getAdminDashboardSummary,
  getAdminSettings,
  listAdminArticles,
  listAdminAuditEvents,
  listAdminModels,
} from "../lib/admin-repository";
import { createSocialMetadata } from "../lib/seo";
import "../components/admin.css";

const title = "مرکز مدیریت | فراسو";
const description = "مرکز مدیریت محافظت‌شدهٔ محتوای تحریریه، مدل‌ها، سهمیه‌ها و گزارش عملیات فراسو.";

export const meta: Route.MetaFunction = ({ location }) => [
  { title },
  { name: "description", content: description },
  { name: "robots", content: "noindex,nofollow" },
  ...createSocialMetadata(title, description, location.pathname),
];

export async function loader({ request, context }: Route.LoaderArgs) {
  const runtime = context.get(cloudflareContext);
  const env = runtime.env as typeof runtime.env & AdminAccessEnvironment;
  const access = await verifyAdminAccess(request, env);
  if (!access.ok) return { state: access.code } as const;
  if (!env.DB) return { state: "admin_database_unavailable" } as const;

  try {
    const db = env.DB as unknown as AdminDatabase;
    const [summary, articles, models, settings, auditEvents] = await Promise.all([
      getAdminDashboardSummary(db),
      listAdminArticles(db, 60),
      listAdminModels(db),
      getAdminSettings(db),
      listAdminAuditEvents(db, 40),
    ]);
    return {
      state: "ready" as const,
      adminEmail: access.identity.email,
      summary,
      articles,
      models,
      settings,
      auditEvents,
    };
  } catch {
    return { state: "admin_data_unavailable" } as const;
  }
}

type Tab = "overview" | "articles" | "models" | "quotas" | "audit";
type ArticleForm = {
  id: string | null;
  slug: string;
  title: string;
  excerpt: string;
  bodyMarkdown: string;
  telegramTeaser: string;
  status: "draft" | "review" | "published";
  canonicalUrl: string;
  category: string;
  sourcesText: string;
};
type ModelForm = {
  modelId: string;
  providerId: string;
  providerDisplayName: string;
  providerFamily: "deepseek" | "workers_ai" | "openai_compatible";
  providerModelId: string;
  displayName: string;
  maxOutputTokens: string;
  contextWindowTokens: string;
  guestMaxRequestsPerUtcDay: string;
  guestMaxInputCharactersPerUtcDay: string;
  guestMaxOutputTokensPerUtcDay: string;
};
const emptyArticle: ArticleForm = {
  id: null, slug: "", title: "", excerpt: "", bodyMarkdown: "", telegramTeaser: "",
  status: "draft", canonicalUrl: "", category: "", sourcesText: "",
};
const emptyModel: ModelForm = {
  modelId: "", providerId: "", providerDisplayName: "",
  providerFamily: "deepseek", providerModelId: "", displayName: "",
  maxOutputTokens: "1024", contextWindowTokens: "",
  guestMaxRequestsPerUtcDay: "20", guestMaxInputCharactersPerUtcDay: "10000",
  guestMaxOutputTokensPerUtcDay: "2048",
};

export default function AdminPage({ loaderData }: Route.ComponentProps) {
  const revalidator = useRevalidator();
  const [tab, setTab] = useState<Tab>("overview");
  const [articleForm, setArticleForm] = useState<ArticleForm>(emptyArticle);
  const [modelForm, setModelForm] = useState<ModelForm>(emptyModel);
  const [quotaForm, setQuotaForm] = useState({
    maxRequestsPerUtcDay: String(loaderData.state === "ready" ? loaderData.settings.guestQuota.maxRequestsPerUtcDay : 20),
    maxInputCharactersPerUtcDay: String(loaderData.state === "ready" ? loaderData.settings.guestQuota.maxInputCharactersPerUtcDay : 10000),
    maxOutputTokensPerUtcDay: String(loaderData.state === "ready" ? loaderData.settings.guestQuota.maxOutputTokensPerUtcDay : 2048),
  });
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendAdminAction(payload: Record<string, unknown>) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { ok?: boolean; error?: { code?: string } };
      if (!response.ok) {
        setNotice("عملیات انجام نشد: " + (result.error?.code ?? "خطای نامشخص"));
        return false;
      }
      setNotice("تغییر ثبت شد.");
      revalidator.revalidate();
      return true;
    } catch {
      setNotice("ارتباط با سرویس مدیریت برقرار نشد.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (loaderData.state !== "ready") {
    const locked = loaderData.state === "admin_access_not_configured";
    const databaseDown = loaderData.state === "admin_database_unavailable";
    return (
      <main className="admin-locked page-wrap" dir="rtl">
        <span className="eyebrow">FARASOO / PRIVATE CONTROL CENTER</span>
        <h1>مرکز مدیریت</h1>
        <p className="admin-lock-state">
          {locked
            ? "دروازهٔ ورود مدیر هنوز پیکربندی نشده است. صفحه به‌صورت پیش‌فرض قفل است."
            : databaseDown
              ? "احراز هویت انجام شده، اما پایگاه دادهٔ مدیریت در این محیط در دسترس نیست."
              : loaderData.state === "admin_auth_required"
                ? "برای ورود، ابتدا باید از دروازهٔ احراز هویت Cloudflare Access عبور کنی."
                : loaderData.state === "admin_identity_not_allowed"
                  ? "این هویت در فهرست مدیران مجاز نیست."
                  : loaderData.state === "admin_auth_invalid"
                    ? "اعتبارسنجی هویت مدیر ناموفق بود."
                    : "پنل مدیریت در این محیط هنوز آماده نیست."}
        </p>
        <p className="admin-lock-detail">
          مسیر مخفی به‌تنهایی دسترسی ایجاد نمی‌کند. Worker امضای هویت، مخاطب برنامه و ایمیل مجاز را جداگانه بررسی می‌کند.
        </p>
        <a className="button button-outline" href="/">بازگشت به فراسو</a>
      </main>
    );
  }

  const data = loaderData;
  const articles = data.articles;
  const models = data.models;

  function editArticle(article: (typeof articles)[number]) {
    setArticleForm({
      id: article.id,
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt,
      bodyMarkdown: article.bodyMarkdown,
      telegramTeaser: article.telegramTeaser,
      status: article.status === "archived" ? "draft" : article.status,
      canonicalUrl: article.canonicalUrl ?? "",
      category: article.category ?? "",
      sourcesText: article.sources.map((source) => source.label + " | " + source.url).join("\n"),
    });
    setTab("articles");
  }

  async function saveArticle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const sources = articleForm.sourcesText.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const separator = line.indexOf("|");
      return separator < 0
        ? { label: line, url: "" }
        : { label: line.slice(0, separator).trim(), url: line.slice(separator + 1).trim() };
    });
    const article = {
      slug: articleForm.slug, title: articleForm.title, excerpt: articleForm.excerpt,
      bodyMarkdown: articleForm.bodyMarkdown, telegramTeaser: articleForm.telegramTeaser,
      status: articleForm.status, canonicalUrl: articleForm.canonicalUrl || null,
      category: articleForm.category || null, sources,
    };
    const ok = await sendAdminAction(articleForm.id
      ? { intent: "article.update", articleId: articleForm.id, article }
      : { intent: "article.create", article });
    if (ok) setArticleForm(emptyArticle);
  }

  async function saveModel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await sendAdminAction({
      intent: "model.create_draft",
      model: {
        ...modelForm,
        maxOutputTokens: Number(modelForm.maxOutputTokens),
        contextWindowTokens: modelForm.contextWindowTokens ? Number(modelForm.contextWindowTokens) : null,
        guestMaxRequestsPerUtcDay: Number(modelForm.guestMaxRequestsPerUtcDay),
        guestMaxInputCharactersPerUtcDay: Number(modelForm.guestMaxInputCharactersPerUtcDay),
        guestMaxOutputTokensPerUtcDay: Number(modelForm.guestMaxOutputTokensPerUtcDay),
      },
    });
    if (ok) setModelForm(emptyModel);
  }

  async function saveQuota(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await sendAdminAction({
      intent: "settings.save_quota",
      value: {
        maxRequestsPerUtcDay: Number(quotaForm.maxRequestsPerUtcDay),
        maxInputCharactersPerUtcDay: Number(quotaForm.maxInputCharactersPerUtcDay),
        maxOutputTokensPerUtcDay: Number(quotaForm.maxOutputTokensPerUtcDay),
      },
    });
  }

  async function archiveArticle(articleId: string) {
    if (!window.confirm("این مقاله از سایت عمومی خارج و به آرشیو منتقل شود؟ امکان بازگردانی از راه ویرایش وجود دارد.")) return;
    await sendAdminAction({ intent: "article.archive", articleId });
  }

  async function changeModelStatus(modelId: string, status: "draft" | "pending_review" | "disabled") {
    await sendAdminAction({ intent: "model.set_status", modelId, status });
  }

  return (
    <main className="admin-page page-wrap" dir="rtl">
      <header className="admin-topbar">
        <div>
          <span className="eyebrow">FARASOO / PRIVATE CONTROL CENTER</span>
          <h1>مرکز مدیریت</h1>
          <p>مدیریت محتوا، مدل‌ها، سهمیه‌ها و عملیات سایت</p>
        </div>
        <div className="admin-identity">
          <span>مدیر واردشده</span>
          <strong>{data.adminEmail}</strong>
          <span className="admin-protected-label">محافظت‌شده با Cloudflare Access</span>
        </div>
      </header>

      <nav className="admin-tabs" aria-label="بخش‌های پنل مدیریت">
        {([
          ["overview", "نمای کلی"],
          ["articles", "مقاله‌ها"],
          ["models", "مدل‌های هوش مصنوعی"],
          ["quotas", "سهمیه‌ها"],
          ["audit", "گزارش اقدامات"],
        ] as [Tab, string][]).map(([key, label]) => (
          <button key={key} type="button" className={tab === key ? "is-active" : ""} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </nav>

      {notice && <p className="admin-notice" role="status">{notice}</p>}

      {tab === "overview" && (
        <section className="admin-panel">
          <div className="admin-section-heading">
            <div><span className="eyebrow">OVERVIEW</span><h2>وضعیت فعلی فراسو</h2></div>
            <span className="admin-readonly-note">نمایش داده‌های مدیریتی</span>
          </div>
          <div className="admin-stat-grid">
            <Stat label="کل مقاله‌ها" value={data.summary.totalArticles} />
            <Stat label="منتشرشده" value={data.summary.publishedArticles} />
            <Stat label="پیش‌نویس" value={data.summary.draftArticles} />
            <Stat label="در انتظار بازبینی" value={data.summary.reviewArticles} />
            <Stat label="مدل‌های ثبت‌شده" value={data.summary.modelDrafts} />
            <Stat label="نشست‌های مهمان" value={data.summary.guestSessions} />
          </div>
          <div className="admin-callout">
            <strong>وضعیت هوش مصنوعی</strong>
            <p>درگاه تولید پاسخ هنوز فعال نیست. مدل‌هایی که در این پنل ثبت می‌کنی فقط پیش‌نویس‌اند و تا اتصال آداپتور سروری و تأیید انتشار به کاربران نمایش داده نمی‌شوند.</p>
          </div>
          <div className="admin-overview-actions">
            <button type="button" onClick={() => setTab("articles")}>مدیریت محتوا</button>
            <button type="button" onClick={() => setTab("models")}>ثبت مدل تازه</button>
            <button type="button" onClick={() => setTab("quotas")}>تنظیم سیاست سهمیه</button>
          </div>
        </section>
      )}

      {tab === "articles" && (
        <section className="admin-panel">
          <div className="admin-section-heading">
            <div><span className="eyebrow">EDITORIAL / CMS</span><h2>مدیریت مقاله‌ها</h2></div>
            <button type="button" className="admin-secondary-button" onClick={() => setArticleForm(emptyArticle)}>مقالهٔ تازه</button>
          </div>
          <form className="admin-form" onSubmit={saveArticle}>
            <h3>{articleForm.id ? "ویرایش مقاله" : "افزودن مقاله"}</h3>
            <div className="admin-form-grid">
              <Field label="عنوان" value={articleForm.title} onChange={(value) => setArticleForm({ ...articleForm, title: value })} required />
              <Field label="نامک انگلیسی (slug)" value={articleForm.slug} onChange={(value) => setArticleForm({ ...articleForm, slug: value })} required />
              <Field label="دسته‌بندی" value={articleForm.category} onChange={(value) => setArticleForm({ ...articleForm, category: value })} />
              <Field label="نشانی canonical" value={articleForm.canonicalUrl} onChange={(value) => setArticleForm({ ...articleForm, canonicalUrl: value })} />
            </div>
            <label className="admin-field"><span>خلاصه</span><textarea rows={2} value={articleForm.excerpt} onChange={(event) => setArticleForm({ ...articleForm, excerpt: event.target.value })} required /></label>
            <label className="admin-field"><span>متن مقاله (Markdown ساده)</span><textarea rows={9} value={articleForm.bodyMarkdown} onChange={(event) => setArticleForm({ ...articleForm, bodyMarkdown: event.target.value })} required /></label>
            <label className="admin-field"><span>خلاصهٔ تلگرام</span><textarea rows={3} value={articleForm.telegramTeaser} onChange={(event) => setArticleForm({ ...articleForm, telegramTeaser: event.target.value })} /></label>
            <label className="admin-field"><span>منابع؛ هر خط با قالب «عنوان | https://نشانی»</span><textarea rows={3} value={articleForm.sourcesText} onChange={(event) => setArticleForm({ ...articleForm, sourcesText: event.target.value })} /></label>
            <label className="admin-field admin-field-inline"><span>وضعیت مقاله</span>
              <select value={articleForm.status} onChange={(event) => setArticleForm({ ...articleForm, status: event.target.value as ArticleForm["status"] })}>
                <option value="draft">پیش‌نویس</option><option value="review">بازبینی</option><option value="published">انتشار</option>
              </select>
            </label>
            <div className="admin-form-actions">
              <button type="submit" className="button button-primary" disabled={busy}>{busy ? "در حال ثبت…" : articleForm.id ? "ذخیرهٔ ویرایش" : "ساخت مقاله"}</button>
              <button type="button" className="button button-outline" onClick={() => setArticleForm(emptyArticle)}>پاک‌کردن فرم</button>
            </div>
          </form>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>مقاله</th><th>وضعیت</th><th>ویرایش</th><th>عملیات</th></tr></thead>
              <tbody>
                {articles.map((article) => <tr key={article.id}>
                  <td><strong>{article.title}</strong><small>/{article.slug}</small></td>
                  <td><span className={"admin-status status-" + article.status}>{article.status}</span></td>
                  <td>{article.revision}</td>
                  <td className="admin-row-actions">
                    <button type="button" onClick={() => editArticle(article)}>ویرایش</button>
                    {article.status !== "archived" && <button type="button" className="admin-danger-link" onClick={() => archiveArticle(article.id)}>حذف از سایت</button>}
                  </td>
                </tr>)}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "models" && (
        <section className="admin-panel">
          <div className="admin-section-heading">
            <div><span className="eyebrow">MODEL CATALOGUE</span><h2>مدیریت مدل‌ها</h2></div>
            <span className="admin-readonly-note">پیش‌نویس؛ هنوز عمومی نیست</span>
          </div>
          <div className="admin-callout admin-callout-warning">
            <strong>کلید API را اینجا وارد نکن.</strong>
            <p>این فرم فقط مشخصات مدل و سهمیه را ثبت می‌کند. کلید محرمانه باید جداگانه در Cloudflare Worker Secret نگهداری شود و هیچ‌گاه در مرورگر، D1، Git یا فرم عمومی قرار نمی‌گیرد. مدل تازه تا تکمیل بررسی Provider و اتصال آداپتور سروری منتشر نمی‌شود.</p>
          </div>
          <form className="admin-form" onSubmit={saveModel}>
            <h3>ثبت پیش‌نویس مدل</h3>
            <div className="admin-form-grid">
              <Field label="شناسهٔ Provider" value={modelForm.providerId} onChange={(value) => setModelForm({ ...modelForm, providerId: value })} required />
              <Field label="نام نمایشی Provider" value={modelForm.providerDisplayName} onChange={(value) => setModelForm({ ...modelForm, providerDisplayName: value })} required />
              <Field label="شناسهٔ داخلی مدل" value={modelForm.modelId} onChange={(value) => setModelForm({ ...modelForm, modelId: value })} required />
              <Field label="شناسهٔ مدل نزد Provider" value={modelForm.providerModelId} onChange={(value) => setModelForm({ ...modelForm, providerModelId: value })} required />
              <Field label="نام نمایشی مدل" value={modelForm.displayName} onChange={(value) => setModelForm({ ...modelForm, displayName: value })} required />
              <label className="admin-field"><span>خانوادهٔ Provider</span>
                <select value={modelForm.providerFamily} onChange={(event) => setModelForm({ ...modelForm, providerFamily: event.target.value as ModelForm["providerFamily"] })}>
                  <option value="deepseek">DeepSeek</option><option value="workers_ai">Cloudflare Workers AI</option><option value="openai_compatible">OpenAI-compatible</option>
                </select>
              </label>
              <Field label="حداکثر توکن خروجی" inputMode="numeric" value={modelForm.maxOutputTokens} onChange={(value) => setModelForm({ ...modelForm, maxOutputTokens: value })} required />
              <Field label="اندازهٔ پنجرهٔ متن (اختیاری)" inputMode="numeric" value={modelForm.contextWindowTokens} onChange={(value) => setModelForm({ ...modelForm, contextWindowTokens: value })} />
              <Field label="درخواست مهمان در روز" inputMode="numeric" value={modelForm.guestMaxRequestsPerUtcDay} onChange={(value) => setModelForm({ ...modelForm, guestMaxRequestsPerUtcDay: value })} required />
              <Field label="کاراکتر ورودی مهمان در روز" inputMode="numeric" value={modelForm.guestMaxInputCharactersPerUtcDay} onChange={(value) => setModelForm({ ...modelForm, guestMaxInputCharactersPerUtcDay: value })} required />
              <Field label="توکن خروجی مهمان در روز" inputMode="numeric" value={modelForm.guestMaxOutputTokensPerUtcDay} onChange={(value) => setModelForm({ ...modelForm, guestMaxOutputTokensPerUtcDay: value })} required />
            </div>
            <button type="submit" className="button button-primary" disabled={busy}>{busy ? "در حال ثبت…" : "ثبت پیش‌نویس مدل"}</button>
          </form>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>مدل</th><th>Provider</th><th>وضعیت</th><th>سهمیهٔ درخواست/روز</th><th>عملیات</th></tr></thead>
              <tbody>
                {models.map((model) => <tr key={model.modelId}>
                  <td><strong>{model.displayName}</strong><small>{model.modelId} · {model.providerModelId}</small></td>
                  <td>{model.providerDisplayName}<small>{model.credentialState === "not_configured" ? "کلید سرور ثبت نشده" : model.credentialState}</small></td>
                  <td><span className={"admin-status status-" + model.status}>{model.status}</span></td>
                  <td>{model.guestMaxRequestsPerUtcDay.toLocaleString("fa-IR")}</td>
                  <td className="admin-row-actions">
                    {model.status !== "disabled" && <button type="button" className="admin-danger-link" onClick={() => changeModelStatus(model.modelId, "disabled")}>غیرفعال‌کردن</button>}
                    {model.status === "disabled" && <button type="button" onClick={() => changeModelStatus(model.modelId, "draft")}>بازگردانی به پیش‌نویس</button>}
                  </td>
                </tr>)}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "quotas" && (
        <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">GUEST POLICY</span><h2>سیاست سهمیهٔ مهمان‌ها</h2></div></div>
          <div className="admin-callout admin-callout-warning">
            <strong>این مقادیر هنوز روی ترافیک زنده اعمال نمی‌شوند.</strong>
            <p>درگاه تولید پاسخ هنوز غیرفعال است؛ این فرم سیاست پیشنهادی را ذخیره می‌کند تا پس از اتصال ایمن Gateway، به‌صورت server-side اعمال و آزموده شود. سقف توکن معادل سقف هزینهٔ پولی نیست.</p>
          </div>
          <form className="admin-form admin-form-narrow" onSubmit={saveQuota}>
            <Field label="حداکثر درخواست روزانه" inputMode="numeric" value={quotaForm.maxRequestsPerUtcDay} onChange={(value) => setQuotaForm({ ...quotaForm, maxRequestsPerUtcDay: value })} required />
            <Field label="حداکثر کاراکتر ورودی روزانه" inputMode="numeric" value={quotaForm.maxInputCharactersPerUtcDay} onChange={(value) => setQuotaForm({ ...quotaForm, maxInputCharactersPerUtcDay: value })} required />
            <Field label="حداکثر توکن خروجی روزانه" inputMode="numeric" value={quotaForm.maxOutputTokensPerUtcDay} onChange={(value) => setQuotaForm({ ...quotaForm, maxOutputTokensPerUtcDay: value })} required />
            <button type="submit" className="button button-primary" disabled={busy}>ذخیرهٔ سیاست سهمیه</button>
          </form>
        </section>
      )}

      {tab === "audit" && (
        <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">AUDIT TRAIL</span><h2>تاریخچهٔ اقدام‌های مدیر</h2></div></div>
          <p className="admin-muted">فقط متادیتای اقدامات ثبت می‌شود؛ متن مقاله، کلید API، رمز عبور و محتوای پیام در گزارش‌ها ذخیره نمی‌شوند.</p>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>زمان</th><th>اقدام</th><th>نوع منبع</th><th>شناسهٔ منبع</th><th>مدیر</th></tr></thead>
              <tbody>
                {data.auditEvents.map((event) => <tr key={event.id}>
                  <td>{event.createdAt}</td><td>{event.action}</td><td>{event.resourceType}</td><td>{event.resourceId ?? "—"}</td><td>{event.actorId}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <footer className="admin-footer">
        <span>مرکز مدیریت فراسو · دسترسی محدود</span>
        <a href="/">بازگشت به سایت عمومی ↗</a>
      </footer>
    </main>
  );
}

function Field({
  label, value, onChange, required = false, inputMode,
}: {
  label: string; value: string; onChange: (value: string) => void; required?: boolean;
  inputMode?: "text" | "numeric" | "url" | "email";
}) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      <input type="text" inputMode={inputMode} value={value} onChange={(event) => onChange(event.target.value)} required={required} />
    </label>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <article className="admin-stat"><span>{label}</span><strong>{value.toLocaleString("fa-IR")}</strong></article>;
}
