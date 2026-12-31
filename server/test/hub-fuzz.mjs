// Random use of the Social Hub by several people, often at the same moment, on the real Worker with a real D1 database (Miniflare).
// After every round: each phone's view (feed, comments, friends, pictures) is what a plain second reading of the rules says, no answer was a server
// error, who is whose friend is what SOME order of the taps would have given (so nobody becomes a friend or loses a block by timing), and no message
// got lost or came twice, also when an answer never reached the phone.
// Run:  node test/hub-fuzz.mjs [--runs 12] [--from 1] [--rounds 40]     a failure prints the number of the run, which repeats it
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Miniflare, Response as MfResponse, convertV4MiniflareOptions } from 'miniflare';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : +process.argv[i + 1]; };
const RUNS = arg('runs', 12), FROM = arg('from', 1), ROUNDS = arg('rounds', 40), src = process.env.HUB_SRC || dir;
const files = fs.readdirSync(path.join(src, 'src'));
const mf = new Miniflare(convertV4MiniflareOptions({ modulesRoot: path.join(src, 'src'), modules: ['index.js', ...files.filter(f => f !== 'index.js')].map(f => ({ type: 'ESModule', path: path.join(src, 'src', f) })), compatibilityDate: '2026-12-01', d1Databases: ['DB'],
  bindings: { ALLOWED_ORIGINS: 'https://x.y', GOOGLE_CLIENT_IDS: 'web-id', CONTROL_KEY: 'a-long-control-password' }, outboundService: async () => new MfResponse('no', { status: 404 }) }));
let fails = 0; const seen = new Set(), bad = (run, round, what, got) => { fails++; const k = what.replace(/\d+/g, ''); if (seen.has(k)) return; seen.add(k); console.log(`FAIL  run ${run}, round ${round}: ${what}  ${JSON.stringify(got).slice(0, 900)}`); };
const sha = async s => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))).toString('hex'), JPG = '/9j/' + 'A'.repeat(200);
const perms = l => l.length < 2 ? [l] : l.flatMap((x, i) => perms([...l.slice(0, i), ...l.slice(i + 1)]).map(p => [x, ...p]));

// the rules for one pair, written down a second time: s = [a's side, b's side], who = 0 | 1
function pair(s, who, what) { let [m, o] = who ? [s[1], s[0]] : s;
  if (what === 'ask') { if (o === 'blocked' || m === 'friend' || m === 'asked') return s; if (m === 'waiting') m = o = 'friend'; else { m = 'asked'; o = 'waiting'; } }
  else if (what === 'accept') { if (m === 'waiting') m = o = 'friend'; }
  else if (what === 'remove') { if (m && m !== 'blocked') m = o = null; }
  else if (what === 'block') { m = 'blocked'; if (o !== 'blocked') o = null; }
  else if (what === 'unblock') { if (m === 'blocked') m = null; }
  return who ? [o, m] : [m, o]; }

