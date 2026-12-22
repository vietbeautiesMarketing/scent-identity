-- Optional Google sign-in + cloud progress saving.
-- Guests never touch these tables.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                       -- Google `sub`
  display_name TEXT,
  email TEXT NULL,                           -- only stored while marketing_opt_in = 1
  marketing_opt_in INTEGER NOT NULL DEFAULT 0,
  opt_in_at INTEGER NULL,
  created_at INTEGER NOT NULL,
  last_login_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,               -- SHA-256 hex of the bearer token
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id
  ON sessions (user_id);

CREATE TABLE IF NOT EXISTS progress (
  user_id TEXT PRIMARY KEY,
  updated_at INTEGER NOT NULL,
  payload_json TEXT NOT NULL
);
