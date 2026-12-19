-- Editorial workflow metadata and correction history.
-- Review this migration and apply it only to a provisioned non-production D1 database first.

ALTER TABLE articles ADD COLUMN canonical_url TEXT;
ALTER TABLE articles ADD COLUMN reviewed_at TEXT;
ALTER TABLE articles ADD COLUMN archived_at TEXT;
ALTER TABLE articles ADD COLUMN telegram_published_at TEXT;
ALTER TABLE articles ADD COLUMN telegram_message_id TEXT;
ALTER TABLE articles ADD COLUMN revision_number INTEGER NOT NULL DEFAULT 1
  CHECK (revision_number > 0);

CREATE TABLE IF NOT EXISTS article_corrections (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  summary TEXT NOT NULL,
  corrected_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  correction_note TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_article_corrections_article
  ON article_corrections(article_id, corrected_at DESC);

CREATE TABLE IF NOT EXISTS article_tags (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS article_tag_links (
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  tag_id TEXT NOT NULL REFERENCES article_tags(id) ON DELETE CASCADE,
  PRIMARY KEY(article_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_article_tag_links_tag
  ON article_tag_links(tag_id);
