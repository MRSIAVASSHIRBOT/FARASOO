import { serializeWorkspaceLibraryState } from "./workspace-library";
import type { WorkspaceLibrary } from "./workspace-library";

export const WORKSPACE_STORAGE_KEY = "fraso-workspace-library";
export const LEGACY_WORKSPACE_STORAGE_KEY = "fraso-workspace-draft";

export type WorkspaceAutosaveStatus = "pending" | "saved" | "unavailable";

type WorkspaceStorage = Pick<Storage, "setItem" | "removeItem">;

/**
 * Prevents writes before local data has been read successfully. In particular,
 * unreadable data must remain untouched until the user explicitly recovers it.
 */
export function canAutosaveWorkspaceLibrary(
  hydrated: boolean,
  library: WorkspaceLibrary | null,
  storageNeedsRecovery: boolean,
): library is WorkspaceLibrary {
  return hydrated && library !== null && !storageNeedsRecovery;
}

/**
 * Coalesces rapid edits into one validation, serialization and localStorage
 * write. Pending data remains available for an explicit flush or retry when
 * storage is temporarily unavailable.
 */
export function createWorkspaceAutosaver(
  storage: WorkspaceStorage,
  onStatus: (status: WorkspaceAutosaveStatus) => void,
  debounceMs = 300,
) {
  if (!Number.isFinite(debounceMs) || debounceMs < 0) {
    throw new RangeError("Workspace autosave delay must be a non-negative number");
  }

  let timer: ReturnType<typeof setTimeout> | null = null;
  let latestLibrary: WorkspaceLibrary | null = null;
  let disposed = false;

  function clearScheduledSave() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function persist(notify = true): boolean {
    clearScheduledSave();
    if (latestLibrary === null) return true;

    try {
      storage.setItem(WORKSPACE_STORAGE_KEY, serializeWorkspaceLibraryState(latestLibrary));
    } catch {
      if (notify) onStatus("unavailable");
      return false;
    }

    // Only clear the legacy value after the new complete library is persisted.
    // Its cleanup is best-effort: a failure here does not undo the successful save.
    latestLibrary = null;
    try {
      storage.removeItem(LEGACY_WORKSPACE_STORAGE_KEY);
    } catch {
      // The current-format key has already been saved successfully.
    }

    if (notify) onStatus("saved");
    return true;
  }

  return {
    schedule(library: WorkspaceLibrary) {
      if (disposed) return;
      latestLibrary = library;
      clearScheduledSave();
      onStatus("pending");
      timer = setTimeout(() => {
        timer = null;
        persist();
      }, debounceMs);
    },

    flush(): boolean {
      if (disposed) return false;
      return persist();
    },

    dispose() {
      if (disposed) return;
      // Flush once on unmount, without updating React state during cleanup.
      persist(false);
      disposed = true;
    },
  };
}
