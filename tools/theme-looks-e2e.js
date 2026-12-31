#!/usr/bin/env node
// Settings › Theme: Special Looks + the background layer (Playwright, real app). Run: node tools/theme-looks-e2e.js   (exit 1 = a check failed)
// Every Special Look: its own fixed Dark / Light (also before first paint: index.html's list must match THEMES), page / card / text colours with text,
// secondary text and accent ≥ 4.5:1, the layer = haze + texture (never icons), the title band blends (no box edge). Normal themes: faint icons that
// drift slowly (60 s+), the Off switch removes them, Reduce Motion stops them. Dark / Light / Automatic from a look returns to the colour you had;
// an unknown preset falls back to Lime; the names are translated.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, URL0 = `http://localhost:${port}/`;
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (theme, o = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    await ctx.addInitScript(([theme, lang]) => { if(sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', 1);
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang, lastBackup: new Date().toISOString(), stk: { intro: true }, theme }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T', kcal: 2600 })); }, [theme, o.lang || 'en']);
    const page = await ctx.newPage(); await page.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(URL0 + '#today', { waitUntil: 'load' }); await page.waitForTimeout(700);
    return { page, ctx }; };
  // the pre-paint list in index.html must name exactly the fixed looks of THEMES, with the same Dark / Light
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), m = html.match(/fx = (\{[^}]*\})\[ps\]/);
  const pre = m ? Function('return ' + m[1])() : {};
  const { page: p0, ctx: c0 } = await open({ mode: 'dark', preset: 'lime' });
  const looks = await p0.evaluate(() => THEMES.filter(x => x[7]).map(x => ({ id: x[0], look: x[7], key: x[8], bg: x[9] })));
  ok(looks.length === 10, `ten Special Looks (${looks.map(l => l.id).join(', ')})`);
  ok(looks.every(l => pre[l.id] === l.look) && Object.keys(pre).length === looks.length, 'index.html pre-paint list matches THEMES');
  // normal theme: icons layer
  let g = await p0.evaluate(() => { const b = document.getElementById('bgfx'), s = b ? [...b.children] : [], cs = b && getComputedStyle(b);
    return { cls: b && b.className, n: s.length, op: cs ? +cs.opacity : 1, dur: s.length ? Math.min(...s.map(e => parseFloat(getComputedStyle(e).animationDuration))) : 0,
      look: document.documentElement.getAttribute('data-look'), bodyBg: getComputedStyle(document.body).backgroundColor }; });
  ok(g.cls === 'bgicons' && g.n >= 12 && g.op <= .15, `normal theme: ${g.n} faint icons (opacity ${g.op})`);
  ok(g.dur >= 25 && g.dur <= 60, `icons float up in 25-60 s (shortest cycle ${g.dur}s)`);
  ok(!g.look && g.bodyBg === 'rgba(0, 0, 0, 0)', 'no data-look; the page lets the layer show');
  await p0.evaluate(() => { document.querySelector('section.page:not(.hide)').classList.add('pgnew'); });
  ok(await p0.evaluate(() => getComputedStyle(document.querySelector('.pgnew')).backgroundColor === 'rgba(0, 0, 0, 0)'), 'a page sliding in stays see-through over the layer');
  await p0.evaluate(() => { document.querySelector('.pgnew').classList.remove('pgnew'); drawTheme(); open('ovTheme'); }); await p0.waitForTimeout(300);
  await p0.click('#thIcons [data-v="off"]'); await p0.waitForTimeout(200);
  g = await p0.evaluate(() => ({ b: !!document.getElementById('bgfx'), u: ui.theme.icons, bodyBg: getComputedStyle(document.body).backgroundColor }));
  ok(!g.b && g.u === 'off' && g.bodyBg !== 'rgba(0, 0, 0, 0)', 'Background Icons Off: layer removed, solid page again');
  // pick a look from the Theme page, then go back with Dark / Light
  await p0.click('#thIcons [data-v="on"]'); await p0.click('#thSw [data-preset="ocean"]'); await p0.click('#thLooks [data-preset="kyoto"]'); await p0.waitForTimeout(200);
  g = await p0.evaluate(() => ({ th: { ...ui.theme }, dt: document.documentElement.getAttribute('data-theme'), dl: document.documentElement.getAttribute('data-look'),
    hide: [...document.querySelectorAll('#ovTheme .thic')].every(e => e.classList.contains('hide')), modeOn: !!document.querySelector('#thMode button.on'), note: document.getElementById('thNote').textContent }));
  ok(g.th.preset === 'kyoto' && g.th.prev === 'ocean' && g.dt === 'dark' && g.dl === 'kyoto', 'Kyoto Dusk picked: fixed Dark, remembers Ocean');
  ok(g.hide && !g.modeOn && /Kyoto Dusk/.test(g.note), 'on a look: icons switch hidden, no mode selected, note names the look');
  await p0.click('#thMode [data-v="light"]'); await p0.waitForTimeout(200);
  g = await p0.evaluate(() => ({ th: { ...ui.theme }, dt: document.documentElement.getAttribute('data-theme'), dl: document.documentElement.getAttribute('data-look') }));
  ok(g.th.preset === 'ocean' && g.th.mode === 'light' && g.dt === 'light' && !g.dl, 'Light from a look: back to Ocean in Light');
  await c0.close();
  // every look
  for(const l of looks){
    const { page, ctx } = await open({ mode: l.look === 'dark' ? 'light' : 'dark', preset: l.id });   // the opposite mode is ignored
    const r = await page.evaluate(() => { const cs = getComputedStyle(document.documentElement), v = k => cs.getPropertyValue(k).trim(), b = document.getElementById('bgfx');
      const hx = c => { const d = document.createElement('i'); d.style.color = c; document.body.appendChild(d); const m = getComputedStyle(d).color.match(/\d+/g).map(Number); d.remove(); return '#' + m.slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join(''); };
      const c = (a, b2) => contrastHex(hx(a), hx(b2)), card = v('--t-card'), card2 = v('--t-card2'), bg = v('--t-bg'), text = v('--t-text'), muted = v('--t-muted');
      return { dt: cs.colorScheme && document.documentElement.getAttribute('data-theme'), dl: document.documentElement.getAttribute('data-look'), cls: b && b.className, kids: b ? [...b.children].map(e => e.className) : [],
        min: Math.min(c(text, card), c(muted, card), c(muted, card2), c(text, bg), c(muted, bg), c(v('--t-accent-ink'), card), c(v('--t-on'), v('--t-accent'))),
        meta: document.querySelector('meta[name="theme-color"]').content, name: document.getElementById('sThemeVal') ? (drawTheme(), document.getElementById('sThemeVal').textContent) : '',
        hdr: (() => { const h = document.querySelector('section.page:not(.hide)>header'); return h ? { bg: getComputedStyle(h).backgroundColor, b: h.getBoundingClientRect().bottom } : null; })() }; });
    ok(r.dt === l.look && r.dl === l.id, `${l.id}: fixed ${l.look}`);
    ok(r.cls === 'bglook' && r.kids.join() === 'bgh h1,bgh h2,bgh h3,bgtex,bgwave', `${l.id}: haze + texture + wave, no icons`);
    ok(r.min >= 4.5, `${l.id}: text, secondary text and accent ≥ 4.5:1 (lowest ${r.min.toFixed(2)})`);
    ok(r.meta === l.bg, `${l.id}: phone status bar tint ${r.meta}`);
    // the title band: same colour just outside and just inside the page margin (no box edge)
    const shot = await page.screenshot({ clip: { x: 0, y: 0, width: 390, height: 120 } });
    const px = await page.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
      const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const at = (a, b) => [...x.getImageData(a, b, 1, 1).data].slice(0, 3); return [at(3, 8), at(13, 8), at(3, 70), at(13, 70), at(386, 70), at(377, 70)]; }, shot.toString('base64'));
    const d = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
    ok(r.hdr && r.hdr.bg === 'rgba(0, 0, 0, 0)' && d(px[0], px[1]) <= 8 && d(px[2], px[3]) <= 8 && d(px[4], px[5]) <= 8, `${l.id}: title band blends into the background (edge diff ${Math.max(d(px[0], px[1]), d(px[2], px[3]), d(px[4], px[5]))})`);
    await ctx.close();
  }
  // hub homes: the title veil covers no more than the old solid band (8 px under the title row), so the first tiles stay visible; pages with tab pills:
  // the page spacing rule (docs/architecture/page-spacing.md, frosted glass 17 Dec): the glass reaches 2 px past the pills, then a 10 px soft edge = 12 px, where the first card starts (owner 31 Dec 2026)
  for(const [id, hash] of [['kyoto', 'gym'], ['kyoto', 'food'], ['moon', 'gym'], ['mint', 'food'], ['kyoto', 'foods']]){ const { page, ctx } = await open({ mode: 'dark', preset: id });
    await page.evaluate(x => { location.hash = x; }, hash); await page.waitForTimeout(800);
    const v = await page.evaluate(() => { const pg = document.querySelector('section.page:not(.hide)'), h = pg.querySelector(':scope>header'), car = pg.querySelector(':scope>.pcar:not(.hide)');
      const hb = h.getBoundingClientRect().bottom, pre = getComputedStyle(h, '::before'), veilB = hb - parseFloat(pre.bottom);
      const first = [...pg.children].find(e => e !== h && e !== car && e.getBoundingClientRect().height > 20 && getComputedStyle(e).position !== 'fixed');
      const pv = car ? (() => { const cs = getComputedStyle(pg, '::before'); return pg.getBoundingClientRect().top + parseFloat(cs.marginTop || 0) + parseFloat(cs.height); })() : null;
      return { veilB, hb, car: car ? car.getBoundingClientRect().bottom : null, pv, first: first ? first.getBoundingClientRect().top : null }; });
    ok(v.veilB <= v.hb + 8.5 && (v.car == null || Math.abs(v.pv - (v.car + 12)) <= 1.5), `${id} ${hash}: title veil ends ${Math.round(v.veilB - v.hb)} px under the title${v.car != null ? `, pills veil ${Math.round(v.pv - v.car)} px under the pills` : ''}`);
    await ctx.close(); }
  // pages with the sticky tab pills: no band edge under them either
  for(const id of ['kyoto', 'moon']){ const { page, ctx } = await open({ mode: 'dark', preset: id });
    await page.evaluate(() => { location.hash = 'foods'; }); await page.waitForTimeout(800);
    const shot = await page.screenshot({ clip: { x: 0, y: 0, width: 390, height: 260 } });
    const jump = await page.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
      const x = cv.getContext('2d'); x.drawImage(im, 0, 0); let worst = 0, prev = null; for(let y = 4; y < 256; y += 2){ const c = [...x.getImageData(3, y, 1, 1).data].slice(0, 3); if(prev) worst = Math.max(worst, ...c.map((v, i) => Math.abs(v - prev[i]))); prev = c; } return worst; }, shot.toString('base64'));
    ok(jump <= 8, `${id}: Foods title + tab pills blend into the background (largest step ${jump})`); await ctx.close(); }
  // reload keeps the look before any script runs
  { const { page, ctx } = await open({ mode: 'dark', preset: 'persimmon' });   // taken out on 31 Dec 2026: shows its closest look, the saved value is left alone
    ok(await page.evaluate(() => themeNow().p[0] === 'dunes' && ui.theme.preset === 'persimmon' && THEMES.every(x => !THEME_GONE[x[0]]) && Object.values(THEME_GONE).every(v => THEMES.some(x => x[0] === v && x[7]))), 'a removed look shows its closest look, saved value untouched');
    await ctx.addInitScript(() => { document.addEventListener('readystatechange', () => { if(document.readyState === 'interactive') window.__pre = document.documentElement.getAttribute('data-look') + '/' + document.documentElement.getAttribute('data-theme'); }); });
    await page.reload({ waitUntil: 'load' }); ok(await page.evaluate(() => window.__pre) === 'dunes/light', 'reload: a removed look (Persimmon Haze) shows Sand Dunes before first paint'); await ctx.close(); }
  { const { page, ctx } = await open({ mode: 'dark', preset: 'mint' }, { reduce: true });
    ok(await page.evaluate(() => [...document.querySelectorAll('#bgfx > *')].every(e => getComputedStyle(e).animationName === 'none')), 'Reduce Motion: the icons stay still'); await ctx.close(); }
  { const { page, ctx } = await open({ mode: 'dark', preset: 'nope' });
    ok(await page.evaluate(() => themeNow().p[0] === 'lime' && !document.documentElement.getAttribute('data-look')), 'unknown preset falls back to Lime'); await ctx.close(); }
  { const { page, ctx } = await open({ mode: 'dark', preset: 'aurora' }, { lang: 'el' });
    const n = await page.evaluate(() => { drawTheme(); return [[...document.querySelectorAll('#thLooks button')].map(b => b.textContent), S.thAurora[1], document.getElementById('sThemeVal').textContent]; });
    ok(n[0].includes(n[1]) && n[2] === n[1], `Greek names (${n[1]})`); await ctx.close(); }
  // moving textures (owner 31 Dec 2026): running on every look, transform only, loops without a jump (whole tiles), never fully gone, still under Reduce Motion
  for(const l of looks){ const { page, ctx } = await open({ preset: l.id });
    // the pattern is really painted: a drawing in it loads
    ok(await page.evaluate(() => { const u = [...getComputedStyle(document.querySelector('#bgfx .bgtex b')).backgroundImage.matchAll(/url\("(.*?)"\)/g)].map(m => m[1]), any = getComputedStyle(document.querySelector('#bgfx .bgtex b')).backgroundImage !== 'none';
      return any && Promise.all(u.map(s => new Promise(f => { const i = new Image(); i.onload = () => f(i.width > 0); i.onerror = () => f(false); i.src = s; }))).then(x => x.every(Boolean)); }), `${l.id}: the texture's drawing loads (nothing broken or empty)`);
    const r = await page.evaluate(() => { const an = document.getAnimations().filter(a => a.effect.target && a.effect.target.closest && a.effect.target.closest('#bgfx')), cs = getComputedStyle(document.documentElement), n = k => parseFloat(cs.getPropertyValue(k)) || 0;
      const b = document.querySelector('#bgfx .bgtex b'), m = getComputedStyle(document.querySelector('#bgfx .bgtex')).maskImage, [w, h] = getComputedStyle(b).backgroundSize.split(' ').map(parseFloat);
      return { n: an.filter(a => a.playState === 'running').length, props: [...new Set(an.flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k))))].filter(k => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)).join(),
        jump: n('--lk-dx') % w || n('--lk-dy') % h, op: +getComputedStyle(b).opacity, gone: /rgba\(0, 0, 0, 0\)|transparent/.test(m) }; });
    ok(r.n >= 1 && r.props === 'transform' && !r.jump && r.op >= .06 && !r.gone, `${l.id}: the texture moves (${r.n} running, ${r.props}), no jump, always there (opacity ${r.op})`); await ctx.close(); }
  { const { page, ctx } = await open({ preset: 'lowtide' }, { reduce: true });
    ok(await page.evaluate(() => [...document.querySelectorAll('#bgfx, #bgfx *')].every(e => getComputedStyle(e).animationName === 'none')), 'Reduce Motion: the textures stay still'); await ctx.close(); }
  // the small coloured protein / carbs / fat text on those tiles: its deeper (light) / paler (dark) colour is in use on every look and reads at 4.5:1 on the tile over the page colour
  for(const th of [{ mode: 'dark', preset: 'lime' }, { mode: 'light', preset: 'lime' }, ...looks.map(l => ({ preset: l.id }))]){ const { page, ctx } = await open(th);
    const r = await page.evaluate(() => { const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), px = (...cs) => { cs.forEach(c => { cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); }); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3); };
      const lum = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, pg = document.getElementById('pgToday'), box = document.createElement('div');
      box.innerHTML = ['p', 'c', 'f'].map(k => `<span class="m ${k}"><b>1</b></span><span class="lm"><b class="${k}">1</b></span><span class="eatrow"><span class="esub"><b class="${k}">1</b></span></span>`).join(''); /* totals, logged foods, meal rows */ pg.append(box);
      const bg = lum(px('#fff', getComputedStyle(document.documentElement).getPropertyValue('--t-bg').trim(), getComputedStyle(pg.querySelector('.macrocard')).backgroundColor)), v = [...box.querySelectorAll('b')].map(b => { const x = lum(px(getComputedStyle(b).color)); return (Math.max(x, bg) + .05) / (Math.min(x, bg) + .05); }); box.remove(); return Math.min(...v); });
    ok(r >= 5, `${th.mode || th.preset}: protein, carbs and fat text on a see-through tile ${r.toFixed(1)}:1 (5 leaves room for the texture)`); await ctx.close(); }
  // see-through page tiles (owner 31 Dec 2026): over the layer 48 %, Background Icons Off = solid; My Food Log: the date is in the title row, centred, no streak beside it
  for(const [icons, want] of [['on', .48], ['off', 1]]){ const { page, ctx } = await open({ mode: 'dark', preset: 'lime', icons }, { lang: 'el' });
    const r = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('#pgToday .macrocard')).backgroundColor, m = c.match(/\/ ([\d.]+)\)/), R = q => document.querySelector(q).getBoundingClientRect(), h = R('#pgToday>header'), d = R('#pgToday .daynav'), l = document.getElementById('dLabel');
      return { a: m ? +m[1] : 1, inRow: d.top >= h.top && d.bottom <= h.bottom, clear: !document.querySelector('#pgToday .stkbub') && Math.abs(d.left + d.right - innerWidth) < 3, fits: l.scrollWidth <= l.clientWidth, name: document.querySelector('#pgToday h1').textContent }; });
    ok(Math.abs(r.a - want) < .02, `Background Icons ${icons}: page tiles ${Math.round(r.a * 100)} % solid`);
    ok(r.inRow && r.clear && r.fits && r.name, 'My Food Log: the date with arrows is in the title row, centred; the page name stays for screen readers'); 
    await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(200);
    ok(await page.evaluate(() => { const l = document.getElementById('dLabel'); const d = document.querySelector('#pgToday .daynav').getBoundingClientRect(); return Math.abs(d.left + d.right - innerWidth) < 3 && l.scrollWidth <= l.clientWidth; }), 'My Food Log on a 320 px phone: the date still fits, centred');
    // the date is written in full: the 8 widest dates of the year in each language must fit on every phone width, also with a wider font than this machine's (the app uses the phone's own font)
    if(icons === 'on') for(const w of [320, 360, 390, 430]){ await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(100);
      const bad = await page.evaluate(() => { const l = document.getElementById('dLabel'), keep = l.textContent, out = [], cv = document.createElement('canvas').getContext('2d'); cv.font = '700 20px ' + getComputedStyle(l).fontFamily;
        for(const loc of ['en-GB', 'el-GR']){ document.documentElement.lang = loc.slice(0, 2);
          const all = [...Array(365)].map((_, i) => new Date(2026, 0, 1 + i, 12).toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })).sort((a, b) => cv.measureText(b).width - cv.measureText(a).width).slice(0, 8);
          for(const wide of ['', '.12em']) for(const d of all){ l.style.letterSpacing = wide; l.textContent = d; fitDay(); if(l.scrollWidth > l.clientWidth || parseFloat(getComputedStyle(l).fontSize) < 12) out.push(d + (wide && ' (wide font)')); } }
        l.style.letterSpacing = ''; l.textContent = keep; document.documentElement.lang = 'el'; fitDay(); return out; });
      ok(!bad.length, `My Food Log at ${w} px: the widest full dates fit, English and Greek, also in a wider font` + (bad.length ? `, not ${bad.length}: ${bad[0]}` : '')); }
    await ctx.close(); }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
