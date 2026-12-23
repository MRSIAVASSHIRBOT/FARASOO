-- Shared per-Provider UTC-day quota windows for Guest Chat.
-- Limits are server-owned usage ceilings, not dollar-cost estimates.
-- Additive migration. Apply only to isolated Preview until a release review.

CREATE TABLE IF NOT EXISTS chat_provider_quota_windows (
  window_date TEXT NOT NULL CHECK (date(window_date) = window_date),
  provider_id TEXT NOT NULL CHECK (length(provider_id) BETWEEN 1 AND 64),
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
  PRIMARY KEY (window_date, provider_id)
);

CREATE INDEX IF NOT EXISTS idx_chat_provider_quota_date
  ON chat_provider_quota_windows(window_date DESC, provider_id);

-- A reservation requires a server-configured provider budget and must fit
-- both the per-session window (Migration 0017) and the shared Provider window.
CREATE TRIGGER IF NOT EXISTS trg_chat_provider_quota_reservation_guard
BEFORE INSERT ON chat_guest_quota_reservations
BEGIN
  SELECT CASE
    WHEN NOT EXISTS (
      SELECT 1 FROM chat_provider_quota_windows AS quota
      WHERE quota.window_date = NEW.window_date
        AND quota.provider_id = NEW.provider_id
    )
    THEN RAISE(ABORT, 'provider_quota_unconfigured')
  END;

  SELECT CASE
    WHEN NOT EXISTS (
      SELECT 1 FROM chat_provider_quota_windows AS quota
      WHERE quota.window_date = NEW.window_date
        AND quota.provider_id = NEW.provider_id
        AND quota.used_requests + quota.reserved_requests < quota.max_requests
        AND quota.used_input_characters + quota.reserved_input_characters
              + NEW.input_characters <= quota.max_input_characters
        AND quota.used_output_tokens + quota.reserved_output_tokens
              + NEW.max_output_tokens <= quota.max_output_tokens
    )
    THEN RAISE(ABORT, 'provider_quota_exceeded')
  END;
END;

CREATE TRIGGER IF NOT EXISTS trg_chat_provider_quota_reservation_added
AFTER INSERT ON chat_guest_quota_reservations
BEGIN
  UPDATE chat_provider_quota_windows
  SET
    reserved_requests = reserved_requests + 1,
    reserved_input_characters = reserved_input_characters + NEW.input_characters,
    reserved_output_tokens = reserved_output_tokens + NEW.max_output_tokens,
    updated_at = NEW.created_at
  WHERE window_date = NEW.window_date
    AND provider_id = NEW.provider_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_chat_provider_quota_reservation_committed
AFTER UPDATE OF state ON chat_guest_quota_reservations
WHEN OLD.state = 'reserved' AND NEW.state = 'committed'
BEGIN
  UPDATE chat_provider_quota_windows
  SET
    reserved_requests = reserved_requests - 1,
    reserved_input_characters = reserved_input_characters - OLD.input_characters,
    reserved_output_tokens = reserved_output_tokens - OLD.max_output_tokens,
    used_requests = used_requests + 1,
    used_input_characters = used_input_characters + OLD.input_characters,
    used_output_tokens = used_output_tokens + NEW.actual_output_tokens,
    updated_at = NEW.updated_at
  WHERE window_date = OLD.window_date
    AND provider_id = OLD.provider_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_chat_provider_quota_reservation_released
AFTER UPDATE OF state ON chat_guest_quota_reservations
WHEN OLD.state = 'reserved' AND NEW.state = 'released'
BEGIN
  UPDATE chat_provider_quota_windows
  SET
    reserved_requests = reserved_requests - 1,
    reserved_input_characters = reserved_input_characters - OLD.input_characters,
    reserved_output_tokens = reserved_output_tokens - OLD.max_output_tokens,
    updated_at = NEW.updated_at
  WHERE window_date = OLD.window_date
    AND provider_id = OLD.provider_id;
END;

-- If a Guest session is deleted while a reservation is still pending,
-- its reservation row is removed by ON DELETE CASCADE. Release the shared
-- Provider window as part of that cascade so no aggregate budget leaks.
CREATE TRIGGER IF NOT EXISTS trg_chat_provider_quota_reservation_deleted
AFTER DELETE ON chat_guest_quota_reservations
WHEN OLD.state = 'reserved'
BEGIN
  UPDATE chat_provider_quota_windows
  SET
    reserved_requests = reserved_requests - 1,
    reserved_input_characters = reserved_input_characters - OLD.input_characters,
    reserved_output_tokens = reserved_output_tokens - OLD.max_output_tokens,
    updated_at = datetime('now')
  WHERE window_date = OLD.window_date
    AND provider_id = OLD.provider_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_chat_quota_reservation_identity_immutable
BEFORE UPDATE OF reservation_id, window_date, session_digest, model_id, provider_id,
                 input_characters, max_output_tokens, created_at, expires_at
ON chat_guest_quota_reservations
WHEN NEW.reservation_id <> OLD.reservation_id
  OR NEW.window_date <> OLD.window_date
  OR NEW.session_digest <> OLD.session_digest
  OR NEW.model_id <> OLD.model_id
  OR NEW.provider_id <> OLD.provider_id
  OR NEW.input_characters <> OLD.input_characters
  OR NEW.max_output_tokens <> OLD.max_output_tokens
  OR NEW.created_at <> OLD.created_at
  OR NEW.expires_at <> OLD.expires_at
BEGIN
  SELECT RAISE(ABORT, 'chat_quota_reservation_identity_immutable');
END;
