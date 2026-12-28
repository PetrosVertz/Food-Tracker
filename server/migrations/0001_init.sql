-- Food Track server, first tables. Never edit a migration that has been deployed: add the next number.

CREATE TABLE users (
  id          TEXT PRIMARY KEY,
  created_at  INTEGER NOT NULL,
  schema      INTEGER NOT NULL DEFAULT 0,   -- highest Store.SCHEMA any of their devices has pushed
  seq         INTEGER NOT NULL DEFAULT 0,   -- number of the last change; goes up by one per pushed record
  day         INTEGER NOT NULL DEFAULT 0,   -- UTC day the two counters below belong to
  day_changes INTEGER NOT NULL DEFAULT 0,
  day_bytes   INTEGER NOT NULL DEFAULT 0
);

-- how a person signs in. No name, no email: only the provider's own id for them.
CREATE TABLE identities (
  provider TEXT NOT NULL,
  subject  TEXT NOT NULL,
  user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (provider, subject)
) WITHOUT ROWID;
CREATE INDEX identities_user ON identities(user_id);

-- one row per signed-in device. Only a fingerprint of the token is kept.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX sessions_user ON sessions(user_id);

-- the synced records: same names and record keys as ft.sync.v1 in js/platform/store.js
CREATE TABLE records (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  key        TEXT NOT NULL,
  value      TEXT,                 -- JSON; NULL = deleted (a tombstone)
  updated_at INTEGER NOT NULL,     -- the device's change time (ms), never later than the server's clock
  seq        INTEGER NOT NULL,
  PRIMARY KEY (user_id, name, key)
) WITHOUT ROWID;
CREATE INDEX records_seq ON records(user_id, seq);
