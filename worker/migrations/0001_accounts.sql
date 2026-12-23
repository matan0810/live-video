-- Accounts and their sessions. Nothing names a person: an account is a keyed hash of Google's
-- id, and every token is kept as its keyed hash (worker/src/pepper.ts).
-- Append-only: once deployed, a change is a new file.

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  -- When the account was last used: one left idle for 24 months is deleted (cleanup.ts).
  last_seen_at INTEGER NOT NULL
);
CREATE INDEX users_last_seen ON users (last_seen_at);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions (user);
CREATE INDEX sessions_expires ON sessions (expires_at);

-- A sign-in under way, while the person is at Google: at most ten minutes. `device` is the
-- SHA-256 of a random secret the browser keeps, so only that browser can finish it.
CREATE TABLE sign_ins (
  state_hash TEXT PRIMARY KEY,
  verifier TEXT NOT NULL,
  device TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX sign_ins_created ON sign_ins (created_at);

-- The one-time code a finished sign-in hands the site, traded for the session within two minutes.
CREATE TABLE sign_in_codes (
  code_hash TEXT PRIMARY KEY,
  user TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  device TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX sign_in_codes_user ON sign_in_codes (user);
CREATE INDEX sign_in_codes_created ON sign_in_codes (created_at);
