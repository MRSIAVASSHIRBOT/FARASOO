export type LegacyAcademyPracticeId = "js-variables" | "js-condition" | "js-array" | "js-function" | "js-string" | "js-object";
export type LegacyAcademyChallenge = {
  id: LegacyAcademyPracticeId;
  title: string;
  level: string;
  brief: string;
  starter: string;
  expected: string[];
  hint: string;
};
export type LegacyAcademyPracticeState = {
  version: 1;
  completed: LegacyAcademyPracticeId[];
  attempts: Partial<Record<LegacyAcademyPracticeId,number>>;
};
export function getAcademyChallenges(): LegacyAcademyChallenge[];
export function getAcademyChallenge(id: string): LegacyAcademyChallenge | null;
export function normalizeAcademyPracticeState(raw: unknown): LegacyAcademyPracticeState;
export function gradeAcademyChallenge(id: string, output: string[]): {valid:boolean;passed:boolean;message:string};
export function recordAcademyPracticeAttempt(state: unknown, id: string, passed: boolean): LegacyAcademyPracticeState;
export function serializeAcademyPracticeState(state: unknown): string;
export function getAcademyPracticeStorageKey(): string;
