import type { AdminIdentity } from "./admin-access";

export type AdminStatement = {
  bind(...values: (string | number | null)[]): AdminStatement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ success?: boolean; meta?: { changes?: number } }>;
};
export type AdminDatabase = {
  prepare(query: string): AdminStatement;
  batch(statements: AdminStatement[]): Promise<unknown[]>;
};
export type AdminArticleInput = {
  slug: string; title: string; excerpt: string; bodyMarkdown: string;
  telegramTeaser: string; status: "draft" | "review" | "published";
  canonicalUrl: string | null; category: string | null;
  sources: { label: string; url: string }[];
};
export type AdminQuotaPolicy = {
  maxRequestsPerUtcDay: number;
  maxInputCharactersPerUtcDay: number;
  maxOutputTokensPerUtcDay: number;
};
export type AdminMaintenanceSettings = { enabled: boolean; message: string };

function nowIso(): string { return new Date().toISOString(); }
function newId(): string { return crypto.randomUUID(); }
function text(value: unknown, field: string, max: number, allowEmpty = false): string {
  if (typeof value !== "string" || value.length > max || (!allowEmpty && !value.trim())) {
    throw new TypeError("invalid_" + field);
  }
  return value.trim();
}
function safeUrl(value: string): boolean {
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; }
  catch { return false; }
}

export function validateAdminArticleInput(value: unknown): AdminArticleInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("invalid_article");
  const row = value as Record<string, unknown>;
  const slug = text(row.slug, "slug", 120);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new TypeError("invalid_slug");
  const title = text(row.title, "title", 180);
  const excerpt = text(row.excerpt, "excerpt", 700);
  const bodyMarkdown = text(row.bodyMarkdown, "body", 60_000);
  const telegramTeaser = text(row.telegramTeaser, "telegram_teaser", 1_500, true);
  if (row.status !== "draft" && row.status !== "review" && row.status !== "published") {
    throw new TypeError("invalid_article_status");
  }
  const canonicalUrl = row.canonicalUrl == null || row.canonicalUrl === ""
    ? null : text(row.canonicalUrl, "canonical_url", 2_000);
  if (canonicalUrl && !safeUrl(canonicalUrl)) throw new TypeError("invalid_canonical_url");
  const category = row.category == null || row.category === "" ? null : text(row.category, "category", 80);
  if (row.sources !== undefined && !Array.isArray(row.sources)) throw new TypeError("invalid_sources");
  const rawSources = (row.sources ?? []) as unknown[];
  if (rawSources.length > 20) throw new RangeError("too_many_sources");
  const sources = rawSources.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new TypeError("invalid_source");
    const source = item as Record<string, unknown>;
    const label = text(source.label, "source_label", 160);
    const url = text(source.url, "source_url", 2_000);
    if (!safeUrl(url)) throw new TypeError("invalid_source_url");
    return { label, url };
  });
  return { slug, title, excerpt, bodyMarkdown, telegramTeaser, status: row.status, canonicalUrl, category, sources };
}

function audit(
  db: AdminDatabase, actor: AdminIdentity, requestId: string, action: string,
  type: string, resourceId: string, metadata: Record<string, string | number | boolean | null>,
): AdminStatement {
  return db.prepare(
    "INSERT INTO audit_events (id, actor_type, actor_id, action, resource_type, resource_id, request_id, metadata_json) " +
    "VALUES (?, 'user', ?, ?, ?, ?, ?, ?)",
  ).bind(newId(), actor.email, action, type, resourceId, requestId, JSON.stringify(metadata));
}
async function categoryTag(db: AdminDatabase, label: string | null): Promise<string | null> {
  if (!label) return null;
  const existing = await db.prepare("SELECT id FROM article_tags WHERE label = ? LIMIT 1")
    .bind(label).first<{ id: string }>();
  if (existing) return existing.id;
  const tagId = newId();
  await db.prepare("INSERT OR IGNORE INTO article_tags (id, slug, label) VALUES (?, ?, ?)")
    .bind(tagId, "category-" + tagId.slice(0, 8), label).run();
  const found = await db.prepare("SELECT id FROM article_tags WHERE label = ? LIMIT 1")
    .bind(label).first<{ id: string }>();
  if (!found) throw new Error("category_unavailable");
  return found.id;
}
function sourceInserts(db: AdminDatabase, articleId: string, sources: AdminArticleInput["sources"]): AdminStatement[] {
  return sources.map((source) => db.prepare(
    "INSERT INTO article_sources (id, article_id, label, url) VALUES (?, ?, ?, ?)",
  ).bind(newId(), articleId, source.label, source.url));
}

