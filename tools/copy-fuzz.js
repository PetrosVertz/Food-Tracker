#!/usr/bin/env node
// The online copy under random use: several pretend phones run the app's real storage and copy code (store.js, backup.js, server.js, online-copy.js)
// against the real server code with a real SQLite database, and do thousands of random things: change, delete, lose the connection (also after the
// server did it), get closed or killed, have a wrong clock, a full storage, a server that goes back in time, a yes that is taken back and given again. At the end everything must be the same
// everywhere, with the newest change of every record, and nothing may be sent again. The time is pretended, so days pass in a second.
// Run: node tools/copy-fuzz.js [--runs 60] [--from 1] [--seed 7: only this one, and what happened] [--steps 220]      Exit code 1 = something got lost or differs.
process.removeAllListeners("warning"); const fs = require('fs'), path = require('path'), vm = require('vm'), { DatabaseSync } = require('node:sqlite'), { createHash } = require('crypto');
const root = path.join(__dirname, '..'), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? +process.argv[i + 1] : d; }, one = arg('seed', 0), STEPS = arg('steps', 220), RUNS = one ? 1 : arg('runs', 60);
const CODE = ['js/platform/store.js', 'js/platform/backup.js', 'js/platform/server.js', 'js/platform/online-copy.js'].map(f => new vm.Script(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f })), LAST = new vm.Script('this.__A = { Store, Server, OnlineCopy };');
const RealDate = Date, clock = { t: 0 }, clockOf = (skew = 0) => class extends RealDate { constructor(...a){ super(...(a.length ? a : [clock.t + skew])); } static now(){ return clock.t + skew; } };
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
Object.defineProperty(crypto.subtle, 'digest', { value: async (a, d) => new Uint8Array(createHash('sha256').update(d).digest()).buffer });   // the real one works in the background, at its own speed: then no run could be repeated
const tick = () => new Promise(r => setImmediate(r)), J = JSON.stringify, API = 'https://api.test';

// ---------- Cloudflare's database, with SQLite. Every question to it takes a random while, so requests of two phones run through each other ----------
function database(rnd){
  const db = new DatabaseSync(':memory:'), wait = async () => { for(let n = Math.floor(rnd() * 3); n >= 0; n--) await tick(); };
  for(const f of fs.readdirSync(path.join(root, 'server/migrations')).sort()) db.exec(fs.readFileSync(path.join(root, 'server/migrations', f), 'utf8'));
  const ask = (q, a) => { const v = a.map(x => { if(x === undefined) throw new Error('undefined given to the database: ' + q); return typeof x === 'boolean' ? +x : x; }), st = db.prepare(q);
    const results = /\?\d/.test(q) ? st.all(Object.fromEntries(v.map((x, i) => ['?' + (i + 1), x]).filter(([k]) => new RegExp('\\' + k + '(?!\\d)').test(q)))) : st.all(...v); return { results: results.map(r => ({ ...r })), meta: {} }; };
  const st = (q, a = []) => ({ q, a, bind: (...b) => st(q, b), all: async () => { await wait(); return ask(q, a); }, run: async () => { await wait(); return ask(q, a); }, first: async c => { await wait(); const r = ask(q, a).results[0]; return r === undefined ? null : c ? r[c] : r; } });
  return { raw: db, prepare: q => st(q), batch: async l => { await wait(); db.exec('BEGIN'); try{ const r = l.map(x => ask(x.q, x.a)); db.exec('COMMIT'); return r; }catch(e){ db.exec('ROLLBACK'); throw e; } } };
}
// ---------- a phone's database for big things (IndexedDB), as much of it as Store.big uses ----------
function bigStore(m){
  const req = v => ({ result: v }), later = f => setImmediate(f), at = (k, r) => !r || (r.hi !== undefined ? k < r.hi : k > r.lo);
  const db = { transaction: () => { const t = { objectStore: () => ({ put: (v, k) => { m.set(k, J(v)); return req(k); }, delete: k => { m.delete(k); return req(); }, get: k => req(m.has(k) ? JSON.parse(m.get(k)) : undefined), getAllKeys: r => req([...m.keys()].filter(k => at(k, r))), getAll: r => req([...m].filter(([k]) => at(k, r)).map(([, v]) => JSON.parse(v))) }) }; later(() => t.oncomplete && t.oncomplete()); return t; } };
  return { indexedDB: { open: () => { const r = { result: db }; later(() => r.onsuccess && r.onsuccess()); return r; } }, IDBKeyRange: { upperBound: hi => ({ hi }), lowerBound: lo => ({ lo }) } };
}

