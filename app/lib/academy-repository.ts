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
