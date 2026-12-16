/**
 * Read-only D1 repository for public editorial content.
 *
 * This module deliberately exposes no write methods. Editorial mutations must
 * wait for authenticated server actions, role checks, CSRF protection and audit
 * writes to be implemented together.
 */

export type D1Statement = {
  bind(...values: (string | number)[]): D1Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
};

export type EditorialD1 = {
  prepare(query: string): D1Statement;
};

type ArticleRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body_markdown: string;
  telegram_teaser: string;
  published_at: string;
  canonical_url: string | null;
  revision_number: number;
  category: string | null;
};

type SourceRow = {
  id: string;
  article_id: string;
  label: string;
  url: string;
};

export type PublishedArticle = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  telegramTeaser: string;
  publishedAt: string;
  canonicalUrl: string | null;
  revision: number;
  paragraphs: string[];
  category: string;
  readTime: string;
  sources: { label: string; url: string }[];
};

function safeSourceUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function mapPublishedArticle(
  row: ArticleRow,
  sourceRows: SourceRow[],
): PublishedArticle {
  const paragraphs = row.body_markdown
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const wordCount = row.body_markdown.trim().split(/\s+/).filter(Boolean).length;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    telegramTeaser: row.telegram_teaser,
    publishedAt: row.published_at,
    canonicalUrl: row.canonical_url,
    revision: row.revision_number,
    paragraphs,
    category: row.category ?? "خبر",
    readTime: `${Math.max(1, Math.ceil(wordCount / 200))} دقیقه`,
    sources: sourceRows
      .filter((source) => source.article_id === row.id && safeSourceUrl(source.url))
      .map(({ label, url }) => ({ label, url })),
  };
}

const articleColumns = `
  id, slug, title, excerpt, body_markdown, telegram_teaser,
  published_at, canonical_url, revision_number,
  (SELECT tags.label
   FROM article_tag_links AS tag_links
   INNER JOIN article_tags AS tags ON tags.id = tag_links.tag_id
   WHERE tag_links.article_id = articles.id
   ORDER BY tags.label ASC
   LIMIT 1) AS category
`;

async function loadSources(
  db: EditorialD1,
  articleIds: string[],
): Promise<SourceRow[]> {
  if (articleIds.length === 0) return [];
  const placeholders = articleIds.map(() => "?").join(", ");
  const result = await db
    .prepare(`SELECT id, article_id, label, url
             FROM article_sources
             WHERE article_id IN (${placeholders})
             ORDER BY created_at ASC`)
    .bind(...articleIds)
    .all<SourceRow>();
  return result.results;
}

/** Lists only public articles; drafts, review items and archived records never escape. */
export async function listPublishedArticles(
  db: EditorialD1,
  requestedLimit = 20,
): Promise<PublishedArticle[]> {
  if (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 50) {
    throw new RangeError("Article limit must be an integer between 1 and 50");
  }

  const result = await db
    .prepare(`SELECT ${articleColumns}
             FROM articles
             WHERE status = 'published' AND published_at IS NOT NULL
             ORDER BY published_at DESC
             LIMIT ?`)
    .bind(requestedLimit)
    .all<ArticleRow>();

  const rows = result.results;
  const sources = await loadSources(db, rows.map((row) => row.id));
  return rows.map((row) =>
    mapPublishedArticle(row, sources.filter((source) => source.article_id === row.id)),
  );
}

/** Looks up a public article by slug without exposing non-public workflow states. */
export async function getPublishedArticleBySlug(
  db: EditorialD1,
  slug: string,
): Promise<PublishedArticle | undefined> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return undefined;

  const row = await db
    .prepare(`SELECT ${articleColumns}
             FROM articles
             WHERE slug = ? AND status = 'published' AND published_at IS NOT NULL
             LIMIT 1`)
    .bind(slug)
    .first<ArticleRow>();

  if (!row) return undefined;
  const sources = await loadSources(db, [row.id]);
  return mapPublishedArticle(row, sources);
}