export async function listAdminArticles(db: AdminDatabase, limit = 50) {
  const count = Math.max(1, Math.min(100, Math.trunc(limit)));
  const rows = await db.prepare(
    "SELECT a.id, a.slug, a.title, a.excerpt, a.body_markdown, a.telegram_teaser, a.status, " +
    "a.published_at, a.canonical_url, a.revision_number, a.updated_at, " +
    "(SELECT t.label FROM article_tag_links l INNER JOIN article_tags t ON t.id=l.tag_id " +
    "WHERE l.article_id=a.id ORDER BY t.label LIMIT 1) AS category " +
    "FROM articles a ORDER BY a.updated_at DESC LIMIT ?",
  ).bind(count).all<Record<string, unknown>>();
  const ids = rows.results.map((row) => String(row.id));
  const sources = ids.length
    ? (await db.prepare(
        "SELECT id, article_id, label, url FROM article_sources WHERE article_id IN (" +
        ids.map(() => "?").join(",") + ") ORDER BY created_at ASC",
      ).bind(...ids).all<{ id: string; article_id: string; label: string; url: string }>()).results
    : [];
  return rows.results.map((row) => ({
    id: String(row.id), slug: String(row.slug), title: String(row.title),
    excerpt: String(row.excerpt), bodyMarkdown: String(row.body_markdown),
    telegramTeaser: String(row.telegram_teaser), status: String(row.status),
    publishedAt: row.published_at == null ? null : String(row.published_at),
    canonicalUrl: row.canonical_url == null ? null : String(row.canonical_url),
    revision: Number(row.revision_number), updatedAt: String(row.updated_at),
    category: row.category == null ? null : String(row.category),
    sources: sources.filter((source) => source.article_id === row.id)
      .map((source) => ({ label: source.label, url: source.url })),
  }));
}

export async function createAdminArticle(db: AdminDatabase, actor: AdminIdentity, requestId: string, value: unknown) {
  const input = validateAdminArticleInput(value);
  const articleId = newId();
  const now = nowIso();
  const tagId = await categoryTag(db, input.category);
  await db.batch([
    db.prepare(
      "INSERT INTO articles (id, slug, title, excerpt, body_markdown, telegram_teaser, status, published_at, " +
      "canonical_url, reviewed_at, revision_number, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)",
    ).bind(articleId, input.slug, input.title, input.excerpt, input.bodyMarkdown, input.telegramTeaser,
      input.status, input.status === "published" ? now : null, input.canonicalUrl,
      input.status === "published" ? now : null, now, now),
    ...sourceInserts(db, articleId, input.sources),
    ...(tagId ? [db.prepare("INSERT INTO article_tag_links (article_id, tag_id) VALUES (?, ?)").bind(articleId, tagId)] : []),
    audit(db, actor, requestId, "article.created", "article", articleId, {
      status: input.status, source_count: input.sources.length, category_set: Boolean(input.category),
    }),
  ]);
  return { id: articleId };
}

export async function updateAdminArticle(
  db: AdminDatabase, actor: AdminIdentity, requestId: string, articleId: string, value: unknown,
): Promise<void> {
  const input = validateAdminArticleInput(value);
  const current = await db.prepare("SELECT id, published_at FROM articles WHERE id = ? LIMIT 1")
    .bind(articleId).first<{ id: string; published_at: string | null }>();
  if (!current) throw new Error("article_not_found");
  const tagId = await categoryTag(db, input.category);
  const now = nowIso();
  await db.batch([
    db.prepare(
      "UPDATE articles SET slug=?, title=?, excerpt=?, body_markdown=?, telegram_teaser=?, status=?, " +
      "published_at=?, canonical_url=?, reviewed_at=?, archived_at=NULL, revision_number=revision_number+1, updated_at=? WHERE id=?",
    ).bind(input.slug, input.title, input.excerpt, input.bodyMarkdown, input.telegramTeaser, input.status,
      input.status === "published" ? (current.published_at ?? now) : current.published_at,
      input.canonicalUrl, input.status === "published" ? now : null, now, articleId),
    db.prepare("DELETE FROM article_sources WHERE article_id = ?").bind(articleId),
    ...sourceInserts(db, articleId, input.sources),
    db.prepare("DELETE FROM article_tag_links WHERE article_id = ?").bind(articleId),
    ...(tagId ? [db.prepare("INSERT INTO article_tag_links (article_id, tag_id) VALUES (?, ?)").bind(articleId, tagId)] : []),
    audit(db, actor, requestId, "article.updated", "article", articleId, {
      status: input.status, source_count: input.sources.length, category_set: Boolean(input.category),
    }),
  ]);
}

export async function archiveAdminArticle(
  db: AdminDatabase, actor: AdminIdentity, requestId: string, articleId: string,
): Promise<void> {
  const current = await db.prepare(
    "SELECT revision_number, status FROM articles WHERE id=? LIMIT 1",
  ).bind(articleId).first<{ revision_number: number; status: string }>();
  if (!current || current.status === "archived") throw new Error("article_not_found_or_archived");

  const now = nowIso();
  const nextRevision = current.revision_number + 1;
  await db.batch([
    db.prepare(
      "UPDATE articles SET status='archived', archived_at=?, revision_number=?, updated_at=? " +
      "WHERE id=? AND status<>'archived' AND revision_number=?",
    ).bind(now, nextRevision, now, articleId, current.revision_number),
    db.prepare(
      "INSERT INTO audit_events (id, actor_type, actor_id, action, resource_type, resource_id, request_id, metadata_json) " +
      "SELECT ?, 'user', ?, 'article.archived', 'article', ?, ?, ? WHERE changes()=1",
    ).bind(newId(), actor.email, articleId, requestId, JSON.stringify({ reversible: true })),
  ]);
  const archived = await db.prepare(
    "SELECT id FROM articles WHERE id=? AND status='archived' AND revision_number=? AND updated_at=? LIMIT 1",
  ).bind(articleId, nextRevision, now).first<{ id: string }>();
  if (!archived) throw new Error("article_not_found_or_archived");
}

