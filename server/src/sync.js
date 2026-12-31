// The online copy: a phone pushes the records it changed and pulls what the person's other phones changed. Record names, keys and change
// times are the ones Store keeps in ft.sync.v1 (js/platform/store.js); the app's side is js/platform/online-copy.js. The newer change of a
// record wins; a delete is a change too. Only for somebody who said yes to it (src/accounts.js copyConsent).
import { ApiError, json, readJson } from './http.js';
import { copySince } from './accounts.js';
import { getSettings } from './settings.js';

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
export async function push(req, user, env) {
  const { body, size } = await readJson(req, MAX_BYTES), now = Date.now(), today = Math.floor(now / 864e5), set = await getSettings(env.DB);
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
  if ((await env.DB.prepare('SELECT changes FROM copy_days WHERE day = ?').bind(today).first('changes') || 0) + rows.length > set.syncDay) throw new ApiError(429, 'copy_busy');
  const stored = await roomFor(user, size, env);
  // one transaction: number the changes, keep the newer ones, move the counters. The yes is asked for again: it may be taken back in this very moment
  const done = await env.DB.batch([
    env.DB.prepare(`INSERT INTO records (user_id, name, key, value, updated_at, seq)
      SELECT u.id, j.value ->> 0, j.value ->> 1, j.value ->> 2, j.value ->> 3, u.seq + j.key + 1
      FROM json_each(?1) j JOIN users u ON u.id = ?2 AND u.copy_at = ?3 WHERE true
      ON CONFLICT (user_id, name, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, seq = excluded.seq
      WHERE excluded.updated_at > records.updated_at`).bind(JSON.stringify(rows), user.id, user.copy_at),
    env.DB.prepare(`UPDATE users SET seq = seq + ?1, schema = max(schema, ?2),
      day_changes = CASE WHEN day = ?3 THEN day_changes ELSE 0 END + ?1, day_bytes = CASE WHEN day = ?3 THEN day_bytes ELSE 0 END + ?4, day = ?3,
      stored = stored - ?6 + ?4 WHERE id = ?5 AND copy_at = ?7 RETURNING seq`).bind(rows.length, body.schema, today, size, user.id, user.stored - stored, user.copy_at),
    env.DB.prepare('INSERT INTO copy_days (day, changes, bytes) VALUES (?, ?, ?) ON CONFLICT (day) DO UPDATE SET changes = changes + excluded.changes, bytes = bytes + excluded.bytes').bind(today, rows.length, size),
  ]);
  if (!done[1].results.length) throw new ApiError(403, 'sync_consent');
  return json({ seq: done[1].results[0].seq });
}

// one page of somebody's records, oldest change first → { changes, next, more }
async function page(url, user, env) {
  const v = url.searchParams.get('since') || '', since = /^\d{1,15}$/.test(v) ? +v : NaN;
  if (Number.isNaN(since)) throw new ApiError(400, 'bad_since');
  // it stops at PAGE_ROWS records or about PAGE_CHARS of text, but always holds at least one record
  const { results } = await env.DB.prepare(`SELECT name, key, value, updated_at, seq, total FROM (
      SELECT *, sum(coalesce(length(value), 0)) OVER (ORDER BY seq) - coalesce(length(value), 0) AS before, count(*) OVER () AS total
      FROM (SELECT * FROM records WHERE user_id = ?1 AND seq > ?2 ORDER BY seq LIMIT ${PAGE_ROWS + 1}))
    WHERE before < ${PAGE_CHARS} ORDER BY seq LIMIT ${PAGE_ROWS}`).bind(user.id, since).all();
  const more = results.length > 0 && results.length < results[0].total;
  // the values are JSON text already: joined as they are, not read and written again
  const changes = results.map(r => `{"name":${JSON.stringify(r.name)},"key":${JSON.stringify(r.key)},"at":${r.updated_at},${r.value === null ? '"deleted":true' : `"value":${r.value}`}}`);
  // the last page ends at the account's own number, which was read before the records: a phone that just pushed does not get its own changes back
  return json(`{"changes":[${changes.join(',')}],"next":${Math.max(since, results.length ? results[results.length - 1].seq : 0, more ? 0 : user.seq)},"more":${more},"made":${copySince(user)}}`);   // made: which copy this is. A phone that knows another one compares everything again
}

// GET /v1/sync/pull?since=<next of the last pull, 0 = everything>&schema=<Store.SCHEMA>
export async function pull(url, user, env) {
  mayCopy(await getSettings(env.DB), user);
  checkSchema(user, /^\d{1,6}$/.test(url.searchParams.get('schema') || '') ? +url.searchParams.get('schema') : NaN);
  return page(url, user, env);
}
/** Get My Data, the second half: every record, also while the online copy is shut or the person is blocked. It is theirs */
export const myRecords = page;
