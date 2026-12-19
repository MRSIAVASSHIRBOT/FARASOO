import { describe, expect, it } from "vitest";
import {
  clearPracticeProgress,
  loadPracticeProgress,
  savePracticeProgress,
} from "./practice-storage";

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
    values,
  };
}

describe("practice progress storage", () => {
  it("saves and restores a draft and checked rubric criteria per exercise", () => {
    const storage = createStorage();
    expect(savePracticeProgress(storage, "py-01", {
      draft: "def answer(): return 42",
      checkedCriteria: [0, 2],
    })).toBe(true);

    const restored = loadPracticeProgress(storage, "py-01", 3);
    expect(restored?.draft).toBe("def answer(): return 42");
    expect(restored?.checkedCriteria).toEqual([0, 2]);
    expect(restored?.updatedAt).toBeTruthy();
    expect(loadPracticeProgress(storage, "ai-01", 3)).toBeNull();
  });

  it("rejects malformed, oversized, duplicate, or out-of-range stored data", () => {
    const storage = createStorage();
    storage.setItem("fraso-practice:v1:bad-json", "{");
    storage.setItem("fraso-practice:v1:bad-index", JSON.stringify({
      version: 1, draft: "x", checkedCriteria: [3], updatedAt: "now",
    }));
    storage.setItem("fraso-practice:v1:duplicate", JSON.stringify({
      version: 1, draft: "x", checkedCriteria: [1, 1], updatedAt: "now",
    }));
    storage.setItem("fraso-practice:v1:bad-version", JSON.stringify({
      version: 2, draft: "x", checkedCriteria: [], updatedAt: "now",
    }));
    expect(loadPracticeProgress(storage, "bad-json", 3)).toBeNull();
    expect(loadPracticeProgress(storage, "bad-index", 3)).toBeNull();
    expect(loadPracticeProgress(storage, "duplicate", 3)).toBeNull();
    expect(loadPracticeProgress(storage, "bad-version", 3)).toBeNull();
  });

  it("rejects invalid writes and handles browser storage failures safely", () => {
    const storage = createStorage();
    expect(savePracticeProgress(storage, "py-01", {
      draft: "x", checkedCriteria: [0, 0],
    })).toBe(false);
    expect(savePracticeProgress(storage, "py-01", {
      draft: "x", checkedCriteria: [-1],
    })).toBe(false);
    expect(savePracticeProgress(storage, "py-01", {
      draft: "x".repeat(100_001), checkedCriteria: [],
    })).toBe(false);

    const unavailable = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("quota"); },
      removeItem: () => { throw new Error("blocked"); },
    };
    expect(loadPracticeProgress(unavailable, "py-01", 3)).toBeNull();
    expect(savePracticeProgress(unavailable, "py-01", {
      draft: "answer", checkedCriteria: [],
    })).toBe(false);
    expect(clearPracticeProgress(unavailable, "py-01")).toBe(false);
  });

  it("clears only the selected exercise progress", () => {
    const storage = createStorage();
    savePracticeProgress(storage, "py-01", { draft: "one", checkedCriteria: [] });
    savePracticeProgress(storage, "py-02", { draft: "two", checkedCriteria: [] });
    expect(clearPracticeProgress(storage, "py-01")).toBe(true);
    expect(loadPracticeProgress(storage, "py-01", 2)).toBeNull();
    expect(loadPracticeProgress(storage, "py-02", 2)?.draft).toBe("two");
  });
});
