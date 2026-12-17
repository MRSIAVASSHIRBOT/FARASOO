export type PracticeProgress = {
  draft: string;
  checkedCriteria: number[];
  updatedAt: string;
};

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KEY_PREFIX = "fraso-practice:v1:";
const MAX_DRAFT_LENGTH = 100_000;

function storageKey(exerciseId: string): string {
  return KEY_PREFIX + encodeURIComponent(exerciseId);
}

export function loadPracticeProgress(
  storage: StorageLike,
  exerciseId: string,
  criterionCount: number,
): PracticeProgress | null {
  try {
    const raw = storage.getItem(storageKey(exerciseId));
    if (!raw) return null;

    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;

    const record = value as Record<string, unknown>;
    if (
      record.version !== 1 ||
      typeof record.draft !== "string" ||
      record.draft.length > MAX_DRAFT_LENGTH ||
      !Array.isArray(record.checkedCriteria) ||
      typeof record.updatedAt !== "string"
    ) {
      return null;
    }

    const criteria = record.checkedCriteria;
    if (
      !criteria.every(
        (index): index is number =>
          Number.isInteger(index) && index >= 0 && index < criterionCount,
      ) ||
      new Set(criteria).size !== criteria.length
    ) {
      return null;
    }

    return {
      draft: record.draft,
      checkedCriteria: [...criteria],
      updatedAt: record.updatedAt,
    };
  } catch {
    return null;
  }
}

export function savePracticeProgress(
  storage: StorageLike,
  exerciseId: string,
  progress: Pick<PracticeProgress, "draft" | "checkedCriteria">,
): boolean {
  if (
    typeof progress.draft !== "string" ||
    progress.draft.length > MAX_DRAFT_LENGTH ||
    !Array.isArray(progress.checkedCriteria) ||
    !progress.checkedCriteria.every(
      (index) => Number.isInteger(index) && index >= 0,
    ) ||
    new Set(progress.checkedCriteria).size !== progress.checkedCriteria.length
  ) {
    return false;
  }

  try {
    storage.setItem(
      storageKey(exerciseId),
      JSON.stringify({
        version: 1,
        draft: progress.draft,
        checkedCriteria: progress.checkedCriteria,
        updatedAt: new Date().toISOString(),
      }),
    );
    return true;
  } catch {
    // Storage can be disabled or full; never break the learning experience.
    return false;
  }
}

export function clearPracticeProgress(
  storage: StorageLike,
  exerciseId: string,
): boolean {
  try {
    storage.removeItem(storageKey(exerciseId));
    return true;
  } catch {
    return false;
  }
}