export async function getAdminDashboardSummary(db: AdminDatabase) {
  const [articles, models, guests] = await Promise.all([
    db.prepare(
      "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status='published' THEN 1 ELSE 0 END),0) AS published, " +
      "COALESCE(SUM(CASE WHEN status='draft' THEN 1 ELSE 0 END),0) AS drafts, " +
      "COALESCE(SUM(CASE WHEN status='review' THEN 1 ELSE 0 END),0) AS review, " +
      "COALESCE(SUM(CASE WHEN status='archived' THEN 1 ELSE 0 END),0) AS archived FROM articles",
    ).first<{ total: number; published: number; drafts: number; review: number; archived: number }>(),
    db.prepare("SELECT COUNT(*) AS total FROM chat_admin_models WHERE status <> 'disabled'").first<{ total: number }>(),
    db.prepare("SELECT COUNT(*) AS total FROM chat_guest_sessions WHERE revoked_at IS NULL AND expires_at > CURRENT_TIMESTAMP").first<{ total: number }>(),
  ]);
  return {
    totalArticles: articles?.total ?? 0, publishedArticles: articles?.published ?? 0,
    draftArticles: articles?.drafts ?? 0, reviewArticles: articles?.review ?? 0,
    archivedArticles: articles?.archived ?? 0, modelDrafts: models?.total ?? 0,
    guestSessions: guests?.total ?? 0,
  };
}

export async function listAdminModels(db: AdminDatabase) {
  const result = await db.prepare(
    "SELECT m.model_id, m.provider_id, p.display_name AS provider_display_name, p.provider_family, " +
    "p.status AS provider_status, p.credential_state, m.provider_model_id, m.display_name, " +
    "m.max_output_tokens, m.context_window_tokens, m.guest_max_requests_per_utc_day, " +
    "m.guest_max_input_characters_per_utc_day, m.guest_max_output_tokens_per_utc_day, m.status, m.updated_at " +
    "FROM chat_admin_models m INNER JOIN chat_admin_providers p ON p.provider_id=m.provider_id " +
    "ORDER BY m.updated_at DESC LIMIT 100",
  ).all<Record<string, unknown>>();
  return result.results.map((row) => ({
    modelId: String(row.model_id), providerId: String(row.provider_id),
    providerDisplayName: String(row.provider_display_name),
    providerFamily: String(row.provider_family), providerStatus: String(row.provider_status),
    credentialState: String(row.credential_state), providerModelId: String(row.provider_model_id),
    displayName: String(row.display_name), maxOutputTokens: Number(row.max_output_tokens),
    contextWindowTokens: row.context_window_tokens == null ? null : Number(row.context_window_tokens),
    guestMaxRequestsPerUtcDay: Number(row.guest_max_requests_per_utc_day),
    guestMaxInputCharactersPerUtcDay: Number(row.guest_max_input_characters_per_utc_day),
    guestMaxOutputTokensPerUtcDay: Number(row.guest_max_output_tokens_per_utc_day),
    status: String(row.status), updatedAt: String(row.updated_at),
  }));
}

type AdminModelInput = {
  modelId: string;
  providerId: string;
  providerDisplayName: string;
  providerFamily: "deepseek" | "workers_ai" | "openai_compatible";
  providerModelId: string;
  displayName: string;
  maxOutputTokens: number;
  contextWindowTokens: number | null;
  guestMaxRequestsPerUtcDay: number;
  guestMaxInputCharactersPerUtcDay: number;
  guestMaxOutputTokensPerUtcDay: number;
};

function validateAdminModelInput(value: unknown): AdminModelInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("invalid_model");
  const row = value as Record<string, unknown>;
  const allowedFields = new Set([
    "modelId", "providerId", "providerDisplayName", "providerFamily",
    "providerModelId", "displayName", "maxOutputTokens", "contextWindowTokens",
    "guestMaxRequestsPerUtcDay", "guestMaxInputCharactersPerUtcDay",
    "guestMaxOutputTokensPerUtcDay",
  ]);
  if (Object.keys(row).some((key) => !allowedFields.has(key))) {
    throw new TypeError("invalid_model_fields");
  }

  const modelId = text(row.modelId, "model_id", 64);
  const providerId = text(row.providerId, "provider_id", 64);
  if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(modelId) || !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(providerId)) {
    throw new TypeError("invalid_model_identifier");
  }
  const family = row.providerFamily;
  if (family !== "deepseek" && family !== "workers_ai" && family !== "openai_compatible") {
    throw new TypeError("invalid_provider_family");
  }
  const integer = (name: string, min: number, max: number) => {
    const value = Number(row[name]);
    if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError("invalid_" + name);
    return value;
  };

  return {
    modelId,
    providerId,
    providerDisplayName: text(row.providerDisplayName, "provider_name", 100),
    providerFamily: family,
    providerModelId: text(row.providerModelId, "provider_model_id", 128),
    displayName: text(row.displayName, "model_name", 120),
    maxOutputTokens: integer("maxOutputTokens", 1, 2048),
    contextWindowTokens: row.contextWindowTokens == null || row.contextWindowTokens === ""
      ? null : integer("contextWindowTokens", 1, 1_000_000),
    guestMaxRequestsPerUtcDay: integer("guestMaxRequestsPerUtcDay", 1, 10_000),
    guestMaxInputCharactersPerUtcDay: integer("guestMaxInputCharactersPerUtcDay", 1, 1_000_000),
    guestMaxOutputTokensPerUtcDay: integer("guestMaxOutputTokensPerUtcDay", 1, 1_000_000),
  };
}

