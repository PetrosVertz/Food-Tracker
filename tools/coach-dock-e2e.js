#!/usr/bin/env node
// Refinement Patch 05 (#1, #2, #3): Food Coach bubble docking in the real app (Playwright). Run: node tools/coach-dock-e2e.js   (exit 1 = a check failed)
// #1  with the bottom bar collapsed (body.pillsunk) a bubble let go on its pill's slot docks: the pill ends up visible above the bar, the bubble is gone, nothing duplicated
// #3  while dragging with the bar collapsed an outline of the real pill shows above the bar (never behind it); it is gone after the drop / a cancelled drag
// #2  the Food Coach bubble is hidden on every Food Library page and comes back on Today with its chat kept; the Gym Coach bubble is not touched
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
      localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ ach: { v: 1, got: {}, seen: 0 } }));
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: o.lang || 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 } })); }, o);
    await p.goto(`http://localhost:${port}/?r=1`); await sleep(1200); return p; };
  const go = async (p, h, ms = 900) => { await p.evaluate(h => { location.hash = h; }, h); await sleep(ms); };
  const collapse = async p => { await p.evaluate(() => { document.getElementById('dScroll').scrollTop = 300; }); await sleep(700); };
  const bubble = (p, id = 'chef') => p.evaluate(id => { const b = document.getElementById('cb-' + id); if(!b) return null; const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, op: +cs.opacity, pe: cs.pointerEvents, away: b.classList.contains('away') }; }, id);
  const world = p => p.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
    const g = document.querySelector('.cghost'), pill = document.getElementById('cp-chef'), rail = document.getElementById('rail'), f = document.getElementById('fab');
    return { sunk: document.body.classList.contains('pillsunk'), ghost: g && { ...R(g), op: +getComputedStyle(g).opacity }, ghosts: document.querySelectorAll('.cghost').length,
      pill: pill && !pill.classList.contains('hide') ? { ...R(pill), op: +getComputedStyle(pill).opacity } : null, bubbles: document.querySelectorAll('#cb-chef, .coachbub').length, railTop: R(rail).t, fabTop: f.offsetTop, fabVis: !f.classList.contains('hide') }; });
  const dragTo = async (p, to, hold) => { const b = await bubble(p); await p.mouse.move(b.x, b.y); await p.mouse.down(); await p.mouse.move(b.x - 6, b.y - 14, { steps: 3 }); await p.mouse.move(to.x, to.y, { steps: 14 }); await sleep(350);
    if(hold) return; await p.mouse.up(); };

  // ---- #1 / #3: collapsed bar, drag onto the pill's slot
  for(const [w, h] of [[390, 844], [360, 700]]) {
    let p = await open(w, h); await go(p, '#today');
    await p.evaluate(() => Coach.minimize('chef')); await sleep(600);   // the pill becomes a bubble
    let wd = await world(p); ok(wd.bubbles === 1 && !wd.pill, `${w}×${h} setup: Food Coach is a bubble, its pill stepped aside`);
    // un-collapsed baseline: where the pill's slot is (the ghost while the bar is up)
    await collapse(p); wd = await world(p); ok(wd.sunk, `${w}×${h} setup: the bar is collapsed (pills sunk)`);
    const b0 = await bubble(p); await p.mouse.move(b0.x, b0.y); await p.mouse.down(); await p.mouse.move(b0.x - 10, b0.y - 30, { steps: 4 }); await sleep(300);
    wd = await world(p);
    ok(wd.ghost && wd.ghosts === 1, `#3 ${w}×${h}: an outline of the pill shows as soon as the bubble is dragged with the bar collapsed`);
    ok(wd.ghost && wd.ghost.op > .3, `#3 ${w}×${h}: the outline is visible (opacity ${wd.ghost && wd.ghost.op.toFixed(2)})`);
    ok(wd.ghost && wd.ghost.b <= wd.railTop, `#3 ${w}×${h}: the outline sits above the bar (bottom ${wd.ghost && Math.round(wd.ghost.b)} ≤ bar top ${Math.round(wd.railTop)})`);
    const gc = wd.ghost && { x: (wd.ghost.l + wd.ghost.r) / 2, y: (wd.ghost.t + wd.ghost.b) / 2 };
    await p.mouse.move(gc.x, gc.y, { steps: 14 }); await sleep(350);
    wd = await world(p); ok(await p.evaluate(() => document.querySelector('.cghost').classList.contains('hot')), `#3 ${w}×${h}: it lights up when the bubble is close enough to let go`);
    await p.mouse.up(); await sleep(1200); wd = await world(p);
    ok(!wd.sunk, `#1 ${w}×${h}: docking brings the pill row up (no manual expand needed)`);
    ok(wd.pill && wd.pill.op > .95 && wd.pill.b <= wd.railTop, `#1 ${w}×${h}: the pill is visible above the bar (bottom ${wd.pill && Math.round(wd.pill.b)} ≤ ${Math.round(wd.railTop)})`);
    ok(wd.bubbles === 0 && wd.ghosts === 0, `#1 ${w}×${h}: bubble and outline are gone, nothing duplicated`);
    await p.click('#cp-chef'); await sleep(900); ok(await p.evaluate(() => document.getElementById('ovCoach').classList.contains('open')), `#1 ${w}×${h}: the docked pill is tappable and opens the coach`);
    await p.evaluate(() => Coach.minimize()); await sleep(900); await p.close(); }

  // ---- item 21 (owner, 8 Dec 2026): the drop area is the rectangle from the pill next to it down to the bottom (pills + nav bar): let go low over the nav bar, left of the ghost
  { const p = await open(390, 844); await go(p, '#today'); await p.evaluate(() => Coach.minimize('chef')); await sleep(600);
    const f = await p.evaluate(() => { const r = document.getElementById('fab').getBoundingClientRect(); return { x: r.left + 6, y: innerHeight - 12 }; });
    await dragTo(p, f, true); ok(await p.evaluate(() => { const g = document.querySelector('.cghost'); return !!g && g.classList.contains('hot'); }), 'item 21: over the nav bar under the next pill, the outline lights up');
    await p.mouse.up(); await sleep(1200); const wd = await world(p);
    ok(wd.pill && wd.bubbles === 0, 'item 21: let go there and the bubble snaps into its pill');
    await p.close(); }
  // ---- #3: cancelled drag + drop elsewhere: outline gone, bubble stays reachable above the bar
  { const p = await open(390, 844); await go(p, '#today'); await p.evaluate(() => Coach.minimize('chef')); await sleep(600); await collapse(p);
    await dragTo(p, { x: 200, y: 250 }, true); ok((await world(p)).ghosts === 1, '#3 outline shown while dragging far from the slot'); await p.mouse.up(); await sleep(1000);
    let wd = await world(p); ok(wd.ghosts === 0 && wd.bubbles === 1, '#3 dropped elsewhere: outline gone, bubble still there');
    const b = await bubble(p); ok(b && b.y < wd.railTop && b.pe !== 'none', `#1 the bubble rests above the bar (y ${Math.round(b.y)} < ${Math.round(wd.railTop)}) and is tappable`);
    // pointercancel mid-drag
    const b1 = await bubble(p); await p.mouse.move(b1.x, b1.y); await p.mouse.down(); await p.mouse.move(b1.x, b1.y - 80, { steps: 5 }); await sleep(250);
    await p.evaluate(() => { const el = document.getElementById('cb-chef'); el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true, isPrimary: true })); }); await sleep(600);
    await p.mouse.up(); await sleep(500); wd = await world(p); ok(wd.ghosts === 0, '#3 a cancelled drag leaves no outline behind'); await p.close(); }

  // ---- #3 not collapsed: the existing outline still works
  { const p = await open(390, 844); await go(p, '#today'); await p.evaluate(() => Coach.minimize('chef')); await sleep(600);
    const b0 = await bubble(p); await p.mouse.move(b0.x, b0.y); await p.mouse.down(); await p.mouse.move(b0.x - 10, b0.y - 20, { steps: 4 });
    const g = await p.evaluate(() => { const r = document.getElementById('fab').getBoundingClientRect(); return { x: r.right + 50, y: r.top + r.height / 2 }; });
    await p.mouse.move(g.x, g.y, { steps: 14 }); await sleep(400); ok(await p.evaluate(() => !!document.querySelector('.cghost.hot')), 'bar up: the outline still lights near the slot'); await p.mouse.up(); await sleep(1200);
    const wd = await world(p); ok(wd.pill && wd.bubbles === 0, 'bar up: docking still works'); await p.close(); }

  // ---- #2: Food Library
  { const p = await open(390, 844); await go(p, '#today'); await p.evaluate(() => { Coach.minimize('chef'); Coach.minimize('gym'); }); await sleep(600);
    await p.evaluate(() => { Coach.open('chef'); }); await sleep(700); await p.evaluate(() => Coach.minimize()); await sleep(700);
    const msgs = () => p.evaluate(() => document.getElementById('coachList').children.length);
    let b = await bubble(p); ok(b && b.op === 1 && !b.away, '#2 Today: the Food Coach bubble shows');
    for(const h of ['#food', '#store', '#meals', '#mymeals', '#supps', '#fridge', '#groc']){ await go(p, h, 700); b = await bubble(p);
      ok(b && (b.away || b.op === 0) && b.pe === 'none', `#2 ${h}: Food Coach bubble hidden and not touchable`); }
    await go(p, '#today', 800); b = await bubble(p); ok(b && b.op === 1 && !b.away && b.pe !== 'none', '#2 back on Today: the bubble is back');
    await go(p, '#gym', 800); b = await bubble(p, 'gym'); ok(b && b.op === 1 && !b.away, '#2 Gym: the Gym Coach bubble still shows');
    await go(p, '#food', 700); b = await bubble(p, 'gym'); ok(b && b.away, '#2 Food Library: no Gym Coach bubble (as before)');
    await go(p, '#today', 800); await p.evaluate(() => document.getElementById('cb-chef').click()); await sleep(900);
    ok(await p.evaluate(() => document.getElementById('ovCoach').classList.contains('open') && document.getElementById('coachList').children.length > 0), '#2 the conversation is still there after visiting the library');
    await p.close(); }

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
