-- Food Track server, first tables. Never edit a migration that has been deployed: add the next number.

CREATE TABLE users (
  id          TEXT PRIMARY KEY,
  created_at  INTEGER NOT NULL,
  schema      INTEGER NOT NULL DEFAULT 0,   -- highest Store.SCHEMA any of their devices has pushed
  seq         INTEGER NOT NULL DEFAULT 0,   -- number of the last change; goes up by one per pushed record
  day         INTEGER NOT NULL DEFAULT 0,   -- UTC day the two counters below belong to
  day_changes INTEGER NOT NULL DEFAULT 0,
  day_bytes   INTEGER NOT NULL DEFAULT 0,
  name        TEXT,                         -- shown in the control room only: from Google, or typed there
  last_seen   INTEGER NOT NULL DEFAULT 0,   -- to the hour
  blocked     INTEGER NOT NULL DEFAULT 0,
  -- this person's own AI limits; NULL = the general setting
  ai_on       INTEGER,
  ai_day      INTEGER,                      -- requests a day
  ai_month    INTEGER,                      -- millionths of a dollar a month
  ai_used_day INTEGER NOT NULL DEFAULT 0,   -- UTC day of the counter below
  ai_used     INTEGER NOT NULL DEFAULT 0,
  ai_bonus       INTEGER NOT NULL DEFAULT 0,   -- extra allowance given in the control room, millionths of a dollar...
  ai_bonus_month TEXT,                         -- ...for this month only
  waiting     INTEGER NOT NULL DEFAULT 0,      -- 1 = new here, and waits for the owner's OK for the AI
  memo        TEXT                             -- the owner's own note about this person
);

-- how a person signs in. Never an email: only the provider's own id for them.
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
  expires_at INTEGER NOT NULL,
  app        TEXT,                 -- what the app says it is, e.g. "ios/0.9.1"
  created_at INTEGER NOT NULL DEFAULT 0,
  used_at    INTEGER NOT NULL DEFAULT 0   -- to the hour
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

-- the days a person used the app (UTC day numbers), for "active people" in the control room
CREATE TABLE active_days (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day     INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
) WITHOUT ROWID;
CREATE INDEX active_days_day ON active_days(day);

-- AI use of one person: counts and cost only, never a question, an answer or a photo
CREATE TABLE ai_usage (
  user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day      INTEGER NOT NULL,        -- UTC day number
  model    TEXT NOT NULL,
  job      TEXT NOT NULL,           -- which helper asked, from the fixed list in src/ai.js
  requests INTEGER NOT NULL, failed INTEGER NOT NULL,
  refused  INTEGER NOT NULL,        -- stopped by a limit before reaching Claude (not in requests)
  tok_in   INTEGER NOT NULL, tok_out INTEGER NOT NULL,
  micros   INTEGER NOT NULL,        -- cost in millionths of a dollar
  ms       INTEGER NOT NULL,        -- time until the whole answer was there, added up
  PRIMARY KEY (user_id, day, model, job)
) WITHOUT ROWID;

-- the same for everybody together: quick to read, and it stays right when an account is deleted
CREATE TABLE ai_days (
  day      INTEGER NOT NULL,
  model    TEXT NOT NULL,
  job      TEXT NOT NULL,
  requests INTEGER NOT NULL, failed INTEGER NOT NULL, refused INTEGER NOT NULL,
  tok_in   INTEGER NOT NULL, tok_out INTEGER NOT NULL,
  micros   INTEGER NOT NULL, ms INTEGER NOT NULL,
  PRIMARY KEY (day, model, job)
) WITHOUT ROWID;

-- how busy the server is, per hour. No addresses, no people.
CREATE TABLE traffic (
  day      INTEGER NOT NULL,
  hour     INTEGER NOT NULL,        -- UTC
  area     TEXT NOT NULL,           -- 'account' | 'signin' | 'sync' | 'ai' | 'door' (wrong control room password)
  requests INTEGER NOT NULL,
  refused  INTEGER NOT NULL,        -- answered 4xx
  errors   INTEGER NOT NULL,        -- answered 5xx
  ms       INTEGER NOT NULL,        -- time until the answer began, added up
  PRIMARY KEY (day, hour, area)
) WITHOUT ROWID;

-- month totals, so a limit is checked by reading two rows. user_id '' = everybody (stays right when an account is deleted)
CREATE TABLE ai_month (
  month    TEXT NOT NULL,           -- "2026-12"
  user_id  TEXT NOT NULL,
  requests INTEGER NOT NULL,
  micros   INTEGER NOT NULL,
  PRIMARY KEY (month, user_id)
) WITHOUT ROWID;

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;

-- what happened: problems, people joining, limits reached, changes made in the control room; the newest 1000 are kept
CREATE TABLE events (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      INTEGER NOT NULL,
  kind    TEXT NOT NULL,            -- 'error' | 'ai' | 'person' | 'control'
  user_id TEXT,
  text    TEXT NOT NULL
);
