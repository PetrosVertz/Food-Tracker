// Accounts and signed-in devices. The app keeps a random token and sends it as "Authorization: Bearer …"
// (no cookies: they are unreliable inside a Capacitor app).
import { ApiError, json, readJson } from './http.js';
import { verifyIdToken } from './identity.js';
import { getSettings } from './settings.js';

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
  const { subject, name } = await verifyIdToken(env, body.provider, body.idToken);
  const find = () => db.prepare('SELECT user_id FROM identities WHERE provider = ? AND subject = ?').bind(body.provider, subject).first('user_id');
  const now = Date.now();
  let id = await find(), isNew = false;
  if (!id) {
    const set = await getSettings(db);
    if (!set.signups || await db.prepare('SELECT count(*) AS n FROM users').first('n') >= set.maxUsers) throw new ApiError(403, 'full');
    const fresh = crypto.randomUUID();
    try {
      await db.batch([
        db.prepare('INSERT INTO users (id, created_at, name) VALUES (?, ?, ?)').bind(fresh, now, name),
        db.prepare('INSERT INTO identities (provider, subject, user_id) VALUES (?, ?, ?)').bind(body.provider, subject, fresh),
      ]);
      id = fresh; isNew = true;
    } catch (e) { id = await find(); if (!id) throw e; }   // two devices signed up in the same moment: use the first one's account
  }
  const token = newToken(), expiresAt = now + LIFE;
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at < ?').bind(id, now),
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, app) VALUES (?, ?, ?, ?)').bind(await hash(token), id, expiresAt, appOf(req)),
  ]);
  return json({ token, expiresAt, isNew, user: { id, provider: body.provider } });
}

/** → the signed-in user's row + `session` (the token's fingerprint), or 401 */
export async function requireUser(req, env) {
  // the AI address is called by the app's Claude connection, which sends its key as x-api-key: there the key is this same token
  const m = /^(?:Bearer )?([0-9a-f]{64})$/.exec(req.headers.get('authorization') || req.headers.get('x-api-key') || '');
  if (!m) throw new ApiError(401, 'signed_out');
  const db = env.DB, session = await hash(m[1]), now = Date.now(), app = appOf(req);
  const u = await db.prepare('SELECT u.*, s.expires_at, s.app FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?').bind(session, now).first();
  if (!u) throw new ApiError(401, 'signed_out');
  if (u.blocked) throw new ApiError(403, 'blocked');
  const todo = [];
  if (u.expires_at < now + LIFE / 2 || (app && app !== u.app)) todo.push(db.prepare('UPDATE sessions SET expires_at = ?, app = coalesce(?, app) WHERE token_hash = ?').bind(now + LIFE, app, session));
  if (u.last_seen < now - 3600e3) todo.push(db.prepare('UPDATE users SET last_seen = ? WHERE id = ?').bind(now, u.id));
  if (todo.length) await db.batch(todo);
  return { ...u, session };
}

export const me = user => json({ user: { id: user.id, createdAt: user.created_at }, schema: user.schema, seq: user.seq });

export async function signOut(user, env) {
  await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(user.session).run();
  return json({ ok: true });
}

/** Delete My Account: everything, at once (the app stores require this inside the app). */
export async function deleteAccount(user, env) {
  await wipe(user, env);
  return json({ ok: true });
}
export async function wipe(user, env) {
  await env.DB.batch(['records', 'sessions', 'identities', 'ai_usage', 'ai_month', 'events'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(user.id))
    .concat(env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id)));
}
