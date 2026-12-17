// Patch 21 (#60/#61): Saved + Past Workouts are always open; scrolling collapses nav/pills like My Food Log.
// Dec 2026 (owner): no inner 3-row windows any more: every row is on the page and the whole page scrolls.
// Run: node tools/lib-sections-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const tp = i => ({ id: 't' + i, name: 'Template ' + i + ' with a rather long title to test fit', type: 'push', exercises: [{ exId: 'bench', sets: 3, reps: '8', rest: 90 }] });
const ses = i => ({ id: 's' + i, date: day(i + 1), start: day(i + 1) + 'T10:00:00.000Z', end: day(i + 1) + 'T11:00:00.000Z', mins: 60, name: 'Past ' + i, type: 'push', prs: [], kcal: 200, vol: 100, exercises: [{ exId: 'bench', reps: '8', rest: 90, sets: [{ id: 'a' + i, type: 'N', w: '60', r: '8', done: true }] }] });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: 360, height: 700 }, colorScheme: 'dark', hasTouch: true });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  const setup = async (nt, ns) => {
    await page.evaluate(([a]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.sessions', JSON.stringify(a)); }, [Array.from({ length: ns }, (_, i) => ses(i))]);
    await page.goto(`http://localhost:${port}/?r=${Math.random()}#gym-lib`, { waitUntil: 'load' }); await page.waitForTimeout(1200);
    await page.evaluate(n => { tpls.length = 0; for(let i = 0; i < n; i++) tpls.push({ id: 't' + i, name: 'Template ' + i + ' with a rather long title to test fit', type: 'push', exercises: [{ exId: 'bench', sets: 3, reps: '8', rest: 90 }] }); saveG('tpl'); renderAll(); }, nt);
    await page.evaluate(() => { location.hash = '#gym-lib'; }); await page.waitForTimeout(500);
  };
  const info = k => page.evaluate(k => { const s = document.querySelector(`[data-libscroll="${k}"]`); return { rows: s.querySelectorAll('.card').length, h: s.clientHeight, sh: s.scrollHeight, more: s.scrollHeight > s.clientHeight + 1, bottom: s.getBoundingClientRect().bottom, count: s.parentNode.querySelector('.fn').textContent }; }, k);
  for(const [nt, ns] of [[0, 0], [1, 1], [3, 3], [10, 10]]){
    await setup(nt, ns); const a = await info('saved'), b = await info('past');
    ok(a.rows === nt && a.count === String(nt) && b.rows === ns && b.count === String(ns), `${nt}/${ns}: both sections open with all rows and counts`);
    ok(await page.evaluate(() => !document.querySelector('#gTplV [data-fold]')), `${nt}/${ns}: no fold buttons`);
    ok(!a.more && !b.more, `${nt}/${ns}: no list scrolls on its own: every row is on the page (${a.h}/${a.sh}, ${b.h}/${b.sh})`);
  }
  await page.evaluate(() => document.getElementById('pgGym').scrollTo({ top: 99999, behavior: 'instant' })); await page.waitForTimeout(600);
  ok(await page.evaluate(() => { const p = document.querySelector('[data-libscroll="past"]').getBoundingClientRect(), r = document.querySelector('.rail'); return p.bottom <= r.getBoundingClientRect().top + 2; }), 'page scrolled to the end: the last past workout ends above the nav bar');
  await page.evaluate(() => document.getElementById('pgGym').scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(500);
  // long list: touch-style scroll, collapse, every record reachable, pills return at top
  await setup(10, 10);
  await page.evaluate(() => document.getElementById('pgGym').scrollTo({ top: 120, behavior: 'instant' })); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.body.classList.contains('pillsunk')), 'scrolling the page down collapses nav + pills');
  await page.evaluate(() => document.getElementById('pgGym').scrollTo({ top: 99999, behavior: 'instant' })); await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const c = document.querySelector('.card[data-ses="s9"]'), r = document.querySelector('.rail').getBoundingClientRect(); return c && c.getBoundingClientRect().bottom <= r.top + 2 && !!document.querySelector('.card[data-tp="t9"]'); }), 'one page scroll reaches the last saved and past records, above the nav bar');
  await page.evaluate(() => document.getElementById('pgGym').scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !document.body.classList.contains('pillsunk')), 'back at the top: pills return');
  await page.evaluate(() => document.getElementById('pgGym').scrollTo({ top: 80, behavior: 'instant' })); await page.waitForTimeout(300);
  await page.evaluate(() => { location.hash = '#gym-week'; }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !document.body.classList.contains('pillsunk')), 'leaving the library restores nav + pills');
  await page.evaluate(() => { location.hash = '#gym-lib'; }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !!document.querySelector('[data-libscroll="past"]') && !!document.querySelector('[data-libscroll="saved"]')), 'coming back: both sections open');
  // row actions + fit at 320
  await page.setViewportSize({ width: 320, height: 640 }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const c = document.querySelector('.card[data-tp="t0"]'), q = c.querySelector('.tpqr').getBoundingClientRect(), b = c.querySelector('.svname').getBoundingClientRect(), r = c.getBoundingClientRect(); return q.right <= r.right && q.width >= 44 && b.right <= q.left && document.documentElement.scrollWidth <= innerWidth; }), 'long title: QR stays inside the row, no horizontal overflow at 320 px');
  await page.evaluate(() => document.querySelector('.card[data-ses="s0"]').click()); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.getElementById('ovSummary').classList.contains('show') || !!document.querySelector('#ovSummary.open,#ovSummary.on')), 'past row still opens its summary');
  ok(errs.length === 0, 'no page errors ' + errs.join('|'));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