async function run(seed, say){
  const rnd = rng(seed), pick = a => a[Math.floor(rnd() * a.length)], chance = p => rnd() < p; clock.t = RealDate.UTC(2027, 0, 5, 9); globalThis.Date = clockOf();
  const worker = (await import('file://' + path.join(root, 'server/src/index.js'))).default, db = database(rnd), env = { DB: db, ALLOWED_ORIGINS: 'https://x.y', GOOGLE_CLIENT_IDS: 'web-id', CONTROL_KEY: '' }, UID = '00000000-0000-4000-8000-000000000001';
  db.raw.exec(`INSERT INTO users (id, created_at, name, last_seen) VALUES ('${UID}', ${clock.t}, 'P', ${clock.t})`);
  const log = [], tell = (...a) => { log.push(`${((clock.t - RealDate.UTC(2027, 0, 5, 9)) / 1000).toFixed(1).padStart(9)}s  ${a.join(' ')}`); }, phones = [], bad = [], ever = new Map(); let fog = false;   // ever: every value a record had. fog: a phone was closed while its storage was full, so any time may be lost
  const truth = new Map(), unsure = new Set(), when = {};   // "name key" → the newest change anybody made. unsure: once changed just before a phone was killed, or while its storage was full, so its time may be lost

  const size = P => { let s = 0; P.disk.forEach(v => s += v.length); return s; };   // P.full = so much and no more
  function phone(i, skew){
    const P = { i, disk: new Map(), big: new Map(), offline: false, cut: 0, full: 0, on: false, life: 0, skew };
    P.open = first => { const life = ++P.life, alive = () => P.life === life && P.on, timers = P.timers = new Map(), hear = {}, D = clockOf(P.skew); let tid = 0; P.on = true; P.seen = 'visible';
      const ls = { getItem: k => P.disk.has(k) ? P.disk.get(k) : null, setItem: (k, v) => { if(!alive()) return; if(P.full && size(P) - (P.disk.get(k) || '').length + String(v).length > P.full) throw new Error('QuotaExceededError'); P.disk.set(k, String(v)); }, removeItem: k => { if(alive()) P.disk.delete(k); }, key: n => [...P.disk.keys()][n] ?? null, get length(){ return P.disk.size; } };
      const say2 = []; const c = { localStorage: ls, console: { log(){}, warn: (...a) => { if(a[0] === 'online copy' && a[1]) bad.push('phone ' + i + ': ' + (a[1].stack || a[1])); }, error: (...a) => bad.push('phone ' + i + ': ' + a.join(' ')) }, VERSION: '1', SERVER_URL: API, toast(){}, t: k => k, fmtClock: x => x, S: { srv_offline: 1, srv_server: 1, srv_changed: 1, srv_signed_out: 1, srv_sync_off: 1, srv_sync_consent: 1, srv_daily_limit: 1, srv_copy_busy: 1, srv_day_used: 1, srv_store_full: 1, srv_slow_down: 1, srv_phone_full: 1, srv_update_app: 1 },
        Date: D, Math: Object.assign(Object.create(Math), { random: rnd }), crypto, URLSearchParams, Blob, setImmediate, location: { hash: '' }, history: {}, Phone: { platform: () => 'web' }, profile: {}, settings: {}, aiGate(){}, ...bigStore(P.big),
        setTimeout: (f, ms) => { timers.set(++tid, { at: clock.t + (ms || 0), f }); return tid; }, clearTimeout: x => timers.delete(x), addEventListener: (e, f) => (hear[e] = hear[e] || []).push(f),
        async fetchT(u, o){ const lag = async () => { for(let n = Math.floor(rnd() * 6); n > 0; n--) await tick(); if(!alive()) await new Promise(() => {}); };
          await lag(); if(P.offline) throw new Error('offline'); P.calls = (P.calls || 0) + 1; if(/push/.test(u)) P.pushes = (P.pushes || 0) + 1; const later = [], r = await worker.fetch(new Request(u, o), env, { waitUntil: p => later.push(p) }); await Promise.all(later); if(say){ const b = await r.clone().json(); tell('phone', i, o.method, u.slice(16, 44), r.status, /push/.test(u) ? JSON.parse(o.body).changes.map(x => `${x.name} ${x.key} ${x.deleted ? 'gone' : ''}@${x.at}`).join(', ') : (b.changes || []).map(x => `${x.name} ${x.key} ${x.deleted ? 'gone' : ''}@${x.at}`).join(', ') || J(b).slice(0, 160)); } await lag();
          if(P.cut || P.offline){ P.cut = 0; tell('phone', i, 'never hears the answer to', o.method, u.slice(16, 40)); throw new Error('cut'); } return r; } };
      c.document = { get visibilityState(){ return P.seen; }, addEventListener: c.addEventListener }; vm.createContext(c); CODE.forEach(s => s.runInContext(c)); LAST.runInContext(c); Object.assign(P, c.__A); P.hear = e => (hear[e] || []).forEach(f => f()); P.alive = alive;
      P.mem = {}; P.load = n => { P.mem[n] = P.Store.load(n, EMPTY[n]()); if(n === 'profile') c.profile = P.mem[n]; }; Object.keys(EMPTY).forEach(P.load); P.quiet = true;
      P.OnlineCopy.hooks({ quiet: () => P.quiet, changed: ns => ns.forEach(n => EMPTY[n] && P.load(n)), paint(){}, gone(){ tell('phone', i, 'hears that the copy is gone'); }, done(){} });
      if(!first) P.look(); };
    P.look = () => P.Server.refresh().then(m => { if(m) P.OnlineCopy.heard(m.copy); }).catch(() => {});   // js/account.js update()
    P.close = kill => { if(!kill){ P.seen = 'hidden'; P.hear('visibilitychange'); P.hear('pagehide'); } else if(P.last && clock.t - P.last.at < 500) P.last.k.forEach(k => unsure.add(k)); P.on = false; P.life++; P.timers.clear(); };
    phones.push(P); return P; }
  const EMPTY = { foods: () => [], dayLog: () => ({}), weights: () => ({}), sessions: () => [], logPhr: () => ({}), targets: () => ({}), profile: () => ({}) };
  let n = 0; const day = () => '2027-01-0' + (1 + Math.floor(rnd() * 5));
  // one change on one phone, made the way the app does it: the list in memory is changed, then saved whole
  function edit(P){ const name = pick(Object.keys(EMPTY)), m = P.mem[name], v = 'v' + ++n, wipe = chance(.25); let key, val;
    if(name === 'foods' || name === 'sessions'){ const o = m.length && chance(.7) ? pick(m) : null; key = o ? o.id : name[0] + (chance(.3) ? Math.floor(rnd() * 12) : 'n' + n); const i = m.findIndex(x => x.id === key);
        if(o && wipe) m.splice(i, 1); else { val = name === 'foods' ? { id: key, name: v, kcal: n, updatedAt: '2027' } : { id: key, start: '2027-01-0' + (1 + n % 9), name: v, exercises: [] }; if(i < 0) m.push(val); else m[i] = val; } if(name === 'sessions') m.sort((a, b) => a.start.localeCompare(b.start)); }
    else if(name === 'dayLog'){ const d = day(), l = m[d] = m[d] || [], o = l.length && chance(.6) ? pick(l) : null, id = o ? o.id : 'l' + n, i = l.findIndex(x => x.id === id); key = d + '/' + id; if(o && wipe) l.splice(i, 1); else { val = { id, name: v, g: n }; if(i < 0) l.push(val); else l[i] = val; } if(!l.length) delete m[d]; }
    else if(name === 'targets'){ key = '_'; val = P.mem.targets = { kcal: n }; } else if(name === 'profile'){ key = '_'; m[pick(['name', 'height', 'age2', 'note'])] = v; val = null; }
    else { key = name === 'weights' ? day() : 'phrase ' + Math.floor(rnd() * 9); if(wipe && key in m) delete m[key]; else val = m[key] = name === 'weights' ? n : { f: v }; }
    clock.t += 1 + Math.floor(rnd() * 40); const k = name + ' ' + key, ok = P.Store.save(name, P.mem[name]); P.last = { at: clock.t, k: P.last && clock.t - P.last.at < 500 ? [...P.last.k, k] : [k] };
    if(!ok){ P.load(name); return; }   // the storage was full: the app says so, nothing changed
    if(k !== 'profile _'){ if(!ever.has(k)) ever.set(k, new Set()); ever.get(k).add(val === undefined ? undefined : J(val)); }
    truth.set(k, { v: val === undefined ? undefined : J(val), by: P.i }); if(P.full) unsure.add(k);   // no room to write down when: a deleted thing may come back, and which of two phones was later is a guess. Nothing else may go wrong
     tell('phone', P.i, val === undefined ? 'deletes' : 'saves', k, val ? J(val) : ''); }
  // the time goes on: every timer that is due runs, and what it starts runs through the others
  async function pass(ms){ const end = clock.t + Math.round(ms); for(;;){ let next = null; phones.forEach(P => P.on && P.timers.forEach((x, id) => { if(x.at <= end && (!next || x.at < next.x.at)) next = { P, id, x }; })); if(!next) break;
      clock.t = Math.max(clock.t, next.x.at); next.P.timers.delete(next.id); next.x.f(); for(let i = 0; i < 1 + rnd() * 6; i++) await tick(); } clock.t = Math.max(clock.t, end); for(let i = 0; i < rnd() * 10; i++) await tick(); }
  const rest = async () => { for(let i = 0; i < 4000; i++){ await tick(); let any = false; phones.forEach(P => { if(!P.on) return; const s = P.OnlineCopy.state(); if((s && s.busy) || [...P.timers.values()].some(x => x.at <= clock.t)) any = true; }); if(!any){ for(let k = 0; k < 40; k++) await tick(); if(!phones.some(P => P.on && P.OnlineCopy.state() && P.OnlineCopy.state().busy)) return; }
      if(i % 5 === 4) await pass(50); } bad.push('it never comes to rest: ' + J(phones.map(P => P.on && P.OnlineCopy.state()))); };
  const all = P => Object.fromEntries(P.Store.copy.names().map(x => [x, Object.fromEntries(P.Store.copy.rows(x).map(r => [r[0], J(r[1])]))])), flat = o => new Map(Object.entries(o).flatMap(([x, r]) => Object.entries(r).map(([k, v]) => [x + ' ' + k, v])));

  // ---------- two to four phones, all linked ----------
  const token = i => createHash('sha256').update('t' + seed + i).digest('hex'), wild = seed % 4 === 0;   // every fourth run has phones with a wrong clock: then only "the same everywhere" can be asked for
  const many = 2 + Math.floor(rnd() * 3); for(let i = 0; i < many; i++){ const P = phone(i, wild && i ? Math.floor((rnd() - .5) * 8 * 36e5) : 0);
    db.raw.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, app, created_at, used_at) VALUES (?, ?, ?, ?, ?, ?)').run(createHash('sha256').update(token(i)).digest('hex'), UID, clock.t + 170 * 864e5, 'web/1', clock.t, clock.t);
    P.disk.set('ft.schema', '2'); P.disk.set('ft.account.v1', J({ id: UID, provider: 'google', name: 'P', token: token(i), expiresAt: 1 }));
    P.open(true); for(let k = 0; k < rnd() * 12; k++) edit(P); await P.Server.refresh(); await P.OnlineCopy.link(); await rest(); }
  for(let r = 0; r < 2; r++) for(const P of phones){ P.look(); await rest(); }
  const begin = flat(all(phones[0])); truth.clear(); unsure.clear(); begin.forEach((v, k) => truth.set(k, { v })); tell('—— all linked:', begin.size, 'records'); let undone = false, kept = null, offs = 0;

  for(let s = 0; s < STEPS; s++){ const P = pick(phones), x = rnd();
    if(!P.on){ if(chance(.5)){ P.open(); tell('phone', P.i, 'opens'); } await pass(rnd() * 3e4); continue; }
    if(x < .5) edit(P); else if(x < .62) await pass(rnd() * 40000); else if(x < .7){ P.offline = !P.offline; tell('phone', P.i, P.offline ? 'has no connection' : 'is online'); if(!P.offline) P.hear('online'); }
    else if(x < .76){ P.cut = 1; } else if(x < .82){ const kill = chance(.4); tell('phone', P.i, kill ? 'is killed' : 'is closed'); if(P.full) fog = true; P.close(kill); }
    else if(x < .88){ P.seen = 'hidden'; P.hear('visibilitychange'); await pass(chance(.4) ? 6e5 * rnd() : 2000); P.seen = 'visible'; if(P.on) P.hear('visibilitychange'); }
    else if(x < .92) P.quiet = !P.quiet; else if(x < .94){ P.full = P.full ? 0 : size(P); tell('phone', P.i, 'storage', P.full ? 'full' : 'has room'); } else if(x < .95) await pass(rnd() * 864e5);
    else if(x < .96 && !kept){ kept = db.raw.prepare('SELECT * FROM records').all().map(r => ({ ...r })); kept.seq = db.raw.prepare('SELECT seq FROM users').get().seq; }
    else if(x < .965 && kept){ tell('—— THE SERVER GOES BACK IN TIME'); undone = true; db.raw.exec('BEGIN; DELETE FROM records'); const ins = db.raw.prepare('INSERT INTO records (user_id, name, key, value, updated_at, seq) VALUES (?, ?, ?, ?, ?, ?)'); kept.forEach(r => ins.run(r.user_id, r.name, r.key, r.value, r.updated_at, r.seq)); db.raw.exec(`UPDATE users SET seq = ${kept.seq}, copy_at = copy_at + 1; COMMIT`); kept = null; }   // what server/tools/undo.mjs does
    // in every fifth run somebody takes the yes back, or gives it again: the server forgets everything, every phone keeps its own, and later they join again. Which of two changes made apart wins is then a matter of the rules for joining
    else if(x < .975 && seed % 5 === 0 && !P.offline){ fog = true; const was = P.OnlineCopy.linked(); tell('—— phone', P.i, was ? 'takes the yes back' : 'gives a yes again'); await (was ? P.OnlineCopy.unlink() : P.OnlineCopy.link()).catch(e => tell('that did not work:', e.code)); if(was) offs++; kept = null; }
    if(chance(.6)) await pass(rnd() * 4000); if(bad.length) break; }

  // ---------- everything calms down, then it must be the same everywhere ----------
  phones.forEach(P => { P.offline = false; P.cut = P.full = 0; P.quiet = true; if(!P.on) P.open(); }); await pass(864e5); await rest();
  if(offs) for(const P of phones){ P.look(); await rest(); if(!P.OnlineCopy.linked()){ await P.OnlineCopy.link().catch(e => bad.push(`phone ${P.i} cannot join again: ` + e.code)); await rest(); } }
  for(let r = 0; r < 3; r++) for(const P of phones){ P.look(); await rest(); }
  const server = new Map(db.raw.prepare('SELECT name, key, value FROM records WHERE value IS NOT NULL').all().map(r => [r.name + ' ' + r.key, r.value])), short = v => v === undefined ? 'nothing' : v;
  for(const P of phones){ const mine = flat(all(P)), diff = [...new Set([...mine.keys(), ...server.keys()])].filter(k => mine.get(k) !== server.get(k)); if(diff.length) bad.push(`phone ${P.i} and the server differ in ${diff.length}: ` + diff.slice(0, 3).map(k => `${k}: ${short(mine.get(k))} / ${short(server.get(k))}`).join(' · '));
    const st = P.OnlineCopy.state(); if(!st || st.err) bad.push(`phone ${P.i} has a problem at the end: ` + J(st)); Object.keys(EMPTY).forEach(x => { if(J(P.mem[x]) !== J(P.Store.load(x, EMPTY[x]()))) bad.push(`phone ${P.i}: ${x} on the screen is not what is saved`); }); }
  new Set([...ever.keys(), ...server.keys()]).forEach(k => { if(k !== 'profile _' && !(ever.get(k) || new Set()).has(server.get(k))) bad.push(`${k}: it is ${short(server.get(k))} at the end, which nobody ever made it`); });
  if(!wild && !fog) truth.forEach((x, k) => { if(k === 'profile _' || unsure.has(k)) return; if(server.get(k) !== x.v) bad.push(`${k}: the newest change was ${short(x.v)}${x.by === undefined ? '' : ' on phone ' + x.by}, but everywhere it is ${short(server.get(k))}`); });
  const before = phones.map(P => P.pushes); for(const P of phones){ P.look(); await rest(); } phones.forEach((P, i) => { if(P.pushes !== before[i]) bad.push(`phone ${i} sends something again though nothing changed`); });
  const calls = phones.reduce((s, P) => s + (P.calls || 0), 0); if(calls > 700) bad.push(`${calls} requests for ${n} changes: somebody asks again and again`);
  const counted = db.raw.prepare('SELECT stored, seq FROM users').get(); phones.forEach(P => P.close(true));
  if(say) console.log(log.join('\n')); return { bad, undone, offs, records: server.size, changes: n, calls: phones.reduce((s, P) => s + P.calls, 0), seq: counted.seq };
}

