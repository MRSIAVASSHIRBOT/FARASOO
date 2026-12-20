import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createWorkspaceDocument,
  createWorkspaceLibrary,
} from "./workspace-library";
import {
  canAutosaveWorkspaceLibrary,
  createWorkspaceAutosaver,
  LEGACY_WORKSPACE_STORAGE_KEY,
  WORKSPACE_STORAGE_KEY,
  type WorkspaceAutosaveStatus,
} from "./workspace-autosave";

const stamp = "2026-12-20T00:00:00.000Z";

function makeLibrary(id: string, content: string) {
  return createWorkspaceLibrary(
    createWorkspaceDocument(id, stamp, "یادداشت آزمایشی", content),
  );
}

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    values,
    setItem: vi.fn((key: string, value: string) => {
      values.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      values.delete(key);
    }),
  };
}

describe("Fraso workspace autosave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("coalesces rapid edits and serializes only the latest scheduled library", () => {
    const storage = createMemoryStorage();
    const statuses: WorkspaceAutosaveStatus[] = [];
    const autosaver = createWorkspaceAutosaver(storage, (status) => statuses.push(status));

    autosaver.schedule(makeLibrary("draft-one", "اول"));
    vi.advanceTimersByTime(200);
    autosaver.schedule(makeLibrary("draft-two", "متن نهایی"));

    expect(storage.setItem).not.toHaveBeenCalled();
    vi.advanceTimersByTime(299);
    expect(storage.setItem).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    const saved = storage.values.get(WORKSPACE_STORAGE_KEY);
    expect(saved).toBeDefined();
    expect(JSON.parse(saved!).documents[0].content).toBe("متن نهایی");
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    expect(storage.removeItem).toHaveBeenCalledWith(LEGACY_WORKSPACE_STORAGE_KEY);
    expect(statuses).toEqual(["pending", "pending", "saved"]);
  });

  it("flushes immediately and cancels the outstanding debounce timer", () => {
    const storage = createMemoryStorage();
    const statuses: WorkspaceAutosaveStatus[] = [];
    const autosaver = createWorkspaceAutosaver(storage, (status) => statuses.push(status));

    autosaver.schedule(makeLibrary("draft-flush", "ذخیرهٔ فوری"));
    expect(autosaver.flush()).toBe(true);
    vi.advanceTimersByTime(500);

    expect(storage.setItem).toHaveBeenCalledTimes(1);
    expect(JSON.parse(storage.values.get(WORKSPACE_STORAGE_KEY)!).documents[0].content)
      .toBe("ذخیرهٔ فوری");
    expect(statuses).toEqual(["pending", "saved"]);
  });

  it("flushes pending data on disposal without updating UI after unmount", () => {
    const storage = createMemoryStorage();
    const statuses: WorkspaceAutosaveStatus[] = [];
    const autosaver = createWorkspaceAutosaver(storage, (status) => statuses.push(status));

    autosaver.schedule(makeLibrary("draft-exit", "آخرین تغییر"));
    autosaver.dispose();
    vi.advanceTimersByTime(500);
    autosaver.schedule(makeLibrary("draft-late", "نباید ذخیره شود"));

    expect(JSON.parse(storage.values.get(WORKSPACE_STORAGE_KEY)!).documents[0].content)
      .toBe("آخرین تغییر");
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    expect(statuses).toEqual(["pending"]);
  });

  it("keeps pending data for retry when storage fails and removes legacy data only after success", () => {
    const storage = createMemoryStorage();
    storage.setItem.mockImplementationOnce(() => {
      throw new Error("Storage quota exceeded");
    });
    const statuses: WorkspaceAutosaveStatus[] = [];
    const autosaver = createWorkspaceAutosaver(storage, (status) => statuses.push(status));

    autosaver.schedule(makeLibrary("draft-retry", "باید حفظ شود"));
    vi.advanceTimersByTime(300);

    expect(storage.removeItem).not.toHaveBeenCalled();
    expect(statuses).toEqual(["pending", "unavailable"]);

    expect(autosaver.flush()).toBe(true);
    expect(JSON.parse(storage.values.get(WORKSPACE_STORAGE_KEY)!).documents[0].content)
      .toBe("باید حفظ شود");
    expect(storage.removeItem).toHaveBeenCalledWith(LEGACY_WORKSPACE_STORAGE_KEY);
    expect(statuses).toEqual(["pending", "unavailable", "saved"]);
  });

  it("does not autosave before hydration, without a library, or during recovery", () => {
    const library = makeLibrary("draft-guard", "داده");
    expect(canAutosaveWorkspaceLibrary(false, library, false)).toBe(false);
    expect(canAutosaveWorkspaceLibrary(true, null, false)).toBe(false);
    expect(canAutosaveWorkspaceLibrary(true, library, true)).toBe(false);
    expect(canAutosaveWorkspaceLibrary(true, library, false)).toBe(true);
  });

  it("rejects a negative debounce interval", () => {
    const storage = createMemoryStorage();
    expect(() => createWorkspaceAutosaver(storage, () => undefined, -1)).toThrow(/delay/);
  });
});