export async function createAdminModelDraft(
  db: AdminDatabase, actor: AdminIdentity, requestId: string, value: unknown,
) {
  const input = validateAdminModelInput(value);
  const existingProvider = await db.prepare(
    "SELECT provider_family FROM chat_admin_providers WHERE provider_id=? LIMIT 1",
  ).bind(input.providerId).first<{ provider_family: string }>();
  if (existingProvider && existingProvider.provider_family !== input.providerFamily) {
    throw new TypeError("invalid_provider_family_mismatch");
  }

  const now = nowIso();
  await db.batch([
    db.prepare(
      "INSERT INTO chat_admin_providers (provider_id, display_name, provider_family, status, credential_state, created_by, created_at, updated_at) " +
      "VALUES (?, ?, ?, 'draft', 'not_configured', ?, ?, ?) " +
      "ON CONFLICT(provider_id) DO UPDATE SET display_name=excluded.display_name, updated_at=excluded.updated_at " +
      "WHERE chat_admin_providers.provider_family=excluded.provider_family",
    ).bind(input.providerId, input.providerDisplayName, input.providerFamily, actor.email, now, now),
    db.prepare(
      "INSERT INTO chat_admin_models (model_id, provider_id, provider_model_id, display_name, max_output_tokens, context_window_tokens, " +
      "guest_max_requests_per_utc_day, guest_max_input_characters_per_utc_day, guest_max_output_tokens_per_utc_day, status, created_by, created_at, updated_at) " +
      "SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ? " +
      "WHERE EXISTS (SELECT 1 FROM chat_admin_providers WHERE provider_id=? AND provider_family=?)",
    ).bind(input.modelId, input.providerId, input.providerModelId, input.displayName,
      input.maxOutputTokens, input.contextWindowTokens, input.guestMaxRequestsPerUtcDay,
      input.guestMaxInputCharactersPerUtcDay, input.guestMaxOutputTokensPerUtcDay,
      actor.email, now, now, input.providerId, input.providerFamily),
    db.prepare(
      "INSERT INTO audit_events (id, actor_type, actor_id, action, resource_type, resource_id, request_id, metadata_json) " +
      "SELECT ?, 'user', ?, 'chat_model.draft_created', 'chat_model', ?, ?, ? WHERE changes()=1",
    ).bind(newId(), actor.email, input.modelId, requestId, JSON.stringify({
      provider_id: input.providerId, status: "draft",
    })),
  ]);

  const created = await db.prepare(
    "SELECT model_id FROM chat_admin_models WHERE model_id=? LIMIT 1",
  ).bind(input.modelId).first<{ model_id: string }>();
  if (!created) throw new TypeError("invalid_provider_family_mismatch");
  return { modelId: input.modelId };
}

export async function updateAdminModel(
  db: AdminDatabase, actor: AdminIdentity, requestId: string,
  modelId: string, value: unknown,
): Promise<void> {
  if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(modelId)) throw new TypeError("invalid_model_id");
  const input = validateAdminModelInput(value);
  if (input.modelId !== modelId) throw new TypeError("invalid_model_identity");

  const current = await db.prepare(
    "SELECT m.provider_id, p.provider_family FROM chat_admin_models m " +
    "INNER JOIN chat_admin_providers p ON p.provider_id=m.provider_id WHERE m.model_id=? LIMIT 1",
  ).bind(modelId).first<{ provider_id: string; provider_family: string }>();
  if (!current) throw new Error("model_not_found");
  if (input.providerId !== current.provider_id) throw new TypeError("invalid_model_provider_change");
  if (input.providerFamily !== current.provider_family) throw new TypeError("invalid_provider_family_change");

  const now = nowIso();
  await db.batch([
    db.prepare(
      "UPDATE chat_admin_models SET provider_model_id=?, display_name=?, max_output_tokens=?, " +
      "context_window_tokens=?, guest_max_requests_per_utc_day=?, guest_max_input_characters_per_utc_day=?, " +
      "guest_max_output_tokens_per_utc_day=?, updated_at=? WHERE model_id=? AND provider_id=?",
    ).bind(input.providerModelId, input.displayName, input.maxOutputTokens, input.contextWindowTokens,
      input.guestMaxRequestsPerUtcDay, input.guestMaxInputCharactersPerUtcDay,
      input.guestMaxOutputTokensPerUtcDay, now, modelId, current.provider_id),
    db.prepare(
      "INSERT INTO audit_events (id, actor_type, actor_id, action, resource_type, resource_id, request_id, metadata_json) " +
      "SELECT ?, 'user', ?, 'chat_model.updated', 'chat_model', ?, ?, ? WHERE changes()=1",
    ).bind(newId(), actor.email, modelId, requestId, JSON.stringify({
      provider_id: current.provider_id, provider_name_updated: true,
    })),
    db.prepare(
      "UPDATE chat_admin_providers SET display_name=?, updated_at=? WHERE provider_id=? " +
      "AND EXISTS (SELECT 1 FROM chat_admin_models WHERE model_id=? AND provider_id=?)",
    ).bind(input.providerDisplayName, now, current.provider_id, modelId, current.provider_id),
  ]);

  const updated = await db.prepare(
    "SELECT model_id FROM chat_admin_models WHERE model_id=? AND updated_at=? LIMIT 1",
  ).bind(modelId, now).first<{ model_id: string }>();
  if (!updated) throw new Error("model_not_found");
}

