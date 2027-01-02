// The Social Hub on the real Worker with a real D1 database (Miniflare). Run: cd server && npm test   (or node test/social-test.js)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Miniflare, Response as MfResponse, convertV4MiniflareOptions } from 'miniflare';
import { cleanCard, cleanPost, line, MAX, LIVE } from '../src/social.js';
import { tidy } from '../src/tidy.js';
import { OWNED } from '../src/accounts.js';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); let fails = 0;
const ok = (name, good, got) => { if (good) console.log('ok    ' + name); else { fails++; console.log('FAIL  ' + name + (got === undefined ? '' : '  got ' + JSON.stringify(got).slice(0, 400))); } };
const files = fs.readdirSync(path.join(dir, 'src')), OWNER = 'a-long-control-password';
const mf = new Miniflare(convertV4MiniflareOptions({ modulesRoot: path.join(dir, 'src'), modules: ['index.js', ...files.filter(f => f !== 'index.js')].map(f => ({ type: 'ESModule', path: path.join(dir, 'src', f) })), compatibilityDate: '2026-12-01', d1Databases: ['DB'],
  bindings: { ALLOWED_ORIGINS: 'https://petrosvertz.github.io', GOOGLE_CLIENT_IDS: 'web-id', CONTROL_KEY: OWNER }, outboundService: async () => new MfResponse('no', { status: 404 }) }));
