import { describe, expect, it } from "vitest";
import { getLegacyAcademyCourse, legacyAcademyCourseIds } from "./legacy-academy-courses";
import { getAcademyGuideStats } from "./legacy-academy-guides.mjs";

describe("migrated legacy Academy course catalogue", () => {
  it("preserves all four remaining paths and their five lesson guides", () => {
    expect(legacyAcademyCourseIds).toEqual(["javascript", "git", "linux", "web-security"]);
    expect(getAcademyGuideStats()).toEqual({ courses: 6, chapters: 30 });
    for (const id of legacyAcademyCourseIds) {
      const course = getLegacyAcademyCourse(id);
      expect(course?.lessons).toHaveLength(5);
      expect(course?.lessons.every((lesson) => lesson.code.length > 0 && lesson.guide.checklist.length > 0)).toBe(true);
    }
  });

  it("keeps the web security syllabus defensive and scoped to owned systems", () => {
    const course = getLegacyAcademyCourse("web-security");
    expect(course?.overview).toContain("برنامه‌های متعلق به خودت");
    expect(course?.lessons[4].guide.challenge).toContain("بازبینی دفاعی مجاز روی پروژه خودت");
    expect(getLegacyAcademyCourse("unknown")).toBeUndefined();
  });
});
