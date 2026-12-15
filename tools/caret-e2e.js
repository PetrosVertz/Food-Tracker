#!/usr/bin/env node
// Refinement Patch 03 (#53 caret at the end on first focus, #55 clear X on every search box) in the real app (Playwright). Run: node tools/caret-e2e.js   (exit 1 = a check failed)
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
      localStorage.setItem('ft.log.v1', JSON.stringify({ [d]: [...Array(14)].map((_, i) => ({ id: 'l' + i, time: '12:00', kind: 'meal', name: 'Food ' + i, amt: 100, unit: 'g', kcal: 300, p: 20, c: 30, f: 5 })) }));
      localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));   // the coach pills are greyed out without an AI key
      localStorage.setItem('ft.profile.v1', JSON.stringify({ ach: { v: 1, got: {}, seen: 0 } }));
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: o.lang || 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 } })); }, o);
    await p.goto(`http://localhost:${port}/?r=1`); await sleep(1200); return p; };
  const go = async (p, h, ms = 900) => { await p.evaluate(h => { location.hash = h; }, h); await sleep(ms); };
  const sel = (p, id) => p.evaluate(id => { const e = document.getElementById(id); return [e.selectionStart, e.selectionEnd, e.value.length]; }, id);
  const vis = (p, css) => p.evaluate(css => { const b = document.querySelector(css); if(!b) return null; const r = b.getBoundingClientRect(), cs = getComputedStyle(b); return cs.display !== 'none' && r.width >= 30 && r.height >= 30 ? [r.left, r.right, r.top, r.bottom] : false; }, css);

  let p = await open(390, 844); await go(p, '#today');
  // ---- #53 helper on a plain text field with a value
  await p.evaluate(() => { const i = document.createElement('input'); i.id = 'tcx'; i.type = 'text'; i.value = 'chicken breast'; i.style.cssText = 'position:fixed;top:60px;left:10px;width:300px;z-index:99999'; document.body.appendChild(i);
    const n = document.createElement('input'); n.id = 'tnum'; n.type = 'number'; n.value = '12.5'; n.style.cssText = 'position:fixed;top:110px;left:10px;width:200px;z-index:99999'; document.body.appendChild(n);
    const e = document.createElement('input'); e.id = 'tempty'; e.type = 'search'; e.style.cssText = 'position:fixed;top:160px;left:10px;width:200px;z-index:99999'; document.body.appendChild(e); });
  await p.evaluate(() => document.getElementById('tcx').focus()); await sleep(150);
  let c = await sel(p, 'tcx'); ok(c[0] === 14 && c[1] === 14, `#53 programmatic focus puts the caret after the last character (${c})`);
  await p.evaluate(() => { document.getElementById('tcx').blur(); document.getElementById('tcx').setSelectionRange(0, 0); });
  await p.mouse.click(15, 75); await sleep(250);
  c = await sel(p, 'tcx'); ok(c[0] === 14 && c[1] === 14, `#53 first tap on the LEFT edge of a filled box still lands the caret at the end (${c})`);
  await p.mouse.click(15, 75); await sleep(250);
  c = await sel(p, 'tcx'); ok(c[0] < 3, `#53 a second tap places the caret where the finger is (manual positioning kept, caret ${c[0]})`);
  await p.keyboard.type('X'); await sleep(100);
  ok(await p.evaluate(() => /^.{0,3}X/.test(document.getElementById('tcx').value) && document.getElementById('tcx').value.length === 15), '#53 typing inserts at the manual caret and does not jump it to the end');
  await p.evaluate(() => { const e = document.getElementById('tcx'); e.blur(); e.value = 'abc'; e.focus(); e.setSelectionRange(0, 3); document.dispatchEvent(new Event('x')); });
  await sleep(150); c = await sel(p, 'tcx'); ok(c[0] === 0 && c[1] === 3, '#53 a selection made on focus (select-all) is not overwritten');
  await p.evaluate(() => { const e = document.getElementById('tempty'); e.focus(); }); await sleep(100); c = await sel(p, 'tempty'); ok(c[0] === 0 && c[2] === 0, '#53 an empty box works (caret 0 of 0, no error)');
  await p.evaluate(() => document.getElementById('tnum').focus()); await sleep(100);
  ok(await p.evaluate(() => document.activeElement.id === 'tnum' && document.getElementById('tnum').value === '12.5'), '#53 number boxes focus normally and keep their value (browsers give no caret control there)');
  await p.evaluate(() => { for(const id of ['tcx', 'tnum', 'tempty']) document.getElementById(id).remove(); });
  // real field: Settings-free, the log search
  await p.evaluate(() => { openLogSearch(); }); await sleep(800);
  await p.evaluate(() => { const e = document.getElementById('lSearch'); e.value = 'rice and beans'; e.blur(); e.setSelectionRange(0, 0); e.focus(); }); await sleep(150);
  c = await sel(p, 'lSearch'); ok(c[0] === c[2] && c[2] === 14, `#53 real field (food-log search) opens with caret at the end (${c})`);

  // ---- #55 clear X on every search box
  const clearTest = async (name, openJs, id) => {
    await p.evaluate(openJs); await sleep(800);
    const css = `#${id}`; const sbox = `#${id} ~ .logfXb`;
    ok(await vis(p, sbox) === false, `#55 ${name}: no X while the box is empty`);
    await p.evaluate(id => { const e = document.getElementById(id); e.value = 'a very long search text that does not fit in the box at all, really'; e.dispatchEvent(new Event('input', { bubbles: true })); }, id); await sleep(200);
    const r = await vis(p, sbox), ib = await p.evaluate(id => { const e = document.getElementById(id), b = (e.closest('.lwsw') || e).getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom]; }, id);   // Log Food (Dec 2026): the box is the whole bar (.lwsw), the X sits in it after the field
    ok(!!r && r[1] <= ib[1] + 0.5 && r[0] >= ib[0] && r[2] >= ib[2] - 1 && r[3] <= ib[3] + 1, `#55 ${name}: X shows inside the right side of the box when there is text (≥30 px hit area)`);
    ok(await p.evaluate(sbox => { const b = document.querySelector(sbox); return !!b.getAttribute('aria-label'); }, sbox), `#55 ${name}: X has an accessible label`);
    ok(await p.evaluate(id => { const e = document.getElementById(id), x = e.parentNode.querySelector('.logfXb'); return parseFloat(getComputedStyle(e).paddingRight) >= 40 || (x && x.getBoundingClientRect().left >= e.getBoundingClientRect().right - .5); }, id), `#55 ${name}: text never runs under the X (right padding, or the X sits after the field)`);
    const h0 = await p.evaluate(() => location.hash), pr = await p.evaluate(() => { window.__in = 0; const e = document.getElementById(arguments[0]); return 0; }).catch(() => 0);
    await p.evaluate(id => { window.__in = 0; document.getElementById(id).addEventListener('input', () => window.__in++); }, id);
    const rr = await vis(p, sbox); await p.mouse.click((rr[0] + rr[1]) / 2, (rr[2] + rr[3]) / 2); await sleep(300);
    ok(await p.evaluate(id => document.getElementById(id).value === '', id), `#55 ${name}: one tap on the X clears the whole query`);
    ok(await p.evaluate(() => window.__in >= 1), `#55 ${name}: clearing fires the search again (results restored)`);
    ok(await p.evaluate(id => document.activeElement.id === id, id), `#55 ${name}: focus stays in the box`);
    ok(await p.evaluate(h => location.hash === h, h0), `#55 ${name}: the tap did not navigate`);
    ok(await vis(p, sbox) === false, `#55 ${name}: X hides again once empty`);
    await p.evaluate(() => { const o = document.querySelector('.overlay.open'); if(o) o.classList.remove('open'); }); };
  await clearTest('Food Log search', () => openLogSearch(), 'lSearch');
  await clearTest('Rank exercise picker search', () => openRankPick(), 'rkSearch');
  await clearTest('Stats search', () => openStatAll(), 'stAllSearch');
  await go(p, '#fridge', 1000);
  await clearTest('Fridge search', () => { const v = document.getElementById('fridgeView'); if(v) v.classList.remove('hide'); }, 'fSearch');
  // every search input in the page markup is wrapped (or has its own X)
  const bare = await p.evaluate(() => [...document.querySelectorAll('input[type=search]')].filter(i => !i.closest('.logfX') && !i.closest('.pksbox') && i.id !== 'sSearch').map(i => i.id || i.className));
  ok(bare.length === 0, '#55 every type="search" box has a clear X' + (bare.length ? ' — missing: ' + bare.join(', ') : ''));
  ok(await p.evaluate(() => !!document.getElementById('sSearchX') && !!document.getElementById('pkClr')), '#55 Settings search and Exercise picker keep their own X');
  await p.close();

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
