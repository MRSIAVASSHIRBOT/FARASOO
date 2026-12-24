import type { Route } from "./+types/api.admin";
import { cloudflareContext } from "../lib/cloudflare-context";
import { verifyAdminAccess } from "../lib/admin-access";
import type { AdminAccessEnvironment } from "../lib/admin-access";
import type { AdminDatabase } from "../lib/admin-repository";
import {
  archiveAdminArticle,
  createAdminArticle,
  createAdminCourse,
  createAdminCourseModule,
  createAdminLesson,
  createAdminModelDraft,
  deleteAdminModelDraft,
  getAdminDashboardSummary,
  getAdminSettings,
  listAdminAcademy,
  listAdminArticles,
  listAdminAuditEvents,
  listAdminModels,
  saveAdminSetting,
  setAdminModelStatus,
  updateAdminArticle,
  updateAdminCourse,
  updateAdminCourseModule,
  updateAdminLesson,
  updateAdminModel,
} from "../lib/admin-repository";
import {
  adminErrorResponse,
  adminJsonResponse,
  createAdminRequestId,
  hasTrustedAdminOrigin,
  readAdminJson,
} from "../lib/admin-http";

function getAdminRuntime(context: Route.LoaderArgs["context"] | Route.ActionArgs["context"]) {
  const runtime = context.get(cloudflareContext);
  const env = runtime.env as typeof runtime.env & AdminAccessEnvironment;
  return { runtime, env };
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const requestId = createAdminRequestId();
  if (request.method !== "GET") return adminErrorResponse(405, "method_not_allowed", requestId);
  const { runtime, env } = getAdminRuntime(context);
  const access = await verifyAdminAccess(request, env);
  if (!access.ok) return adminJsonResponse({ state: access.code }, access.status, requestId);
  if (!env.DB) return adminJsonResponse({ state: "admin_database_unavailable" }, 503, requestId);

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
    return adminJsonResponse({
      state: "ready",
      admin: { email: access.identity.email },
      summary,
      articles,
      models,
      settings,
      auditEvents,
      academy,
    }, 200, requestId);
  } catch {
    return adminJsonResponse({ state: "admin_data_unavailable" }, 503, requestId);
  }
}

export async function action({ request, context }: Route.ActionArgs) {
  const requestId = createAdminRequestId();
  if (request.method !== "POST") return adminErrorResponse(405, "method_not_allowed", requestId);
  if (!hasTrustedAdminOrigin(request)) return adminErrorResponse(403, "origin_not_allowed", requestId);

  const { env } = getAdminRuntime(context);
  const access = await verifyAdminAccess(request, env);
  if (!access.ok) return adminErrorResponse(access.status, access.code, requestId);
  if (!env.DB) return adminErrorResponse(503, "admin_database_unavailable", requestId);

  let body: unknown;
  try {
    body = await readAdminJson(request);
  } catch (error) {
    return adminErrorResponse(error instanceof SyntaxError ? 400 : 413,
      error instanceof SyntaxError ? "invalid_json" : "invalid_request_body", requestId);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return adminErrorResponse(400, "invalid_request", requestId);
  }

  const record = body as Record<string, unknown>;
  const intent = record.intent;
  const db = env.DB as unknown as AdminDatabase;
  try {
    switch (intent) {
      case "article.create": {
        const created = await createAdminArticle(db, access.identity, requestId, record.article);
        return adminJsonResponse({ ok: true, ...created }, 201, requestId);
      }
      case "article.update": {
        const articleId = typeof record.articleId === "string" ? record.articleId : "";
        await updateAdminArticle(db, access.identity, requestId, articleId, record.article);
        return adminJsonResponse({ ok: true }, 200, requestId);
      }
      case "article.archive": {
        const articleId = typeof record.articleId === "string" ? record.articleId : "";
        await archiveAdminArticle(db, access.identity, requestId, articleId);
        return adminJsonResponse({ ok: true }, 200, requestId);
      }
      case "model.create_draft": {
        const created = await createAdminModelDraft(db, access.identity, requestId, record.model);
        return adminJsonResponse({ ok: true, ...created }, 201, requestId);
      }
      case "academy.course.create": {
        const created = await createAdminCourse(db, access.identity, requestId, record.course);
        return adminJsonResponse({ ok: true, ...created }, 201, requestId);
      }
      case "academy.course.update": {
        const courseId = typeof record.courseId === "string" ? record.courseId : "";
        await updateAdminCourse(db, access.identity, requestId, courseId, record.course);
        return adminJsonResponse({ ok: true }, 200, requestId);
      }
      case "academy.module.create": {
        const created = await createAdminCourseModule(db, access.identity, requestId, record.module);
        return adminJsonResponse({ ok: true, ...created }, 201, requestId);
      }
      case "academy.module.update": {
        const moduleId = typeof record.moduleId === "string" ? record.moduleId : "";
        await updateAdminCourseModule(db, access.identity, requestId, moduleId, record.module);
        return adminJsonResponse({ ok: true }, 200, requestId);
      }
      case "academy.lesson.create": {
        const created = await createAdminLesson(db, access.identity, requestId, record.lesson);
        return adminJsonResponse({ ok: true, ...created }, 201, requestId);
      }
      case "academy.lesson.update": {
        const lessonId = typeof record.lessonId === "string" ? record.lessonId : "";
        await updateAdminLesson(db, access.identity, requestId, lessonId, record.lesson);
        return adminJsonResponse({ ok: true }, 200, requestId);
      }
      case "model.set_status": {
        const modelId = typeof record.modelId === "string" ? record.modelId : "";
        const status = record.status;
        if (status !== "draft" && status !== "pending_review" && status !== "disabled") {
          return adminErrorResponse(400, "invalid_model_status", requestId);
        }
        await setAdminModelStatus(db, access.identity, requestId, modelId, status);
        return adminJsonResponse({ ok: true }, 200, requestId);
      }
      case "model.update": {
        const modelId = typeof record.modelId === "string" ? record.modelId : "";
        await updateAdminModel(db, access.identity, requestId, modelId, record.model);
        return adminJsonResponse({ ok: true }, 200, requestId);
      }
      case "model.delete_draft": {
        const modelId = typeof record.modelId === "string" ? record.modelId : "";
        await deleteAdminModelDraft(db, access.identity, requestId, modelId);
        return adminJsonResponse({ ok: true }, 200, requestId);
      }
      case "settings.save_quota": {
        await saveAdminSetting(db, access.identity, requestId, "guest_chat_quota", record.value);
        return adminJsonResponse({ ok: true, active: false }, 200, requestId);
      }
      case "settings.save_maintenance": {
        await saveAdminSetting(db, access.identity, requestId, "site_maintenance", record.value);
        return adminJsonResponse({ ok: true, active: false }, 200, requestId);
      }
      default:
        return adminErrorResponse(400, "unknown_admin_action", requestId);
    }
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "article_not_found" || code === "article_not_found_or_archived" ||
        code === "model_not_found" || code === "course_not_found" ||
        code === "module_not_found" || code === "lesson_not_found") {
      return adminErrorResponse(404, code, requestId);
    }
    if (code === "model_not_draft") {
      return adminErrorResponse(409, code, requestId);
    }
    if (code.startsWith("invalid_") || code.startsWith("too_many_")) {
      return adminErrorResponse(400, code, requestId);
    }
    if (code.startsWith("UNIQUE constraint failed")) {
      return adminErrorResponse(409, "resource_conflict", requestId);
    }
    return adminErrorResponse(500, "admin_operation_failed", requestId);
  }
}