export async function deleteAdminModelDraft(
  db: AdminDatabase, actor: AdminIdentity, requestId: string, modelId: string,
): Promise<void> {
  if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(modelId)) throw new TypeError("invalid_model_id");
  const current = await db.prepare(
    "SELECT status FROM chat_admin_models WHERE model_id=? LIMIT 1",
  ).bind(modelId).first<{ status: string }>();
  if (!current) throw new Error("model_not_found");
  if (current.status !== "draft") throw new Error("model_not_draft");

  await db.batch([
    db.prepare("DELETE FROM chat_admin_models WHERE model_id=? AND status='draft'").bind(modelId),
    db.prepare(
      "INSERT INTO audit_events (id, actor_type, actor_id, action, resource_type, resource_id, request_id, metadata_json) " +
      "SELECT ?, 'user', ?, 'chat_model.draft_deleted', 'chat_model', ?, ?, ? WHERE changes()=1",
    ).bind(newId(), actor.email, modelId, requestId, JSON.stringify({
      previous_status: "draft", permanent: true,
    })),
  ]);

  const remaining = await db.prepare(
    "SELECT model_id FROM chat_admin_models WHERE model_id=? LIMIT 1",
  ).bind(modelId).first<{ model_id: string }>();
  if (remaining) throw new Error("model_not_draft");
}

export async function setAdminModelStatus(
  db: AdminDatabase, actor: AdminIdentity, requestId: string,
  modelId: string, status: "draft" | "pending_review" | "disabled",
): Promise<void> {
  if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(modelId)) throw new TypeError("invalid_model_id");
  const now = nowIso();
  await db.batch([
    db.prepare(
      "UPDATE chat_admin_models SET status=?, updated_at=? WHERE model_id=?",
    ).bind(status, now, modelId),
    db.prepare(
      "INSERT INTO audit_events (id, actor_type, actor_id, action, resource_type, resource_id, request_id, metadata_json) " +
      "SELECT ?, 'user', ?, 'chat_model.status_changed', 'chat_model', ?, ?, ? WHERE changes()=1",
    ).bind(newId(), actor.email, modelId, requestId, JSON.stringify({ status })),
  ]);
  const model = await db.prepare(
    "SELECT model_id FROM chat_admin_models WHERE model_id=? LIMIT 1",
  ).bind(modelId).first<{ model_id: string }>();
  if (!model) throw new Error("model_not_found");
}


export type AdminCourseInput = {
  slug: string;
  title: string;
  summary: string;
  level: string;
  overview: string;
  prerequisites: string[];
  outcomes: string[];
  status: "draft" | "published" | "archived";
  sortOrder: number;
};

export type AdminModuleInput = {
  courseId: string;
  title: string;
  outcome: string;
  sortOrder: number;
};

export type AdminLessonInput = {
  courseId: string;
  moduleId: string;
  slug: string;
  title: string;
  summary: string;
  bodyMarkdown: string;
  contentType: "article" | "video" | "exercise" | "project";
  sortOrder: number;
  status: "draft" | "published" | "archived";
};

function boundedStringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.length > 30) throw new TypeError("invalid_" + field);
  const items = value.map((item) => text(item, field + "_item", 240));
  if (new Set(items).size !== items.length) throw new TypeError("duplicate_" + field);
  return items;
}

function integerValue(value: unknown, field: string, min: number, max: number): number {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < min || number > max) {
    throw new RangeError("invalid_" + field);
  }
  return number;
}

function validateAdminCourseInput(value: unknown): AdminCourseInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("invalid_course");
  const row = value as Record<string, unknown>;
  const allowed = new Set([
    "slug", "title", "summary", "level", "overview",
    "prerequisites", "outcomes", "status", "sortOrder",
  ]);
  if (Object.keys(row).some((key) => !allowed.has(key))) throw new TypeError("invalid_course_fields");

  const slug = text(row.slug, "course_slug", 100);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new TypeError("invalid_course_slug");
  if (row.status !== "draft" && row.status !== "published" && row.status !== "archived") {
    throw new TypeError("invalid_course_status");
  }
  return {
    slug,
    title: text(row.title, "course_title", 180),
    summary: text(row.summary, "course_summary", 700, true),
    level: text(row.level, "course_level", 80),
    overview: text(row.overview, "course_overview", 12_000, true),
    prerequisites: boundedStringArray(row.prerequisites, "prerequisites"),
    outcomes: boundedStringArray(row.outcomes, "outcomes"),
    status: row.status,
    sortOrder: integerValue(row.sortOrder, "course_sort_order", 0, 100_000),
  };
}