try {
  const db = await mf.getD1Database('DB');
  for (const f of fs.readdirSync(path.join(dir, 'migrations')).sort()) for (const st of fs.readFileSync(path.join(dir, 'migrations', f), 'utf8').replace(/--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(st).run();
  const call = async (method, url, token, body) => { const r = await mf.dispatchFetch('https://api.test' + url, { method, headers: { ...(token && { authorization: 'Bearer ' + token }) }, ...(body !== undefined && { body: JSON.stringify(body) }) }), t = await r.text(); let d = null; try { d = JSON.parse(t); } catch {} return { status: r.status, d, code: d && d.error && d.error.code }; };
  const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
  // people who are signed in already (signing in itself: server-test.js)
  const person = async name => { const id = crypto.randomUUID(), token = (await sha(id)), now = Date.now(); await db.batch([db.prepare('INSERT INTO users (id, created_at, name, last_seen) VALUES (?, ?, ?, ?)').bind(id, now, 'Google ' + name, now), db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at, used_at) VALUES (?, ?, ?, ?, ?)').bind(await sha(token), id, now + 1e10, now, now)]);
    const go = (at, body) => call('POST', '/v1/hub/' + at, token, body || {}), get = at => call('GET', '/v1/hub/' + at, token); const p = { id, token, go, get, name, join: async n => { const r = await go('join', { name: n || name, adult: true, text: 2 }); p.code = r.d && r.d.code; return r; } }; return p; };
  const n = async (t, w = '1') => db.prepare(`SELECT count(*) AS n FROM ${t} WHERE ${w}`).first('n'), uid = () => crypto.randomUUID(), JPG = '/9j/' + 'A'.repeat(400);
  const [nikos, maria, eve, zoe] = await Promise.all(['Nikos', 'Μαρία', 'Eve', 'Zoe'].map(person));
  const befriend = async (a, b) => { await a.go('ask', { name: b.uname || b.name, code: b.code }); await b.go('friend', { id: a.id, what: 'accept' }); };

  // ---------- joining ----------
  ok('without a yes nothing opens', (await nikos.get('feed')).code === 'hub_join' && (await nikos.go('beat', {})).code === 'hub_join' && (await nikos.go('post', { id: uid(), body: {} })).code === 'hub_join');
  ok('signed out nothing opens', (await call('GET', '/v1/hub/feed')).code === 'signed_out');
  ok('the yes needs the age and the text in force', (await nikos.go('join', { name: 'Nikos', text: 2 })).code === 'bad_value' && (await nikos.go('join', { name: 'Nikos', adult: true, text: 1 })).code === 'update_app');
  for (const bad of ['', 'ab', 'a b c', '<b>hi</b>', 'x'.repeat(21), '.dot', 'a#b12', 5, null]) ok('refused username ' + JSON.stringify(bad), (await nikos.go('join', { name: bad, adult: true, text: 2 })).code === 'hub_name');
  const j = await nikos.join(); ok('joining gives a code of five without letters that are read wrongly', j.status === 200 && /^[A-HJKMNP-Z2-9]{5}$/.test(j.d.code) && j.d.name === 'Nikos', j.d);
  ok('a second phone gets the same name and code', JSON.stringify((await nikos.go('join', { name: 'Other', adult: true, text: 2 })).d) === JSON.stringify(j.d));
  await Promise.all([maria.join(), eve.join(), zoe.join()]); ok('Greek names work', (await maria.get('friends')).d.me.name === 'Μαρία');
  { const t = await person('Twin'); await t.join('Nikos'); ok('two people may have the same username: the code tells them apart', t.code !== nikos.code && (await maria.go('find', { name: 'nikos', code: t.code })).d.id === t.id); await t.go('leave'); }
  ok('GET /v1/me says it to the app', (h => h.open && h.joined && h.name === 'Nikos' && h.code === nikos.code)((await call('GET', '/v1/me', nikos.token)).d.hub));

  // ---------- friends ----------
  ok('a wrong code finds nobody, and says no more', (await nikos.go('find', { name: 'Μαρία', code: 'AAAAA' })).code === 'hub_nobody' && (await nikos.go('find', { name: 'Μαρία', code: '' })).code === 'hub_nobody' && (await nikos.go('find', { name: 'Μαρία' })).code === 'hub_nobody');
  ok('a request without the code is not possible', (await nikos.go('ask', { id: maria.id })).code === 'hub_nobody' && await n('links') === 0);
  ok('yourself: said', (await nikos.go('find', { name: 'Nikos', code: nikos.code })).code === 'hub_self');
  const f = await nikos.go('find', { name: 'μαρία', code: '#' + maria.code.toLowerCase() }); ok('found with small letters and with the #', f.d.id === maria.id && f.d.name === 'Μαρία' && f.d.state === null, f);
  ok('asked', (await nikos.go('ask', { name: 'Μαρία', code: maria.code })).d.state === 'asked' && (await maria.go('beat', {})).d.asks === 1);
  { const p = (await maria.get('friends')).d.people[0]; ok('a request shows the name, and nothing of the profile yet', p.state === 'waiting' && p.name === 'Nikos' && !('card' in p), p); }
  ok('only the one who was asked can accept', (await nikos.go('friend', { id: maria.id, what: 'accept' })).code === 'hub_gone' && (await eve.go('friend', { id: maria.id, what: 'accept' })).code === 'hub_gone');
  await maria.go('friend', { id: nikos.id, what: 'accept' }); ok('friends on both sides', (await nikos.get('friends')).d.people[0].state === 'friend' && (await maria.get('friends')).d.people[0].state === 'friend');
  await maria.go('ask', { name: 'Eve', code: eve.code }); ok('both asked: friends at once', (await eve.go('ask', { name: 'Μαρία', code: maria.code })).d.state === 'friend' && (await maria.go('find', { name: 'Eve', code: eve.code })).d.state === 'friend');

  // ---------- profile ----------
  await nikos.go('card', { card: { lifts: { bench: { kg: 120, date: '2026-12-01' }, curl: { kg: 9 } }, streak: 12, workouts: 80, weight: 82, ranks: [{ id: 'bench', tier: 'gold', rn: 9 }, { tier: '<img>' }] }, face: JPG });
  { const p = (await maria.get('friends')).d.people.find(x => x.id === nikos.id); ok('friends see lifts, streak and ranks; what is not on the list (body weight) never gets in', p.card.lifts.bench.kg === 120 && !p.card.lifts.curl && p.card.ranks.length === 1 && !('weight' in p.card) && p.face > 0, p);
    ok('the picture', (await maria.get('faces?ids=' + nikos.id)).d.faces[nikos.id] === JPG); const was = p.face; await nikos.go('card', { card: {}, face: JPG }); ok('the same picture again is not a new one', (await maria.get('friends')).d.people.find(x => x.id === nikos.id).face === was); }
  ok('only a real JPEG is taken as a picture', (await nikos.go('card', { card: {}, face: 'iVBOR' })).code === 'bad_value' && (await nikos.go('card', { card: {}, face: '/9j/"onerror=' })).code === 'bad_value');

  // ---------- posts ----------
  const W = (o = {}) => ({ name: 'Leg Day', mins: 61, vol: 8400, sets: 18, prs: 1, heads: { quads: 80, glutes: 40 }, ex: [{ id: 'squat', s: 5, r: '5', w: 100, up: 4, pr: true }], plan: 'GB1~legs~Leg Day~squat,5,5', ...o });
  const pid = uid(); ok('a post with a photo', (await nikos.go('post', { id: pid, body: W(), caption: '  Easy\n day  ', photo: JPG })).d.id === pid); ok('sent twice, there once', (await nikos.go('post', { id: pid, body: W() })).status === 200 && await n('posts') === 1);
  { const p = (await maria.get('feed')).d.posts; ok('a friend sees it, cleaned', p.length === 1 && p[0].by.name === 'Nikos' && p[0].caption === 'Easy day' && p[0].photo && p[0].body.ex[0].id === 'squat' && !p[0].own && !p[0].mine, p); }
  ok('… with the photo', (await maria.get('photo?id=' + pid)).d.img === JPG); ok('a friend of a friend sees nothing of it', (await eve.get('feed')).d.posts.length === 0 && (await eve.get('photo?id=' + pid)).code === 'hub_gone' && (await eve.get('talk?id=' + pid)).code === 'hub_gone' && (await eve.go('bump', { id: pid, on: true })).code === 'hub_gone' && (await eve.go('comment', { id: pid, text: 'x' })).code === 'hub_gone' && (await eve.get('feed?of=' + nikos.id)).code === 'hub_gone');
  { const w = await nikos.go('words', { id: pid, text: '  Later\n words  ' }); ok('words written later, only by the owner', w.d.caption === 'Later words' && (await maria.go('words', { id: pid, text: 'x' })).code === 'hub_gone' && (await maria.get('feed')).d.posts[0].caption === 'Later words' && (await nikos.go('words', { id: uid(), text: 'x' })).code === 'hub_gone', w); await nikos.go('words', { id: pid, text: 'Easy day' }); }
  ok('nobody overwrites or deletes somebody else\'s post', (await maria.go('post', { id: pid, body: W() })).code === 'bad_value' && (await maria.go('unpost', { id: pid })).status === 200 && await n('posts') === 1);
  ok('an empty workout is no post', (await nikos.go('post', { id: uid(), body: W({ ex: [] }) })).code === 'bad_value' && (await nikos.go('post', { id: '../x', body: W() })).code === 'bad_value');
  { const c = cleanPost({ ...W(), kind: 'x', secret: 1, name: 'A\u202eB\u0000', plan: 'javascript:1', heads: { __proto__: 3, 'A"b': 1, quads: 'x', lats: 1e99 }, ex: [{ id: '"><img', n: 'My Lift', s: -4, r: 5, w: 'NaN' }] }); ok('what a phone sends is built again: unknown things, signs that turn text around and nonsense numbers are dropped', c.name === 'AB' && !('secret' in c) && c.plan === '' && c.kind === 'workout' && Object.keys(c.heads).join() === 'lats' && c.heads.lats === 1e6 && c.ex[0].id === '' && c.ex[0].n === 'My Lift' && c.ex[0].s === 0 && c.ex[0].w === 0, c); }
  ok('… also when it is no object at all', cleanCard(null).streak === 0 && cleanCard([1]).ranks.length === 0 && line({}, 5) === '' && line('👍👍👍', 2) === '👍👍');

  // ---------- fist bumps, comments, what is new ----------
  ok('nothing new yet', (await nikos.go('beat', {})).d.news === 0);
  await maria.go('bump', { id: pid, on: true }); await maria.go('bump', { id: pid, on: true }); const c1 = (await maria.go('comment', { id: pid, text: ' <b>Strong</b> ' })).d;
  ok('one bump each, the comment as text', c1.text === '<b>Strong</b>' && (await nikos.go('beat', {})).d.news === 2);
  { const p = (await nikos.get('feed')).d.posts[0]; ok('the post counts them and names who', p.bumps === 1 && p.who[0].name === 'Μαρία' && p.comments === 1 && p.last.text === '<b>Strong</b>' && p.own, p); } ok('looking at the feed clears what is new', (await nikos.go('beat', {})).d.news === 0);
  { const t = (await nikos.get('talk?id=' + pid)).d; ok('everybody who bumped, every comment; the owner of the post may delete any', t.bumps[0].name === 'Μαρία' && t.comments[0].del === true && t.comments[0].by.name === 'Μαρία', t); }
  ok('an empty comment is refused, a long one cut', (await maria.go('comment', { id: pid, text: '\u200b ' })).code === 'bad_value' && (await maria.go('comment', { id: pid, text: 'x'.repeat(900) })).d.text.length === MAX.comment);
  await befriend(eve, nikos); await eve.go('uncomment', { id: c1.id }); ok('somebody else cannot delete a comment', await n('comments', 'id = ' + c1.id) === 1); await nikos.go('uncomment', { id: c1.id }); ok('… the owner of the post can', await n('comments', 'id = ' + c1.id) === 0);
  await maria.go('bump', { id: pid, on: false }); ok('a bump can be taken back', (await maria.get('feed')).d.posts[0].bumps === 0);

  // ---------- mute, block, report ----------
  await maria.go('friend', { id: nikos.id, what: 'mute' }); ok('muted: not in the feed, still a friend', (await maria.get('feed')).d.posts.length === 0 && (await maria.get('feed?of=' + nikos.id)).d.posts.length === 1); await maria.go('friend', { id: nikos.id, what: 'unmute' });
  await eve.go('comment', { id: pid, text: 'mean' }); await eve.go('bump', { id: pid, on: true }); const cid = (await maria.get('talk?id=' + pid)).d.comments.at(-1).id;
  ok('a report reaches the owner of the app, with the words it is about', (await maria.go('report', { id: pid, comment: cid })).status === 200 && (await call('GET', '/control/api/events?kind=person', OWNER)).d.events[0].text === 'Somebody reported a comment: "mean"' && (await call('GET', '/control/api/events?kind=person', OWNER)).d.events[0].userId === eve.id);
  await maria.go('friend', { id: eve.id, what: 'block' }); { const p = (await maria.get('feed')).d.posts[0], t = (await maria.get('talk?id=' + pid)).d; ok('blocked: gone from the friends, and from what they wrote and bumped elsewhere', p.comments === 1 && p.bumps === 0 && p.last.text[0] === 'x' && t.bumps.length === 0 && t.comments.length === 1 && !(await eve.get('friends')).d.people.some(x => x.id === maria.id), [p, t]); }
  ok('… who was blocked is told only that nobody was found', (await eve.go('find', { name: 'Μαρία', code: maria.code })).code === 'hub_nobody' && (await eve.go('ask', { name: 'Μαρία', code: maria.code })).code === 'hub_nobody'); await eve.go('friend', { id: maria.id, what: 'remove' }); ok('… and cannot take the block away', await n('links', "state = 'blocked'") === 1);
  await maria.go('friend', { id: eve.id, what: 'unblock' }); ok('unblocked: strangers again', (await maria.go('find', { name: 'Eve', code: eve.code })).d.state === null);

  // ---------- training now ----------
  ok('no message to somebody who is not training', (await maria.go('ping', { id: nikos.id, text: 'Hi' })).code === 'hub_not_live');
  const L = { name: 'Leg Day', since: Date.now() - 6e5, heads: { quads: 5 }, ex: 'squat', set: 2, of: 5, kg: 100, r: 5 }; await nikos.go('beat', { live: L });
  ok('friends see who trains and what', (l => l && l.ex === 'squat' && l.set === 2 && l.kg === 100)((await maria.get('friends')).d.people.find(x => x.id === nikos.id).live));
  { const w = await db.prepare('SELECT live_at FROM hubs WHERE user_id = ?').bind(nikos.id).first('live_at'); await nikos.go('beat', { live: L }); ok('the same again writes nothing', await db.prepare('SELECT live_at FROM hubs WHERE user_id = ?').bind(nikos.id).first('live_at') === w); ok('… and is not counted as traffic', await n('traffic', "area = 'hub'") > 0 && (await (async () => { const b = await db.prepare("SELECT sum(requests) AS n FROM traffic").first('n'); await nikos.go('beat', {}); await new Promise(r => setTimeout(r, 200)); return await db.prepare("SELECT sum(requests) AS n FROM traffic").first('n') === b; })())); }
  await maria.go('ping', { id: nikos.id, text: 'Is that all?' }); ok('a stranger cannot write', (await zoe.go('ping', { id: nikos.id, text: 'x' })).code === 'hub_gone');
  const b1 = (await nikos.go('beat', { live: L })).d; ok('the message arrives', b1.msgs.length === 1 && b1.msgs[0].text === 'Is that all?' && b1.msgs[0].from.name === 'Μαρία', b1); const b2 = (await nikos.go('beat', { live: L, got: b1.msgs[0].id })).d; ok('… once, and is not kept', b2.msgs.length === 0 && await n('pings') === 0);
  ok('a fist bump back goes also to somebody who does not train', (await nikos.go('ping', { id: maria.id, kind: 'bump' })).status === 200 && (await maria.go('beat', {})).d.msgs[0].kind === 'bump');
  for (let i = 0; i < MAX.waiting; i++) await db.prepare("INSERT INTO pings (user_id, from_id, kind, text, at) VALUES (?, ?, 'msg', 'x', ?)").bind(nikos.id, maria.id, Date.now()).run(); ok('nobody can flood a phone', (await maria.go('ping', { id: nikos.id, text: 'x' })).code === 'slow_down');
  await db.prepare('UPDATE hubs SET live_at = ? WHERE user_id = ?').bind(Date.now() - LIVE - 1000, nikos.id).run(); ok('a phone that went quiet stops counting as training', (await maria.get('friends')).d.people.find(x => x.id === nikos.id).live === null); await nikos.go('beat', { live: L }); await nikos.go('beat', { live: null }); ok('finished: not training any more', await n('hubs', 'live IS NOT NULL') === 0);

  // ---------- pages and limits ----------
  { const t = Date.now(); await db.batch(Array.from({ length: 23 }, (_, i) => db.prepare("INSERT INTO posts (id, user_id, at, body) VALUES (?, ?, ?, '{}')").bind(uid(), eve.id, t - 2 * 864e5 - i * 1000))); let all = [], before = '', r; do { r = (await nikos.get('feed' + before)).d; all.push(...r.posts); before = '?before=' + r.posts.at(-1).at; } while (r.more); ok('the feed comes in pages, nothing twice, newest first', all.length === 24 && new Set(all.map(p => p.id)).size === 24 && all.every((p, i) => !i || p.at < all[i - 1].at), all.length); }
  { let r; for (let i = 0; i < MAX.postsDay; i++) r = await zoe.go('post', { id: uid(), body: W(), photo: JPG }); ok('so many posts a day', r.status === 200 && (await zoe.go('post', { id: uid(), body: W() })).code === 'hub_day');
    await db.prepare('UPDATE posts SET at = at - 200000000 WHERE user_id = ?').bind(zoe.id).run(); for (let i = 0; i < 4; i++) await zoe.go('post', { id: uid(), body: W(), photo: JPG }); ok('the newest photos stay, the posts too', await n('photos', `post_id IN (SELECT id FROM posts WHERE user_id = '${zoe.id}')`) === MAX.photos && await n('posts', `user_id = '${zoe.id}'`) === 14 && await n('posts', `user_id = '${zoe.id}' AND photo = 1`) === MAX.photos); }
  ok('a photo that is too large is refused', [400, 413].includes((await nikos.go('post', { id: uid(), body: W(), photo: '/9j/' + 'A'.repeat(MAX.photo) })).status));

  // ---------- renaming, blocked by the owner, switched off ----------
  await nikos.go('name', { name: 'Nik.T' }); ok('a new name, the same code', (await maria.get('friends')).d.people.some(p => p.name === 'Nik.T') && (await nikos.get('friends')).d.me.code === nikos.code);
  await call('PATCH', '/control/api/users/' + nikos.id, OWNER, { blocked: true }); ok('blocked in the control room: nobody sees them, they can only take their data and leave', (await maria.get('feed')).d.posts.length === 0 && (await maria.get('friends')).d.people.length === 0 && (await nikos.get('feed')).code === 'blocked' && (await nikos.get('photo?id=' + pid)).d.img === JPG); await call('PATCH', '/control/api/users/' + nikos.id, OWNER, { blocked: false });
  await call('PATCH', '/control/api/settings', OWNER, { hubOn: false }); ok('switched off in the control room', (await maria.get('feed')).code === 'hub_off' && (await call('GET', '/v1/config')).d.hub === false); await call('PATCH', '/control/api/settings', OWNER, { hubOn: true });
  ok('the control room counts, it does not read', JSON.stringify((await call('GET', '/control/api/users/' + maria.id, OWNER)).d.hub) === JSON.stringify({ name: 'Μαρία', friends: 1, posts: 0 }));

  // ---------- your data, clean-up, leaving ----------
  { const d = (await call('GET', '/v1/me/data', nikos.token)).d.socialHub; ok('Get My Data has all of it', d.username === 'Nik.T' && d.posts[0].photo && d.people.length === 2 && d.profileFriendsSee && d.picture === JPG && d.messagesWaiting.received.length === MAX.waiting, d); }
  await db.prepare('UPDATE pings SET at = 5').run(); await tidy({ DB: db }); ok('messages nobody picked up go after a week', await n('pings') === 0);
  await eve.go('comment', { id: pid, text: 'one' }); await maria.go('comment', { id: pid, text: 'two' }); await maria.go('leave'); ok('leaving takes everything along, on the friends\' side too', await n('links', `user_id = '${maria.id}' OR other_id = '${maria.id}'`) === 0 && await n('comments', `user_id = '${maria.id}'`) === 0 && await n('hubs', `user_id = '${maria.id}'`) === 0 && await n('comments', "text = 'one'") === 1 && await n('users', `id = '${maria.id}'`) === 1);
  await call('DELETE', '/v1/me', nikos.token); ok('deleting the account too', (await Promise.all(['hubs', 'posts', 'users'].map(t => n(t, `${t === 'users' ? 'id' : 'user_id'} = '${nikos.id}'`)))).join() === '0,0,0' && await n('photos', `post_id = '${pid}'`) === 0 && await n('comments', `post_id = '${pid}'`) === 0 && await n('bumps', `owner_id = '${nikos.id}'`) === 0);
  { const t = (await db.prepare("SELECT m.name FROM sqlite_master m WHERE m.type = 'table' AND EXISTS (SELECT 1 FROM pragma_table_info(m.name) WHERE name = 'user_id')").all()).results.map(r => r.name), hung = (await db.prepare("SELECT m.name FROM sqlite_master m, pragma_foreign_key_list(m.name) k WHERE m.type = 'table' AND k.\"table\" = 'hubs' AND k.\"from\" = 'user_id' AND k.on_delete = 'CASCADE'").all()).results.map(r => r.name); ok('every table with a person in it is emptied with the account', t.every(x => OWNED.includes(x) || hung.includes(x) || x === 'ai_holds'), t.filter(x => !OWNED.includes(x) && !hung.includes(x))); }
} catch (e) { ok('the test ran to the end', false, String(e && e.stack)); }
await mf.dispose(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
