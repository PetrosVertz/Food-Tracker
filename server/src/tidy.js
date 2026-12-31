// Once a night (wrangler.jsonc "triggers"): what is too old to be needed goes. The privacy page (privacy.html) names these times.
import { wipe } from './accounts.js';
import { countLost } from './ai.js';
import { dayNo, note } from './settings.js';
import { tidyHub } from './social.js';

export const KEEP = { counts: 400, traffic: 100, unused: 730, undo: 8 };   // days; unused = an account nobody opened the app with

export async function tidy(env) {
  const db = env.DB, now = Date.now();
  await countLost(env).catch(e => note(env, 'error', 'Unfinished AI questions could not be counted yet: ' + (e && e.message)));   // the clean-up goes on without it
  await db.batch([...tidyHub(db, now),
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now), db.prepare('DELETE FROM gone WHERE until < ?').bind(now), ...['traffic', 'copy_days'].map(t => db.prepare(`DELETE FROM ${t} WHERE day < ?`).bind(dayNo() - KEEP.traffic)),
    ...['active_days', 'ai_usage', 'ai_days'].map(t => db.prepare(`DELETE FROM ${t} WHERE day < ?`).bind(dayNo() - KEEP.counts)),
    db.prepare('DELETE FROM events WHERE at < ?').bind(now - KEEP.counts * 864e5),
    db.prepare('UPDATE events SET user_id = NULL WHERE user_id IS NOT NULL AND at < ? AND user_id NOT IN (SELECT id FROM users)').bind(now - KEEP.undo * 864e5),   // numbers of deleted accounts: only as long as the database can go back
  ]);
  const old = (await db.prepare('SELECT id FROM users WHERE max(last_seen, created_at) < ? LIMIT 50').bind(now - KEEP.unused * 864e5).all()).results;
  for (const u of old) await wipe(u.id, env);
  if (old.length) await note(env, 'person', old.length === 1 ? 'An account that nobody used for two years was deleted' : `${old.length} accounts that nobody used for two years were deleted`);
  await db.prepare("INSERT INTO settings (key, value) VALUES ('tidy', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").bind(String(now)).run();
}
