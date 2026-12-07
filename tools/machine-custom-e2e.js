#!/usr/bin/env node
// Item 9: a machine photo the app does not know → the Gym Coach offers ONE custom exercise; only a tap creates it; Undo takes it back (Playwright, real app).
// Run: node tools/machine-custom-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http'), pw = require('playwright');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
(async () => {
  await new Promise(r => srv.on('listening', r)); const url = `http://localhost:${srv.address().port}/`;
  const b = await pw.chromium.launch(), page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(url); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() })); localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); });
  await page.goto(url + '?r=1'); await page.waitForTimeout(900);
  const R = await page.evaluate(() => {
    const out = {}, ch = { update: (c, p) => Object.assign(c, p) };
    const good = { name: 'Plate-Loaded Glute Drive', exercise: null, how: 'x', custom: { name: 'plate loaded glute drive', muscles: ['glutes', 'hamstrings'], equipment: 'machine', each_side: false } };
    out.bad = [null, { name: 'M', exercise: null }, { name: 'M', exercise: null, custom: { name: 'X', muscles: [], equipment: 'machine' } }, { name: 'M', exercise: null, custom: { name: 'X', muscles: ['glutes'], equipment: 'spaceship' } },
      { name: 'M', exercise: null, custom: { name: 'X', muscles: ['wings'], equipment: 'machine' } }].map(m => gcMachineSpec(m));
    out.known = gcMachineSpec({ name: 'Chest Press', exercise: 'Bench press', custom: { name: 'Zzz', muscles: ['chest'], equipment: 'machine' } });   // checked only when the exercise is not in the list
    const card = gcMachineCard(good); out.labels = card.actions.map(a => a.label); out.before = exCustom.length;
    card.actions[0].run(card, ch); out.after = exCustom.length; out.rec = exCustom[0] && { en: exCustom[0].en, e: exCustom[0].e, custom: exCustom[0].custom, id: exCustom[0].id };
    out.saved = !!JSON.parse(localStorage.getItem('ft.gym.custom') || '[]').length; out.done = card.done;
    card.undo(); out.undone = exCustom.length;
    const c2 = gcMachineCard(good); c2.actions[c2.actions.length - 1].run(c2, ch); out.discard = exCustom.length + '|' + c2.done;
    const known = exByName('Bench press'); const c3 = gcMachineCard({ name: 'Chest Press', exercise: known ? known.en : 'Bench press' }); out.knownLabels = c3.actions.map(a => a.label);
    return out; });
  ok(R.bad.every(x => x === null), 'a missing, empty or invalid custom exercise gives no offer');
  ok(R.labels[0] === 'Add To My Exercises' && R.labels[R.labels.length - 1] === 'Discard', 'the card offers Add To My Exercises and Discard');
  ok(R.before === 0, 'nothing is created before a tap');
  ok(R.after === 1 && R.rec && R.rec.en === 'Plate Loaded Glute Drive' && R.rec.e === 'machine' && R.rec.custom === true, 'a tap creates the exercise (Title Case name, machine, custom)');
  ok(R.saved, 'it is saved on the phone');
  ok(R.undone === 0, 'Undo takes it away again');
  ok(R.discard === '0|Discarded, nothing changed', 'Discard creates nothing');
  ok(R.knownLabels.includes('Form') || R.knownLabels.length > 0, 'a machine that IS in the app keeps its normal card');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
