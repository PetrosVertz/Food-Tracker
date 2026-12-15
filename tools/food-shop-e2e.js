#!/usr/bin/env node
// Refinement Patches 31–35 + 41 (#68 #36 #66 #67 #65 #70 #64 #71 #42): scrolling titles, Food Library categories + cards, Add/Scan pill swap,
// Supplements Yes/No on the tile, Shopping dock + swipe delete, theme-coloured sweatband. Real app in Playwright. Run: node tools/food-shop-e2e.js (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await new Promise(r => srv.on('listening', r)); const port = srv.address().port;
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (w, h, o = {}) => { const p = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: o.rm ? 'reduce' : 'no-preference' }); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { window.__libAll = true; });   // Recipes, My Fridge and Shopping are hidden for now (owner, 8 Dec; js/data/config.js LIB_HIDDEN): this test switches them back on to keep them working
    await p.goto(`http://localhost:${port}/`);
    await p.evaluate(o => { localStorage.clear();
      localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ ach: { v: 1, got: {}, seen: 0 } }));
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: 'dark', ...(o.theme || {}) }, stk: { intro: 1 } })); }, o);
    await p.goto(`http://localhost:${port}/?r=1`); await sleep(1200); return p; };
  const go = async (p, h, ms = 900) => { await p.evaluate(h => { location.hash = h; }, h); await sleep(ms); };

  let p = await open(390, 844);
  // seed: 3 foods in 2 categories, one with a very long name; one supplement
  await p.evaluate(() => { const mk = (n, cat) => normFood({ id: uid(), name: n, cat, sub: 'general', kcal: 100, protein: 10, carbs: 10, fat: 5, unit: 'g', basis: 100 });
    foods.length = 0; foods.push(mk('Short', 'fruit'), mk('An extremely long food name that cannot possibly fit on one line of a phone card', 'fruit'), mk('Other', 'dairy'));
    saveFoods(); supps.length = 0; supps.push({ id: uid(), name: 'Vit D', dose: '1', often: 'daily' }); Store.save('supps', supps); renderAll(); });
  // ---- #66 #67 library
  await go(p, '#foods'); await sleep(400);
  let s = await p.evaluate(() => ({ drop: !!document.querySelector('.allfold'), tot: (document.querySelector('.fltotal') || {}).textContent, pills: document.querySelectorAll('#list .catfold').length, arrows: document.querySelectorAll('#list .catfold i').length, cards: document.querySelectorAll('#list .card').length }));
  ok(!s.drop && !s.arrows && /Total Saved Foods/.test(s.tot || '') && /3/.test(s.tot) && s.pills === 2 && s.cards === 0, `#66 no All Foods drop-down, total "${(s.tot || '').replace(/\s+/g, ' ')}", ${s.pills} category pills, no arrows, all closed`);
  await p.click('#list [data-fcat="fruit"]'); await sleep(300);
  s = await p.evaluate(() => ({ cards: document.querySelectorAll('#list .card.eatrow').length, open: document.querySelectorAll('#list .catfold.open').length, log: JSON.stringify(dayLog), cls: !!document.querySelector('#list .card.eatrow .esub .p') }));
  ok(s.cards === 2 && s.open === 1 && s.cls, '#66/#67 a tap opens the category downwards with the My Food Log card (name, P/C/F, kcal)');
  await p.click('#list [data-fcat="dairy"]'); await sleep(300);
  s = await p.evaluate(() => ({ cards: document.querySelectorAll('#list .card.eatrow').length, open: [...document.querySelectorAll('#list .catfold.open')].map(x => x.dataset.fcat) }));
  ok(s.cards === 1 && s.open.length === 1 && s.open[0] === 'dairy', 'Q27 only one category is open: opening Dairy closes Fruit');
  await p.click('#list [data-fcat="dairy"]'); await sleep(200); s = await p.evaluate(() => document.querySelectorAll('#list .card').length); ok(s === 0, 'a second tap closes it');
  // ---- #68 marquee
  await p.click('#list [data-fcat="fruit"]'); await sleep(900);
  s = await p.evaluate(() => [...document.querySelectorAll('#list .card .mq')].map(m => ({ ov: m.classList.contains('ov'), anim: (m.firstElementChild.getAnimations() || []).length, state: (m.firstElementChild.getAnimations()[0] || {}).playState, txt: m.textContent })));
  ok(s.length === 2 && s.filter(x => x.ov).length === 1 && s.filter(x => x.ov)[0].anim === 1 && s.filter(x => !x.ov).every(x => x.anim === 0), `#68 only the long title animates (${s.map(x => x.ov).join('/')}), the short one stays still; full text is in the page`);
  ok(s.some(x => /cannot possibly fit/i.test(x.txt)), '#68 accessible full title present');   // names show in Title Case
  const x0 = await p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('#list .mq.ov .mqi')).transform).m41); await sleep(3500);
  const x1 = await p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('#list .mq.ov .mqi')).transform).m41); ok(x0 === 0 && x1 < -5, `#68 waits then scrolls (x ${x0} → ${Math.round(x1)})`);
  await go(p, '#today'); await sleep(300); s = await p.evaluate(() => { const m = document.querySelector('#pgFoods .mq.ov .mqi'); return m ? m.getAnimations().every(a => a.playState !== 'running') : true; });
  ok(s, '#68 off-screen titles are paused');
  await p.close();
  // reduced motion
  p = await open(390, 844, { rm: true }); await p.evaluate(() => { foods.length = 0; foods.push(normFood({ id: uid(), name: 'An extremely long food name that cannot possibly fit on one line of a phone card', cat: 'fruit', sub: 'general', kcal: 1, protein: 1, carbs: 1, fat: 1, unit: 'g', basis: 100 })); saveFoods(); FCAT.open = 'fruit'; });
  await go(p, '#foods'); await sleep(900); s = await p.evaluate(() => { const m = document.querySelector('#list .mq'); return { ov: m.classList.contains('ov'), a: m.firstElementChild.getAnimations().length }; });
  ok(s.ov && s.a === 0, '#68 reduced motion: no animation (swipe by hand)'); await p.close();

  // ---- #65 pills + #70 + #64/#71
  p = await open(390, 844); await go(p, '#fridge'); await sleep(600);
  s = await p.evaluate(() => { const a = document.getElementById('fab').getBoundingClientRect(), b = document.getElementById('fab2').getBoundingClientRect(); return { addL: Math.round(a.left), addR: Math.round(a.right), scL: Math.round(b.left), scR: Math.round(b.right), scH: Math.round(b.height), cy: Math.round(a.top + a.height / 2) - Math.round(b.top + b.height / 2) }; });
  ok(s.addL < s.scL && s.addR <= s.scL && s.scR <= 390 && s.scH === 44 && Math.abs(s.cy) <= 2, `#65 My Fridge: Add left (${s.addL}–${s.addR}), Scan Receipt right (${s.scL}–${s.scR}), 44 px high like the coach pill, centred together`);
  await go(p, '#foods'); await sleep(400); s = await p.evaluate(() => { const a = document.getElementById('fab').getBoundingClientRect(), b = document.getElementById('fab2').getBoundingClientRect(); return { sw: a.left < b.left, h: Math.round(b.height), ok: !document.getElementById('fab2').classList.contains('hide') }; });
  ok(s.ok ? s.sw && s.h === 44 : true, '#65 Foods window: same order and size');
  // supplements tile
  await go(p, '#food'); await p.evaluate(() => { if(!supps.length){ supps.push({ id: uid(), name: 'Vit D', dose: '1', often: 'daily' }); saveSupps(); } renderFoodHub(true); }); await sleep(700); s = await p.evaluate(() => ({ y: !!document.querySelector('#fhSupps [data-suppyes]'), n: !!document.querySelector('#fhSupps [data-suppno]') }));
  if(!(s.y && s.n)) console.log('     tile html:', await p.evaluate(() => (document.getElementById('fhSupps') || {}).innerHTML + ' | hash ' + location.hash + ' | supps ' + supps.length + ' | hide ' + document.getElementById('pgFoods').className));
  ok(s.y && s.n, '#70 Supplements tile has Yes and No');
  await p.click('#fhSupps [data-suppno]'); await sleep(300);
  s = await p.evaluate(() => ({ ans: (suppLog[todayKey()] || {}).ans, takes: JSON.stringify((suppLog[todayKey()] || {}).takes || {}), on: document.querySelector('#fhSupps [data-suppno]').classList.contains('on') }));
  ok(s.ans === 'no' && s.takes === '{}' && s.on, '#70 No = explicit "none taken": no dose recorded, pill shows chosen');
  await p.click('#fhSupps [data-suppyes]'); await sleep(300);
  s = await p.evaluate(() => ({ ans: (suppLog[todayKey()] || {}).ans, n: Object.keys((suppLog[todayKey()] || {}).takes || {}).length }));
  ok(s.ans === 'yes' && s.n === 1, '#70 Yes replaces No and logs the dose (mutually exclusive)');
  await p.reload(); await sleep(1200); s = await p.evaluate(() => (suppLog[todayKey()] || {}).ans); ok(s === 'yes', '#70 survives reload');
  // shopping
  await p.evaluate(() => { groc.length = 0; groc.push({ id: uid(), foodId: null, name: 'Milk', count: 1, size: null, unit: 'g', why: null, done: false }, { id: uid(), foodId: null, name: 'A very long shopping item name that will not fit in one line on this phone', count: 2, size: null, unit: 'g', why: null, done: false }); saveGroc(); });
  await go(p, '#groc'); await sleep(900);
  s = await p.evaluate(() => { const d = document.getElementById('shopDock'), r = d.getBoundingClientRect(), n = document.getElementById('rail').getBoundingClientRect(), i = document.getElementById('gIn').getBoundingClientRect();
    return { vis: !d.classList.contains('hide'), above: r.bottom <= n.top + 1, nums: [Math.round(r.top), Math.round(r.bottom), Math.round(n.top), Math.round(n.bottom), innerHeight, document.body.classList.contains('pillsunk')], pill: getComputedStyle(document.getElementById('gIn')).borderRadius, ih: Math.round(i.height), coach: !!document.querySelector('#cp-shop svg.robot'), top: document.querySelector('#pgGroc .brandrow') === null, ov: document.querySelectorAll('#gList .mq.ov').length, rr: getComputedStyle(document.querySelector('.gitem2')).borderRadius }; });
  if(!(s.vis && s.above && s.coach && s.top)) console.log('     dock probe', JSON.stringify(s));
  ok(s.vis && s.above && s.coach && s.top, `#71/#64 Shopping dock sits above the nav bar with the Shopping Coach (fridge robot)`);
  ok(parseFloat(s.pill) >= 20 && s.ih === 44 && parseFloat(s.rr) >= 20, `#71 search + rows are pill shaped (${s.pill}, ${s.rr})`);
  ok(s.ov === 1, '#71 the long shopping title scrolls (marquee), the short one does not');
  await p.click('#cp-shop'); await sleep(900); s = await p.evaluate(() => ({ open: Coach.isOpen(), t: (document.querySelector('#coachTitle,.coachtitle') || {}).textContent })); ok(s.open, '#64 Shopping Coach pill opens the coach window');
  s = await p.evaluate(() => document.getElementById('coachT').textContent); ok(/^\S+, \d{1,2} \S+/.test(s), `#64 window is titled with the chat's date "${s}" (same Coach chat; Coach chat spec 1 Dec 2026)`); await p.click('#coachBack'); await sleep(700);
  // type to add
  await p.fill('#gIn', 'Bread'); await sleep(300); await p.click('#gAdd'); await sleep(400); s = await p.evaluate(() => groc.some(g => g.name === 'Bread')); ok(s, '#71 search bar still adds an item');
  // swipe delete (touch-like with mouse events on the helper)
  const box = await p.evaluate(() => { const r = document.querySelector('#gList .gitem2').getBoundingClientRect(); return { x: r.left, y: r.top + r.height / 2, w: r.width }; });
  const before = await p.evaluate(() => groc.length); if(process.env.DBG) console.log('     swipe at', JSON.stringify(box), await p.evaluate(b => { const e = document.elementFromPoint(b.x + b.w * .55, b.y); return e.tagName + '.' + e.className + ' in ' + (e.closest('#gList') ? 'gList' : 'other') + ' swipebox=' + document.getElementById('gList').classList.contains('swipebox'); }, box));
  if(process.env.DBG) await p.evaluate(() => { window.__ev = []; ['pointerdown','pointermove','pointerup','pointercancel','click'].forEach(n => document.addEventListener(n, e => window.__ev.push(n + ':' + e.target.tagName + (e.target.id || '')), true)); });
  await p.mouse.move(box.x + box.w * .55, box.y); await p.mouse.down(); for(let i = 1; i <= 12; i++){ await p.mouse.move(box.x + box.w * .55 - i * 22, box.y); await sleep(16); } await p.mouse.up(); await sleep(900); if(process.env.DBG) console.log('     ev', JSON.stringify(await p.evaluate(() => window.__ev.slice(0, 30))), await p.evaluate(() => document.getElementById('gList').innerHTML.length));
  s = await p.evaluate(() => ({ n: groc.length, names: groc.map(g => g.name).join('|'), toast: !!document.querySelector('.toast') })); ok(s.n === before - 1, `#71 swipe left deletes only that shopping entry (${before} → ${s.n}: ${s.names})`);
  await p.close();

  // ---- #42 sweatband: the robot's band is drawn in the theme colour, also right after a theme change (pixel check of the real render)
  const png = buf => { const z = require('zlib'); let o = 8, idat = [], w = 0, h = 0, ct = 6; while(o < buf.length){ const n = buf.readUInt32BE(o), ty = buf.toString('ascii', o + 4, o + 8); if(ty === 'IHDR'){ w = buf.readUInt32BE(o + 8); h = buf.readUInt32BE(o + 12); ct = buf[o + 17]; } if(ty === 'IDAT') idat.push(buf.slice(o + 8, o + 8 + n)); o += 12 + n; }
    const raw = z.inflateSync(Buffer.concat(idat)), bpp = ct === 2 ? 3 : 4, st = w * bpp + 1, out = Buffer.alloc(w * h * bpp);
    for(let y = 0; y < h; y++){ const f = raw[y * st]; for(let x = 0; x < w * bpp; x++){ const a = x >= bpp ? out[y * w * bpp + x - bpp] : 0, b = y ? out[(y - 1) * w * bpp + x] : 0, c = x >= bpp && y ? out[(y - 1) * w * bpp + x - bpp] : 0, v = raw[y * st + 1 + x];
      out[y * w * bpp + x] = (f === 0 ? v : f === 1 ? v + a : f === 2 ? v + b : f === 3 ? v + ((a + b) >> 1) : v + (() => { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; })()) & 255; } } return { w, out }; };
  const band = async (p) => { const sh = await p.screenshot({ clip: { x: 0, y: 0, width: 120, height: 146 } }); if(process.env.SHOT) require('fs').writeFileSync(process.env.SHOT, sh); const im = png(sh), bp = im.out.length / (im.w * 146), px = (x, y) => [...im.out.slice((y * im.w + x) * bp, (y * im.w + x) * bp + 3)];
    // the band is the most colourful spot of the head (the robot was redrawn and the band moved up; a fixed pixel landed on the white face)
    // (the colour covering most of the head among the clearly coloured pixels, so the small blue ear dot never wins)
    const n = {}, first = {}; for(let y = 30; y < 120; y++) for(let x = 15; x < 105; x++){ const c = px(x, y); if(Math.max(...c) - Math.min(...c) < 60) continue; const k = c.map(v => v >> 4).join(); n[k] = (n[k] || 0) + 1; first[k] = first[k] || c; }
    const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return top ? first[top] : [0, 0, 0]; };
  const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 12);
  p = await open(390, 844, { theme: { preset: 'violet' } });
  await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<div id="rb" style="position:fixed;top:0;left:0;width:120px;height:146px;z-index:99999;background:#222">' + AI.robot('gym', 120) + '</div>'); }); await sleep(1200);
  let c = await band(p); ok(near(c, [0xb8, 0xa1, 0xff]), `#42 band is the Violet theme colour (rgb ${c})`);
  await p.evaluate(() => setTheme({ preset: 'red' })); await sleep(1000); c = await band(p); ok(near(c, [0xff, 0x54, 0x54]), `#42 after switching theme to Racing Red the band follows at once (rgb ${c})`);
  await p.evaluate(() => setTheme({ preset: 'lime' })); await sleep(1000); c = await band(p); ok(near(c, [0xc8, 0xf5, 0x3a]), `#42 default Lime unchanged (rgb ${c})`);
  await p.reload(); await sleep(1200);
  await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<div id="rb" style="position:fixed;top:0;left:0;width:120px;height:146px;z-index:99999;background:#222">' + AI.robot('gym', 120) + '</div>'); }); await sleep(1200);
  c = await band(p); ok(near(c, [0xc8, 0xf5, 0x3a]), `#42 after reload the band keeps the saved theme (rgb ${c})`);
  await p.close();
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed.'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crash: ' + e.message); process.exit(1); });
