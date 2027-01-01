import { describe, expect, it } from "vitest";
import { createAcademyLessonMetaTitle } from "./academy-lesson";

describe("academy lesson metadata", () => {
  it("keeps course lesson titles concise without losing the course identity", () => {
    const title = createAcademyLessonMetaTitle({
      title: "Git و تاریخچهٔ تغییرات",
      courseTitle: "پایه‌های مهندسی نرم‌افزار و Python",
      courseSlug: "software",
    });

    expect(title).toBe("Git و تاریخچهٔ تغییرات | نرم‌افزار | فراسو");
    expect(title.length).toBeLessThanOrEqual(60);
  });

  it("preserves a meaningful label for other learning paths", () => {
    expect(createAcademyLessonMetaTitle({
      title: "مبانی مدل‌ها",
      courseTitle: "مسیرهای یادگیری",
      courseSlug: "ai",
    })).toBe("مبانی مدل‌ها | هوش مصنوعی | فراسو");
  });
});
