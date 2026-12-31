// Accounts and signed-in devices. The app keeps a random token and sends it as "Authorization: Bearer …"
// (no cookies: they are unreliable inside a Capacitor app).
import { ApiError, json, readJson } from './http.js';
import { verifyIdToken } from './identity.js';
import { tell } from './alerts.js';
import { hubData, hubState } from './social.js';
import { aiIsOn, bonusOf, dayNo, getSettings, limitsOf, monthOf, note, readAll } from './settings.js';

const LIFE = 180 * 864e5;   // a device that is used stays signed in; one unused for 180 days is signed out
export const DECIDED = 365 * 864e5;   // how long a block or a limit outlives a deleted account
// The version of the shared AI's consent text (js/data/strings.js shC1 …). When the text changes in meaning: +1 here and AI_TEXT in
// js/platform/server.js, and everybody is asked again.
export const CONSENT = 1;
// The same for the online copy of food and workouts (strings.js cpC1 …) = COPY_TEXT in js/platform/server.js
export const COPY = 1;
/** since when this person has the online copy, or null. A phone that knows another time starts afresh: the copy was deleted in between */
export const copySince = u => u.copy_to === COPY ? u.copy_at : null;

// the app may say what it is (header x-app: web/0.8.2, ios/0.9, android/0.9); anything else is ignored
const appOf = req => (/^(web|ios|android)\/[\w.-]{1,24}$/.exec(req.headers.get('x-app') || '') || [null])[0];

export async function hash(token) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const newToken = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');

export async function signIn(req, env, ctx) {
  const { body } = await readJson(req, 16384), db = env.DB;
  const { subject, name } = await verifyIdToken(env, body.provider, body.idToken, body.nonce);
  const find = () => db.prepare('SELECT user_id FROM identities WHERE provider = ? AND subject = ?').bind(body.provider, subject).first('user_id');
  const now = Date.now();
  let id = await find(), isNew = false;
  if (!id) {
    // somebody who deleted their account and comes back: a block, their limits and this month's use still count (wipe)
    const who = await printOf(body.provider, subject), was = await db.prepare('SELECT * FROM gone WHERE who = ? AND until > ?').bind(who, now).first();
    if (was && was.blocked) throw new ApiError(403, 'blocked');
    const set = await getSettings(db);
    if (!set.signups || await db.prepare('SELECT count(*) AS n FROM users').first('n') >= set.maxUsers) throw new ApiError(403, 'full');
    const fresh = crypto.randomUUID(), off = !!was && was.ai_on === 0, wait = set.aiNeedsOk && !off;
    try {
      await db.batch([
        db.prepare('INSERT INTO users (id, created_at, name, ai_on, waiting, ai_day, ai_month, ai_used_day, ai_used) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(fresh, now, name, wait || off ? 0 : null, wait ? 1 : 0, was ? was.ai_day : null, was ? was.ai_month : null, was ? was.used_day : 0, was ? was.used : 0),
        db.prepare('INSERT INTO identities (provider, subject, user_id) VALUES (?, ?, ?)').bind(body.provider, subject, fresh),
        ...(was && was.month === monthOf() ? [db.prepare('INSERT INTO ai_month (month, user_id, requests, micros) VALUES (?, ?, ?, ?)').bind(was.month, fresh, was.requests, was.micros)] : []),
        db.prepare('DELETE FROM gone WHERE who = ?').bind(who),
      ]);
      id = fresh; isNew = true;
      await note(env, 'person', `Joined with ${body.provider === 'apple' ? 'Apple' : 'Google'}` + (wait ? ', waits for your OK for the AI' : off || (was && (was.ai_day != null || was.ai_month != null)) ? ', was here before: your limits for them count again' : ''), id);
      if (wait) ctx.waitUntil(tell(env, 'wait'));
    } catch (e) { id = await find(); if (!id) throw e; }   // two devices signed up in the same moment: use the first one's account
  }
  const token = newToken(), expiresAt = now + LIFE;
  await db.batch([
    db.prepare('UPDATE users SET name = ?1 WHERE id = ?2 AND ?1 IS NOT NULL AND name IS NOT ?1').bind(name, id),   // they changed their name at Google
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at < ?').bind(id, now),
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, app, created_at, used_at) VALUES (?, ?, ?, ?, ?, ?)').bind(await hash(token), id, expiresAt, appOf(req), now, now),
  ]);
  return json({ token, expiresAt, isNew, user: { id, provider: body.provider, name } });
}

