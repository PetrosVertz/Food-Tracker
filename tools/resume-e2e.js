#!/usr/bin/env node
// Refinement Patch 09 (#8): the app always reopens in the live workout (Playwright, real app, real reloads).
// Run: node tools/resume-e2e.js   (exit 1 = a check failed)
// Each "reopen" is a full page reload, which is what a killed / closed phone app does: nothing in memory survives, only saved data.
// Checks: start-up opens the live workout; ticked and only-typed sets come back; the exercise on screen comes back; a rest running when the
// app closed comes back with the time really left (and one that ended while closed does not ring); the workout clock counts the time away;
// no second copy in past workouts (closed mid-save, finish after a reopen, several reopens); a finished workout does not reopen; nothing
// is finished by reopening (only the existing "left open" rule ends a long-abandoned workout, once); coming back after 60 s away reopens it.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, URL0 = `http://localhost:${port}/`;
const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const set = (i, done, ago) => ({ id: 's' + i, type: 'N', w: String(60 + i * 2.5), r: '8', done: !!done, ...(done ? { at: Date.now() - (ago || 60000) } : {}) });
const workout = o => ({ id: 'live1', date: day(), start: new Date(Date.now() - 6e5).toISOString(), clock0: Date.now() - 6e5, name: 'Push', type: 'push', prs: [],
  exercises: [{ exId: 'bench', reps: '8', rest: 90, t0: Date.now() - 5e5, sets: [set(0, 1, 120000), set(1, 1, 60000), set(2)] },
    { exId: 'ohp', reps: '8', rest: 90, sets: [set(0), set(1)] }, { exId: 'front_raise', reps: '12', rest: 60, sets: [set(0)] }], ...(o || {}) });

