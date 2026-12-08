#!/usr/bin/env node
// Refinement Patch 23 (#49 minus/plus inside the amount pill, hold = repeat every 500 ms, compact unit; #50 opened row: kcal in the circle slot, macros under the name) in the real app (Playwright). Run: node tools/foodqty-e2e.js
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
  const typeAmt = async (p, v) => { await p.click('#ovLog .lrow.open .lan'); await p.keyboard.press('Control+A'); await p.keyboard.type(String(v)); await sleep(150); };
  const val = p => p.evaluate(() => +document.querySelector('#ovLog .lrow.open .lan').value);
  const box = (p, sel) => p.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, sel);
  for(const [w, h, light] of [[390, 844, false], [320, 568, false], [390, 844, true]]){
    const p = await open(w, h, { light }), tag = `${w}${light ? ' light' : ''}`; await go(p, '#today');
    const n0 = await logN(p), kc0 = await p.evaluate(() => dayTotals(curDay).kcal);
    await p.evaluate(() => openLogSearch()); await sleep(500); await p.fill('#lSearch', 'chicken'); await sleep(1800);
    const collapsed = await p.evaluate(() => document.querySelector('#ovLog .lrow .ls').textContent);
    await p.click('#ovLog .lrow [data-lopen]'); await p.waitForFunction(() => { const r = document.querySelector('#ovLog .lrow.open'); return r && /P \d/.test(r.querySelector('.lrh .ls').textContent); }, null, { timeout: 5000 }).catch(() => {}); await sleep(350);
    // layout of the opened row
    const g = await p.evaluate(() => { const r = document.querySelector('#ovLog .lrow.open'), q = s => r.querySelector(s).getBoundingClientRect(), pill = q('.lapill'), mi = q('[data-lstep="-1"]'), pl = q('[data-lstep="1"]'), inp = q('.lan'), ub = q('.ldb'), kh = q('.lkh'), hd = q('.lrh'), ls = r.querySelector('.lrh .ls');
      return { pillL: pill.left, pillR: pill.right, pillT: pill.top, pillB: pill.bottom, miL: mi.left, miR: mi.right, plL: pl.left, plR: pl.right, inL: inp.left, inR: inp.right, ubH: ub.height, ubL: ub.left, khR: kh.right, khW: kh.width, hdR: hd.right, lsTxt: ls.textContent, lsHtml: ls.innerHTML, plusHidden: getComputedStyle(r.querySelector('.lplus')).display === 'none', res: !!r.querySelector('.lpn .lres'), over: document.documentElement.scrollWidth > innerWidth, lkTxt: r.querySelector('.lkh').textContent, hasAdd: !!r.querySelector('[data-ladd]') }; });
    ok(g.miL >= g.pillL - 1 && g.miR <= g.inL + 1 && g.plL >= g.inR - 1 && g.plR <= g.pillR + 1 && g.pillB - g.pillT >= 28 && g.pillB - g.pillT <= 36 && g.pillR - g.pillL < 140, `${tag}: − and + sit inside the amount pill, left and right of the number, and the pill is compact (Patch 24: about 30 px high, not stretched)`);
    ok(g.ubH < 44 && g.ubL >= g.pillR - 1, `${tag}: the unit selector is smaller (${g.ubH}px) and separate from the pill`);
    ok(g.plusHidden && g.khW > 20 && g.khR <= g.hdR + 1 && /kcal/.test(g.lkTxt), `${tag}: the opened row hides the quick-add circle and shows calories in its place (${g.lkTxt})`);
    ok(/P \d/.test(g.lsTxt) && /C \d/.test(g.lsTxt) && /F \d/.test(g.lsTxt) && !/kcal/.test(g.lsTxt) && /class="p"/.test(g.lsHtml) && /class="c"/.test(g.lsHtml) && /class="f"/.test(g.lsHtml), `${tag}: macros (colour coded) replace the faint amount line under the name (${g.lsTxt})`);
    { const rd = await p.evaluate(() => { drawLog(); const r = document.querySelector('#ovLog .lrow.open'), ls = r && r.querySelector('.lrh .ls'); return ls ? ls.innerHTML : null; });   // the list redrawn while the row is open (late search results)
      ok(rd && /class="p"/.test(rd) && !/kcal/.test(rd), `${tag}: the list redrawn while a row is open keeps its macros line`); }
    ok(!g.res && g.hasAdd && !g.over, `${tag}: the panel no longer repeats the result line, Add is still there, no sideways overflow`);
    // press and hold
    const v0 = await val(p), kc = () => p.evaluate(() => { const r = document.querySelector('#ovLog .lrow.open'); return +r.querySelector('.lkh').textContent.replace(/[^0-9]/g, ''); });
    const k0 = await kc(); let b = await box(p, '[data-lstep="1"]');
    await p.mouse.move(b.cx, b.cy); await p.mouse.down(); await sleep(120); const v1 = await val(p); await p.mouse.up(); await sleep(150);
    ok(v1 === v0 + 10 && await val(p) === v1, `${tag}: one press adds 10 (${v0} → ${v1})`);
    ok(await kc() > k0 && await p.evaluate(() => { const r = document.querySelector('#ovLog .lrow.open'), s = lwState(r.dataset.k, +r.dataset.i); return lwCalc(s).kcal === +r.querySelector('.lkh').textContent.replace(/[^0-9]/g, ''); }), `${tag}: calories follow the amount and match the real calculation`);
    b = await box(p, '[data-lstep="1"]'); await p.mouse.move(b.cx, b.cy); await p.mouse.down(); await sleep(1300); await p.mouse.up();
    const v2 = await val(p); ok(v2 === v1 + 30, `${tag}: holding adds 10 straight away and then every half second (${v1} → ${v2} after 1.3 s)`);
    await sleep(1100); ok(await val(p) === v2 && await p.evaluate(() => LSTEP === null), `${tag}: release stops the repeat, no interval left`);
    // release outside the button
    b = await box(p, '[data-lstep="1"]'); await p.mouse.move(b.cx, b.cy); await p.mouse.down(); await sleep(200); await p.mouse.move(b.cx, b.cy + 200); await sleep(100); await p.mouse.up(); const v3 = await val(p); await sleep(1100);
    ok(await val(p) === v3 && await p.evaluate(() => LSTEP === null), `${tag}: letting go away from the button also stops it`);
    // minus: clamps at 0
    await typeAmt(p, 15);
    b = await box(p, '[data-lstep="-1"]'); await p.mouse.move(b.cx, b.cy); await p.mouse.down(); await sleep(1300); await p.mouse.up();
    ok(await val(p) === 0 && await p.evaluate(() => LSTEP === null), `${tag}: minus held from 15 stops at 0, never negative`);
    // keyboard edit + keyboard step
    await typeAmt(p, 123);
    ok(await p.evaluate(() => { const r = document.querySelector('#ovLog .lrow.open'); return lwCalc(lwState(r.dataset.k, +r.dataset.i)).g === 123; }), `${tag}: typing an amount still works`);
    await p.focus('[data-lstep="1"]'); await p.keyboard.press('Enter'); await sleep(150);
    ok(await val(p) === 133, `${tag}: Enter on the focused + steps once (keyboard users)`);
    // other units: piece = 1, serving / spoon = 0.5
    const steps = await p.evaluate(() => { const r = document.querySelector('#ovLog .lrow.open'), s = lwState(r.dataset.k, +r.dataset.i); return s.units.map(u => { const o = s.u; s.u = s.units.indexOf(u); const v = lwStep(s); s.u = o; return [u.k, v]; }); });
    ok(steps.every(([k, v]) => k === 'g' ? v === 10 || v === .5 : k === 'pc' ? v === 1 : v === .5), `${tag}: steps per unit are 10 g/ml, 1 piece, 0.5 for the rest (${JSON.stringify(steps)})`);
    const fl = await p.evaluate(() => { const s = { n: 0.1, u: 0, units: [{ k: 'serving', size: 100 }] }; lwStepBy(s, 1); lwStepBy(s, 1); lwStepBy(s, 1); const a = s.n; s.n = 49999.9; s.units = [{ k: 'g', size: 1 }]; s.u = 0; return [a, lwStepBy(s, 1), s.n]; });
    ok(fl[0] === 1.6 && fl[1] === false, `${tag}: no float artifacts (0.1 + 3 x 0.5 = ${fl[0]}) and an upper limit holds`);
    // nothing committed
    ok(await logN(p) === n0 && await p.evaluate(() => dayTotals(curDay).kcal) === kc0 && await p.evaluate(() => LW.added.length === 0), `${tag}: − / + never log anything`);
    // collapse keeps the typed amount, shows the faint line again; reopen keeps it
    await typeAmt(p, 77); await p.click('#ovLog .lrow.open [data-lopen]'); await sleep(300);
    const c2 = await p.evaluate(() => { const r = document.querySelector('#ovLog .lrow'); return { ls: r.querySelector('.lrh .ls').textContent, kh: getComputedStyle(r.querySelector('.lkh')).display, pl: getComputedStyle(r.querySelector('.lplus')).display }; });
    ok(/77/.test(c2.ls) && /kcal/.test(c2.ls) && c2.kh === 'none' && c2.pl !== 'none' && c2.ls !== collapsed, `${tag}: collapsing brings back the amount line + quick-add circle with the edited amount (${c2.ls})`);
    await p.click('#ovLog .lrow [data-lopen]'); await sleep(300); ok(await val(p) === 77, `${tag}: reopening keeps the draft amount`);
    // Add still goes to the draft, Done commits
    await p.click('#ovLog .lrow.open [data-ladd]'); await sleep(300);
    ok(await logN(p) === n0 && await p.evaluate(() => LW.added.length === 1 && Math.round(LW.added[0].amt) === 77), `${tag}: Add puts the 77 into the draft; the diary is unchanged until Done`);
    await p.click('#lwDone'); await sleep(400); ok(await logN(p) === n0 + 1, `${tag}: Done logs it once`);
    // hold, then close the window: repeat stops
    await p.evaluate(() => openLogSearch()); await sleep(400); await p.fill('#lSearch', 'rice'); await sleep(1800); await p.click('#ovLog .lrow [data-lopen]'); await sleep(300);
    b = await box(p, '[data-lstep="1"]'); await p.mouse.move(b.cx, b.cy); await p.mouse.down(); await sleep(200); await p.evaluate(() => { location.hash = '#gym'; }); await sleep(300);
    ok(await p.evaluate(() => LSTEP === null), `${tag}: leaving the page while holding stops the repeat`); await p.mouse.up();
    await p.screenshot({ path: path.join(process.env.SHOTS || require('os').tmpdir(), `foodqty-${tag.replace(' ', '-')}.png`) });
    await p.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
