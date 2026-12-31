// The online copy: a phone pushes the records it changed and pulls what the person's other phones changed. Record names, keys and change
// times are the ones Store keeps in ft.sync.v1 (js/platform/store.js); the app's side is js/platform/online-copy.js. The newer change of a
// record wins; a delete is a change too. Only for somebody who said yes to it (src/accounts.js copyConsent).
import { ApiError, json, readJson } from './http.js';
import { copySince, whoIs } from './accounts.js';
import { dayNo } from './settings.js';

// = the names Store copies (Store.copy.names; the test compares the two lists). Phone-only data (keys, chats, settings, a running workout) is refused.
export const NAMES = new Set(['foods', 'meals', 'supps', 'suppLog', 'fridge', 'groc', 'dayLog', 'days', 'targets', 'plans', 'weights', 'sleepLog', 'profile',
  'exCustom', 'tpls', 'gymPlan', 'sessions', 'comeback', 'exGear', 'combos', 'logPhr', 'foodFix', 'streak']);
export const MAX_CHANGES = 500, MAX_BYTES = 512 * 1024;            // one push
export const DAY_CHANGES = 10000, DAY_BYTES = 20 * 1024 * 1024;   // one account, one UTC day; everybody together: settings.js syncDay
export const MAX_STORED = 8 * 1024 * 1024;   // one account in all: a phone cannot hold more either (about 5 MB), and 50 accounts fit into the free 500 MB
const PAGE_ROWS = 500, PAGE_CHARS = 256 * 1024;   // one answer: small enough for the 10 ms of work a request may take on the free plan

const mayCopy = (set, user) => { if (!set.syncOn) throw new ApiError(403, 'sync_off'); if (!copySince(user)) throw new ApiError(403, 'sync_consent'); };
// room for `size` more bytes? The running number only grows, so it is counted again when it comes near the end. → the number to go on with
async function roomFor(user, size, env) {
  if (user.stored + size <= MAX_STORED) return user.stored;
  const real = await env.DB.prepare('SELECT coalesce(sum(length(CAST(value AS BLOB)) + length(CAST(key AS BLOB)) + 60), 0) AS n FROM records WHERE user_id = ?').bind(user.id).first('n');
  if (real + size > MAX_STORED) throw new ApiError(413, 'store_full');
  return real;
}

// An older app version must not write into, or read, data of a newer shape. Phone apps update later than the website, so this will happen.
function checkSchema(user, schema) {
  if (!Number.isInteger(schema) || schema < 1 || schema > 100000) throw new ApiError(400, 'bad_schema');
  if (schema < user.schema) throw new ApiError(409, 'update_app', { schema: user.schema });
}

