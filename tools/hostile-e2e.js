#!/usr/bin/env node
// Text written by strangers must never run as code: product names from Open Food Facts, names in a shared workout or a backup file, AI answers.
// Every name in the pretend athlete's data is a small attack; the test walks through every page and taps its buttons. Run: node tools/hostile-e2e.js
const fs = require('fs'), path = require('path'), http = require('http');
const { athlete, seedInPage } = require('./fixtures/athlete');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m, got) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m + (got === undefined ? '' : '  got ' + JSON.stringify(got).slice(0, 500))); } };
const pw = require('playwright'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const url = `http://localhost:${srv.address().port}/`;
const bad = w => `${w}"'><img src=x onerror="(window.__hit=window.__hit||[]).push('${w}')"><b class=hostile>`;
const PAGES = ['today', 'food', 'foods', 'mymeals', 'meals', 'supps', 'knows', 'fridge', 'groc', 'gym', 'gym-lib', 'gym-ex', 'gym-hist', 'gym-prog', 'gym-rec', 'gym-week', 'profile', 'settings'];

// the athlete with an attack in every name, unit, note, dose and time a person or a file could bring in
function poison(a){
  a.dayLog[a.today].forEach((e, i) => { e.name = bad('log' + i); e.brand = bad('logbrand'); }); a.sessions.forEach((s, i) => { s.name = bad('ses'); s.note = bad('sesnote'); s.exercises.forEach(e => { e.note = bad('exnote'); }); });
  a.tpls.forEach(t => { t.name = bad('tpl'); t.exercises.forEach(e => { e.reps = bad('reps'); }); }); a.fridge.forEach(f => { f.name = bad('fridge'); f.unit = bad('unit'); f.note = bad('fnote'); f.foodId = 'x'; f.stock = 100; });
  a.groc = [{ id: 'g1', name: bad('groc'), qty: bad('qty') }]; a.meals = [{ id: 'm1', name: bad('meal'), ingredients: [{ name: bad('ing'), qty: bad('ingqty'), unit: bad('ingunit'), grams: 100, kcal: 100, p: 1, c: 1, f: 1 }], steps: [bad('step')], note: bad('mnote') }];
  a.foods = [{ id: 'x', name: bad('food'), brand: bad('brand'), hint: bad('hint'), unit: bad('funit'), pieces: bad('pieces'), piece: 20, usualPack: 200, packs: [200], stock: 100, barcode: bad('code'), source: 'openfoodfacts', kcal: 380, protein: 30, carbs: 35, fat: 12, p: 30, c: 35, f: 12, serving: 30, createdAt: 1, updatedAt: 1 }];
  a.supps = [{ id: 'cr', name: bad('supp'), dose: bad('dose'), times: [bad('time')], note: bad('snote') }]; a.profile = { ...a.profile, name: bad('me'), foodPrefs: { allergies: [bad('allergy')], dislikes: [bad('dislike')] } };
  a.injFlags[0].note = bad('injnote'); return a;
}
(async () => {
  const b = await pw.chromium.launch();
  const phone = async lang => { const cx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await cx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss().catch(() => {}));
    await cx.route(u => !u.href.startsWith(url), r => { const h = new URL(r.request().url());
      const prod = { code: '5201234567890', product_name: bad('offname'), product_name_en: bad('offname'), product_name_el: bad('offname'), brands: bad('offbrand'), quantity: '500 g ' + bad('offqty'), serving_size: '30 g ' + bad('offserv'), categories_tags: ['en:' + bad('offcat')], nutriments: { 'energy-kcal_100g': 100, proteins_100g: 10, carbohydrates_100g: 10, fat_100g: 2 } };
      const json = x => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: JSON.stringify(x) });
      if(/openfoodfacts/.test(h.host)) return json(h.host.startsWith('search') ? { hits: [prod], count: 1 } : { status: 1, product: prod });
      if(/nal\.usda/.test(h.host)) return json({ foods: [{ fdcId: 1, description: bad('usda'), brandOwner: bad('usdabrand'), dataType: 'Branded', foodNutrients: [{ nutrientId: 1008, value: 100 }, { nutrientId: 1003, value: 10 }, { nutrientId: 1005, value: 10 }, { nutrientId: 1004, value: 2 }] }] });
      return r.abort(); });
    await p.goto(url); await p.evaluate(l => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: l, lastBackup: new Date().toISOString() })); localStorage.setItem('ft.settings.v1', JSON.stringify({ provider: 'anthropic', aiKeys: { anthropic: 'test' } })); }, lang);
    await p.goto(url + '?r=1'); await p.waitForTimeout(400); await p.evaluate(seedInPage, poison(athlete(await p.evaluate(() => todayKey())))); await p.goto(url + '?r=2'); await p.waitForTimeout(500);
    return { p, errs, cx, hits: () => p.evaluate(() => ({ ran: [...new Set(window.__hit || [])], drawn: [...document.querySelectorAll('b.hostile, img[src="x"]')].slice(0, 4).map(e => (e.closest('[id]') || {}).id) })) }; };
  const clean = h => !h.ran.length && !h.drawn.length;

  // every page, and one tap on each different kind of button on it
  const walk = async (lang, pages) => { const f = await phone(lang), found = {};
    for(const h of pages){
      await f.p.evaluate(x => { document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); location.hash = '#' + x; }, h); await f.p.waitForTimeout(120);
      await f.p.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), kind = e => e.id || [...e.attributes].map(a => a.name).filter(n => n.startsWith('data-')).join() + '|' + e.className, seen = new Set(), t0 = Date.now();
        const pg = document.querySelector('section.page:not(.hide)'), no = /del|clear|wipe|reset|erase|import|cam|scan|photo|mic|tab|nav|finish/i;
        for(const e of [...pg.querySelectorAll('button, [role=button], summary, .row')]){ if(Date.now() - t0 > 2600) break; const k = kind(e); if(seen.has(k) || no.test(k) || !e.offsetParent) continue; seen.add(k); try{ e.click(); }catch(x){} await wait(25); document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); } });
      const r = await f.hits(); if(!clean(r)) found[h] = r; }
    ok(!Object.keys(found).length, `${lang}: ${pages.length} pages and their buttons, nothing ran (${pages.join(', ')})`, found); await f.cx.close(); };

  const outside = async () => { const f = await phone('en');
    await f.p.evaluate(async () => { await lookup('5201234567890'); }); await f.p.waitForTimeout(250); ok(clean(await f.hits()), 'a scanned product with an attack in its name', await f.hits());
    await f.p.evaluate(() => document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')));
    await f.p.evaluate(async () => { scanCtx = 'log'; await lookup('5201234567890'); }); await f.p.waitForTimeout(250); ok(clean(await f.hits()), '… and logged straight away', await f.hits());
    const w = await f.p.evaluate(x => { const r = wkUnpack(wkPack({ type: 'push', name: x, exercises: [{ exId: 'mine', sets: 3, reps: x }] }, () => ({ en: x, h: 'chest', e: 'db', p: 'push', rest: 90 }))); return r && r.name; }, bad('wk')); ok(typeof w === 'string', 'a shared workout can be read');
    const talk = await f.p.evaluate(async x => { Coach.open('chef'); [x, '**' + x + '**', '- ' + x, '# ' + x, '[a](javascript:window.__hit=["link"])', '| a | b |\n|---|---|\n| ' + x + ' | ' + x + ' |', '`' + x + '`', '1. ' + x].forEach(s => Coach.post('chef', s)); await new Promise(r => setTimeout(r, 400));
      const l = document.getElementById('coachList'); return { said: [...l.querySelectorAll('.ctext')].filter(e => /hostile|javascript/.test(e.textContent)).length, bad: l.querySelectorAll('img[src="x"], script, iframe, b.hostile, a[href^="javascript"]').length, ai: !!l.querySelector('.caisay') && [...l.querySelectorAll('.cname small')].some(x => x.textContent === t('coachLblSub')) }; }, bad('ai'));
    ok(talk.said === 8 && talk.bad === 0 && clean(await f.hits()), 'an AI answer is only text, never a picture, a script or a code link', talk); ok(talk.ai, 'the chat says that it is an AI'); await f.cx.close(); };
  try{ await Promise.all([walk('en', PAGES.slice(0, 9)), walk('en', PAGES.slice(9)), walk('el', PAGES), outside()]); }catch(e){ ok(false, 'the test ran to the end: ' + String(e.message).slice(0, 400)); }
  await b.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
