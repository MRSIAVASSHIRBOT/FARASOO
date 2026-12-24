export type LegacyAcademyAssessmentCourseId = "html" | "css" | "javascript" | "git" | "linux" | "web-security";
export type LegacyAcademyAssessmentQuestion = {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
};
export type LegacyAcademyAssessmentProject = {
  title: string;
  brief: string;
  deliverables: string[];
  rubric: string[];
};
export type LegacyAcademyAssessment = {
  title: string;
  questions: LegacyAcademyAssessmentQuestion[];
  project: LegacyAcademyAssessmentProject;
};
export type LegacyAcademyAssessmentResult = {
  score: number;
  correct: number;
  total: number;
  passed: boolean;
  passPercentage: number;
  details: { questionId: string; selected: number | null; correct: boolean; answer: number; explanation: string }[];
};
export type LegacyAcademyAssessmentHistory = {
  score: number; correct: number; total: number; passed: boolean; completedAt: string | null;
};
export type LegacyAcademyAssessmentState = {
  results: Partial<Record<LegacyAcademyAssessmentCourseId,{
    score: number; passed: boolean; attempts: number; completedAt: string | null;
    history: LegacyAcademyAssessmentHistory[];
  }>>;
  projects: Partial<Record<LegacyAcademyAssessmentCourseId,number[]>>;
};
export function getAcademyAssessment(courseId: string): LegacyAcademyAssessment | null;
export function getAcademyAssessmentStats(): {courses:number;questions:number;projects:number};
export function gradeAcademyAssessment(courseId: string, answers: Record<string,number>): LegacyAcademyAssessmentResult | null;
export function normalizeAcademyAssessmentState(raw: unknown): LegacyAcademyAssessmentState;
export function serializeAcademyAssessmentState(state: unknown): string;
export function getAcademyCourseIds(): LegacyAcademyAssessmentCourseId[];
