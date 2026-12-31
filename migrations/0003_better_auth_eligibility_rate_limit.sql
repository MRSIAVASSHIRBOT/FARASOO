-- Better Auth server-owned adult self-attestation fields and persistent rate-limit storage.
-- adultConfirmedAt and termsVersion are set only by the custom registration route.
ALTER TABLE user ADD COLUMN adultConfirmedAt TEXT;
ALTER TABLE user ADD COLUMN termsVersion TEXT;

CREATE TABLE IF NOT EXISTS rateLimit (
  key TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL,
  lastRequest INTEGER NOT NULL
);
