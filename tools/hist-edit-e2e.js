#!/usr/bin/env node
// Refinement Patch 10 (#25) in the real app (Playwright): Edit Past Workout. Cancel changes nothing, bad values are refused, the date / id never
// change, records (PRs) of this and later workouts are worked out again, everything is saved in ONE save, achievements stay as earned live.
// Run: node tools/hist-edit-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
// a fixed day in the middle of a rank season: ranks count this season's workouts only, and a season starts on 1 January and 1 July
const NOW = new Date('2027-03-15T12:00:00').getTime();
const day = n => { const d = new Date(NOW - n * 864e5); return d.toISOString().slice(0, 10); };
const at = (n, h) => new Date(day(n) + `T${String(h).padStart(2, '0')}:00:00`).toISOString();
const S = (id, w, r, o) => ({ id, type: 'N', w: String(w), r: String(r), done: true, ...o });
const ses = (id, n, sets, o) => ({ id, date: day(n), start: at(n, 10), end: at(n, 11), mins: 60, name: 'Push', type: 'push', tplId: null, prs: [], kcal: 200, vol: 0,
  exercises: [{ exId: 'bench', reps: '8', rest: 90, sets }], ...o });
const seed = () => [
  ses('s1', 10, [S('a1', 60, 8), S('a2', 60, 8), S('a3', 60, 8)], { vol: 1440 }),
  ses('s2', 5, [S('b1', 62.5, 8, { pr: 'w' }), S('b2', 62.5, 8), S('b3', 62.5, 8)], { vol: 1500, prs: [{ exId: 'bench', kind: 'w', w: 62.5, r: 8 }, { exId: 'bench', kind: 'v', vol: 1500, prev: 1440 }] }),
];
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
  page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({ time: NOW });
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await page.evaluate(([s, w]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.weights.v1', JSON.stringify({ [w]: 80 }));
    localStorage.setItem('ft.gym.sessions', JSON.stringify(s)); }, [seed(), day(20)]);
  await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(3200);   // achievements are seeded from the live history at start-up
  const stored = () => page.evaluate(() => localStorage.getItem('ft.gym.sessions'));
  const ledger = () => page.evaluate(() => JSON.stringify((JSON.parse(localStorage.getItem('ft.profile.v1')) || {}).ach || null));
  const streakRec = () => page.evaluate(() => { const v = Streak.view(); return JSON.stringify([v.total, v.best, v.savers && v.savers.n, [...Streak.qualDays(sessions)].sort(), localStorage.getItem('ft.streak.v1')]); });
  const openEd = async id => { await page.evaluate(id => { closeAll && closeAll(); showSummary(sessions.find(s => s.id === id)); }, id).catch(() => page.evaluate(id => showSummary(sessions.find(s => s.id === id)), id));
    await page.waitForTimeout(250); await page.click('#smEditB'); await page.waitForTimeout(250); };
  const box = (x, s, k) => `#heList .hecard[data-x="${x}"] .herow[data-s="${s}"] [data-hf="${k}"]`;
  // a box set the way typing ends up (the app's caret rule puts the cursor at the end, so Playwright's fill would append)
  const fillv = (sel, v) => page.evaluate(([sel, v]) => { const el = document.querySelector(sel); el.focus(); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, v]);
  const changes = () => page.evaluate(() => { window.__chg = []; if(!window.__chgOn){ window.__chgOn = 1; Store.onChange(n => window.__chg.push(n)); } });

  const s0 = await stored(), a0 = await ledger(), k0 = await streakRec(), rk0 = await page.evaluate(() => rankNow(['bench']).bench);
  ok(JSON.parse(k0)[3].length === 2, 'streak sees the 2 workout days');
  ok(a0 !== 'null' && JSON.parse(a0).got.press_start, 'achievements seeded from the live history (Press Start earned)');
  ok(!JSON.parse(a0).got.elephant, 'Elephant (5000 kg in total) is not earned live (2940 kg)');

  // ---- the editor opens from the past workout's sheet, with the date shown but not editable
  await openEd('s1');
  ok(await page.evaluate(() => document.getElementById('ovHistEdit').classList.contains('open')), 'Edit Workout on a past workout opens the editor');
  ok(await page.evaluate(() => !document.querySelector('#ovHistEdit input[type="date"], #ovHistEdit [data-hf="date"]')), 'there is no date field (the date stays as it is)');
  ok(await page.evaluate(() => document.querySelectorAll('#heList .hecard .herow[data-s]').length === 3), 'all 3 sets are listed');

  // ---- Cancel: no changes
  await fillv(box(0, 0, 'w'), '150'); await fillv('#heMins', '75');
  await page.click('#ovHistEdit [data-close]'); await page.waitForTimeout(200);
  ok(await stored() === s0, 'Cancel: saved workouts unchanged byte for byte');
  ok(await page.evaluate(() => HE === null), 'Cancel: the draft is thrown away');
  await openEd('s1');
  ok(await page.inputValue(box(0, 0, 'w')) === '150' && await page.inputValue('#heMins') === '75' && await page.evaluate(() => HE.d.exercises[0].sets[0].w === '150'),
    'reopening within 3 min brings the unsaved draft back (the app-wide draft memory), boxes and draft agree');
  ok(await stored() === s0, '... and it is still not saved');
  await fillv(box(0, 0, 'w'), '60'); await fillv('#heMins', '60'); await page.click('#ovHistEdit [data-close]'); await page.waitForTimeout(200);
  await openEd('s1');
  ok(await page.inputValue(box(0, 0, 'w')) === '60' && await page.inputValue('#heMins') === '60', 'reopening shows the saved values once the draft matches them');

  // ---- Save with nothing changed writes nothing
  await changes(); await page.click('#heSave'); await page.waitForTimeout(200);
  ok(await stored() === s0 && (await page.evaluate(() => window.__chg.length)) === 0, 'Save without a change: nothing written');

  // ---- invalid values are refused, nothing saved
  await openEd('s1');
  for(const [sel, v, what] of [[box(0, 1, 'r'), '', 'empty reps'], [box(0, 1, 'r'), '0', 'zero reps'], [box(0, 1, 'w'), '-5', 'negative kg'], ['#heMins', '0', 'zero minutes'], ['#heMins', 'abc', 'text minutes']]){
    await fillv(sel, v); await page.click('#heSave'); await page.waitForTimeout(150);
    ok(await stored() === s0 && await page.evaluate(sel => document.querySelector(sel).classList.contains('bad'), sel), `invalid ${what}: refused, box marked, nothing saved`);
    await fillv(sel, sel === '#heMins' ? '60' : sel.includes('"r"') ? '8' : '60'); }
  await page.click('#ovHistEdit [data-close]'); await page.waitForTimeout(150);
  ok(await stored() === s0, 'after the refused tries: still unchanged');

  // ---- a real correction: s1 bench 60 -> 150 kg x 10 (makes s2's 62.5 no longer a record), 60 -> 70 minutes
  await openEd('s1'); await changes();
  for(let j = 0; j < 3; j++){ await fillv(box(0, j, 'w'), '150'); await fillv(box(0, j, 'r'), '10'); }
  await fillv('#heMins', '70'); await page.click('#heSave'); await page.waitForTimeout(400);
  const L = JSON.parse(await stored()), e1 = L.find(s => s.id === 's1'), e2 = L.find(s => s.id === 's2'), o1 = seed()[0];
  ok(!(await page.evaluate(() => document.getElementById('ovHistEdit').classList.contains('open'))), 'Save closes the editor');
  ok(e1.id === 's1' && e1.date === o1.date && e1.start === o1.start, 'id, date and start time unchanged');
  ok(e1.exercises[0].sets.map(s => s.id).join() === 'a1,a2,a3', 'set ids unchanged');
  ok(e1.exercises[0].sets.every(s => s.w === '150' && s.r === '10') && e1.mins === 70, 'corrected kg, reps and minutes saved');
  ok(e1.vol === 4500, 'volume worked out again (4500): ' + e1.vol);
  ok(new Date(e1.end).getTime() - new Date(e1.start).getTime() === 70 * 60000, 'end time follows the corrected minutes');
  ok(e1.live && e1.live.exercises[0].sets[0].w === '60' && e1.live.mins === 60 && e1.live.vol === 1440, 'the live-recorded workout is kept (audit + achievements)');
  ok(Array.isArray(e1.edits) && e1.edits.length === 1 && e1.edits[0].at > 0, 'correction time logged');
  ok(!e2.prs.some(p => p.kind === 'w' || p.kind === 'v'), 'later workout s2: its 62.5 kg weight / volume records are gone (150 kg came before)');
  ok(e2.live && e2.live.prs.length === 2 && e2.edits[0].src === 's1', 's2 keeps its live records in its live copy, logged as changed by s1');
  ok(e2.exercises[0].sets[0].w === '62.5' && e2.date === seed()[1].date, 's2 sets and date untouched');
  const ch = await page.evaluate(() => window.__chg.filter(n => n === 'sessions').length);
  ok(ch === 1, 'one save of past workouts for the whole correction (consumers refresh once): ' + ch);
  ok(await page.evaluate(() => sessions.find(s => s.id === 's1').exercises[0].sets[0].w === '150'), 'the app state uses the corrected workout');
  ok(await page.evaluate(() => exHistory('bench').find(h => h.date === sessions[0].date).top.w === '150'), 'set memory / progression history reads the correction');
  ok(await page.evaluate(() => { const r = RecoveryPlus.compute(); return !!r; }), 'RECOVERY+ recomputes without error');
  ok(await page.evaluate(() => !document.getElementById('ovRankFx').classList.contains('open')), 'no Rank Up screen for a correction');
  ok(await ledger() === a0, 'achievement ledger unchanged by the correction');
  const rk1 = await page.evaluate(() => [rankNow(['bench']).bench, (profile.rankSeen || {}).bench]);
  ok(rk1[0] != null && rk1[0] > rk0 && rk1[1] === rk1[0], `bench rank worked out again from the correction (${rk0} -> ${rk1[0]}) and noted quietly as seen`);
  ok(await streakRec() === k0, 'streak unchanged (dates never change)');

  // ---- achievements stay live-only: a new live workout does not unlock what only the corrected history would (Elephant at 5000 kg)
  const got = await page.evaluate(() => { sessions.push({ id: 'l1', date: todayKey(), start: new Date().toISOString(), mins: 30, prs: [], vol: 200, kcal: 50,
    exercises: [{ exId: 'bench', sets: [{ id: 'z', type: 'N', w: '20', r: '10', done: true, at: Date.now() }] }] }); saveG('ses'); return Ach.record('workout').map(a => a.id); });
  ok(!got.includes('elephant') && !JSON.parse(await ledger()).got.elephant, 'next live workout: no achievement from the corrected history (' + got.join(',') + ')');
  ok(await page.evaluate(() => { const v = Ach.scan(sessions.map(s => ({ ...s })), { ex: id => { const x = exById(id); return { e: x.e, m: x.m }; }, load: (id, w) => loadOf(id, w), lv: (id, w) => +w || 0, bodyW: () => 80, lower: () => false, target: () => null, board: () => ({}) }); return !!v.elephant; }),
    'control: the corrected history WOULD give Elephant if achievements read it');
  await page.evaluate(() => { sessions = sessions.filter(s => s.id !== 'l1'); saveG('ses'); });

  // ---- a correction that MAKES a record: s2 bench 62.5 -> 160 kg x 10 beats s1's corrected 150
  await openEd('s2'); for(let j = 0; j < 3; j++){ await fillv(box(0, j, 'w'), '160'); await fillv(box(0, j, 'r'), '10'); } await page.click('#heSave'); await page.waitForTimeout(400);
  const p2 = JSON.parse(await stored()).find(s => s.id === 's2');
  ok(p2.prs.some(p => p.kind === 'w' && p.w === 160) && p2.prs.some(p => p.kind === 'v' && p.vol === 4800 && p.prev === 4500), 'corrected s2 now holds the weight (160) and volume (4800 vs 4500) records');
  ok(await page.evaluate(() => document.getElementById('ovSummary').classList.contains('open') && /160/.test(document.getElementById('smBody').textContent)), 'the open workout sheet shows the corrected records');
  ok(await ledger() === a0, 'achievement ledger unchanged (a new record from a correction is not an achievement)');
  ok(JSON.parse(await stored()).find(s => s.id === 's1').prs.length === 0, 'earlier workout s1 unchanged by a later correction (no history before it)');
  await openEd('s2'); for(let j = 0; j < 3; j++){ await fillv(box(0, j, 'w'), '62.5'); await fillv(box(0, j, 'r'), '8'); } await page.click('#heSave'); await page.waitForTimeout(400);

  // ---- add a forgotten exercise and a set; remove a set; set type; reload keeps it
  await openEd('s2');
  await page.evaluate(() => { heAddEx('squat'); drawHistEdit(); });
  await fillv(box(1, 0, 'w'), '100'); await fillv(box(1, 0, 'r'), '5');
  await page.click('#heList .hecard[data-x="1"] [data-headd]'); await page.waitForTimeout(80);
  ok(await page.inputValue(box(1, 1, 'w')) === '100', 'Add Set copies the last set as a starting point');
  await page.click(`#heList .hecard[data-x="0"] .herow[data-s="2"] [data-hedel]`); await page.click(`#heList .hecard[data-x="0"] .herow[data-s="0"] [data-hety]`);
  ok(await page.evaluate(() => HE.d.exercises[0].sets.length === 2 && HE.d.exercises[0].sets[0].type === 'W'), 'remove a set, change a set type (draft only)');
  ok(JSON.parse(await stored()).find(s => s.id === 's2').exercises.length === 1, 'nothing saved before Save');
  await page.click('#heSave'); await page.waitForTimeout(400);
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
  const r2 = await page.evaluate(() => sessions.find(s => s.id === 's2'));
  ok(r2.exercises.length === 2 && r2.exercises[1].exId === 'squat' && r2.exercises[1].sets.length === 2 && r2.exercises[1].sets.every(s => s.done && s.w === '100'), 'after reload: the forgotten exercise is there');
  ok(r2.exercises[0].sets.length === 2 && r2.exercises[0].sets[0].type === 'W' && r2.date === seed()[1].date, 'after reload: removed set and type change kept, date unchanged');
  ok(r2.edits.length === 4 && r2.live.prs.length === 2 && r2.live.exercises.length === 1, 'later corrections: the live copy is still the live one; every correction logged (4)');
  ok(await ledger() === a0, 'achievement ledger still unchanged after reload');
  // Athlete Profile part 7: a coach's Fix Workout card uses this same save (records worked out again), with Undo back to the exact stored workouts
  const sBefore = await stored();
  const fx = await page.evaluate(() => { const d = sessions.find(s => s.id === 's2'), day = d.date || String(d.start).slice(0, 10);
    const r = AthleteActions.propose([{ id: 'fixWorkout', args: { date: day, exercise: exName('bench'), set: 2, kg: 155, reps: 8 } }], 'gym'), cd = r.cards[0]; if(!cd) return { none: r };
    const ch = { update(x, o){ Object.assign(x, o); } }; cd.actions.find(a => a.primary).run(cd, ch);
    const s2 = sessions.find(s => s.id === 's2'); return { done: cd.done === t('actDone'), w: s2.exercises[0].sets[1].w, pr: (s2.prs || []).some(p => p.kind === 'w' && p.w === 155), undo: typeof cd.undo === 'function' && (window.__fxU = cd.undo, true) }; });
  ok(fx.done && fx.w === '155' && fx.pr && fx.undo, 'coach Fix Workout card: Apply changes that one set and the record is worked out again ' + JSON.stringify(fx));
  await page.evaluate(() => __fxU()); await page.waitForTimeout(150);
  ok(await stored() === sBefore, 'coach Fix Workout card: Undo puts every stored workout back exactly');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
