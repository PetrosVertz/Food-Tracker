// Accounts and signed-in devices. The app keeps a random token and sends it as "Authorization: Bearer …"
// (no cookies: they are unreliable inside a Capacitor app).
import { ApiError, json, readJson } from './http.js';
import { verifyIdToken } from './identity.js';
import { aiIsOn, dayNo, getSettings, limitsOf, monthOf, note } from './settings.js';

const LIFE = 180 * 864e5;   // a device that is used stays signed in; one unused for 180 days is signed out

// the app may say what it is (header x-app: web/0.8.2, ios/0.9, android/0.9); anything else is ignored
const appOf = req => (/^(web|ios|android)\/[\w.-]{1,24}$/.exec(req.headers.get('x-app') || '') || [null])[0];

export async function hash(token) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const newToken = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');

export async function signIn(req, env) {
  const { body } = await readJson(req, 16384), db = env.DB;
  const { subject, name } = await verifyIdToken(env, body.provider, body.idToken, body.nonce);
  const find = () => db.prepare('SELECT user_id FROM identities WHERE provider = ? AND subject = ?').bind(body.provider, subject).first('user_id');
  const now = Date.now();
  let id = await find(), isNew = false;
  if (!id) {
    const set = await getSettings(db);
    if (!set.signups || await db.prepare('SELECT count(*) AS n FROM users').first('n') >= set.maxUsers) throw new ApiError(403, 'full');
    const fresh = crypto.randomUUID();
    try {
      await db.batch([
        db.prepare('INSERT INTO users (id, created_at, name, ai_on, waiting) VALUES (?, ?, ?, ?, ?)').bind(fresh, now, name, set.aiNeedsOk ? 0 : null, set.aiNeedsOk ? 1 : 0),
        db.prepare('INSERT INTO identities (provider, subject, user_id) VALUES (?, ?, ?)').bind(body.provider, subject, fresh),
      ]);
      id = fresh; isNew = true;
      await note(env, 'person', `Joined with ${body.provider === 'apple' ? 'Apple' : 'Google'}` + (set.aiNeedsOk ? ', waits for your OK for the AI' : ''), id);
    } catch (e) { id = await find(); if (!id) throw e; }   // two devices signed up in the same moment: use the first one's account
  }
  const token = newToken(), expiresAt = now + LIFE;
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at < ?').bind(id, now),
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, app, created_at, used_at) VALUES (?, ?, ?, ?, ?, ?)').bind(await hash(token), id, expiresAt, appOf(req), now, now),
  ]);
  return json({ token, expiresAt, isNew, user: { id, provider: body.provider, name } });
}

/** → the signed-in user's row + `session` (the token's fingerprint), or 401 */
export async function requireUser(req, env) {
  // the AI address is called by the app's Claude connection, which sends its key as x-api-key: there the key is this same token
  const m = /^(?:Bearer )?([0-9a-f]{64})$/.exec(req.headers.get('authorization') || req.headers.get('x-api-key') || '');
  if (!m) throw new ApiError(401, 'signed_out');
  const db = env.DB, session = await hash(m[1]), now = Date.now(), app = appOf(req);
  const u = await db.prepare('SELECT u.*, s.expires_at, s.app, s.used_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?').bind(session, now).first();
  if (!u) throw new ApiError(401, 'signed_out');
  if (u.blocked) throw new ApiError(403, 'blocked');
  const todo = [];
  if (u.used_at < now - 3600e3 || u.expires_at < now + LIFE / 2 || (app && app !== u.app)) todo.push(db.prepare('UPDATE sessions SET expires_at = ?, used_at = ?, app = coalesce(?, app) WHERE token_hash = ?').bind(now + LIFE, now, app, session));
  if (dayNo(u.last_seen) < dayNo(now)) todo.push(db.prepare('INSERT OR IGNORE INTO active_days (user_id, day) VALUES (?, ?)').bind(u.id, dayNo(now)));
  if (u.last_seen < now - 3600e3 || dayNo(u.last_seen) < dayNo(now)) todo.push(db.prepare('UPDATE users SET last_seen = ? WHERE id = ?').bind(now, u.id));
  if (todo.length) await db.batch(todo);
  return { ...u, session };
}

/** what the app's Account page shows: who, how much of the AI is left, and the owner's message to everybody */
export async function me(user, env) {
  const set = await getSettings(env.DB), lim = limitsOf(user, set);
  const micros = await env.DB.prepare('SELECT micros FROM ai_month WHERE month = ? AND user_id = ?').bind(monthOf(), user.id).first('micros');
  return json({ user: { id: user.id, name: user.name, createdAt: user.created_at }, schema: user.schema, seq: user.seq,
    ai: { ready: !!env.ANTHROPIC_API_KEY && aiIsOn(set), on: lim.on, waiting: !!user.waiting, today: user.ai_used_day === dayNo() ? user.ai_used : 0, day: lim.day, month: lim.month > 0 ? Math.min(1, (micros || 0) / lim.month) : 1 },
    notice: set.notice || set.noticeEl ? { en: set.notice || set.noticeEl, el: set.noticeEl || set.notice } : null });
}

export async function signOut(user, env) {
  await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(user.session).run();
  return json({ ok: true });
}

/** Delete My Account: everything, at once (the app stores require this inside the app). */
export async function deleteAccount(user, env) {
  await wipe(user, env); await note(env, 'person', 'Somebody deleted their own account');
  return json({ ok: true });
}
export async function wipe(user, env) {
  await env.DB.batch(['records', 'sessions', 'identities', 'active_days', 'ai_usage', 'ai_month', 'events'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(user.id))
    .concat(env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id)));
}
