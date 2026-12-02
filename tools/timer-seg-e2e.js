#!/usr/bin/env node
// Seven-segment timer face (Patch 14, note #15), real app. Run: node tools/timer-seg-e2e.js [--shots DIR]   (exit 1 = a check failed)
// Checks: workout clock and rest timer drawn as seven-segment SVG (dark + light); text value kept for screen readers; the clock ticks;
// the rest timer counts down and the last 10 s turn it rest-blue; long durations (1:05:09) fit; 320 px wide; reduced motion; no page errors.
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const root = path.join(__dirname, '..'), shots = arg('--shots');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const set = (i, done) => ({ id: 's' + i, type: 'N', w: String(60 + i * 2.5), r: '8', done: !!done, ...(done ? { at: Date.now() - 1e4 } : {}) });
const workout = ms => ({ id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date(Date.now() - ms).toISOString(), clock0: Date.now() - ms, name: 'Push', type: 'push', prs: [],
  exercises: [{ exId: 'bench', reps: '8', rest: 90, t0: Date.now() - 5e5, sets: [set(0, 1), set(1, 1), set(2)] }] });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async o => {
    const page = await browser.newPage({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: shots ? 2 : 1, colorScheme: o.theme, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    page.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await page.evaluate(([a, theme]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: theme } }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.active', JSON.stringify(a)); }, [workout(o.ms), o.theme]);
    await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(400);
    await page.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await page.waitForTimeout(700);
    return page; };
  const info = p => p.evaluate(() => { const c = document.getElementById('sesClock'), r = document.getElementById('restTxt2'), q = (e, s) => e ? e.querySelectorAll(s).length : -1;
    const fill = (e, s) => e && e.querySelector(s) ? getComputedStyle(e.querySelector(s)).fill : '', box = e => e ? e.getBoundingClientRect() : null, dock = document.querySelector('.sesdock').getBoundingClientRect();
    return { cl: c && c.getAttribute('aria-label'), cLit: q(c, '.sgo'), cFaint: q(c, '.sgf'), cDig: q(c, 'polygon') / 7, cColons: q(c, 'rect'), rDig: q(r, 'polygon') / 7, cFill: fill(c, '.sgo'), cTxt: c && c.textContent, rl: r && r.getAttribute('aria-label'), rLit: q(r, '.sgo'), rFill: fill(r, '.sgo'), rLast: r && r.classList.contains('last'),
      rRad: r ? parseFloat(getComputedStyle(r).borderTopLeftRadius) : -1, rH: r ? r.getBoundingClientRect().height : 0, cBox: box(c) && { l: box(c).left, r: box(c).right, h: box(c).height }, dock: { l: dock.left, r: dock.right }, sw: document.documentElement.scrollWidth, cw: innerWidth }; });
  const shot = async (p, n) => { if(shots) { fs.mkdirSync(shots, { recursive: true }); await p.screenshot({ path: path.join(shots, n + '.png') }); } };
  for(const theme of ['dark', 'light']) {
    const p = await open({ w: 390, h: 844, theme, ms: 8 * 60 * 1000 + 8000 });
    let i = await info(p);
    ok(/^8:\d\d$/.test(i.cl) && i.cLit > 0 && i.cFaint > 0 && i.cTxt === '', `${theme}: workout clock is seven-segment SVG (label ${i.cl}, ${i.cLit} lit, ${i.cFaint} faint), no raw text`);
    ok(theme === 'light' ? /0, 0, 0/.test(i.cFill) : !/0, 0, 0\)$/.test(i.cFill) && i.cFill !== '', `${theme}: lit colour ${i.cFill} (${theme === 'light' ? 'black' : 'theme accent'})`);
    ok(i.cDig === 4 && i.cColons === 2, `${theme}: single-digit minutes show a leading 0 (${i.cl} drawn with ${i.cDig} digits)`);
    await p.waitForTimeout(2300); const j = await info(p); ok(j.cl !== i.cl, `${theme}: clock ticks (${i.cl} → ${j.cl})`);
    await p.click('#sesBody>.exc .setrow[data-s="2"] [data-w]'); await p.fill('#sesBody>.exc .setrow[data-s="2"] [data-w]', '70'); await p.fill('#sesBody>.exc .setrow[data-s="2"] [data-r]', '8');
    await p.click('#sesBody>.exc .setrow[data-s="2"] [data-ok]'); await p.waitForTimeout(700);
    i = await info(p); ok(i.rDig === 4, `${theme}: rest timer also has a leading 0 (${i.rl} drawn with ${i.rDig} digits)`);
    ok(i.rRad < i.rH / 2 - 4, `${theme}: rest timer box is a rounded rectangle, not a pill (radius ${i.rRad}px, height ${i.rH}px)`);
    ok(await p.evaluate(() => [...document.querySelectorAll('.segbox svg')].every(v => { const c = getComputedStyle(v); return c.display === 'block' && parseFloat(c.borderTopLeftRadius) === 0 && c.backgroundColor === 'rgba(0, 0, 0, 0)'; })), `${theme}: timer digits do not pick up the sliding-pill control style (no pill background / rounding)`);
    ok(!!i.rl && i.rLit > 0 && i.rl.length >= 3, `${theme}: rest timer is seven-segment (${i.rl})`);
    await p.waitForTimeout(2200); const k = await info(p); ok(k.rl !== i.rl, `${theme}: rest timer counts down (${i.rl} → ${k.rl})`);
    await p.evaluate(() => { REST.end = Date.now() + 4500; }); await p.waitForTimeout(700); const l = await info(p);
    ok(l.rLast && l.rFill === k.rFill && /^rgb\(/.test(l.rFill), `${theme}: the rest countdown is the hourglass blue the whole time (owner H2.5), the last 10 s pulse (${k.rFill} → ${l.rFill})`);
    ok(i.cBox.l >= i.dock.l && i.cBox.r <= i.dock.r && i.sw <= i.cw, `${theme}: clock inside its card, no sideways scroll`);
    await shot(p, 'timer_' + theme); await p.close(); }
  { const p = await open({ w: 320, h: 568, theme: 'dark', ms: 3600e3 + 5 * 60e3 + 9e3 }); const i = await info(p);
    ok(i.cl === '1:05:09' || /^1:05:\d\d$/.test(i.cl), `320 px: long duration ${i.cl}`); ok(i.cBox.l >= i.dock.l && i.cBox.r <= i.dock.r && i.sw <= i.cw, '320 px: 1:05:09 fits inside the card, not clipped'); ok(i.cDig === 6, `320 px: hours drawn as 01:05:09 (${i.cDig} digits)`); await shot(p, 'timer_long'); await p.close(); }
  { const p = await open({ w: 390, h: 844, theme: 'dark', ms: 5e5, reduce: true }); await p.click('#sesBody>.exc .setrow[data-s="2"] [data-w]'); await p.fill('#sesBody>.exc .setrow[data-s="2"] [data-w]', '70'); await p.fill('#sesBody>.exc .setrow[data-s="2"] [data-r]', '8'); await p.click('#sesBody>.exc .setrow[data-s="2"] [data-ok]');
    await p.waitForTimeout(500); await p.evaluate(() => { REST.end = Date.now() + 4500; }); await p.waitForTimeout(600);
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('restTxt2')).animationName === 'none'), 'reduced motion: the last-seconds pulse is off'); await p.close(); }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
