// The Social Hub: friends, posts of finished workouts, fist bumps, comments, messages to a friend who trains right now.
// Only for somebody who said yes to it and picked a username (join). A person is found only with username AND code together; everything else is
// seen by friends only. The app's side is js/social.js. What a phone sends is taken apart and built again here (clean…), never passed on as it came.
// Reading takes one trip to the database: what a page needs is asked together with "who is this?" (READS, index.js), so nothing of it may be sent before
// joined() has said yes. Writing takes two; what must be true is asked in the same step that writes, so two phones at the same moment cannot get around it.
import { ApiError, json, readJson } from './http.js';
import { dayNo, fewYes, note } from './settings.js';
import { brake } from './brakes.js';
import { tell } from './alerts.js';

// The version of the text people agree to (js/data/strings.js hbC1 …) = HUB_TEXT in js/platform/server.js. +1 on both when its meaning changes
export const HUB = 1;
export const MAX = { friends: 100, postsDay: 10, posts: 200, photos: 12, photo: 240000, face: 24000, comment: 300, comments: 200, caption: 200, ping: 120, waiting: 20, body: 12000, did: 500, allPhotos: 1000 };   // did: posts, bumps, comments, messages, requests … of one person a day
// how long the app waits before it asks again (seconds): during a workout, with the hub open, otherwise; and when there is no friend who could write or watch.
// It comes from here, so it can be changed without a new version of the app
export const EVERY = { live: 30, open: 45, idle: 240, alone: 90 };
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

// ---------- what goes along with "who is this?" ----------
const SELF = '(SELECT user_id FROM sessions WHERE token_hash = ?1)', AWAY = 'SELECT id FROM users WHERE blocked = 1';   // AWAY: blocked by the owner
const HUB_ROW = `SELECT user_id, name, code, agreed_at, agreed_to, news, day, did, face_at, live, live_at FROM hubs WHERE user_id = ${SELF}`;
// whose words and bumps this person does not see: a block works in both directions
const HID = `me(id) AS MATERIALIZED (SELECT user_id FROM sessions WHERE token_hash = ?1), hid(id) AS MATERIALIZED (SELECT other_id FROM links WHERE user_id = (SELECT id FROM me) AND state = 'blocked' UNION ALL SELECT user_id FROM links WHERE other_id = (SELECT id FROM me) AND state = 'blocked' UNION ALL ${AWAY})`;
/** may this person see the post p: their own, or a friend's */
const visible = me => `(p.user_id = ${me} OR (p.user_id NOT IN (${AWAY}) AND EXISTS (SELECT 1 FROM links l WHERE l.user_id = ${me} AND l.other_id = p.user_id AND l.state = 'friend')))`;
const thePost = me => `SELECT p.id, p.user_id, p.caption, p.photo FROM posts p WHERE p.id = ?2 AND ${visible(me)}`;
const PEOPLE = `SELECT h.user_id, h.name, h.face_at, l.state, l.muted, CASE l.state WHEN 'friend' THEN h.card END AS card, CASE l.state WHEN 'friend' THEN h.live END AS live, h.live_at FROM links l JOIN hubs h ON h.user_id = l.other_id
  WHERE l.user_id = ${SELF} AND l.other_id NOT IN (${AWAY}) ORDER BY h.lower, h.user_id LIMIT 400`;
const COUNTS = `SELECT (SELECT count(*) FROM links WHERE user_id = ${SELF} AND state = 'waiting' AND other_id NOT IN (${AWAY})) AS asks, EXISTS (SELECT 1 FROM links WHERE user_id = ${SELF} AND state = 'friend') AS friends`;
const PINGS = `SELECT p.id, p.from_id, h.name, h.face_at, p.kind, p.text, p.at FROM pings p JOIN hubs h ON h.user_id = p.from_id WHERE p.user_id = ${SELF} ORDER BY p.id LIMIT 60`;
// First the eleven newest: from everybody only their own eleven newest are looked at, not every post they ever made. Then what belongs to those
const feedOf = one => `WITH ${HID},
  near(id) AS (${one ? 'SELECT ?3' : "SELECT id FROM me UNION ALL SELECT other_id FROM links WHERE user_id = (SELECT id FROM me) AND state = 'friend' AND muted = 0"}),
  page AS MATERIALIZED (SELECT p.id, p.at FROM near n CROSS JOIN posts p WHERE p.user_id = n.id AND p.at < ?2 AND p.at >= coalesce((SELECT at FROM posts WHERE user_id = n.id AND at < ?2 ORDER BY at DESC LIMIT 1 OFFSET ${PAGE}), 0) AND n.id NOT IN (${AWAY}) ORDER BY p.at DESC LIMIT ${PAGE + 1})
  SELECT p.id, p.user_id, p.at, p.body, p.caption, p.photo, h.name, h.face_at,
  (SELECT count(*) FROM bumps b WHERE b.post_id = p.id AND b.user_id NOT IN (SELECT id FROM hid)) AS bumps, (SELECT count(*) FROM comments c WHERE c.post_id = p.id AND c.user_id NOT IN (SELECT id FROM hid)) AS comments,
  EXISTS (SELECT 1 FROM bumps b WHERE b.post_id = p.id AND b.user_id = (SELECT id FROM me)) AS mine,
  (SELECT json_group_array(json_object('id', x.user_id, 'name', k.name, 'face', k.face_at)) FROM (SELECT b.user_id FROM bumps b WHERE b.post_id = p.id AND b.user_id != (SELECT id FROM me) AND b.user_id NOT IN (SELECT id FROM hid) ORDER BY b.at DESC LIMIT 3) x JOIN hubs k ON k.user_id = x.user_id) AS who,
  (SELECT json_object('name', k.name, 'text', c.text) FROM comments c JOIN hubs k ON k.user_id = c.user_id WHERE c.post_id = p.id AND c.user_id NOT IN (SELECT id FROM hid) ORDER BY c.id DESC LIMIT 1) AS last
  FROM page g CROSS JOIN posts p ON p.id = g.id JOIN hubs h ON h.user_id = p.user_id ORDER BY g.at DESC`;
