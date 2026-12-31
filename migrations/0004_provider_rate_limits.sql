-- Per-user API route throttles for provider connection tests and chat calls.
CREATE TABLE IF NOT EXISTS provider_rate_limits (
  bucketKey TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL,
  windowStartedAt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_provider_rate_limits_window ON provider_rate_limits(windowStartedAt);
