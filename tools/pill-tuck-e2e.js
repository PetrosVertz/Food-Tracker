#!/usr/bin/env node
// Owner 21 Dec 2026: the tab pills at the top tuck away while you scroll down and come back on a small scroll up, at the top, or on a tap on the title.
// Run: node tools/pill-tuck-e2e.js   (exit 1 = a check failed)
// Plays the iPhone Home Screen app at 375 × 812. On every page with the pinned pill carousel: a twitch does nothing; scrolling down hides the pills
// (faded, can't be tapped) and lifts the frosted top to the title row; a small scroll up brings them back; so does the top and a tap on the title;
// the bounce at the end of a list never brings them back; a new page starts with them showing. The same in a window with a .pop-tabs row
// (Exercise Settings), and in the Add Exercise menu (Upper | All Muscles | Lower). Only transform / opacity change: the pills and the cards never move in the layout.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const W = 375, H = 812;
const day = n => new Date(Date.now() - n * 864e5);
let sid = 0; const S = (w, r) => ({ id: 's' + (++sid), type: 'N', w: String(w), r: String(r), done: true, at: 1 });
const L = []; for(let i = 0; i < 14; i++) L.push({ id: 'w' + i, date: day(60 - i * 4).toISOString().slice(0, 10), start: day(60 - i * 4).toISOString(), end: day(60 - i * 4).toISOString(), mins: 50, name: 'Push', type: 'push', prs: [], vol: 1000,
  exercises: [{ exId: 'bench', sets: [S(60 + i, 8), S(60 + i, 8)] }, { exId: 'incline_bench', sets: [S(40 + i, 8)] }, { exId: 'pec_deck', sets: [S(30 + i, 10)] }, { exId: 'dips', sets: [S('', 10 + i)] }] });
const PAGES = ['#gym-prog', '#gym-rec', '#gym-week', '#gym-lib', '#foods', '#mymeals', '#supps', '#knows'];

