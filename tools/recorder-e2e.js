#!/usr/bin/env node
// The workout recorder in the real app, with real taps on a sped-up clock: tick, Skip, +15 s, the bell, swap, remove + Undo, close and reopen the app, End Workout.
// Nothing about it may show on screen. Run: node tools/recorder-e2e.js      (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } }, J = JSON.stringify;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const URL0 = `http://localhost:${srv.address().port}/`, NOW = new Date(2026, 11, 28, 18, 0, 0);
(async () => { const browser = await require('playwright').chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); await ctx.route(u => !u.href.startsWith(URL0), r => r.abort()); const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/^recorder/.test(m.text())) errs.push(m.text()); });
  await page.clock.install({ time: NOW }); await page.goto(URL0);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', tourDone: true, lastBackup: new Date().toISOString() })); localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' }));
    const old = d => ({ id: 'o' + d, date: '2026-12-' + d, start: `2026-12-${d}T18:00:00`, mins: 40, prs: [], type: 'push', name: 'Push', vol: 0, exercises: [{ exId: 'bench', rest: 180, sets: [0, 1, 2].map(i => ({ id: 'q' + d + i, type: 'N', w: '80', r: '8', done: true })) }] }); localStorage.setItem('ft.gym.sessions', JSON.stringify([old(22), old(25)])); });
  const settle = ms => page.clock.runFor(ms || 1200), wait = s => page.clock.fastForward(s * 1000);
  await page.goto(URL0 + '?r=1'); await settle(2500);
  await page.evaluate(() => { startSession({ id: 'tp', name: 'Push', type: 'push', exercises: [{ exId: 'bench', sets: 3, reps: '6-8', rest: 180 }, { exId: 'ohp', sets: 2, reps: '8', rest: 90 }, { exId: 'pushdown', sets: 1, reps: '12', rest: 60 }] }); }); await settle(2500);
  const el = (x, s) => `#sesBody>.exc[data-x="${x}"] .setrow[data-s="${s}"] [data-ok]`, tick = async (x, s, r) => { if(r) await page.evaluate(([x, s, r]) => { const z = active.exercises[x].sets[s]; z.w = String(r[0]); z.r = String(r[1]); saveG('act'); renderSession(); }, [x, s, r]); await page.evaluate(q => document.querySelector(q).click(), el(x, s)); await settle(900); };
  const t0 = await page.evaluate(() => Date.now()); let used = 0; const upTo = async s => { const now = await page.evaluate(() => Date.now()); await page.clock.fastForward(Math.max(0, s * 1000 - (now - t0))); };   // the clock at s seconds after the start
  await upTo(60); await tick(0, 0);
  ok(await page.evaluate(() => !!document.querySelector('#rbWrap') && active.tl.e.some(e => e[1] === 's') && active.tl.e.some(e => e[1] === 'r' && e[2] === 180)), 'a tick and its rest timer are written down');
  ok(await page.evaluate(() => { const e = active.tl.e.find(e => e[1] === 's'); return e[7] === 80 && e[8] === 8; }), 'the grey numbers the set showed (80 × 8)');
  await upTo(90); await page.evaluate(() => document.querySelector('#rbWrap [data-rs="skip"]').click()); await settle(900); await upTo(118); await tick(0, 1, [80, 6]);
  // closed in the middle of the rest and opened again
  await upTo(130); await page.goto(URL0 + '?r=2'); await settle(2500); ok(await page.evaluate(() => active && active.tl.e.some(e => e[1] === 's') && document.getElementById('ovSession').classList.contains('open')), 'the app was closed: the recording comes back with the workout');
  await upTo(272); await tick(0, 2, [80, 7]);
  await page.evaluate(() => { active.exercises[1].exId = 'incline_db'; active.exercises[1].rest = 90; saveG('act'); renderSession(); }); await settle();
  await upTo(500); await tick(1, 0, [24, 10]); await page.evaluate(() => document.querySelector('#rbWrap [data-rs="15"]').click()); await settle(400); const end = await page.evaluate(() => REST.end); await page.clock.runFor(end - await page.evaluate(() => Date.now()) + 300); await settle(1500); ok(await page.evaluate(() => !REST && active.tl.e.some(e => e[1] === '!') && active.tl.e.some(e => e[1] === '+' && e[2] === 15)), '+15 s and the bell');
  const rang = Math.round((end - t0) / 1000); await upTo(rang + 38); await tick(1, 1, [24, 9]);
  await page.evaluate(() => { const g = active.exercises.splice(2, 1)[0]; saveG('act'); active.exercises.push(g); saveG('act'); active.exercises.pop(); saveG('act'); renderSession(); }); await settle();
  const shown = await page.evaluate(() => document.body.innerText); ok(!/recorder|timeline|undefined|NaN/i.test(shown), 'nothing of it shows on the workout page');
  await wait(20); await page.evaluate(() => finishWorkout()); await settle(3000);
  const s = await page.evaluate(() => { const s = sessions[sessions.length - 1]; return { rec: s.rec, tl: 'tl' in s, ids: s.exercises.map(x => x.sets.map(z => z.id)), ex: s.exercises.map(x => x.exId), rows: WorkoutLog.rows(s).map(r => [r.exId, r.rest, r.how, r.work, r.kind]), saved: (Store.load('sessions', []).pop() || {}).rec, act: Store.load('active', null), long: WorkoutLog.timeline(s.id), old: WorkoutLog.rows(sessions[0]).length }; });
  ok(s.rec && !s.tl && J(s.saved) === J(s.rec) && !s.act, 'End Workout: the summary is saved with the workout, the live recording is gone'); const near = (a, b) => Math.abs(a - b) <= 2;
  const R = s.rows; ok(near(R[1][1], 30) && R[1][2] === 's' && near(R[1][3], 28), `skipped after 30 s: ${J(R[1])}`); ok(R[2][2] === 'e' && near(R[2][1], 154 - 31), `not skipped, app closed in between: estimated ${J(R[2])}`); ok(R[3][4] === 1, `the move to the next exercise: ${J(R[3])}`); ok(R[4][2] === 'r' && near(R[4][1], 105) && near(R[4][3], 38), `went when it rang, with +15 s: ${J(R[4])}`);
  ok(J(s.rec.ch) === J({ d: ['pushdown'], w: [['ohp', 'incline_db']] }), `the changes to the plan: ${J(s.rec.ch)}`); ok(s.rec.live === 100 && s.rec.t.lift > 100 && s.rec.t.rest > 200, `the time split: ${J(s.rec.t)}`); ok(s.rec.st && s.rec.st.d && s.rec.st.d.chest === 3, `how they were at the start: ${J(s.rec.st)}`); ok(s.long && s.long.e.length > 12, `the full timeline is kept on this phone (${s.long && s.long.e.length} lines)`);
  ok(await page.evaluate(() => { const s = Store.snapshot(); return !!s.gym.sessions[s.gym.sessions.length - 1].rec && !JSON.stringify(s).includes('wlog:'); }), 'a backup carries the summary, not the long timeline');
  // correcting the workout later keeps the recording
  ok(await page.evaluate(() => { const o = sessions[sessions.length - 1], d = heClone(o); d.exercises[0].sets[1].r = '9'; const r = heCommit(o, d, o.name, o.mins), n = sessions[sessions.length - 1]; return !!r && JSON.stringify(n.rec) === JSON.stringify(o.rec) && !('rec' in n.live) && WorkoutLog.rows(n)[1].rest === WorkoutLog.rows(o)[1].rest; }), 'Edit Workout keeps it');
  // thrown away = nothing kept
  await page.evaluate(() => { startSession({ id: 'tp', name: 'P', type: 'push', exercises: [{ exId: 'bench', sets: 1, reps: '8', rest: 60 }] }); }); await settle(2000); await page.evaluate(() => { active = null; saveG('act'); }); ok(await page.evaluate(() => Store.big.list('wlog:').length === 1 && !Store.load('active', null)), 'a workout thrown away leaves nothing');
  ok(!errs.length, 'no page errors, no recorder faults' + (errs.length ? ': ' + errs.join(' | ') : '')); await browser.close(); srv.close(); console.log(fails ? `\n${fails} check(s) failed.` : '\nAll checks passed.'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