function validateAdminModuleInput(value: unknown): AdminModuleInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("invalid_module");
  const row = value as Record<string, unknown>;
  const allowed = new Set(["courseId", "title", "outcome", "sortOrder"]);
  if (Object.keys(row).some((key) => !allowed.has(key))) throw new TypeError("invalid_module_fields");
  return {
    courseId: text(row.courseId, "module_course_id", 64),
    title: text(row.title, "module_title", 160),
    outcome: text(row.outcome, "module_outcome", 500, true),
    sortOrder: integerValue(row.sortOrder, "module_sort_order", 0, 100_000),
  };
}

function validateAdminLessonInput(value: unknown): AdminLessonInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("invalid_lesson");
  const row = value as Record<string, unknown>;
  const allowed = new Set([
    "courseId", "moduleId", "slug", "title", "summary", "bodyMarkdown",
    "contentType", "sortOrder", "status",
  ]);
  if (Object.keys(row).some((key) => !allowed.has(key))) throw new TypeError("invalid_lesson_fields");
  const slug = text(row.slug, "lesson_slug", 120);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new TypeError("invalid_lesson_slug");
  if (row.contentType !== "article" && row.contentType !== "video" &&
      row.contentType !== "exercise" && row.contentType !== "project") {
    throw new TypeError("invalid_lesson_content_type");
  }
  if (row.status !== "draft" && row.status !== "published" && row.status !== "archived") {
    throw new TypeError("invalid_lesson_status");
  }
  return {
    courseId: text(row.courseId, "lesson_course_id", 64),
    moduleId: text(row.moduleId, "lesson_module_id", 64),
    slug,
    title: text(row.title, "lesson_title", 180),
    summary: text(row.summary, "lesson_summary", 700, true),
    bodyMarkdown: text(row.bodyMarkdown, "lesson_body", 60_000, true),
    contentType: row.contentType,
    sortOrder: integerValue(row.sortOrder, "lesson_sort_order", 0, 100_000),
    status: row.status,
  };
}

export async function listAdminAcademy(db: AdminDatabase) {
  const courses = await db.prepare(
    "SELECT id, slug, title, summary, level, status, sort_order, overview, prerequisites_json, outcomes_json, updated_at " +
    "FROM courses ORDER BY sort_order ASC, title ASC LIMIT 100",
  ).all<Record<string, unknown>>();
  const courseIds = courses.results.map((row) => String(row.id));
  if (courseIds.length === 0) return [];

  const placeholders = courseIds.map(() => "?").join(",");
  const [modules, lessons] = await Promise.all([
    db.prepare(
      "SELECT id, course_id, title, outcome, sort_order, updated_at FROM course_modules " +
      "WHERE course_id IN (" + placeholders + ") ORDER BY course_id, sort_order, title",
    ).bind(...courseIds).all<Record<string, unknown>>(),
    db.prepare(
      "SELECT id, course_id, module_id, slug, title, summary, body_markdown, content_type, sort_order, status, updated_at " +
      "FROM lessons WHERE course_id IN (" + placeholders + ") ORDER BY course_id, sort_order, title",
    ).bind(...courseIds).all<Record<string, unknown>>(),
  ]);

  const safeArray = (raw: unknown): string[] => {
    try {
      const parsed: unknown = JSON.parse(String(raw ?? "[]"));
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
    } catch { return []; }
  };

  return courses.results.map((course) => {
    const id = String(course.id);
    const courseModules = modules.results
      .filter((module) => module.course_id === id)
      .map((module) => ({
        id: String(module.id),
        title: String(module.title),
        outcome: String(module.outcome),
        sortOrder: Number(module.sort_order),
        updatedAt: String(module.updated_at),
      }));
    const courseLessons = lessons.results
      .filter((lesson) => lesson.course_id === id)
      .map((lesson) => ({
        id: String(lesson.id),
        moduleId: lesson.module_id == null ? null : String(lesson.module_id),
        slug: String(lesson.slug),
        title: String(lesson.title),
        summary: String(lesson.summary),
        bodyMarkdown: String(lesson.body_markdown),
        contentType: String(lesson.content_type),
        sortOrder: Number(lesson.sort_order),
        status: String(lesson.status),
        updatedAt: String(lesson.updated_at),
      }));
    return {
      id,
      slug: String(course.slug),
      title: String(course.title),
      summary: String(course.summary),
      level: String(course.level),
      status: String(course.status),
      sortOrder: Number(course.sort_order),
      overview: String(course.overview),
      prerequisites: safeArray(course.prerequisites_json),
      outcomes: safeArray(course.outcomes_json),
      updatedAt: String(course.updated_at),
      modules: courseModules,
      lessons: courseLessons,
    };
  });
}

