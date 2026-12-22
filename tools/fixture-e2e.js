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
  // Dec 2026 (owner: "I never skip chest dips"): body weight reps typed but not ticked are kept at Finish, with the plan of the day; the strength charts show them
  const fin = await page.evaluate(async () => { const ids = ['dips', 'bench', 'pullup'], tp = { id: 'tpX', name: 'X', type: 'push', exercises: ids.map(exId => ({ id: uid(), exId, sets: 3, reps: '8', rest: 90 })) }; tpls.push(tp);
    const go = async (days, reps) => { startSession(tp); const [d, b] = active.exercises; b.sets.forEach(s => { s.w = '70'; s.r = '8'; s.done = true; s.at = Date.now(); }); d.sets.slice(0, 2).forEach(s => { s.r = String(reps); });
      await finishWorkout(); const s = sessions[sessions.length - 1]; s.date = addDays(todayKey(), -days); s.start = new Date(Date.now() - days * 864e5).toISOString(); return s; };
    const s = await go(9, 10); await go(5, 11); const l = await go(2, 12); AthleteState.touch && AthleteState.touch(); const d = s.exercises.find(x => x.exId === 'dips');
    return { sets: d ? d.sets.map(z => [z.w, z.r]) : null, planned: s.planned, chart: CoachCharts.render({ kind: 'strength', exercise: exById('dips').en }, 'gym'), rows: Profiler.report().workouts.filter(w => w.plannedNotDone).pop() }; });
  ok(fin.sets && fin.sets.length === 2 && fin.sets.every(z => z[0] === '0' && z[1] === '10'), 'finish: 2 dips sets typed but not ticked are saved, the empty third is not (' + JSON.stringify(fin.sets) + ')');
  ok(JSON.stringify(fin.planned) === JSON.stringify([['dips', 3], ['bench', 3], ['pullup', 3]]), 'finish: the plan of the day is saved with the workout');
  ok(fin.rows && fin.rows.plannedNotDone.join() === 'pullup' && fin.rows.exercises[0].mainSets === 2 && fin.rows.exercises[0].plannedSets === 3, 'the profiler report: one set less is not a skip, a real skip is');
  ok(fin.chart && /<svg|class="/.test(JSON.stringify(fin.chart)), 'the strength chart draws a bodyweight exercise (' + JSON.stringify(fin.chart).slice(0, 80) + ')');
  // the training level on the REAL rank scale with the owner's own lifts (15 dips, 12 pull-ups, incline 70 x 7, preacher curl 35 x 9 at 70 kg): intermediate
  const lv = await page.evaluate(() => { const S0 = sessions, P0 = { ...profile }, W0 = weights, td = todayKey(), Z = (w, r) => [1, 2].map(() => ({ id: uid(), type: 'F', w: String(w), r: String(r), done: true }));
    const go = l => { sessions = [20, 10].map(n => ({ id: uid(), date: addDays(td, -n), start: addDays(td, -n) + 'T18:00:00Z', mins: 50, prs: [], exercises: l.map(([exId, w, r]) => ({ exId, sets: Z(w, r) })) })); Store.save('sessions', sessions); return AthleteState.experience(); };
    profile.sex = 'm'; profile.height = 170; delete profile.expSelf; Store.save('profile', profile); weights = { [addDays(td, -20)]: 70 }; Store.save('weights', weights);
    const out = [go([['dips', 0, 15], ['pullup', 0, 12], ['incline_bench', 70, 7], ['ez_preacher', 35, 9]]), go([['dips', 0, 6], ['pullup', 0, 4], ['incline_bench', 35, 8], ['ez_preacher', 15, 8]]), go([['dips', 0, 10], ['pullup', 0, 8], ['incline_bench', 50, 8], ['ez_preacher', 24, 8]])];
    sessions = S0; Store.save('sessions', sessions); weights = W0; Store.save('weights', weights); Object.keys(profile).forEach(k => delete profile[k]); Object.assign(profile, P0); Store.save('profile', profile); return out; });
  ok(lv[0].level === 'intermediate' && lv[1].level === 'beginner' && lv[2].level === 'improving', 'training level: the owner\'s lifts are intermediate, light ones beginner, the ones between improving (' + JSON.stringify(lv) + ')');
  // Undo acts on the food and the day it belongs to, also after another food was added or another day opened
  const un = await page.evaluate(() => { const td = todayKey(), y = addDays(td, -1), key = d => (dayLog[d] || []).map(e => e.id).join(); let undo; const real = toast; window.toast = (m, l, f) => { if(f) undo = f; };
    curDay = td; const t0 = key(td), y0 = key(y); delEntry(dayLog[td][0].id); const gone = key(td) !== t0; curDay = y; undo(); const del = gone && key(td) === t0 && key(y) === y0;
    const m = { id: 'mUndo', name: 'Pot', cookedWeight: 300, kcal: 100, protein: 5, carbs: 5, fat: 5 }; meals.push(m); logQuickMeal('mUndo'); const last = { ...dayLog[td][0], id: 'later' }; dayLog[td].push(last); undo(); const quick = key(td) === t0 + ',later';
    window.toast = real; curDay = td; return { del, quick }; });
  ok(un.del, 'undo of a deleted food puts it back on its own day, not the day on screen');
  ok(un.quick, 'undo of a logged meal removes that meal, not the food added after it');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