const LINK = `SELECT state FROM links WHERE user_id = ${SELF} AND other_id = ?2`;
const TALK = [`WITH ${HID} SELECT b.user_id AS id, h.name, h.face_at AS face FROM bumps b JOIN hubs h ON h.user_id = b.user_id WHERE b.post_id = ?2 AND b.user_id NOT IN (SELECT id FROM hid) ORDER BY b.at DESC LIMIT 200`,
  `WITH ${HID} SELECT c.id, c.user_id, h.name, h.face_at, c.at, c.text FROM comments c JOIN hubs h ON h.user_id = c.user_id WHERE c.post_id = ?2 AND c.user_id NOT IN (SELECT id FROM hid) ORDER BY c.id LIMIT ${MAX.comments}`];
const FACES = `SELECT h.user_id AS id, h.face FROM hubs h WHERE h.user_id IN (SELECT value FROM json_each(?2)) AND h.face IS NOT NULL AND h.user_id NOT IN (${AWAY})
  AND NOT EXISTS (SELECT 1 FROM links WHERE user_id = h.user_id AND other_id = ${SELF} AND state = 'blocked')`;
const PHOTO = `SELECT p.user_id, i.img FROM posts p JOIN photos i ON i.post_id = p.id WHERE p.id = ?2 AND ${visible(SELF)}`;

const before = url => { const b = url.searchParams.get('before'); if (b === null) return 9e15; if (!/^\d{1,15}$/.test(b)) throw bad(); return +b; };
/** for every address of the hub: the person's own row first, then what the answer needs */
export const READS = Object.fromEntries(Object.entries({
  'GET /v1/hub/friends': () => [[PEOPLE]],
  'POST /v1/hub/beat': url => [[PINGS], [url.searchParams.has('people') ? PEOPLE : COUNTS]],
  'GET /v1/hub/feed': url => { const of = url.searchParams.get('of'); return of === null ? [[feedOf(false), before(url)]] : [[feedOf(true), before(url), isId(of)], [LINK, of]]; },
  'GET /v1/hub/talk': url => { const id = isId(url.searchParams.get('id')); return [[thePost(SELF), id], [TALK[0], id], [TALK[1], id]]; },
  'GET /v1/hub/photo': url => [[PHOTO, isId(url.searchParams.get('id'))]],
  'GET /v1/hub/faces': url => [[FACES, JSON.stringify([...new Set((url.searchParams.get('ids') || '').split(','))].slice(0, 20).map(isId))]],
}).map(([at, f]) => [at, url => { const list = f(url); return (db, session) => [[HUB_ROW], ...list].map(([q, ...v]) => db.prepare(q).bind(session, ...v)); }]));
const JUST_ME = () => (db, session) => db.prepare(HUB_ROW).bind(session);
export const readsOf = (at, url) => (READS[at] || JUST_ME)(url);

