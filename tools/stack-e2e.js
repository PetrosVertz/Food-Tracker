#!/usr/bin/env node
// Two windows at once (owner, Dec 2026; docs/popup-redesign/RULES.md rule 14) in the real app (Playwright). Run: node tools/stack-e2e.js
// Slide Inside (a deeper window opened from a pop-up slides in inside one glass frame, Back slides it out), Step Back (a separate window: the one behind
// shrinks and darkens, one dark layer), both follow a finger pull, closing both at once, closing the window under a deeper page, Reduce Motion, no errors.
const path = require('path'), fs = require('fs'), http = require('http');
const root = path.resolve(__dirname, '..');
let pass = 0, fails = 0;
const must = (c, m) => { if(c){ pass++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } };
function serve(){ const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  return new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); }); }
async function page(browser, port, o = {}){
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: o.still ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if(m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() })); });
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500); return p; }
// what the test reads about a window: open, classes, its sheet's transform / glass, its dim
const st = (p, id) => p.evaluate(id => { const o = document.getElementById(id), sh = o.querySelector(':scope>.sheet'), cs = getComputedStyle(sh), m = new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform);
  return { open: o.classList.contains('open'), shown: getComputedStyle(o).display !== 'none', cls: o.className, tx: m.m41, ty: m.m42, sc: m.a, vis: cs.visibility, bg: cs.backgroundColor,
    scrim: +getComputedStyle(o, '::before').opacity, ghost: !!document.querySelector('.popghost'), dim: sh._dim ? +getComputedStyle(sh._dim).opacity : 0 }; }, id);
