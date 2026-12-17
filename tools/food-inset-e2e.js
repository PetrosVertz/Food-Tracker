#!/usr/bin/env node
// Refinement Patch 25 (#37): the first Fill My Macros suggestion card and the first logged food card must start below the
// soft fade under the Logged Foods title (not inside it). Real app, Playwright. Run: node tools/food-inset-e2e.js
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (w, h, n, light) => { const p = await browser.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:${port}/`);
    await p.evaluate(([n, light]) => { localStorage.clear(); const d = new Date().toLocaleDateString('en-CA');
      localStorage.setItem('ft.log.v1', JSON.stringify({ [d]: [...Array(n)].map((_, i) => ({ id: 'l' + i, time: '12:00', kind: 'meal', name: 'Food ' + i, amt: 100, unit: 'g', kcal: 300, p: 20, c: 30, f: 10 })) }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ ach: { v: 1, got: {}, seen: 0 } }));
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: light ? 'light' : 'dark' }, stk: { intro: 1 } })); }, [n, light]);
    await p.goto(`http://localhost:${port}/?r=1#today`); await sleep(1200); return p; };
  // distance from the top of the scroller to its first card, minus the soft-fade length read from the real mask
  const m = p => p.evaluate(() => { const s = document.getElementById('dScroll'), c = s.querySelector('#planShow .card, #dLog .card'), cs = getComputedStyle(s);
    const mk = (cs.webkitMaskImage || cs.maskImage || ''), fade = parseFloat((mk.match(/#000\s+([\d.]+)px/) || mk.match(/rgb\(0, 0, 0\)\s+([\d.]+)px/) || [])[1] || 0);
    return { gap: c ? c.getBoundingClientRect().top - s.getBoundingClientRect().top : -1, fade, pinned: document.getElementById('pgToday').classList.contains('pinned'), scrollable: s.scrollHeight > s.clientHeight, pt: cs.paddingTop }; });
  for(const [w, h] of [[390, 844], [320, 568]]) for(const light of [false, true]){
    const tag = `${w}${light ? ' light' : ''}`;
    // confirmed log list
    let p = await open(w, h, 12, light); let r = await m(p);
    if(!r.pinned){ console.log(`ok   ${tag}: short screen, list is not pinned (no fade, no scroller): nothing to inset`); await p.close(); continue; }
    ok(r.pinned && r.fade > 0, `${tag}: list is pinned under the title and the fade is read from the real CSS (${r.fade}px)`);
    ok(r.gap >= r.fade, `${tag}: first logged card starts below the fade (gap ${r.gap.toFixed(1)} ≥ ${r.fade})`);
    ok(r.gap <= r.fade + 8, `${tag}: and not with excessive blank space (gap ${r.gap.toFixed(1)})`);
    // suggestion list (Fill My Macros) above the logged cards
    await p.evaluate(() => { plans[curDay] = { meals: [{ items: [{ name: 'Banana', grams: 120 }, { name: 'Apple', grams: 150 }] }] }; renderPlan(); }); await sleep(300);
    r = await m(p); const sug = await p.evaluate(() => !!document.querySelector('#planShow .card.sugg'));
    ok(sug, `${tag}: suggestion cards are shown`);
    ok(r.gap >= r.fade && r.gap <= r.fade + 8, `${tag}: first suggestion card starts below the fade (gap ${r.gap.toFixed(1)})`);
    // scrolled: content still passes under the fade, nothing cut at the bottom
    const sc = await p.evaluate(async () => { const s = document.getElementById('dScroll'); s.scrollTop = s.scrollHeight; await new Promise(r => setTimeout(r, 700)); s.scrollTop = s.scrollHeight; await new Promise(r => setTimeout(r, 100));
      const cs = [...s.querySelectorAll('#dLog .card')], last = cs[cs.length - 1], bar = document.querySelector('.rail').getBoundingClientRect().top;
      return { bottomGap: bar - last.getBoundingClientRect().bottom, top: s.scrollTop }; });
    // owner rule 17 Dec (#9): the end of the list sits just above the (shrunk) bar, not far above it
    ok(sc.top > 0 && sc.bottomGap >= 6 && sc.bottomGap <= 24, `${tag}: scrolled to the end, the last card sits just above the bottom bar (${sc.bottomGap.toFixed(0)}px)`);
    await p.close();
    // empty state
    p = await open(w, h, 0, light); const e = await p.evaluate(() => ({ cards: document.querySelectorAll('#dScroll .card').length, err: !!document.querySelector('#dScroll') }));
    ok(e.err && e.cards === 0, `${tag}: empty state still renders with no cards`); await p.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.join('|'));
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
