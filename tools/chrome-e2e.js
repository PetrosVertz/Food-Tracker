#!/usr/bin/env node
// Refinement Patch 02 (#26, #62): page title, section carousel and Week Planner Advanced switch stay put while content scrolls (Playwright). Run: node tools/chrome-e2e.js   (exit 1 = a check failed)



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
      localStorage.setItem('ft.foods.v1', JSON.stringify([...Array(30)].map((_, i) => ({ id: 'f' + i, name: 'Food ' + i, cat: 'meat', kcal: 100 + i, protein: 10, carbs: 5, fat: 2, unit: 'g' }))));
      localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));   // the coach pills are greyed out without an AI key
      localStorage.setItem('ft.profile.v1', JSON.stringify({ ach: { v: 1, got: {}, seen: 0 } }));
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: o.lang || 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 } })); }, o);
    await p.goto(`http://localhost:${port}/?r=1`); await sleep(1200); return p; };
  const go = async (p, h, ms = 900) => { await p.evaluate(h => { location.hash = h; }, h); await sleep(ms); };
  const state = p => p.evaluate(() => { const r = document.getElementById('rail').getBoundingClientRect(), ds = document.getElementById('dScroll');
    return { h: location.hash, sunk: document.body.classList.contains('pillsunk'), railW: Math.round(r.width), railTop: Math.round(r.top), ds: ds ? ds.scrollTop : 0 }; });

  const top = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if(!e) return null; const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom) }; }, sel);
  const scrollPg = (p, id, y) => p.evaluate(([id, y]) => { document.getElementById(id).scrollTop = y; }, [id, y]).then(() => sleep(250));
  // the first thing under the fixed chrome must be reachable: scroll to the end, the last card ends above the bottom bar; at the top, the first card starts below the chrome
  const reach = async (p, id, lastSel, tag) => { for(let i = 0; i < 6; i++) await scrollPg(p, id, 99999);   // a few tries: the pages that draw more rows while scrolling grow under the finger
    const r = await p.evaluate(([l]) => { const e = document.querySelector(l), rail = document.getElementById('rail').getBoundingClientRect(); return e ? Math.round(e.getBoundingClientRect().bottom - rail.top) : null; }, [lastSel]);
    ok(r !== null && r <= 0, `${tag}: last card ends ${r === null ? '?' : -r} px above the bottom bar when scrolled to the end`); await scrollPg(p, id, 0); };
  for(const [w, h] of [[390, 844], [320, 568], [844, 390]]){
    const p = await open(w, h); await go(p, '#gym'); await p.click('#ghWeek'); await sleep(900);
    const hd = '#pgGym>header', car = '#gTabs', adv = '#wpAdv';
    const base = { hd: await top(p, hd), car: await top(p, car), adv: await top(p, '.wpadv') };
    ok(base.car && base.adv, `${w}x${h} planner open: carousel and Advanced row exist`);
    for(const mode of ['simple', 'advanced']){
      if(mode === 'advanced'){ await p.click(adv); await sleep(400); } 
      await scrollPg(p, 'pgGym', 60); const b = { hd: await top(p, hd), car: await top(p, car), adv: await top(p, '.wpadv') };   // the stuck spot (at 0 the row sits lower, in the flow)
      for(const y of [60, 300, 900]){ await scrollPg(p, 'pgGym', y);
        const s = { hd: await top(p, hd), car: await top(p, car), adv: await top(p, '.wpadv') }, sc = await p.evaluate(() => document.getElementById('pgGym').scrollTop);
        ok(sc > 0, `${w}x${h} ${mode}: page really scrolled (${sc})`);
        ok(s.hd.t === 0 && s.hd.t === b.hd.t, `${w}x${h} ${mode} y=${y}: title row stays at the top (${s.hd.t})`);
        ok(Math.abs(s.car.t - Math.min(b.car.t, 999)) <= 0 || s.car.t === b.car.t, `${w}x${h} ${mode} y=${y}: carousel stays (${s.car.t} vs ${b.car.t})`);
        ok(s.adv.t === b.adv.t, `${w}x${h} ${mode} y=${y}: Advanced row stays (${s.adv.t} vs ${b.adv.t})`);
        ok(s.car.t >= s.hd.b && s.adv.t >= s.car.b, `${w}x${h} ${mode} y=${y}: title < carousel < Advanced, no overlap`); }
      await reach(p, 'pgGym', '#gPlanV .daycard:last-child', `${w}x${h} ${mode}`);
      // nothing from the scrolled cards shows in the strip between the title row and the Advanced row: the element at those points is the chrome, not a card
      await scrollPg(p, 'pgGym', 300); if(process.env.SHOT && w === 390) await p.screenshot({ path: process.env.SHOT + '/planner-' + mode + '.png' });
      // pixels, not hit-testing (the bands are shadows): every row of pixels between the title, carousel and Advanced row shows only the page colour, no card edge
      const bad = await p.evaluate(async () => { const c = document.getElementById('gTabs').getBoundingClientRect(), a = document.querySelector('.wpadv').getBoundingClientRect(), h = document.querySelector('#pgGym>header').getBoundingClientRect();
        return { gaps: [[h.bottom, c.top], [c.bottom, a.top]].map(g => [Math.ceil(g[0]), Math.floor(g[1])]), w: innerWidth }; });
      const png = await p.screenshot(); const px = await p.evaluate(async ([b64, gaps, w]) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
        const k = im.width / w, bg = getComputedStyle(document.body).backgroundColor.match(/\d+/g).map(Number), off = [];
        for(const [y0, y1] of gaps) for(let y = y0; y < y1; y++) for(const fx of [.1, .5, .9]){ const d = x.getImageData(Math.round(w * fx * k), Math.round(y * k), 1, 1).data; if(Math.abs(d[0] - bg[0]) + Math.abs(d[1] - bg[1]) + Math.abs(d[2] - bg[2]) > 6) off.push(y); }
        return off; }, [png.toString('base64'), bad.gaps, bad.w]);
      ok(px.length === 0, `${w}x${h} ${mode}: gaps between title, carousel and Advanced row (${JSON.stringify(bad.gaps)}) show only the page colour${px.length ? ' (off at ' + [...new Set(px)] + ')' : ''}`);
      await scrollPg(p, 'pgGym', 0); }
    const sw = await p.evaluate(() => { const r = document.querySelector('.wpadv').getBoundingClientRect(); return { h: Math.round(r.height), rad: getComputedStyle(document.querySelector('.wpadv')).borderTopLeftRadius }; });
    ok(sw.h <= 40 && parseFloat(sw.rad) >= sw.h / 2, `${w}x${h} Advanced row is slim (${sw.h} px) and pill shaped (radius ${sw.rad})`);
    // the chosen mode is remembered; the rest of the planner is unchanged
    ok(await p.evaluate(() => ui.wpAdv === true), `${w}x${h} Advanced setting kept`);
    await p.close(); }

  // other pages: title (and carousel) fixed while their content scrolls
  { const p = await open(390, 844); await go(p, '#food'); await p.click('#fhFoods'); await sleep(900);
    await p.evaluate(() => { for(let i = 0; i < 40; i++){ const d = document.createElement('div'); d.className = 'card'; d.style.height = '60px'; d.textContent = 'row ' + i; document.getElementById('list').appendChild(d); } }); await sleep(200);   // filler rows: the folded library list is short, this only gives the page height to scroll
    const b = { hd: await top(p, '#pgFoods>header'), car: await top(p, '#fTabs') }; await scrollPg(p, 'pgFoods', 500);
    const s = { hd: await top(p, '#pgFoods>header'), car: await top(p, '#fTabs') }, sc = await p.evaluate(() => document.getElementById('pgFoods').scrollTop);
    ok(sc > 0 && s.hd.t === 0 && s.car.t === b.car.t, `Food Library list: scrolled ${sc}, title ${s.hd.t}, carousel ${s.car.t} (was ${b.car.t})`);
    await reach(p, 'pgFoods', '#list>*:last-child', 'Food Library list');
    await go(p, '#gym'); await p.click('#ghLib'); await sleep(900); const g0 = await top(p, '#gTabs'); await scrollPg(p, 'pgGym', 400);
    const g1 = await top(p, '#gTabs'), gh = await top(p, '#pgGym>header'); ok(g0.t === g1.t && gh.t === 0, `Gym Workouts section: carousel ${g1.t} (was ${g0.t}), title ${gh.t}`);
    await go(p, '#profile'); await sleep(500); await scrollPg(p, 'pgProfile', 400); const pc = await p.evaluate(() => { const pg = document.getElementById('pgProfile'); return { st: pg.scrollTop, h: Math.round(pg.querySelector('header').getBoundingClientRect().top) }; });
    ok(pc.st > 0 && pc.h === 0, `Profile: title fixed (${pc.h}) at scroll ${pc.st}`);
    await go(p, '#settings'); await sleep(500); await scrollPg(p, 'pgSettings', 400); const sc2 = await p.evaluate(() => { const pg = document.getElementById('pgSettings'); return { st: pg.scrollTop, h: Math.round(pg.querySelector('header').getBoundingClientRect().top) }; });
    ok(sc2.h === 0, `Settings: title fixed (${sc2.h}) at scroll ${sc2.st}`);
    await p.close(); }
  // light mode: the band is the light page colour, not black
  { const p = await open(390, 844, { light: true }); await go(p, '#gym'); await p.click('#ghWeek'); await sleep(900);
    const col = await p.evaluate(() => getComputedStyle(document.querySelector('#pgGym>header')).backgroundColor + '|' + getComputedStyle(document.body).backgroundColor);
    const [a, bb] = col.split('|'); ok(a === bb, `light mode: title band colour ${a} equals the page colour ${bb}`); await p.close(); }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close(); srv.close(); console.log(fails ? `\n${fails} FAILED` : '\nall ok'); process.exit(fails ? 1 : 0);
})();
