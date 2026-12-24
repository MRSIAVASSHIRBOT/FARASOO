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
  listAdminAcademy,
  listAdminArticles,
  listAdminAuditEvents,
  listAdminModels,
} from "../lib/admin-repository";
import { createSocialMetadata } from "../lib/seo";


const ADMIN_CSS = String.raw`.admin-page,.admin-locked{max-width:1180px;margin:0 auto;padding:54px 0 90px}
.admin-topbar{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;padding-bottom:28px;border-bottom:1px solid var(--line)}
.admin-topbar h1,.admin-locked h1{margin:12px 0 5px;color:var(--text);font-size:clamp(30px,4vw,42px);line-height:1.55}
.admin-topbar p,.admin-lock-state{margin:0;color:var(--muted);font-size:13px;line-height:2}
.admin-identity{display:grid;gap:5px;min-width:220px;padding:15px 18px;border:1px solid var(--line);border-radius:15px;background:var(--panel)}
.admin-identity span{color:var(--muted);font-size:10px}
.admin-identity strong{color:var(--text);font-size:12px;overflow-wrap:anywhere}
.admin-protected-label{color:var(--accent)!important}
.admin-tabs{display:flex;gap:8px;overflow:auto;padding:17px 0 22px}
.admin-tabs button,.admin-overview-actions button{flex:0 0 auto;padding:10px 15px;border:1px solid var(--line);border-radius:11px;background:var(--panel);color:var(--muted);font:inherit;font-size:12px;cursor:pointer}
.admin-tabs button.is-active{border-color:var(--accent);color:var(--text);background:var(--accent-soft)}
.admin-panel{padding:24px;border:1px solid var(--line);border-radius:20px;background:var(--panel)}
.admin-section-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:22px}
.admin-section-heading h2{margin:8px 0 0;color:var(--text);font-size:23px}
.admin-readonly-note,.admin-muted{color:var(--muted);font-size:11px;line-height:1.9}
.admin-stat-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}
.admin-stat{display:grid;gap:10px;padding:19px;border:1px solid var(--line);border-radius:14px;background:var(--bg)}
.admin-stat span{color:var(--muted);font-size:11px}
.admin-stat strong{color:var(--text);font-size:26px;font-variant-numeric:tabular-nums}
.admin-callout{margin:22px 0;padding:17px 19px;border-inline-start:3px solid var(--accent);border-radius:0 13px 13px 0;background:var(--accent-soft)}
.admin-callout strong{color:var(--text);font-size:13px}
.admin-callout p{margin:7px 0 0;color:var(--muted);font-size:11px;line-height:2}
.admin-callout-warning{border-inline-start-color:#c18a42;background:color-mix(in srgb,#c18a42 9%,var(--panel))}
.admin-overview-actions{display:flex;flex-wrap:wrap;gap:9px}
.admin-overview-actions button:hover,.admin-tabs button:hover{border-color:var(--accent);color:var(--text)}
.admin-form{display:grid;gap:15px;margin-bottom:28px;padding:20px;border:1px solid var(--line);border-radius:15px;background:var(--bg)}
.admin-form h3{margin:0;color:var(--text);font-size:16px}
.admin-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.admin-field{display:grid;gap:7px;min-width:0}
.admin-field>span{color:var(--muted);font-size:11px}
.admin-field input,.admin-field textarea,.admin-field select{width:100%;min-width:0;padding:11px 12px;border:1px solid var(--line2);border-radius:10px;color:var(--text);background:var(--panel);font:inherit;font-size:12px;line-height:1.9;outline:none}
.admin-field input:focus,.admin-field textarea:focus,.admin-field select:focus{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-soft)}
.admin-field input:disabled,.admin-field select:disabled{opacity:.62;cursor:not-allowed}
.admin-field textarea{resize:vertical}
.admin-field-inline{max-width:300px}
.admin-form-actions{display:flex;flex-wrap:wrap;gap:10px}
.admin-secondary-button,.admin-row-actions button{padding:9px 12px;border:1px solid var(--line2);border-radius:9px;color:var(--text);background:var(--panel);font:inherit;font-size:11px;cursor:pointer}
.admin-row-actions{display:flex;flex-wrap:wrap;gap:7px}
.admin-danger-link{color:#c96b5c!important}
.admin-table-wrap{width:100%;overflow:auto;border:1px solid var(--line);border-radius:13px}
.admin-table{width:100%;border-collapse:collapse;min-width:720px}
.admin-table th,.admin-table td{padding:13px 14px;border-bottom:1px solid var(--line);text-align:right;vertical-align:middle;font-size:11px}
.admin-table th{color:var(--muted);background:var(--bg);font-weight:700}
.admin-table td{color:var(--text)}
.admin-table tr:last-child td{border-bottom:0}
.admin-table td strong,.admin-table td small{display:block}
.admin-table td small{margin-top:5px;color:var(--faint);font-size:9px;direction:ltr;text-align:right;overflow-wrap:anywhere}
.admin-status{display:inline-block;padding:4px 8px;border:1px solid var(--line);border-radius:999px;color:var(--muted);font-size:9px}
.status-published{border-color:#4c927b;color:#69bd9f}
.status-review,.status-pending_review{border-color:#b58d50;color:#d0aa70}
.status-archived,.status-disabled{color:var(--faint)}
.admin-notice{margin:0 0 16px;padding:11px 14px;border:1px solid var(--line2);border-radius:10px;color:var(--text);background:var(--accent-soft);font-size:12px}
.admin-form-narrow{max-width:560px}
.admin-locked{max-width:700px;min-height:60vh;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:16px}
.admin-lock-detail{max-width:620px;margin:0;color:var(--muted);font-size:12px;line-height:2.1}
.admin-footer{display:flex;justify-content:space-between;gap:15px;margin-top:27px;padding-top:17px;border-top:1px solid var(--line);color:var(--faint);font-size:10px}
.admin-footer a{color:var(--accent);text-decoration:none}
@media(max-width:850px){.admin-page,.admin-locked{width:calc(100% - 34px);padding-top:38px}.admin-topbar{flex-direction:column}.admin-identity{width:100%}.admin-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.admin-panel{padding:15px}.admin-form{padding:15px}.admin-form-grid{grid-template-columns:1fr}.admin-stat-grid{gap:9px}.admin-stat{padding:14px}.admin-stat strong{font-size:22px}.admin-section-heading{align-items:flex-start;flex-direction:column}.admin-footer{flex-direction:column}}
`;