/** in a question that is asked together with "who is this?": the person of this sign-in (n = the place of its fingerprint) */
export const whoIs = n => `(SELECT user_id FROM sessions WHERE token_hash = ?${n})`;
/** → the signed-in user's row + `session` (the token's fingerprint) + `set` (the general settings), or 401. evenBlocked: for what the law gives a blocked person too.
 * also: (db, session) => a question whose answer is needed anyway; it goes along, so everything is known after one trip to the database (`also` in the answer: its rows) */
export async function requireUser(req, env, ctx, evenBlocked, also) {
  // the AI address is called by the app's Claude connection, which sends its key as x-api-key: there the key is this same token
  const m = /^(?:Bearer )?([0-9a-f]{64})$/.exec(req.headers.get('authorization') || req.headers.get('x-api-key') || '');
  if (!m) throw new ApiError(401, 'signed_out');
  const db = env.DB, session = await hash(m[1]), now = Date.now(), app = appOf(req);
  const extra = also && also(db, session), [set, [u], found] = await readAll(db, [db.prepare('SELECT u.*, s.expires_at, s.app, s.used_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?').bind(session, now), ...(extra ? [extra] : [])]);
  if (!u) throw new ApiError(401, 'signed_out');
  if (u.blocked && !evenBlocked) throw new ApiError(403, 'blocked');
  const todo = [];
  if (u.used_at < now - 3600e3 || u.expires_at < now + LIFE / 2 || (app && app !== u.app)) todo.push(db.prepare('UPDATE sessions SET expires_at = ?, used_at = ?, app = coalesce(?, app) WHERE token_hash = ?').bind(now + LIFE, now, app, session));
  if (dayNo(u.last_seen) < dayNo(now)) todo.push(db.prepare('INSERT OR IGNORE INTO active_days (user_id, day) VALUES (?, ?)').bind(u.id, dayNo(now)));
  if (u.last_seen < now - 3600e3 || dayNo(u.last_seen) < dayNo(now)) todo.push(db.prepare('UPDATE users SET last_seen = ? WHERE id = ?').bind(now, u.id));
  if (todo.length) ctx.waitUntil(db.batch(todo).catch(e => console.error('last seen', e && e.message)));   // the phone does not wait for it, and reading goes on when the day's writing is used up
  return { ...u, session, set, also: found };
}

/** what the app's Account page shows: who, how much of the AI is left, and the owner's message to everybody */
export const meAlso = (db, session) => db.prepare(`SELECT (SELECT micros FROM ai_month WHERE month = ?1 AND user_id = s.user_id) AS micros, h.name, h.code, h.agreed_at, h.agreed_to
  FROM sessions s LEFT JOIN hubs h ON h.user_id = s.user_id WHERE s.token_hash = ?2`).bind(monthOf(), session);
export async function me(user, env) {
  const set = user.set, lim = limitsOf(user, set), found = user.also[0] || { agreed_to: null }, micros = found.micros || 0;
  return json({ user: { id: user.id, name: user.name, createdAt: user.created_at }, schema: user.schema, copy: { open: set.syncOn, since: copySince(user), seq: user.seq }, hub: hubState(found.agreed_to === null ? null : found, set),
    ai: { ready: !!env.ANTHROPIC_API_KEY && aiIsOn(set), on: lim.on, waiting: !!user.waiting, agreed: user.agreed_to === CONSENT, today: user.ai_used_day === dayNo() ? user.ai_used : 0, day: lim.day, month: lim.month > 0 ? Math.min(1, micros / lim.month) : 1 },
    notice: set.notice || set.noticeEl ? { en: set.notice || set.noticeEl, el: set.noticeEl || set.notice } : null });
}

export async function signOut(user, env) {
  await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(user.session).run();
  return json({ ok: true });
}

