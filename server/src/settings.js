// The general settings (changed in the control room) and the short list of events it shows.
// Money is kept in millionths of a dollar ("micros"), so nothing is lost to rounding.
import { ApiError } from './http.js';

export const DEFAULTS = {
  signups: true, maxUsers: 50,   // new accounts allowed, and how many at most
  aiOn: true,                    // the master switch for everybody's AI
  aiDay: 50,                     // one person: requests a day
  aiMonth: 500000,               // one person: $0.50 a month
  aiTotal: 5000000,              // everybody together: $5 a month
  aiDayTotal: 1000000,           // everybody together: $1 a day, so one bad day cannot use up the month (0 = no such limit)
  pausedUntil: 0,                // the AI rests until this time (ms), then comes back by itself
  aiNeedsOk: false,              // a new person gets the AI only after the owner's OK
  smart: true,                   // the stronger, dearer models may be used; off = everybody gets the fast one
  saverAt: 80,                   // from this % of the month's budget on, everybody gets the fast one (0 = never)
  notice: '', noticeEl: '',      // a message shown once to everybody in the app: English, Greek
  syncOn: true,                  // the online copy of food and workouts (src/sync.js); each person says yes to it for themselves
  hubOn: true,                   // the Social Hub: friends, posts, comments (src/social.js); each person says yes to it for themselves
  syncDay: 30000,                // ...and how many changes a day everybody together may copy: each costs the database 2 of its 100,000 free writes, so 40,000 stay for sign-in and the AI
};
export const aiIsOn = set => set.aiOn && Date.now() >= set.pausedUntil;

const GENERAL = "SELECT value FROM settings WHERE key = 'general'", whole = v => ({ ...DEFAULTS, ...(v ? JSON.parse(v) : {}) });
export const getSettings = async db => whole(await db.prepare(GENERAL).first('value'));

// a hiccup of the line to the database (its own words, developers.cloudflare.com/d1/observability/debug-d1). Reading is simply done once more; writing is not, because it may have happened
const HICCUP = /network connection lost|caused object to be reset|reset because its code was updated|transient issue|internal error/i;
/** several reads in one trip to the database, together with the general settings → [settings, rows of each]; .bytes = the size of the database */
export async function readAll(db, list) {
  const ask = () => db.batch([db.prepare(GENERAL), ...list]);
  const got = await ask().catch(e => { if (!HICCUP.test((e && e.message) || '')) throw e; return ask(); }), [g, ...r] = got.map(x => x.results);
  return Object.assign([whole((g[0] || {}).value), ...r], { bytes: (got[0].meta && got[0].meta.size_after) || 0 });
}
/** writes only what is given, in one step: two changes at the same moment both stay. A null takes a line out (json_patch) */
export const saveSettings = (db, s, key = 'general') => db.prepare("INSERT INTO settings (key, value) VALUES (?, json_patch('{}', ?)) ON CONFLICT (key) DO UPDATE SET value = json_patch(value, ?)").bind(key, JSON.stringify(s), JSON.stringify(s));

export const KINDS = ['error', 'ai', 'person', 'control'];
/** never throws: noting a problem must not cause another one. undo: { was, now } of a change that can be taken back */
export async function note(env, kind, text, userId = null, undo = null, about = null) {
  try {
    const id = await env.DB.prepare('INSERT INTO events (at, kind, user_id, text, undo, about) VALUES (?, ?, ?, ?, ?, ?) RETURNING id').bind(Date.now(), kind, userId, String(text).slice(0, 300), undo && JSON.stringify(undo), about).first('id');
    // 1,000 of each kind: what one person does cannot push the owner's own changes out. Every 25th time is enough
    if (id % 25 === 0) await env.DB.batch(KINDS.map(k => env.DB.prepare('DELETE FROM events WHERE kind = ?1 AND id <= (SELECT id FROM events WHERE kind = ?1 ORDER BY at DESC, id DESC LIMIT 1 OFFSET 1000)').bind(k)));
  } catch (e) { console.error('note', e && e.message); }
}

/** twenty times a day somebody may say yes and take it back, so nobody can fill the database with it. What others report about them does not count */
export async function fewYes(db, id) { if (await db.prepare("SELECT count(*) AS n FROM events WHERE user_id = ? AND kind = 'person' AND at > ? AND (text LIKE 'Agreed to%' OR text LIKE 'Took back%')").bind(id, Date.now() - 864e5).first('n') >= 20) throw new ApiError(429, 'slow_down'); }

export const dayNo = (t = Date.now()) => Math.floor(t / 864e5);
export const monthOf = (t = Date.now()) => new Date(t).toISOString().slice(0, 7);
/** what counts for this person: their own limit when set, else the general one, plus what was added for this month */
export const limitsOf = (u, set) => ({ on: u.ai_on == null ? true : !!u.ai_on, day: u.ai_day ?? set.aiDay, month: (u.ai_month ?? set.aiMonth) + bonusOf(u) });
export const bonusOf = u => u.ai_bonus_month === monthOf() ? u.ai_bonus : 0;

/** Cloudflare's free plan has a daily amount of reading and of writing. After it the database refuses, with these words, until 00:00 UTC */
export const usedUp = e => /exceeded D1's free tier daily/i.test((e && e.message) || '');

/** one line per hour and part of the server, for the control room. times: what is asked very often is written down only now and then, for so many. Never throws. */
export async function countTraffic(env, area, status, ms, times = 1) {
  const now = new Date();
  try {
    await env.DB.prepare(`INSERT INTO traffic (day, hour, area, requests, refused, errors, ms) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT DO UPDATE SET requests = requests + excluded.requests, refused = refused + excluded.refused, errors = errors + excluded.errors, ms = ms + excluded.ms`)
      .bind(dayNo(), now.getUTCHours(), area, times, status >= 400 && status < 500 ? 1 : 0, status >= 500 ? 1 : 0, Math.max(0, ms) * times).run();
  } catch (e) { console.error('traffic', e && e.message); }
}