/** the person's own row of the hub, or a no that the app has words for */
function joined(user) {
  const me = user.also[0];
  if (!user.set.hubOn) throw new ApiError(403, 'hub_off');
  if (!me || me.agreed_to !== HUB) throw new ApiError(403, 'hub_join');
  return me;
}
const gone = () => new ApiError(404, 'hub_gone');
/** writes in one step → the rows of each. What a person or a post is needed for may be gone by now (they left, it was deleted): then nothing is written */
const all = async (env, list) => { try { return (await env.DB.batch(list)).map(r => r.results); } catch (e) { if (/FOREIGN KEY/i.test(e.message)) throw gone(); throw e; } };
/** the same for what adds something: counted, and enough is enough for one day. Taking something back is always possible and does not come through here */
async function act(env, me, list) {
  const today = dayNo(); if (me.day === today && me.did >= MAX.did) throw new ApiError(429, 'hub_day');
  return all(env, [...list, env.DB.prepare('UPDATE hubs SET did = CASE day WHEN ?1 THEN did + 1 ELSE 1 END, day = ?1 WHERE user_id = ?2').bind(today, me.user_id)]);
}
const mine = h => ({ name: h.name, code: h.code, since: h.agreed_at });
/** for GET /v1/me: may somebody join, and has this person */
export const hubState = (h, set) => ({ open: set.hubOn, joined: !!h && h.agreed_to === HUB, was: !!h, ...(h ? mine(h) : {}) });   // h: the row of hubs, read together with the person (accounts.js meAlso)

export async function join(req, user, env) {
  const { body } = await readJson(req, 2048), db = env.DB, had = user.also[0], now = Date.now();
  if (!user.set.hubOn) throw new ApiError(403, 'hub_off');
  if (body.adult !== true) throw bad(); if (body.text !== HUB) throw new ApiError(409, 'update_app');
  const name = asName(body.name);
  if (had && had.agreed_to === HUB) return json(mine(had));   // a second phone, or the same one again
  await fewYes(db, user.id); let h;
  for (let i = 0; ; i++) {
    try { h = await db.prepare('INSERT INTO hubs (user_id, name, lower, code, agreed_at, agreed_to) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (user_id) DO UPDATE SET agreed_at = excluded.agreed_at, agreed_to = excluded.agreed_to RETURNING name, code, agreed_at').bind(user.id, name, name.toLowerCase(), newCode(), now, HUB).first(); break; }
    catch (e) { if (i > 4 || !/UNIQUE/i.test(e.message)) throw e; }   // the same name with the same code: another code
  }
  await note(env, 'person', `Agreed to the Social Hub, 16 or older (text ${HUB})`, user.id);
  return json(mine(h));
}
/** taking the yes back: posts, photos, comments, friends, everything of it goes at once. Also for somebody who is blocked */
export async function leave(req, user, env) {
  await readJson(req, 1024); const r = await env.DB.prepare('DELETE FROM hubs WHERE user_id = ? RETURNING user_id').bind(user.id).first();
  if (r) await note(env, 'person', 'Took back the yes to the Social Hub: everything there is deleted', user.id);
  return json({ ok: true });
}
export async function rename(req, user, env) {
  const { body } = await readJson(req, 1024), me = joined(user), name = asName(body.name); await brake(env, 'BRAKE_COUNT', 'name:' + user.id);
  const set = code => act(env, me, [env.DB.prepare('UPDATE hubs SET name = ?, lower = ?, code = coalesce(?, code) WHERE user_id = ? RETURNING name, code, agreed_at').bind(name, name.toLowerCase(), code, user.id)]);
  let r; try { r = await set(null); } catch (e) { if (!/UNIQUE/i.test(e.message)) throw e; r = await set(newCode()); }
  if (!r[0][0]) throw gone(); return json(mine(r[0][0]));
}
/** what friends see on the profile. face: a small picture, null = none any more, missing = as it was */
export async function card(req, user, env) {
  const { body } = await readJson(req, 40000), me = joined(user);
  const c = JSON.stringify(cleanCard(body.card)), face = body.face === undefined ? undefined : body.face === null ? null : picture(body.face, MAX.face), now = Date.now();
  await act(env, me, [env.DB.prepare('UPDATE hubs SET card = ?1 WHERE user_id = ?2 AND card IS NOT ?1').bind(c, user.id),
    ...(face === undefined ? [] : [env.DB.prepare('UPDATE hubs SET face = ?1, face_at = CASE WHEN ?1 IS NULL THEN 0 ELSE ?2 END WHERE user_id = ?3 AND face IS NOT ?1').bind(face, now, user.id)])]);
  return json({ ok: true });
}