const yesOrNo = v => { if (typeof v !== 'boolean') throw new ApiError(400, 'bad_value'); return v; };
// a no is always taken; a yes only from somebody who is not blocked, who saw the text in force, and while there are not twenty changes in a day already, so nobody can fill the database with them
async function mayAgree(body, user, env, text) {
  if (user.blocked) throw new ApiError(403, 'blocked');
  if (body.adult !== true) throw new ApiError(400, 'bad_value');
  if (body.text !== text) throw new ApiError(409, 'update_app');   // the phone showed another text than the one in force
  return async () => { if (await env.DB.prepare("SELECT count(*) AS n FROM events WHERE user_id = ? AND kind = 'person' AND at > ?").bind(user.id, Date.now() - 864e5).first('n') >= 20) throw new ApiError(429, 'slow_down'); };
}
/** the person's yes to the shared AI (their health data goes to Anthropic), or taking it back. Kept with its time, so it can be shown later */
export async function consent(req, user, env) {
  const { body } = await readJson(req, 1024), yes = yesOrNo(body.yes), few = yes && await mayAgree(body, user, env, CONSENT);
  if (yes ? user.agreed_to === CONSENT : user.agreed_to == null) return json({ ok: true });   // nothing new: the first time stays
  if (yes) await few();
  await env.DB.prepare('UPDATE users SET agreed_at = ?, agreed_to = ? WHERE id = ?').bind(yes ? Date.now() : null, yes ? CONSENT : null, user.id).run();
  await note(env, 'person', yes ? `Agreed to the shared AI, 18 or older (text ${CONSENT})` : 'Took back the yes to the shared AI', user.id);
  return json({ ok: true });
}
/** the same for the online copy (their health data is kept here). Taking it back deletes the copy at once; what is on the phone stays */
export async function copyConsent(req, user, env) {
  const { body } = await readJson(req, 1024), yes = yesOrNo(body.yes), few = yes && await mayAgree(body, user, env, COPY), had = copySince(user);
  if (yes && had) return json({ since: had });   // another phone of the same person, or the same one again
  if (!yes && user.copy_at == null) return json({ since: null });
  if (yes) { if (!user.set.syncOn) throw new ApiError(403, 'sync_off'); await few(); }
  const since = yes ? Math.max(Date.now(), user.copy_at + 1) : null;   // after a new text: the old copy stays, with the new yes
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET copy_at = ?1, copy_to = ?2, stored = CASE WHEN ?1 IS NULL THEN 0 ELSE stored END WHERE id = ?3').bind(since, yes ? COPY : null, user.id),
    ...(yes ? [] : [env.DB.prepare('DELETE FROM records WHERE user_id = ?').bind(user.id)]),
  ]);
  await note(env, 'person', yes ? `Agreed to the online copy, 16 or older (text ${COPY})` : 'Took back the yes to the online copy: it is deleted', user.id);
  return json({ since });
}

