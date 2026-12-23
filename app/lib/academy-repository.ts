/**
 * Read-only D1 repository for the public academy catalogue.
 * Public course pages expose the approved syllabus; lesson bodies remain
 * unavailable until the lesson is published with non-empty content.
 */
import type { EditorialD1 } from "./editorial-repository";

type CourseRow = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  level: string;
  overview: string;
  prerequisites_json: string;
  outcomes_json: string;
  lesson_count: number;
};

type ModuleRow = { id: string; title: string; outcome: string; sort_order: number };
type LessonRow = {
  id: string;
  module_id: string;
  slug: string;
  title: string;
  summary: string;
  status: string;
  has_content: number;
  sort_order: number;
};

export type AcademyLessonPreview = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  available: boolean;
  statusLabel: string;
};

export type AcademyModule = {
  id: string;
  title: string;
  outcome: string;
  lessons: AcademyLessonPreview[];
};

export type PublishedCourse = {
  id: string;
  slug: string;
  title: string;
  description: string;
  level: string;
  lessons: number;
};

export type PublishedCourseDetail = PublishedCourse & {
  overview: string;
  prerequisites: string[];
  outcomes: string[];
  modules: AcademyModule[];
};

function parseStringArray(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function mapCourse(row: CourseRow): PublishedCourse {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.summary,
    level: row.level,
    lessons: row.lesson_count,
  };
}

const courseSelect =
  "SELECT c.id, c.slug, c.title, c.summary, c.level, c.overview, " +
  "c.prerequisites_json, c.outcomes_json, " +
  "(SELECT COUNT(*) FROM lessons AS l WHERE l.course_id = c.id) AS lesson_count " +
  "FROM courses AS c WHERE c.status = 'published'";

export async function listPublishedCourses(db: EditorialD1): Promise<PublishedCourse[]> {
  const result = await db
    .prepare(courseSelect + " ORDER BY c.sort_order ASC, c.title ASC")
    .all<CourseRow>();
  return result.results.map(mapCourse);
}

export async function getPublishedCourseBySlug(
  db: EditorialD1,
  slug: string,
): Promise<PublishedCourseDetail | undefined> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return undefined;

  const row = await db
    .prepare(courseSelect + " AND c.slug = ? LIMIT 1")
    .bind(slug)
    .first<CourseRow>();
  if (!row) return undefined;

  const [moduleResult, lessonResult] = await Promise.all([
    db
      .prepare(
        "SELECT id, title, outcome, sort_order FROM course_modules " +
          "WHERE course_id = ? ORDER BY sort_order ASC",
      )
      .bind(row.id)
      .all<ModuleRow>(),
    db
      .prepare(
        "SELECT id, module_id, slug, title, summary, status, " +
          "CASE WHEN length(trim(body_markdown)) > 0 THEN 1 ELSE 0 END AS has_content, " +
          "sort_order FROM lessons WHERE course_id = ? ORDER BY sort_order ASC",
      )
      .bind(row.id)
      .all<LessonRow>(),
  ]);

  const modules = moduleResult.results.map((module) => ({
    id: module.id,
    title: module.title,
    outcome: module.outcome,
    lessons: lessonResult.results
      .filter((lesson) => lesson.module_id === module.id)
      .map((lesson) => {
        const available = lesson.status === "published" && lesson.has_content === 1;
        return {
          id: lesson.id,
          slug: lesson.slug,
          title: lesson.title,
          summary: lesson.summary,
          available,
          statusLabel: available ? "آمادهٔ یادگیری" : "در حال تدوین",
        };
      }),
  }));

  return {
    ...mapCourse(row),
    overview: row.overview,
    prerequisites: parseStringArray(row.prerequisites_json),
    outcomes: parseStringArray(row.outcomes_json),
    modules,
  };
}


export type PublishedLesson = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  courseSlug: string;
  courseTitle: string;
  courseLevel: string;
  moduleTitle: string | null;
  paragraphs: string[];
  readTime: string;
};

type LessonBodyRow = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body_markdown: string;
  course_slug: string;
  course_title: string;
  course_level: string;
  module_title: string | null;
};

/**
 * Returns a lesson only when its course is public and the lesson is
 * explicitly published with a non-empty body.
 */
export async function getPublishedLessonBySlug(
  db: EditorialD1,
  courseSlug: string,
  lessonSlug: string,
): Promise<PublishedLesson | undefined> {
  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(courseSlug) ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(lessonSlug)
  ) {
    return undefined;
  }

  const row = await db
    .prepare(
      "SELECT l.id, l.slug, l.title, l.summary, l.body_markdown, " +
        "c.slug AS course_slug, c.title AS course_title, c.level AS course_level, " +
        "m.title AS module_title " +
        "FROM lessons AS l " +
        "INNER JOIN courses AS c ON c.id = l.course_id " +
        "LEFT JOIN course_modules AS m ON m.id = l.module_id " +
        "WHERE c.slug = ? AND l.slug = ? " +
        "AND c.status = 'published' AND l.status = 'published' " +
        "AND length(trim(l.body_markdown)) > 0 LIMIT 1",
    )
    .bind(courseSlug, lessonSlug)
    .first<LessonBodyRow>();

  if (!row) return undefined;

  const paragraphs = row.body_markdown
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const wordCount = row.body_markdown.trim().split(/\s+/).filter(Boolean).length;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    courseSlug: row.course_slug,
    courseTitle: row.course_title,
    courseLevel: row.course_level,
    moduleTitle: row.module_title,
    paragraphs,
    readTime: Math.max(1, Math.ceil(wordCount / 200)) + " دقیقه",
  };
}


export type PublishedLessonPath = {
  courseSlug: string;
  lessonSlug: string;
};

/** Lists only lesson URLs whose course and lesson are public and whose body is non-empty. */
export async function listPublishedLessonPaths(
  db: EditorialD1,
): Promise<PublishedLessonPath[]> {
  const result = await db
    .prepare(
      "SELECT c.slug AS course_slug, l.slug AS lesson_slug " +
        "FROM lessons AS l INNER JOIN courses AS c ON c.id = l.course_id " +
        "WHERE c.status = 'published' AND l.status = 'published' " +
        "AND length(trim(l.body_markdown)) > 0 " +
        "ORDER BY c.sort_order ASC, l.sort_order ASC",
    )
    .all<{ course_slug: string; lesson_slug: string }>();

  return result.results
    .filter((row) =>
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.course_slug) &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.lesson_slug),
    )
    .map((row) => ({ courseSlug: row.course_slug, lessonSlug: row.lesson_slug }));
}
