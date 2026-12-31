// What every action costs the free plan, with 50 people and a year of data in the database. A day has 100,000 requests, 100,000 rows written and
// 5,000,000 rows read for everybody together; when one of them is used up the server stops until 00:00 UTC. Each action has a ceiling here, so a
// change that makes one dearer shows up in the test and not on such a day. trips = how often the server waits for the database.
// Run:  node test/cost-test.mjs   (--all: the numbers of every action)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Miniflare, Response as MfResponse, convertV4MiniflareOptions } from 'miniflare';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), all = process.argv.includes('--all');
let fails = 0; const ok = (name, good, got) => { if (good) console.log('ok    ' + name); else { fails++; console.log('FAIL  ' + name + (got === undefined ? '' : '  got ' + JSON.stringify(got).slice(0, 700))); } };

// the real server behind a door that counts what it asks of the database
const DOOR = `import worker from './index.js';
let n = { trips: 0, read: 0, wrote: 0, sql: [] }; const add = (r, q) => { n.read += r.meta.rows_read || 0; n.wrote += r.meta.rows_written || 0; n.sql.push([(r.meta.rows_read || 0), (r.meta.rows_written || 0), q.replace(/\\s+/g, ' ').slice(0, 90)]); return r; };
const st = (s, q) => ({ s, q, bind: (...a) => st(s.bind(...a), q), all: async () => { n.trips++; return add(await s.all(), q); }, run: async () => { if (!q.startsWith('INSERT INTO traffic')) n.trips++; return add(await s.run(), q); },   // counting the traffic happens beside the answer: nobody waits for it
 
  first: async c => { n.trips++; const r = add(await s.all(), q).results[0]; return r === undefined ? null : c ? r[c] : r; } });
const count = db => ({ prepare: q => st(db.prepare(q), q), batch: async l => { n.trips++; const r = await db.batch(l.map(x => x.s)); r.forEach((x, i) => add(x, l[i].q)); return r; } });
export default { async fetch(req, env, ctx) { const later = [];
    if (new URL(req.url).pathname === '/night') { n = { trips: 0, read: 0, wrote: 0, sql: [] }; await worker.scheduled({}, { ...env, DB: count(env.DB) }, { waitUntil: p => later.push(p) }); await Promise.all(later); return Response.json(n); }
    n = { trips: 0, read: 0, wrote: 0, sql: [] }; const t = Date.now(), res = await worker.fetch(req, { ...env, DB: count(env.DB) }, { waitUntil: p => later.push(p) }), body = await res.text(), trips = n.trips;   // trips before the answer: that is what the phone waits for
    for (let i = 0; i < later.length; i++) await later[i]; return Response.json({ status: res.status, size: body.length, body: body.slice(0, 3000), ...n, trips, ms: Date.now() - t }); } };`;
const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify']), jwk = { ...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'k1' };
const b64 = x => Buffer.from(JSON.stringify(x)).toString('base64url'), idToken = async sub => { const s = b64({ alg: 'RS256', kid: 'k1' }) + '.' + b64({ iss: 'https://accounts.google.com', aud: 'web-id', sub, exp: Date.now() / 1000 + 3600, name: 'P' }); return s + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, Buffer.from(s))).toString('base64url'); };
const src = f => ({ type: 'ESModule', path: path.join(dir, 'src', f) }), files = fs.readdirSync(path.join(dir, 'src'));
const mf = new Miniflare(convertV4MiniflareOptions({ modulesRoot: path.join(dir, 'src'), modules: [{ type: 'ESModule', path: path.join(dir, 'src', 'door.js'), contents: DOOR }, ...files.map(src)], compatibilityDate: '2026-12-01', d1Databases: ['DB'],
  bindings: { ALLOWED_ORIGINS: 'https://x.y', GOOGLE_CLIENT_IDS: 'web-id', ANTHROPIC_API_KEY: 'k', CONTROL_KEY: 'a-long-control-password' },
  outboundService: async q => { if (q.url.includes('anthropic')) { await q.text(); return MfResponse.json({ content: [{ type: 'text', text: 'x' }], usage: { input_tokens: 1000, output_tokens: 200 } }); } return MfResponse.json({ keys: [jwk] }); } }));
