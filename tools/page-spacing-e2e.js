#!/usr/bin/env node
// Owner rule 17 Dec (page spacing, docs/architecture/page-spacing.md): every full page keeps 12 px under its pinned top and 12 px above the bottom bar.
// Run: node tools/page-spacing-e2e.js   (exit 1 = a check failed)
// Plays the iPhone Home Screen app (the reported height is 44 px shorter than the real screen, as on the owner's phone) at 375 × 812 and checks, on every
// full page: the tab pills are the same height on every section (52 px); at rest the first card starts 12 px under the pills (or the title row);
// scrolled a little, the band under the pills is solid for 12 px; the page's bottom space equals the bar's height + 12 px, bar full and shrunk.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const W = 375, H = 812, SHORT = 44, GAP = 12;
const day = n => new Date(Date.now() - n * 864e5);
let sid = 0; const S = (w, r) => ({ id: 's' + (++sid), type: 'N', w: String(w), r: String(r), done: true, at: 1 });
const L = []; for(let i = 0; i < 14; i++) L.push({ id: 'w' + i, date: day(60 - i * 4).toISOString().slice(0, 10), start: day(60 - i * 4).toISOString(), end: day(60 - i * 4).toISOString(), mins: 50, name: 'Push', type: 'push', prs: [], vol: 1000,
  exercises: [{ exId: 'bench', sets: [S(60 + i, 8), S(60 + i, 8)] }, { exId: 'incline_bench', sets: [S(40 + i, 8)] }, { exId: 'pec_deck', sets: [S(30 + i, 10)] }, { exId: 'dips', sets: [S('', 10 + i)] }] });
const PAGES = ['#gym-prog', '#gym-rec', '#gym-week', '#gym-lib', '#foods', '#supps', '#profile', '#settings'];

(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: W, height: H - SHORT }, deviceScaleFactor: 1 });
  page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(h => { Object.defineProperty(navigator, 'standalone', { get: () => true }); Object.defineProperty(screen, 'height', { get: () => h }); }, H);
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(l => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.sessions', JSON.stringify(l)); }, L);
  await page.goto(`http://localhost:${port}/?r=1`); await page.waitForTimeout(700);
  await page.setViewportSize({ width: W, height: H });   // the real screen; the app still sizes itself from the short reported height + screen.height
  const carH = {};
  for(const h of PAGES){
    await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(900); await page.evaluate(() => { navScroller().scrollTop = 0; }); await page.waitForTimeout(900);
    const r = await page.evaluate(() => { const pg = document.querySelector('section.page:not(.hide)'), sc = navScroller(), hd = pg.querySelector(':scope>header'), car = pg.querySelector(':scope>.pcar:not(.hide)');
      const pin = [...pg.querySelectorAll('.wpadv')].filter(e => e.offsetHeight && getComputedStyle(e).position === 'sticky');   // the Week Planner's Advanced switch is pinned too
      const top = Math.max((car || hd).getBoundingClientRect().bottom, ...pin.map(e => e.getBoundingClientRect().bottom));
      const kids = [...sc.children].filter(e => e !== hd && e !== car && e.offsetHeight && !e.classList.contains('hide') && getComputedStyle(e).position !== 'sticky')
        .flatMap(e => pin.some(p => e.contains(p)) ? [...e.children].filter(c => !pin.includes(c) && c.offsetHeight) : [e]);
      return { car: car ? Math.round(car.getBoundingClientRect().height) : null, gap: Math.round(Math.min(...kids.map(k => k.getBoundingClientRect().top)) - top) }; });
    if(r.car) carH[h] = r.car;
    ok(r.gap === GAP, `${h}: at rest the first card starts ${r.gap} px under the pinned top (want ${GAP})`);
    if(r.car){   // scrolled: the page colour covers the first 12 px under the pills (sampled from a screenshot)
      await page.evaluate(() => { navScroller().scrollTop = 30; }); await page.waitForTimeout(400);
      const y = await page.evaluate(() => Math.max(...[...document.querySelectorAll('section.page:not(.hide)>.pcar, section.page:not(.hide) .wpadv')].filter(e => e.offsetHeight).map(e => e.getBoundingClientRect().bottom)));
      const shot = await page.screenshot({ clip: { x: 0, y: Math.round(y) + 1, width: W, height: GAP - 2 } });
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const png = await page.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let mx = 0, mn = 765; for(let i = 0; i < d.length; i += 4){ const s = d[i] + d[i + 1] + d[i + 2]; mx = Math.max(mx, s); mn = Math.min(mn, s); } return { mx, mn }; }, shot.toString('base64'));
      ok(png.mx - png.mn < 40, `${h}: scrolled, the ${GAP} px under the pills are one even band (brightness spread ${png.mx - png.mn}, page ${bg})`);
      await page.evaluate(() => { navScroller().scrollTop = 0; });
    }
    for(const sunk of [false, true]){
      await page.evaluate(s => document.body.classList.toggle('pillsunk', s), sunk); await page.waitForTimeout(1300);   // re-measured 420 ms after the bar grows, then the padding glides 0.36 s
      const b = await page.evaluate(() => { const sc = navScroller(), rl = document.querySelector('.rail').getBoundingClientRect(), bot = sc.getBoundingClientRect().bottom;
        const pills = [...document.querySelectorAll('#fab,#fab2,.coachpill')].filter(e => e.offsetWidth && +getComputedStyle(e).opacity > 0 && getComputedStyle(e).visibility !== 'hidden').map(e => e.getBoundingClientRect().top);
        return { pad: Math.round(parseFloat(getComputedStyle(sc).paddingBottom)), need: Math.round(bot - Math.min(rl.top, ...pills) + 12) }; });
      ok(Math.abs(b.pad - b.need) <= 2, `${h}: bottom space ${b.pad} px = bar${sunk ? ' (shrunk)' : ''} + 12 px (${b.need})`);
    }
    await page.evaluate(() => document.body.classList.remove('pillsunk'));
  }
  const hs = [...new Set(Object.values(carH))];
  ok(hs.length === 1 && hs[0] === 52, `the tab pills are one height on every section: ${JSON.stringify(carH)}`);
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
