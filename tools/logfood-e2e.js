#!/usr/bin/env node
// Refinement Patch 22 (#46 bottom pill search + scan, #47 no library button, #48 pill rows + round quick-add, Q21 last amount, Q22 draft until Done) in the real app (Playwright). Run: node tools/logfood-e2e.js   (exit 1 = a check failed)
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
  for(const [w, h] of [[390, 844], [320, 568]]){
    const p = await open(w, h); await go(p, '#today');
    const n0 = await logN(p), kc0 = await p.evaluate(() => dayTotals(curDay).kcal);
    await p.evaluate(() => openLogSearch()); await sleep(500);
    await p.evaluate(() => Promise.race([new Promise(r => setTimeout(r, 4000)), Promise.all(document.getElementById('ovLog').getAnimations({ subtree: true }).filter(a => a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})))]));   // measured only once the window stands still, also on a busy computer
    const g = await p.evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect(), s = r('lSearch'), c = r('lScanIn'), l = r('lResults'), sh = document.querySelector('#ovLog .sheet').getBoundingClientRect();
      return { sT: s.top, sB: s.bottom, sH: s.height, cH: c.height, cL: c.left, sR: s.right, cT: c.top, lB: l.bottom, lT: l.top, barBg: getComputedStyle(document.querySelector('#ovLog .lwbar')).backgroundColor, barBorder: getComputedStyle(document.querySelector('#ovLog .lwbar')).borderTopWidth, barPos: getComputedStyle(document.querySelector('#ovLog .lwbar')).position, shB: sh.bottom, radS: getComputedStyle(document.querySelector('#ovLog .lwsw')).borderRadius, swH: document.querySelector('#ovLog .lwsw').getBoundingClientRect().height, swL: document.querySelector('#ovLog .lwsw').getBoundingClientRect().left, scanBg: getComputedStyle(document.getElementById('lScanIn')).backgroundColor, scanFg: getComputedStyle(document.getElementById('lScanIn')).color, radC: getComputedStyle(document.getElementById('lScanIn')).borderRadius, lib: !!document.getElementById('lTrack'), vh: innerHeight }; });
    ok(g.sT > g.lT && g.sB >= g.lB - 90 && g.cL < g.swL && g.cL + g.cH > g.swL, `${w}: search floats at the bottom of the list area and the big scan button sits on its left edge (Log Food pop-up, Dec 2026)`);
    ok(g.barBg === 'rgba(0, 0, 0, 0)' && g.barBorder === '0px' && g.barPos === 'absolute', `${w}: the bar has no background or border, it floats over the list (${g.barBg})`);
    ok(g.cH === 64 && g.cH > g.swH && Math.abs((g.sT + g.sH / 2) - (g.cT + g.cH / 2)) < 1.5, `${w}: the scan button is a 64px circle centred on the search bar (${g.swH} / ${g.cH})`);
    ok(!/rgba?\(0, 0, 0, 0\)/.test(g.scanBg) && g.scanFg !== 'rgb(255, 255, 255)', `${w}: the scan button is grey with a theme-colour icon (${g.scanBg} / ${g.scanFg})`);
    ok(parseFloat(g.radS) >= g.swH / 2 - 1 && parseFloat(g.radC) >= g.cH / 2 - 1, `${w}: both are pill / circle shaped`);
    ok(g.shB <= g.vh && g.sB <= g.shB, `${w}: bottom controls sit inside the window and the screen`);
    ok(!g.lib && !(await p.evaluate(() => [...document.querySelectorAll('#ovLog button')].some(b => /Food Library|Database/.test(b.getAttribute('aria-label') || '')))), `${w}: no Food Library button in Log Food`);
    ok(await p.evaluate(() => !!document.querySelector('[data-page="foods"],[href="#foods"],nav [data-go="foods"]') || typeof go === 'function'), `${w}: Food Library is still reachable elsewhere (nav / go)`);
    // keyboard: shrink the viewport like a phone keyboard
    await p.setViewportSize({ width: w, height: Math.round(h * .55) }); await sleep(400);
    ok(await p.evaluate(() => { const s = document.getElementById('lSearch').getBoundingClientRect(); return s.bottom <= innerHeight && s.top >= 0; }), `${w}: with a short (keyboard) viewport the search stays visible`);
    await p.setViewportSize({ width: w, height: h }); await sleep(300);
    // Android (Dec 2026): the keyboard shrinks only the visible screen (visualViewport), the page keeps its height; the window must not be lifted twice
    const kb = await p.evaluate(async () => { const vv = visualViewport, H = innerHeight, K = Math.round(H * .4); Object.defineProperty(vv, 'height', { get: () => H - K, configurable: true }); vv.dispatchEvent(new Event('resize'));
      await new Promise(r => setTimeout(r, 400)); const s = document.getElementById('lSearch').getBoundingClientRect(), sh = document.querySelector('#ovLog .sheet').getBoundingClientRect(), out = { sB: s.bottom, shT: sh.top, top: H - K };
      delete vv.height; vv.dispatchEvent(new Event('resize')); await new Promise(r => setTimeout(r, 300)); return out; });
    ok(kb.sB <= kb.top && kb.sB >= kb.top - 40 && kb.shT >= 0, `${w}: Android keyboard: the search sits right above the keyboard and the window top stays on screen (bar ${Math.round(kb.sB)} / keyboard ${kb.top} / top ${Math.round(kb.shT)})`);
    // rows
    await p.fill('#lSearch', 'chicken'); await sleep(500);
    const rw = await p.evaluate(() => { const r = document.querySelector('#ovLog .lrow'); if(!r) return null; const b = r.getBoundingClientRect(), pl = r.querySelector('.lplus').getBoundingClientRect(), cs = getComputedStyle(r); return { h: b.height, rad: parseFloat(cs.borderTopLeftRadius), pbg: getComputedStyle(r.querySelector('.lplus')).backgroundColor, ico: !!r.querySelector('.nm .cico'), kh: getComputedStyle(r.querySelector('.lkh')).display, pw: pl.width, ph: pl.height, prad: getComputedStyle(r.querySelector('.lplus')).borderRadius, txt: r.querySelector('.lplus').textContent.trim(), svg: !!r.querySelector('.lplus svg') }; });
    ok(rw && rw.rad >= 16 && !rw.ico && rw.kh !== 'none', `${w}: food rows sit in a rounded group card, no food icon, calories on the right (${rw && rw.h}px tall)`);
    ok(rw && rw.ph >= 44 && rw.pbg === 'rgba(0, 0, 0, 0)', `${w}: quick-add is a plain icon (no circle) with a 44px touch area`);
    ok(rw && rw.svg && rw.txt === '', `${w}: quick-add uses a line icon, not a "+" character`);
    await p.click('#ovLog .lrow [data-lopen]'); await sleep(300);
    ok(await p.evaluate(() => { const r = document.querySelector('#ovLog .lrow.open'); return !!r && getComputedStyle(r.querySelector('.lplus')).display === 'none' && !!r.querySelector('[data-ladd]'); }), `${w}: an opened row hides the round plus and keeps its Add button`);
    await p.click('#ovLog .lrow [data-lopen]'); await sleep(300);
    // Q22: quick-add is a draft
    await p.click('#ovLog .lrow [data-lplus]'); await sleep(300);
    ok(await logN(p) === n0 && await p.evaluate(() => dayTotals(curDay).kcal) === kc0, `${w}: quick-add changes nothing in the diary or totals before Done`);
    ok(await p.evaluate(() => LW.added.length === 1 && document.querySelectorAll('#lAdded .lchip').length === 1), `${w}: the pick shows as a selection bubble`);
    await p.fill('#lSearch', 'banana'); await sleep(500);
    await p.click('#ovLog .lrow [data-lplus]'); await sleep(300);
    ok(await p.evaluate(() => LW.added.length === 2), `${w}: a second food joins the draft`);
    await p.click('#lAdded .lchipx'); await sleep(200);
    ok(await p.evaluate(() => LW.added.length === 1) && await logN(p) === n0, `${w}: removing a bubble just drops the draft`);
    const kcDraft = await p.evaluate(() => LW.added.reduce((a, e) => a + e.kcal, 0));
    await p.click('#lwDone'); await sleep(500);
    ok(await logN(p) === n0 + 1 && Math.abs(await p.evaluate(() => dayTotals(curDay).kcal) - kc0 - kcDraft) < .01, `${w}: Done commits exactly the remaining draft once`);
    ok(await p.evaluate(() => !document.getElementById('ovLog').classList.contains('open')), `${w}: Done closes the window`);
    // Back discards
    await p.evaluate(() => openLogSearch()); await sleep(400); await p.fill('#lSearch', 'rice'); await sleep(500);
    await p.click('#ovLog .lrow [data-lplus]'); await sleep(200);
    await p.click('#ovLog .lwback'); await sleep(400);
    ok(await logN(p) === n0 + 1, `${w}: Back discards the draft (diary unchanged)`);
    await p.close();
  }
  // Q21: the amount a quick-add / opened row starts with is the last amount ACTUALLY logged (a draft never counts)
  { const p = await open(390, 844); await go(p, '#today');
    await p.evaluate(() => openLogSearch()); await sleep(400); await p.fill('#lSearch', 'banana'); await sleep(500);
    const first = await p.evaluate(() => { const r = document.querySelector('#ovLog .lrow'); return LW.rows[r.dataset.k + r.dataset.i] ? 1 : (lwState(r.dataset.k, +r.dataset.i), 1); });
    const amt = async () => p.evaluate(() => { const r = document.querySelector('#ovLog .lrow'); const st = lwState(r.dataset.k, +r.dataset.i); return lwCalc(st).g; });
    const g0 = await amt();
    await p.evaluate(() => { const r = document.querySelector('#ovLog .lrow'); const st = lwState(r.dataset.k, +r.dataset.i); st.u = st.units.length - 1; st.n = 237; });
    await p.click('#ovLog .lrow [data-lplus]'); await sleep(200);   // draft only
    await p.fill('#lSearch', 'banana'); await sleep(400);
    ok(await amt() === g0, 'Q21: an unconfirmed draft does not become the next prefill');
    await p.click('#lwDone'); await sleep(400);
    await p.evaluate(() => openLogSearch()); await sleep(300); await p.fill('#lSearch', 'banana'); await sleep(500);
    ok(await amt() === 237, 'Q21: after Done, the next prefill is the amount actually logged (237 g)');
    await p.close(); }
  // Coaches 3.0 D6: a saved combo's + works (it threw before) and takes the time now today; on a past day the usual time of its food
  { const p = await open(390, 844); await go(p, '#today');
    const r = await p.evaluate(() => { const y = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toLocaleDateString('en-CA'); };
      [3, 4].forEach(n => { dayLog[y(n)] = [{ id: 'u' + n, refId: 'fz', kind: 'food', time: n === 3 ? '07:30' : '07:50', name: 'Oats', amt: 50, unit: 'g', kcal: 190, p: 7, c: 33, f: 3 }]; });
      combos.length = 0; combos.push({ id: 'c1', name: 'Breakfast', items: [{ refId: 'fz', kind: 'food', name: 'Oats', amt: 50, unit: 'g', kcal: 190, p: 7, c: 33, f: 3 }] });
      openLogSearch(); let err = ''; LW.added = []; try{ logCombo(combos[0]); }catch(e){ err = e.message; } const now = nowHM(), a = LW.added.slice(-1)[0];
      const keep = curDay; curDay = y(1); LW.added = []; try{ logCombo(combos[0]); }catch(e){ err += e.message; } const b = LW.added.slice(-1)[0]; curDay = keep; LW.added = [];
      return { err, t1: a && a.time, now, t2: b && b.time }; });
    ok(!r.err && r.t1 === r.now, `D6: a saved combo's + adds it today at the time now (${r.err || r.t1})`);
    ok(r.t2 === '07:50', `D6: on a past day it gets the usual time of its food (${r.t2})`);
    await p.close(); }
  // Log Food pop-up (Dec 2026): it rises from the bottom like every pop-up and a pull down on its title closes it (same as Back: drafts dropped)
  { const p = await open(390, 844); await go(p, '#today'); await p.evaluate(() => openLogSearch()); await sleep(700);
    const b = await p.evaluate(() => { const r = document.querySelector('#ovLog .sheet').getBoundingClientRect(); return { bot: r.bottom, vh: innerHeight, rad: getComputedStyle(document.querySelector('#ovLog .sheet')).borderBottomLeftRadius }; });
    ok(Math.abs(b.bot - b.vh) < 2 && b.rad === '0px', `Log Food sits on the bottom edge with a flat bottom (${b.bot}/${b.vh})`);
    await p.fill('#lSearch', 'chicken'); await sleep(400); await p.click('#ovLog .lrow [data-lplus]'); await sleep(200);
    const t = await p.evaluate(() => { const r = document.querySelector('#ovLog .lwrow h2').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await p.mouse.move(t.x, t.y); await p.mouse.down(); for(let i = 1; i <= 12; i++){ await p.mouse.move(t.x, t.y + i * 30); await sleep(16); } await p.mouse.up(); await sleep(700);
    ok(await p.evaluate(() => !document.getElementById('ovLog').classList.contains('open')), 'pulling Log Food down by its title closes it');
    ok(await p.evaluate(() => (dayLog[curDay] || []).length) === 1, 'pulling it down drops the draft, like Back (nothing logged)');
    await p.close(); }
  // Food times (Dec 2026): the basket's Eaten At pill (Now by default) puts every food of the basket at the time picked; Carb and Protein Timing reads it
  { const p = await open(390, 844); await go(p, '#today');
    await p.evaluate(() => openLogSearch()); await sleep(400); await p.fill('#lSearch', 'banana'); await sleep(500);
    await p.click('#ovLog .lrow [data-lplus]'); await sleep(400);
    const pill = await p.evaluate(() => { const l = document.querySelector('#ovLog .lwwhen'), r = l && l.getBoundingClientRect(), i = document.getElementById('lWhen'); return l ? { h: Math.round(i.getBoundingClientRect().height), v: i.value, now: nowHM(), txt: l.textContent.trim() } : null; });
    ok(pill && pill.v === pill.now && pill.h >= 32, `the basket shows an Eaten At pill at the time now, easy to tap (${JSON.stringify(pill)})`);
    await p.evaluate(() => { const i = document.getElementById('lWhen'); i.value = '08:15'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(300);
    const txt = await p.evaluate(() => document.querySelector('#ovLog .lwwhen span').textContent);
    await p.evaluate(() => lwDone()); await sleep(400);
    const last = await p.evaluate(() => { const l = dayLog[curDay] || []; return l[l.length - 1]; });
    ok(last && last.time === '08:15' && /8:15/.test(txt), `Done logs the food at the time picked (${last && last.time}, pill ${txt})`);
    await p.close(); }
  console.log(errs.length ? 'page errors: ' + errs.join(' | ') : 'ok   no page errors'); if(errs.length) fails++;
  // online search (Dec 2026 Android report): busy food sites never claim "no internet", typing past a search never shows its error, Greek skips USDA, results are reused
  { const p = await open(390, 844), hits = { usda: 0, off: 0 }; let busy = true;
    await p.route(/api\.nal\.usda\.gov/, r => { hits.usda++; r.fulfill({ status: busy ? 429 : 200, contentType: 'application/json', body: busy ? '{}' : '{"foods":[]}' }); });
    await p.route(/openfoodfacts\.org/, r => { hits.off++; r.fulfill(busy ? { status: 503, contentType: 'text/html', body: '<html>busy</html>' } : { status: 200, contentType: 'application/json', body: JSON.stringify({ hits: [{ code: '5201', product_name: 'Μακαρόνια Νο10', brands: ['xx:Misko'], countries: ['en:greece'], nutriments: { 'energy-kcal_100g': 355, proteins_100g: 12, carbohydrates_100g: 71, fat_100g: 1.5 } }] }) }); });
    await go(p, '#today'); await p.evaluate(() => openLogSearch()); await sleep(500);
    const toasts = () => p.evaluate(() => [...document.querySelectorAll('.toast,#toast')].map(e => e.textContent).join('|'));
    await p.fill('#lSearch', 'Μακαρ'); await sleep(1800);
    ok(hits.usda === 0 && hits.off > 0, `Greek letters ask Open Food Facts only, not USDA (usda ${hits.usda}, off ${hits.off})`);
    ok(!/no internet/i.test(await toasts()) && await p.evaluate(() => !!document.getElementById('lOnline')), 'busy sites while typing: no "no internet" pop-up, the Search Online button comes back');
    await p.click('#lOnline'); await sleep(900);
    ok(/busy/i.test(await toasts()) && !/no internet/i.test(await toasts()), `tapping Search Online on busy sites says they are busy, not "no internet" (${await toasts()})`);
    busy = false; await p.fill('#lSearch', 'Μακαρό'); await sleep(400); await p.click('#lOnline'); await sleep(900);
    ok(await p.evaluate(() => /Μακαρόνια/.test(document.getElementById('lResults').textContent)), 'when the sites answer, the online results show');
    const n = hits.off; await p.fill('#lSearch', 'Μακαρ'); await sleep(100); await p.fill('#lSearch', 'Μακαρό'); await sleep(1500);
    ok(hits.off === n, `the same search again is answered from memory (${hits.off - n} new asks)`);
    ok(await p.evaluate(() => LOGON.res.length > 0 && LOGON.res[0].brand === 'Misko'), 'brand names from the new Open Food Facts search read cleanly (no "xx:" tag)');
    await p.close(); }
  await browser.close(); srv.close(); console.log(fails ? 'exit 1' : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