type AdminLockedState =
  | "admin_access_not_configured"
  | "admin_auth_required"
  | "admin_identity_not_allowed"
  | "admin_auth_invalid"
  | "admin_database_unavailable"
  | "admin_data_unavailable";

type AdminPageLoaderData =
  | { state: AdminLockedState }
  | {
      state: "ready";
      adminEmail: string;
      summary: Awaited<ReturnType<typeof getAdminDashboardSummary>>;
      articles: Awaited<ReturnType<typeof listAdminArticles>>;
      models: Awaited<ReturnType<typeof listAdminModels>>;
      settings: Awaited<ReturnType<typeof getAdminSettings>>;
      auditEvents: Awaited<ReturnType<typeof listAdminAuditEvents>>;
      academy: Awaited<ReturnType<typeof listAdminAcademy>>;
    };

const title = "مرکز مدیریت | فراسو";
const description = "مرکز مدیریت محافظت‌شدهٔ مقاله‌ها، دوره‌ها، مدل‌ها، سهمیه‌ها و گزارش عملیات فراسو.";

export const headers: Route.HeadersFunction = () => ({
  "Cache-Control": "no-store, private",
  Pragma: "no-cache",
});

export const meta: Route.MetaFunction = ({ location }) => [
  { title },
  { name: "description", content: description },
  { name: "robots", content: "noindex,nofollow" },
  ...createSocialMetadata(title, description, location.pathname),
];

export async function loader({ request, context }: Route.LoaderArgs): Promise<AdminPageLoaderData> {
  const runtime = context.get(cloudflareContext);
  const env = runtime.env as typeof runtime.env & AdminAccessEnvironment;
  const access = await verifyAdminAccess(request, env);
  if (!access.ok) return { state: access.code as AdminLockedState };
  if (!env.DB) return { state: "admin_database_unavailable" };

  try {
    const db = env.DB as unknown as AdminDatabase;
    const [summary, articles, models, settings, auditEvents, academy] = await Promise.all([
      getAdminDashboardSummary(db),
      listAdminArticles(db, 60),
      listAdminModels(db),
      getAdminSettings(db),
      listAdminAuditEvents(db, 40),
      listAdminAcademy(db),
    ]);
    return {
      state: "ready" as const,
      adminEmail: access.identity.email,
      summary,
      articles,
      models,
      settings,
      auditEvents,
      academy,
    };
  } catch {
    return { state: "admin_data_unavailable" };
  }
}

