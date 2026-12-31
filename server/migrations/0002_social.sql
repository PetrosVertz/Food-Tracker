-- The Social Hub (src/social.js): who joined, friends, posts, fist bumps, comments, messages to somebody who trains right now.
-- Everything hangs on the person's row in "hubs": when that goes (Leave the Social Hub, Delete Account), the rest goes with it, on both sides.

CREATE TABLE hubs (
  user_id   TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,                 -- the username they picked
  lower     TEXT NOT NULL,                 -- the same in small letters, for looking up
  code      TEXT NOT NULL,                 -- five letters and numbers: name and code together find a person, the name alone does not
  agreed_at INTEGER NOT NULL,
  agreed_to INTEGER NOT NULL,              -- which version of the text (src/social.js HUB)
  card      TEXT,                          -- what friends see on the profile: best lifts, ranks, streak, counts
  face      TEXT,                          -- small profile picture, base64 JPEG
  face_at   INTEGER NOT NULL DEFAULT 0,    -- phones ask for the picture again when this changes
  live      TEXT,                          -- the workout that is going on...
  live_at   INTEGER NOT NULL DEFAULT 0,    -- ...and when the phone last said so
  news      INTEGER NOT NULL DEFAULT 0,    -- bumps and comments on their posts since they last looked at the feed
  day       INTEGER NOT NULL DEFAULT 0,    -- UTC day of the counter below
  did       INTEGER NOT NULL DEFAULT 0     -- what they did in the hub that day (src/social.js MAX.did)
) WITHOUT ROWID;
CREATE UNIQUE INDEX hubs_name ON hubs(lower, code);

-- one row for each side. 'friend' on both, 'asked' / 'waiting' while a request is open, 'blocked' only on the side that blocked
CREATE TABLE links (
  user_id  TEXT NOT NULL REFERENCES hubs(user_id) ON DELETE CASCADE,
  other_id TEXT NOT NULL REFERENCES hubs(user_id) ON DELETE CASCADE,
  state    TEXT NOT NULL,
  muted    INTEGER NOT NULL DEFAULT 0,
  at       INTEGER NOT NULL,
  PRIMARY KEY (user_id, other_id)
) WITHOUT ROWID;
CREATE INDEX links_state ON links(user_id, state, muted, other_id);   -- friends, open requests and blocks are found without reading the others
CREATE INDEX links_other ON links(other_id, state, user_id);

CREATE TABLE posts (
  id      TEXT PRIMARY KEY,                -- made by the phone, so sending it twice makes one post
  user_id TEXT NOT NULL REFERENCES hubs(user_id) ON DELETE CASCADE,
  at      INTEGER NOT NULL,
  body    TEXT NOT NULL,                   -- the workout: name, sets, muscles, plan (cleaned by src/social.js)
  caption TEXT NOT NULL DEFAULT '',
  photo   INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
CREATE INDEX posts_user ON posts(user_id, at);
CREATE INDEX posts_photo ON posts(user_id, at) WHERE photo = 1;

CREATE TABLE photos (
  post_id TEXT PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
  img     TEXT NOT NULL                    -- base64 JPEG, made small by the phone, without place or camera data
) WITHOUT ROWID;

CREATE TABLE bumps (
  post_id  TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id  TEXT NOT NULL REFERENCES hubs(user_id) ON DELETE CASCADE,
  at       INTEGER NOT NULL,
  PRIMARY KEY (post_id, user_id)
) WITHOUT ROWID;
CREATE INDEX bumps_user ON bumps(user_id);

CREATE TABLE comments (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id  TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id  TEXT NOT NULL REFERENCES hubs(user_id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,                  -- whose post it is: they may delete it too
  at       INTEGER NOT NULL,
  text     TEXT NOT NULL
);
CREATE INDEX comments_post ON comments(post_id, id, user_id);
CREATE INDEX comments_user ON comments(user_id, at);

-- messages to a friend who trains. Gone as soon as their phone has them, or after a week
CREATE TABLE pings (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES hubs(user_id) ON DELETE CASCADE,   -- who gets it
  from_id TEXT NOT NULL REFERENCES hubs(user_id) ON DELETE CASCADE,
  kind    TEXT NOT NULL,                   -- 'msg' | 'bump'
  text    TEXT NOT NULL,
  at      INTEGER NOT NULL
);
CREATE INDEX pings_user ON pings(user_id, id);
CREATE INDEX pings_from ON pings(from_id);
