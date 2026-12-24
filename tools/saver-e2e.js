#!/usr/bin/env node
// iPhone Low Power Mode (owner 24 Dec 2026): the light look html.saver goes on when the phone caps frames at 30 a second and off again after.
// Run: node tools/saver-e2e.js [--shots DIR]   (exit 1 = a check failed). The cap is played by a slowed requestAnimationFrame, as an iPhone.
// It checks the switch and the look; how smooth it feels in Low Power Mode needs the real phone.
const fs = require('fs'), path = require('path'), http = require('http'), pw = require('playwright');
const root = path.join(__dirname, '..'), si = process.argv.indexOf('--shots'), shots = si > 0 ? process.argv[si + 1] : null;
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
(async () => {
  const b = await pw.chromium.launch(), errs = [];
  await Promise.all(['dark', 'light'].map(async mode => {
    const page = await b.newPage({ viewport: { width: 390, height: 844 }, userAgent: UA, hasTouch: true, isMobile: true }); page.on('pageerror', e => errs.push(e.message));
    // window.__gap: ms between frames the page is given (the steady clock of a capped or a free phone)
    await page.addInitScript(() => { window.__gap = 16.7; let q = [], id = 0, n = 0; window.requestAnimationFrame = f => { q.push([++id, f]); return id; };
      window.cancelAnimationFrame = i => { q = q.filter(x => x[0] !== i); };
      const tick = () => { n += window.__gap; const r = q; q = []; r.forEach(x => x[1](n)); setTimeout(tick, window.__gap); }; tick(); });
    const url = `http://localhost:${srv.address().port}/`; await page.goto(url);
    await page.evaluate(m => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: m } })); localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); }, mode);
    await page.goto(url + '?r=1'); await page.waitForTimeout(600); await page.evaluate(() => { location.hash = 'settings'; }); await page.waitForTimeout(3000);
    const on = () => page.evaluate(() => document.documentElement.classList.contains('saver'));
    const until = v => page.waitForFunction(v => document.documentElement.classList.contains('saver') === v, v, { timeout: 15000, polling: 100 }).catch(() => {});
    const blurs = () => page.evaluate(() => { let n = 0; document.querySelectorAll('body *').forEach(e => [null, '::before', '::after'].forEach(p => { const c = getComputedStyle(e, p); if((c.backdropFilter || 'none') !== 'none') n++; })); return n; });
    const shot = async n => { if(shots){ fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: path.join(shots, `${mode}-${n}.png`) }); } };
    const place = () => page.evaluate(() => [...document.querySelectorAll('.rail,section.page:not(.hide)>header,section.page:not(.hide) .card')].map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }).join('|'));
    ok(!(await on()), mode + ': normal power keeps the full look'); ok(await blurs() > 0, mode + ': frosted glass is there with normal power');
    const at = await place(); await shot('full');
    const verdicts = await page.evaluate(() => [saverRead(Array(14).fill(33.3)), saverRead(Array(14).fill(16.7)), saverRead(Array(14).fill(8.3)), saverRead([...Array(9).fill(50), ...Array(5).fill(17)]), saverRead([33])]);
    ok(JSON.stringify(verdicts) === '[true,false,false,false,null]', mode + ': 30 a second = held back; 60, 120 and a busy moment are not');
    await page.evaluate(() => { __gap = 33.3; }); await until(true);
    ok(await on(), mode + ': Low Power Mode turned on while the app is open: light look on'); ok(await blurs() === 0, mode + ': no live blur left anywhere');
    ok(await place() === at, mode + ': nothing on the page moved'); await shot('saver');
    await page.setViewportSize({ width: 390, height: 480 }); await page.waitForTimeout(300); await page.evaluate(() => { navScroller().scrollTop = 60; }); await page.waitForTimeout(700); await shot('saver-scrolled');
    const top = await page.evaluate(() => { const p = document.querySelector('section.page:not(.hide)'); return { s: p.classList.contains('scrolled'), bg: getComputedStyle(p, '::before').backgroundColor }; });
    ok(top.s && /0\.95\)?$/.test(top.bg), mode + ': the pinned top is nearly solid while scrolled (' + top.bg + ')');
    await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => { navScroller().scrollTop = 0; openExSet(); }); await page.waitForTimeout(900); await shot('saver-window');
    const win = await page.evaluate(() => getComputedStyle(document.querySelector('.overlay.open .sheet')).backgroundColor);
    ok(!/\/ 0?\./.test(win) && !/^rgba\(/.test(win), mode + ': a window is solid, readable without the blur (' + win + ')');
    await page.evaluate(() => { __gap = 16.7; }); await until(false);
    ok(!(await on()), mode + ': Low Power Mode off: the full look is back');
    await page.close();
  }));
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
