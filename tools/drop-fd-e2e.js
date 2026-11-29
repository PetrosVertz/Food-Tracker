#!/usr/bin/env node
// Refinement Patch 08 (#21, #34) in the real app (Playwright): FD (failure drop) toggle, inheritance and failure-draft prefill.
// Run: node tools/drop-fd-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const S = (id, o) => ({ id, type: 'N', w: '60', r: '8', done: false, ...o });
const act = sets => ({ id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date(Date.now() - 6e5).toISOString(), clock0: Date.now() - 6e5, name: 'Push', type: 'push', prs: [],
  exercises: [{ exId: 'bench', reps: '8', rest: 90, t0: Date.now() - 5e5, sets }, { exId: 'ohp', reps: '8', rest: 90, sets: [S('o1')] }] });
const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(n => { n /= 255; return n <= .03928 ? n / 12.92 : Math.pow((n + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (a, theme) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: theme || 'dark' });
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await page.evaluate(([a, theme]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: theme } }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.active', JSON.stringify(a)); }, [a, theme || 'dark']);
    await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(400);
    await page.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await page.waitForTimeout(600);
    return page;
  };
  const sets = p => p.evaluate(() => active.exercises[0].sets.map(s => ({ t: s.type, d: !!s.drop, fd: !!s.fd, done: s.done, side: s.side })));
  const saved = p => p.evaluate(() => JSON.parse(localStorage.getItem('ft.gym.active')).exercises[0].sets.map(s => (s.drop ? (s.fd ? 'FD' : 'D') : s.type)).join(','));
  const labels = p => p.evaluate(() => [...document.querySelectorAll('#sesBody>.exc:first-child .setrow .snum')].map(b => b.textContent.trim()));
  const tapBadge = (p, j) => p.evaluate(j => document.querySelector(`#sesBody>.exc:first-child .setrow[data-s="${j}"] [data-type]`).click(), j);
  const tapDrop = p => p.evaluate(() => document.querySelector('#sesBody>.exc:first-child [data-adddrop]').click());
  const tapAdd = p => p.evaluate(() => document.querySelector('#sesBody>.exc:first-child [data-addset]').click());

  // ---- #34: D -> FD -> D, no F / warm-up cycling, styling
  let p = await open(act([S('m', { type: 'D', done: true }), S('d1', { type: 'D', drop: true, w: '47' })]));
  ok((await labels(p)).join() === '1,D'.replace('1', 'D') || (await labels(p))[1] === 'D', 'drop stage shows D');
  ok(await p.evaluate(() => !!document.querySelector('#sesBody [data-adddrop]')), 'dotted Drop button is there');
  await tapBadge(p, 1); let st = await sets(p);
  ok(st[1].fd && st[1].t === 'D' && st[1].d, 'D tapped once -> FD (flag fd, still a drop of type D)');
  ok((await labels(p))[1] === 'FD', 'badge reads FD');
  ok(st.length === 2, 'toggling adds no extra row (no duplicate records)');
  const css = await p.evaluate(() => { const b = document.querySelector('#sesBody .setrow.fd .snum'), c = getComputedStyle(b); return { bg: c.backgroundColor, bc: c.borderTopColor, col: c.color, w: c.borderTopWidth }; });
  ok(/^rgb\(255, 122, 122\)/.test(css.col) && css.bc === css.col, 'FD lettering and outline are red (theme fail colour)');
  ok(ratio(css.col, css.bg) >= 4.5, 'FD red on purple contrast >= 4.5 (dark): ' + ratio(css.col, css.bg).toFixed(2));
  ok(await p.evaluate(() => [...document.querySelectorAll('#sesBody .setrow.drop:not(.fd) .snum')].length === 0), 'no plain drop left while the only stage is FD');
  await tapBadge(p, 1); st = await sets(p);
  ok(!st[1].fd && (await labels(p))[1] === 'D', 'FD tapped -> back to D');
  for(let i = 0; i < 4; i++) await tapBadge(p, 1);
  st = await sets(p); ok(st.length === 2 && st[1].t === 'D' && st[1].d, 'four more taps: still a D-type drop (never F / W / N)');
  ok(await p.evaluate(() => document.querySelector('#sesBody .setrow[data-s="1"] [data-type]').getAttribute('aria-label')).then(v => /Failure Drop|Plain Drop/.test(v)), 'badge has its own screen-reader label');

  // ---- inheritance: after FD, new stages are FD; a corrected stage does not rewrite earlier ones; stage-specific correction
  await p.evaluate(() => { active.exercises[0].sets[1].fd = true; saveG('act'); renderSession(); });   // stage 2 = FD
  await tapDrop(p); await tapDrop(p); st = await sets(p);
  ok(st.length === 4 && st[2].fd && st[3].fd, 'after FD the next added stages (3, 4) are FD');
  await tapBadge(p, 2); st = await sets(p);
  ok(!st[2].fd && st[1].fd && st[3].fd, 'stage 3 corrected to D: stage 2 and 4 keep FD (no retroactive change)');
  await tapDrop(p); st = await sets(p);
  ok(st.length === 5 && st[4].fd, 'a stage added after a corrected stage is still FD (FD was introduced earlier in the chain)');
  ok((await saved(p)) === 'D,FD,D,FD,FD', 'saved flags: ' + await saved(p));
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500);
  await p.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await p.waitForTimeout(500);
  ok((await sets(p)).map(s => s.d ? (s.fd ? 'FD' : 'D') : s.t).join() === 'D,FD,D,FD,FD', 'restart keeps every stage flag');
  // finishing a stage keeps the flag and is the only thing that completes it
  await p.evaluate(() => document.querySelector('#sesBody .setrow[data-s="1"] [data-ok]').click()); await p.waitForTimeout(300);
  st = await sets(p); ok(st[1].done && st[1].fd && !st[3].done, 'ticking an FD stage completes only that stage and keeps FD');
  ok(await p.evaluate(() => { const s = active.exercises[0].sets; return s.length === 5 && new Set(s.map(z => z.id)).size === 5; }), 'no duplicate set records');
  await p.close();

  // ---- plain drops stay plain; a stage added under a plain chain is D
  p = await open(act([S('m', { type: 'D', done: true }), S('d1', { type: 'D', drop: true })]));
  await tapDrop(p); st = await sets(p); ok(st.length === 3 && !st[2].fd, 'plain chain: the new stage is D (FD is never a default)');
  await tapBadge(p, 2); await tapDrop(p); st = await sets(p); ok(st[2].fd && st[3].fd && !st[1].fd, 'FD introduced on stage 3 -> stage 4 inherits, stage 2 stays D');
  await p.close();

  // ---- new chain isolation: a second main D set starts its own chain
  p = await open(act([S('m', { type: 'D', done: true }), S('d1', { type: 'D', drop: true, fd: true, done: true }), S('n2', { type: 'N' })]));
  await tapBadge(p, 2); await p.waitForTimeout(100);   // main set 3 -> cycles N -> W
  await p.evaluate(() => { active.exercises[0].sets[2].type = 'D'; saveG('act'); renderSession(); });
  await p.evaluate(() => addDrop(active.exercises[0], 2)); await p.evaluate(() => { saveG('act'); renderSession(); }); st = await sets(p);
  ok(st.length === 4 && st[3].d && !st[3].fd && st[1].fd, 'a new chain (under another set) does not inherit FD from the first chain');
  await p.close();

  // ---- L/R pair: both rows of a drop pair toggle together
  p = await open(act([S('m', { type: 'D', done: true })]));
  await p.evaluate(() => { const x = active.exercises[0]; makeUni(x, true); saveG('act'); renderSession(); });
  st = await sets(p);
  if(st.some(s => s.side)){
    await p.evaluate(() => { const x = active.exercises[0]; addDrop(x, x.sets.length - 1); saveG('act'); renderSession(); });
    const di = (await sets(p)).findIndex(s => s.d); await tapBadge(p, di); st = await sets(p);
    ok(st.filter(s => s.d).length === 2 && st.filter(s => s.d).every(s => s.fd), 'L/R drop pair: tapping toggles both rows to FD');
    await p.evaluate(() => { const x = active.exercises[0]; addDrop(x, x.sets.length - 1); saveG('act'); renderSession(); }); st = await sets(p);
    ok(st.filter(s => s.d).length === 4 && st.filter(s => s.d).every(s => s.fd), 'L/R: the next pair of stages inherits FD');
  } else ok(true, 'L/R unavailable for this lift (skipped)');
  await p.close();

  // ---- light theme contrast
  p = await open(act([S('m', { type: 'D', done: true }), S('d1', { type: 'D', drop: true, fd: true })]), 'light');
  const lc = await p.evaluate(() => { const c = getComputedStyle(document.querySelector('#sesBody .setrow.fd .snum')); return { bg: c.backgroundColor, col: c.color, bc: c.borderTopColor }; });
  console.log('     FD style (light):', JSON.stringify(lc));
  ok(ratio(lc.col, lc.bg) >= 4.5, 'FD contrast >= 4.5 (light): ' + ratio(lc.col, lc.bg).toFixed(2));
  await p.evaluate(() => document.querySelector('#sesBody .setrow.fd [data-ok]').click()); await p.waitForTimeout(250);
  const lc2 = await p.evaluate(() => { const c = getComputedStyle(document.querySelector('#sesBody .setrow.fd .snum')); return { bg: c.backgroundColor, col: c.color }; });
  ok(ratio(lc2.col, lc2.bg) >= 4.5 && lc2.col === lc.col, 'finished FD keeps the purple fill + red letters (light): ' + ratio(lc2.col, lc2.bg).toFixed(2));
  await p.close();

  // ---- #21: failure inheritance for ordinary sets
  p = await open(act([S('s1', { type: 'F', done: true }), S('s2', { type: 'N' })]));
  await p.evaluate(() => { active.exercises[0].sets.pop(); saveG('act'); renderSession(); });
  await tapAdd(p); st = await sets(p);
  ok(st.length === 2 && st[1].t === 'F' && !st[1].done, 'New Set after a failure set -> failure draft (F), not done');
  await tapAdd(p); st = await sets(p); ok(st[2].t === 'F', 'and the one after that (previous is F too)');
  await p.evaluate(() => { const s = active.exercises[0].sets; s[2].type = 'N'; saveG('act'); renderSession(); });
  await tapAdd(p); st = await sets(p); ok(st[3].t === 'N', 'toggled back to a normal set: the next one is normal again');
  await p.evaluate(() => { const s = active.exercises[0].sets; s[3].w = '70'; s[3].r = '5'; });
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  ok((await saved(p)) === 'F,F,N,N', 'saved after reload: ' + await saved(p));
  await p.close();
  // ticking a failure set queues the next set as a failure draft; ticking a normal one does not
  p = await open(act([S('s1', { type: 'F', w: '60', r: '5' })]));
  await p.evaluate(() => document.querySelector('#sesBody .setrow[data-s="0"] [data-ok]').click()); await p.waitForTimeout(400);
  st = await sets(p); ok(st.length === 2 && st[0].done && st[1].t === 'F' && !st[1].done, 'ticking a failure set: the waiting next set is an F draft');
  await p.close();
  p = await open(act([S('s1', { type: 'N', w: '60', r: '8' })]));
  await p.evaluate(() => document.querySelector('#sesBody .setrow[data-s="0"] [data-ok]').click()); await p.waitForTimeout(400);
  st = await sets(p); ok(st.length === 2 && st[1].t === 'N', 'ticking a normal set: the waiting next set stays normal');
  // drafts do not count: a pending F draft is not a finished set
  ok(await p.evaluate(() => RecoveryPlus && RecoveryCore.setEffort({ type: 'F', done: false, w: 60, r: 5 }, null) === 0), 'recovery: an unfinished failure draft counts for nothing');
  await p.close();

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
