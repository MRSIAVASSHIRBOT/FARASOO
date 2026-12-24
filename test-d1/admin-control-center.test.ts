import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import type { AdminDatabase } from "../app/lib/admin-repository";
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
} from "../app/lib/admin-repository";
import { listPublishedArticles, getPublishedArticleBySlug } from "../app/lib/editorial-repository";
import { getPublishedLessonBySlug, listPublishedCourses } from "../app/lib/academy-repository";

const db = (env as unknown as { DB: AdminDatabase }).DB;
const actor = {
  email: "admin-control-test@example.test",
  subject: "admin-test-subject",
  issuer: "https://test.cloudflareaccess.com",
};
const requestId = "admin-test-request";

function articleInput(slug: string, title: string, status: "draft" | "review" | "published" = "published") {
  return {
    slug,
    title,
    excerpt: "خلاصهٔ آزمون پنل مدیریت",
    bodyMarkdown: "متن آزمایشی مقاله.\n\nبخش دوم.",
    telegramTeaser: "خلاصهٔ کوتاه آزمون",
    status,
    canonicalUrl: null,
    category: "آزمون پنل",
    sources: [{ label: "منبع آزمون", url: "https://example.test/source" }],
  };
}

describe("FARASOO admin control center on isolated D1", () => {
  it("creates, edits and archives editorial content with audit records", async () => {
    const suffix = crypto.randomUUID().slice(0, 8);
    const slug = "admin-test-" + suffix;
    const created = await createAdminArticle(db, actor, requestId, articleInput(slug, "مقالهٔ تازه"));
    const listed = await listAdminArticles(db, 100);
    const article = listed.find((item) => item.id === created.id);

    expect(article).toMatchObject({
      slug,
      title: "مقالهٔ تازه",
      status: "published",
      category: "آزمون پنل",
      sources: [{ label: "منبع آزمون", url: "https://example.test/source" }],
    });
    await expect(getPublishedArticleBySlug(db as never, slug)).resolves.toMatchObject({
      id: created.id,
      title: "مقالهٔ تازه",
    });

    await updateAdminArticle(
      db,
      actor,
      requestId,
      created.id,
      articleInput(slug, "عنوان ویرایش‌شده", "review"),
    );
    const edited = (await listAdminArticles(db, 100)).find((item) => item.id === created.id);
    expect(edited).toMatchObject({ title: "عنوان ویرایش‌شده", status: "review", revision: 2 });

    await archiveAdminArticle(db, actor, requestId, created.id);
    const archived = (await listAdminArticles(db, 100)).find((item) => item.id === created.id);
    expect(archived).toMatchObject({ status: "archived", revision: 3 });
    await expect(getPublishedArticleBySlug(db as never, slug)).resolves.toBeUndefined();

    const events = await db.prepare(
      "SELECT action FROM audit_events WHERE resource_type='article' AND resource_id=? ORDER BY created_at ASC",
    ).bind(created.id).all<{ action: string }>();
    expect(events.results.map((event) => event.action).sort()).toEqual([
      "article.archived", "article.created", "article.updated",
    ]);
  });

  it("creates model metadata only as a draft and records status transitions", async () => {
    const suffix = crypto.randomUUID().slice(0, 8);
    const modelId = "test-model-" + suffix;
    const providerId = "test-provider-" + suffix;
    await createAdminModelDraft(db, actor, requestId, {
      modelId,
      providerId,
      providerDisplayName: "Provider Test",
      providerFamily: "deepseek",
      providerModelId: "test-chat-model",
      displayName: "مدل آزمایشی",
      maxOutputTokens: 512,
      contextWindowTokens: 8192,
      guestMaxRequestsPerUtcDay: 15,
      guestMaxInputCharactersPerUtcDay: 8000,
      guestMaxOutputTokensPerUtcDay: 10000,
    });

    let model = (await listAdminModels(db)).find((item) => item.modelId === modelId);
    expect(model).toMatchObject({
      modelId,
      providerId,
      status: "draft",
      providerStatus: "draft",
      credentialState: "not_configured",
      guestMaxRequestsPerUtcDay: 15,
    });

    await setAdminModelStatus(db, actor, requestId, modelId, "pending_review");
    model = (await listAdminModels(db)).find((item) => item.modelId === modelId);
    expect(model?.status).toBe("pending_review");

    await setAdminModelStatus(db, actor, requestId, modelId, "disabled");
    model = (await listAdminModels(db)).find((item) => item.modelId === modelId);
    expect(model?.status).toBe("disabled");

    const events = await db.prepare(
      "SELECT action FROM audit_events WHERE resource_type='chat_model' AND resource_id=? ORDER BY created_at ASC",
    ).bind(modelId).all<{ action: string }>();
    expect(events.results.map((event) => event.action).sort()).toEqual([
      "chat_model.draft_created", "chat_model.status_changed", "chat_model.status_changed",
    ]);
  });

  it("saves bounded quota policy and records the administrative change", async () => {
    const policy = {
      maxRequestsPerUtcDay: 30,
      maxInputCharactersPerUtcDay: 12000,
      maxOutputTokensPerUtcDay: 4000,
    };
    await saveAdminSetting(db, actor, requestId, "guest_chat_quota", policy);
    const settings = await getAdminSettings(db);
    expect(settings.guestQuota).toEqual(policy);

    await expect(saveAdminSetting(db, actor, requestId, "guest_chat_quota", {
      ...policy,
      maxRequestsPerUtcDay: 0,
    })).rejects.toThrow(/invalid_maxRequestsPerUtcDay/);

    const events = await listAdminAuditEvents(db, 100);
    expect(events.some((event) =>
      event.action === "admin_setting.updated" &&
      event.resourceType === "admin_setting" &&
      event.resourceId === "guest_chat_quota",
    )).toBe(true);
  });

  it("rejects API credentials and unknown fields from model metadata input", async () => {
    const suffix = crypto.randomUUID().slice(0, 8);
    await expect(createAdminModelDraft(db, actor, requestId, {
      modelId: "no-key-" + suffix,
      providerId: "no-key-provider-" + suffix,
      providerDisplayName: "Provider",
      providerFamily: "deepseek",
      providerModelId: "model",
      displayName: "No key",
      maxOutputTokens: 512,
      contextWindowTokens: null,
      guestMaxRequestsPerUtcDay: 10,
      guestMaxInputCharactersPerUtcDay: 5000,
      guestMaxOutputTokensPerUtcDay: 1000,
      apiKey: "must-not-be-accepted",
    })).rejects.toThrow(/invalid_model_fields/);
  });

  it("edits model metadata without changing provider identity or family", async () => {
    const suffix = crypto.randomUUID().slice(0, 8);
    const modelId = "edit-model-" + suffix;
    const providerId = "edit-provider-" + suffix;
    await createAdminModelDraft(db, actor, requestId, {
      modelId,
      providerId,
      providerDisplayName: "Provider Before",
      providerFamily: "workers_ai",
      providerModelId: "provider-model-before",
      displayName: "مدل قبل",
      maxOutputTokens: 512,
      contextWindowTokens: 8192,
      guestMaxRequestsPerUtcDay: 10,
      guestMaxInputCharactersPerUtcDay: 5000,
      guestMaxOutputTokensPerUtcDay: 6000,
    });

    const siblingModelId = "edit-sibling-" + suffix;
    await createAdminModelDraft(db, actor, requestId, {
      modelId: siblingModelId,
      providerId,
      providerDisplayName: "Provider Before",
      providerFamily: "workers_ai",
      providerModelId: "provider-model-sibling",
      displayName: "مدل هم‌خانواده",
      maxOutputTokens: 256,
      contextWindowTokens: 4096,
      guestMaxRequestsPerUtcDay: 8,
      guestMaxInputCharactersPerUtcDay: 3000,
      guestMaxOutputTokensPerUtcDay: 4000,
    });
    await expect(createAdminModelDraft(db, actor, requestId, {
      modelId: "family-conflict-" + suffix,
      providerId,
      providerDisplayName: "Wrong Family",
      providerFamily: "deepseek",
      providerModelId: "family-conflict-model",
      displayName: "ناسازگار",
      maxOutputTokens: 256,
      contextWindowTokens: null,
      guestMaxRequestsPerUtcDay: 8,
      guestMaxInputCharactersPerUtcDay: 3000,
      guestMaxOutputTokensPerUtcDay: 4000,
    })).rejects.toThrow(/invalid_provider_family_mismatch/);

    await expect(updateAdminModel(db, actor, requestId, modelId, {
      modelId,
      providerId,
      providerDisplayName: "Provider After",
      providerFamily: "deepseek",
      providerModelId: "provider-model-after",
      displayName: "مدل بعد",
      maxOutputTokens: 768,
      contextWindowTokens: 16384,
      guestMaxRequestsPerUtcDay: 18,
      guestMaxInputCharactersPerUtcDay: 9000,
      guestMaxOutputTokensPerUtcDay: 12000,
    })).rejects.toThrow(/invalid_provider_family_change/);

    await updateAdminModel(db, actor, requestId, modelId, {
      modelId,
      providerId,
      providerDisplayName: "Provider After",
      providerFamily: "workers_ai",
      providerModelId: "provider-model-after",
      displayName: "مدل بعد",
      maxOutputTokens: 768,
      contextWindowTokens: 16384,
      guestMaxRequestsPerUtcDay: 18,
      guestMaxInputCharactersPerUtcDay: 9000,
      guestMaxOutputTokensPerUtcDay: 12000,
    });

    const modelsAfterEdit = await listAdminModels(db);
    const model = modelsAfterEdit.find((item) => item.modelId === modelId);
    const sibling = modelsAfterEdit.find((item) => item.modelId === siblingModelId);
    expect(sibling?.providerDisplayName).toBe("Provider After");
    expect(model).toMatchObject({
      modelId,
      providerId,
      providerDisplayName: "Provider After",
      providerFamily: "workers_ai",
      providerModelId: "provider-model-after",
      displayName: "مدل بعد",
      maxOutputTokens: 768,
      contextWindowTokens: 16384,
      guestMaxRequestsPerUtcDay: 18,
      status: "draft",
    });

    const events = await db.prepare(
      "SELECT action FROM audit_events WHERE resource_type='chat_model' AND resource_id=?",
    ).bind(modelId).all<{ action: string }>();
    expect(events.results.map((event) => event.action)).toContain("chat_model.updated");
  });

  it("permanently deletes only draft model metadata and retains an audit event", async () => {
    const suffix = crypto.randomUUID().slice(0, 8);
    const modelId = "delete-model-" + suffix;
    const providerId = "delete-provider-" + suffix;
    const input = {
      modelId,
      providerId,
      providerDisplayName: "Provider Delete Test",
      providerFamily: "deepseek" as const,
      providerModelId: "delete-test-model",
      displayName: "مدل برای حذف",
      maxOutputTokens: 256,
      contextWindowTokens: null,
      guestMaxRequestsPerUtcDay: 5,
      guestMaxInputCharactersPerUtcDay: 2000,
      guestMaxOutputTokensPerUtcDay: 1000,
    };
    await createAdminModelDraft(db, actor, requestId, input);
    await deleteAdminModelDraft(db, actor, requestId, modelId);
    expect((await listAdminModels(db)).some((item) => item.modelId === modelId)).toBe(false);

    const deletedEvent = await db.prepare(
      "SELECT action, metadata_json FROM audit_events WHERE resource_type='chat_model' AND resource_id=? " +
      "AND action='chat_model.draft_deleted' LIMIT 1",
    ).bind(modelId).first<{ action: string; metadata_json: string }>();
    expect(deletedEvent?.action).toBe("chat_model.draft_deleted");
    expect(JSON.parse(deletedEvent!.metadata_json)).toMatchObject({
      previous_status: "draft",
      permanent: true,
    });

    const protectedModelId = "keep-model-" + suffix;
    await createAdminModelDraft(db, actor, requestId, {
      ...input,
      modelId: protectedModelId,
      providerId: "keep-provider-" + suffix,
    });
    await setAdminModelStatus(db, actor, requestId, protectedModelId, "pending_review");
    await expect(deleteAdminModelDraft(db, actor, requestId, protectedModelId))
      .rejects.toThrow(/model_not_draft/);
    expect((await listAdminModels(db)).some((item) => item.modelId === protectedModelId)).toBe(true);
  });

  it("manages course, module and lesson content with guarded publication", async () => {
    const suffix = crypto.randomUUID().slice(0, 8);
    const courseSlug = "admin-academy-" + suffix;
    const lessonSlug = "first-managed-lesson-" + suffix;
    const created = await createAdminCourse(db, actor, requestId, {
      slug: courseSlug,
      title: "دورهٔ آزمایشی مدیریت آکادمی",
      summary: "خلاصهٔ دورهٔ تازه",
      level: "پایه",
      overview: "توضیح مسیر یادگیری",
      prerequisites: ["آشنایی با رایانه"],
      outcomes: ["ساخت یک پروژهٔ ساده"],
      status: "draft",
      sortOrder: 90000,
    });

    const module = await createAdminCourseModule(db, actor, requestId, {
      courseId: created.courseId,
      title: "ماژول نخست",
      outcome: "تکمیل هدف نخست",
      sortOrder: 10,
    });
    const lesson = await createAdminLesson(db, actor, requestId, {
      courseId: created.courseId,
      moduleId: module.moduleId,
      slug: lessonSlug,
      title: "درس آزمایشی",
      summary: "خلاصهٔ درس",
      bodyMarkdown: "## هدف درس\\n\\nاین متن برای آزمون انتشار است.",
      contentType: "article",
      sortOrder: 10,
      status: "draft",
    });

    await expect(updateAdminLesson(db, actor, requestId, lesson.lessonId, {
      courseId: created.courseId,
      moduleId: module.moduleId,
      slug: lessonSlug,
      title: "درس آزمایشی",
      summary: "خلاصهٔ درس",
      bodyMarkdown: "متن درس",
      contentType: "article",
      sortOrder: 10,
      status: "published",
    })).rejects.toThrow(/invalid_published_lesson_course/);

    await updateAdminCourse(db, actor, requestId, created.courseId, {
      slug: courseSlug,
      title: "دورهٔ آزمایشی ویرایش‌شده",
      summary: "خلاصهٔ ویرایش‌شده",
      level: "پایه تا میانی",
      overview: "توضیح کامل‌تر مسیر",
      prerequisites: ["آشنایی با رایانه", "آمادگی تمرین"],
      outcomes: ["ساخت یک پروژهٔ ساده", "مستندسازی نتیجه"],
      status: "published",
      sortOrder: 90000,
    });
    await updateAdminCourseModule(db, actor, requestId, module.moduleId, {
      courseId: created.courseId,
      title: "ماژول نخست ویرایش‌شده",
      outcome: "خروجی بازبینی‌شده",
      sortOrder: 20,
    });
    await updateAdminLesson(db, actor, requestId, lesson.lessonId, {
      courseId: created.courseId,
      moduleId: module.moduleId,
      slug: lessonSlug,
      title: "درس منتشرشده",
      summary: "درس بازبینی‌شده",
      bodyMarkdown: "## هدف درس\\n\\nاین متن کامل و قابل مشاهده است.",
      contentType: "article",
      sortOrder: 10,
      status: "published",
    });

    const publicLesson = await getPublishedLessonBySlug(db as never, courseSlug, lessonSlug);
    expect(publicLesson).toMatchObject({
      slug: lessonSlug,
      title: "درس منتشرشده",
      courseTitle: "دورهٔ آزمایشی ویرایش‌شده",
      moduleTitle: "ماژول نخست ویرایش‌شده",
    });
    expect(publicLesson?.paragraphs).toContain("این متن کامل و قابل مشاهده است.");

    const adminCourses = await listAdminAcademy(db);
    const adminCourse = adminCourses.find((item) => item.id === created.courseId);
    expect(adminCourse).toMatchObject({
      slug: courseSlug,
      title: "دورهٔ آزمایشی ویرایش‌شده",
      status: "published",
      prerequisites: ["آشنایی با رایانه", "آمادگی تمرین"],
      modules: [{ id: module.moduleId, title: "ماژول نخست ویرایش‌شده", sortOrder: 20 }],
    });
    expect(adminCourse?.lessons).toMatchObject([{
      id: lesson.lessonId,
      slug: lessonSlug,
      status: "published",
      bodyMarkdown: "## هدف درس\\n\\nاین متن کامل و قابل مشاهده است.",
    }]);
    expect((await listPublishedCourses(db as never)).some((course) => course.slug === courseSlug)).toBe(true);

    await updateAdminLesson(db, actor, requestId, lesson.lessonId, {
      courseId: created.courseId,
      moduleId: module.moduleId,
      slug: lessonSlug,
      title: "درس بایگانی‌شده",
      summary: "از دسترس عمومی خارج شد",
      bodyMarkdown: "متن حفظ‌شده برای امکان بازگردانی",
      contentType: "article",
      sortOrder: 10,
      status: "archived",
    });
    await expect(getPublishedLessonBySlug(db as never, courseSlug, lessonSlug)).resolves.toBeUndefined();

    await updateAdminCourse(db, actor, requestId, created.courseId, {
      slug: courseSlug,
      title: "دورهٔ آزمایشی ویرایش‌شده",
      summary: "خلاصهٔ ویرایش‌شده",
      level: "پایه تا میانی",
      overview: "توضیح کامل‌تر مسیر",
      prerequisites: ["آشنایی با رایانه", "آمادگی تمرین"],
      outcomes: ["ساخت یک پروژهٔ ساده", "مستندسازی نتیجه"],
      status: "archived",
      sortOrder: 90000,
    });
    expect((await listPublishedCourses(db as never)).some((course) => course.slug === courseSlug)).toBe(false);

    const events = await db.prepare(
      "SELECT action FROM audit_events WHERE resource_id IN (?, ?, ?) AND resource_type IN ('academy_course','academy_module','academy_lesson')",
    ).bind(created.courseId, module.moduleId, lesson.lessonId).all<{ action: string }>();
    expect(events.results.map((event) => event.action)).toEqual(expect.arrayContaining([
      "academy.course_created", "academy.course_updated", "academy.module_created",
      "academy.module_updated", "academy.lesson_created", "academy.lesson_updated",
    ]));
  });

  it("rejects publishing a lesson with an empty body or a module from another course", async () => {
    const suffix = crypto.randomUUID().slice(0, 8);
    const first = await createAdminCourse(db, actor, requestId, {
      slug: "admin-course-one-" + suffix,
      title: "دورهٔ اول آزمون",
      summary: "",
      level: "پایه",
      overview: "",
      prerequisites: [],
      outcomes: [],
      status: "published",
      sortOrder: 90001,
    });
    const second = await createAdminCourse(db, actor, requestId, {
      slug: "admin-course-two-" + suffix,
      title: "دورهٔ دوم آزمون",
      summary: "",
      level: "پایه",
      overview: "",
      prerequisites: [],
      outcomes: [],
      status: "published",
      sortOrder: 90002,
    });
    const module = await createAdminCourseModule(db, actor, requestId, {
      courseId: first.courseId,
      title: "ماژول",
      outcome: "",
      sortOrder: 10,
    });

    await expect(createAdminLesson(db, actor, requestId, {
      courseId: second.courseId,
      moduleId: module.moduleId,
      slug: "invalid-module-" + suffix,
      title: "درس نامعتبر",
      summary: "",
      bodyMarkdown: "متن درس",
      contentType: "article",
      sortOrder: 10,
      status: "draft",
    })).rejects.toThrow(/invalid_lesson_module/);

    await expect(createAdminLesson(db, actor, requestId, {
      courseId: first.courseId,
      moduleId: module.moduleId,
      slug: "empty-published-" + suffix,
      title: "درس بدون متن",
      summary: "",
      bodyMarkdown: "",
      contentType: "article",
      sortOrder: 10,
      status: "published",
    })).rejects.toThrow(/invalid_published_lesson_body/);
  });

  it("provides safe aggregate dashboard counts", async () => {
    const summary = await getAdminDashboardSummary(db);
    expect(summary.totalArticles).toBeGreaterThanOrEqual(summary.publishedArticles);
    expect(summary.totalArticles).toBeGreaterThanOrEqual(summary.archivedArticles);
    expect(summary.guestSessions).toBeGreaterThanOrEqual(0);
  });

  it("keeps the audit trail append-only", async () => {
    const event = await db.prepare(
      "SELECT id FROM audit_events WHERE actor_id=? ORDER BY created_at DESC LIMIT 1",
    ).bind(actor.email).first<{ id: string }>();
    expect(event).not.toBeNull();
    await expect(db.prepare("UPDATE audit_events SET action='tampered' WHERE id=?")
      .bind(event!.id).run()).rejects.toThrow();
    await expect(db.prepare("DELETE FROM audit_events WHERE id=?")
      .bind(event!.id).run()).rejects.toThrow();
  });
});
