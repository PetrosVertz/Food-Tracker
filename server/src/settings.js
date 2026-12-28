// The general settings (changed in the control room) and the short list of events it shows.
// Money is kept in millionths of a dollar ("micros"), so nothing is lost to rounding.
export const DEFAULTS = {
  signups: true, maxUsers: 50,   // new accounts allowed, and how many at most
  aiOn: true,                    // the master switch for everybody's AI
  aiDay: 50,                     // one person: requests a day
  aiMonth: 500000,               // one person: $0.50 a month
  aiTotal: 5000000,              // everybody together: $5 a month
  pausedUntil: 0,                // the AI rests until this time (ms), then comes back by itself
  aiNeedsOk: false,              // a new person gets the AI only after the owner's OK
  smart: true,                   // the stronger, dearer models may be used; off = everybody gets the fast one
  saverAt: 80,                   // from this % of the month's budget on, everybody gets the fast one (0 = never)
  notice: '', noticeEl: '',      // a message shown once to everybody in the app: English, Greek
};
export const aiIsOn = set => set.aiOn && Date.now() >= set.pausedUntil;

export async function getSettings(db) {
  const v = await db.prepare("SELECT value FROM settings WHERE key = 'general'").first('value');
  return { ...DEFAULTS, ...(v ? JSON.parse(v) : {}) };
}
export const saveSettings = (db, s) => db.prepare("INSERT INTO settings (key, value) VALUES ('general', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(s));

/** never throws: noting a problem must not cause another one */
export async function note(env, kind, text, userId = null) {
  try {
    await env.DB.batch([
      env.DB.prepare('INSERT INTO events (at, kind, user_id, text) VALUES (?, ?, ?, ?)').bind(Date.now(), kind, userId, String(text).slice(0, 300)),
      env.DB.prepare('DELETE FROM events WHERE id <= (SELECT max(id) FROM events) - 1000'),
    ]);
  } catch (e) { console.error('note', e && e.message); }
}

export const dayNo = (t = Date.now()) => Math.floor(t / 864e5);
export const monthOf = (t = Date.now()) => new Date(t).toISOString().slice(0, 7);
/** what counts for this person: their own limit when set, else the general one, plus what was added for this month */
export const limitsOf = (u, set) => ({ on: u.ai_on == null ? true : !!u.ai_on, day: u.ai_day ?? set.aiDay, month: (u.ai_month ?? set.aiMonth) + bonusOf(u) });
export const bonusOf = u => u.ai_bonus_month === monthOf() ? u.ai_bonus : 0;

/** one line per hour and part of the server, for the control room. Never throws. */
export async function countTraffic(env, area, status, ms) {
  const now = new Date();
  try {
    await env.DB.prepare(`INSERT INTO traffic (day, hour, area, requests, refused, errors, ms) VALUES (?, ?, ?, 1, ?, ?, ?)
      ON CONFLICT DO UPDATE SET requests = requests + 1, refused = refused + excluded.refused, errors = errors + excluded.errors, ms = ms + excluded.ms`)
      .bind(dayNo(), now.getUTCHours(), area, status >= 400 && status < 500 ? 1 : 0, status >= 500 ? 1 : 0, Math.max(0, ms)).run();
  } catch (e) { console.error('traffic', e && e.message); }
}

/** once a night (wrangler.jsonc "triggers"): what is too old to be useful goes, so the free database never fills up with it */
export const tidy = env => env.DB.batch([
  env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
  env.DB.prepare('DELETE FROM traffic WHERE day < ?').bind(dayNo() - 100),
  ...['active_days', 'ai_usage', 'ai_days'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE day < ?`).bind(dayNo() - 400)),
]);