const P = 'ovSaveTpl', C = 'ovTplName';
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch(e) { console.log('skip: no Playwright'); process.exit(process.argv.includes('--strict') ? 1 : 0); }
  const srv = await serve(), port = srv.address().port, browser = await chromium.launch();
  try {
    let p = await page(browser, port);
    // 1. Slide Inside
    await p.evaluate(P => open(P), P); await p.waitForTimeout(600);
    await p.evaluate(C => open(C), C); await p.waitForTimeout(150);
    let a = await st(p, P), b = await st(p, C);
    must(a.ghost && a.tx < -20 && b.tx > 20 && b.tx < 390, `Slide Inside: mid-way the first page leaves to the left (${a.tx | 0} px) and the deeper page comes from the right (${b.tx | 0} px) inside one glass frame`);
    must(b.scrim === 0 && a.scrim > 0.5, 'Slide Inside: one dark layer (the deeper window adds none)');
    await p.waitForTimeout(500); a = await st(p, P); b = await st(p, C);
    must(!a.ghost && a.vis === 'hidden' && Math.abs(b.tx) < 1 && Math.abs(b.ty) < 1 && !/rgba\(0, 0, 0, 0\)/.test(b.bg), 'Slide Inside: at the end the deeper page sits in place with its glass, the first page hidden under it (no glass on glass)');
    // 2. Back slides out
    await p.evaluate(() => goBack()); await p.waitForTimeout(120); a = await st(p, P); b = await st(p, C);
    must(a.vis === 'visible' && a.tx < -5 && b.tx > 5 && b.shown, `Back: the deeper page slides out to the right (${b.tx | 0} px) as the first slides back in (${a.tx | 0} px)`);
    await p.waitForTimeout(400); a = await st(p, P); b = await st(p, C);
    must(a.open && Math.abs(a.tx) < 1 && a.vis === 'visible' && !b.shown && !a.ghost, 'Back: the first window is back, whole, and the deeper one is gone');
    // 3. Step Back for a question
    await p.evaluate(() => { ask('Delete Workout?', () => {}); }); await p.waitForTimeout(600); a = await st(p, P); const q = await st(p, 'ovAsk');
    must(Math.abs(a.sc - .93) < .01 && a.ty < 0 && a.dim > .9 && /stepback/.test(a.cls), `Step Back: the window behind shrinks to ${a.sc.toFixed(2)}, moves up and darkens`);
    must(q.scrim === 0 && a.scrim > .5, 'Step Back: one dark layer only');
    // 4. pull the question down: the window behind follows the finger, then it closes
    const box = await p.evaluate(() => { const r = document.querySelector('#ovAsk .pop-hd').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const H = await p.evaluate(() => document.querySelector('#ovAsk>.sheet').offsetHeight);
    await p.mouse.move(box.x, box.y); await p.mouse.down(); for(let i = 1; i <= 10; i++){ await p.mouse.move(box.x, box.y + i * H * .05); await p.waitForTimeout(16); }
    a = await st(p, P); must(a.sc > .95 && a.sc < .995, `Pull: halfway down, the window behind has grown to ${a.sc.toFixed(3)} with the finger`);
    await p.mouse.up(); await p.waitForTimeout(700); a = await st(p, P);
    must(!(await st(p, 'ovAsk')).open && Math.abs(a.sc - 1) < .001 && a.dim < .05 && a.open, 'Pull: the question closes and the window behind is whole again');
    // 5. pull a deeper page down: the whole window goes
    await p.evaluate(C => open(C), C); await p.waitForTimeout(600);
    const bx = await p.evaluate(C => { const r = document.querySelector('#' + C + ' .pop-hd').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, C);
    await p.mouse.move(bx.x, bx.y); await p.mouse.down(); for(let i = 1; i <= 8; i++){ await p.mouse.move(bx.x, bx.y + i * 60); await p.waitForTimeout(16); }
    a = await st(p, P); must(a.scrim < .5, `Pull a deeper page: the dim lightens with the finger (${a.scrim.toFixed(2)})`);
    await p.mouse.up(); await p.waitForTimeout(600);
    must(!(await st(p, P)).open && !(await st(p, C)).open && !(await st(p, P)).shown, 'Pull a deeper page: the page and its window both close');
    // 6. Save: both closed in the same moment
    await p.evaluate(P => open(P), P); await p.waitForTimeout(600); await p.evaluate(C => open(C), C); await p.waitForTimeout(600);
    await p.evaluate(([P, C]) => { close(C); close(P); }, [P, C]); await p.waitForTimeout(500);
    a = await st(p, P); b = await st(p, C); must(!a.shown && !b.shown && !a.ghost && !/deephide|deep\b/.test(a.cls + b.cls), 'Closing both at once: both leave, nothing left behind');
    // 7. the window under a deeper page closes by itself: the page stays as a window of its own
    await p.evaluate(P => open(P), P); await p.waitForTimeout(600); await p.evaluate(C => open(C), C); await p.waitForTimeout(600);
    await p.evaluate(P => close(P), P); await p.waitForTimeout(500); b = await st(p, C);
    must(b.open && b.shown && !/\bdeep\b/.test(b.cls) && b.scrim > .5, 'Window under a deeper page closed: the page stays, with its own dim');
    await p.evaluate(C => close(C), C); await p.waitForTimeout(400);
    // 8. frames while sliding inside (printed)
    await p.evaluate(P => open(P), P); await p.waitForTimeout(600);
    const fr = await p.evaluate(C => new Promise(res => { const t = []; let last = performance.now(); const tick = n => { t.push(n - last); last = n; if(t.length < 30) requestAnimationFrame(tick); else res(t); }; open(C); requestAnimationFrame(tick); }), C);
    const worst = Math.max(...fr.slice(1)); console.log(`note  Slide Inside frames: worst ${worst.toFixed(1)} ms, average ${(fr.slice(1).reduce((x, y) => x + y, 0) / (fr.length - 1)).toFixed(1)} ms`);
    must(!p.errs.length, 'no page errors' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));
    await p.context().close();
    // 9. Reduce Motion: no slide, straight to the end
    p = await page(browser, port, { still: true });
    await p.evaluate(P => open(P), P); await p.waitForTimeout(100); await p.evaluate(C => open(C), C); await p.waitForTimeout(50);
    a = await st(p, P); b = await st(p, C); must(a.vis === 'hidden' && !a.ghost && Math.abs(b.tx) < 1, 'Reduce Motion: the deeper page is there at once, no slide');
    await p.evaluate(() => goBack()); await p.waitForTimeout(50); a = await st(p, P); b = await st(p, C);
    must(a.vis === 'visible' && !b.shown, 'Reduce Motion: Back is instant too');
    must(!p.errs.length, 'Reduce Motion: no page errors' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));
  } catch(e) { fails++; console.log('FAIL  ' + (e && e.stack || e)); }
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : `All checks passed (${pass})`);
  process.exit(fails ? 1 : 0);
})();
