-- Align Better Auth's persistent rate-limit table with its expected schema.
-- Preserve existing keys and counters; the new id is populated from the stable key.
ALTER TABLE rateLimit ADD COLUMN id TEXT;
UPDATE rateLimit SET id = key WHERE id IS NULL;
