// Refinement Patch 24 (#51 tick + green outline on a selected food, #52 floating edit / remove bubbles, Q22 draft until Done, Q23 merge identical drafts) in the real app (Playwright). Run: node tools/selection-e2e.js   (exit 1 = a check failed)
//
//
//
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (w, h, o = {}) => { const p = await browser.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:${port}/`);
    await p.evaluate(o => { localStorage.clear(); const d = new Date().toLocaleDateString('en-CA');
      localStorage.setItem('ft.log.v1', JSON.stringify({ [d]: [...Array(1)].map((_, i) => ({ id: 'l' + i, time: '12:00', kind: 'meal', name: 'Food ' + i, amt: 100, unit: 'g', kcal: 300, p: 20, c: 30, f: 5 })) }));
      localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));   // the coach pills are greyed out without an AI key
      localStorage.setItem('ft.profile.v1', JSON.stringify({ ach: { v: 1, got: {}, seen: 0 } }));
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: o.lang || 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 } })); }, o);
    await p.goto(`http://localhost:${port}/?r=1`); await sleep(1200); return p; };

  const go = async (p, h, ms = 900) => { await p.evaluate(h => { location.hash = h; }, h); await sleep(ms); };
  const logN = p => p.evaluate(() => (dayLog[curDay] || []).length);
  const search = async (p, q) => { await p.fill('#lSearch', q); await sleep(500); };
  const sel = (p) => p.evaluate(() => { const r = document.querySelector('#ovLog .lrow'); return r && { cls: r.classList.contains('sel'), on: r.querySelector('.lplus').classList.contains('on'), tick: !!r.querySelector('.lplus svg path[d^="M5 12.5"]'), plus: !!r.querySelector('.lplus svg path[d^="M12"]'), pressed: r.querySelector('.lplus').getAttribute('aria-pressed'), bc: getComputedStyle(r).borderColor }; });
  for(const [w, h] of [[390, 844], [320, 568]]){
    const p = await open(w, h); await go(p, '#today');
    const n0 = await logN(p), kc0 = await p.evaluate(() => dayTotals(curDay).kcal);
    await p.evaluate(() => openLogSearch()); await sleep(500);
    await search(p, 'chicken');
    let s0 = await sel(p);
    ok(s0 && !s0.cls && !s0.on && !s0.tick, `${w}: before adding, the row has no outline and no tick`);
    await p.dblclick('#ovLog .lrow [data-lplus]'); await sleep(300);   // rapid double tap
    ok(await p.evaluate(() => LW.added.length === 1), `${w}: a rapid double tap on quick-add adds one draft, not two`);
    await search(p, 'chicken');
    let s1 = await sel(p);
    ok(s1 && s1.cls && s1.on && s1.tick && !s1.plus && s1.pressed === 'true', `${w}: after adding, the row shows the green outline and a tick instead of the plus (search away and back)`);
    ok(s1 && s1.bc !== s0.bc, `${w}: the outline colour really changes (${s0 && s0.bc} -> ${s1 && s1.bc})`);
    ok(await logN(p) === n0 && await p.evaluate(() => dayTotals(curDay).kcal) === kc0, `${w}: nothing reaches the diary before Done`);
    // bubble: name + amount, above the search bar, inside the window
    const bb = await p.evaluate(() => { const c = document.querySelector('#lAdded .lchip'), sb = document.getElementById('lSearch').getBoundingClientRect(), r = c.getBoundingClientRect(), sh = document.querySelector('#ovLog .sheet').getBoundingClientRect(); return { txt: c.textContent, bot: r.bottom, sTop: sb.top, l: r.left, r: r.right, shL: sh.left, shR: sh.right, name: LW.added[0].name }; });
    ok(bb.bot <= bb.sTop + 1 && bb.l >= bb.shL && bb.r <= bb.shR, `${w}: the bubble floats above the search bar inside the window`);
    ok(/\d/.test(bb.txt) && /g|ml|oz|piece|serving/i.test(bb.txt), `${w}: the bubble shows the amount ("${bb.txt.trim()}")`);
    // opened row + Add again = merge (Q23)
    const g1 = await p.evaluate(() => LW.added[0].amt);
    await p.click('#ovLog .lrow [data-lopen]'); await sleep(250); await p.click('#ovLog .lrow [data-ladd]'); await sleep(300);
    ok(await p.evaluate(g => LW.added.length === 1 && Math.abs(LW.added[0].amt - 2 * g) < .5, g1), `${w}: adding the same food + preparation again merges into one draft (${g1} g -> 2x)`);
    // second food, then search something unrelated and edit the first from its bubble
    await search(p, 'banana'); await p.click('#ovLog .lrow [data-lplus]'); await sleep(300);
    ok(await p.evaluate(() => LW.added.length === 2 && document.querySelectorAll('#lAdded .lchip').length === 2), `${w}: two bubbles`);
    await search(p, 'rice');
    const k0 = await p.evaluate(() => LW.added[0].kcal);
    await p.click('#lAdded .lchip [data-chipedit]'); await sleep(300);
    const ed = await p.evaluate(() => { const b = document.getElementById('lEdit').getBoundingClientRect(), sb = document.getElementById('lSearch').getBoundingClientRect(); return { open: document.getElementById('lEdit').classList.contains('open'), name: document.querySelector('#lEdit .nm').textContent, bot: b.bottom, top: b.top, sTop: sb.top, amt: !!document.querySelector('#lEdit .lan'), vh: innerHeight }; });
    ok(ed.open && ed.amt && ed.bot <= ed.sTop + 1 && ed.top >= 0, `${w}: tapping a bubble opens its editor above the search bar even while the list shows "rice"`);
    ok(await p.evaluate(() => /Chicken/i.test(document.querySelector('#lEdit .nm').textContent)), `${w}: the editor is for the tapped food`);
    await p.click('#lEdit [data-lstep="1"]'); await sleep(200);
    ok(await p.evaluate(k => LW.added[0].kcal === k, k0), `${w}: editing is a draft until Save (the entry is unchanged while the stepper moves)`);
    await p.click('#lEdit [data-leditsave]'); await sleep(300);
    const k1 = await p.evaluate(() => LW.added[0].kcal);
    ok(k1 > k0 && await p.evaluate(() => !document.getElementById('lEdit').classList.contains('open') && LW.added.length === 2), `${w}: Save updates only that food (${k0} -> ${k1} kcal), editor closes`);
    ok(await logN(p) === n0, `${w}: still nothing in the diary`);
    // open and close again with no change
    await p.click('#lAdded .lchip [data-chipedit]'); await sleep(200); await p.click('#lAdded .lchip [data-chipedit]'); await sleep(200);
    ok(await p.evaluate(k => LW.added[0].kcal === k && !document.getElementById('lEdit').classList.contains('open'), k1), `${w}: tapping the bubble again closes the editor without changes`);
    // remove the second (banana) while editing the first -> only banana goes
    await p.click('#lAdded .lchip [data-chipedit]'); await sleep(200);
    await p.click('#lAdded .lchip:nth-of-type(2) .lchipx'); await sleep(250);
    ok(await p.evaluate(() => LW.added.length === 1 && /Chicken/i.test(LW.added[0].name) && document.getElementById('lEdit').classList.contains('open')), `${w}: X removes only that food; the other one's editor stays`);
    await search(p, 'banana'); ok((await sel(p)).cls === false, `${w}: the removed food's row lost its outline and tick`);
    await search(p, 'chicken'); ok((await sel(p)).cls === true, `${w}: the other food's row keeps it`);
    // re-add
    await search(p, 'banana'); await p.click('#ovLog .lrow [data-lplus]'); await sleep(250);
    ok(await p.evaluate(() => LW.added.length === 2), `${w}: re-adding a removed food works`);
    await p.evaluate(() => lwEditClose()); await sleep(150);
    await search(p, 'banana'); await p.click('#ovLog .lrow [data-lplus]'); await sleep(250);
    ok(await p.evaluate(() => LW.added.length === 1), `${w}: tapping the tick on a logged food takes it out again`);
    await search(p, 'banana'); await p.click('#ovLog .lrow [data-lplus]'); await sleep(250);
    // many bubbles stay inside the window
    for(const q of ['rice', 'egg', 'milk', 'bread', 'apple']){ await search(p, q); await sleep(300); await p.evaluate(() => { const b = document.querySelector('#ovLog .lrow [data-lplus]:not(.on)'); if(b) b.click(); }); await sleep(250); }
    const many = await p.evaluate(() => { const f = document.getElementById('lAdded'), r = f.getBoundingClientRect(), t = document.querySelector('#ovLog .lwtop').getBoundingClientRect(); return { n: LW.added.length, top: r.top, tb: t.bottom, tt: t.top, h: r.height, sc: f.scrollHeight >= f.clientHeight }; });
    ok(many.n >= 4 && many.top >= many.tt && many.top + many.h <= many.tb + 1 && many.h <= 106, `${w}: ${many.n} bubbles stay in a limited area (${Math.round(many.h)}px) under the title`);
    const kcDraft = await p.evaluate(() => LW.added.reduce((a, e) => a + e.kcal, 0)), nd = await p.evaluate(() => LW.added.length);
    await p.click('#lwDone'); await sleep(500);
    ok(await logN(p) === n0 + nd && Math.abs(await p.evaluate(() => dayTotals(curDay).kcal) - kc0 - kcDraft) < .01, `${w}: Done logs the ${nd} foods once, totals = bubbles`);
    ok(await p.evaluate(() => !document.getElementById('lEdit').classList.contains('open') && LW.added.length === 0), `${w}: the basket and editor are empty afterwards`);
    await p.evaluate(() => openLogSearch()); await sleep(400); await search(p, 'chicken');
    ok((await sel(p)).cls === false, `${w}: a fresh Log Food shows no tick (committed foods are not "selected")`);
    await p.close();
  }
  { const p = await open(390, 520, { light: true }); await go(p, '#today');
    await p.evaluate(() => openLogSearch()); await sleep(400); await search(p, 'chicken'); await p.click('#ovLog .lrow [data-lplus]'); await sleep(250);
    await p.click('#lAdded [data-chipedit]'); await sleep(300);
    ok(await p.evaluate(() => { const b = document.getElementById('lEdit').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }), 'light, short viewport: the editor fits on screen');
    const col = await p.evaluate(() => { const d = getComputedStyle(document.documentElement).getPropertyValue('--t-done').trim(); return d; });
    ok(col === '#167a43', `light: the green is the Light-mode green (${col})`);
    await p.close(); }
  console.log(errs.length ? 'page errors: ' + errs.join(' | ') : 'ok   no page errors'); if(errs.length) fails++;
  await browser.close(); srv.close(); console.log(fails ? 'exit 1' : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
