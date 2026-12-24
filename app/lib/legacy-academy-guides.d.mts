export type AcademyGuide = {
  goal: string;
  concepts: readonly string[];
  practice: string;
  challenge: string;
  checklist: readonly string[];
  pitfalls: readonly string[];
};
export function getAcademyGuide(courseId: string, lessonIndex: number): AcademyGuide | null;
export function getAcademyGuideStats(): Readonly<{courses:number;chapters:number}>;
