export const WORKSPACE_LIBRARY_FORMAT = "fraso-workspace-library" as const;
export const WORKSPACE_LIBRARY_VERSION = 1 as const;
export const MAX_WORKSPACE_DOCUMENTS = 100;
export const MAX_WORKSPACE_DOCUMENT_TITLE_LENGTH = 120;
export const MAX_WORKSPACE_DOCUMENT_CONTENT_LENGTH = 1_000_000;
export const MAX_WORKSPACE_LIBRARY_CONTENT_LENGTH = 1_000_000;
export const MAX_WORKSPACE_LIBRARY_FILE_LENGTH = 2_500_000;

export type WorkspaceDocument = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type WorkspaceLibrary = {
  activeDocumentId: string;
  documents: WorkspaceDocument[];
};

type WorkspaceLibraryBackup = WorkspaceLibrary & {
  format: typeof WORKSPACE_LIBRARY_FORMAT;
  version: typeof WORKSPACE_LIBRARY_VERSION;
  exportedAt: string;
};

function isTimestamp(value: unknown): value is string {
  return typeof value === "string" && value.length <= 64 && !Number.isNaN(Date.parse(value));
}

function validateLibrary(library: unknown): asserts library is WorkspaceLibrary {
  if (library === null || typeof library !== "object" || Array.isArray(library)) {
    throw new TypeError("Workspace library must be an object");
  }

  const record = library as Record<string, unknown>;
  if (!Array.isArray(record.documents)) {
    throw new TypeError("Workspace documents must be an array");
  }
  if (record.documents.length < 1 || record.documents.length > MAX_WORKSPACE_DOCUMENTS) {
    throw new RangeError("Workspace must contain between 1 and 100 documents");
  }
  if (typeof record.activeDocumentId !== "string" || record.activeDocumentId.length > 80) {
    throw new TypeError("A valid active document ID is required");
  }

  const seenIds = new Set<string>();
  let totalContentLength = 0;
  for (const value of record.documents) {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError("Workspace document must be an object");
    }
    const document = value as Record<string, unknown>;
    if (
      typeof document.id !== "string" ||
      !/^[A-Za-z0-9_-]{1,80}$/.test(document.id) ||
      seenIds.has(document.id)
    ) {
      throw new TypeError("Workspace document ID is invalid or duplicated");
    }
    seenIds.add(document.id);

    if (
      typeof document.title !== "string" ||
      document.title.trim().length === 0 ||
      document.title.length > MAX_WORKSPACE_DOCUMENT_TITLE_LENGTH
    ) {
      throw new TypeError("Workspace document title is invalid");
    }
    if (typeof document.content !== "string") {
      throw new TypeError("Workspace document content must be text");
    }
    if (document.content.length > MAX_WORKSPACE_DOCUMENT_CONTENT_LENGTH) {
      throw new RangeError("Workspace document exceeds the 1000000 character limit");
    }
    totalContentLength += document.content.length;
    if (!isTimestamp(document.createdAt) || !isTimestamp(document.updatedAt)) {
      throw new TypeError("Workspace document timestamps are invalid");
    }
  }

  if (totalContentLength > MAX_WORKSPACE_LIBRARY_CONTENT_LENGTH) {
    throw new RangeError("Workspace library exceeds the 1000000 character limit");
  }
  if (!seenIds.has(record.activeDocumentId)) {
    throw new TypeError("Active workspace document does not exist");
  }
}

export function createWorkspaceDocument(
  id: string,
  now = new Date().toISOString(),
  title = "یادداشت تازه",
  content = "",
): WorkspaceDocument {
  const document = { id, title, content, createdAt: now, updatedAt: now };
  validateLibrary({ activeDocumentId: id, documents: [document] });
  return document;
}

export function createWorkspaceLibrary(
  document: WorkspaceDocument,
): WorkspaceLibrary {
  const library = { activeDocumentId: document.id, documents: [document] };
  validateLibrary(library);
  return library;
}

export function parseWorkspaceLibraryState(serialized: string): WorkspaceLibrary {
  if (typeof serialized !== "string") {
    throw new TypeError("Workspace state must contain text");
  }
  if (serialized.length > MAX_WORKSPACE_LIBRARY_FILE_LENGTH) {
    throw new RangeError("Workspace state is too large");
  }
  const parsed: unknown = JSON.parse(serialized);
  validateLibrary(parsed);
  return parsed;
}

export function serializeWorkspaceLibraryState(library: WorkspaceLibrary): string {
  validateLibrary(library);
  return JSON.stringify(library);
}

export function createWorkspaceLibraryBackup(
  library: WorkspaceLibrary,
  exportedAt = new Date().toISOString(),
): string {
  validateLibrary(library);
  if (!isTimestamp(exportedAt)) {
    throw new TypeError("A valid backup timestamp is required");
  }
  const backup: WorkspaceLibraryBackup = {
    format: WORKSPACE_LIBRARY_FORMAT,
    version: WORKSPACE_LIBRARY_VERSION,
    exportedAt,
    activeDocumentId: library.activeDocumentId,
    documents: library.documents,
  };
  return JSON.stringify(backup, null, 2);
}

/**
 * Accepts both the current multi-document backup and the legacy single-note
 * Fraso backup format so users do not lose files created by the earlier editor.
 */
export function parseWorkspaceLibraryBackup(serialized: string): WorkspaceLibrary {
  if (typeof serialized !== "string") {
    throw new TypeError("Backup file must contain text");
  }
  if (serialized.length > MAX_WORKSPACE_LIBRARY_FILE_LENGTH) {
    throw new RangeError("Backup file is too large");
  }

  const parsed: unknown = JSON.parse(serialized);
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new TypeError("Backup file has an invalid structure");
  }
  const record = parsed as Record<string, unknown>;

  // Legacy v1 single-note backup from the previous workspace implementation.
  if (
    record.format === "fraso-workspace-backup" &&
    record.version === 1 &&
    isTimestamp(record.exportedAt) &&
    typeof record.content === "string"
  ) {
    const document = createWorkspaceDocument(
      "legacy-import",
      record.exportedAt,
      "یادداشت بازیابی‌شده",
      record.content,
    );
    return createWorkspaceLibrary(document);
  }

  if (
    record.format !== WORKSPACE_LIBRARY_FORMAT ||
    record.version !== WORKSPACE_LIBRARY_VERSION ||
    !isTimestamp(record.exportedAt)
  ) {
    throw new TypeError("Unsupported or invalid Fraso workspace backup");
  }

  const library = {
    activeDocumentId: record.activeDocumentId,
    documents: record.documents,
  };
  validateLibrary(library);
  return library;
}
