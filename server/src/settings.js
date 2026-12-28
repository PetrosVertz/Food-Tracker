// The general settings (changed in the control room) and the short list of events it shows.
// Money is kept in millionths of a dollar ("micros"), so nothing is lost to rounding.
export const DEFAULTS = {
  signups: true, maxUsers: 50,   // new accounts allowed, and how many at most
  aiOn: true,                    // the master switch for everybody's AI
  aiDay: 50,                     // one person: requests a day
  aiMonth: 500000,               // one person: $0.50 a month
  aiTotal: 5000000,              // everybody together: $5 a month
};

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
      env.DB.prepare('DELETE FROM events WHERE id <= (SELECT max(id) FROM events) - 200'),
    ]);
  } catch (e) { console.error('note', e && e.message); }
}

export const dayNo = (t = Date.now()) => Math.floor(t / 864e5);
export const monthOf = (t = Date.now()) => new Date(t).toISOString().slice(0, 7);
/** what counts for this person: their own limit when set, else the general one */
export const limitsOf = (u, set) => ({ on: u.ai_on == null ? true : !!u.ai_on, day: u.ai_day ?? set.aiDay, month: u.ai_month ?? set.aiMonth });
