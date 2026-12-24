import {
  getAcademyPracticeStorageKey,
  normalizeAcademyPracticeState,
  recordAcademyPracticeAttempt,
  serializeAcademyPracticeState,
  type LegacyAcademyPracticeState,
  type LegacyAcademyPracticeId,
} from "./legacy-academy-practice.mjs";

export function readLegacyAcademyPractice(
  storage: Pick<Storage,"getItem">,
): LegacyAcademyPracticeState {
  return normalizeAcademyPracticeState(storage.getItem(getAcademyPracticeStorageKey()));
}

export function recordLegacyAcademyPracticeAttempt(
  storage: Pick<Storage,"getItem"|"setItem">,
  id: LegacyAcademyPracticeId,
  passed: boolean,
): LegacyAcademyPracticeState {
  const state=recordAcademyPracticeAttempt(readLegacyAcademyPractice(storage),id,passed);
  storage.setItem(getAcademyPracticeStorageKey(),serializeAcademyPracticeState(state));
  return state;
}