// ---------- friends ----------
const parse = s => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const people = (rows, now) => rows.map(r => ({ id: r.user_id, name: r.name, face: r.face_at, state: r.state, muted: !!r.muted, ...(r.state === 'friend' ? { card: parse(r.card), live: r.live && r.live_at > now - LIVE ? parse(r.live) : null } : {}) }));
/** everybody this person has something with: friends, open requests both ways, the ones they blocked. mark: what the phone says next time, so the same list is not sent again */
function crowd(user, me, rows) {
  const r = { me: { id: user.id, ...mine(me), face: me.face_at }, people: people(rows, Date.now()) }, t = JSON.stringify(r); let x = 5381; for (let i = 0; i < t.length; i++) x = (x * 33 ^ t.charCodeAt(i)) >>> 0;
  return { ...r, mark: t.length + '.' + x };
}
export const friends = async user => json(crowd(user, joined(user), user.more[0]));
async function lookUp(body, user, env) {
  await brake(env, 'BRAKE_COUNT', 'find:' + user.id);   // guessing a code: ten tries a minute, 28 million codes
  const name = line(body.name, 40).toLowerCase(), code = asCode(body.code);
  const h = await env.DB.prepare(`SELECT h.user_id, h.name, h.face_at, l.state, (SELECT state FROM links WHERE user_id = h.user_id AND other_id = ?1) AS theirs FROM hubs h
    LEFT JOIN links l ON l.user_id = ?1 AND l.other_id = h.user_id WHERE h.lower = ?2 AND h.code = ?3 AND h.user_id NOT IN (${AWAY})`).bind(user.id, name, code).first();
  if (!h || h.theirs === 'blocked') throw new ApiError(404, 'hub_nobody');   // a block is not told
  if (h.user_id === user.id) throw new ApiError(400, 'hub_self');
  return h;
}
const show = h => ({ id: h.user_id, name: h.name, face: h.face_at, state: h.state || null });
export async function find(req, user, env) { const { body } = await readJson(req, 1024); joined(user); return json(show(await lookUp(body, user, env))); }
const room = async (db, id) => { if (await db.prepare("SELECT count(*) AS n FROM links WHERE user_id = ? AND state != 'blocked'").bind(id).first('n') >= MAX.friends) throw new ApiError(429, 'hub_many'); };
// a request on one side, asked on the other: both become friends, or neither
const yes = (db, me, other, now) => [
  db.prepare("UPDATE links SET state = 'friend', at = ?3, muted = 0 WHERE user_id = ?1 AND other_id = ?2 AND state = 'waiting' AND EXISTS (SELECT 1 FROM links WHERE user_id = ?2 AND other_id = ?1 AND state = 'asked')").bind(me, other, now),
  db.prepare("UPDATE links SET state = 'friend', at = ?3, muted = 0 WHERE user_id = ?2 AND other_id = ?1 AND state = 'asked' AND EXISTS (SELECT 1 FROM links WHERE user_id = ?1 AND other_id = ?2 AND state = 'friend')").bind(me, other, now)];
/** a friend request. Both asked each other: friends at once */
export async function ask(req, user, env) {
  const { body } = await readJson(req, 1024), me = joined(user), h = await lookUp(body, user, env), db = env.DB, now = Date.now(), id = user.id, other = h.user_id;
  if (h.state === 'friend' || h.state === 'asked') return json(show(h));
  if (h.state !== 'waiting') await Promise.all([room(db, id), room(db, other)]);
  const r = await act(env, me, [
    db.prepare("DELETE FROM links WHERE user_id = ?1 AND other_id = ?2 AND state = 'blocked' AND NOT EXISTS (SELECT 1 FROM links WHERE user_id = ?2 AND other_id = ?1 AND state = 'blocked')").bind(id, other),   // asking somebody lifts one's own block
    ...yes(db, id, other, now),
    db.prepare("INSERT OR IGNORE INTO links (user_id, other_id, state, at) SELECT ?2, ?1, 'waiting', ?3 WHERE NOT EXISTS (SELECT 1 FROM links WHERE user_id = ?1 AND other_id = ?2)").bind(id, other, now),
    db.prepare("INSERT OR IGNORE INTO links (user_id, other_id, state, at) SELECT ?1, ?2, 'asked', ?3 WHERE EXISTS (SELECT 1 FROM links WHERE user_id = ?2 AND other_id = ?1 AND state = 'waiting')").bind(id, other, now),
    db.prepare('SELECT state FROM links WHERE user_id = ? AND other_id = ?').bind(id, other)]);
  const state = (r[5][0] || {}).state; if (!state || state === 'blocked') throw new ApiError(404, 'hub_nobody');
  return json({ ...show(h), state });
}
/** what: accept | remove (also: say no to a request, take one back) | block (also somebody who only wrote under a friend's post) | unblock | mute | unmute */
export async function friend(req, user, env) {
  const { body } = await readJson(req, 1024), db = env.DB, id = isId(body.id), now = Date.now(), what = body.what, me = joined(user), my = user.id; if (id === my) throw bad();
  const letGo = [db.prepare("DELETE FROM links WHERE user_id = ?1 AND other_id = ?2 AND state != 'blocked'").bind(id, my), db.prepare('DELETE FROM pings WHERE (user_id = ?1 AND from_id = ?2) OR (user_id = ?2 AND from_id = ?1)').bind(id, my)];
  if (what === 'accept') { const r = await act(env, me, [...yes(db, my, id, now), db.prepare('SELECT state FROM links WHERE user_id = ? AND other_id = ?').bind(my, id)]); if ((r[2][0] || {}).state !== 'friend') throw gone(); }
  else if (what === 'remove') await all(env, [db.prepare("DELETE FROM links WHERE user_id = ? AND other_id = ? AND state != 'blocked'").bind(my, id), ...letGo]);
  else if (what === 'block') await act(env, { ...me, did: 0 }, [db.prepare("INSERT INTO links (user_id, other_id, state, at) VALUES (?1, ?2, 'blocked', ?3) ON CONFLICT DO UPDATE SET state = 'blocked', at = excluded.at, muted = 0").bind(my, id, now), ...letGo]);   // counted, but never refused
  else if (what === 'unblock') await all(env, [db.prepare("DELETE FROM links WHERE user_id = ? AND other_id = ? AND state = 'blocked'").bind(my, id)]);
  else if (what === 'mute' || what === 'unmute') await all(env, [db.prepare("UPDATE links SET muted = ?1 WHERE user_id = ?2 AND other_id = ?3 AND state = 'friend' AND muted != ?1").bind(+(what === 'mute'), my, id)]);
  else throw bad();
  return json({ ok: true });
}

