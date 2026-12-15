#!/usr/bin/env node
// Item 6 + the approved pop-up redesign (docs/popup-redesign/PLAN.md): a workout started from a saved workout and changed → tapping Done on
// Finished Workout opens Save As New Workout with What Changed; Save adds a NEW saved workout and never edits the old one (Playwright, real app).
// (Until 10 Dec 2026 Finished Workout had a "Save Changes To Workout" button that edited the old one; the approved design removed it.)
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
  // Done on Finished Workout → Save As New Workout (with What Changed) → Save adds a new workout; the old one stays as it was
  const finish = fresh => page.evaluate(fresh => { const set = i => ({ id: 's' + i, type: 'N', w: '60', r: '8', done: true });
    const ses = { id: 'y' + Math.random(), date: todayKey(), start: new Date().toISOString(), end: new Date().toISOString(), name: 'Push A', type: 'push', tplId: 't1', prs: [], mins: 30, kcal: 100, vol: 1000,
      exercises: [['bench', 3], ['ohp', 3], ['lat_pulldown', 3]].map(([id, n]) => ({ exId: id, reps: '8', rest: 90, sets: Array.from({ length: n }, (_, i) => set(i)) })) };
    sessions.push(ses); showSummary(ses, fresh); }, fresh);
  const saveOpen = () => page.evaluate(() => document.getElementById('ovSaveTpl').classList.contains('show') || getComputedStyle(document.getElementById('ovSaveTpl')).display !== 'none' && !document.getElementById('ovSaveTpl').classList.contains('hide') && document.getElementById('ovSaveTpl').getBoundingClientRect().height > 0);
  await finish(false); await page.waitForTimeout(400); await page.click('#smDone'); await page.waitForTimeout(700);
  ok(!(await saveOpen()), 'reopening an old workout: Done offers nothing');
  await finish(true); await page.waitForTimeout(400);
  ok(await page.locator('#smBody [data-smtplupd]').count() === 0, 'Finished Workout has no Save Changes To Workout button (approved design)');
  await page.click('#smDone'); await page.waitForTimeout(800);
  const sv = await page.evaluate(() => ({ title: $('svTitle').textContent, chg: $('svChg').textContent, added: $('svChg').querySelectorAll('.sachrow.ad').length }));
  ok(await saveOpen() && sv.title === 'Save As New Workout' && sv.added === 1 && /Lat/i.test(sv.chg), `Done on a changed saved workout opens Save As New Workout with What Changed (${sv.title}; ${sv.chg.replace(/\s+/g, ' ').trim()})`);
  const m1 = await page.evaluate(() => ({ name: $('svName').value, no: $('svNo').textContent, yes: $('svSave').textContent, size: $('ovSaveTpl').querySelector('.sheet').className }));
  ok(m1.name === 'Push A 2' && m1.no === 'No Thanks' && m1.yes === 'Save As New' && /\bpm\b/.test(m1.size) && !/\bps\b/.test(m1.size), `changed mode as the mockup: name Push A 2, No Thanks / Save As New, medium window (${JSON.stringify(m1)})`);
  await page.evaluate(() => { $('svName').value = ''; }); await page.fill('#svName', 'Push B'); await page.click('#svSave'); await page.waitForTimeout(400);   // emptied first: fill() + the caret-to-end on focus (Patch 03) would append
  const t = await page.evaluate(() => tpls.map(x => x.name + ':' + x.exercises.map(e => e.exId).join('+')));
  ok(t.length === 2 && t[0] === 'Push A:bench+ohp' && t[1] === 'Push B:bench+ohp+lat_pulldown', `Save adds a new workout and leaves the old one as it was (${t.join(' | ')})`);
  await page.evaluate(() => { const ses = { id: 'e' + Math.random(), date: todayKey(), start: new Date().toISOString(), end: new Date().toISOString(), name: '', type: 'push', tplId: null, prs: [], mins: 30, kcal: 100, vol: 1000,
    exercises: ['bench', 'ohp'].map(id => ({ exId: id, reps: '8', rest: 90, sets: [{ id: 's0', type: 'N', w: '60', r: '8', done: true }] })) }; sessions.push(ses); askSaveTpl(ses); }); await page.waitForTimeout(700);
  const m2 = await page.evaluate(() => ({ chg: $('svChg').children.length, no: $('svNo').textContent, yes: $('svSave').textContent, size: $('ovSaveTpl').querySelector('.sheet').className }));
  ok(await saveOpen() && m2.chg === 0 && m2.no === 'No Thanks' && m2.yes === 'Save' && /\bps\b/.test(m2.size), `empty-workout mode as the mockup: Name only, No Thanks / Save, small window (${JSON.stringify(m2)})`);
  await page.click('#svNo'); await page.waitForTimeout(600);
  ok(!(await saveOpen()) && (await page.evaluate(() => tpls.length)) === 2, 'No Thanks closes the window and saves nothing');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
