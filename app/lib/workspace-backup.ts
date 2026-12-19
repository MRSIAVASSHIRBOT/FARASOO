export const WORKSPACE_BACKUP_FORMAT = "fraso-workspace-backup" as const;
export const WORKSPACE_BACKUP_VERSION = 1 as const;
export const MAX_WORKSPACE_BACKUP_CONTENT_LENGTH = 1_000_000;
export const MAX_WORKSPACE_BACKUP_FILE_LENGTH = 2_500_000;

export type WorkspaceBackup = {
  format: typeof WORKSPACE_BACKUP_FORMAT;
  version: typeof WORKSPACE_BACKUP_VERSION;
  exportedAt: string;
  content: string;
};

function validateContent(content: unknown): asserts content is string {
  if (typeof content !== "string") {
    throw new TypeError("Backup content must be a string");
  }
  if (content.length > MAX_WORKSPACE_BACKUP_CONTENT_LENGTH) {
    throw new RangeError("Backup content exceeds the 1000000 character limit");
  }
}

export function createWorkspaceBackup(
  content: string,
  exportedAt = new Date().toISOString(),
): string {
  validateContent(content);
  if (typeof exportedAt !== "string" || Number.isNaN(Date.parse(exportedAt))) {
    throw new TypeError("A valid backup timestamp is required");
  }

  const backup: WorkspaceBackup = {
    format: WORKSPACE_BACKUP_FORMAT,
    version: WORKSPACE_BACKUP_VERSION,
    exportedAt,
    content,
  };
  return JSON.stringify(backup, null, 2);
}

/**
 * Parses only this application's versioned backup format.
 * Imported content is bounded before it reaches localStorage.
 */
export function parseWorkspaceBackup(serialized: string): string {
  if (typeof serialized !== "string") {
    throw new TypeError("Backup file must contain text");
  }
  if (serialized.length > MAX_WORKSPACE_BACKUP_FILE_LENGTH) {
    throw new RangeError("Backup file is too large");
  }

  const parsed: unknown = JSON.parse(serialized);
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new TypeError("Backup file has an invalid structure");
  }

  const record = parsed as Record<string, unknown>;
  if (
    record.format !== WORKSPACE_BACKUP_FORMAT ||
    record.version !== WORKSPACE_BACKUP_VERSION ||
    typeof record.exportedAt !== "string" ||
    Number.isNaN(Date.parse(record.exportedAt))
  ) {
    throw new TypeError("Unsupported or invalid Fraso backup format");
  }

  validateContent(record.content);
  return record.content;
}