// ---------- posts ----------
const postOut = (r, me) => ({ id: r.id, by: { id: r.user_id, name: r.name, face: r.face_at }, own: r.user_id === me, at: r.at, body: parse(r.body), caption: r.caption, photo: !!r.photo, bumps: r.bumps, mine: !!r.mine, who: parse(r.who) || [], comments: r.comments, last: parse(r.last) });
/** ?before=<at of the last one>  ?of=<a friend, or yourself>. Newest first; without "of" the muted ones are left out */
export async function feed(url, user, env) {
  const me = joined(user), of = url.searchParams.get('of'), [rows, link] = user.more;
  if (of !== null && of !== user.id && (link[0] || {}).state !== 'friend') throw gone();
  if (of === null && me.news && before(url) === 9e15) await env.DB.prepare('UPDATE hubs SET news = max(0, news - ?) WHERE user_id = ?').bind(me.news, user.id).run();   // now they have seen it. What came in this very moment stays new
  return json({ posts: rows.slice(0, PAGE).map(r => postOut(r, user.id)), more: rows.length > PAGE });
}
/** something happened on a post: its owner hears of it (not of what they do themselves). Right after the INSERT: only when that wrote something */
const tellOwner = (db, post, me) => db.prepare('UPDATE hubs SET news = news + 1 WHERE changes() > 0 AND user_id = (SELECT user_id FROM posts WHERE id = ?1) AND user_id != ?2').bind(post, me);
export async function post(req, user, env) {
  const { body } = await readJson(req, MAX.photo + 40000), db = env.DB, now = Date.now(), id = isId(body.id), me = joined(user), my = user.id;
  const b = JSON.stringify(cleanPost(body.body)), caption = line(body.caption, MAX.caption), photo = body.photo == null ? null : picture(body.photo, MAX.photo); if (b.length > MAX.body) throw new ApiError(413, 'too_large');
  const old = n => `(SELECT id FROM posts WHERE user_id = ?1 ${n === MAX.photos ? 'AND photo = 1 ' : ''}ORDER BY at DESC LIMIT -1 OFFSET ${n})`, today = 'SELECT count(*) AS n FROM posts WHERE user_id = ?1 AND at > ?2';
  const [had, [{ n }]] = await act(env, me, [
    db.prepare('SELECT user_id FROM posts WHERE id = ?').bind(id), db.prepare(today).bind(my, now - DAY),
    db.prepare(`INSERT OR IGNORE INTO posts (user_id, id, at, body, caption, photo) SELECT ?1, ?3, ?4, ?5, ?6, ?7 WHERE (${today}) < ${MAX.postsDay}`).bind(my, now - DAY, id, now, b, caption, photo ? 1 : 0),   // sent twice, because the phone did not hear the first answer: there once
    ...(photo ? [db.prepare('INSERT OR IGNORE INTO photos (post_id, img) SELECT ?1, ?2 WHERE EXISTS (SELECT 1 FROM posts WHERE id = ?1 AND user_id = ?3 AND photo = 1)').bind(id, photo, my),   // the newest photos stay, so everybody's fit into the free database
      db.prepare(`DELETE FROM photos WHERE post_id IN ${old(MAX.photos)}`).bind(my), db.prepare(`UPDATE posts SET photo = 0 WHERE id IN ${old(MAX.photos)}`).bind(my)] : []),
    db.prepare(`DELETE FROM posts WHERE id IN ${old(MAX.posts)}`).bind(my),
  ]);
  if (had[0] ? had[0].user_id !== my : false) throw bad(); if (!had[0] && n >= MAX.postsDay) throw new ApiError(429, 'hub_day');
  return json({ id });
}
export async function unpost(req, user, env) {
  const { body } = await readJson(req, 1024); joined(user); await env.DB.prepare('DELETE FROM posts WHERE id = ? AND user_id = ?').bind(isId(body.id), user.id).run(); return json({ ok: true });
}
/** everybody who bumped it, and every comment */
export async function talk(user) {
  joined(user); const [[p], b, c] = user.more; if (!p) throw gone();
  return json({ bumps: b, comments: c.map(x => ({ id: x.id, by: { id: x.user_id, name: x.name, face: x.face_at }, at: x.at, text: x.text, del: x.user_id === user.id || p.user_id === user.id })) });
}
export async function bump(req, user, env) {
  const { body } = await readJson(req, 1024), db = env.DB, me = joined(user), id = isId(body.id); if (typeof body.on !== 'boolean') throw bad();
  const look = db.prepare(thePost('?1')).bind(user.id, id);
  const [[p]] = body.on ? await act(env, me, [look, db.prepare(`INSERT OR IGNORE INTO bumps (user_id, post_id, at) SELECT ?1, p.id, ?3 FROM posts p WHERE p.id = ?2 AND ${visible('?1')}`).bind(user.id, id, Date.now()), tellOwner(db, id, user.id)])
    : await all(env, [look, db.prepare('DELETE FROM bumps WHERE user_id = ?1 AND post_id = ?2').bind(user.id, id)]);
  if (!p) throw gone(); return json({ ok: true });
}
export async function comment(req, user, env) {
  const { body } = await readJson(req, 4096), db = env.DB, me = joined(user), id = isId(body.id), text = line(body.text, MAX.comment), now = Date.now(), my = user.id; if (!text) throw bad();
  const here = 'SELECT count(*) AS n FROM comments WHERE post_id = ?2', today = 'SELECT count(*) AS n FROM comments WHERE user_id = ?1 AND at > ?3', same = 'SELECT id, at FROM comments WHERE user_id = ?1 AND at > ?4 AND post_id = ?2 AND text = ?5', b = [my, id, now - DAY, now - 60e3, text];
  const [[p], [{ n: many }], [{ n: mine }], [twice], [r]] = await act(env, me, [db.prepare(thePost('?1')).bind(my, id), db.prepare(here).bind(null, id), db.prepare(today).bind(my, null, now - DAY), db.prepare(same).bind(my, id, null, now - 60e3, text),
    db.prepare(`INSERT INTO comments (post_id, user_id, owner_id, at, text) SELECT p.id, ?1, p.user_id, ?6, ?5 FROM posts p WHERE p.id = ?2 AND ${visible('?1')} AND (${here}) < ${MAX.comments} AND (${today}) < ${MAX.comments} AND NOT EXISTS (${same}) RETURNING id`).bind(...b, now), tellOwner(db, id, my)]);
  if (!p) throw gone(); if (twice) return json({ id: twice.id, at: twice.at, text });   // the same words within a minute: the phone did not hear the first answer
  if (many >= MAX.comments || mine >= MAX.comments) throw new ApiError(429, 'hub_day');
  return json({ id: r.id, at: now, text });
}
/** your own comment, or any under your own post */
export async function uncomment(req, user, env) {
  const { body } = await readJson(req, 1024); joined(user); if (!Number.isSafeInteger(body.id)) throw bad();
  await env.DB.prepare('DELETE FROM comments WHERE id = ?1 AND (user_id = ?2 OR owner_id = ?2)').bind(body.id, user.id).run(); return json({ ok: true });
}
/** tells the owner of the app. It is the only way something people wrote reaches the control room (src/control.js reported) */
export async function report(req, user, env) {
  const { body } = await readJson(req, 1024), me = joined(user), id = isId(body.id), c = body.comment, db = env.DB; if (c !== undefined && !Number.isSafeInteger(c)) throw bad(); await brake(env, 'BRAKE_COUNT', 'report:' + user.id);
  const about = c === undefined ? 'post:' + id : 'comment:' + c, [[p], [x], [known]] = await act(env, me, [db.prepare(thePost('?1')).bind(user.id, id), db.prepare('SELECT user_id, text FROM comments WHERE id = ? AND post_id = ?').bind(c === undefined ? -1 : c, id), db.prepare("SELECT 1 AS n FROM events WHERE kind = 'person' AND at > ? AND about = ?").bind(Date.now() - DAY, about)]);
  if (!p || (c !== undefined && !x)) throw gone(); const who = x ? x.user_id : p.user_id; if (who === user.id) throw bad();
  if (!known) { await note(env, 'person', 'Somebody reported ' + (x ? `a comment: "${x.text}"` : `a post: "${p.caption || 'no text'}"${p.photo ? ' (with a photo)' : ''}`), who, null, about); await tell(env, 'report'); }   // it stands with the one who wrote it, where the owner can block. Once a day is enough for the same thing
  return json({ ok: true });
}
export async function photo(user) {
  const r = user.more[0][0]; if (!r || r.user_id !== user.id) { if (user.blocked) throw new ApiError(403, 'blocked'); joined(user); } if (!r) throw gone();   // one's own photos can be fetched always: Get My Data
  return json(`{"img":"${r.img}"}`);
}
/** profile pictures, up to 20 at a time: of friends, of open requests, of people who wrote under a post one can see (their names are there already) */
export async function faces(user) { joined(user); return json({ faces: Object.fromEntries(user.more[0].map(r => [r.id, r.face])) }); }