const day = d => new Date(d * 864e5).toISOString().slice(0, 10), time = t => t ? new Date(t).toISOString() : null, dollars = m => m == null ? null : m / 1e6;
/** Get My Data: everything the server holds about this person, in words */
export async function mine(user, env) {
  const db = env.DB, id = user.id, all = (sql) => db.prepare(sql).bind(id);
  const [who, devices, days, use, months, events, records, running] = (await db.batch([
    all('SELECT provider, subject FROM identities WHERE user_id = ?'), all('SELECT app, created_at, used_at, expires_at FROM sessions WHERE user_id = ? ORDER BY created_at'), all('SELECT day FROM active_days WHERE user_id = ? ORDER BY day'),
    all('SELECT * FROM ai_usage WHERE user_id = ? ORDER BY day'), all('SELECT month, requests, micros FROM ai_month WHERE user_id = ? ORDER BY month'), all('SELECT at, text, undo FROM events WHERE user_id = ? ORDER BY id'), all('SELECT count(*) AS n FROM records WHERE user_id = ?'), all('SELECT count(*) AS n FROM ai_holds WHERE user_id = ?'),
  ])).map(r => r.results);
  return json(JSON.stringify({
    about: 'Everything the Food Track server keeps about you. What only your phone keeps is not here: Settings, Your Data, Download.', made: time(Date.now()),
    account: { id, name: user.name, created: time(user.created_at), lastUsed: time(user.last_seen), blocked: !!user.blocked, nameTheOwnerGaveYou: user.label, noteByTheOwner: user.memo, signInWith: who.map(w => ({ provider: w.provider, theirIdForYou: w.subject })) },
    sharedAI: { agreed: time(user.agreed_at), agreedToText: user.agreed_to, allowed: user.ai_on == null ? 'general setting' : !!user.ai_on, waitsForTheOwner: !!user.waiting, ownLimitPerDay: user.ai_day, ownLimitPerMonthInDollars: dollars(user.ai_month), extraThisMonthInDollars: dollars(bonusOf(user)), questionsBeingAnsweredNow: running[0].n,
      months: months.map(m => ({ month: m.month, requests: m.requests, dollars: dollars(m.micros) })),
      days: use.map(u => ({ day: day(u.day), model: u.model, helper: u.job, requests: u.requests, failed: u.failed, stoppedByALimit: u.refused, tokensIn: u.tok_in, tokensOut: u.tok_out, dollars: dollars(u.micros) })) },
    devices: devices.map(d => ({ app: d.app, signedIn: time(d.created_at), lastUsed: time(d.used_at), signedInUntil: time(d.expires_at) })), daysYouUsedTheApp: days.map(d => day(d.day)),
    history: events.map(e => ({ at: time(e.at), what: e.text, ...(e.undo ? (u => ({ before: u.was, after: u.now }))(JSON.parse(e.undo)) : {}) })), onlineCopy: { agreed: time(user.copy_at), agreedToText: user.copy_to, records: records[0].n },
    socialHub: await hubData(db, id),
  }, null, 2));
}

/** Delete My Account: everything, at once (the app stores require this inside the app). */
export async function deleteAccount(user, env) {
  await wipe(user.id, env); await note(env, 'person', 'Somebody deleted their own account', user.id);   // the number that is left leads to nobody; for a week server-undo needs it, to delete them again (tidy.js)
  return json({ ok: true });
}

// a fingerprint of the sign-in: enough to know somebody who comes back, not who they are
const printOf = (provider, subject) => hash('gone:' + provider + ':' + subject);
/** the tables with something about one person. The Social Hub's other tables empty themselves together with "hubs" (migrations/0002_social.sql) */
export const OWNED = ['hubs', 'records', 'sessions', 'identities', 'active_days', 'ai_usage', 'ai_month', 'events'];
/** Removes an account. If it was limited or used the AI this month, only that stays, under a fingerprint: deleting must not be a way around a limit. */
export async function wipe(id, env) {
  const db = env.DB, month = monthOf(), next = new Date(); next.setUTCMonth(next.getUTCMonth() + 1, 1); next.setUTCHours(0, 0, 0, 0);
  const [us, ids, use, held] = (await db.batch([db.prepare('SELECT * FROM users WHERE id = ?').bind(id), db.prepare('SELECT provider, subject FROM identities WHERE user_id = ?').bind(id),
    db.prepare('SELECT requests, micros FROM ai_month WHERE month = ? AND user_id = ?').bind(month, id), db.prepare('SELECT count(*) AS requests, coalesce(sum(micros), 0) AS micros FROM ai_holds WHERE month = ? AND user_id = ?').bind(month, id)])).map(r => r.results);
  const u = us[0], used = { requests: (use[0] ? use[0].requests : 0) + held[0].requests, micros: (use[0] ? use[0].micros : 0) + held[0].micros };   // questions still running count with the most they can cost
  const off = u && u.ai_on === 0 && !u.waiting, decided = u && (u.blocked || off || u.ai_day != null || u.ai_month != null), keep = u && (decided || used.requests) ? ids : [];
  const prints = await Promise.all(keep.map(i => printOf(i.provider, i.subject)));
  await db.batch([
    ...prints.map(p => db.prepare('INSERT OR REPLACE INTO gone (who, until, month, requests, micros, used_day, used, blocked, ai_on, ai_day, ai_month) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(p, decided ? Date.now() + DECIDED : +next, month, used.requests, used.micros, u.ai_used_day, u.ai_used, u.blocked, off ? 0 : null, u.ai_day, u.ai_month)),
    ...OWNED.map(t => db.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(id)),
    db.prepare('DELETE FROM users WHERE id = ?').bind(id),
  ]);
}
