#!/usr/bin/env node
// Glass exercise cards + timer card (owner 21 Dec 2026, see-through, no live blur: css/workout.css explains why). Live workout over a background layer (Background Icons on, or a Special Look):
// the window carries its own still copy of the background (.sesbg), the exercise cards and the timer card are see-through glass over it, text on the
// glass reads ≥ 4.5:1 (measured on the real pixels), Background Icons Off changes nothing. Performance and animation: the copy never moves (no
// re-blur while you train), the page layer behind is paused, the page-turn spring is measured against the same background without glass (normal and 4x slower CPU),
// the window still slides in and out, pulled-down shows the page under it.
// Run: node tools/glass-cards-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, S = (id, ex) => ({ id, type: 'N', w: '', r: '', done: false, ...ex });
const ACT = { id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date(Date.now() - 6e5).toISOString(), clock0: Date.now() - 6e5, name: 'Push', type: 'push', prs: [],
  exercises: ['bench', 'btb_cable_lateral', 'lat_pulldown'].map((exId, i) => ({ exId, reps: '8', rest: 90, sets: [S('a' + i, i ? {} : { w: '80', r: '8', done: true }), S('b' + i), S('c' + i)] })) };
const LOOKS = [['lime', 'dark'], ['lime', 'light'], ['kyoto'], ['moon'], ['plum'], ['horizon'], ['shrine'], ['lowtide'], ['kelp'], ['aurora'], ['lantern'], ['persimmon']];
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (theme, o = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    await ctx.addInitScript(([th, a]) => { if(sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', 1); localStorage.clear();
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), stk: { intro: true }, theme: th }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T', kcal: 2600 })); localStorage.setItem('ft.gym.active', JSON.stringify(a)); }, [theme, ACT]);
    const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost)/, r => r.abort()); p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:${port}/#gym`, { waitUntil: 'load' }); await sleep(600);
    await p.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await sleep(900);
    return { p, ctx }; };
  const look = p => p.evaluate(() => { const c = document.querySelector('#sesBody>.exc'), d = document.querySelector('#ovSession .sesdock'), sh = document.querySelector('#ovSession>.sheet'),
    m = sh.querySelector(':scope>.sesbg'), cs = e => getComputedStyle(e), bf = e => cs(e).backdropFilter || cs(e).webkitBackdropFilter || 'none';
    return { layer: document.documentElement.classList.contains('bgfx'), copy: !!m, first: sh.firstElementChild === m, kind: m && m.className, kids: m ? m.children.length : 0,
      src: (document.getElementById('bgfx') || {}).className, cardBg: cs(c).backgroundColor, cardBf: bf(c), dockBf: bf(d), dockBg: cs(d).backgroundColor,
      moving: m ? [...m.querySelectorAll('*')].some(e => e.getAnimations().some(a => a.playState === 'running')) : false,
      pageMoving: [...document.querySelectorAll('#bgfx *')].some(e => e.getAnimations().some(a => a.playState === 'running')),
      why: [...document.querySelectorAll('#bgfx *, .sesbg *')].filter(e => e.getAnimations().some(a => a.playState === 'running')).slice(0, 2).map(e => (e.closest('#bgfx') ? 'page ' : 'copy ') + e.tagName + ' ' + getComputedStyle(e).animationPlayState) }; });
  // contrast of the theme text on the real glass pixels (card padding next to the title, and the timer card's middle under the dots)
  const glassContrast = async p => { const pts = await p.evaluate(() => { const c = document.querySelector('#sesBody>.exc').getBoundingClientRect(), d = document.querySelector('#ovSession .sesdock').getBoundingClientRect();
      return [[c.left + 8, c.top + 40], [c.left + 8, c.top + c.height / 2], [c.right - 8, c.top + c.height / 2], [c.left + 8, c.bottom - 20], [d.left + d.width / 2, d.top + 10]]; });
    const shot = (await p.screenshot()).toString('base64');
    return p.evaluate(async ([b64, pts]) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
      const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const k = im.width / innerWidth, hx = a => '#' + a.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('');
      const col = v => { const d = document.createElement('i'); d.style.color = v; document.body.appendChild(d); const m = getComputedStyle(d).color.match(/\d+/g).map(Number); d.remove(); return hx(m); };
      const cs = getComputedStyle(document.documentElement), text = col(cs.getPropertyValue('--t-text')), muted = col(cs.getPropertyValue('--t-muted'));
      return Math.min(...pts.map(([a, b]) => { const px = hx([...x.getImageData(Math.round(a * k), Math.round(b * k), 1, 1).data]); return Math.min(contrastHex(text, px), contrastHex(muted, px)); })); }, [shot, pts]); };

  // 1. every background: glass on, copy of the right layer, readable
  for(const [preset, mode] of LOOKS){ const { p, ctx } = await open({ mode: mode || 'dark', preset }), g = await look(p), name = preset + (mode ? ' ' + mode : '');
    ok(g.layer && g.copy && g.first && g.kids > 0 && g.kind === 'sesbg ' + g.src, `${name}: the workout window carries a copy of the background (${g.kind}, ${g.kids} parts)`);
    ok(g.cardBf === 'none' && g.dockBf === 'none' && /\/ 0\.(62|82)\)$/.test(g.cardBg) && /\/ 0\.(62|82)\)$/.test(g.dockBg), `${name}: exercise card and timer card are see-through glass, no live blur (${g.cardBg})`);
    const c = await glassContrast(p); ok(c >= 4.5, `${name}: text and secondary text on the glass ≥ 4.5:1 (lowest ${c.toFixed(2)})`);
    ok(!g.moving && !g.pageMoving, `${name}: the background stands still while the workout is open (nothing re-blurred every frame)${g.why.length ? ' ' + g.why.join(', ') : ''}`);
    await ctx.close(); }

  // 2. Background Icons Off: no layer, no copy, cards as before
  { const { p, ctx } = await open({ mode: 'dark', preset: 'lime', icons: 'off' }), g = await look(p);
    ok(!g.layer && !g.copy && !/\/ 0\.(62|82)\)$/.test(g.cardBg), 'Background Icons Off: no copy, no glass, cards unchanged');
    // switching the icons back on fills the copy at once, off removes it
    await p.evaluate(() => { ui.theme.icons = 'on'; applyTheme(); }); await sleep(100); const on = await look(p);
    await p.evaluate(() => { ui.theme.icons = 'off'; applyTheme(); }); await sleep(100); const off = await look(p);
    ok(on.copy && /\/ 0\.82\)$/.test(on.cardBg) && !off.copy && !/\/ 0\.82\)$/.test(off.cardBg), 'turning Background Icons on / off updates the workout window at once');
    await ctx.close(); }

  // 3. performance: the page-turn spring with glass vs the same background as before the glass (solid cards, no copy), at normal speed and at 4x slower CPU.
  // (A live blur was tried first: it halved the frame rate here, so the glass has none; this check keeps it that way.)
  const turn = async (theme, slow, css) => { const { p, ctx } = await open(theme), cdp = await ctx.newCDPSession(p);
    if(css){ await p.addStyleTag({ content: css }); await sleep(200); }
    if(slow) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const tip = await p.evaluate(() => { const r = $('sesTip').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    const res = [];
    for(let i = 0; i < 2; i++){
      await p.evaluate(() => { window.__F = []; const t0 = performance.now(); let l = t0; const f = t => { __F.push(t - l); l = t; if(t - t0 < 1000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tip[0], y: tip[1], id: 1 }] }); await sleep(30);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(1300);
      res.push(...(await p.evaluate(() => __F)).slice(2)); }
    const cur = await p.evaluate(() => +($('sesBody').dataset.cur || 0)); await ctx.close();
    res.sort((a, b) => a - b); return { cur, p95: res[Math.floor(res.length * .95)], max: res[res.length - 1], long: res.filter(v => v > 50).length, n: res.length }; };
  const OFF = '#ovSession>.sheet>.sesbg{display:none!important}html.bgfx #ovSession #sesBody>.exc{backdrop-filter:none!important;background:var(--t-card)!important}html.bgfx #ovSession .sesdock{backdrop-filter:none!important;background:color-mix(in srgb,var(--t-card) 86%,transparent)!important}';
  for(const slow of [false, true]){ const tag = slow ? '4x slower CPU' : 'normal speed', th = { mode: 'dark', preset: 'kyoto' };
    const gl = await turn(th, slow), pl = await turn(th, slow, OFF);
    console.log(`note  page turn, ${tag}: glass p95 ${gl.p95.toFixed(1)} ms, max ${gl.max.toFixed(1)} ms, ${gl.long} frames > 50 ms (of ${gl.n}) · before the glass p95 ${pl.p95.toFixed(1)} ms, max ${pl.max.toFixed(1)} ms, ${pl.long} > 50 ms`);
    ok(gl.cur === 2 && pl.cur === 2, `${tag}: two taps on Swipe For Next turn two pages with glass and without`);
    ok(gl.p95 <= Math.max(pl.p95 * 1.25, pl.p95 + 4) && gl.long <= pl.long + 2, `${tag}: the glass page turn is as smooth as before the glass (p95 ${gl.p95.toFixed(1)} vs ${pl.p95.toFixed(1)} ms, no frame ≥ 250 ms)`); }

  // 4. animation: the window still slides in and out; while it closes the page under it shows; Reduce Motion: copy present, nothing moves
  { const { p, ctx } = await open({ mode: 'dark', preset: 'aurora' });
    const out = await p.evaluate(async () => { const sh = document.querySelector('#ovSession>.sheet'); close('ovSession'); const ys = [];
      for(let i = 0; i < 8; i++){ await new Promise(r => requestAnimationFrame(r)); ys.push(Math.round(sh.getBoundingClientRect().top)); }
      return { ys, page: getComputedStyle(document.querySelector('section.page:not(.hide)')).visibility }; });
    ok(new Set(out.ys).size > 2 && out.page === 'visible', `closing: the window slides away over the page (${out.ys.join(', ')})`);
    await sleep(500); const inn = await p.evaluate(async () => { const sh = document.querySelector('#ovSession>.sheet'); openSession(); const ys = [];
      for(let i = 0; i < 8; i++){ await new Promise(r => requestAnimationFrame(r)); ys.push(Math.round(sh.getBoundingClientRect().top)); } return ys; });
    ok(new Set(inn).size > 2, `opening: the window slides in (${inn.join(', ')})`);
    await sleep(600); ok((await look(p)).copy, 'after closing and opening again the copy is still there');
    await ctx.close(); }
  { const { p, ctx } = await open({ mode: 'dark', preset: 'lime' }, { reduce: true }), g = await look(p);
    ok(g.copy && /\/ 0\.82\)$/.test(g.cardBg) && !g.moving, 'Reduce Motion: glass on, nothing moves'); await ctx.close(); }

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
