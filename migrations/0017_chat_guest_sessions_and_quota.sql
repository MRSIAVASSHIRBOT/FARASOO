-- Guest-only chat sessions and atomic daily quota reservations.
-- Stores only token digests and bounded usage metadata; never conversation text.
-- Additive migration. Do not apply to Preview or Production without a separate release review.

CREATE TABLE IF NOT EXISTS chat_guest_sessions (
  session_digest TEXT PRIMARY KEY NOT NULL
    CHECK (
      length(session_digest) = 64
      AND session_digest NOT GLOB '*[^0-9a-f]*'
    ),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  CHECK (expires_at > created_at),
  CHECK (revoked_at IS NULL OR revoked_at >= created_at)
);

CREATE INDEX IF NOT EXISTS idx_chat_guest_sessions_expiry
  ON chat_guest_sessions(expires_at);

CREATE TABLE IF NOT EXISTS chat_guest_quota_windows (
  window_date TEXT NOT NULL
    CHECK (date(window_date) = window_date),
  session_digest TEXT NOT NULL
    REFERENCES chat_guest_sessions(session_digest) ON DELETE CASCADE,
  max_requests INTEGER NOT NULL CHECK (max_requests > 0),
  max_input_characters INTEGER NOT NULL CHECK (max_input_characters > 0),
  max_output_tokens INTEGER NOT NULL CHECK (max_output_tokens > 0),
  used_requests INTEGER NOT NULL DEFAULT 0 CHECK (used_requests >= 0),
  reserved_requests INTEGER NOT NULL DEFAULT 0 CHECK (reserved_requests >= 0),
  used_input_characters INTEGER NOT NULL DEFAULT 0 CHECK (used_input_characters >= 0),
  reserved_input_characters INTEGER NOT NULL DEFAULT 0 CHECK (reserved_input_characters >= 0),
  used_output_tokens INTEGER NOT NULL DEFAULT 0 CHECK (used_output_tokens >= 0),
  reserved_output_tokens INTEGER NOT NULL DEFAULT 0 CHECK (reserved_output_tokens >= 0),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (window_date, session_digest)
);

CREATE INDEX IF NOT EXISTS idx_chat_guest_quota_session_date
  ON chat_guest_quota_windows(session_digest, window_date DESC);

