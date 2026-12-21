#!/usr/bin/env node
// Tools wheel + page swipe (owner bug, Dec 2026): a press-and-slide on the card's tools wheel also started the page swipe on the same finger, one of the
// two lost the finger's release and the workout stayed stuck on one exercise. With real touch events: every way of using the wheel (tap open + tap outside,
// Escape, tap centre, slide to a slice and let go, slide and let go elsewhere) must leave a swipe up / down turning exactly one exercise.
// Run: node tools/wheel-swipe-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, S = id => ({ id, type: 'N', w: '', r: '', done: false });
(async () => {
  const browser = await pw.chromium.launch(), ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${port}/`);
  await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.active', JSON.stringify(a)); },
    { id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date().toISOString(), clock0: Date.now() - 6e5, name: 'Pull', prs: [], exercises: ['bench', 'seated_row', 'lat_pulldown'].map((exId, i) => ({ exId, reps: '8', rest: 90, sets: [S('a' + i), S('b' + i)] })) });
  await p.goto(`http://localhost:${port}/?r=1`); await sleep(500); await p.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await sleep(900);
  const cdp = await ctx.newCDPSession(p), pt = (x, y) => [{ x, y, id: 1 }];
  const touch = async (pts, hold = 0) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(...pts[0]) }); await sleep(hold || 16);
    for(const q of pts.slice(1)){ await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(...q) }); await sleep(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const line = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, s) => [a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n]);
  const cur = () => p.evaluate(() => +($('sesBody').dataset.cur || 0));
  const card = () => p.evaluate(() => { const c = document.querySelector(`#sesBody .exc[data-x="${$('sesBody').dataset.cur || 0}"]`).getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; });
  const btn = () => p.evaluate(() => { const c = document.querySelector(`#sesBody .exc[data-x="${$('sesBody').dataset.cur || 0}"] [data-wheel]`).getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; });
  const slice = k => p.evaluate(k => { const a = -Math.PI / 2 + WHEEL_KEYS.indexOf(k) * 2 * Math.PI / 7; return [WHEEL.cx + Math.cos(a) * 115 * WHEEL.k, WHEEL.cy + Math.sin(a) * 115 * WHEEL.k]; }, k);
  const closeWins = () => p.evaluate(() => document.querySelectorAll('.overlay.open').forEach(o => { if(o.id !== 'ovSession') close(o.id); }));
  const swipes = async label => { await sleep(500); const c = await card(), c0 = await cur(); await touch(line([c[0], c[1] + 80], [c[0], c[1] - 220])); await sleep(900); const c1 = await cur();
    await touch(line([c[0], c[1] - 100], [c[0], c[1] + 200])); await sleep(900); const c2 = await cur();
    ok(c1 === c0 + 1 && c2 === c0, `${label}: a swipe up turns to the next exercise and a swipe down comes back (${c0} -> ${c1} -> ${c2})`); };
  await swipes('fresh');
  let b = await btn(); await touch([b]); await sleep(500); await touch([[20, 120]]); await swipes('tap the wheel open, tap outside');
  b = await btn(); await touch([b]); await sleep(500); await p.keyboard.press('Escape'); await swipes('tap the wheel open, Escape');
  b = await btn(); await touch([b]); await sleep(500); const cc = await p.evaluate(() => [WHEEL.cx, WHEEL.cy]); await touch([cc]); await swipes('tap the wheel open, tap the centre');
  b = await btn(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(...b) }); await sleep(120); const f = await slice('form');
  for(const q of line(b, f, 10).slice(1)){ await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(...q) }); await sleep(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(700);
  ok(await p.evaluate(() => document.getElementById('ovDemo').classList.contains('open')), 'press, slide to Form, let go: Form opens'); await closeWins(); await swipes('after sliding to Form and closing it');
  b = await btn(); await touch(line(b, [b[0] - 40, b[1] + 330], 14), 120); await sleep(600); await closeWins(); await swipes('press, slide, let go anywhere');
  // owner 21 Dec 2026 (video): a tap on the tip turns the page with the swipe's own motion (no browser scroll); on the last card it opens the menu the same way,
  // Back lands the last card where it rests and it stays; a hidden card's wheel button never opens the wheel; no text selection outside typing boxes
  await closeWins(); await p.evaluate(() => showCard(document.querySelector('#sesBody>.exc'), false)); await sleep(700);
  const tipAt = await p.evaluate(() => { const r = $('sesTip').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  const watch = () => p.evaluate(() => { window.__F = []; const t0 = performance.now(), cs = [...document.querySelectorAll('#sesBody>.exc')];
    const f = () => { __F.push({ st: $('sesBody').scrollTop, an: cs.reduce((n, c) => n + c.getAnimations().length, 0) }); if(performance.now() - t0 < 900) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  let t0 = await cur(); await watch(); await touch([tipAt]); await sleep(1100); let F = await p.evaluate(() => __F);
  ok(await cur() === t0 + 1, `tap on Swipe For Next: the next exercise (${t0} -> ${await cur()})`);
  ok(F.filter(f => f.an > 0).length >= 5 && new Set(F.filter(f => f.an > 0).map(f => f.st)).size === 1, 'tap on Swipe For Next: the page-turn spring moves the cards (page not scrolled while it moves)');
  await touch([tipAt]); await sleep(1100);
  const last = await p.evaluate(() => document.querySelectorAll('#sesBody>.exc').length - 1); ok(await cur() === last, 'second tap: on the last exercise');
  ok(await p.evaluate(() => $('sesTip').querySelector('span').dataset.t) === 'swipeAdd', 'the tip now says Swipe To Add Exercise');
  await touch([tipAt]); await sleep(300);
  ok(await p.evaluate(() => document.querySelector('#sesBody>.exc:last-of-type').getAnimations().length > 0 || /translate/.test(document.querySelector('#sesBody>.exc:last-of-type').style.transform)), 'tap on Swipe To Add: the last card rides up');
  await sleep(1000); ok(await p.evaluate(() => $('ovExPick').classList.contains('open')), 'tap on Swipe To Add: the exercise menu opens');
  const bk = await p.evaluate(() => { const r = $('pkBar').querySelector('.sback').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await touch([bk]); await sleep(1100);
  const land1 = await p.evaluate(() => [$('sesBody').scrollTop, document.querySelector('#sesBody>.exc:last-of-type').getBoundingClientRect().top, $('sesBody').classList.contains('ride')]); await sleep(700);
  const land2 = await p.evaluate(() => [$('sesBody').scrollTop, document.querySelector('#sesBody>.exc:last-of-type').getBoundingClientRect().top]);
  ok(!land1[2] && await cur() === last && Math.abs(land1[0] - land2[0]) < 1 && Math.abs(land1[1] - land2[1]) < 1, `Back from the menu: the last card lands and stays (${land1.slice(0, 2)} -> ${land2})`);
  await p.evaluate(() => showCard(document.querySelector('#sesBody>.exc'), false)); await sleep(700);
  const ghost = await p.evaluate(() => { const b = document.querySelector('#sesBody>.exc.after [data-wheel]'); if(!b) return 'none';
    b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, isPrimary: true, pointerType: 'touch', pointerId: 9 })); b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const w = !!WHEEL; if(w) wheelClose(); return w; });
  ok(ghost === false, `the next card's wheel button (hidden) never opens the wheel (${ghost})`);
  const sel = await p.evaluate(() => { const i = document.createElement('input'); document.body.appendChild(i); const r = [getComputedStyle($('sesTip').querySelector('span')).userSelect, getComputedStyle(document.body).userSelect, getComputedStyle(i).userSelect]; i.remove(); return r; });
  ok(sel[0] === 'none' && sel[1] === 'none' && sel[2] !== 'none', `no press-and-hold text selection outside typing boxes (tip ${sel[0]}, page ${sel[1]}, input ${sel[2]})`);
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(1); });
