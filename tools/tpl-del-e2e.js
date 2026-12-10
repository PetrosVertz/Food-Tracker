#!/usr/bin/env node
// Refinement Patch 18 (#24, #27) in the real app (Playwright): Scan a Workout is a QR icon in the Workouts header, the saved-workout tile has a bare QR
// top right and a centred icon, a template is deleted by swiping (Saved Workouts, Start list) or holding Delete in the editor, Undo restores it,
// past workouts are never touched.
// Run: node tools/tpl-del-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const tp = (id, name) => ({ id, name, type: 'push', exercises: [{ exId: 'bench', sets: 3, reps: '8', rest: 90 }] });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: 320, height: 640 }, colorScheme: 'dark' });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  const past = [{ id: 's1', date: day(3), start: day(3) + 'T10:00:00.000Z', end: day(3) + 'T11:00:00.000Z', mins: 60, name: 'Push', type: 'push', tplId: 't1', prs: [], kcal: 200, vol: 100, exercises: [{ exId: 'bench', reps: '8', rest: 90, sets: [{ id: 'a1', type: 'N', w: '60', r: '8', done: true }] }] }];
  await page.evaluate(([p, a, b]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.sessions', JSON.stringify(p)); }, [past]);
  await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  await page.evaluate(([a, b]) => { tpls.push(a, b); saveG('tpl'); renderAll(); }, [tp('t1', 'Alpha'), tp('t2', 'Beta')]);
  const n = () => page.evaluate(() => tpls.map(x => x.id).join());
  const hist = () => page.evaluate(() => JSON.stringify(sessions));
  const h0 = await hist();
  await page.evaluate(() => { location.hash = '#gym-lib'; }); await page.waitForTimeout(600);
  // #27: header icon, no big button
  ok(await page.isVisible('#gScanBtn'), 'Workouts header shows the scan icon');
  ok(await page.evaluate(() => !document.querySelector('#gTplV .wsbtn, #gTplV [data-wkscan]')), 'the old wide Scan a Workout button is gone from the list');
  const hb = await page.locator('#gScanBtn').boundingBox(), hh = await page.evaluate(() => { const h = document.querySelector('section#pgGym h1'), r = document.createRange(); r.selectNodeContents(h); const b = r.getBoundingClientRect(); return { x: b.x, width: b.width }; });
  ok(hb.x + hb.width <= 320 + 1 && hb.x + 8 >= hh.x + hh.width && hb.width >= 32, 'scan icon sits right of the title, inside the screen, tappable size');
  ok(await page.getAttribute('#gScanBtn', 'aria-label') === 'Scan a Workout', 'scan icon keeps its accessible name');
  await page.click('#gScanBtn'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.getElementById('ovWkScan').classList.contains('open')), 'scan icon opens the scanner window (flow unchanged)');
  await page.evaluate(() => close('ovWkScan')); await page.waitForTimeout(300);
  // #24: tile layout
  const g = await page.evaluate(() => { const c = document.querySelector('#gTplV .card[data-tp="t1"]'), q = c.querySelector('.tpqr'), i = c.querySelector('.ficon'), cr = c.getBoundingClientRect(), qr = q.getBoundingClientRect(), ir = i.getBoundingClientRect(), cs = getComputedStyle(q);
    return { qMid: Math.abs((qr.top + qr.height / 2) - (cr.top + cr.height / 2)), qRight: cr.right - qr.right, qBg: cs.backgroundColor, qBorder: cs.borderTopWidth, dy: Math.abs((ir.top + ir.height / 2) - (cr.top + cr.height / 2)), trash: !!c.querySelector('[data-del],.trash') }; });
  ok(g.qMid <= 2 && g.qRight <= 12, 'QR sits on the right, vertically centred (where the play button was)');
  ok(g.qBorder === '0px' && /rgba\(0, 0, 0, 0\)|transparent/.test(g.qBg), 'QR is bare: no bracket / frame / fill');
  ok(g.dy <= 2, 'tile icon is vertically centred (off by ' + g.dy.toFixed(1) + ' px)');
  ok(!g.trash, 'no permanent trash icon on the row');
  // Patch 20: no play button; title, exercise count, muscle groups; memory-card icon
  const rowInfo = await page.evaluate(() => { const c = document.querySelector('#gTplV .card[data-tp="t1"]');
    return { play: !!c.querySelector('.usebtn,[data-go-tp]'), meta: c.querySelector('.rmeta').textContent.trim(), groups: [...c.querySelectorAll('.tpmg span')].map(x => x.textContent), dot: c.querySelector('.tpmg i') && c.querySelector('.tpmg i').style.background, last: /last/i.test(c.textContent), names: /Bench/i.test(c.textContent), icon: !!c.querySelector('.ficon svg path[d^="M7.8 2.5H17.5"]') }; });
  ok(!rowInfo.play, 'saved workout row has no play button');
  ok(rowInfo.meta === '1 Exercise', 'row shows the exercise count (singular): ' + rowInfo.meta);
  ok(rowInfo.groups.includes('Chest') && rowInfo.groups.includes('Arms') && !!rowInfo.dot, 'row shows colour-coded muscle groups: ' + rowInfo.groups.join());
  ok(!rowInfo.last && !rowInfo.names, 'row shows no last-done date and no exercise names');
  ok(rowInfo.icon, 'row uses the new memory-card icon');
  await page.click('#gTplV .card[data-tp="t1"] .name'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !!document.querySelector('.ov.open #tpSave, #ovTpl.open, #tpTypeShow')) && await page.evaluate(() => !active), 'tapping the row opens the editor and does not start the workout');
  await page.evaluate(() => close('ovTpl')); await page.waitForTimeout(400);
  await page.click('#gTplV .card[data-tp="t1"] .tpqr'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.getElementById('ovWkQR').classList.contains('open')), 'QR export still opens from the tile'); await page.evaluate(() => close('ovWkQR')); await page.waitForTimeout(300);
  // swipe: short drag springs back
  const swipe = async (sel, frac) => { const b = await page.locator(sel).boundingBox(), y = b.y + b.height / 2, x0 = b.x + b.width * .8;
    await page.mouse.move(x0, y); await page.mouse.down(); for(let i = 1; i <= 12; i++) await page.mouse.move(x0 - b.width * frac * i / 12, y); await page.mouse.up(); await page.waitForTimeout(700); };
  await swipe('#gTplV .card[data-tp="t1"]', .1);
  ok(await n() === 't1,t2', 'a short swipe (accidental) deletes nothing');
  await swipe('#gTplV .card[data-tp="t1"]', .6);
  ok(await n() === 't2', 'a long swipe deletes that saved workout');
  ok(await page.isVisible('.toast') && /Alpha/.test(await page.innerText('.toast')), 'a toast names it with an Undo');
  ok(await hist() === h0, 'past workouts untouched after deleting the template');
  await page.click('.toast button'); await page.waitForTimeout(400);
  ok(await n() === 't1,t2', 'Undo puts it back in the same place');
  // hold in editor
  await page.click('#gTplV .card[data-tp="t1"] .body'); await page.waitForTimeout(500);
  ok(await page.isVisible('#tpDel') && /Hold to Delete/.test(await page.innerText('#tpDel')), 'editor shows Hold to Delete');
  let b = await page.locator('#tpDel').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(900);
  ok(await n() === 't1,t2' && await page.evaluate(() => document.getElementById('ovTpl').classList.contains('open')), 'a quick tap on Delete does nothing');
  b = await page.locator('#tpDel').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(1200); await page.mouse.up(); await page.waitForTimeout(500);
  ok(await n() === 't2', 'holding Delete removes the template and closes the editor');
  ok(await hist() === h0, 'past workouts still untouched');
  await page.click('.toast button'); await page.waitForTimeout(300);
  ok(await n() === 't1,t2', 'Undo after hold-delete restores it');
  // Start list swipe
  await page.evaluate(() => { location.hash = '#gym-week'; }); await page.waitForTimeout(400);
  await page.evaluate(() => { forcePick = true; document.getElementById('gStart').click(); }); await page.waitForTimeout(600);
  await page.click('#stSaved'); await page.waitForTimeout(500);   // pop-up redesign: Start Workout has a Saved Workouts pill that opens the templates list
  ok(await page.locator('#stList .strow').count() === 2, 'Saved Workouts list shows both saved workouts');
  await swipe('#stList .strow[data-st="t2"]', .6);
  ok(await n() === 't1' && await page.locator('#stList .strow').count() === 1, 'swiping a row in the Saved Workouts list deletes it and redraws the list');
  ok(await page.evaluate(() => !active), 'no workout was started by the swipe');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + String(e && e.message || e).split('\n')[0]); process.exit(1); });   // stdout, so check.js shows why