try {
  const db = await mf.getD1Database('DB'), run = q => db.prepare(q).run(), now = Date.now(), day = Math.floor(now / 864e5), month = new Date(now).toISOString().slice(0, 7);
  for (const f of fs.readdirSync(path.join(dir, 'migrations')).sort()) for (const s of fs.readFileSync(path.join(dir, 'migrations', f), 'utf8').replace(/--.*$/gm, '').split(';').map(x => x.trim()).filter(Boolean)) await run(s);
  // 50 people, three phones each; a year of AI use, days, traffic and events; one person with 4,000 records in the online copy, the others with 500
  const N = (n, from = 0) => `WITH RECURSIVE c(i) AS (SELECT ${from} UNION ALL SELECT i + 1 FROM c WHERE i < ${from + n - 1})`, U = "printf('%08d-0000-4000-8000-000000000000', c.i)", hash = async t => Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from(t))).toString('hex'), token = 'a'.repeat(64);
  await run(`INSERT INTO users (id, created_at, name, last_seen, agreed_at, agreed_to, copy_at, copy_to, seq, schema) ${N(50)} SELECT ${U}, 1, 'Person ' || i, ${now}, 1, 1, 5, 1, 5000, 2 FROM c`);
  await run(`INSERT INTO identities (provider, subject, user_id) ${N(50)} SELECT 'google', 's' || i, ${U} FROM c`);
  for (const k of [0, 1, 2]) await run(`INSERT INTO sessions (token_hash, user_id, expires_at, app, created_at, used_at) ${N(50)} SELECT printf('%064d', i * 3 + ${k}), ${U}, ${now + 170 * 864e5}, 'web/1', 1, ${now} FROM c`);
  await db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, app, created_at, used_at) VALUES (?, ?, ?, ?, 1, ?)').bind(await hash(token), '00000000-0000-4000-8000-000000000000', now + 170 * 864e5, 'web/1', now).run();
  for (const [m, j] of [['claude-haiku-5-5', 'coach-food'], ['claude-haiku-5-5', 'coach-gym'], ['claude-sonnet-5-6', 'coach-gym'], ['claude-haiku-5-5', 'food-meal'], ['claude-haiku-5-5', 'fridge'], ['claude-haiku-5-5', 'other']]) {
    await run(`INSERT INTO ai_days ${N(365, day - 364)} SELECT i, '${m}', '${j}', 5, 0, 0, 1000, 100, 1000, 50 FROM c`);
    for (let u = 0; u < 20; u++) await run(`INSERT INTO ai_usage ${N(180, day - 179)} SELECT printf('%08d-0000-4000-8000-000000000000', ${u}), i, '${m}', '${j}', 5, 0, 0, 1000, 100, 1000, 50 FROM c`); }
  for (let u = 0; u < 50; u++) await run(`INSERT INTO active_days ${N(300, day - 299)} SELECT printf('%08d-0000-4000-8000-000000000000', ${u}), i FROM c`);
  await run(`INSERT INTO ai_month (month, user_id, requests, micros) VALUES ('${month}', '', 100, 1000)`); await run(`INSERT INTO ai_month (month, user_id, requests, micros) ${N(50)} SELECT '${month}', ${U}, 10, 100 FROM c`);
  for (const a of ['account', 'signin', 'sync', 'ai']) for (let h = 0; h < 24; h++) await run(`INSERT INTO traffic (day, hour, area, requests, refused, errors, ms) ${N(100, day - 99)} SELECT i, ${h}, '${a}', 5, 0, 0, 100 FROM c`);
  for (const k of ['person', 'control', 'ai', 'error']) await run(`INSERT INTO events (at, kind, user_id, text) ${N(1000)} SELECT ${now} - 864e5 * 30, '${k}', printf('%08d-0000-4000-8000-000000000000', i % 50), 'something' FROM c`);
  await run(`INSERT INTO records (user_id, name, key, value, updated_at, seq) ${N(4000)} SELECT '00000000-0000-4000-8000-000000000000', 'weights', 'k' || i, '{"kcal":264,"p":14,"c":4,"f":21,"g":100,"name":"something to eat"}', 5, i + 1 FROM c`);
  for (let u = 1; u < 50; u++) await run(`INSERT INTO records (user_id, name, key, value, updated_at, seq) ${N(500)} SELECT printf('%08d-0000-4000-8000-000000000000', ${u}), 'weights', 'k' || i, '70', 5, i + 1 FROM c`);

  const ask = async (at, o = {}) => { const [method, url] = at.split(' '), r = await mf.dispatchFetch('https://api.test' + url, { method, headers: { authorization: 'Bearer ' + (o.key || token), 'x-app': 'web/1', ...o.headers }, ...(o.body ? { body: JSON.stringify(o.body) } : {}) }); return r.json(); };
  const push = (n, from = 0) => ({ body: { schema: 2, changes: Array.from({ length: n }, (_, i) => ({ name: 'foods', key: 'n' + (i + from), at: now, value: { id: 'n' + i, name: 'something', kcal: 100 } })) } }), room = { key: encodeURIComponent('a-long-control-password') }, q = { body: { model: 'claude-haiku-5-5', max_tokens: 500, messages: [{ role: 'user', content: 'What should I eat?' }] }, headers: { 'x-job': 'coach-food' } };
  // [what, request, ceilings: trips, rows read, rows written]
  const LIST = [
    ['the app starts, nobody signed in', 'GET /v1/config', {}, 1, 5, 0], ['the app starts, signed in', 'GET /v1/me', {}, 1, 8, 2], ['somebody asks for news of the online copy: nothing', 'GET /v1/sync/pull?schema=2&since=5000', {}, 1, 12, 2],
    ['one change goes up', 'POST /v1/sync/push', push(1), 2, 12, 6], ['150 changes go up', 'POST /v1/sync/push', push(150, 10), 2, 200, 310], ['a new phone reads 500 records', 'GET /v1/sync/pull?schema=2&since=0', {}, 1, 2600, 2],
    ['a question to the shared AI (the third trip counts it, after the answer)', 'POST /ai/v1/messages', q, 3, 110, 12], ['signing in', 'POST /v1/auth/signin', null, 3, 20, 6], ['is the server well?', 'GET /v1/health', {}, 1, 2, 0],
    ['control room: what needs you, 30 days', 'GET /control/api/overview?days=30', room, 3, 4500, 2], ['control room: 90 days', 'GET /control/api/overview?days=90', room, 3, 11000, 2], ['control room: one person', 'GET /control/api/users/00000000-0000-4000-8000-000000000000', room, 2, 9000, 0],
    ['control room: Server', 'GET /control/api/traffic', room, 1, 12000, 0], ['control room: Safety', 'GET /control/api/safety', room, 1, 4000, 0], ['control room: Activity', 'GET /control/api/events', room, 1, 200, 0],
  ];
  const cost = {};
  for (const [what, at, o, trips, read, wrote] of LIST) {
    const r = await ask(at, o || { body: { provider: 'google', idToken: await idToken('s1') } }); cost[what] = r;
    if (all) { console.log(`      ${String(r.trips).padStart(2)} trips ${String(r.read).padStart(6)} read ${String(r.wrote).padStart(4)} written ${String(r.size).padStart(7)} bytes  ${what}`); if (process.argv.includes('--sql')) r.sql.forEach(s => console.log('          ', ...s)); }
    ok(`${what}: at most ${trips} trips, ${read} rows read, ${wrote} written`, r.status === 200 && r.trips <= trips && r.read <= read && r.wrote <= wrote, { status: r.status, trips: r.trips, read: r.read, wrote: r.wrote, dearest: r.sql.sort((a, b) => b[0] + b[1] * 50 - a[0] - a[1] * 50).slice(0, 4), body: r.status === 200 ? undefined : r.body });
  }
  const night = await (await mf.dispatchFetch('https://api.test/night')).json(); if (all) console.log(`      ${night.trips} trips ${night.read} read ${night.wrote} written  the nightly clean-up`, process.argv.includes('--sql') ? night.sql : '');
  ok('the nightly clean-up: at most 60,000 rows read', night.read <= 60000, night.sql.sort((a, b) => b[0] - a[0]).slice(0, 5));
} catch (e) { ok('the cost test ran to the end', false, String(e && e.stack)); }
await mf.dispose(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