// POST /v1/sync/push  { schema, changes: [{ name, key, at, value } | { name, key, at, deleted: true }] }  → { seq }
export const pushAlso = db => db.prepare('SELECT changes FROM copy_days WHERE day = ?').bind(dayNo());
export async function push(req, user, env) {
  const { body, size } = await readJson(req, MAX_BYTES), now = Date.now(), today = dayNo(now), set = user.set;
  mayCopy(set, user); checkSchema(user, body.schema);
  const list = body.changes;
  if (!Array.isArray(list) || list.length > MAX_CHANGES) throw new ApiError(400, 'bad_changes');
  if (!list.length) return json({ seq: user.seq });
  const rows = list.map((c, i) => {
    const del = !!c && c.deleted === true;
    if (!c || !NAMES.has(c.name) || typeof c.key !== 'string' || !c.key || c.key.length > 300 || !Number.isSafeInteger(c.at) || c.at < 0 || del === (c.value !== undefined))
      throw new ApiError(400, 'bad_change', { index: i });
    return [c.name, c.key, del ? null : JSON.stringify(c.value), Math.min(c.at, now)];   // a phone with a wrong, future clock must not win forever
  });
  const same = user.day === today;
  if ((same ? user.day_changes : 0) + rows.length > DAY_CHANGES || (same ? user.day_bytes : 0) + size > DAY_BYTES) throw new ApiError(429, 'daily_limit');
  // one person's first copy must not use up the free day that sign-in and the AI need too
  if ((user.also.length ? user.also[0].changes : 0) + rows.length > set.syncDay) throw new ApiError(429, 'copy_busy');
  const stored = await roomFor(user, size, env);
  // one transaction: number the changes, keep the newer ones, move the counters. The yes, and the room of this person's day, are asked for again: many requests in the same moment cannot pass them together
  const ROOM = `u.id = ?2 AND u.copy_at = ?3 AND CASE WHEN u.day = ?4 THEN u.day_changes ELSE 0 END + ?5 <= ${DAY_CHANGES} AND CASE WHEN u.day = ?4 THEN u.day_bytes ELSE 0 END + ?6 <= ${DAY_BYTES} AND u.stored - ?7 + ?6 <= ${MAX_STORED}`;
  const room = [user.id, user.copy_at, today, rows.length, size, user.stored - stored];
  const done = await env.DB.batch([
    env.DB.prepare(`INSERT INTO records (user_id, name, key, value, updated_at, seq)
      SELECT u.id, j.value ->> 0, j.value ->> 1, j.value ->> 2, j.value ->> 3, u.seq + j.key + 1
      FROM json_each(?1) j JOIN users u ON ${ROOM} WHERE true
      ON CONFLICT (user_id, name, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, seq = excluded.seq
      WHERE excluded.updated_at > records.updated_at`).bind(JSON.stringify(rows), ...room),
    env.DB.prepare(`UPDATE users AS u SET seq = seq + ?5, schema = max(schema, ?1),
      day_changes = CASE WHEN day = ?4 THEN day_changes ELSE 0 END + ?5, day_bytes = CASE WHEN day = ?4 THEN day_bytes ELSE 0 END + ?6, day = ?4,
      stored = stored - ?7 + ?6 WHERE ${ROOM} RETURNING seq`).bind(body.schema, ...room),
    env.DB.prepare('INSERT INTO copy_days (day, changes, bytes) VALUES (?, ?, ?) ON CONFLICT (day) DO UPDATE SET changes = changes + excluded.changes, bytes = bytes + excluded.bytes').bind(today, rows.length, size),
  ]);
  // the copy this phone wrote to is not there any more. Is there a new one (another phone said yes again, or the database went back in time)? Then the phone must not think its person said no: it reads again and finds out
  if (!done[1].results.length) { const u = await env.DB.prepare('SELECT copy_at, copy_to FROM users WHERE id = ?').bind(user.id).first(), since = u && copySince(u); throw !since ? new ApiError(403, 'sync_consent') : since !== user.copy_at ? new ApiError(409, 'copy_new') : new ApiError(429, 'slow_down'); }   // the last: too much at once, in a minute there is a clear answer
  return json({ seq: done[1].results[0].seq });
}

const sinceOf = url => { const v = url.searchParams.get('since') || ''; return /^\d{1,15}$/.test(v) ? +v : NaN; };
/** one page of somebody's records, oldest change first. It stops at PAGE_ROWS records or about PAGE_CHARS of text, but always holds at least one record */
export const pageAlso = url => (db, session) => Number.isNaN(sinceOf(url)) ? null : db.prepare(`SELECT name, key, value, updated_at, seq, upto FROM (
      SELECT *, sum(coalesce(length(value), 0)) OVER (ORDER BY seq ROWS UNBOUNDED PRECEDING) AS upto
      FROM (SELECT * FROM records WHERE user_id = ${whoIs(1)} AND seq > ?2 ORDER BY seq LIMIT ${PAGE_ROWS}))
    WHERE upto - coalesce(length(value), 0) < ${PAGE_CHARS} ORDER BY seq LIMIT ${PAGE_ROWS}`).bind(session, sinceOf(url));
// → { changes, next, more }
async function page(url, user) {
  const since = sinceOf(url), results = user.also; if (Number.isNaN(since)) throw new ApiError(400, 'bad_since');
  const more = results.length === PAGE_ROWS || (results.length > 0 && results[results.length - 1].upto >= PAGE_CHARS);   // a full page: there may be more. At worst the phone asks once for nothing
  // the values are JSON text already: joined as they are, not read and written again
  const changes = results.map(r => `{"name":${JSON.stringify(r.name)},"key":${JSON.stringify(r.key)},"at":${r.updated_at},${r.value === null ? '"deleted":true' : `"value":${r.value}`}}`);
  // the last page ends at the account's own number, read in the same moment as the records: a phone that just pushed does not get its own changes back
  return json(`{"changes":[${changes.join(',')}],"next":${Math.max(since, results.length ? results[results.length - 1].seq : 0, more ? 0 : user.seq)},"more":${more},"made":${copySince(user)}}`);   // made: which copy this is. A phone that knows another one compares everything again
}

// GET /v1/sync/pull?since=<next of the last pull, 0 = everything>&schema=<Store.SCHEMA>
export async function pull(url, user) {
  mayCopy(user.set, user);
  checkSchema(user, /^\d{1,6}$/.test(url.searchParams.get('schema') || '') ? +url.searchParams.get('schema') : NaN);
  return page(url, user);
}
/** Get My Data, the second half: every record, also while the online copy is shut or the person is blocked. It is theirs */
export const myRecords = page;