(async () => { let fails = 0, total = { records: 0, changes: 0, calls: 0, undone: 0, offs: 0 }; const seeds = one ? [one] : Array.from({ length: RUNS }, (_, i) => i + arg('from', 1)), start = RealDate.now(), kinds = {};
  for(const s of seeds){ let r; try{ r = await run(s, one); }catch(e){ r = { bad: ['the test itself: ' + (e && e.stack)] }; } if(r.bad.length){ fails++; if(fails <= 12) console.log(`FAIL  run ${s}: ` + [...new Set(r.bad)].slice(0, one ? 20 : 3).join('\n        ').slice(0, 1800)); } else if(!one && s % 10 === 0) console.log(`ok    runs up to ${s}`);
    total.records += r.records || 0; total.changes += r.changes || 0; total.calls += r.calls || 0; total.undone += r.undone ? 1 : 0; total.offs += r.offs ? 1 : 0; }
  console.log(`${fails ? 'FAIL ' : 'ok   '} ${seeds.length} runs, ${total.changes} changes on 2 to 4 phones, ${total.calls} requests, the server went back in time in ${total.undone} of them, the yes was taken back in ${total.offs}: ${fails ? fails + ' runs ended wrong (node tools/copy-fuzz.js --seed N shows one)' : 'the same everywhere, nothing lost, nothing sent twice'} (${((RealDate.now() - start) / 1000).toFixed(0)} s)`);
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0); })();
