// The Social Hub: friends, posts of finished workouts, fist bumps, comments, messages to a friend who trains right now.
// Only for somebody who said yes to it and picked a username (join). A person is found only with username AND code together; everything else is
// seen by friends only. The app's side is js/social.js. What a phone sends is taken apart and built again here (clean…), never passed on as it came.
import { ApiError, json, readJson } from './http.js';
import { note } from './settings.js';
import { brake } from './brakes.js';
import { tell } from './alerts.js';

// The version of the text people agree to (js/data/strings.js hbC1 …) = HUB_TEXT in js/platform/server.js. +1 on both when its meaning changes
export const HUB = 2;
export const MAX = { friends: 100, postsDay: 10, posts: 200, photos: 12, photo: 240000, face: 24000, comment: 300, comments: 200, caption: 200, ping: 120, waiting: 20, body: 12000 };
export const LIVE = 15 * 60e3;   // a phone in a pocket is quiet for a while: so long somebody still counts as training
const PAGE = 10, DAY = 864e5;
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no 0 O 1 I L: they are read wrongly

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, bad = () => new ApiError(400, 'bad_value');
const isId = v => { if (typeof v !== 'string' || !ID.test(v)) throw bad(); return v; };
/** one line of text as a person typed it: no control characters, no signs that turn the writing direction around, not too long */
export const line = (v, max) => typeof v !== 'string' ? '' : [...v.normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim()].slice(0, max).join('');
const num = (v, max, dec = 0) => { const n = Number(v); if (!Number.isFinite(n) || n <= 0) return 0; const f = 10 ** dec; return Math.min(max, Math.round(n * f) / f); };
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const key = v => typeof v === 'string' && /^[a-z0-9_]{1,40}$/.test(v) ? v : '', date = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? v : '';
const picture = (v, max) => { if (typeof v !== 'string' || v.length > max || !v.startsWith('/9j/') || !/^[A-Za-z0-9+/]+={0,2}$/.test(v)) throw bad(); return v; };   // a JPEG and nothing else
const heads = v => Object.fromEntries(Object.entries(obj(v)).filter(([k]) => /^[a-z_]{2,20}$/.test(k)).slice(0, 40).map(([k, n]) => [k, num(n, 1e6, 1)]).filter(([, n]) => n));
const exercise = x => { x = obj(x); return { id: key(x.id), n: line(x.n, 60), s: num(x.s, 99), r: line(String(x.r ?? ''), 12), w: num(x.w, 2000, 2), up: Math.max(-99, Math.min(999, Math.round(Number(x.up) || 0))), pr: x.pr === true }; };
export const cleanPost = b => { b = obj(b); const ex = arr(b.ex, 30).map(exercise).filter(x => x.id || x.n); if (!ex.length) throw bad();
  return { v: 1, kind: b.kind === 'plan' ? 'plan' : 'workout', name: line(b.name, 60), mins: num(b.mins, 1440), vol: num(b.vol, 1e6), sets: num(b.sets, 500), prs: num(b.prs, 200), heads: heads(b.heads), ex,
    plan: typeof b.plan === 'string' && b.plan.length <= 6000 && /^GB\d{1,2}~[^\p{Cc}]+$/u.test(b.plan) ? b.plan : '' }; };
export const cleanCard = c => { c = obj(c); const lifts = {}; for (const id of ['bench', 'squat', 'deadlift']) { const l = obj(obj(c.lifts)[id]), kg = num(l.kg, 1000, 2); if (kg) lifts[id] = { kg, date: date(l.date) }; }
  return { v: 1, lifts, streak: num(c.streak, 5000), best: num(c.best, 5000), workouts: num(c.workouts, 1e5), ach: num(c.ach, 1e4), kg: num(c.kg, 1e9), ranks: arr(c.ranks, 12).map(r => { r = obj(r); return { id: key(r.id), n: line(r.n, 60), tier: key(r.tier), rn: num(r.rn, 100) }; }).filter(r => r.tier && (r.id || r.n)) }; };
