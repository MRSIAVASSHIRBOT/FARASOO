-- Private identity and provider credential vault schema.
-- Apply only to PRIVATE_DB; never apply to the public editorial DB.
-- Better Auth core tables use the canonical model/field names.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS user (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  emailVerified INTEGER NOT NULL DEFAULT 0,
  image TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expiresAt TEXT NOT NULL,
  ipAddress TEXT,
  userAgent TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_session_userId ON session(userId);
CREATE INDEX IF NOT EXISTS idx_session_expiresAt ON session(expiresAt);

CREATE TABLE IF NOT EXISTS account (
  id TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  accountId TEXT NOT NULL,
  providerId TEXT NOT NULL,
  accessToken TEXT,
  refreshToken TEXT,
  idToken TEXT,
  accessTokenExpiresAt TEXT,
  refreshTokenExpiresAt TEXT,
  scope TEXT,
  password TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_account_userId ON account(userId);
CREATE INDEX IF NOT EXISTS idx_account_provider ON account(providerId, accountId);

CREATE TABLE IF NOT EXISTS verification (
  id TEXT PRIMARY KEY NOT NULL,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  expiresAt TEXT NOT NULL,
  createdAt TEXT,
  updatedAt TEXT
);
CREATE INDEX IF NOT EXISTS idx_verification_identifier ON verification(identifier);

-- Provider credentials are always envelope-encrypted in the application layer.
-- No plaintext API-key column exists in this schema.
CREATE TABLE IF NOT EXISTS provider_connections (
  id TEXT PRIMARY KEY NOT NULL,
  ownerUserId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  providerKey TEXT NOT NULL,
  displayName TEXT NOT NULL,
  keyId TEXT NOT NULL,
  credentialCiphertext TEXT NOT NULL,
  credentialNonce TEXT NOT NULL,
  wrappedDek TEXT NOT NULL,
  wrapNonce TEXT NOT NULL,
  defaultModel TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'needs_reauth')),
  lastTestAt TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_provider_connections_owner ON provider_connections(ownerUserId, updatedAt DESC);
CREATE INDEX IF NOT EXISTS idx_provider_connections_provider ON provider_connections(ownerUserId, providerKey);

CREATE TABLE IF NOT EXISTS provider_usage_events (
  id TEXT PRIMARY KEY NOT NULL,
  ownerUserId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  connectionId TEXT REFERENCES provider_connections(id) ON DELETE SET NULL,
  providerKey TEXT NOT NULL,
  modelId TEXT NOT NULL,
  inputTokens INTEGER NOT NULL DEFAULT 0,
  outputTokens INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('success', 'error', 'rejected')),
  durationMs INTEGER,
  createdAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_provider_usage_owner_created ON provider_usage_events(ownerUserId, createdAt DESC);

CREATE TABLE IF NOT EXISTS auth_audit_events (
  id TEXT PRIMARY KEY NOT NULL,
  userId TEXT REFERENCES user(id) ON DELETE SET NULL,
  eventType TEXT NOT NULL,
  metadataJson TEXT NOT NULL DEFAULT '{}',
  createdAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auth_audit_user_created ON auth_audit_events(userId, createdAt DESC);
