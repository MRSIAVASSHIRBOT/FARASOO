import { describe, expect, it } from "vitest";
import {
  createWorkspaceBackup,
  MAX_WORKSPACE_BACKUP_CONTENT_LENGTH,
  MAX_WORKSPACE_BACKUP_FILE_LENGTH,
  parseWorkspaceBackup,
  WORKSPACE_BACKUP_FORMAT,
} from "./workspace-backup";

describe("Workspace backup", () => {
  it("round-trips Unicode text through the versioned JSON format", () => {
    const content = "ایدهٔ تازه ✨\n\nPython, AI, و شبکه";
    const serialized = createWorkspaceBackup(content, "2026-12-19T00:00:00.000Z");

    expect(JSON.parse(serialized)).toMatchObject({
      format: WORKSPACE_BACKUP_FORMAT,
      version: 1,
      exportedAt: "2026-12-19T00:00:00.000Z",
    });
    expect(parseWorkspaceBackup(serialized)).toBe(content);
  });

  it("supports an empty workspace draft", () => {
    expect(parseWorkspaceBackup(createWorkspaceBackup(""))).toBe("");
  });

  it("rejects malformed JSON and unrelated JSON documents", () => {
    expect(() => parseWorkspaceBackup("{")).toThrow();
    expect(() => parseWorkspaceBackup(JSON.stringify({ notes: "not a Fraso backup" }))).toThrow(
      /Unsupported or invalid/,
    );
  });

  it("rejects unsupported versions and invalid timestamps", () => {
    const unsupported = {
      format: WORKSPACE_BACKUP_FORMAT,
      version: 2,
      exportedAt: "2026-12-19T00:00:00.000Z",
      content: "draft",
    };
    expect(() => parseWorkspaceBackup(JSON.stringify(unsupported))).toThrow(/Unsupported/);

    expect(() =>
      createWorkspaceBackup("draft", "not-a-date"),
    ).toThrow(/timestamp/);
  });

  it("rejects non-string and oversized content", () => {
    const invalid = {
      format: WORKSPACE_BACKUP_FORMAT,
      version: 1,
      exportedAt: "2026-12-19T00:00:00.000Z",
      content: 42,
    };
    expect(() => parseWorkspaceBackup(JSON.stringify(invalid))).toThrow(/must be a string/);

    const oversizedContent = "x".repeat(MAX_WORKSPACE_BACKUP_CONTENT_LENGTH + 1);
    expect(() => createWorkspaceBackup(oversizedContent)).toThrow(/exceeds/);
  });

  it("rejects an oversized backup file before parsing", () => {
    expect(() => parseWorkspaceBackup(" ".repeat(MAX_WORKSPACE_BACKUP_FILE_LENGTH + 1))).toThrow(
      /too large/,
    );
  });
});