CREATE TABLE IF NOT EXISTS chat_guest_quota_reservations (
  reservation_id TEXT PRIMARY KEY NOT NULL CHECK (length(reservation_id) = 36),
  window_date TEXT NOT NULL,
  session_digest TEXT NOT NULL,
  model_id TEXT NOT NULL CHECK (length(model_id) BETWEEN 1 AND 64),
  provider_id TEXT NOT NULL CHECK (length(provider_id) BETWEEN 1 AND 64),
  input_characters INTEGER NOT NULL CHECK (input_characters BETWEEN 1 AND 48000),
  max_output_tokens INTEGER NOT NULL CHECK (max_output_tokens BETWEEN 1 AND 2048),
  state TEXT NOT NULL CHECK (state IN ('reserved', 'committed', 'released')),
  actual_output_tokens INTEGER,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (window_date, session_digest)
    REFERENCES chat_guest_quota_windows(window_date, session_digest)
    ON DELETE CASCADE,
  CHECK (expires_at > created_at),
  CHECK (
    (state = 'committed' AND actual_output_tokens IS NOT NULL AND actual_output_tokens >= 0)
    OR
    (state <> 'committed' AND actual_output_tokens IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_chat_guest_quota_reservations_expiry
  ON chat_guest_quota_reservations(state, expires_at);

CREATE INDEX IF NOT EXISTS idx_chat_guest_quota_reservations_session
  ON chat_guest_quota_reservations(session_digest, created_at DESC);

-- The INSERT guard checks quota and session validity in the same SQL statement
-- that creates the reservation. The AFTER trigger reserves counters atomically.
CREATE TRIGGER IF NOT EXISTS trg_chat_quota_reservation_guard
BEFORE INSERT ON chat_guest_quota_reservations
BEGIN
  SELECT CASE
    WHEN NOT EXISTS (
      SELECT 1
      FROM chat_guest_sessions AS sessions
      WHERE sessions.session_digest = NEW.session_digest
        AND sessions.revoked_at IS NULL
        AND sessions.expires_at > NEW.created_at
    )
    THEN RAISE(ABORT, 'guest_session_invalid')
  END;

  SELECT CASE
    WHEN NOT EXISTS (
      SELECT 1
      FROM chat_guest_quota_windows AS quota
      WHERE quota.window_date = NEW.window_date
        AND quota.session_digest = NEW.session_digest
        AND quota.used_requests + quota.reserved_requests < quota.max_requests
        AND quota.used_input_characters + quota.reserved_input_characters
              + NEW.input_characters <= quota.max_input_characters
        AND quota.used_output_tokens + quota.reserved_output_tokens
              + NEW.max_output_tokens <= quota.max_output_tokens
    )
    THEN RAISE(ABORT, 'quota_exceeded')
  END;
END;

CREATE TRIGGER IF NOT EXISTS trg_chat_quota_reservation_added
AFTER INSERT ON chat_guest_quota_reservations
BEGIN
  UPDATE chat_guest_quota_windows
  SET
    reserved_requests = reserved_requests + 1,
    reserved_input_characters = reserved_input_characters + NEW.input_characters,
    reserved_output_tokens = reserved_output_tokens + NEW.max_output_tokens,
    updated_at = NEW.created_at
  WHERE window_date = NEW.window_date
    AND session_digest = NEW.session_digest;
END;

-- A reservation can be finalized exactly once. Output usage must not exceed
-- the amount reserved before the provider call.
CREATE TRIGGER IF NOT EXISTS trg_chat_quota_reservation_transition_guard
BEFORE UPDATE OF state ON chat_guest_quota_reservations
BEGIN
  SELECT CASE
    WHEN OLD.state <> 'reserved'
      OR NEW.state NOT IN ('committed', 'released')
    THEN RAISE(ABORT, 'chat_quota_invalid_transition')
  END;

  SELECT CASE
    WHEN NEW.state = 'committed'
      AND (
        NEW.actual_output_tokens IS NULL
        OR NEW.actual_output_tokens < 0
        OR NEW.actual_output_tokens > OLD.max_output_tokens
      )
    THEN RAISE(ABORT, 'chat_quota_output_overrun')
  END;
END;

CREATE TRIGGER IF NOT EXISTS trg_chat_quota_reservation_committed
AFTER UPDATE OF state ON chat_guest_quota_reservations
WHEN OLD.state = 'reserved' AND NEW.state = 'committed'
BEGIN
  UPDATE chat_guest_quota_windows
  SET
    reserved_requests = reserved_requests - 1,
    reserved_input_characters = reserved_input_characters - OLD.input_characters,
    reserved_output_tokens = reserved_output_tokens - OLD.max_output_tokens,
    used_requests = used_requests + 1,
    used_input_characters = used_input_characters + OLD.input_characters,
    used_output_tokens = used_output_tokens + NEW.actual_output_tokens,
    updated_at = NEW.updated_at
  WHERE window_date = OLD.window_date
    AND session_digest = OLD.session_digest;
END;

CREATE TRIGGER IF NOT EXISTS trg_chat_quota_reservation_released
AFTER UPDATE OF state ON chat_guest_quota_reservations
WHEN OLD.state = 'reserved' AND NEW.state = 'released'
BEGIN
  UPDATE chat_guest_quota_windows
  SET
    reserved_requests = reserved_requests - 1,
    reserved_input_characters = reserved_input_characters - OLD.input_characters,
    reserved_output_tokens = reserved_output_tokens - OLD.max_output_tokens,
    updated_at = NEW.updated_at
  WHERE window_date = OLD.window_date
    AND session_digest = OLD.session_digest;
END;