// ---------- right now ----------
/** The phone says now and then what is going on, and hears what is new. live: the running workout, null = none, missing = nothing to say. got: the messages it has.
 *  ?people=<mark of the list it knows>: the hub is open, so who trains comes along. This is asked far more often than anything else: one trip, and it writes only when something changed */
export async function beat(req, url, user, env) {
  const { body } = await readJson(req, 8192), me = joined(user), db = env.DB, now = Date.now(), got = (Array.isArray(body.got) ? body.got : []).slice(0, 60).filter(Number.isSafeInteger), [msgs, second] = user.more, todo = [];
  if (body.live !== undefined) { const l = cleanLive(body.live), s = l && JSON.stringify(l);
    if (s !== me.live ? !s || me.live_at < now - 5e3 : s && me.live_at < now - LIVE / 3) todo.push(db.prepare('UPDATE hubs SET live = ?, live_at = ? WHERE user_id = ?').bind(s, l ? now : 0, user.id)); }
  if (msgs.some(m => got.includes(m.id))) todo.push(db.prepare('DELETE FROM pings WHERE user_id = ? AND id IN (SELECT value FROM json_each(?))').bind(user.id, JSON.stringify(got)));   // the phone has them: they are not kept
  if (todo.length) await db.batch(todo);
  const open = url.searchParams.has('people'), all = open && crowd(user, me, second), alone = open ? !all.people.some(p => p.state === 'friend') : !second[0].friends;
  return json({ msgs: msgs.filter(m => !got.includes(m.id)).map(m => ({ id: m.id, from: { id: m.from_id, name: m.name, face: m.face_at }, kind: m.kind, text: m.text, at: m.at })), asks: open ? all.people.filter(p => p.state === 'waiting').length : second[0].asks, news: me.news,
    every: open ? (alone ? EVERY.alone : EVERY.open) : body.live && !alone ? EVERY.live : EVERY.idle, ...(open && url.searchParams.get('people') !== all.mark ? all : {}) });
}
/** a few words to a friend who trains right now, or a fist bump back to somebody who wrote (kind 'bump') */
export async function ping(req, user, env) {
  const { body } = await readJson(req, 2048), me = joined(user), db = env.DB, id = isId(body.id), now = Date.now(), kind = body.kind === 'bump' ? 'bump' : 'msg', text = kind === 'msg' ? line(body.text, MAX.ping) : ''; if ((kind === 'msg' && !text) || id === user.id) throw bad();
  const may = `FROM hubs h WHERE h.user_id = ?1 AND EXISTS (SELECT 1 FROM links WHERE user_id = ?2 AND other_id = ?1 AND state = 'friend')`, waiting = '(SELECT count(*) FROM pings WHERE user_id = ?1 AND from_id = ?2)';
  const [[h]] = await act(env, me, [db.prepare(`SELECT h.live, h.live_at, ${waiting} AS waiting ${may}`).bind(id, user.id),
    db.prepare(`INSERT INTO pings (user_id, from_id, kind, text, at) SELECT ?1, ?2, ?3, ?4, ?5 ${may} AND ${waiting} < ${MAX.waiting} AND (?3 = 'bump' OR (h.live IS NOT NULL AND h.live_at > ?6))`).bind(id, user.id, kind, text, now, now - LIVE)]);
  if (!h) throw gone(); if (kind === 'msg' && !(h.live && h.live_at > now - LIVE)) throw new ApiError(409, 'hub_not_live'); if (h.waiting >= MAX.waiting) throw new ApiError(429, 'slow_down');
  return json({ ok: true });
}