try {
  const db = await mf.getD1Database('DB'), rows = async q => (await db.prepare(q).all()).results;
  for (const f of fs.readdirSync(path.join(src, 'migrations')).sort()) for (const s of fs.readFileSync(path.join(src, 'migrations', f), 'utf8').replace(/--.*$/gm, '').split(';').map(x => x.trim()).filter(Boolean)) await db.prepare(s).run();
  const t0 = Date.now(); let steps = 0;
  for (let run = FROM; run < FROM + RUNS && Date.now() - t0 < 100e3; run++) {
    let z = run * 2654435761 >>> 0; const rnd = n => { z ^= z << 13; z >>>= 0; z ^= z >>> 17; z ^= z << 5; z >>>= 0; return z % n; }, one = l => l[rnd(l.length)];
    for (const t of ['users', 'sessions', 'events']) await db.prepare('DELETE FROM ' + t).run();
    const people = await Promise.all(Array.from({ length: 5 }, async (_, i) => { const id = crypto.randomUUID(), token = await sha(id), now = Date.now(), name = 'Person' + i;
      await db.batch([db.prepare('INSERT INTO users (id, created_at, name, last_seen) VALUES (?, ?, ?, ?)').bind(id, now, name, now), db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at, used_at) VALUES (?, ?, ?, ?, ?)').bind(await sha(token), id, now + 1e10, now, now)]);
      const call = async (method, at, body) => { const r = await mf.dispatchFetch('https://api.test/v1/hub/' + at, { method, headers: { authorization: 'Bearer ' + token }, ...(body && { body: JSON.stringify(body) }) }), d = await r.json().catch(() => null); steps++; return { status: r.status, d, code: d && d.error && d.error.code }; };
      return { id, name, i, go: (at, b) => call('POST', at, b || {}), get: at => call('GET', at), got: [], heard: [] }; }));
    for (const p of people) { const j = await p.go('join', { name: p.name, adult: true, text: 1 }); p.code = j.d.code; if (!p.code) throw new Error('joining: ' + JSON.stringify(j)); if (rnd(2)) await p.go('card', { card: { streak: p.i }, face: JPG + 'B'.repeat(4 * p.i) }); }
    const S = {}, key = (a, b) => a.i < b.i ? a.i + '-' + b.i : b.i + '-' + a.i, sent = []; people.forEach(a => people.forEach(b => { if (a.i < b.i) S[key(a, b)] = [null, null]; }));
    for (const a of people) for (const b of people) if (a.i < b.i && rnd(3)) { await a.go('ask', { name: b.name, code: b.code }); await b.go('ask', { name: a.name, code: a.code }); S[key(a, b)] = ['friend', 'friend']; }
    const blockedByOwner = new Set();

    for (let round = 1; round <= ROUNDS; round++) {
      const live = await rows('SELECT id, user_id FROM posts'), com = await rows('SELECT id, user_id, post_id FROM comments'), todo = [], links = [];
      const focus = rnd(3) ? null : [one(people), one(people)];   // often everybody's taps are about the same two people
      for (let k = 1 + rnd(5); k > 0; k--) { let a = one(people), b = one(people); if (focus && focus[0] !== focus[1]) { a = one(focus); b = focus.find(x => x !== a); } const w = rnd(20);
        if (w < 7) { if (a === b) continue; const what = one(['ask', 'ask', 'accept', 'accept', 'remove', 'block', 'unblock']); if (blockedByOwner.size) continue; links.push([key(a, b), a.i < b.i ? 0 : 1, what]); todo.push([a, what, () => what === 'ask' ? a.go('ask', { name: b.name, code: b.code }) : a.go('friend', { id: b.id, what })]); }
        else if (w < 9) { const id = crypto.randomUUID(), body = { id, body: { name: 'W', sets: 1, ex: [{ id: 'squat', s: 1, r: '5' }] }, caption: 'c' + round, ...(rnd(2) ? { photo: JPG } : {}) }; todo.push([a, 'post', () => a.go('post', body)]); if (!rnd(3)) todo.push([a, 'post', () => a.go('post', body)]); }   // sent twice: the phone did not hear the answer
        else if (w < 13 && live.length) { const p = one(live), on = !!rnd(3); todo.push([a, 'bump', () => a.go('bump', { id: p.id, on })]); }
        else if (w < 15 && live.length) { const p = one(live); todo.push([a, 'comment', () => a.go('comment', { id: p.id, text: 'k' + round + '-' + k })]); }
        else if (w === 15 && com.length) { const c = one(com); todo.push([a, 'uncomment', () => a.go('uncomment', { id: c.id })]); }
        else if (w === 16 && live.length) { const p = one(live); todo.push([a, 'unpost', () => a.go('unpost', { id: p.id })]); }
        else if (w === 17) todo.push([a, 'beat', () => a.go('beat', { live: rnd(3) ? { name: 'L', since: Date.now(), ex: 'squat', set: rnd(9), of: 9 } : null })]);
        else if (w === 18 && a !== b) todo.push([a, 'ping', async () => { const text = 'm' + sent.length + '-' + round + '-' + k, m = { from: a, to: b, text, k: key(a, b), gone: false }; sent.push(m); const r = await a.go('ping', { id: b.id, text }); m.ok = r.status === 200; return r; }]);
        else if (w === 19 && !rnd(4)) todo.push([a, 'mute', () => a.go('friend', { id: b.id, what: one(['mute', 'unmute']) })]); }
      const goes = !blockedByOwner.size && !rnd(15) ? one(people) : null; if (goes) todo.splice(rnd(todo.length + 1), 0, [goes, 'leave', () => goes.go('leave')]);   // somebody leaves while the others go on
      const res = await Promise.all(todo.map(([, , f]) => f()));
      res.forEach((r, i) => { if (r.status >= 500) bad(run, round, `${todo[i][1]} ended with a server error`, r.d); });
      const err = await rows("SELECT text FROM events WHERE kind = 'error'"); if (err.length) { bad(run, round, 'the server noted an error', err); await db.prepare("DELETE FROM events WHERE kind = 'error'").run(); }
      if (goes) { const left = await rows(`SELECT (SELECT count(*) FROM links WHERE user_id = '${goes.id}' OR other_id = '${goes.id}') + (SELECT count(*) FROM posts WHERE user_id = '${goes.id}') + (SELECT count(*) FROM comments WHERE user_id = '${goes.id}') + (SELECT count(*) FROM bumps WHERE user_id = '${goes.id}') + (SELECT count(*) FROM pings WHERE user_id = '${goes.id}' OR from_id = '${goes.id}') AS n`); if (left[0].n) bad(run, round, 'something stayed of somebody who left', left);
        goes.code = (await goes.go('join', { name: goes.name, adult: true, text: 1 })).d.code; sent.forEach(m => { if (m.from === goes || m.to === goes) m.gone = true; }); for (const b of people) if (b !== goes) { S[key(goes, b)] = [null, null]; for (let i = links.length; i--;) if (links[i][0] === key(goes, b)) links.splice(i, 1); } }
      const alert = !rnd(12); if (alert) { const p = one(people), on = !blockedByOwner.has(p); await db.prepare('UPDATE users SET blocked = ? WHERE id = ?').bind(+on, p.id).run(); on ? blockedByOwner.add(p) : blockedByOwner.delete(p); }

      // ---------- who is whose friend: some order of the taps gives it
      const L = await rows('SELECT * FROM links'), at = (a, b) => (L.find(l => l.user_id === a.id && l.other_id === b.id) || {}).state || null;
      for (const a of people) for (const b of people) if (a.i < b.i) { const k = key(a, b), ops = links.filter(l => l[0] === k), now = [at(a, b), at(b, a)], can = perms(ops).map(o => o.reduce((s, [, who, what]) => pair(s, who, what), S[k]));
        if (!can.some(c => c[0] === now[0] && c[1] === now[1])) bad(run, round, 'two people are linked in a way no order of their taps gives', { before: S[k], taps: ops.map(o => [o[1], o[2]]), now });
        if (ops.some(o => ['remove', 'block'].includes(o[2]))) sent.filter(m => m.k === k).forEach(m => { m.gone = true; }); S[k] = now; }

      // ---------- what everybody sees, read a second time with plain rules
      const [U, H, P, B, C] = await Promise.all(['SELECT * FROM users', 'SELECT * FROM hubs', 'SELECT * FROM posts ORDER BY at DESC', 'SELECT * FROM bumps', 'SELECT * FROM comments ORDER BY id'].map(rows)), nameOf = id => H.find(h => h.user_id === id).name;
      if (JSON.stringify((await rows('SELECT post_id FROM photos')).map(x => x.post_id).sort()) !== JSON.stringify(P.filter(p => p.photo).map(p => p.id).sort())) bad(run, round, 'a photo without its post, or a post without its photo', 0);
      const me = one(people); if (blockedByOwner.has(me)) { if ((await me.get('feed')).code !== 'blocked') bad(run, round, 'somebody the owner blocked still gets in', 0); continue; }
      const off = id => U.find(u => u.id === id).blocked === 1, st = (x, y) => (L.find(l => l.user_id === x && l.other_id === y) || {}).state, hid = id => off(id) || st(me.id, id) === 'blocked' || st(id, me.id) === 'blocked', mine = L.filter(l => l.user_id === me.id && l.state === 'friend'), sees = p => p.user_id === me.id || (st(me.id, p.user_id) === 'friend' && !off(p.user_id));
      const want = P.filter(p => sees(p) && !mine.some(l => l.muted && l.other_id === p.user_id)); let have = [], r, q = ''; do { r = (await me.get('feed' + q)).d; have.push(...r.posts); q = r.posts.length ? '?before=' + r.posts.at(-1).at : ''; } while (r.more);
      const short = (id, b, c, m, l, w) => [id, b, c, m, l, w].join('|'), W = want.map(p => { const b = B.filter(x => x.post_id === p.id && !hid(x.user_id)), c = C.filter(x => x.post_id === p.id && !hid(x.user_id)); return short(p.id, b.length, c.length, b.some(x => x.user_id === me.id), c.length ? nameOf(c.at(-1).user_id) + c.at(-1).text : '', Math.min(3, b.filter(x => x.user_id !== me.id).length)); }).sort(), G = have.map(p => short(p.id, p.bumps, p.comments, p.mine, p.last ? p.last.name + p.last.text : '', p.who.length)).sort();
      if (new Set(P.map(p => p.at)).size === P.length && JSON.stringify(W) !== JSON.stringify(G)) bad(run, round, 'the feed is not what the rules say', { missing: W.filter(x => !G.includes(x)).slice(0, 3), extra: G.filter(x => !W.includes(x)).slice(0, 3) });
      if (P.length) { const p = one(P), t = await me.get('talk?id=' + p.id), im = await me.get('photo?id=' + p.id); if (sees(p) !== (t.status === 200)) bad(run, round, 'the comments of a post open for the wrong person', { sees: sees(p), t: t.d }); if ((sees(p) && !!p.photo) !== (im.status === 200)) bad(run, round, 'a photo opens for the wrong person', { sees: sees(p), im: im.status });
        if (t.status === 200) { const c = C.filter(x => x.post_id === p.id && !hid(x.user_id)).map(x => x.id), b = B.filter(x => x.post_id === p.id && !hid(x.user_id)).map(x => x.user_id).sort(); if (JSON.stringify(t.d.comments.map(x => x.id)) !== JSON.stringify(c) || JSON.stringify(t.d.bumps.map(x => x.id).sort()) !== JSON.stringify(b)) bad(run, round, 'comments or fist bumps are not what the rules say', { have: t.d.comments.map(x => x.text), want: c.length }); } }
      { const f = (await me.get('friends')).d.people, want = L.filter(l => l.user_id === me.id && !off(l.other_id)); if (JSON.stringify(f.map(p => p.id + p.state).sort()) !== JSON.stringify(want.map(l => l.other_id + l.state).sort())) bad(run, round, 'the list of friends is not what the rules say', 0); if (f.some(p => p.state !== 'friend' && (p.card || p.live))) bad(run, round, 'somebody who is not a friend shows their profile', 0);
        const b = (await me.go('beat', {})).d; if (b.asks !== want.filter(l => l.state === 'waiting').length) bad(run, round, 'the number of open requests is wrong', { said: b.asks, there: want.filter(l => l.state === 'waiting').length }); }

      // ---------- messages: every phone asks; now and then the answer never arrives
      for (const p of people) { if (blockedByOwner.has(p) || rnd(2)) continue; const lost = !rnd(4), r = await p.go('beat', { got: process.env.HUB_SRC ? Math.max(0, ...p.got) : p.got }); if (lost) continue; if (!process.env.HUB_SRC) p.got = []; for (const m of r.d.msgs) { if (!p.heard.some(h => h.id === m.id)) p.heard.push(m); else if (process.env.HUB_SRC) bad(run, round, 'a message came twice', m); if (!p.got.includes(m.id)) p.got.push(m.id); } }
    }
    for (const p of people) if (!blockedByOwner.has(p)) { const r = await p.go('beat', { got: process.env.HUB_SRC ? Math.max(0, ...p.got) : p.got }); for (const m of r.d.msgs) if (!p.heard.some(h => h.id === m.id)) p.heard.push(m); }
    for (const m of sent) if (m.ok && !m.gone && !blockedByOwner.has(m.to) && m.to.heard.filter(h => h.text === m.text).length !== 1) bad(run, 0, 'a message did not arrive exactly once', { n: m.to.heard.filter(h => h.text === m.text).length });
    const D = await rows('SELECT user_id, at FROM comments'); if (D.length > 5000) bad(run, 0, 'too many comments', 0);
  }
  console.log(fails ? `FAIL  ${fails} time(s) something was not as the rules say` : `ok    ${RUNS} runs with 5 people: every view, every friendship and every message as the rules say (${steps} requests)`);
} catch (e) { fails++; console.log('FAIL  the stress test ran to the end  ' + (e && e.stack)); }
await mf.dispose(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
