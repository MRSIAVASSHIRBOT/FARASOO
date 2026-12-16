-- Operational ledger for editorial administration and Telegram delivery.
-- Additive only. Review and apply to a non-production D1 database first.
-- Never store credentials, bot tokens, session cookies, or private message bodies here.

CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  actor_type TEXT NOT NULL
    CHECK (actor_type IN ('user', 'system')),
  actor_id TEXT,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  request_id TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}'
    CHECK (json_valid(metadata_json)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (
    (actor_type = 'user' AND actor_id IS NOT NULL AND length(trim(actor_id)) > 0)
    OR
    (actor_type = 'system' AND actor_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_audit_events_resource_time
  ON audit_events(resource_type, resource_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_events_actor_time
  ON audit_events(actor_type, actor_id, created_at DESC);

CREATE TABLE IF NOT EXISTS telegram_deliveries (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE RESTRICT,
  destination TEXT NOT NULL,
  article_revision INTEGER NOT NULL DEFAULT 1
    CHECK (article_revision > 0),
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'sending', 'sent', 'failed', 'unknown')),
  idempotency_key TEXT NOT NULL UNIQUE,
  attempt_count INTEGER NOT NULL DEFAULT 0
    CHECK (attempt_count >= 0),
  telegram_message_id TEXT,
  last_error_code TEXT,
  queued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  started_at TEXT,
  sent_at TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(article_id, article_revision, destination),
  CHECK (
    (status = 'sent' AND telegram_message_id IS NOT NULL AND sent_at IS NOT NULL)
    OR status <> 'sent'
  )
);

CREATE INDEX IF NOT EXISTS idx_telegram_deliveries_queue
  ON telegram_deliveries(status, queued_at ASC);

CREATE INDEX IF NOT EXISTS idx_telegram_deliveries_article
  ON telegram_deliveries(article_id, updated_at DESC);

-- Keep the audit trail append-only through ordinary SQL operations.
CREATE TRIGGER IF NOT EXISTS trg_audit_events_no_update
BEFORE UPDATE ON audit_events
BEGIN
  SELECT RAISE(ABORT, 'audit_events is append-only');
END;

CREATE TRIGGER IF NOT EXISTS trg_audit_events_no_delete
BEFORE DELETE ON audit_events
BEGIN
  SELECT RAISE(ABORT, 'audit_events is append-only');
END;
