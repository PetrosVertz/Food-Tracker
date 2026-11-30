#!/usr/bin/env node
// Create a Workout flow in the real app (Playwright): Add chooser (Empty Workout / Use Saved Workout), first exercise asked, name asked at Save,
// a saved copy stays a new workout, one back arrow, no pill behind the X. Run: node tools/tpl-new-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: 360, height: 700 } }); page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() })); localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); });
  await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(1500); await page.evaluate(() => { location.hash = '#gym-lib'; }); await page.waitForTimeout(800);
  const gy = await page.evaluate(() => { const g = EX().filter(x => !isCardio(x.id)).slice(0, 2).map(x => x.id);
    tpls.push({ id: 't1', name: 'Push A', type: 'push', exercises: [{ exId: g[0], sets: 3, reps: '8', rest: 90 }] }); saveG('tpl'); renderAll(); return g; });
  const open = id => page.evaluate(id => document.getElementById(id).classList.contains('open'), id);
  await page.click('#fab'); await page.waitForTimeout(500);
  ok(await open('ovTplNew'), 'Create opens the Add chooser');
  ok(await page.innerText('#tnEmpty') === 'Empty Workout' && await page.innerText('#tnSaved') === 'Use Saved Workout', 'the two options are Empty Workout and Use Saved Workout');
  // Empty: editor opens and the exercise picker asks for the first exercise
  await page.click('#tnEmpty'); await page.waitForTimeout(900);
  ok(await open('ovTpl') && await open('ovExPick'), 'Empty Workout opens the editor and asks for the first exercise');
  await page.evaluate(id => { TP.exercises.push({ exId: id, sets: 3, reps: '8', rest: 90 }); close('ovExPick'); drawTpl(); }, gy[0]); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.querySelectorAll('#ovTpl .sheet > .sback').length === 0 && document.querySelectorAll('#ovTpl .backarrow').length === 1), 'the editor has exactly one back arrow');
  ok(await page.evaluate(() => { const b = document.querySelector('#tpList .tprm'), c = getComputedStyle(b); return c.backgroundColor === 'rgba(0, 0, 0, 0)' && c.borderTopWidth === '0px'; }), 'the X has no pill behind it');
  await page.click('#tpSave'); await page.waitForTimeout(400);
  ok(await open('ovTplName'), 'Save asks for the workout name');
  await page.fill('#tnName', 'My New One'); await page.click('#tnSave'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => tpls.length === 2 && tpls[1].name === 'My New One' && !document.getElementById('ovTpl').classList.contains('open')), 'the new workout is saved with that name and the editor closes');
  // Saved: a copy, original untouched
  await page.click('#fab'); await page.waitForTimeout(400); await page.click('#tnSaved'); await page.waitForTimeout(300);
  await page.click('#tnList [data-tn="t1"]'); await page.waitForTimeout(500);
  ok(await open('ovTpl') && await page.evaluate(() => TP.id === null && TP.name === 'Push A'), 'Use Saved Workout opens a copy in the editor');
  await page.click('#tpSave'); await page.waitForTimeout(300); ok(await page.inputValue('#tnName') === 'Push A', 'the name box starts with the old name');
  await page.fill('#tnName', 'Push B'); await page.click('#tnSave'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => tpls.length === 3 && tpls.find(x => x.id === 't1').name === 'Push A' && tpls.some(x => x.name === 'Push B')), 'the copy is a new workout; the original is unchanged');
  // Editing a saved one: name asked too, same workout updated
  await page.evaluate(() => openTpl(tpls.find(x => x.id === 't1'))); await page.waitForTimeout(400); await page.click('#tpSave'); await page.waitForTimeout(300);
  ok(await open('ovTplName'), 'editing a saved workout also asks for the name at Save');
  await page.fill('#tnName', 'Push A2'); await page.click('#tnSave'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => tpls.length === 3 && tpls.find(x => x.id === 't1').name === 'Push A2'), 'the edited workout keeps its place and takes the new name');
  ok(!errs.length, 'no page errors ' + errs.join('|'));
  await browser.close(); srv.close(); console.log(fails ? fails + ' check(s) failed' : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
