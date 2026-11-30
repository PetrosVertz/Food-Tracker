#!/usr/bin/env node
// Machine Position (handoff part 04, owner G2 / H11): the icon shows on machines (and flagged Lat Pulldown / Seated Cable Row), not on barbell work; nothing saved
// opens in edit mode; suggested positions first; whole numbers from 0; Save -> read only with Edit; the latest save wins; survives a reload; switch off hides it.
// Run: node tools/machpos-e2e.js [--shots DIR]   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const root = path.join(__dirname, '..'), shots = arg('--shots'), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, S = id => ({ id, type: 'N', w: '', r: '', done: false });
const act = ids => ({ id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date().toISOString(), clock0: Date.now(), name: 'Legs', prs: [], exercises: ids.map(exId => ({ exId, reps: '10', rest: 90, sets: [S('a' + exId)] })) });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (o) => { o = o || {}; const p = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: o.theme || 'dark', deviceScaleFactor: shots ? 2 : 1 }); p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:${port}/`);
    if(!o.keep) await p.evaluate(([a, th]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: th } }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.active', JSON.stringify(a)); }, [act(['leg_ext', 'bench', 'lat_pulldown']), o.theme || 'dark']);
    await p.goto(`http://localhost:${port}/?r=1`); await sleep(400); await p.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await sleep(700); return p; };
  let p = await open();
  const icons = await p.evaluate(() => [0, 1, 2].map(i => !!document.querySelector(`#sesBody .exc[data-x="${i}"] [data-mpopen]`)));
  ok(icons.join() === 'true,false,true', `Machine Position icon on Leg Extension and Lat Pulldown, not on Bench Press (${icons})`);
  await p.click('#sesBody .exc[data-x="0"] [data-mpopen]'); await sleep(450);
  let v = await p.evaluate(() => ({ open: document.getElementById('ovMachPos').classList.contains('open'), edit: !document.getElementById('mpDock').hidden, rec: [...document.querySelectorAll('#mpBody .mppills')[0].querySelectorAll('[data-mppos]')].map(b => b.dataset.mppos) }));
  ok(v.open && v.edit && v.rec.join() === 'back_pad,shin_pad,knee_pad,start_position', 'nothing saved: opens in edit mode with the leg extension suggestions first ' + v.rec.join(' '));
  await p.click('#mpBody [data-mppos="back_pad"]'); await p.click('#mpBody [data-mppos="shin_pad"]'); await sleep(150);
  await p.click('#mpBody .mprow2:nth-of-type(1) [data-d="1"]').catch(() => {});
  const plus = p.locator('#mpBody [data-mpstep="0"][data-d="1"]'); await plus.click(); await plus.click(); await plus.click();
  await p.locator('#mpBody [data-mpstep="1"][data-d="-1"]').click();
  v = await p.evaluate(() => [...document.querySelectorAll('#mpBody .mpnum')].map(e => e.textContent));
  ok(v.join() === '3,0', `whole numbers from 0, never below 0 (${v})`);
  if(shots) await p.screenshot({ path: path.join(shots, 'mp-edit.png') });
  await p.fill('#mpNote', 'pin clicks'); await p.click('#mpSave'); await sleep(300);
  v = await p.evaluate(() => ({ g: JSON.parse(localStorage.getItem('ft.gym.gear') || '{}').leg_ext, view: document.getElementById('mpDock').hidden && !!document.querySelector('[data-mpedit]'), set: !!document.querySelector('#sesBody .exc[data-x="0"] [data-mpopen].set') }));
  ok(v.g && JSON.stringify(v.g.pos) === JSON.stringify([{ n: 'back_pad', v: 3 }, { n: 'shin_pad', v: 0 }]) && v.g.note === 'pin clicks' && v.view && v.set, 'Save: stored per exercise, read only view with Edit, the card icon shows it is set');
  if(shots) await p.screenshot({ path: path.join(shots, 'mp-view.png') });
  await p.click('[data-mpedit]'); await p.locator('#mpBody [data-mpstep="0"][data-d="1"]').click(); await p.click('#mpSave'); await sleep(250);
  await p.reload(); await sleep(500); await p.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await sleep(700); await p.click('#sesBody .exc[data-x="0"] [data-mpopen]'); await sleep(400);
  v = await p.evaluate(() => ({ view: document.getElementById('mpDock').hidden, nums: [...document.querySelectorAll('#mpBody .mpnum')].map(e => e.textContent).join() }));
  ok(v.view && v.nums === '4,0', 'after a reload it opens read only with the latest save (4, 0)'); await p.evaluate(() => close('ovMachPos'));
  await p.evaluate(() => { settings.gx = { ...(settings.gx || {}), machine: false }; Store.save('settings', settings); renderSession(); }); await sleep(200);
  ok(await p.evaluate(() => !document.querySelector('#sesBody [data-mpopen]')), 'switched off in Exercise Settings: the icon is gone on every exercise'); await p.close();
  p = await open({ theme: 'light' }); await p.click('#sesBody .exc[data-x="0"] [data-mpopen]'); await sleep(400); if(shots) await p.screenshot({ path: path.join(shots, 'mp-light.png') }); await p.close();
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(1); });
