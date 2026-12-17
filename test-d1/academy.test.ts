import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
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

type TestDatabase = {
  prepare(query: string): TestStatement;
};

const db = (env as unknown as { DB: TestDatabase }).DB;

describe("academy repository on the Workers D1 runtime", () => {
  afterEach(async () => {
    await db
      .prepare("UPDATE lessons SET status = 'draft', body_markdown = '' WHERE id = ?")
      .bind("software-lesson-1")
      .run();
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
    expect(courses.map((course) => course.lessons)).toEqual([9, 9, 9]);
  });

  it("loads modules and syllabus titles without exposing draft lesson bodies", async () => {
    const course = await getPublishedCourseBySlug(db, "software");
    expect(course?.modules).toHaveLength(3);
    expect(course?.modules[0]).toMatchObject({
      title: "تفکر محاسباتی",
      outcome: "تبدیل مسئله به الگوریتم",
      lessons: [
        { title: "صورت‌بندی مسئله", available: false, statusLabel: "در حال تدوین" },
        { title: "الگوریتم و شبه‌کد", available: false, statusLabel: "در حال تدوین" },
        { title: "متغیر و نوع داده", available: false, statusLabel: "در حال تدوین" },
      ],
    });
    expect(course?.prerequisites).toContain("آشنایی مقدماتی با رایانه");
    expect(course?.outcomes).toContain("نوشتن برنامه‌های خوانا با Python");
  });

  it("requires both published status and a non-empty body before a lesson is available", async () => {
    await db
      .prepare("UPDATE lessons SET status = 'published', body_markdown = '' WHERE id = ?")
      .bind("software-lesson-1")
      .run();

    const emptyBody = await getPublishedCourseBySlug(db, "software");
    expect(emptyBody?.modules[0].lessons[0].available).toBe(false);

    await db
      .prepare("UPDATE lessons SET body_markdown = ? WHERE id = ?")
      .bind("متن واقعی و بازبینی‌شدهٔ درس", "software-lesson-1")
      .run();

    const completed = await getPublishedCourseBySlug(db, "software");
    expect(completed?.modules[0].lessons[0]).toMatchObject({
      available: true,
      statusLabel: "آمادهٔ یادگیری",
    });
  });

  it("serves a lesson only after its published status and body are both present", async () => {
    const unpublished = await getPublishedLessonBySlug(db, "software", "problem-framing");
    expect(unpublished).toBeUndefined();

    await db
      .prepare("UPDATE lessons SET status = 'published', body_markdown = ? WHERE id = ?")
      .bind("## عنوان درس\n\nاین یک پاراگراف آزمایشی است.", "software-lesson-1")
      .run();

    const lesson = await getPublishedLessonBySlug(db, "software", "problem-framing");
    expect(lesson).toMatchObject({
      slug: "problem-framing",
      courseSlug: "software",
      courseTitle: "پایه‌های مهندسی نرم‌افزار",
      moduleTitle: "تفکر محاسباتی",
      paragraphs: ["## عنوان درس", "این یک پاراگراف آزمایشی است."],
    });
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
});
