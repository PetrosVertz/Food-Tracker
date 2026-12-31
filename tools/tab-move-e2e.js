#!/usr/bin/env node
// Moving the bottom bar's tabs like iPhone apps (owner, 31 Dec 2026) in the real app with a real touch. Run: node tools/tab-move-e2e.js [--shots DIR]
// Hold = the tabs shake and the held one follows the finger 1:1; the others step aside; the order is kept after a restart; a short press only
// opens the tab; a tap outside ends it and does nothing else; a cancelled touch moves nothing; a broken saved list is repaired; Settings puts it back.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright'), si = process.argv.indexOf('--shots'), SHOTS = si > 0 ? process.argv[si + 1] : '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const base = () => `http://localhost:${srv.address().port}`, sleep = ms => new Promise(r => setTimeout(r, ms)), errs = [];
// as an iPhone: there the vibration is a click on a hidden switch (#hapL), which once ended the moving the moment it began (31 Dec 2026)
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
(async () => {
  const browser = await pw.chromium.launch();
  const open = async (ui = {}, o = {}) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: IPHONE, reducedMotion: o.calm ? 'reduce' : 'no-preference', deviceScaleFactor: SHOTS ? 2 : 1 });
    await ctx.route(u => !u.href.startsWith(base()), r => r.abort()); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(base() + '/'); await p.evaluate(ui => { localStorage.clear(); const d = new Date().toLocaleDateString('en-CA');
      localStorage.setItem('ft.log.v1', JSON.stringify({ [d]: [...Array(14)].map((_, i) => ({ id: 'l' + i, time: '12:00', kind: 'meal', name: 'Food ' + i, amt: 100, unit: 'g', kcal: 300, p: 20, c: 30, f: 5 })) }));
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, gymFirst: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: 'dark' }, stk: { intro: 1, intro0: 1 }, ...ui })); }, ui);
    await p.goto(base() + '/?r=1'); await sleep(1300); p.cdp = await ctx.newCDPSession(p); return p; };
  const touch = (p, type, x, y) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y }] });
  const at = (p, tab) => p.evaluate(t => { const r = document.querySelector(`#rail [data-tab="${t}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, tab);
  const st = p => p.evaluate(() => { const c = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }, on = document.querySelector('#rail .on');
    return { edit: $('rail').classList.contains('edit'), order: [...document.querySelectorAll('#rail [data-tab]')].map(b => b.dataset.tab).join(), seen: [...document.querySelectorAll('#rail [data-tab]')].sort((a, b) => c(a) - c(b)).map(b => b.dataset.tab).join(),
      saved: (JSON.parse(localStorage.getItem('ft.ui.v1')).tabs || []).join(), hash: location.hash, knob: Math.abs(c(document.querySelector('#rail .knob')) - c(on)), shake: getComputedStyle(document.querySelector('#rail button:not(.lift) .ri')).animationName,
      left: [...document.querySelectorAll('#rail>*')].filter(e => e.matches('button') && e.style.transform).length, sunk: document.body.classList.contains('pillsunk'), win: !!document.querySelector('.overlay.open') }; });
  const held = async p => { await p.waitForFunction(() => $('rail').classList.contains('edit'), null, { timeout: 8000 }).catch(() => {}); await sleep(150); };   // waits for the hold itself: a slow machine only takes longer
  const slide = async (p, a, b, n = 12) => { for(let i = 1; i <= n; i++){ await touch(p, 'touchMove', a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n); await sleep(16); } };

  let p = await open(), s = await st(p);
  ok(await p.evaluate(() => { const e = new Event('touchstart', { bubbles: true, cancelable: true }); e.touches = [{ clientX: 60, clientY: 788 }]; document.querySelector('#rail .ri').dispatchEvent(e); document.querySelector('#rail').dispatchEvent(new Event('touchcancel')); return e.defaultPrevented; }), 'the bar takes the touch, so the phone\'s own long press cannot cancel it'); ok(s.order === 'gym,today,food,profile' && !s.saved && s.hash === '#gym', 'before: ' + s.order);
  // a short press is still a tap; moving before the hold is up is nothing
  let a = await at(p, 'food'); await touch(p, 'touchStart', a.x, a.y); await sleep(1200); s = await st(p); ok(!s.edit, 'a short press does not start moving'); await touch(p, 'touchEnd'); await sleep(700);
  s = await st(p); ok(s.hash === '#food' && s.order === 'gym,today,food,profile', 'and it opens the tab as before');
  a = await at(p, 'gym'); await touch(p, 'touchStart', a.x, a.y); await slide(p, a, { x: a.x + 80, y: a.y }); await sleep(2200); s = await st(p); ok(!s.edit, 'sliding along the bar without holding does nothing'); await touch(p, 'touchEnd'); await sleep(400);
  await p.evaluate(() => { location.hash = '#gym'; }); await sleep(700);
  // hold Gym (the open tab), carry it over to the third place
  a = await at(p, 'gym'); let b = await at(p, 'food'); await touch(p, 'touchStart', a.x, a.y); await sleep(300); await touch(p, 'touchMove', a.x + 12, a.y + 9); await sleep(300); await touch(p, 'touchMove', a.x, a.y); await sleep(700);
  ok(await p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('#rail [data-tab="gym"] .ri')).transform).a > 1.05), 'the held icon grows, so the press is seen'); await held(p); s = await st(p); ok(s.edit && s.shake === 'railshake', 'holding makes the tabs shake, also when the thumb rolls a little (15 px)'); ok(await p.evaluate(() => Phone.isIOS === true), 'this runs as an iPhone');
  await slide(p, a, { x: b.x, y: b.y - 14 }); await sleep(420); let n = await at(p, 'gym'); s = await st(p);
  ok(Math.abs(n.x - b.x) < 1.5 && Math.abs(n.y - b.y + 14) < 1.5, `the held tab is right under the finger (${(n.x - b.x).toFixed(1)}, ${(n.y - b.y + 14).toFixed(1)} px off)`);
  ok(s.seen === 'today,food,gym,profile' && s.knob < 1.5, `the others stepped aside, the selected circle moved with its tab: ${s.seen}`);
  if(SHOTS){ fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, 'moving.png') }); }
  await touch(p, 'touchEnd'); await sleep(700); s = await st(p);
  ok(s.order === 'today,food,gym,profile' && s.saved === s.order && !s.left && s.knob < 1.5 && s.edit && s.hash === '#gym', `it lands there, is saved, no page opened, still shaking: ${s.order}`);
  // still shaking: another tab moves with no hold
  a = await at(p, 'profile'); b = await at(p, 'today'); await touch(p, 'touchStart', a.x, a.y); await slide(p, a, { x: b.x - 30, y: b.y }); await touch(p, 'touchEnd'); await sleep(700); s = await st(p);
  ok(s.order === 'profile,today,food,gym' && s.knob < 1.5, `another one moves at once, past the edge = first: ${s.order}`);
  // quick second pick-up while the first is still landing
  a = await at(p, 'profile'); b = await at(p, 'gym'); await touch(p, 'touchStart', a.x, a.y); await slide(p, a, b, 6); await touch(p, 'touchEnd'); await sleep(30);
  a = await at(p, 'food'); await touch(p, 'touchStart', a.x, a.y); await slide(p, a, { x: a.x - 88, y: a.y }, 6); await touch(p, 'touchEnd'); await sleep(700); s = await st(p);
  ok(s.order.split(',').sort().join() === 'food,gym,profile,today' && s.seen === s.order && s.saved === s.order && !s.left && s.knob < 1.5, `two fast moves in a row leave the bar tidy: ${s.order}`);
  // the phone takes the touch: nothing moves
  const was = s.order, [t0, , t2] = was.split(','); a = await at(p, t0); b = await at(p, t2); await touch(p, 'touchStart', a.x, a.y); await slide(p, a, b); await touch(p, 'touchCancel'); await sleep(700); s = await st(p); ok(s.order === was && s.seen === was && !s.left, 'a touch the phone takes away moves nothing');
  // a tap on a tab does nothing, they keep shaking
  a = await at(p, 'food'); await p.touchscreen.tap(a.x, a.y); await sleep(500); s = await st(p); ok(s.edit && s.hash === '#gym' && s.order === was, 'a tap on one of the 4 tabs opens nothing and they keep shaking');
  // a tap outside ends it, and does nothing else
  const tile = await p.evaluate(() => { const r = $('ghLib').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await p.touchscreen.tap(tile.x, tile.y); await sleep(500); s = await st(p); ok(!s.edit && s.hash === '#gym' && s.shake === 'none', 'a tap outside ends it and opens nothing');
  await p.touchscreen.tap(tile.x, tile.y); await sleep(700); s = await st(p); ok(s.hash !== '#gym', 'the next tap works as usual');
  a = await at(p, 'profile'); await p.touchscreen.tap(a.x, a.y); await sleep(700); s = await st(p); ok(s.hash === '#profile' && s.knob < 1.5, 'tabs open their own page after moving');
  // restart
  await p.goto(base() + '/?r=2'); await sleep(1300); s = await st(p); ok(s.order === was && s.hash === '#' + was.split(',')[0], `after a restart: ${s.order}, opens on ${s.hash}`);
  // Settings puts it back
  await p.evaluate(() => { document.querySelector('#sUse [data-v="both"]').click(); }); await sleep(400); s = await st(p); ok(s.order === 'today,gym,food,profile' && !s.saved, 'Settings › Tabs puts the usual order back');
  // the shrunk bar grows back and the tab stays under the finger
  await p.evaluate(() => { location.hash = '#today'; }); await sleep(800); await p.evaluate(() => { $('dScroll').scrollTop = 300; }); await sleep(700); s = await st(p); ok(s.sunk, 'setup: the bar is shrunk');
  a = await at(p, 'food'); await touch(p, 'touchStart', a.x, a.y); await held(p); await sleep(700); s = await st(p); n = await at(p, 'food'); ok(s.edit && !s.sunk && Math.abs(n.x - a.x) < 2 && Math.abs(n.y - a.y) < 2, `held on the shrunk bar: it grows back, the tab stays under the finger (${(n.x - a.x).toFixed(1)}, ${(n.y - a.y).toFixed(1)} px)`);
  await touch(p, 'touchEnd'); await sleep(600); await p.evaluate(() => { location.hash = '#gym'; }); await sleep(500); s = await st(p); ok(!s.edit && s.order === 'today,gym,food,profile', 'changing page ends it; not moved = nothing saved'); await p.context().close();
  p = await open({ tabs: ['food', 'kitchen', 'food', null] }); s = await st(p); ok(s.order === 'food,gym,today,profile' && s.hash === '#food', 'a broken saved order is repaired: ' + s.order); await p.context().close();
  p = await open({ lang: 'el', theme: { mode: 'light' } }, { calm: true }); a = await at(p, 'gym'); await touch(p, 'touchStart', a.x, a.y); await held(p); s = await st(p); ok(s.edit && s.shake === 'none', 'Reduce Motion: no shaking, dashed rings instead');
  if(SHOTS) await p.screenshot({ path: path.join(SHOTS, 'calm-light-el.png') });
  b = await at(p, 'today'); await slide(p, a, b); await touch(p, 'touchEnd'); await sleep(400); s = await st(p); ok(s.order === 'today,gym,food,profile', 'and tabs still move'); await p.context().close();
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL Error: the test stopped: ' + String(e && e.message || e).split('\n').slice(0, 8).join(' | ')); process.exit(1); });
