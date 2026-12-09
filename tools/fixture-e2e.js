#!/usr/bin/env node
// The shared pretend athlete (tools/fixtures/athlete.js) loads into the REAL app: saved through Store, still there after a reload,
// and the app reads it (workouts in history, today's food, the muscle mark, the coach's fact sheet). Run: node tools/fixture-e2e.js
const fs = require('fs'), path = require('path'), http = require('http');
const { athlete, SAVED, seedInPage } = require('./fixtures/athlete');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => r.abort());
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() })); });
  await page.goto(`http://localhost:${port}/?r=1`); await sleep(400);
  const today = await page.evaluate(() => todayKey()), A = athlete(today);
  await page.evaluate(seedInPage, A);
  await page.goto(`http://localhost:${port}/?r=2`); await sleep(500);
  const got = await page.evaluate(names => { const o = {}; names.forEach(n => { o[n] = Store.load(n, null); }); o.flags = Store.load('muscleFlags', []); return o; }, SAVED);
  // the profile: the athlete's own details must be unchanged; the app may ADD to it after the reload (achievements earned and rank progress
  // for the 10 workouts are saved into the profile, sooner or later depending on the machine), so only those fields are compared
  const same = n => n === 'profile' ? Object.keys(A.profile).every(k => JSON.stringify((got.profile || {})[k]) === JSON.stringify(A.profile[k])) : JSON.stringify(got[n]) === JSON.stringify(A[n]);
  SAVED.forEach(n => ok(same(n), `${n} saved and still the same after a reload` + (same(n) ? '' : ': ' + JSON.stringify(got[n]).slice(0, 300))));
  ok(got.flags.length === 1 && got.flags[0].head === 'delt_rear', 'the muscle mark is saved');
  const seen = await page.evaluate(() => ({ ses: typeof sessions !== 'undefined' ? sessions.length : -1, today: (dayLog[todayKey()] || []).length,
    flags: typeof injFlags !== 'undefined' ? injFlags.length : -1, allergy: ((profile.foodPrefs || {}).allergies || []).join(), ctx: typeof AthleteContext !== 'undefined' ? AthleteContext.build(Supervisor.spec('gym'), {}) : '' }));
  ok(seen.ses === A.sessions.length, `the app reads all ${A.sessions.length} workouts`);
  ok(seen.today === 3, 'the app reads today\'s 3 foods');
  ok(seen.flags === 1, 'the app reads the muscle mark');
  const ctxText = typeof seen.ctx === 'string' ? seen.ctx : JSON.stringify(seen.ctx);
  ok(seen.allergy === 'peanuts', 'the app reads the peanut allergy');
  ok(/Muscle problems/i.test(ctxText), 'the Gym Coach fact sheet lists the muscle mark');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
