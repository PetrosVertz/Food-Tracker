#!/usr/bin/env node
// Refinement Patch 01 (#35, #56, #57): bottom bar, collapsed state and action pills in the real app (Playwright). Run: node tools/nav-e2e.js   (exit 1 = a check failed)
// #35  the collapsed bar / sunk pills are cleared by route() itself (also with no hashchange) and a page never inherits the old list offset; repeated fast tab switches
// #56  the Food Library home re-decides "fits / scrolls" when its content grows later: its last tile (My Fridge) never ends up behind the bottom bar with no way to scroll to it
// #57  Create + Gym Coach pills never wider than the bottom bar (320–600 px, English + Greek, dark + light): no overlap, no clip, 44 px tall, full accessible name on Create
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
  const state = p => p.evaluate(() => { const r = document.getElementById('rail').getBoundingClientRect(), ds = document.getElementById('dScroll');
    return { h: location.hash, sunk: document.body.classList.contains('pillsunk'), railW: Math.round(r.width), railTop: Math.round(r.top), ds: ds ? ds.scrollTop : 0 }; });

  // ---- #35
  let p = await open(390, 844); await go(p, '#today');
  await p.evaluate(() => { document.getElementById('dScroll').scrollTop = 300; }); await sleep(600);
  let s = await state(p); ok(s.sunk && s.railW < 300, `#35 setup: scrolling the food log collapses the bar (${s.railW} px wide) and sinks the pills`);
  for(const gap of [0, 60, 150]){
    await go(p, '#today'); await p.evaluate(() => { document.getElementById('dScroll').scrollTop = 300; }); await sleep(600);
    for(const t of ['gym', 'food', 'profile', 'today', 'gym']){ await p.click(`#rail [data-tab=${t}]`); await sleep(gap); } await sleep(1000);
    s = await state(p); ok(s.h === '#gym' && !s.sunk && s.railW === 358 && s.railTop === 756, `#35 five taps ${gap} ms apart from the collapsed bar: Gym with the full bar (${s.railW} px, top ${s.railTop}), pills not sunk`); }
  await go(p, '#today'); await p.evaluate(() => { document.getElementById('dScroll').scrollTop = 300; }); await sleep(600);
  await p.evaluate(() => { history.replaceState(null, '', '#gym'); route(); }); await sleep(900);   // no hashchange at all
  s = await state(p); ok(s.h === '#gym' && !s.sunk && s.railW === 358, 'route() without a hashchange also clears the collapsed bar');
  await go(p, '#today'); s = await state(p); ok(!s.sunk && s.ds === 0, `coming back to Today: list at the top (${s.ds}) and the pills up, matching each other`);
  await p.close();

  // ---- #56
  for(const [w, h] of [[390, 844], [390, 700], [360, 640], [320, 568]]){
    p = await open(w, h); await go(p, '#today'); await go(p, '#store', 1100);
    await p.evaluate(() => { document.documentElement.style.fontSize = '19px'; document.querySelectorAll('#fBento > *').forEach(e => { e.style.minHeight = (e.getBoundingClientRect().height + 34) + 'px'; }); }); await sleep(600);   // content grows later, no resize
    const m = await p.evaluate(() => { const pg = document.getElementById('pgFoods'), g = document.getElementById('fBento'), rail = document.getElementById('rail').getBoundingClientRect();
      pg.scrollTo({ top: 99999, behavior: 'instant' }); const kids = [...g.children].filter(e => e.getClientRects().length), low = Math.max(...kids.map(e => e.getBoundingClientRect().bottom));
      return { free: pg.classList.contains('bentofree'), st: pg.scrollTop, low: Math.round(low), railTop: Math.round(rail.top) }; });
    ok(!m.free && m.st === 0, `#56 ${w}×${h}: after the Food Library tiles grow, the page stays locked (1 Dec owner: it never unlocks; scrollTop ${m.st})`);
    await p.close(); }

  // ---- #57
  for(const lang of ['en', 'el']) for(const [w, h] of [[320, 568], [360, 640], [375, 667], [390, 844], [430, 932], [600, 900]]) for(const light of [false, true]) if(!light || w === 320 || w === 390){   // dark at every width, light at the smallest and the usual
    p = await open(w, h, { lang, light }); await go(p, '#gym-lib', 1300);
    const m = await p.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), h: Math.round(r.height) }; };
      const f = document.getElementById('fab'), c = document.querySelector('.coachpill:not(.hide):not(.pillghost)'), rail = R(document.getElementById('rail'));
      return { f: R(f), c: c && R(c), rail, aria: f.getAttribute('aria-label'), txt: f.textContent.trim(), clip: f.scrollWidth > f.clientWidth + 1 || (c && c.scrollWidth > c.clientWidth + 1) }; });
    ok(m.c && m.f.l >= m.rail.l - 1 && m.c.r <= m.rail.r + 1 && m.c.l >= m.f.r && !m.clip && m.f.h >= 44 && m.c.h >= 44 && !!m.aria && m.txt.length < 14,
      `#57 ${lang} ${w}×${h} ${light ? 'light' : 'dark'}: "${m.txt}" [${m.f.l}-${m.f.r}] + coach [${m.c && m.c.l}-${m.c && m.c.r}] inside the bar [${m.rail.l}-${m.rail.r}], no overlap / clip`);
    await p.close(); }
  p = await open(390, 844); await go(p, '#gym-lib', 1300); await p.evaluate(() => document.querySelector('.coachpill:not(.hide)').click()); await sleep(800);
  ok(await p.evaluate(() => document.getElementById('ovCoach').classList.contains('open')), '#57 the Gym Coach pill still opens the coach'); await p.close();
  p = await open(390, 844); await go(p, '#gym-lib', 1300); await p.evaluate(() => document.getElementById('fab').click()); await sleep(600);
  ok(await p.evaluate(() => location.hash !== '#gym-lib' || !!document.querySelector('.overlay.open')), '#57 the "+ Create" button still starts creating a workout'); await p.close();

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
