// Accounts and signed-in devices. The app keeps a random token and sends it as "Authorization: Bearer …"
// (no cookies: they are unreliable inside a Capacitor app).
import { ApiError, json, readJson } from './http.js';
import { verifyIdToken } from './identity.js';

const LIFE = 180 * 864e5;   // a device that is used stays signed in; one unused for 180 days is signed out

async function hash(token) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const newToken = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');

export async function signIn(req, env) {
  const { body } = await readJson(req, 16384), db = env.DB;
  const subject = await verifyIdToken(env, body.provider, body.idToken);
  const find = () => db.prepare('SELECT user_id FROM identities WHERE provider = ? AND subject = ?').bind(body.provider, subject).first('user_id');
  const now = Date.now();
  let id = await find(), isNew = false;
  if (!id) {
    if (await db.prepare('SELECT count(*) AS n FROM users').first('n') >= (+env.MAX_USERS || 0)) throw new ApiError(403, 'full');
    const fresh = crypto.randomUUID();
    try {
      await db.batch([
        db.prepare('INSERT INTO users (id, created_at) VALUES (?, ?)').bind(fresh, now),
        db.prepare('INSERT INTO identities (provider, subject, user_id) VALUES (?, ?, ?)').bind(body.provider, subject, fresh),
      ]);
      id = fresh; isNew = true;
    } catch (e) { id = await find(); if (!id) throw e; }   // two devices signed up in the same moment: use the first one's account
  }
  const token = newToken(), expiresAt = now + LIFE;
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at < ?').bind(id, now),
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(await hash(token), id, expiresAt),
  ]);
  return json({ token, expiresAt, isNew, user: { id, provider: body.provider } });
}

/** → the signed-in user's row + `session` (the token's fingerprint), or 401 */
export async function requireUser(req, env) {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('authorization') || '');
  if (!m) throw new ApiError(401, 'signed_out');
  const session = await hash(m[1]), now = Date.now();
  const u = await env.DB.prepare('SELECT u.*, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?').bind(session, now).first();
  if (!u) throw new ApiError(401, 'signed_out');
  if (u.expires_at < now + LIFE / 2) await env.DB.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').bind(now + LIFE, session).run();
  return { ...u, session };
}

export const me = user => json({ user: { id: user.id, createdAt: user.created_at }, schema: user.schema, seq: user.seq });

export async function signOut(user, env) {
  await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(user.session).run();
  return json({ ok: true });
}

/** Delete My Account: everything, at once (the app stores require this inside the app). */
export async function deleteAccount(user, env) {
  await env.DB.batch(['records', 'sessions', 'identities'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(user.id))
    .concat(env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id)));
  return json({ ok: true });
}