(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(l => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.sessions', JSON.stringify(l)); }, L);
  await page.goto(`http://localhost:${port}/?r=1`); await page.waitForTimeout(700);
  // scroll the way a finger does: several small steps, each its own scroll event
  const glide = (sel, to) => page.evaluate(async ([sel, to]) => { const sc = sel ? document.querySelector(sel) : navScroller(), from = sc.scrollTop, n = 8;
    for(let i = 1; i <= n; i++){ sc.scrollTop = from + (to - from) * i / n; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 16))); } }, [sel, to]);
  const pageState = () => page.evaluate(() => { const pg = document.querySelector('section.page:not(.hide)'), car = pg.querySelector(':scope>.pcar'), cs = getComputedStyle(car);
    const hd = Math.max(pg.querySelector(':scope>header').getBoundingClientRect().bottom, ...[...pg.querySelectorAll('.wpadv')].filter(e => e.offsetHeight).map(e => e.getBoundingClientRect().bottom)),   // the Week Planner's Advanced switch stays pinned under the title
    v = getComputedStyle(pg, '::before');
    const m = new DOMMatrix(v.transform === 'none' ? undefined : v.transform);
    return { tuck: pg.classList.contains('pctuck'), op: +cs.opacity, vis: cs.visibility, pe: cs.pointerEvents, veilEnd: pg.getBoundingClientRect().top + parseFloat(v.height) + m.m42, hd,
      carTop: Math.round(car.getBoundingClientRect().top - new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform).m42), max: pg.scrollHeight - pg.clientHeight }; });
  let tested = 0;
  for(const h of PAGES){
    await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(900); await page.evaluate(() => { navScroller().scrollTop = 0; }); await page.waitForTimeout(300);
    const has = await page.evaluate(() => { const pg = document.querySelector('section.page:not(.hide)'), car = pg.querySelector(':scope>.pcar:not(.hide)');
      document.querySelectorAll('.tuckfill').forEach(e => e.remove());   // empty test data: a tall filler at the end so every section can scroll
      if(car){ const f = document.createElement('div'); f.className = 'tuckfill'; f.style.height = '1600px'; pg.appendChild(f); } return !!car; });
    ok(has, `${h}: the page has its tab pills`); if(!has) continue;
    tested++;
    const s0 = await pageState();
    await glide(null, 30); await page.waitForTimeout(450);
    ok(!(await pageState()).tuck, `${h}: a small scroll near the top keeps the pills`);
    await glide(null, 300); await page.waitForTimeout(450);
    const s1 = await pageState();
    ok(s1.tuck && s1.op === 0 && s1.vis === 'hidden' && s1.pe === 'none', `${h}: scrolling down hides the pills (opacity ${s1.op}, ${s1.vis}, taps ${s1.pe})`);
    ok(Math.abs(s1.carTop - s0.carTop) <= 3, `${h}: the pills stay pinned in place under the slide (${s0.carTop} → ${s1.carTop})`);
    ok(s1.veilEnd <= s1.hd + 24 && s1.veilEnd >= s1.hd, `${h}: the frosted top shrinks to the title row (glass ends ${Math.round(s1.veilEnd)} px, pinned top ${Math.round(s1.hd)} px)`);
    await glide(null, 290); await page.waitForTimeout(200);
    ok((await pageState()).tuck, `${h}: a 10 px twitch up keeps them hidden`);
    await glide(null, 240); await page.waitForTimeout(450);
    const s2 = await pageState();
    ok(!s2.tuck && s2.op === 1 && s2.vis === 'visible', `${h}: a small scroll up brings them back (opacity ${s2.op})`);
    await glide(null, 400); await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('section.page:not(.hide)>header h1').click()); await page.waitForTimeout(450);
    ok(!(await pageState()).tuck, `${h}: a tap on the title brings them back`);
    await glide(null, 600); await page.waitForTimeout(300);
    const mx = (await pageState()).max;
    await page.evaluate(m => { const sc = navScroller(); sc.scrollTop = m; }, mx); await page.waitForTimeout(100);
    await page.evaluate(m => { const sc = navScroller(); sc.scrollTop = m - 1; }, mx); await page.waitForTimeout(400);
    ok((await pageState()).tuck, `${h}: at the end of the page they stay hidden`);
    await glide(null, 0); await page.waitForTimeout(450);
    ok(!(await pageState()).tuck, `${h}: back at the top they show`);
    await glide(null, 400); await page.waitForTimeout(200);
  }
  ok(tested === PAGES.length, `pages with tab pills tested: ${tested}`);
  await page.evaluate(() => { location.hash = '#gym-lib'; }); await page.waitForTimeout(900);
  ok(!(await page.evaluate(() => !!document.querySelector('section.page.pctuck'))), 'a new page starts with its pills showing');

  // window: Exercise Settings (.pop-tabs over a scrolling .pop-bd)
  await page.evaluate(() => document.querySelectorAll('.tuckfill').forEach(e => e.remove()));
  await page.evaluate(() => openExSet('bench')); await page.waitForTimeout(800);
  await page.evaluate(() => { const f = document.createElement('div'); f.style.height = '900px'; $('exsBody').appendChild(f); });   // long enough to scroll on a tall screen
  const win = () => page.evaluate(() => { const tb = $('exsMode'), bd = $('exsBody'), cs = getComputedStyle(tb), first = [...bd.children].find(e => e.offsetHeight);
    return { tuck: tb.classList.contains('tuck'), op: +cs.opacity, vis: cs.visibility, tabsBot: tb.getBoundingClientRect().bottom, first: first ? first.getBoundingClientRect().top : 0,
      bdTop: bd.getBoundingClientRect().top, max: bd.scrollHeight - bd.clientHeight, h: parseFloat(getComputedStyle(tb.parentElement).getPropertyValue('--ptH')) }; });
  const w0 = await win();
  ok(w0.h > 20 && w0.first >= w0.tabsBot, `window: at rest the content starts under the pill row (row ends ${Math.round(w0.tabsBot)} px, first card ${Math.round(w0.first)} px)`);
  if(w0.max > 200){
    await glide('#exsBody', 200); await page.waitForTimeout(450);
    const w1 = await win();
    ok(w1.tuck && w1.op === 0 && w1.vis === 'hidden', `window: scrolling down hides the pill (opacity ${w1.op})`);
    await glide('#exsBody', 150); await page.waitForTimeout(450);
    ok(!(await win()).tuck, 'window: a small scroll up brings it back');
    await glide('#exsBody', 0); await page.waitForTimeout(300);
  } else ok(false, `window: Exercise Settings too short to scroll (${w0.max} px)`);

  // the Add Exercise menu (owner 21 Dec 2026 video): Upper | All Muscles | Lower tucks the same way; its frost shrinks to the title row and the
  // blurred glass itself never moves (only its mask edge glides: a moving blurred layer flickered on iPhone)
  await page.evaluate(() => { const o = document.querySelector('.overlay.open'); if(o) close(o.id); }); await page.waitForTimeout(500);
  await page.evaluate(() => openExPick(() => {}, { multi: true })); await page.waitForTimeout(700);
  const pk = () => page.evaluate(() => { const r = document.querySelector('#ovExPick .pkreg'), cs = getComputedStyle(r), hg = $('pkHg'), hs = getComputedStyle(hg);
    return { tuck: r.classList.contains('tuck'), op: +cs.opacity, vis: cs.visibility, pe: cs.pointerEvents, gb: parseFloat(getComputedStyle($('pkHd')).getPropertyValue('--gb')),
      title: document.querySelector('#ovExPick .pktop').getBoundingClientRect().bottom, reg: r.getBoundingClientRect().bottom, hgTop: hg.getBoundingClientRect().top, hgTr: hs.transform,
      blur: /blur/.test(hs.backdropFilter || hs.webkitBackdropFilter || '') }; });
  const k0 = await pk();
  ok(!k0.tuck && k0.op === 1 && k0.gb >= k0.reg - 2, `menu: at rest Upper | All | Lower shows and the frost covers it (frost ${k0.gb} px, pill ends ${Math.round(k0.reg)} px)`);
  await glide('#pkBody', 30); await page.waitForTimeout(450);
  ok(!(await pk()).tuck, 'menu: a small scroll near the top keeps the pill');
  await glide('#pkBody', 500); await page.waitForTimeout(500);
  const k1 = await pk();
  ok(k1.tuck && k1.op === 0 && k1.vis === 'hidden' && k1.pe === 'none', `menu: scrolling down hides Upper | All | Lower (opacity ${k1.op}, ${k1.vis})`);
  ok(k1.gb <= k1.title + 30 && k1.gb >= k1.title, `menu: the frost shrinks to the title row (frost ${k1.gb} px, title ends ${Math.round(k1.title)} px)`);
  ok(k1.hgTr === 'none' && k1.hgTop === k0.hgTop && k1.blur, `menu: the blurred glass never moves, only its edge (transform ${k1.hgTr}, top ${k0.hgTop} → ${k1.hgTop})`);
  await glide('#pkBody', 460); await page.waitForTimeout(450);
  ok(!(await pk()).tuck, 'menu: a small scroll up brings it back');
  await glide('#pkBody', 900); await page.waitForTimeout(450);
  await page.evaluate(() => document.querySelector('#pkBar h2').click()); await page.waitForTimeout(450);
  ok(!(await pk()).tuck, 'menu: a tap on the title brings it back');
  await glide('#pkBody', 1300); await page.waitForTimeout(300); await glide('#pkBody', 0); await page.waitForTimeout(450);
  const k2 = await pk();
  ok(!k2.tuck && k2.gb >= k2.reg - 2, `menu: back at the top the pill and its frost are back (frost ${k2.gb} px)`);
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
