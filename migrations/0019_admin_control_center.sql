-- First-party administrative control center metadata.
-- No API key, password, session token, or provider endpoint is stored here.
-- Provider/model rows remain non-public until a reviewed server-side adapter exists.

CREATE TABLE IF NOT EXISTS admin_settings (
  setting_key TEXT PRIMARY KEY
    CHECK (setting_key IN ('guest_chat_quota', 'site_maintenance')),
  value_json TEXT NOT NULL CHECK (json_valid(value_json)),
  updated_by TEXT NOT NULL CHECK (length(trim(updated_by)) BETWEEN 1 AND 254),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO admin_settings (setting_key, value_json, updated_by)
VALUES
  ('guest_chat_quota',
   '{"maxRequestsPerUtcDay":20,"maxInputCharactersPerUtcDay":10000,"maxOutputTokensPerUtcDay":2048}',
   'system'),
  ('site_maintenance',
   '{"enabled":false,"message":"فراسو موقتاً در حال به‌روزرسانی است."}',
   'system');

CREATE TABLE IF NOT EXISTS chat_admin_providers (
  provider_id TEXT PRIMARY KEY
    CHECK (length(provider_id) BETWEEN 1 AND 64)
    CHECK (provider_id NOT GLOB '*[^a-z0-9._-]*'),
  display_name TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 100),
  provider_family TEXT NOT NULL
    CHECK (provider_family IN ('deepseek', 'workers_ai', 'openai_compatible')),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending_review', 'disabled')),
  credential_state TEXT NOT NULL DEFAULT 'not_configured'
    CHECK (credential_state IN ('not_configured', 'server_secret_required', 'review_required')),
  created_by TEXT NOT NULL CHECK (length(trim(created_by)) BETWEEN 1 AND 254),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_chat_admin_providers_status
  ON chat_admin_providers(status, updated_at DESC);

CREATE TABLE IF NOT EXISTS chat_admin_models (
  model_id TEXT PRIMARY KEY
    CHECK (length(model_id) BETWEEN 1 AND 64)
    CHECK (model_id NOT GLOB '*[^a-z0-9._-]*'),
  provider_id TEXT NOT NULL
    REFERENCES chat_admin_providers(provider_id) ON DELETE RESTRICT,
  provider_model_id TEXT NOT NULL
    CHECK (length(trim(provider_model_id)) BETWEEN 1 AND 128),
  display_name TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 120),
  max_output_tokens INTEGER NOT NULL
    CHECK (max_output_tokens BETWEEN 1 AND 2048),
  context_window_tokens INTEGER
    CHECK (context_window_tokens IS NULL OR context_window_tokens BETWEEN 1 AND 1000000),
  guest_max_requests_per_utc_day INTEGER NOT NULL
    CHECK (guest_max_requests_per_utc_day BETWEEN 1 AND 10000),
  guest_max_input_characters_per_utc_day INTEGER NOT NULL
    CHECK (guest_max_input_characters_per_utc_day BETWEEN 1 AND 1000000),
  guest_max_output_tokens_per_utc_day INTEGER NOT NULL
    CHECK (guest_max_output_tokens_per_utc_day BETWEEN 1 AND 1000000),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending_review', 'disabled')),
  created_by TEXT NOT NULL CHECK (length(trim(created_by)) BETWEEN 1 AND 254),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(provider_id, provider_model_id)
);

CREATE INDEX IF NOT EXISTS idx_chat_admin_models_provider_status
  ON chat_admin_models(provider_id, status, updated_at DESC);
