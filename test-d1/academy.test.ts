import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getPublishedCourseBySlug,
  getPublishedLessonBySlug,
  listPublishedCourses,
  type PublishedCourse,
} from "../app/lib/academy-repository";

type TestStatement = {
  bind(...values: (string | number)[]): TestStatement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
};
type TestDatabase = { prepare(query: string): TestStatement };
type LessonSnapshot = { id: string; status: string; body_markdown: string; summary: string };
const db = (env as unknown as { DB: TestDatabase }).DB;
const mutableLessonIds = ["software-lesson-4", "software-lesson-5", "software-lesson-6", "software-lesson-7"];
let snapshots: LessonSnapshot[] = [];

describe("academy repository on the Workers D1 runtime", () => {
  beforeEach(async () => {
    const result = await db
      .prepare("SELECT id, status, body_markdown, summary FROM lessons WHERE id IN (?, ?, ?, ?)")
      .bind(...mutableLessonIds)
      .all<LessonSnapshot>();
    snapshots = result.results;
  });

  afterEach(async () => {
    for (const snapshot of snapshots) {
      await db
        .prepare("UPDATE lessons SET status = ?, body_markdown = ?, summary = ? WHERE id = ?")
        .bind(snapshot.status, snapshot.body_markdown, snapshot.summary, snapshot.id)
        .run();
    }
    await db.prepare("DELETE FROM courses WHERE id = ?").bind("d1-private-course").run();
  });

  it("lists seeded published paths with counts calculated from D1 lessons", async () => {
    const courses = await listPublishedCourses(db);
    expect(courses).toHaveLength(3);
    expect(courses.map((course: PublishedCourse) => course.slug)).toEqual([
      "software",
      "ai",
      "systems",
    ]);
    expect(courses.map((course) => course.lessons)).toEqual([14, 17, 18]);
  });

  it("loads the syllabus and exposes every reviewed lesson with published content", async () => {
    const course = await getPublishedCourseBySlug(db, "software");
    expect(course?.modules).toHaveLength(4);
    expect(course?.modules[0]).toMatchObject({
      title: "تفکر محاسباتی",
      outcome: "تعریف مسئله، الگوریتم و مبانی زبان Python",
      lessons: [
        { title: "صورت‌بندی مسئله", available: true, statusLabel: "آمادهٔ یادگیری" },
        { title: "الگوریتم و شبه‌کد", available: true, statusLabel: "آمادهٔ یادگیری" },
        { title: "متغیر و نوع داده", available: true, statusLabel: "آمادهٔ یادگیری" },
        { title: "ورودی، خروجی و عملگرها", available: true, statusLabel: "آمادهٔ یادگیری" },
      ],
    });
    expect(course?.modules[1].lessons[0]).toMatchObject({ available: true, statusLabel: "آمادهٔ یادگیری" });
    expect(course?.prerequisites).toContain("آشنایی مقدماتی با رایانه");
    expect(course?.outcomes).toContain("نوشتن برنامه‌های خوانا با Python");
  });

  it("exposes the reviewed conditions lesson after publication", async () => {
    const course = await getPublishedCourseBySlug(db, "software");
    expect(course?.modules[1].lessons[0]).toMatchObject({
      available: true,
      statusLabel: "آمادهٔ یادگیری",
    });
    const lesson = await getPublishedLessonBySlug(db, "software", "conditions-loops");
    expect(lesson).toMatchObject({ slug: "conditions-loops", title: "شرط و تکرار" });
  });

  it("exposes the reviewed functions lesson after publication", async () => {
    const course = await getPublishedCourseBySlug(db, "software");
    expect(course?.modules[1].lessons[1]).toMatchObject({
      available: true,
      statusLabel: "آمادهٔ یادگیری",
    });
    const lesson = await getPublishedLessonBySlug(db, "software", "functions-modules");
    expect(lesson).toMatchObject({ slug: "functions-modules", title: "تابع و ماژول" });
  });

  it("exposes the reviewed data structures lesson after publication", async () => {
    const course = await getPublishedCourseBySlug(db, "software");
    expect(course?.modules[1].lessons[2]).toMatchObject({
      available: true,
      statusLabel: "آمادهٔ یادگیری",
    });
    const lesson = await getPublishedLessonBySlug(db, "software", "basic-data-structures");
    expect(lesson).toMatchObject({ slug: "basic-data-structures", title: "ساختار داده‌های پایه" });
  });

  it("exposes the reviewed Git lesson after publication", async () => {
    const course = await getPublishedCourseBySlug(db, "software");
    expect(course?.modules[2].lessons[0]).toMatchObject({
      available: true,
      statusLabel: "آمادهٔ یادگیری",
    });
    const lesson = await getPublishedLessonBySlug(db, "software", "git-history");
    expect(lesson).toMatchObject({ slug: "git-history", title: "Git و تاریخچهٔ تغییرات" });
  });

  it("requires both published status and a non-empty body before a lesson is available", async () => {
    await db
      .prepare("UPDATE lessons SET status = 'published', body_markdown = '' WHERE id = ?")
      .bind("software-lesson-4")
      .run();

    const emptyBody = await getPublishedCourseBySlug(db, "software");
    expect(emptyBody?.modules[1].lessons[0].available).toBe(false);

    await db
      .prepare("UPDATE lessons SET body_markdown = ? WHERE id = ?")
      .bind("متن واقعی و بازبینی‌شدهٔ درس", "software-lesson-4")
      .run();

    const completed = await getPublishedCourseBySlug(db, "software");
    expect(completed?.modules[1].lessons[0]).toMatchObject({
      available: true,
      statusLabel: "آمادهٔ یادگیری",
    });
  });

  it("serves a lesson only after its published status and body are both present", async () => {
    await db
      .prepare("UPDATE lessons SET status = 'draft' WHERE id = ?")
      .bind("software-lesson-4")
      .run();

    const unpublished = await getPublishedLessonBySlug(db, "software", "conditions-loops");
    expect(unpublished).toBeUndefined();

    await db
      .prepare("UPDATE lessons SET status = 'published', body_markdown = ? WHERE id = ?")
      .bind("## عنوان درس\n\nاین یک پاراگراف آزمایشی است.", "software-lesson-4")
      .run();

    const lesson = await getPublishedLessonBySlug(db, "software", "conditions-loops");
    expect(lesson).toMatchObject({
      slug: "conditions-loops",
      courseSlug: "software",
      courseTitle: "پایه‌های مهندسی نرم‌افزار و Python",
      moduleTitle: "Python و داده",
      paragraphs: ["## عنوان درس", "این یک پاراگراف آزمایشی است."],
    });
  });

  it("includes the first published lessons with meaningful content and read-time estimates", async () => {
    const first = await getPublishedLessonBySlug(db, "software", "problem-framing");
    const second = await getPublishedLessonBySlug(db, "software", "algorithm-pseudocode");
    const third = await getPublishedLessonBySlug(db, "software", "variables-data-types");

    expect(first?.title).toBe("صورت‌بندی مسئله");
    expect(first?.paragraphs.join(" ")).toContain("ورودی، خروجی");
    expect(second?.paragraphs.join(" ")).toContain("شبه‌کد");
    expect(third?.paragraphs.join(" ")).toContain("متغیر");
    expect(first?.readTime).toMatch(/دقیقه$/);
  });


  it("keeps database course titles aligned with the static catalogue", async () => {
    const courses = await listPublishedCourses(db);
    expect(courses.map((course) => course.title)).toEqual([
      "پایه‌های مهندسی نرم‌افزار و Python",
      "مسیر مهندسی هوش مصنوعی",
      "سیستم‌عامل، Linux و شبکه",
    ]);
  });

  it("does not return unpublished courses or malformed slugs", async () => {
    await db
      .prepare(
        "INSERT INTO courses (id, slug, title, summary, status) VALUES (?, ?, ?, ?, 'draft')",
      )
      .bind("d1-private-course", "d1-private-course", "دورهٔ خصوصی", "نباید عمومی شود")
      .run();

    expect(await getPublishedCourseBySlug(db, "d1-private-course")).toBeUndefined();
    expect(await getPublishedCourseBySlug(db, "../private-course")).toBeUndefined();

    const courses = await listPublishedCourses(db);
    expect(courses.some((course) => course.slug === "d1-private-course")).toBe(false);
  });
  it("contains a complete, structured lesson body for every syllabus entry", async () => {
    const result = await db
      .prepare("SELECT c.slug AS course_slug, l.slug, l.title, l.body_markdown FROM lessons l INNER JOIN courses c ON c.id = l.course_id ORDER BY c.sort_order, l.sort_order")
      .all<{ course_slug: string; slug: string; title: string; body_markdown: string }>();
    expect(result.results).toHaveLength(49);
    for (const lesson of result.results) {
      expect(lesson.body_markdown.length, lesson.course_slug + "/" + lesson.slug).toBeGreaterThan(450);
      expect(lesson.body_markdown, lesson.slug).toContain("## هدف‌های یادگیری");
      expect(lesson.body_markdown, lesson.slug).toContain("## پیش‌نیاز و واژگان");
      expect(lesson.body_markdown, lesson.slug).toContain("## خطاهای رایج و روش تشخیص");
      expect(lesson.body_markdown, lesson.slug).toContain("## مثال هدایت‌شده");
      expect(lesson.body_markdown, lesson.slug).toContain("## تمرین");
      expect(lesson.body_markdown, lesson.slug).toContain("## خودارزیابی");
      expect(lesson.body_markdown, lesson.slug).toContain("## معیار تسلط");
    }
  });

  it("exposes the 35 reviewed AI and systems micro-lessons after publication", async () => {
    const result = await db
      .prepare("SELECT c.slug AS course_slug, l.status, length(trim(l.body_markdown)) AS body_length FROM lessons l INNER JOIN courses c ON c.id = l.course_id WHERE c.slug IN ('ai', 'systems')")
      .all<{ course_slug: string; status: string; body_length: number }>();
    expect(result.results).toHaveLength(35);
    expect(result.results.every((lesson) => lesson.status === "published")).toBe(true);
    expect(result.results.every((lesson) => lesson.body_length > 450)).toBe(true);
    expect(result.results.filter((lesson) => lesson.course_slug === "ai")).toHaveLength(17);
    expect(result.results.filter((lesson) => lesson.course_slug === "systems")).toHaveLength(18);
  });

  it("includes a four-module capstone stage in every learning path", async () => {
    const software = await getPublishedCourseBySlug(db, "software");
    const ai = await getPublishedCourseBySlug(db, "ai");
    const systems = await getPublishedCourseBySlug(db, "systems");
    expect(software?.modules).toHaveLength(4);
    expect(software?.modules[3].title).toContain("StudyTrack");
    expect(ai?.modules).toHaveLength(4);
    expect(ai?.modules[3].lessons).toHaveLength(2);
    expect(systems?.modules).toHaveLength(4);
    expect(systems?.modules[3].lessons).toHaveLength(3);
  });

});
