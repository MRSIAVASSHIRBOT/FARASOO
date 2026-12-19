import type { EditorialD1 } from "./editorial-repository";

export type PublicSearchKind = "article" | "course" | "lesson";

export type PublicSearchResult = {
  kind: PublicSearchKind;
  label: string;
  title: string;
  summary: string;
  href: string;
  publishedAt: string | null;
};

type SearchRow = {
  kind: string;
  slug: string;
  course_slug: string | null;
  title: string;
  summary: string;
  published_at: string | null;
};

const SAFE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_QUERY_LENGTH = 80;
const MAX_RESULTS = 50;

/**
 * Normalizes user-controlled query text before it reaches SQL.
 * SQL values are still always bound; no query text is interpolated.
 */
export function normalizePublicSearchQuery(value: string | null | undefined): string {
  if (typeof value !== "string") return "";

  const normalized = value
    .replace(/[\u0000-\u001f\u007f-\u009f]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();

  const length = Array.from(normalized).length;
  if (length < 2 || length > MAX_QUERY_LENGTH) return "";
  return normalized;
}

function mapSearchRow(row: SearchRow): PublicSearchResult | undefined {
  if (row.kind === "article" && SAFE_SLUG.test(row.slug)) {
    return {
      kind: "article",
      label: "مقاله",
      title: row.title,
      summary: row.summary,
      href: `/news/${row.slug}`,
      publishedAt: row.published_at,
    };
  }

  if (row.kind === "course" && SAFE_SLUG.test(row.slug)) {
    return {
      kind: "course",
      label: "مسیر آموزشی",
      title: row.title,
      summary: row.summary,
      href: `/academy/${row.slug}`,
      publishedAt: null,
    };
  }

  if (
    row.kind === "lesson" &&
    row.course_slug &&
    SAFE_SLUG.test(row.course_slug) &&
    SAFE_SLUG.test(row.slug)
  ) {
    return {
      kind: "lesson",
      label: "درس",
      title: row.title,
      summary: row.summary,
      href: `/academy/${row.course_slug}/${row.slug}`,
      publishedAt: null,
    };
  }

  return undefined;
}

/**
 * Searches only published public content. Draft, review and archived records
 * are excluded in SQL, before result mapping. Search input is always bound.
 */
export async function searchPublicContent(
  db: EditorialD1,
  rawQuery: string,
  requestedLimit = 30,
): Promise<PublicSearchResult[]> {
  if (
    !Number.isInteger(requestedLimit) ||
    requestedLimit < 1 ||
    requestedLimit > MAX_RESULTS
  ) {
    throw new RangeError("Search result limit must be an integer between 1 and 50");
  }

  const query = normalizePublicSearchQuery(rawQuery);
  if (!query) return [];

  const result = await db
    .prepare(
      "SELECT kind, slug, course_slug, title, summary, published_at FROM (" +
        " SELECT 'article' AS kind, slug, NULL AS course_slug, title, excerpt AS summary, published_at " +
        " FROM articles WHERE status = 'published' AND published_at IS NOT NULL " +
        " AND (instr(lower(title), lower(?)) > 0 OR instr(lower(excerpt), lower(?)) > 0 " +
        " OR instr(lower(body_markdown), lower(?)) > 0) " +
        " UNION ALL " +
        " SELECT 'course' AS kind, slug, NULL AS course_slug, title, summary, NULL AS published_at " +
        " FROM courses WHERE status = 'published' " +
        " AND (instr(lower(title), lower(?)) > 0 OR instr(lower(summary), lower(?)) > 0 " +
        " OR instr(lower(overview), lower(?)) > 0) " +
        " UNION ALL " +
        " SELECT 'lesson' AS kind, l.slug, c.slug AS course_slug, l.title, " +
        " COALESCE(NULLIF(l.summary, ''), c.summary) AS summary, NULL AS published_at " +
        " FROM lessons AS l INNER JOIN courses AS c ON c.id = l.course_id " +
        " WHERE c.status = 'published' AND l.status = 'published' " +
        " AND length(trim(l.body_markdown)) > 0 " +
        " AND (instr(lower(l.title), lower(?)) > 0 OR instr(lower(l.summary), lower(?)) > 0 " +
        " OR instr(lower(l.body_markdown), lower(?)) > 0)" +
        ") ORDER BY CASE kind WHEN 'article' THEN 0 WHEN 'lesson' THEN 1 ELSE 2 END, title COLLATE NOCASE " +
        "LIMIT ?",
    )
    .bind(
      query, query, query,
      query, query, query,
      query, query, query,
      requestedLimit,
    )
    .all<SearchRow>();

  return result.results
    .map(mapSearchRow)
    .filter((item): item is PublicSearchResult => item !== undefined);
}