export async function createAdminCourse(
  db: AdminDatabase, actor: AdminIdentity, requestId: string, value: unknown,
) {
  const input = validateAdminCourseInput(value);
  const id = newId();
  const now = nowIso();
  await db.batch([
    db.prepare(
      "INSERT INTO courses (id, slug, title, summary, level, status, sort_order, overview, prerequisites_json, outcomes_json, created_at, updated_at) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(id, input.slug, input.title, input.summary, input.level, input.status, input.sortOrder,
      input.overview, JSON.stringify(input.prerequisites), JSON.stringify(input.outcomes), now, now),
    audit(db, actor, requestId, "academy.course_created", "academy_course", id, {
      status: input.status, slug: input.slug,
    }),
  ]);
  return { courseId: id };
}

export async function updateAdminCourse(
  db: AdminDatabase, actor: AdminIdentity, requestId: string, courseId: string, value: unknown,
): Promise<void> {
  const input = validateAdminCourseInput(value);
  const current = await db.prepare("SELECT id FROM courses WHERE id=? LIMIT 1")
    .bind(courseId).first<{ id: string }>();
  if (!current) throw new Error("course_not_found");

  const now = nowIso();
  await db.batch([
    db.prepare(
      "UPDATE courses SET slug=?, title=?, summary=?, level=?, status=?, sort_order=?, overview=?, " +
      "prerequisites_json=?, outcomes_json=?, updated_at=? WHERE id=?",
    ).bind(input.slug, input.title, input.summary, input.level, input.status, input.sortOrder,
      input.overview, JSON.stringify(input.prerequisites), JSON.stringify(input.outcomes), now, courseId),
    audit(db, actor, requestId, "academy.course_updated", "academy_course", courseId, {
      status: input.status, slug: input.slug,
    }),
  ]);
}