type Tab = "overview" | "articles" | "academy" | "models" | "quotas" | "audit";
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
type AcademyCourse = Awaited<ReturnType<typeof listAdminAcademy>>[number];
type AcademyCourseForm = {
  id: string | null; slug: string; title: string; summary: string; level: string;
  overview: string; prerequisitesText: string; outcomesText: string;
  status: "draft" | "published" | "archived"; sortOrder: string;
};
type AcademyModuleForm = {
  id: string | null; title: string; outcome: string; sortOrder: string;
};
type AcademyLessonForm = {
  id: string | null; courseId: string; moduleId: string; slug: string; title: string;
  summary: string; bodyMarkdown: string;
  contentType: "article" | "video" | "exercise" | "project";
  sortOrder: string; status: "draft" | "published" | "archived";
};
const emptyAcademyCourse: AcademyCourseForm = {
  id: null, slug: "", title: "", summary: "", level: "پایه",
  overview: "", prerequisitesText: "", outcomesText: "", status: "draft", sortOrder: "10",
};
const emptyAcademyModule: AcademyModuleForm = {
  id: null, title: "", outcome: "", sortOrder: "10",
};
const emptyAcademyLesson: AcademyLessonForm = {
  id: null, courseId: "", moduleId: "", slug: "", title: "", summary: "", bodyMarkdown: "",
  contentType: "article", sortOrder: "10", status: "draft",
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
  const [editingModelId, setEditingModelId] = useState<string | null>(null);
  const [academyCourseId, setAcademyCourseId] = useState("");
  const [academyCourseForm, setAcademyCourseForm] = useState<AcademyCourseForm>(emptyAcademyCourse);
  const [academyModuleForm, setAcademyModuleForm] = useState<AcademyModuleForm>(emptyAcademyModule);
  const [academyLessonForm, setAcademyLessonForm] = useState<AcademyLessonForm>(emptyAcademyLesson);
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
      <>
      <style>{ADMIN_CSS}</style>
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
      </>
    );
  }

  const data = loaderData;
  const articles = data.articles;
  const models = data.models;
  const selectedAcademyCourse = data.academy.find((course) => course.id === academyCourseId);

  function selectAcademyCourse(courseId: string) {
    setAcademyCourseId(courseId);
    setAcademyModuleForm(emptyAcademyModule);
    setAcademyLessonForm(emptyAcademyLesson);
    const course = data.academy.find((item) => item.id === courseId);
    if (!course) {
      setAcademyCourseForm(emptyAcademyCourse);
      return;
    }
    setAcademyCourseForm({
      id: course.id,
      slug: course.slug,
      title: course.title,
      summary: course.summary,
      level: course.level,
      overview: course.overview,
      prerequisitesText: course.prerequisites.join("\n"),
      outcomesText: course.outcomes.join("\n"),
      status: course.status === "published" || course.status === "archived" ? course.status : "draft",
      sortOrder: String(course.sortOrder),
    });
  }

  function startNewAcademyCourse() {
    setAcademyCourseId("");
    setAcademyCourseForm(emptyAcademyCourse);
    setAcademyModuleForm(emptyAcademyModule);
    setAcademyLessonForm(emptyAcademyLesson);
  }

  function editAcademyModule(module: AcademyCourse["modules"][number]) {
    setAcademyModuleForm({
      id: module.id,
      title: module.title,
      outcome: module.outcome,
      sortOrder: String(module.sortOrder),
    });
  }

  function editAcademyLesson(lesson: AcademyCourse["lessons"][number]) {
    setAcademyLessonForm({
      id: lesson.id,
      courseId: academyCourseId,
      moduleId: lesson.moduleId ?? "",
      slug: lesson.slug,
      title: lesson.title,
      summary: lesson.summary,
      bodyMarkdown: lesson.bodyMarkdown,
      contentType: lesson.contentType as AcademyLessonForm["contentType"],
      sortOrder: String(lesson.sortOrder),
      status: lesson.status === "published" || lesson.status === "archived" ? lesson.status : "draft",
    });
  }

  function editArticle(article: (typeof articles)[number]) {
    setArticleForm({
      id: article.id,
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt,
      bodyMarkdown: article.bodyMarkdown,
      telegramTeaser: article.telegramTeaser,
      status: article.status === "published" || article.status === "review" ? article.status : "draft",
      canonicalUrl: article.canonicalUrl ?? "",
      category: article.category ?? "",
      sourcesText: article.sources.map((source) => source.label + " | " + source.url).join("\n"),
    });
    setTab("articles");
  }

  async function saveAcademyCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (academyCourseForm.status === "published" &&
        !window.confirm("با ذخیرهٔ این وضعیت، صفحهٔ دوره و نقشهٔ سرفصل آن برای بازدیدکنندگان عمومی می‌شود. انتشار را تأیید می‌کنی؟")) return;
    if (academyCourseForm.status === "archived" &&
        !window.confirm("دوره از فهرست عمومی آکادمی خارج می‌شود؛ امکان بازگردانی با ویرایش وجود دارد. ادامه می‌دهی؟")) return;
    const course = {
      slug: academyCourseForm.slug,
      title: academyCourseForm.title,
      summary: academyCourseForm.summary,
      level: academyCourseForm.level,
      overview: academyCourseForm.overview,
      prerequisites: academyCourseForm.prerequisitesText.split("\n").map((item) => item.trim()).filter(Boolean),
      outcomes: academyCourseForm.outcomesText.split("\n").map((item) => item.trim()).filter(Boolean),
      status: academyCourseForm.status,
      sortOrder: Number(academyCourseForm.sortOrder),
    };
    const ok = await sendAdminAction(academyCourseForm.id
      ? { intent: "academy.course.update", courseId: academyCourseForm.id, course }
      : { intent: "academy.course.create", course });
    if (ok) startNewAcademyCourse();
  }

  async function saveAcademyModule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!academyCourseId) return;
    const module = {
      courseId: academyCourseId,
      title: academyModuleForm.title,
      outcome: academyModuleForm.outcome,
      sortOrder: Number(academyModuleForm.sortOrder),
    };
    const ok = await sendAdminAction(academyModuleForm.id
      ? { intent: "academy.module.update", moduleId: academyModuleForm.id, module }
      : { intent: "academy.module.create", module });
    if (ok) setAcademyModuleForm(emptyAcademyModule);
  }

  async function saveAcademyLesson(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedAcademyCourse) return;
    if (academyLessonForm.status === "published" &&
        !window.confirm("این درس با متن فعلی در صفحهٔ عمومی دوره و مسیر درس قابل مشاهده می‌شود. انتشار محتوا را تأیید می‌کنی؟")) return;
    if (academyLessonForm.status === "archived" &&
        !window.confirm("درس از دسترس عمومی خارج می‌شود؛ امکان بازگردانی از راه ویرایش وجود دارد. ادامه می‌دهی؟")) return;
    const lesson = {
      courseId: selectedAcademyCourse.id,
      moduleId: academyLessonForm.moduleId,
      slug: academyLessonForm.slug,
      title: academyLessonForm.title,
      summary: academyLessonForm.summary,
      bodyMarkdown: academyLessonForm.bodyMarkdown,
      contentType: academyLessonForm.contentType,
      sortOrder: Number(academyLessonForm.sortOrder),
      status: academyLessonForm.status,
    };
    const ok = await sendAdminAction(academyLessonForm.id
      ? { intent: "academy.lesson.update", lessonId: academyLessonForm.id, lesson }
      : { intent: "academy.lesson.create", lesson });
    if (ok) setAcademyLessonForm(emptyAcademyLesson);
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

  function resetModelForm() {
    setEditingModelId(null);
    setModelForm(emptyModel);
  }

  function editModel(model: (typeof models)[number]) {
    setEditingModelId(model.modelId);
    setModelForm({
      modelId: model.modelId,
      providerId: model.providerId,
      providerDisplayName: model.providerDisplayName,
      providerFamily: model.providerFamily as ModelForm["providerFamily"],
      providerModelId: model.providerModelId,
      displayName: model.displayName,
      maxOutputTokens: String(model.maxOutputTokens),
      contextWindowTokens: model.contextWindowTokens == null ? "" : String(model.contextWindowTokens),
      guestMaxRequestsPerUtcDay: String(model.guestMaxRequestsPerUtcDay),
      guestMaxInputCharactersPerUtcDay: String(model.guestMaxInputCharactersPerUtcDay),
      guestMaxOutputTokensPerUtcDay: String(model.guestMaxOutputTokensPerUtcDay),
    });
    setTab("models");
  }

  async function saveModel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const model = {
      ...modelForm,
      maxOutputTokens: Number(modelForm.maxOutputTokens),
      contextWindowTokens: modelForm.contextWindowTokens ? Number(modelForm.contextWindowTokens) : null,
      guestMaxRequestsPerUtcDay: Number(modelForm.guestMaxRequestsPerUtcDay),
      guestMaxInputCharactersPerUtcDay: Number(modelForm.guestMaxInputCharactersPerUtcDay),
      guestMaxOutputTokensPerUtcDay: Number(modelForm.guestMaxOutputTokensPerUtcDay),
    };
    const ok = await sendAdminAction(editingModelId
      ? { intent: "model.update", modelId: editingModelId, model }
      : { intent: "model.create_draft", model });
    if (ok) resetModelForm();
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

  async function removeModelDraft(modelId: string) {
    if (!window.confirm("این پیش‌نویس مدل برای همیشه حذف می‌شود. فقط رویداد حذف در گزارش مدیر باقی می‌ماند. ادامه می‌دهی؟")) return;
    const ok = await sendAdminAction({ intent: "model.delete_draft", modelId });
    if (ok && editingModelId === modelId) resetModelForm();
  }

  return (
    <>
    <style>{ADMIN_CSS}</style>
    <main className="admin-page page-wrap" dir="rtl">
      <header className="admin-topbar">
        <div>
          <span className="eyebrow">FARASOO / PRIVATE CONTROL CENTER</span>
          <h1>مرکز مدیریت</h1>
          <p>مدیریت مقاله‌ها، دوره‌های آموزشی، مدل‌ها، سهمیه‌ها و عملیات سایت</p>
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
          ["academy", "آکادمی و دوره‌ها"],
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
            <button type="button" onClick={() => setTab("articles")}>مدیریت مقاله‌ها</button>
            <button type="button" onClick={() => setTab("academy")}>مدیریت آکادمی</button>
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

      {tab === "academy" && (
        <section className="admin-panel">
          <div className="admin-section-heading">
            <div><span className="eyebrow">ACADEMY / CURRICULUM CMS</span><h2>مدیریت دوره‌ها و درس‌ها</h2></div>
            <span className="admin-readonly-note">تغییرات فقط پس از ذخیره ثبت می‌شوند</span>
          </div>
          <div className="admin-callout admin-callout-warning">
            <strong>انتشار محتوا کنترل‌شده است.</strong>
            <p>ویرایش پیش‌نویس به‌تنهایی محتوای عمومی را تغییر نمی‌دهد. انتشار دوره، انتشار درس و بایگانی هرکدام نیازمند تأیید جداگانه‌اند. درس منتشرشده باید متن غیرخالی داشته باشد و دورهٔ والد نیز منتشر شده باشد.</p>
          </div>

          <div className="admin-form">
            <h3>انتخاب دوره</h3>
            <label className="admin-field">
              <span>دورهٔ مورد مدیریت</span>
              <select value={academyCourseId} onChange={(event) => selectAcademyCourse(event.target.value)}>
                <option value="">یک دوره انتخاب کن…</option>
                {data.academy.map((course) => (
                  <option key={course.id} value={course.id}>{course.title} · {course.status}</option>
                ))}
              </select>
            </label>
            <div className="admin-form-actions">
              <button type="button" className="button button-outline" disabled={busy} onClick={startNewAcademyCourse}>ساخت دورهٔ تازه</button>
            </div>
          </div>

          <form className="admin-form" onSubmit={saveAcademyCourse}>
            <h3>{academyCourseForm.id ? "ویرایش مشخصات دوره" : "ثبت دورهٔ تازه"}</h3>
            <div className="admin-form-grid">
              <Field label="عنوان دوره" value={academyCourseForm.title} onChange={(value) => setAcademyCourseForm({ ...academyCourseForm, title: value })} required />
              <Field label="نامک انگلیسی دوره" value={academyCourseForm.slug} onChange={(value) => setAcademyCourseForm({ ...academyCourseForm, slug: value })} required />
              <Field label="سطح دوره" value={academyCourseForm.level} onChange={(value) => setAcademyCourseForm({ ...academyCourseForm, level: value })} required />
              <Field label="ترتیب نمایش" inputMode="numeric" value={academyCourseForm.sortOrder} onChange={(value) => setAcademyCourseForm({ ...academyCourseForm, sortOrder: value })} required />
            </div>
            <label className="admin-field"><span>خلاصهٔ دوره</span><textarea rows={2} value={academyCourseForm.summary} onChange={(event) => setAcademyCourseForm({ ...academyCourseForm, summary: event.target.value })} /></label>
            <label className="admin-field"><span>معرفی کامل مسیر</span><textarea rows={5} value={academyCourseForm.overview} onChange={(event) => setAcademyCourseForm({ ...academyCourseForm, overview: event.target.value })} /></label>
            <div className="admin-form-grid">
              <label className="admin-field"><span>پیش‌نیازها؛ هر مورد در یک خط</span><textarea rows={4} value={academyCourseForm.prerequisitesText} onChange={(event) => setAcademyCourseForm({ ...academyCourseForm, prerequisitesText: event.target.value })} /></label>
              <label className="admin-field"><span>خروجی‌های یادگیری؛ هر مورد در یک خط</span><textarea rows={4} value={academyCourseForm.outcomesText} onChange={(event) => setAcademyCourseForm({ ...academyCourseForm, outcomesText: event.target.value })} /></label>
            </div>
            <label className="admin-field admin-field-inline"><span>وضعیت دوره</span>
              <select value={academyCourseForm.status} onChange={(event) => setAcademyCourseForm({ ...academyCourseForm, status: event.target.value as AcademyCourseForm["status"] })}>
                <option value="draft">پیش‌نویس</option><option value="published">منتشرشده</option><option value="archived">بایگانی‌شده</option>
              </select>
            </label>
            <div className="admin-form-actions">
              <button type="submit" className="button button-primary" disabled={busy}>{busy ? "در حال ذخیره…" : academyCourseForm.id ? "ذخیرهٔ دوره" : "ایجاد پیش‌نویس دوره"}</button>
              <button type="button" className="button button-outline" disabled={busy} onClick={startNewAcademyCourse}>پاک‌کردن فرم</button>
            </div>
          </form>

          {selectedAcademyCourse && (
            <>
              <div className="admin-section-heading">
                <div><span className="eyebrow">COURSE MODULES</span><h2>ماژول‌های دوره: {selectedAcademyCourse.title}</h2></div>
              </div>
              <form className="admin-form" onSubmit={saveAcademyModule}>
                <h3>{academyModuleForm.id ? "ویرایش ماژول" : "افزودن ماژول"}</h3>
                <div className="admin-form-grid">
                  <Field label="عنوان ماژول" value={academyModuleForm.title} onChange={(value) => setAcademyModuleForm({ ...academyModuleForm, title: value })} required />
                  <Field label="ترتیب نمایش" inputMode="numeric" value={academyModuleForm.sortOrder} onChange={(value) => setAcademyModuleForm({ ...academyModuleForm, sortOrder: value })} required />
                </div>
                <Field label="خروجی یا هدف ماژول" value={academyModuleForm.outcome} onChange={(value) => setAcademyModuleForm({ ...academyModuleForm, outcome: value })} />
                <div className="admin-form-actions">
                  <button type="submit" className="button button-primary" disabled={busy}>{academyModuleForm.id ? "ذخیرهٔ ماژول" : "افزودن ماژول"}</button>
                  <button type="button" className="button button-outline" disabled={busy} onClick={() => setAcademyModuleForm(emptyAcademyModule)}>پاک‌کردن فرم</button>
                </div>
              </form>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>ماژول</th><th>هدف</th><th>ترتیب</th><th>عملیات</th></tr></thead>
                  <tbody>
                    {selectedAcademyCourse.modules.map((module) => (
                      <tr key={module.id}>
                        <td><strong>{module.title}</strong></td><td>{module.outcome || "—"}</td><td>{module.sortOrder}</td>
                        <td className="admin-row-actions"><button type="button" disabled={busy} onClick={() => editAcademyModule(module)}>ویرایش</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="admin-section-heading" style={{ marginTop: 28 }}>
                <div><span className="eyebrow">LESSON EDITOR</span><h2>درس‌های دوره</h2></div>
                <button type="button" className="admin-secondary-button" disabled={busy || selectedAcademyCourse.modules.length === 0} onClick={() => setAcademyLessonForm({ ...emptyAcademyLesson, courseId: selectedAcademyCourse.id, moduleId: selectedAcademyCourse.modules[0]?.id ?? "" })}>درس تازه</button>
              </div>
              <form className="admin-form" onSubmit={saveAcademyLesson}>
                <h3>{academyLessonForm.id ? "ویرایش درس" : "ساخت درس"}</h3>
                <div className="admin-form-grid">
                  <Field label="عنوان درس" value={academyLessonForm.title} onChange={(value) => setAcademyLessonForm({ ...academyLessonForm, title: value })} required />
                  <Field label="نامک انگلیسی درس" value={academyLessonForm.slug} onChange={(value) => setAcademyLessonForm({ ...academyLessonForm, slug: value })} required />
                  <label className="admin-field"><span>ماژول</span>
                    <select value={academyLessonForm.moduleId} onChange={(event) => setAcademyLessonForm({ ...academyLessonForm, moduleId: event.target.value })} required>
                      <option value="">انتخاب ماژول…</option>
                      {selectedAcademyCourse.modules.map((module) => <option key={module.id} value={module.id}>{module.title}</option>)}
                    </select>
                  </label>
                  <Field label="ترتیب نمایش" inputMode="numeric" value={academyLessonForm.sortOrder} onChange={(value) => setAcademyLessonForm({ ...academyLessonForm, sortOrder: value })} required />
                  <label className="admin-field"><span>نوع محتوا</span>
                    <select value={academyLessonForm.contentType} onChange={(event) => setAcademyLessonForm({ ...academyLessonForm, contentType: event.target.value as AcademyLessonForm["contentType"] })}>
                      <option value="article">متن آموزشی</option><option value="video">ویدئو</option><option value="exercise">تمرین</option><option value="project">پروژه</option>
                    </select>
                  </label>
                  <label className="admin-field"><span>وضعیت درس</span>
                    <select value={academyLessonForm.status} onChange={(event) => setAcademyLessonForm({ ...academyLessonForm, status: event.target.value as AcademyLessonForm["status"] })}>
                      <option value="draft">پیش‌نویس</option><option value="published" disabled={selectedAcademyCourse.status !== "published"}>منتشرشده</option><option value="archived">بایگانی‌شده</option>
                    </select>
                  </label>
                </div>
                <label className="admin-field"><span>خلاصهٔ درس</span><textarea rows={2} value={academyLessonForm.summary} onChange={(event) => setAcademyLessonForm({ ...academyLessonForm, summary: event.target.value })} /></label>
                <label className="admin-field"><span>متن آموزشی (Markdown ساده)</span><textarea rows={12} value={academyLessonForm.bodyMarkdown} onChange={(event) => setAcademyLessonForm({ ...academyLessonForm, bodyMarkdown: event.target.value })} /></label>
                <div className="admin-form-actions">
                  <button type="submit" className="button button-primary" disabled={busy || selectedAcademyCourse.modules.length === 0}>{busy ? "در حال ذخیره…" : academyLessonForm.id ? "ذخیرهٔ درس" : "ساخت درس"}</button>
                  <button type="button" className="button button-outline" disabled={busy} onClick={() => setAcademyLessonForm({ ...emptyAcademyLesson, courseId: selectedAcademyCourse.id, moduleId: selectedAcademyCourse.modules[0]?.id ?? "" })}>پاک‌کردن فرم</button>
                </div>
              </form>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>درس</th><th>ماژول</th><th>وضعیت</th><th>ترتیب</th><th>عملیات</th></tr></thead>
                  <tbody>
                    {selectedAcademyCourse.lessons.map((lesson) => (
                      <tr key={lesson.id}>
                        <td><strong>{lesson.title}</strong><small>/{selectedAcademyCourse.slug}/{lesson.slug}</small></td>
                        <td>{selectedAcademyCourse.modules.find((module) => module.id === lesson.moduleId)?.title ?? "—"}</td>
                        <td><span className={"admin-status status-" + lesson.status}>{lesson.status}</span></td>
                        <td>{lesson.sortOrder}</td>
                        <td className="admin-row-actions"><button type="button" disabled={busy} onClick={() => editAcademyLesson(lesson)}>ویرایش</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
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
            <h3>{editingModelId ? "ویرایش مدل" : "ثبت پیش‌نویس مدل"}</h3>
            {editingModelId && <p className="admin-muted">شناسهٔ مدل، شناسهٔ Provider و خانوادهٔ Provider ثابت هستند. تغییر نام نمایشی Provider روی تمام مدل‌های همان Provider اعمال می‌شود.</p>}
            <div className="admin-form-grid">
              <Field label="شناسهٔ Provider" value={modelForm.providerId} onChange={(value) => setModelForm({ ...modelForm, providerId: value })} required disabled={editingModelId !== null} />
              <Field label="نام نمایشی Provider" value={modelForm.providerDisplayName} onChange={(value) => setModelForm({ ...modelForm, providerDisplayName: value })} required />
              <Field label="شناسهٔ داخلی مدل" value={modelForm.modelId} onChange={(value) => setModelForm({ ...modelForm, modelId: value })} required disabled={editingModelId !== null} />
              <Field label="شناسهٔ مدل نزد Provider" value={modelForm.providerModelId} onChange={(value) => setModelForm({ ...modelForm, providerModelId: value })} required />
              <Field label="نام نمایشی مدل" value={modelForm.displayName} onChange={(value) => setModelForm({ ...modelForm, displayName: value })} required />
              <label className="admin-field"><span>خانوادهٔ Provider</span>
                <select value={modelForm.providerFamily} disabled={editingModelId !== null} onChange={(event) => setModelForm({ ...modelForm, providerFamily: event.target.value as ModelForm["providerFamily"] })}>
                  <option value="deepseek">DeepSeek</option><option value="workers_ai">Cloudflare Workers AI</option><option value="openai_compatible">OpenAI-compatible</option>
                </select>
              </label>
              <Field label="حداکثر توکن خروجی" inputMode="numeric" value={modelForm.maxOutputTokens} onChange={(value) => setModelForm({ ...modelForm, maxOutputTokens: value })} required />
              <Field label="اندازهٔ پنجرهٔ متن (اختیاری)" inputMode="numeric" value={modelForm.contextWindowTokens} onChange={(value) => setModelForm({ ...modelForm, contextWindowTokens: value })} />
              <Field label="درخواست مهمان در روز" inputMode="numeric" value={modelForm.guestMaxRequestsPerUtcDay} onChange={(value) => setModelForm({ ...modelForm, guestMaxRequestsPerUtcDay: value })} required />
              <Field label="کاراکتر ورودی مهمان در روز" inputMode="numeric" value={modelForm.guestMaxInputCharactersPerUtcDay} onChange={(value) => setModelForm({ ...modelForm, guestMaxInputCharactersPerUtcDay: value })} required />
              <Field label="توکن خروجی مهمان در روز" inputMode="numeric" value={modelForm.guestMaxOutputTokensPerUtcDay} onChange={(value) => setModelForm({ ...modelForm, guestMaxOutputTokensPerUtcDay: value })} required />
            </div>
            <div className="admin-form-actions">
              <button type="submit" className="button button-primary" disabled={busy}>
                {busy ? "در حال ثبت…" : editingModelId ? "ذخیرهٔ تغییرات مدل" : "ثبت پیش‌نویس مدل"}
              </button>
              {editingModelId
                ? <button type="button" className="button button-outline" disabled={busy} onClick={resetModelForm}>انصراف از ویرایش</button>
                : <button type="button" className="button button-outline" disabled={busy} onClick={resetModelForm}>پاک‌کردن فرم</button>}
            </div>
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
                    <button type="button" disabled={busy} onClick={() => editModel(model)}>ویرایش</button>
                    {model.status !== "disabled" && <button type="button" disabled={busy} className="admin-danger-link" onClick={() => changeModelStatus(model.modelId, "disabled")}>غیرفعال‌کردن</button>}
                    {model.status === "disabled" && <button type="button" disabled={busy} onClick={() => changeModelStatus(model.modelId, "draft")}>بازگردانی به پیش‌نویس</button>}
                    {model.status === "draft" && <button type="button" disabled={busy} className="admin-danger-link" onClick={() => removeModelDraft(model.modelId)}>حذف پیش‌نویس</button>}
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
    </>
  );
}

function Field({
  label, value, onChange, required = false, inputMode, disabled = false,
}: {
  label: string; value: string; onChange: (value: string) => void; required?: boolean;
  inputMode?: "text" | "numeric" | "url" | "email"; disabled?: boolean;
}) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      <input type="text" inputMode={inputMode} value={value} onChange={(event) => onChange(event.target.value)} required={required} disabled={disabled} />
    </label>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <article className="admin-stat"><span>{label}</span><strong>{value.toLocaleString("fa-IR")}</strong></article>;
}