(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL0, { waitUntil: 'load' });
  // a fresh phone with this saved data, then "open the app"
  const seed = async (act, ses, extra) => { await page.evaluate(([a, s, x]) => { localStorage.clear();
    localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), ...(x || {}) }));
    localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' }));
    if(a) localStorage.setItem('ft.gym.active', JSON.stringify(a)); localStorage.setItem('ft.gym.sessions', JSON.stringify(s || [])); }, [act, ses, extra]); };
  const reopen = async (hash) => { await page.goto(URL0 + '?r=' + Math.random() + (hash ? '#' + hash : ''), { waitUntil: 'load' }); await page.waitForTimeout(900); };
  const st = () => page.evaluate(() => ({ open: document.getElementById('ovSession').classList.contains('open'), active: !!active, id: active && active.id,
    rest: REST ? { end: REST.end, xi: REST.xi, si: REST.si } : null, bar: !!document.getElementById('rbWrap'), ms: sesMs(), cur: +(document.getElementById('sesBody').dataset.cur || 0),
    onX: (() => { const c = document.querySelectorAll('#sesBody>.exc')[+(document.getElementById('sesBody').dataset.cur || 0)]; return c ? +c.dataset.x : null; })(),
    sessions: sessions.length, ids: sessions.map(s => s.id), saved: JSON.parse(localStorage.getItem('ft.gym.active') || 'null'),
    sets: active ? active.exercises.map(x => x.sets.map(s => [s.w, s.r, !!s.done])) : null, toast: (document.getElementById('toast') || {}).textContent || '' }));

  // 1. start-up on another page, workout live, nothing special saved: the live workout opens by itself
  await seed(workout()); await reopen('foods');
  let s = await st();
  ok(s.open && s.active && s.sessions === 0, 'start-up (last page Food): the live workout opens by itself, nothing saved to past workouts');
  ok(s.ms > 5.9e5 && s.ms < 6.3e5, `workout clock counts from its saved start, time away included (${Math.round(s.ms / 1000)} s)`);

  // 2. real use, then kill: tick a set (rest starts), type into the next one without ticking, swipe to exercise 2, reopen
  await page.click('#sesBody>.exc[data-x="0"] .setrow[data-s="2"] [data-ok]'); await page.waitForTimeout(400);
  s = await st(); const restEnd = s.rest && s.rest.end;
  ok(!!restEnd && s.bar && s.saved.restT && s.saved.restT.end === restEnd, 'ticking a set: the rest timer runs and its end time is saved with the workout');
  const box = await page.locator('#sesBody').boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);   // a real swipe (wheel) to the next exercise
  await page.evaluate(() => showCard(document.querySelectorAll('#sesBody>.exc')[1])); await page.waitForTimeout(900);   // the wheel over a card's set list scrolled that list, not the page, so it only 'passed' because the old page rule named the exercise peeking below as the one on screen
  await page.fill('#sesBody>.exc[data-x="1"] .setrow[data-s="1"] [data-w]', '42.5'); await page.fill('#sesBody>.exc[data-x="1"] .setrow[data-s="1"] [data-r]', '7'); await page.waitForTimeout(200);
  s = await st(); const onX = s.onX; ok(onX >= 1 && s.saved.pg === onX, `swiping on: the exercise on screen is saved (pg = ${s.saved.pg}, on screen ${onX + 1})`);
  const before = s.sets;
  await reopen();
  s = await st();
  ok(s.open && s.id === 'live1' && s.sessions === 0, 'killed during rest and reopened: same live workout open, no second workout, nothing finished');
  ok(JSON.stringify(s.sets) === JSON.stringify(before), 'every set comes back: ticked sets ticked, the typed-only set keeps 42.5 kg × 7, not ticked');
  ok(s.onX === onX, `the exercise on screen comes back (exercise ${s.onX + 1})`);
  ok(!!s.rest && s.rest.end === restEnd && s.bar && s.rest.xi === 0, `the rest timer comes back with the time really left (${Math.round((restEnd - Date.now()) / 1000)} s, same end time)`);

  // 3. rest ended while the app was closed: no timer, no bell, still the live workout
  await seed(workout({ restT: { end: Date.now() - 30000, total: 90, xi: 0, si: 1 }, idleFrom: Date.now() - 30000, pg: 2, pgTop: 99999 })); await reopen();
  s = await st();
  ok(s.open && !s.rest && !s.bar && !/rest/i.test(s.toast), 'rest ended while closed: no timer and no "rest done" alert on reopening');
  ok(s.onX === 2, 'the third exercise (saved pg = 2) is on screen');

  // 4. closed between saving to past workouts and clearing the live workout: never a second copy
  const w4 = workout(), done4 = { ...w4, end: new Date().toISOString(), mins: 10, exercises: [{ ...w4.exercises[0], sets: w4.exercises[0].sets.filter(z => z.done) }] };
  await seed(w4, [done4]); await reopen();
  s = await st();
  ok(!s.open && !s.active && !s.saved && s.sessions === 1, 'a workout already in past workouts is not reopened, cleared, and stays one copy');

  // 5. finished workout: reopening shows no live workout
  await seed(null, [done4]); await reopen();
  s = await st(); ok(!s.open && !s.active && s.sessions === 1, 'after finishing: reopening opens no workout and adds nothing');

  // 6. several reopens, then finish: exactly one saved workout
  await seed(workout()); await reopen(); await reopen(); await reopen();
  s = await st(); ok(s.open && s.sessions === 0, 'three reopens in a row: still one live workout, nothing saved yet');
  await page.evaluate(() => finishWorkout()); await page.waitForTimeout(600);
  await page.evaluate(() => finishWorkout()); await page.waitForTimeout(300);
  s = await st(); ok(s.sessions === 1 && s.ids[0] === 'live1' && !s.active, 'finish after the reopens (and a second finish call): exactly one saved workout');
  ok(s.saved === null && !('restT' in (await page.evaluate(() => sessions[0]))) && !('pg' in (await page.evaluate(() => sessions[0]))) && !('pgTop' in (await page.evaluate(() => sessions[0]))), 'the saved workout carries no live-only fields (restT, pg, pgTop)');
  await reopen(); s = await st(); ok(!s.open && s.sessions === 1, 'reopening after that finish: no workout opens, still one saved');

  // 7. abandoned long ago (past the existing auto-end rule): not opened then closed; the existing rule saves it once, ending at the last set
  const old = Date.now() - 40 * 60000;
  await seed(workout({ clock0: old - 6e5, start: new Date(old - 6e5).toISOString(), idleFrom: old, last: old,
    exercises: [{ exId: 'bench', reps: '8', rest: 90, t0: old - 5e5, sets: [{ ...set(0, 1), at: old - 60000 }, { ...set(1, 1), at: old }] }] }));
  await reopen(); await page.waitForTimeout(1200);
  s = await st(); ok(!s.open && !s.active && s.sessions === 1, 'abandoned 40 min ago: not opened on start-up; the existing "left open" rule saved it once');

  // 7b. owner timing (Patch 09 follow-up): 8 min idle → no question yet; 20 min idle → reopens and asks (asked at 10, saved only after 15 more)
  const idle = async m => { const t0 = Date.now() - m * 60000; await seed(workout({ clock0: t0 - 6e5, start: new Date(t0 - 6e5).toISOString(), idleFrom: t0, last: t0,
    exercises: [{ exId: 'bench', reps: '8', rest: 90, t0: t0 - 5e5, sets: [{ ...set(0, 1), at: t0 - 60000 }, { ...set(1, 1), at: t0 }] }] })); await reopen(); await page.waitForTimeout(1200);
    return { ...(await st()), asking: await page.evaluate(() => document.getElementById('ovAsk').classList.contains('open')) }; };
  s = await idle(8); ok(s.open && s.active && !s.asking && s.sessions === 0, '8 min with nothing logged: workout open, no "Finished Your Workout?" yet');
  s = await idle(20); ok(s.open && s.active && s.asking && s.sessions === 0, '20 min with nothing logged: workout reopens and asks "Finished Your Workout?", nothing saved');
  s = await idle(26); ok(!s.open && !s.active && s.sessions === 1, '26 min (10 + 15 with no answer): saved once, ending at the last set');

  // 8. coming back to the app after 60 s or more away reopens the live workout; a quick switch does not
  await seed(workout()); await reopen(); await page.evaluate(() => close('ovSession')); await page.waitForTimeout(200);
  const vis = (v, ago) => page.evaluate(([v, ago]) => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true });
    const now = Date.now; if(ago) Date.now = () => now() + ago; document.dispatchEvent(new Event('visibilitychange')); Date.now = now; }, [v, ago]);
  await vis('hidden'); await vis('visible', 5000); await page.waitForTimeout(300);
  s = await st(); ok(!s.open, 'a 5 s app switch with the workout window closed: stays where you were');
  await vis('hidden'); await vis('visible', 90000); await page.waitForTimeout(300);
  s = await st(); ok(s.open && s.sessions === 0, 'back after 90 s away: the live workout opens again');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + [...new Set(errs)].join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall resume checks pass'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