/** Get My Data: what the Social Hub holds about this person. The long lists come in pages (myList), the photos one by one (GET /v1/hub/photo): together they are too much for one answer of the free server */
export async function hubData(db, id) {
  const h = await db.prepare('SELECT * FROM hubs WHERE user_id = ?').bind(id).first(); if (!h) return null; const at = t => t ? new Date(t).toISOString() : null, list = q => db.prepare(q).bind(id);
  const [links, sent, got] = (await db.batch([list('SELECT h.name, l.state, l.muted, l.at FROM links l JOIN hubs h ON h.user_id = l.other_id WHERE l.user_id = ?'), list('SELECT p.at, p.kind, p.text, h.name FROM pings p JOIN hubs h ON h.user_id = p.user_id WHERE p.from_id = ?'), list('SELECT p.at, p.kind, p.text, h.name FROM pings p JOIN hubs h ON h.user_id = p.from_id WHERE p.user_id = ?')])).map(r => r.results);
  return { agreed: at(h.agreed_at), agreedToText: h.agreed_to, username: h.name, code: h.code, profileFriendsSee: parse(h.card), picture: h.face, trainingNow: h.live_at > Date.now() - LIVE ? parse(h.live) : null, people: links.map(l => ({ name: l.name, state: l.state, muted: !!l.muted, since: at(l.at) })),
    messagesWaiting: { sent: sent.map(m => ({ at: at(m.at), to: m.name, kind: m.kind, text: m.text })), received: got.map(m => ({ at: at(m.at), from: m.name, kind: m.kind, text: m.text })) } };
}
const LISTS = {   // how many on a page · what · one line of it
  posts: [25, 'SELECT id AS nr, at, body, caption, photo FROM posts WHERE user_id = ?1 AND id > ?2 ORDER BY id', '', p => ({ id: p.nr, caption: p.caption, workout: parse(p.body), photo: !!p.photo })],
  comments: [500, 'SELECT c.id AS nr, c.at, c.text, h.name FROM comments c JOIN hubs h ON h.user_id = c.owner_id WHERE c.user_id = ?1 AND c.id > ?2 ORDER BY c.id', 0, c => ({ text: c.text, underAPostOf: c.name })],
  fistBumps: [500, 'SELECT b.post_id AS nr, b.at, h.name FROM bumps b JOIN posts p ON p.id = b.post_id JOIN hubs h ON h.user_id = p.user_id WHERE b.user_id = ?1 AND b.post_id > ?2 ORDER BY b.post_id', '', b => ({ postOf: b.name })],
};
/** GET /v1/me/hub?list=posts|comments|fistBumps&after=<next of the page before> → { items, next }; next is null at the end */
export async function myList(url, user, env) {
  const name = url.searchParams.get('list'), after = url.searchParams.get('after'); if (!Object.hasOwn(LISTS, name)) throw bad(); const [n, q, start, out] = LISTS[name];
  const from = after === null ? start : name === 'comments' ? Number(after) : isId(after); if (name === 'comments' && !Number.isSafeInteger(from)) throw bad();
  const r = (await env.DB.prepare(`${q} LIMIT ${n + 1}`).bind(user.id, from).all()).results;
  return json({ items: r.slice(0, n).map(x => ({ at: new Date(x.at).toISOString(), ...out(x) })), next: r.length > n ? r[n - 1].nr : null });
}
/** the nightly clean-up: messages nobody picked up for a week, workouts that ended without a word, and the oldest photos when all together are too many for the free database */
export const tidyHub = (db, now) => { const old = `(SELECT id FROM posts WHERE photo = 1 ORDER BY at DESC LIMIT -1 OFFSET ${MAX.allPhotos})`;
  return [db.prepare('DELETE FROM pings WHERE at < ?').bind(now - 7 * DAY), db.prepare('UPDATE hubs SET live = NULL, live_at = 0 WHERE live IS NOT NULL AND live_at < ?').bind(now - DAY), db.prepare(`DELETE FROM photos WHERE post_id IN ${old}`), db.prepare(`UPDATE posts SET photo = 0 WHERE id IN ${old}`)]; };

/** what somebody reported, for the control room: the post or comment as it is now, or null when it is gone already. about: 'post:<id>' | 'comment:<id>' */
export async function reported(db, about) {
  const [kind, id] = about.split(':'); if (kind === 'comment') { const c = await db.prepare('SELECT c.text, c.at, h.name FROM comments c JOIN hubs h ON h.user_id = c.user_id WHERE c.id = ?').bind(+id).first(); return c && { kind, by: c.name, at: c.at, text: c.text }; }
  const p = await db.prepare('SELECT p.caption, p.at, p.body, h.name, i.img FROM posts p JOIN hubs h ON h.user_id = p.user_id LEFT JOIN photos i ON i.post_id = p.id WHERE p.id = ?').bind(id).first(), b = p && (parse(p.body) || {});
  return p && { kind, by: p.name, at: p.at, text: p.caption, title: b.name || '', exercises: (b.ex || []).map(x => x.n || x.id), img: p.img };
}
export const removeReported = (db, about) => { const [kind, id] = about.split(':'); return db.prepare(`DELETE FROM ${kind === 'comment' ? 'comments' : 'posts'} WHERE id = ? RETURNING id`).bind(kind === 'comment' ? +id : id).first(); };
