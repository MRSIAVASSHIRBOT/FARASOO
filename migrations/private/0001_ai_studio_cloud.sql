-- Additive private AI Studio data tables. Apply ONLY to the dedicated PRIVATE_DB.
-- These tables are owner-scoped and cascade when the verified account is deleted.
CREATE TABLE IF NOT EXISTS ai_studio_memories (
  id TEXT PRIMARY KEY NOT NULL,
  ownerUserId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
  content TEXT NOT NULL CHECK(length(content) BETWEEN 1 AND 12000),
  tagsJson TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(tagsJson)),
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_studio_memories_owner_updated
  ON ai_studio_memories(ownerUserId, updatedAt DESC);
CREATE TABLE IF NOT EXISTS ai_studio_knowledge (
  id TEXT PRIMARY KEY NOT NULL,
  ownerUserId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
  content TEXT NOT NULL CHECK(length(content) BETWEEN 1 AND 32000),
  sourceName TEXT,
  contentHash TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_studio_knowledge_owner_updated
  ON ai_studio_knowledge(ownerUserId, updatedAt DESC);