const cleanLive = l => { if (l === null || l === undefined) return null; l = obj(l); return { name: line(l.name, 60), since: Math.min(Date.now(), num(l.since, 9e12)) || Date.now(), heads: heads(l.heads), ex: key(l.ex), n: line(l.n, 60), set: num(l.set, 99), of: num(l.of, 99), kg: num(l.kg, 2000, 2), r: num(l.r, 999), left: num(l.left, 99) }; };

const asName = v => { const n = line(v, 40); if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N}._]{2,19}$/u.test(n)) throw new ApiError(400, 'hub_name'); return n; };
const asCode = v => { const c = line(v, 10).toUpperCase().replace(/^#/, ''); if (!/^[A-Z0-9]{5}$/.test(c)) throw new ApiError(404, 'hub_nobody'); return c; };
// 248 is the largest multiple of 31 under 256: larger numbers are thrown away, so every letter is as likely as the next
const newCode = () => { let c = ''; while (c.length < 5) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && c.length < 5) c += LETTERS[b % 31]; return c; };

const hubOf = (db, id) => db.prepare('SELECT user_id, name, code, agreed_at, agreed_to, seen, face_at, live, live_at FROM hubs WHERE user_id = ?').bind(id).first();
/** the person's own hub, or a no that the app has words for */
async function mustJoin(user, env) {
  const me = await hubOf(env.DB, user.id);
  if (!user.set.hubOn) throw new ApiError(403, 'hub_off');
  if (!me || me.agreed_to !== HUB) throw new ApiError(403, 'hub_join');
  return me;
}
const mine = h => ({ name: h.name, code: h.code, since: h.agreed_at });
/** for GET /v1/me: may somebody join, and has this person */
export const hubState = (h, set) => ({ open: set.hubOn, joined: !!h && h.agreed_to === HUB, was: !!h, ...(h ? mine(h) : {}) });   // h: the row of hubs, read together with the person (accounts.js meAlso)

export async function join(req, user, env) {
  const { body } = await readJson(req, 2048), db = env.DB;
  if (!user.set.hubOn) throw new ApiError(403, 'hub_off');
  if (body.adult !== true) throw bad(); if (body.text !== HUB) throw new ApiError(409, 'update_app');
  const name = asName(body.name), had = await hubOf(db, user.id), now = Date.now();
  if (had && had.agreed_to === HUB) return json(mine(had));   // a second phone, or the same one again
  if (await db.prepare("SELECT count(*) AS n FROM events WHERE user_id = ? AND kind = 'person' AND at > ?").bind(user.id, now - DAY).first('n') >= 20) throw new ApiError(429, 'slow_down');
  for (let i = 0; ; i++) {
    try { await db.prepare('INSERT INTO hubs (user_id, name, lower, code, agreed_at, agreed_to, seen) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?5) ON CONFLICT (user_id) DO UPDATE SET agreed_at = excluded.agreed_at, agreed_to = excluded.agreed_to').bind(user.id, name, name.toLowerCase(), newCode(), now, HUB).run(); break; }
    catch (e) { if (i > 4 || !/UNIQUE/i.test(e.message)) throw e; }   // the same name with the same code: another code
  }
  await note(env, 'person', `Agreed to the Social Hub, 16 or older (text ${HUB})`, user.id);
  return json(mine(await hubOf(db, user.id)));
}
/** taking the yes back: posts, photos, comments, friends, everything of it goes at once. Also for somebody who is blocked */
export async function leave(req, user, env) {
  await readJson(req, 1024); const r = await env.DB.prepare('DELETE FROM hubs WHERE user_id = ? RETURNING user_id').bind(user.id).first();
  if (r) await note(env, 'person', 'Took back the yes to the Social Hub: everything there is deleted', user.id);
  return json({ ok: true });
}
export async function rename(req, user, env) {
  const { body } = await readJson(req, 1024); await mustJoin(user, env); const name = asName(body.name), set = code => env.DB.prepare('UPDATE hubs SET name = ?, lower = ?, code = coalesce(?, code) WHERE user_id = ?').bind(name, name.toLowerCase(), code, user.id).run();
  await brake(env, 'BRAKE_COUNT', 'name:' + user.id);
  try { await set(null); } catch (e) { if (!/UNIQUE/i.test(e.message)) throw e; await set(newCode()); }
  return json(mine(await hubOf(env.DB, user.id)));
}
/** what friends see on the profile. face: a small picture, null = none any more, missing = as it was */
export async function card(req, user, env) {
  const { body } = await readJson(req, 40000); await mustJoin(user, env);
  const c = JSON.stringify(cleanCard(body.card)), face = body.face === undefined ? undefined : body.face === null ? null : picture(body.face, MAX.face), now = Date.now();
  await env.DB.batch([env.DB.prepare('UPDATE hubs SET card = ?1 WHERE user_id = ?2 AND card IS NOT ?1').bind(c, user.id),
    ...(face === undefined ? [] : [env.DB.prepare('UPDATE hubs SET face = ?1, face_at = CASE WHEN ?1 IS NULL THEN 0 ELSE ?2 END WHERE user_id = ?3 AND face IS NOT ?1').bind(face, now, user.id)])]);
  return json({ ok: true });
}

// ---------- friends ----------
const parse = s => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const people = (rows, now) => rows.map(r => ({ id: r.user_id, name: r.name, face: r.face_at, state: r.state, muted: !!r.muted, ...(r.state === 'friend' ? { card: parse(r.card), live: r.live && r.live_at > now - LIVE ? parse(r.live) : null } : {}) }));
/** everybody this person has something with: friends, open requests both ways, the ones they blocked */
export async function friends(user, env) {
  const me = await mustJoin(user, env), db = env.DB, now = Date.now();
  const { results } = await db.prepare(`SELECT h.user_id, h.name, h.face_at, l.state, l.muted, h.card, h.live, h.live_at FROM links l JOIN hubs h ON h.user_id = l.other_id JOIN users u ON u.id = l.other_id
    WHERE l.user_id = ? AND u.blocked = 0 ORDER BY h.lower LIMIT 400`).bind(user.id).all();
  return json({ me: { id: user.id, ...mine(me), face: me.face_at }, people: people(results, now) });
}
async function lookUp(req, user, env) {
  const { body } = await readJson(req, 1024); await mustJoin(user, env); await brake(env, 'BRAKE_COUNT', 'find:' + user.id);   // guessing a code: ten tries a minute, 28 million codes
  const name = line(body.name, 40).toLowerCase(), code = asCode(body.code);
  const h = await env.DB.prepare(`SELECT h.user_id, h.name, h.face_at, l.state, l.muted, (SELECT state FROM links WHERE user_id = h.user_id AND other_id = ?1) AS theirs FROM hubs h JOIN users u ON u.id = h.user_id
    LEFT JOIN links l ON l.user_id = ?1 AND l.other_id = h.user_id WHERE h.lower = ?2 AND h.code = ?3 AND u.blocked = 0`).bind(user.id, name, code).first();
  if (!h || (h.theirs === 'blocked')) throw new ApiError(404, 'hub_nobody');   // a block is not told
  if (h.user_id === user.id) throw new ApiError(400, 'hub_self');
  return h;
}
const show = h => ({ id: h.user_id, name: h.name, face: h.face_at, state: h.state || null });
export const find = async (req, user, env) => json(show(await lookUp(req, user, env)));
const put = (db, a, b, state, now) => db.prepare('INSERT INTO links (user_id, other_id, state, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT DO UPDATE SET state = excluded.state, at = excluded.at, muted = 0').bind(a, b, state, now);
const room = async (db, id) => { if (await db.prepare("SELECT count(*) AS n FROM links WHERE user_id = ? AND state != 'blocked'").bind(id).first('n') >= MAX.friends) throw new ApiError(429, 'hub_many'); };
/** a friend request. Both asked each other: friends at once */
export async function ask(req, user, env) {
  const h = await lookUp(req, user, env), db = env.DB, now = Date.now(), other = h.user_id;
  if (h.state === 'friend' || h.state === 'asked') return json(show(h));
  await Promise.all([room(db, user.id), room(db, other)]); const state = h.state === 'waiting' ? 'friend' : 'asked';
  await db.batch([put(db, user.id, other, state, now), put(db, other, user.id, state === 'friend' ? 'friend' : 'waiting', now)]);
  return json({ ...show(h), state });
}
/** what: accept | remove (also: say no to a request, take one back) | block | unblock | mute | unmute */
export async function friend(req, user, env) {
  const { body } = await readJson(req, 1024), db = env.DB, id = isId(body.id), now = Date.now(), what = body.what; await mustJoin(user, env);
  const l = await db.prepare('SELECT state FROM links WHERE user_id = ? AND other_id = ?').bind(user.id, id).first('state');
  const cut = [db.prepare("DELETE FROM links WHERE user_id = ?1 AND other_id = ?2 AND state != 'blocked'").bind(id, user.id), db.prepare('DELETE FROM pings WHERE (user_id = ?1 AND from_id = ?2) OR (user_id = ?2 AND from_id = ?1)').bind(id, user.id)];
  if (what === 'accept') { if (l === 'friend') return json({ ok: true }); if (l !== 'waiting') throw new ApiError(404, 'hub_gone'); await db.batch([put(db, user.id, id, 'friend', now), put(db, id, user.id, 'friend', now)]); }
  else if (what === 'remove') { if (l && l !== 'blocked') await db.batch([db.prepare('DELETE FROM links WHERE user_id = ? AND other_id = ?').bind(user.id, id), ...cut]); }
  else if (what === 'block') { if (!l) throw new ApiError(404, 'hub_gone'); await db.batch([put(db, user.id, id, 'blocked', now), ...cut]); }
  else if (what === 'unblock') await db.prepare("DELETE FROM links WHERE user_id = ? AND other_id = ? AND state = 'blocked'").bind(user.id, id).run();
  else if (what === 'mute' || what === 'unmute') await db.prepare("UPDATE links SET muted = ? WHERE user_id = ? AND other_id = ? AND state = 'friend'").bind(+(what === 'mute'), user.id, id).run();
  else throw bad();
  return json({ ok: true });
}

// ---------- posts ----------
const HIDDEN = "SELECT other_id FROM links WHERE user_id = ?1 AND state = 'blocked'";   // what the ones I blocked wrote under a friend's post
const POST = `SELECT p.id, p.user_id, p.at, p.body, p.caption, p.photo, h.name, h.face_at,
  (SELECT count(*) FROM bumps b WHERE b.post_id = p.id AND b.user_id NOT IN (${HIDDEN})) AS bumps, (SELECT count(*) FROM comments c WHERE c.post_id = p.id AND c.user_id NOT IN (${HIDDEN})) AS comments,
  EXISTS (SELECT 1 FROM bumps b WHERE b.post_id = p.id AND b.user_id = ?1) AS mine,
  (SELECT json_group_array(json_object('id', x.user_id, 'name', x.name, 'face', x.face_at)) FROM (SELECT b.user_id, k.name, k.face_at FROM bumps b JOIN hubs k ON k.user_id = b.user_id WHERE b.post_id = p.id AND b.user_id != ?1 AND b.user_id NOT IN (${HIDDEN}) ORDER BY b.at DESC LIMIT 3) x) AS who,
  (SELECT json_object('name', k.name, 'text', c.text) FROM comments c JOIN hubs k ON k.user_id = c.user_id WHERE c.post_id = p.id AND c.user_id NOT IN (${HIDDEN}) ORDER BY c.id DESC LIMIT 1) AS last
  FROM posts p JOIN hubs h ON h.user_id = p.user_id JOIN users u ON u.id = p.user_id`;
const postOut = (r, me) => ({ id: r.id, by: { id: r.user_id, name: r.name, face: r.face_at }, own: r.user_id === me, at: r.at, body: parse(r.body), caption: r.caption, photo: !!r.photo, bumps: r.bumps, mine: !!r.mine, who: parse(r.who) || [], comments: r.comments, last: parse(r.last) });
/** ?before=<at of the last one>  ?of=<a friend, or yourself>. Newest first; without "of" the muted ones are left out */
export async function feed(url, user, env) {
  const me = await mustJoin(user, env), db = env.DB, b = url.searchParams.get('before'), before = b === null ? 9e15 : /^\d{1,15}$/.test(b) ? +b : NaN, of = url.searchParams.get('of'); if (Number.isNaN(before)) throw bad();
  if (of !== null) await mustBeFriend(db, user.id, isId(of));
  const { results } = await db.prepare(`${POST} WHERE ${of !== null ? 'p.user_id = ?3' : `p.user_id IN (SELECT ?1 UNION ALL SELECT other_id FROM links WHERE user_id = ?1 AND state = 'friend' AND muted = 0)`} AND p.at < ?2 AND u.blocked = 0 ORDER BY p.at DESC LIMIT ${PAGE + 1}`)
    .bind(...[user.id, before, ...(of !== null ? [of] : [])]).all();
  if (of === null && b === null && await newsOf(db, user.id, me.seen)) await db.prepare('UPDATE hubs SET seen = ? WHERE user_id = ?').bind(Date.now(), user.id).run();   // now they have seen it; without news nothing is written
  return json({ posts: results.slice(0, PAGE).map(r => postOut(r, user.id)), more: results.length > PAGE });
}
async function mustBeFriend(db, me, id) { if (id !== me && await db.prepare('SELECT state FROM links WHERE user_id = ? AND other_id = ?').bind(me, id).first('state') !== 'friend') throw new ApiError(404, 'hub_gone'); }
/** a post this person may see: their own, or a friend's */
async function postFor(db, user, id) {
  const p = await db.prepare(`SELECT p.id, p.user_id, p.caption, p.photo, h.name FROM posts p JOIN hubs h ON h.user_id = p.user_id JOIN users u ON u.id = p.user_id WHERE p.id = ?2
    AND (p.user_id = ?1 OR (u.blocked = 0 AND EXISTS (SELECT 1 FROM links WHERE user_id = ?1 AND other_id = p.user_id AND state = 'friend')))`).bind(user.id, isId(id)).first();
  if (!p) throw new ApiError(404, 'hub_gone'); return p;
}
export async function post(req, user, env) {
  const { body } = await readJson(req, MAX.photo + 40000), db = env.DB, now = Date.now(), id = isId(body.id); await mustJoin(user, env);
  const b = JSON.stringify(cleanPost(body.body)), caption = line(body.caption, MAX.caption), photo = body.photo == null ? null : picture(body.photo, MAX.photo); if (b.length > MAX.body) throw new ApiError(413, 'too_large');
  const had = await db.prepare('SELECT user_id FROM posts WHERE id = ?').bind(id).first('user_id'); if (had) { if (had !== user.id) throw bad(); return json({ id }); }   // the phone did not hear the first answer
  if (await db.prepare('SELECT count(*) AS n FROM posts WHERE user_id = ? AND at > ?').bind(user.id, now - DAY).first('n') >= MAX.postsDay) throw new ApiError(429, 'hub_day');
  const old = n => `(SELECT id FROM posts WHERE user_id = ?1 ${n === MAX.photos ? 'AND photo = 1 ' : ''}ORDER BY at DESC LIMIT -1 OFFSET ${n})`;
  await db.batch([
    db.prepare('INSERT INTO posts (id, user_id, at, body, caption, photo) VALUES (?, ?, ?, ?, ?, ?)').bind(id, user.id, now, b, caption, photo ? 1 : 0),
    ...(photo ? [db.prepare('INSERT INTO photos (post_id, img) VALUES (?, ?)').bind(id, photo),   // the newest photos stay, so everybody's fit into the free database
      db.prepare(`DELETE FROM photos WHERE post_id IN ${old(MAX.photos)}`).bind(user.id), db.prepare(`UPDATE posts SET photo = 0 WHERE id IN ${old(MAX.photos)}`).bind(user.id)] : []),
    db.prepare(`DELETE FROM posts WHERE id IN ${old(MAX.posts)}`).bind(user.id),
  ]);
  return json({ id });
}
export async function unpost(req, user, env) {
  const { body } = await readJson(req, 1024); await mustJoin(user, env); await env.DB.prepare('DELETE FROM posts WHERE id = ? AND user_id = ?').bind(isId(body.id), user.id).run(); return json({ ok: true });
}
/** the words under your own post, written or changed later: a workout is posted by itself the moment it ends */
export async function words(req, user, env) {
  const { body } = await readJson(req, 4096), id = isId(body.id); await mustJoin(user, env); const caption = line(body.text, MAX.caption);
  if (!(await env.DB.prepare('UPDATE posts SET caption = ? WHERE id = ? AND user_id = ? RETURNING id').bind(caption, id, user.id).first())) throw new ApiError(404, 'hub_gone'); return json({ caption });
}
/** everybody who bumped it, and every comment */
export async function talk(url, user, env) {
  await mustJoin(user, env); const db = env.DB, p = await postFor(db, user, url.searchParams.get('id'));
  const [b, c] = (await db.batch([
    db.prepare(`SELECT b.user_id AS id, h.name, h.face_at AS face FROM bumps b JOIN hubs h ON h.user_id = b.user_id WHERE b.post_id = ?2 AND b.user_id NOT IN (${HIDDEN}) ORDER BY b.at DESC LIMIT 200`).bind(user.id, p.id),
    db.prepare(`SELECT c.id, c.user_id, h.name, h.face_at, c.at, c.text FROM comments c JOIN hubs h ON h.user_id = c.user_id WHERE c.post_id = ?2 AND c.user_id NOT IN (${HIDDEN}) ORDER BY c.id LIMIT ${MAX.comments}`).bind(user.id, p.id),
  ])).map(r => r.results);
  return json({ bumps: b, comments: c.map(x => ({ id: x.id, by: { id: x.user_id, name: x.name, face: x.face_at }, at: x.at, text: x.text, del: x.user_id === user.id || p.user_id === user.id })) });
}
export async function bump(req, user, env) {
  const { body } = await readJson(req, 1024); await mustJoin(user, env); const db = env.DB, p = await postFor(db, user, body.id); if (typeof body.on !== 'boolean') throw bad();
  if (body.on) await db.prepare('INSERT OR IGNORE INTO bumps (post_id, user_id, owner_id, at) VALUES (?, ?, ?, ?)').bind(p.id, user.id, p.user_id, Date.now()).run();
  else await db.prepare('DELETE FROM bumps WHERE post_id = ? AND user_id = ?').bind(p.id, user.id).run();
  return json({ ok: true });
}
export async function comment(req, user, env) {
  const { body } = await readJson(req, 4096); await mustJoin(user, env); const db = env.DB, p = await postFor(db, user, body.id), text = line(body.text, MAX.comment), now = Date.now(); if (!text) throw bad();
  const [here, today] = (await db.batch([db.prepare('SELECT count(*) AS n FROM comments WHERE post_id = ?').bind(p.id), db.prepare('SELECT count(*) AS n FROM comments WHERE user_id = ? AND at > ?').bind(user.id, now - DAY)])).map(r => r.results[0].n);
  if (here >= MAX.comments || today >= MAX.comments) throw new ApiError(429, 'hub_day');
  const r = await db.prepare('INSERT INTO comments (post_id, user_id, owner_id, at, text) VALUES (?, ?, ?, ?, ?) RETURNING id').bind(p.id, user.id, p.user_id, now, text).first();
  return json({ id: r.id, at: now, text });
}
/** your own comment, or any under your own post */
export async function uncomment(req, user, env) {
  const { body } = await readJson(req, 1024); await mustJoin(user, env); if (!Number.isSafeInteger(body.id)) throw bad();
  await env.DB.prepare('DELETE FROM comments WHERE id = ?1 AND (user_id = ?2 OR owner_id = ?2)').bind(body.id, user.id).run(); return json({ ok: true });
}
/** tells the owner of the app. It is the only way something people wrote reaches the control room */
export async function report(req, user, env) {
  const { body } = await readJson(req, 1024); await mustJoin(user, env); await brake(env, 'BRAKE_COUNT', 'report:' + user.id); const db = env.DB, p = await postFor(db, user, body.id); let who = p.user_id, what = `a post: "${p.caption || 'no text'}"${p.photo ? ' (with a photo)' : ''}`;
  if (body.comment !== undefined) { if (!Number.isSafeInteger(body.comment)) throw bad(); const c = await db.prepare('SELECT user_id, text FROM comments WHERE id = ? AND post_id = ?').bind(body.comment, p.id).first(); if (!c) throw new ApiError(404, 'hub_gone'); who = c.user_id; what = `a comment: "${c.text}"`; }
  if (who === user.id) throw bad();
  await note(env, 'person', 'Somebody reported ' + what, who); await tell(env, 'report');   // it stands with the one who wrote it, where the owner can block
  return json({ ok: true });
}
export async function photo(url, user, env) {
  const id = isId(url.searchParams.get('id')), db = env.DB; if (await db.prepare('SELECT user_id FROM posts WHERE id = ?').bind(id).first('user_id') !== user.id) { if (user.blocked) throw new ApiError(403, 'blocked'); await mustJoin(user, env); await postFor(db, user, id); }
  const img = await db.prepare('SELECT img FROM photos WHERE post_id = ?').bind(id).first('img'); if (!img) throw new ApiError(404, 'hub_gone'); return json(`{"img":"${img}"}`);
}
/** profile pictures, up to 20 at a time: of friends, of open requests, of people who wrote under a post one can see (their names are there already) */
export async function faces(url, user, env) {
  await mustJoin(user, env); const ids = [...new Set((url.searchParams.get('ids') || '').split(','))].slice(0, 20).map(isId);
  const { results } = await env.DB.prepare(`SELECT h.user_id AS id, h.face FROM hubs h JOIN users u ON u.id = h.user_id WHERE h.user_id IN (SELECT value FROM json_each(?2)) AND h.face IS NOT NULL AND u.blocked = 0
    AND NOT EXISTS (SELECT 1 FROM links WHERE user_id = h.user_id AND other_id = ?1 AND state = 'blocked')`).bind(user.id, JSON.stringify(ids)).all();
  return json({ faces: Object.fromEntries(results.map(r => [r.id, r.face])) });
}

// ---------- right now ----------
const newsOf = (db, id, seen) => db.prepare('SELECT (SELECT count(*) FROM bumps WHERE owner_id = ?1 AND at > ?2 AND user_id != ?1) + (SELECT count(*) FROM comments WHERE owner_id = ?1 AND at > ?2 AND user_id != ?1) AS n').bind(id, seen).first('n');
/** The phone says now and then what is going on, and hears what is new. live: the running workout, null = none, missing = nothing to say. got: the last message it has.
 *  This is asked far more often than anything else, so it writes only when something changed, and is not counted (index.js areaOf) */
export async function beat(req, user, env) {
  const { body } = await readJson(req, 8192), me = await mustJoin(user, env), db = env.DB, now = Date.now(), got = Number.isSafeInteger(body.got) ? body.got : 0;
  if (body.live !== undefined) { const l = cleanLive(body.live), s = l && JSON.stringify(l);
    if (s !== me.live || (s && me.live_at < now - LIVE / 3)) await db.prepare('UPDATE hubs SET live = ?, live_at = ? WHERE user_id = ?').bind(s, l ? now : 0, user.id).run(); }
  const [msgs, asks] = (await db.batch([
    db.prepare('SELECT p.id, p.from_id, h.name, h.face_at, p.kind, p.text, p.at FROM pings p JOIN hubs h ON h.user_id = p.from_id WHERE p.user_id = ? ORDER BY p.id LIMIT 60').bind(user.id),
    db.prepare("SELECT count(*) AS n FROM links WHERE user_id = ? AND state = 'waiting'").bind(user.id),
  ])).map(r => r.results);
  if (got && msgs.some(m => m.id <= got)) await db.prepare('DELETE FROM pings WHERE user_id = ? AND id <= ?').bind(user.id, got).run();   // the phone has them: they are not kept
  return json({ msgs: msgs.filter(m => m.id > got).map(m => ({ id: m.id, from: { id: m.from_id, name: m.name, face: m.face_at }, kind: m.kind, text: m.text, at: m.at })), asks: asks[0].n, news: await newsOf(db, user.id, me.seen) });
}
/** a few words to a friend who trains right now, or a fist bump back to somebody who wrote (kind 'bump') */
export async function ping(req, user, env) {
  const { body } = await readJson(req, 2048); await mustJoin(user, env); const db = env.DB, id = isId(body.id), now = Date.now(), kind = body.kind === 'bump' ? 'bump' : 'msg', text = kind === 'msg' ? line(body.text, MAX.ping) : ''; if (kind === 'msg' && !text) throw bad();
  if (id === user.id) throw bad(); await mustBeFriend(db, user.id, id);
  const h = await db.prepare('SELECT live, live_at, (SELECT count(*) FROM pings WHERE user_id = ?1 AND from_id = ?2) AS waiting FROM hubs WHERE user_id = ?1').bind(id, user.id).first();
  if (kind === 'msg' && !(h.live && h.live_at > now - LIVE)) throw new ApiError(409, 'hub_not_live');
  if (h.waiting >= MAX.waiting) throw new ApiError(429, 'slow_down');
  await db.prepare('INSERT INTO pings (user_id, from_id, kind, text, at) VALUES (?, ?, ?, ?, ?)').bind(id, user.id, kind, text, now).run(); return json({ ok: true });
}

/** Get My Data: what the Social Hub holds about this person. The photos are fetched one by one by the app (GET /v1/hub/photo) */
export async function hubData(db, id) {
  const h = await db.prepare('SELECT * FROM hubs WHERE user_id = ?').bind(id).first(); if (!h) return null; const at = t => t ? new Date(t).toISOString() : null, all = q => db.prepare(q).bind(id);
  const [links, posts, comments, bumps, sent, got] = (await db.batch([all('SELECT h.name, l.state, l.muted, l.at FROM links l JOIN hubs h ON h.user_id = l.other_id WHERE l.user_id = ?'), all('SELECT id, at, body, caption, photo FROM posts WHERE user_id = ? ORDER BY at'), all('SELECT c.at, c.text, h.name FROM comments c JOIN hubs h ON h.user_id = c.owner_id WHERE c.user_id = ? ORDER BY c.at'),
    all('SELECT b.at, h.name FROM bumps b JOIN hubs h ON h.user_id = b.owner_id WHERE b.user_id = ? ORDER BY b.at'), all('SELECT p.at, p.kind, p.text, h.name FROM pings p JOIN hubs h ON h.user_id = p.user_id WHERE p.from_id = ?'), all('SELECT p.at, p.kind, p.text, h.name FROM pings p JOIN hubs h ON h.user_id = p.from_id WHERE p.user_id = ?')])).map(r => r.results);
  return { agreed: at(h.agreed_at), agreedToText: h.agreed_to, username: h.name, code: h.code, profileFriendsSee: parse(h.card), picture: h.face, trainingNow: h.live_at > Date.now() - LIVE ? parse(h.live) : null, people: links.map(l => ({ name: l.name, state: l.state, muted: !!l.muted, since: at(l.at) })),
    posts: posts.map(p => ({ id: p.id, at: at(p.at), caption: p.caption, workout: parse(p.body), photo: !!p.photo })), comments: comments.map(c => ({ at: at(c.at), text: c.text, underAPostOf: c.name })), fistBumps: bumps.map(b => ({ at: at(b.at), postOf: b.name })),
    messagesWaiting: { sent: sent.map(m => ({ at: at(m.at), to: m.name, kind: m.kind, text: m.text })), received: got.map(m => ({ at: at(m.at), from: m.name, kind: m.kind, text: m.text })) } };
}
/** the nightly clean-up: messages nobody picked up for a week, workouts that ended without a word */
export const tidyHub = (db, now) => [db.prepare('DELETE FROM pings WHERE at < ?').bind(now - 7 * DAY), db.prepare('UPDATE hubs SET live = NULL, live_at = 0 WHERE live IS NOT NULL AND live_at < ?').bind(now - DAY)];