export async function createAdminCourseModule(
  db: AdminDatabase, actor: AdminIdentity, requestId: string, value: unknown,
) {
  const input = validateAdminModuleInput(value);
  const course = await db.prepare("SELECT id FROM courses WHERE id=? LIMIT 1")
    .bind(input.courseId).first<{ id: string }>();
  if (!course) throw new Error("course_not_found");
  const moduleId = newId();
  const now = nowIso();
  await db.batch([
    db.prepare(
      "INSERT INTO course_modules (id, course_id, title, outcome, sort_order, created_at, updated_at) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).bind(moduleId, input.courseId, input.title, input.outcome, input.sortOrder, now, now),
    audit(db, actor, requestId, "academy.module_created", "academy_module", moduleId, {
      course_id: input.courseId, sort_order: input.sortOrder,
    }),
  ]);
  return { moduleId };
}

export async function updateAdminCourseModule(
  db: AdminDatabase, actor: AdminIdentity, requestId: string, moduleId: string, value: unknown,
): Promise<void> {
  const input = validateAdminModuleInput(value);
  const current = await db.prepare("SELECT id, course_id FROM course_modules WHERE id=? LIMIT 1")
    .bind(moduleId).first<{ id: string; course_id: string }>();
  if (!current) throw new Error("module_not_found");
  if (current.course_id !== input.courseId) throw new TypeError("invalid_module_course_change");
  const now = nowIso();
  await db.batch([
    db.prepare(
      "UPDATE course_modules SET title=?, outcome=?, sort_order=?, updated_at=? WHERE id=? AND course_id=?",
    ).bind(input.title, input.outcome, input.sortOrder, now, moduleId, input.courseId),
    audit(db, actor, requestId, "academy.module_updated", "academy_module", moduleId, {
      course_id: input.courseId, sort_order: input.sortOrder,
    }),
  ]);
}

async function assertLessonPublishable(db: AdminDatabase, input: AdminLessonInput): Promise<void> {
  if (input.status !== "published") return;
  if (!input.bodyMarkdown.trim()) throw new TypeError("invalid_published_lesson_body");
  const course = await db.prepare("SELECT status FROM courses WHERE id=? LIMIT 1")
    .bind(input.courseId).first<{ status: string }>();
  if (!course) throw new Error("course_not_found");
  if (course.status !== "published") throw new TypeError("invalid_published_lesson_course");
}

async function assertLessonModule(db: AdminDatabase, input: AdminLessonInput): Promise<void> {
  const module = await db.prepare(
    "SELECT id FROM course_modules WHERE id=? AND course_id=? LIMIT 1",
  ).bind(input.moduleId, input.courseId).first<{ id: string }>();
  if (!module) throw new TypeError("invalid_lesson_module");
}

export async function createAdminLesson(
  db: AdminDatabase, actor: AdminIdentity, requestId: string, value: unknown,
) {
  const input = validateAdminLessonInput(value);
  await assertLessonModule(db, input);
  await assertLessonPublishable(db, input);
  const id = newId();
  const now = nowIso();
  await db.batch([
    db.prepare(
      "INSERT INTO lessons (id, course_id, module_id, slug, title, summary, body_markdown, content_type, sort_order, status, created_at, updated_at) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(id, input.courseId, input.moduleId, input.slug, input.title, input.summary,
      input.bodyMarkdown, input.contentType, input.sortOrder, input.status, now, now),
    audit(db, actor, requestId, "academy.lesson_created", "academy_lesson", id, {
      course_id: input.courseId, module_id: input.moduleId, status: input.status,
    }),
  ]);
  return { lessonId: id };
}

export async function updateAdminLesson(
  db: AdminDatabase, actor: AdminIdentity, requestId: string, lessonId: string, value: unknown,
): Promise<void> {
  const input = validateAdminLessonInput(value);
  const current = await db.prepare("SELECT id, course_id FROM lessons WHERE id=? LIMIT 1")
    .bind(lessonId).first<{ id: string; course_id: string }>();
  if (!current) throw new Error("lesson_not_found");
  if (current.course_id !== input.courseId) throw new TypeError("invalid_lesson_course_change");
  await assertLessonModule(db, input);
  await assertLessonPublishable(db, input);
  const now = nowIso();
  await db.batch([
    db.prepare(
      "UPDATE lessons SET module_id=?, slug=?, title=?, summary=?, body_markdown=?, content_type=?, " +
      "sort_order=?, status=?, updated_at=? WHERE id=? AND course_id=?",
    ).bind(input.moduleId, input.slug, input.title, input.summary, input.bodyMarkdown,
      input.contentType, input.sortOrder, input.status, now, lessonId, input.courseId),
    audit(db, actor, requestId, "academy.lesson_updated", "academy_lesson", lessonId, {
      course_id: input.courseId, module_id: input.moduleId, status: input.status,
    }),
  ]);
}

const DEFAULT_QUOTA = { maxRequestsPerUtcDay: 20, maxInputCharactersPerUtcDay: 10_000, maxOutputTokensPerUtcDay: 2_048 };
const DEFAULT_MAINTENANCE = { enabled: false, message: "فراسو موقتاً در حال به‌روزرسانی است." };

export async function getAdminSettings(db: AdminDatabase) {
  const result = await db.prepare(
    "SELECT setting_key, value_json FROM admin_settings WHERE setting_key IN ('guest_chat_quota','site_maintenance')",
  ).all<{ setting_key: string; value_json: string }>();
  const values = new Map(result.results.map((row) => [row.setting_key, JSON.parse(row.value_json) as Record<string, unknown>]));
  const quota = values.get("guest_chat_quota");
  const maintenance = values.get("site_maintenance");
  return {
    guestQuota: {
      maxRequestsPerUtcDay: Number(quota?.maxRequestsPerUtcDay ?? DEFAULT_QUOTA.maxRequestsPerUtcDay),
      maxInputCharactersPerUtcDay: Number(quota?.maxInputCharactersPerUtcDay ?? DEFAULT_QUOTA.maxInputCharactersPerUtcDay),
      maxOutputTokensPerUtcDay: Number(quota?.maxOutputTokensPerUtcDay ?? DEFAULT_QUOTA.maxOutputTokensPerUtcDay),
    },
    maintenance: {
      enabled: maintenance?.enabled === true,
      message: typeof maintenance?.message === "string" ? maintenance.message : DEFAULT_MAINTENANCE.message,
    },
  };
}

export async function saveAdminSetting(
  db: AdminDatabase, actor: AdminIdentity, requestId: string,
  key: "guest_chat_quota" | "site_maintenance", value: unknown,
): Promise<void> {
  let safeValue: Record<string, number | boolean | string>;
  if (key === "guest_chat_quota") {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("invalid_guest_quota");
    const row = value as Record<string, unknown>;
    const fields = [
      ["maxRequestsPerUtcDay", 1, 10_000],
      ["maxInputCharactersPerUtcDay", 1, 1_000_000],
      ["maxOutputTokensPerUtcDay", 1, 1_000_000],
    ] as const;
    safeValue = {};
    for (const [field, min, max] of fields) {
      const fieldValue = Number(row[field]);
      if (!Number.isSafeInteger(fieldValue) || fieldValue < min || fieldValue > max) {
        throw new RangeError("invalid_" + field);
      }
      safeValue[field] = fieldValue;
    }
  } else {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("invalid_maintenance");
    const row = value as Record<string, unknown>;
    if (typeof row.enabled !== "boolean") throw new TypeError("invalid_maintenance_flag");
    safeValue = { enabled: row.enabled, message: text(row.message, "maintenance_message", 240, true) };
  }
  await db.batch([
    db.prepare(
      "INSERT INTO admin_settings (setting_key, value_json, updated_by, updated_at) VALUES (?, ?, ?, ?) " +
      "ON CONFLICT(setting_key) DO UPDATE SET value_json=excluded.value_json, updated_by=excluded.updated_by, updated_at=excluded.updated_at",
    ).bind(key, JSON.stringify(safeValue), actor.email, nowIso()),
    audit(db, actor, requestId, "admin_setting.updated", "admin_setting", key, { setting_key: key }),
  ]);
}

export async function listAdminAuditEvents(db: AdminDatabase, limit = 40) {
  const count = Math.max(1, Math.min(100, Math.trunc(limit)));
  const result = await db.prepare(
    "SELECT id, actor_id, action, resource_type, resource_id, created_at FROM audit_events " +
    "WHERE actor_type='user' ORDER BY created_at DESC, id DESC LIMIT ?",
  ).bind(count).all<{ id: string; actor_id: string; action: string; resource_type: string; resource_id: string | null; created_at: string }>();
  return result.results.map((row) => ({
    id: row.id, actorId: row.actor_id, action: row.action, resourceType: row.resource_type,
    resourceId: row.resource_id, createdAt: row.created_at,
  }));
}
