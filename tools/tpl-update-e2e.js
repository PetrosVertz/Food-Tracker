#!/usr/bin/env node
// Item 6: Workout Done offers "Save Changes To Workout" only when a workout started from a saved workout was changed (Playwright, real app).
// Run: node tools/tpl-update-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http'), pw = require('playwright');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
(async () => {
  await new Promise(r => srv.on('listening', r)); const url = `http://localhost:${srv.address().port}/`;
  const b = await pw.chromium.launch(), page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errs = []; page.on('pageerror', e => errs.push(e.message));
  const tpl = { id: 't1', name: 'Push A', type: 'push', exercises: [{ exId: 'bench', sets: 3, reps: '8', rest: 90 }, { exId: 'ohp', sets: 3, reps: '8', rest: 90 }] };
  await page.goto(url); await page.evaluate(t => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() })); localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.tpl', JSON.stringify([t])); localStorage.setItem('ft.gym.sessions', '[]'); }, tpl);
  await page.goto(url + '?r=1'); await page.waitForTimeout(1000);
  const run = (exs, tplId) => page.evaluate(([exs, tplId]) => { const set = i => ({ id: 's' + i, type: 'N', w: '60', r: '8', done: true });
    const ses = { id: 'x' + Math.random(), date: todayKey(), start: new Date().toISOString(), end: new Date().toISOString(), name: 'Push A', type: 'push', tplId, prs: [], mins: 30, kcal: 100, vol: 1000,
      exercises: exs.map(([id, n, reps]) => ({ exId: id, reps: reps || '8', rest: 90, sets: Array.from({ length: n }, (_, i) => set(i)) })) };
    return { ch: !!tplChangeOf(ses), ses }; }, [exs, tplId]);
  ok(!(await run([['bench', 3], ['ohp', 3]], 't1')).ch, 'same workout as the template: no offer');
  ok(!(await run([['bench', 2], ['ohp', 3]], 't1')).ch, 'a skipped set is not a change');
  ok((await run([['bench', 3], ['ohp', 3], ['lat_pulldown', 3]], 't1')).ch, 'an added exercise is a change');
  ok((await run([['ohp', 3], ['bench', 3]], 't1')).ch, 'a different order is a change');
  ok((await run([['bench', 4], ['ohp', 3]], 't1')).ch, 'an extra set is a change');
  ok((await run([['bench', 3, '10'], ['ohp', 3]], 't1')).ch, 'other reps is a change');
  ok(!(await run([['bench', 3], ['ohp', 4], ['x', 1]], null)).ch, 'not started from a saved workout: no offer (Save As Workout covers that)');
  // the button in Workout Done, and the tap
  await page.evaluate(() => { const set = i => ({ id: 's' + i, type: 'N', w: '60', r: '8', done: true });
    const ses = { id: 'y1', date: todayKey(), start: new Date().toISOString(), end: new Date().toISOString(), name: 'Push A', type: 'push', tplId: 't1', prs: [], mins: 30, kcal: 100, vol: 1000,
      exercises: [['bench', 3], ['ohp', 3], ['lat_pulldown', 3]].map(([id, n]) => ({ exId: id, reps: '8', rest: 90, sets: Array.from({ length: n }, (_, i) => set(i)) })) };
    sessions.push(ses); showSummary(ses, true); });
  await page.waitForTimeout(400);
  ok(await page.locator('#smBody [data-smtplupd]').count() === 1, 'Workout Done shows Save Changes To Workout');
  await page.evaluate(() => showSummary(sessions[0], false)); ok(await page.locator('#smBody [data-smtplupd]').count() === 0, 'not shown when reopening an old workout');
  await page.evaluate(() => showSummary(sessions[0], true)); await page.locator('#smBody [data-smtplupd]').click(); await page.waitForTimeout(300);
  ok(await page.evaluate(() => tpls[0].exercises.map(e => e.exId).join()) === 'bench,ohp,lat_pulldown', 'the tap saves the new exercise list into the template');
  ok(await page.locator('#smBody [data-smtplupd]').count() === 0, 'the button goes away after the tap');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
