#!/usr/bin/env node
// Attachments (handoff parts 05 / 06, owner notes I, H9, H14, H22, H23): icon only on cable exercises; 15 tiles; a tile opens a detail tile in the other column with
// Main Muscle / Also Works for THIS exercise (no percentages); Use This saves it for the exercise and the workout entry, the card meta reads "... · Cable · Wide Row Bar";
// Remove = not set; the next workout starts from the remembered attachment; the saved workout keeps att; never guessed.   Run: node tools/attach-e2e.js [--shots DIR]
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const root = path.join(__dirname, '..'), shots = arg('--shots'), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, S = (id, d) => ({ id, type: 'N', w: d ? '50' : '', r: d ? '10' : '', done: !!d, ...(d ? { at: Date.now() - 6e4 } : {}) });
const act = ids => ({ id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date(Date.now() - 6e5).toISOString(), clock0: Date.now() - 6e5, name: 'Pull', prs: [], exercises: ids.map(exId => ({ exId, reps: '10', rest: 90, sets: [S('a' + exId, 1), S('b' + exId)] })) });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: shots ? 2 : 1 }); p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${port}/`);
  await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.active', JSON.stringify(a)); }, act(['seated_row', 'bench', 'lat_pulldown']));
  await p.goto(`http://localhost:${port}/?r=1`); await sleep(400); await p.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await sleep(700);
  // the card's tools wheel: tap the button, then tap the slice (its centre, from the wheel's own geometry)
  const pick = async (i, k) => { // only the card you are on opens its wheel (owner 21 Dec 2026): go to it first
    await p.evaluate(i => { showCard(document.querySelector(`#sesBody .exc[data-x="${i}"]`), false); markPages(); }, i); await sleep(300); await p.click(`#sesBody .exc[data-x="${i}"] [data-wheel]`); await sleep(600);
    const xy = await p.evaluate(k => { const a = -Math.PI / 2 + WHEEL_KEYS.indexOf(k) * 2 * Math.PI / 7; return [WHEEL.cx + Math.cos(a) * 115 * WHEEL.k, WHEEL.cy + Math.sin(a) * 115 * WHEEL.k]; }, k);
    await p.mouse.click(xy[0], xy[1]); await sleep(150); };
  const ic = await p.evaluate(() => [0, 1, 2].map(i => wheelCan(active.exercises[i], 'att')));
  ok(ic.join() === 'true,false,true', `Attachment slice live on the cable exercises only (${ic})`);
  ok(await p.evaluate(() => !active.exercises.some(x => x.att)), 'nothing chosen: no attachment on any exercise (never guessed)');
  await pick(0, 'att'); await sleep(400);
  let v = await p.evaluate(() => ({ n: document.querySelectorAll('#attGrid .atttile').length, cur: document.querySelector('#attHead .attcur').textContent }));
  ok(v.n === 15 && /Nothing picked yet/.test(v.cur), `15 tiles; the name card says "${v.cur}"`);
  await p.click('#attGrid [data-att="wide"]'); await sleep(450);
  v = await p.evaluate(() => { const d = document.querySelector('#attGrid .attdet'), t = document.querySelector('#attGrid [data-att="wide"]'); return { det: !!d, main: d && d.querySelector('.attchip.pri').textContent, pct: d && /%/.test(d.textContent),
    opp: d && t && (getComputedStyle(d).gridColumnStart !== getComputedStyle(t).gridColumnStart) }; });
  ok(v.det && v.main === 'Upper back' && !v.pct && v.opp, `Wide Row Bar on the Seated Row: detail tile in the other column, Main Muscle ${v.main}, no percentages`);
  if(shots) await p.screenshot({ path: path.join(shots, 'att-detail.png') });
  await p.click('#attGrid [data-attuse="wide"]'); await sleep(500);
  v = await p.evaluate(() => ({ x: active.exercises[0].att, g: JSON.parse(localStorage.getItem('ft.gym.gear') || '{}').seated_row, meta: document.querySelector('#sesBody .exc[data-x="0"] .exmeta').textContent, cur: document.querySelector('#attHead .attcur').textContent }));
  ok(v.x === 'wide' && v.g && v.g.att === 'wide' && /Cable · Wide Row Bar/.test(v.meta) && /Wide Row Bar/.test(v.cur), `Use This: saved for the exercise and this workout; card reads "${v.meta.trim()}"`);
  await p.evaluate(() => close('ovAttach')); await sleep(300);
  await pick(2, 'att'); await sleep(400); await p.click('#attGrid [data-att="wide"]'); await sleep(450);
  v = await p.evaluate(() => document.querySelector('#attGrid .attdet .attchip.pri').textContent); ok(v === 'Lats', `the same bar on the Lat Pulldown: Main Muscle ${v} (per exercise)`);
  await p.click('#attGrid [data-att="none"]'); await sleep(450); await p.click('#attGrid [data-attuse="none"]'); await sleep(400);
  ok(await p.evaluate(() => active.exercises[2].att === 'none'), '"No Attachment" is a real saved choice');
  await p.click('#attGrid [data-att="none"]'); await sleep(450); await p.click('#attGrid [data-attuse="none"]'); await sleep(400);
  v = await p.evaluate(() => ({ x: 'att' in active.exercises[2], g: (JSON.parse(localStorage.getItem('ft.gym.gear') || '{}').lat_pulldown || {}).att }));
  ok(!v.x && v.g === undefined, 'Remove: back to not set (different from No Attachment)');
  await p.evaluate(() => close('ovAttach')); await sleep(250);
  const saved = await p.evaluate(() => { finishWorkout(); const s = JSON.parse(localStorage.getItem('ft.gym.sessions') || '[]').pop(); return s.exercises.map(x => x.exId + ':' + (x.att || '-')).join(','); });
  ok(/seated_row:wide/.test(saved) && /lat_pulldown:-/.test(saved), `the saved workout keeps the choice on its entry (${saved})`);
  await p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); startSession({ id: 't', name: 'Pull', exercises: [{ exId: 'seated_row', sets: 2, reps: '10', rest: 90 }, { exId: 'lat_pulldown', sets: 2, reps: '10', rest: 90 }, { exId: 'cable_curl', sets: 2, reps: '10', rest: 90 }] }); }); await sleep(700);
  v = await p.evaluate(() => active.exercises.map(x => x.exId + ':' + (x.att || '-')).join(','));
  ok(v === 'seated_row:wide,lat_pulldown:-,cable_curl:-', `the next workout starts from the remembered attachment (${v})`);
  // the attachment dial (owner, Dec 2026; replaced the coach's suggestion box): only where nothing is picked or remembered; most used first; swipe = pick
  await sleep(900); v = await p.evaluate(() => [0, 1, 2].map(i => !!document.querySelector(`#sesBody .exc[data-x="${i}"] .attdial`)).join());
  ok(v === 'false,true,true', `dial only where nothing is picked or remembered: Seated Row (Wide remembered) none, Lat Pulldown + Cable Curl yes (${v})`);
  const dial = i => `#sesBody .exc[data-x="${i}"] .attdial`;
  v = await p.evaluate(d => ({ name: document.querySelector(d + ' .adname span:last-child').textContent, first: [...document.querySelectorAll(d + ' .adtile')].slice(0, 2).map(b => b.getAttribute('aria-label')).join('|'),
    mus: document.querySelector(d + ' .admus').textContent, pill: document.querySelector(d + ' .adpill').textContent, pct: /%/.test(document.querySelector(d).textContent), att: active.exercises[1].att }), dial(1));
  ok(v.name === 'Lat Bar' && v.first === 'Lat Bar|Close-Grip Handle' && /Lats/.test(v.mus) && v.pill === 'Not Now' && !v.pct && !v.att, `untouched: "${v.name}" in the middle, most used first (${v.first}), ${v.mus}, pill "${v.pill}", nothing saved`);
  await p.evaluate(d => document.querySelector(d).scrollIntoView({ block: 'center' }), dial(1)); await sleep(500);
  const r = await p.evaluate(d => { const b = document.querySelector(d + ' .adwin').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, dial(1));
  await p.mouse.move(r[0], r[1]); await p.mouse.down(); for(let k = 1; k <= 12; k++){ await p.mouse.move(r[0] - k * 6.5, r[1]); await sleep(16); } await sleep(120); await p.mouse.up(); await sleep(900);
  v = await p.evaluate(d => ({ n: active.exercises.length, name: document.querySelector(d + ' .adname span:last-child').textContent, up: [...document.querySelectorAll(d + ' .admus .up')].map(e => e.textContent).join(),
    dn: [...document.querySelectorAll(d + ' .admus .dn')].map(e => e.textContent).join(), pill: document.querySelector(d + ' .adpill').textContent, att: active.exercises[1].att, g: (JSON.parse(localStorage.getItem('ft.gym.gear') || '{}').lat_pulldown || {}).att }), dial(1));
  ok(v.n === 3 && v.name === 'Close-Grip Handle' && v.up === 'Biceps' && v.dn === 'Lats' && v.pill === 'Done' && v.att === 'close' && v.g === 'close',
    `swipe one tile: "${v.name}" is the pick (saved: ${v.att}/${v.g}), up ${v.up}, down ${v.dn}, pill "${v.pill}", card not swiped away`);
  if(shots) await p.screenshot({ path: path.join(shots, 'att-dial.png') });
  await p.click(dial(1) + ' .adtile[data-adk="4"]'); await sleep(1000);
  v = await p.evaluate(d => ({ name: document.querySelector(d + ' .adname span:last-child').textContent, up: document.querySelectorAll(d + ' .admus .up').length, dn: document.querySelectorAll(d + ' .admus .dn').length, same: /same/i.test(document.querySelector(d + ' .admus').textContent) }), dial(1));
  ok(v.name === 'Straight Bar' && v.up && v.dn && !v.same, `a small shift still shows its muscles with arrows, never a "same as" line (${v.name}: ${v.up} up, ${v.dn} down)`);
  await p.click(dial(1) + ' .adtile[data-adk="3"]'); await sleep(1000);
  v = await p.evaluate(d => ({ name: document.querySelector(d + ' .adname span:last-child').textContent, att: active.exercises[1].att }), dial(1));
  ok(v.name === 'Wide Row Bar' && v.att === 'wide', `tap a tile: it rolls to the middle and is the pick (${v.name}, ${v.att})`);
  await p.click(dial(1) + ' [data-adpill]'); await sleep(1700);
  v = await p.evaluate(() => ({ d: !!document.querySelector('#sesBody .exc[data-x="1"] .attdial'), att: active.exercises[1].att, meta: document.querySelector('#sesBody .exc[data-x="1"] .exmeta').textContent }));
  ok(!v.d && v.att === 'wide' && /Wide Row Bar/.test(v.meta), `Done: the dial closes, the pick stays (${v.att}); card reads "${v.meta.trim()}"`);
  await p.click(dial(2) + ' [data-adpill]'); await sleep(1000);
  v = await p.evaluate(() => ({ d: !!document.querySelector('#sesBody .exc[data-x="2"] .attdial'), att: active.exercises[2].att, g: (JSON.parse(localStorage.getItem('ft.gym.gear') || '{}').cable_curl || {}).att }));
  ok(!v.d && v.att === 'straight' && v.g === 'straight', `Not Now: the most used one is saved (${v.att}) and the dial does not come back`);
  // part 08: the Form window follows the picked attachment (title, the attachment's tip first; its muscle split on the body map)
  await p.evaluate(() => openDemo('seated_row')); await sleep(500);
  v = await p.evaluate(() => ({ title: document.getElementById('dmTitle').textContent, first: (document.querySelector('#dmSteps li') || {}).textContent || '' }));
  ok(/Wide Row Bar/.test(v.title) && /^Wide Row Bar:/.test(v.first), `Form window follows the attachment: "${v.title}", first tip "${v.first.slice(0, 40)}..."`);
  await p.evaluate(() => close('ovDemo'));

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(1); });
