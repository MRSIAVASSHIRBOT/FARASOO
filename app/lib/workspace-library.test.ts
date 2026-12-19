import { describe, expect, it } from "vitest";
import {
  createWorkspaceDocument,
  createWorkspaceLibrary,
  createWorkspaceLibraryBackup,
  MAX_WORKSPACE_DOCUMENT_CONTENT_LENGTH,
  MAX_WORKSPACE_DOCUMENTS,
  parseWorkspaceLibraryBackup,
  parseWorkspaceLibraryState,
  serializeWorkspaceLibraryState,
  WORKSPACE_LIBRARY_FORMAT,
} from "./workspace-library";

const stamp = "2026-12-20T00:00:00.000Z";
const first = createWorkspaceDocument("first", stamp, "یادداشت اول", "سلام ✨");

describe("Fraso multi-document workspace", () => {
  it("round-trips multiple Persian documents and the active selection", () => {
    const second = createWorkspaceDocument("second", stamp, "پروژهٔ Python", "print('سلام')");
    const library = { activeDocumentId: "second", documents: [first, second] };
    const backup = createWorkspaceLibraryBackup(library, stamp);
    const parsed = parseWorkspaceLibraryBackup(backup);

    expect(JSON.parse(backup)).toMatchObject({
      format: WORKSPACE_LIBRARY_FORMAT,
      version: 1,
      exportedAt: stamp,
    });
    expect(parsed).toEqual(library);
  });

  it("round-trips the local storage representation", () => {
    const library = createWorkspaceLibrary(first);
    expect(parseWorkspaceLibraryState(serializeWorkspaceLibraryState(library))).toEqual(library);
  });

  it("imports legacy single-note backups without losing their text", () => {
    const legacy = JSON.stringify({
      format: "fraso-workspace-backup",
      version: 1,
      exportedAt: stamp,
      content: "یادداشت قدیمی ✨",
    });
    const parsed = parseWorkspaceLibraryBackup(legacy);
    expect(parsed.documents).toHaveLength(1);
    expect(parsed.documents[0].content).toBe("یادداشت قدیمی ✨");
    expect(parsed.documents[0].title).toBe("یادداشت بازیابی‌شده");
  });

  it("rejects malformed, unsupported and unrelated backup documents", () => {
    expect(() => parseWorkspaceLibraryBackup("{")).toThrow();
    expect(() => parseWorkspaceLibraryBackup(JSON.stringify({ notes: [] }))).toThrow(/Unsupported/);
    expect(() => parseWorkspaceLibraryBackup(JSON.stringify({
      format: WORKSPACE_LIBRARY_FORMAT,
      version: 2,
      exportedAt: stamp,
      activeDocumentId: "first",
      documents: [first],
    }))).toThrow(/Unsupported/);
  });

  it("rejects duplicate IDs, missing active documents and invalid titles", () => {
    expect(() => createWorkspaceLibraryBackup({
      activeDocumentId: "missing",
      documents: [first],
    })).toThrow(/Active/);
    expect(() => createWorkspaceLibraryBackup({
      activeDocumentId: "first",
      documents: [first, first],
    })).toThrow(/duplicated/);
    expect(() => createWorkspaceDocument("bad", stamp, "   ")).toThrow(/title/);
  });

  it("enforces per-document and total storage limits", () => {
    expect(() => createWorkspaceDocument(
      "large",
      stamp,
      "بزرگ",
      "x".repeat(MAX_WORKSPACE_DOCUMENT_CONTENT_LENGTH + 1),
    )).toThrow(/100000/);

    const library = {
      activeDocumentId: "doc-0",
      documents: Array.from({ length: MAX_WORKSPACE_DOCUMENTS + 1 }, (_, index) =>
        createWorkspaceDocument(`doc-${index}`, stamp),
      ),
    };
    expect(() => createWorkspaceLibraryBackup(library)).toThrow(/between 1 and 100/);
  });

  it("preserves legacy large-note backups while enforcing the total library budget", () => {
    const legacy = JSON.stringify({
      format: "fraso-workspace-backup",
      version: 1,
      exportedAt: stamp,
      content: "x".repeat(500_000),
    });
    expect(parseWorkspaceLibraryBackup(legacy).documents[0].content).toHaveLength(500_000);

    const oversizedLibrary = {
      activeDocumentId: "large-a",
      documents: [
        createWorkspaceDocument("large-a", stamp, "بخش اول", "a".repeat(600_000)),
        createWorkspaceDocument("large-b", stamp, "بخش دوم", "b".repeat(500_000)),
      ],
    };
    expect(() => createWorkspaceLibraryBackup(oversizedLibrary)).toThrow(/1000000/);
  });

  it("rejects invalid timestamps and oversized backup files", () => {
    expect(() => createWorkspaceLibraryBackup(createWorkspaceLibrary(first), "bad-date")).toThrow(/timestamp/);
    expect(() => parseWorkspaceLibraryBackup(" ".repeat(2_500_001))).toThrow(/too large/);
  });

  it("requires the active document to exist when loading local storage", () => {
    const invalid = JSON.stringify({
      activeDocumentId: "missing",
      documents: [first],
    });
    expect(() => parseWorkspaceLibraryState(invalid)).toThrow(/Active/);
  });
});
