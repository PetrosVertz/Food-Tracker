#!/usr/bin/env node
// Food Picker 30 (Dec 2026) in the real app (Playwright). Run: node tools/food-picker30-e2e.js
// Data: every built-in id sits in exactly one of the 30 categories, nothing else changed. App: Log Food browse (30 routes, paging, search, back + scroll),
// the flat type picker in the food form (no second screen, unit untouched), English + Greek, light + dark, 375 px + desktop, a saved food moved to Drinks keeps its numbers.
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
    await p.evaluate(o => { localStorage.clear();
      localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ ach: { v: 1, got: {}, seen: 0 } }));
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: o.lang || 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro2: 1 } })); }, o);
    await p.goto(`http://localhost:${port}/?r=1`); await sleep(1500); return p; };

  const p = await open(375, 780);
  // ---- data: exact ids, once each, nothing missing or extra, no nutrition touched
  const d = await p.evaluate(() => { const by = {}; GEN.forEach(g => { const k = foodCat30(g); (by[k] = by[k] || []).push(g.gid); });
    return { n: FOOD30.length, keys: FOOD30.map(c => c.k), total: GEN.length, mapped: Object.keys(FOOD30_BY).length, unmatched: (by.null || []).length, dup: GEN.length - new Set(GEN.map(g => g.gid)).size,
      sums: Object.entries(by).filter(([k]) => k !== 'null').reduce((a, [, v]) => a + v.length, 0), missing: GEN.filter(g => !FOOD30_BY[g.gid]).length, extra: Object.keys(FOOD30_BY).filter(i => !GENBY[i]).length,
      icons: FOOD30.map(c => c.icon), counts: FOOD30.map(c => (by[c.k] || []).length) }; });
  ok(d.n === 30 && d.keys[0] === 'dairy' && d.keys[29] === 'meals', `30 categories in the supplied order (${d.keys.slice(0, 3)}…${d.keys[29]})`);
  ok(d.total === 6329 && d.mapped === 6329 && d.missing === 0 && d.extra === 0 && d.dup === 0, `built-ins reconcile with the map: ${d.total} foods, ${d.mapped} mapped, ${d.missing} missing, ${d.extra} extra`);
  ok(d.sums === 6329 && d.unmatched === 0, `every built-in is in exactly one category (${d.sums}); unmatched ${d.unmatched}`);
  ok(d.counts.every(n => n > 0), 'no empty category tile');
  const miss = []; for(const ic of d.icons) if(!fs.existsSync(path.join(root, ic))) miss.push(ic); ok(!miss.length, '30 icon files exist ' + miss.join());
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8'); ok(d.icons.every(i => sw.includes("'" + i + "'")) && sw.includes('js/data/food-picker.js'), 'icons + data file are in the offline cache list');
  const same = await p.evaluate(() => { const g = GENBY.chicken_breast; return g && g.kcal > 0 && g.unit === 'g' && foodCat30(g) === 'poultry-game'; }); ok(same, 'a known food keeps its kcal / unit and maps by exact id');

  // ---- Log Food: grid, every route, listed once, paging
  await p.evaluate(() => openLogSearch()); await sleep(600);
  ok(await p.evaluate(() => document.querySelectorAll('#lResults [data-fcat30]').length) === 30, 'Log Food blank state shows exactly 30 category tiles');
  ok(await p.evaluate(() => [...document.querySelectorAll('#lResults [data-fcat30]')].every(b => { const r = b.getBoundingClientRect(), i = b.querySelector('img'); return r.height >= 44 && r.width >= 44 && i && i.naturalWidth > 0 && i.width === 32; })), '375 px: tiles are ≥ 44 px, icons load and have explicit size');
  ok(await p.evaluate(() => !document.querySelector('#lResults .pback')), 'no old subgroup selector');
  let bad = 0, routes = 0;
  for(const c of d.keys){
    await p.evaluate(k => { document.querySelector(`#lResults [data-fcat30="${k}"]`).click(); }, c); await sleep(60);
    const r = await p.evaluate(k => { const want = GEN.filter(g => foodCat30(g) === k).length, rows = document.querySelectorAll('#lResults .lrow').length, hd = document.querySelector('#lResults .lwcathd small');
      return { want, rows, total: hd ? +hd.textContent : -1, more: !!document.getElementById('lCatMore'), inCat: LS.std.every(g => foodCat30(g) === k) && LS.mine.every(f => foodCat30(f) === k), ids: new Set(LS.std.map(g => g.gid)).size === LS.std.length }; }, c);
    routes++; if(r.total !== r.want || !r.inCat || !r.ids || r.rows > 61 || (r.want > 60 && !r.more) || r.rows === 0) { bad++; console.log('  bad', c, JSON.stringify(r)); }
    await p.evaluate(() => document.getElementById('lCatBack').click()); await sleep(40);
  }
  ok(routes === 30 && !bad, `all 30 routes list their own foods once, paged (≤ 60 rows on entry, count = live total)`);
  // paging reaches every row of the biggest category
  await p.evaluate(() => document.querySelector('#lResults [data-fcat30="beef-veal"]').click()); await sleep(80);
  let guard = 0; while(await p.evaluate(() => !!document.getElementById('lCatMore')) && guard++ < 40){ await p.evaluate(() => document.getElementById('lCatMore').click()); await sleep(40); }
  ok(await p.evaluate(() => document.querySelectorAll('#lResults .lrow').length) === d.counts[d.keys.indexOf('beef-veal')], 'Show More reaches every food in the biggest category');
  // scoped search + empty result + back keeps scroll
  await p.evaluate(() => document.getElementById('lCatBack').click()); await sleep(60);
  await p.evaluate(() => { document.getElementById('lResults').scrollTop = 400; }); const st = await p.evaluate(() => document.getElementById('lResults').scrollTop);
  await p.evaluate(() => document.querySelector('#lResults [data-fcat30="dairy"]').click()); await sleep(80);
  await p.fill('#lSearch', 'cheddar'); await sleep(250);
  const sc = await p.evaluate(() => ({ n: LS.std.length, all: LS.std.every(g => foodCat30(g) === 'dairy') })); ok(sc.n === 0 && sc.all, 'scoped search: "cheddar" is not shown inside Dairy (it lives under Cheese)');
  await p.fill('#lSearch', 'yogurt'); await sleep(250); ok(await p.evaluate(() => LS.std.length > 0 && LS.std.every(g => foodCat30(g) === 'dairy')), 'scoped search: yogurt found inside Dairy');
  await p.fill('#lSearch', 'zzzqq'); await sleep(250); ok(await p.evaluate(() => !!document.querySelector('#lResults .lwnone')), 'empty scoped search shows the empty message');
  await p.fill('#lSearch', ''); await sleep(150);
  await p.evaluate(() => document.getElementById('lCatBack').click()); await sleep(100);
  ok(Math.abs(await p.evaluate(() => document.getElementById('lResults').scrollTop) - st) < 4, 'back to the picker keeps the scroll position');
  await p.fill('#lSearch', 'cheddar'); await sleep(300); ok(await p.evaluate(() => LS.std.length > 0), 'blank selection: global search still searches the full library'); await p.fill('#lSearch', '');
  await p.evaluate(() => close('ovLog'));

  // ---- the user's own cereal / oats (scanned or typed: guessed type, no picked category) show the bowl, not bread (owner 22 Dec)
  const cer = await p.evaluate(() => ['Corn flakes', 'Granola', 'Δημητριακά', 'Quaker oats', 'Βρώμη'].map(n => { const g = guessType(n), f = { id: 'x_own', name: n, cat: g && g.cat, sub: g && g.sub }; return [n, foodCat30(f), foodIcon(f).includes('food30/cereals.svg')]; }));
  ok(cer.every(c => c[1] === 'cereals' && c[2]), 'own cereal and oats show the Oats & Cereal picture ' + JSON.stringify(cer));
  ok(await p.evaluate(() => foodCat30({ id: 'x_own', cat: 'bread', sub: 'cereal', pc: 'cakes' }) === 'cakes'), 'a category picked by hand still wins over the old type');

  // ---- form: flat picker, no second screen, unit and numbers untouched
  await p.evaluate(() => openForm({ name: 'Test Shake', kcal: 60, protein: 3, carbs: 8, fat: 1.5, unit: 'g', serving: 250 }, null, 'new')); await sleep(400);
  await p.evaluate(() => document.getElementById('typeBtn').click()); await sleep(300);
  ok(await p.evaluate(() => document.querySelectorAll('#typePicker [data-k]').length) === 30 && await p.evaluate(() => !document.querySelector('#typePicker [data-back],#typePicker [data-s]')), 'type picker: 30 flat tiles, no back row, no subgroup screen');
  await p.evaluate(() => document.querySelector('#typePicker [data-k="drinks"]').click()); await sleep(300);
  const f1 = await p.evaluate(() => ({ pc: F.pc, unit: F.unit, open: document.getElementById('ovType').classList.contains('open'), label: document.getElementById('typeBtn').textContent }));
  ok(f1.pc === 'drinks' && f1.unit === 'g' && !f1.open && /Drinks/.test(f1.label), `picking Drinks closes at once, keeps the unit (${f1.unit}) and shows "${f1.label.trim().slice(0, 20)}"`);
  await p.evaluate(() => { document.getElementById('saveBtn').click(); }); await sleep(500);
  const sv = await p.evaluate(() => { const f = foods.find(x => x.name === 'Test Shake'); return f && { pc: f.pc, unit: f.unit, kcal: f.kcal, serving: f.serving, cat: foodCat30(f) }; });
  ok(sv && sv.pc === 'drinks' && sv.unit === 'g' && sv.kcal === 60 && sv.serving === 250 && sv.cat === 'drinks', 'saved food: category Drinks, unit / kcal / serving unchanged ' + JSON.stringify(sv));
  // move it between a solid group and Drinks: numbers, history, favourites survive and persist after reload
  const before = await p.evaluate(() => { const f = foods.find(x => x.name === 'Test Shake'); const info = fInfo_(f), e = logEntry(curDay, info, 250, '12:00'); saveLog && saveLog(); return { id: f.id, snap: JSON.stringify({ k: f.kcal, p: f.protein, c: f.carbs, f: f.fat, u: f.unit, s: f.serving }), kcal: dayTotals(curDay).kcal }; });
  await p.evaluate(() => { const f = foods.find(x => x.name === 'Test Shake'); f.pc = 'snacks'; f.cat = 'snacks'; f.sub = 'general'; saveFoods(); f.pc = 'drinks'; f.cat = 'drinks'; saveFoods(); });
  await p.reload(); await sleep(1500);
  const after = await p.evaluate(() => { const f = foods.find(x => x.name === 'Test Shake'); return f && { snap: JSON.stringify({ k: f.kcal, p: f.protein, c: f.carbs, f: f.fat, u: f.unit, s: f.serving }), pc: f.pc, kcal: dayTotals(curDay).kcal, n: (dayLog[curDay] || []).length }; });
  ok(after && after.snap === before.snap && after.kcal === before.kcal && after.pc === 'drinks' && after.n >= 1, 'after a category move + reload: macros, serving basis, history and category persist');

  // ---- languages, themes, desktop
  for(const [w, h, lang, light] of [[375, 780, 'el', false], [375, 780, 'en', true], [1280, 800, 'el', true]]){
    const q = await open(w, h, { lang, light }); await q.evaluate(() => openLogSearch()); await sleep(600);
    const g = await q.evaluate(() => { const bs = [...document.querySelectorAll('#lResults [data-fcat30]')], sc = document.getElementById('lResults');
      return { n: bs.length, names: bs.map(b => b.textContent.trim()), fit: bs.every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().height >= 44), hs: sc.scrollWidth <= sc.clientWidth + 1,
        col: getComputedStyle(bs[0]).color, bg: getComputedStyle(bs[0]).backgroundColor }; });
    ok(g.n === 30 && g.fit && g.hs, `${w}px ${lang} ${light ? 'light' : 'dark'}: 30 tiles, long labels fit, no sideways scroll`);
    ok(lang === 'el' ? g.names[0] === 'Γαλακτοκομικά' && g.names[3] === 'Πουλερικά και κυνήγι' : g.names[3] === 'Poultry & Game', `${lang}: labels are the supplied names (${g.names[3]})`);
    ok(g.col !== g.bg, `${light ? 'light' : 'dark'}: tile text and background differ (${g.col} on ${g.bg})`);
    await q.close();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close(); srv.close(); console.log(fails ? `${fails} FAILED` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
