/**
 * Server-side repository for private Workspace documents.
 *
 * Every read/write query is scoped by owner_user_id. This module is not wired
 * to public routes; it must only be called with a user ID taken from a
 * verified server-side session.
 */

export type WorkspaceStatement = {
  bind(...values: (string | number)[]): WorkspaceStatement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<{ meta?: { changes?: number } }>;
};

export type WorkspaceD1 = {
  prepare(query: string): WorkspaceStatement;
};

export type WorkspaceDocument = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type WorkspaceDocumentUpdate = {
  title?: string;
  content?: string;
};

type WorkspaceDocumentRow = {
  id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

const MAX_TITLE_LENGTH = 120;
const MAX_CONTENT_LENGTH = 80_000;

function assertOwnerId(ownerUserId: string): void {
  if (
    typeof ownerUserId !== "string" ||
    ownerUserId.trim().length === 0 ||
    ownerUserId.length > 128
  ) {
    throw new RangeError("A valid authenticated owner ID is required");
  }
}

function normalizeTitle(title: string): string {
  if (typeof title !== "string") {
    throw new TypeError("Document title must be a string");
  }
  const normalized = title.trim();
  if (normalized.length === 0 || normalized.length > MAX_TITLE_LENGTH) {
    throw new RangeError("Document title must contain 1 to 120 characters");
  }
  return normalized;
}

function validateContent(content: string): string {
  if (typeof content !== "string") {
    throw new TypeError("Document content must be a string");
  }
  if (content.length > MAX_CONTENT_LENGTH) {
    throw new RangeError("Document content exceeds the 80000 character limit");
  }
  return content;
}

function mapDocument(row: WorkspaceDocumentRow): WorkspaceDocument {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listWorkspaceDocuments(
  db: WorkspaceD1,
  ownerUserId: string,
  requestedLimit = 20,
): Promise<WorkspaceDocument[]> {
  assertOwnerId(ownerUserId);
  if (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 50) {
    throw new RangeError("Document limit must be an integer between 1 and 50");
  }

  const result = await db
    .prepare(
      "SELECT id, title, content, created_at, updated_at " +
        "FROM workspace_documents WHERE owner_user_id = ? " +
        "ORDER BY updated_at DESC, id ASC LIMIT ?",
    )
    .bind(ownerUserId, requestedLimit)
    .all<WorkspaceDocumentRow>();

  return result.results.map(mapDocument);
}

export async function getWorkspaceDocument(
  db: WorkspaceD1,
  ownerUserId: string,
  documentId: string,
): Promise<WorkspaceDocument | undefined> {
  assertOwnerId(ownerUserId);
  if (!documentId || documentId.length > 128) return undefined;

  const row = await db
    .prepare(
      "SELECT id, title, content, created_at, updated_at " +
        "FROM workspace_documents WHERE id = ? AND owner_user_id = ? LIMIT 1",
    )
    .bind(documentId, ownerUserId)
    .first<WorkspaceDocumentRow>();

  return row ? mapDocument(row) : undefined;
}

export async function createWorkspaceDocument(
  db: WorkspaceD1,
  ownerUserId: string,
  title = "یادداشت تازه",
): Promise<WorkspaceDocument> {
  assertOwnerId(ownerUserId);
  const normalizedTitle = normalizeTitle(title);
  const id = crypto.randomUUID();

  await db
    .prepare(
      "INSERT INTO workspace_documents (id, owner_user_id, title, content) " +
        "VALUES (?, ?, ?, '')",
    )
    .bind(id, ownerUserId, normalizedTitle)
    .run();

  const created = await getWorkspaceDocument(db, ownerUserId, id);
  if (!created) throw new Error("Workspace document was not created");
  return created;
}

export async function updateWorkspaceDocument(
  db: WorkspaceD1,
  ownerUserId: string,
  documentId: string,
  updates: WorkspaceDocumentUpdate,
): Promise<WorkspaceDocument | undefined> {
  assertOwnerId(ownerUserId);
  if (!documentId || documentId.length > 128) return undefined;

  const assignments: string[] = [];
  const values: string[] = [];

  if (updates.title !== undefined) {
    assignments.push("title = ?");
    values.push(normalizeTitle(updates.title));
  }
  if (updates.content !== undefined) {
    assignments.push("content = ?");
    values.push(validateContent(updates.content));
  }

  if (assignments.length === 0) {
    return getWorkspaceDocument(db, ownerUserId, documentId);
  }

  assignments.push("updated_at = CURRENT_TIMESTAMP");

  await db
    .prepare(
      "UPDATE workspace_documents SET " +
        assignments.join(", ") +
        " WHERE id = ? AND owner_user_id = ?",
    )
    .bind(...values, documentId, ownerUserId)
    .run();

  return getWorkspaceDocument(db, ownerUserId, documentId);
}

export async function deleteWorkspaceDocument(
  db: WorkspaceD1,
  ownerUserId: string,
  documentId: string,
): Promise<boolean> {
  assertOwnerId(ownerUserId);
  if (!documentId || documentId.length > 128) return false;

  const result = await db
    .prepare("DELETE FROM workspace_documents WHERE id = ? AND owner_user_id = ?")
    .bind(documentId, ownerUserId)
    .run();

  return (result.meta?.changes ?? 0) > 0;
}
