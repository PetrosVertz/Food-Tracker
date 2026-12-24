#!/usr/bin/env node
// Low Power Mode (owner 24 Dec 2026): the look stays the same, so the app must not waste work. Run: node tools/idle-cost-e2e.js   (exit 1 = a check failed)
// Counts style updates, not milliseconds, so a busy machine gives the same answer: with a coach message waiting (robot hopping, dot rippling) a page at rest
// is not redrawn every frame; shrinking the bottom bar does not restyle the whole page; the drifting background holds still only while something scrolls.
const fs = require('fs'), path = require('path'), http = require('http'), pw = require('playwright');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
(async () => {
  const b = await pw.chromium.launch(), page = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), errs = []; page.on('pageerror', e => errs.push(e.message));
  const c = await page.context().newCDPSession(page); await c.send('Performance.enable'); const url = `http://localhost:${srv.address().port}/`;
  const recalcs = async () => (await c.send('Performance.getMetrics')).metrics.find(m => m.name === 'RecalcStyleCount').value;
  await page.goto(url); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() })); localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); });
  await page.goto(url + '?r=1'); await page.waitForTimeout(6000);
  for(const h of ['gym', 'gym-lib']){ await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(1800);
    const pill = await page.evaluate(() => { const p = document.getElementById('cp-gym'); p.classList.add('new'); return p.offsetWidth > 0 && getComputedStyle(p.querySelector('svg.robot')).animationName; });
    ok(pill === 'rmHop', `${h}: a coach message waits, the robot hops (${pill})`); await page.waitForTimeout(900);
    const a = await recalcs(); await page.waitForTimeout(2000); const n = Math.round((await recalcs() - a) / 2); ok(n <= 15, `${h}: at rest the page is updated ${n} times a second (was 60, want 15 or fewer)`); }
  const ev = []; c.on('Tracing.dataCollected', e => ev.push(...e.value)); await c.send('Tracing.start', { categories: 'devtools.timeline', transferMode: 'ReportEvents' });
  await page.evaluate(() => { document.body.classList.add('pillsunk'); document.body.offsetHeight; }); await page.waitForTimeout(500);
  const done = new Promise(r => c.once('Tracing.tracingComplete', r)); await c.send('Tracing.end'); await done;
  const big = Math.max(...ev.filter(e => e.name === 'UpdateLayoutTree').map(e => e.args.elementCount)), all = await page.evaluate(() => document.querySelectorAll('section.page:not(.hide) *').length);
  ok(big <= 250, `the bar shrinks: at most ${big} elements restyled at once (was 800 to 1500; the page has ${all})`);
  const pad = () => page.evaluate(() => { const p = navScroller(), r = document.documentElement.style; return [parseFloat(getComputedStyle(p).paddingBottom), parseFloat(r.getPropertyValue('--clr-sunk')), parseFloat(r.getPropertyValue('--clr-full'))]; });
  let p = await pad(); ok(p[0] === p[1], `bar shrunk: the page's bottom space follows (${p[0]} px)`);
  await page.evaluate(() => document.body.classList.remove('pillsunk')); await page.waitForTimeout(1100); p = await pad(); ok(p[0] === p[2], `bar full: and comes back (${p[0]} px)`);
  const drift = () => page.evaluate(() => { const s = document.querySelector('#bgfx>span'); return s ? getComputedStyle(s).animationPlayState : null; });
  ok(await drift() === 'running', 'the background drifts at rest'); await page.evaluate(() => navScroller().dispatchEvent(new Event('scroll'))); ok(await drift() === 'paused', 'it holds still while something scrolls');
  await page.waitForTimeout(500); ok(await drift() === 'running', 'and drifts on right after');
  ok(!errs.length, 'no page errors ' + errs.join(' | ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
