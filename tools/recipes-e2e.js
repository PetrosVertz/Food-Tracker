#!/usr/bin/env node
// Refinement Patch 40 (#69): Recipes 2.0. Preset tiles, preview with servings, labelled nutrition, explicit save, one-serving log, shopping, bad AI answer refused. Real app in Playwright, fake AI. Run: node tools/recipes-e2e.js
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
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${port}/`);
  await p.evaluate(() => { localStorage.clear();
    localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));
    localStorage.setItem('ft.profile.v1', JSON.stringify({ ach: { v: 1, got: {}, seen: 0 } }));
    localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: 'dark' }, stk: { intro: 1 } })); });
  await p.addInitScript(() => { window.__libAll = true; });   // Recipes is hidden for now (owner, 8 Dec): this test switches it back on to keep it working
  await p.goto(`http://localhost:${port}/?r=1`); await sleep(1200);
  const go = async h => { await p.evaluate(h => { location.hash = h; }, h); await sleep(700); };
  let s;
  // ---- pure rules
  s = await p.evaluate(() => { const ps = Recipes.presets(); return { n: ps.length, allMatched: ps.every(r => Recipes.nutrition(r, r.servings).complete), bad: ps.filter(r => !Recipes.nutrition(r, r.servings).complete).map(r => r.id + ':' + Recipes.nutrition(r, r.servings).missing), kcal: ps.map(r => Recipes.nutrition(r, r.servings).kcal),
    v1: Recipes.validate({ title: 'X', ingredients: [{ name: 'a', grams: 10 }], steps: ['one', 'two'] }).ok, v2: Recipes.validate({ title: 'X', ingredients: [{ name: 'a', grams: 10 }, { name: 'b', grams: -5 }], steps: ['one', 'two'] }).ok,
    v3: Recipes.validate({ title: 'X', ingredients: [{ name: 'a', grams: 10 }, { name: 'b', grams: 5 }], steps: ['only'] }).ok, v4: Recipes.validate('nope').ok,
    v5: Recipes.validate({ title: 'X', servings: 2, perServing: { kcal: 9999 }, ingredients: [{ name: 'a', grams: 10 }, { name: 'b', grams: 5 }], steps: ['one', 'two'] }) }; });
  ok(s.n >= 8 && s.allMatched, `presets: ${s.n} recipes, every ingredient found in the food list ${s.bad.join(' ')}`);
  ok(s.kcal.every(k => k > 150 && k < 1100), `preset calories per serving are plausible (${s.kcal.join(', ')})`);
  ok(!s.v1 && !s.v2 && !s.v3 && !s.v4 && s.v5.ok && s.v5.recipe.perServing === undefined, 'validation refuses 1 ingredient, negative amount, 1 step, non-object; AI macro numbers are dropped');
  // ---- tiles + preview (offline: no AI involved)
  await go('#meals');
  s = await p.evaluate(() => ({ tiles: document.querySelectorAll('#rpGrid .rptile').length, vis: document.getElementById('rpGrid').getBoundingClientRect().width > 0 }));
  ok(s.tiles >= 8 && s.vis, `Recipes tab shows ${s.tiles} preset tiles`);
  await p.click('#rpGrid [data-rp="p-chicken-rice"]'); await sleep(500);
  s = await p.evaluate(() => ({ open: document.getElementById('ovRecipe').classList.contains('open'), txt: document.getElementById('rBody').innerText, yes: document.getElementById('rYes').textContent, shop: !document.getElementById('rShop').classList.contains('hide') }));
  ok(s.open && /Chicken and Rice Bowl/.test(s.txt) && /400 g/.test(s.txt) && /worked out from your food list/.test(s.txt) && /steps/i.test(s.txt) && /min/.test(s.txt), 'preview: ingredients with amounts, per-serving macros labelled, steps, time');
  const k1 = await p.evaluate(() => Recipes.nutrition(RV.r, 2).kcal);
  await p.click('#rBody [data-rvn="1"]'); await sleep(200);
  s = await p.evaluate(() => ({ n: RV.n, txt: document.getElementById('rBody').innerText, kcal: Recipes.nutrition(RV.r, RV.n).kcal }));
  ok(s.n === 3 && /600 g/.test(s.txt) && s.kcal === k1, `servings 2 → 3 scales amounts (400 → 600 g) and keeps per-serving calories (${k1})`);
  ok(!(await p.evaluate(() => meals.length)), 'nothing saved or logged by opening / adjusting');
  // ---- shopping
  await p.click('#rShop'); await sleep(300);
  s = await p.evaluate(() => ({ g: groc.map(x => x.name), toast: (document.getElementById('toast') || {}).innerText }));
  ok(s.g.length === 4, `shopping: 4 ingredients added (${s.g.join(', ')})`);
  await p.click('#rShop'); await sleep(300); ok((await p.evaluate(() => groc.length)) === 4, 'shopping again adds no duplicates');
  // ---- save
  await p.click('#rYes'); await sleep(600);
  s = await p.evaluate(() => ({ n: meals.length, m: meals[0], list: document.getElementById('mList').innerText, log: JSON.stringify(dayLog) }));
  ok(s.n === 1 && s.m.recipe.servings === 3 && s.m.recipe.steps.length === 5 && s.m.ingredients.every(i => i.ref && i.grams > 0) && /Chicken and Rice/.test(s.list) && s.log === '{}', 'save: one Recipes record (3 servings, 5 steps, real food refs); nothing logged');
  // ---- log one serving with confirmation
  await p.click('#mList [data-mid]'); await sleep(500);
  ok(await p.evaluate(() => !document.getElementById('mdLogRow').classList.contains('hide')), 'saved recipe has Log One Serving');
  await p.click('#mdLog'); await sleep(300); await p.click('#askNo'); await sleep(300);
  ok(await p.evaluate(() => !Object.keys(dayLog).length), 'cancelling the confirmation logs nothing');
  await p.evaluate(() => open('ovMeal')); await sleep(200); await p.click('#mdLog'); await sleep(300); await p.click('#askYes'); await sleep(500);
  s = await p.evaluate(() => { const e = (dayLog[todayKey()] || [])[0], m = meals[0]; return { e, expect: Math.round(Recipes.nutrition({ ...m.recipe, ingredients: m.recipe.ingredients.map(i => ({ ...i, name_en: i.name })) }, 3).kcal || 0), kcal: m.total.kcal / 3 }; });
  ok(s.e && Math.abs(s.e.kcal - s.kcal) <= 2, `one serving logged after confirmation (${s.e && s.e.kcal} kcal ≈ ${Math.round(s.kcal)})`);
  // ---- AI: bad answer refused, good answer previewed and savable, no AI macros used
  await go('#meals');
  const ai = async ans => { await p.evaluate(a => { Supervisor.ask = async () => a; }, ans); await p.click('#cookSuggestBtn'); await sleep(400); await p.fill('#sgIn', 'high protein, 20 minutes'); await p.click('#sgGo'); await sleep(700); };
  const before = await p.evaluate(() => meals.length);
  await ai({ title: 'Broken', steps: [], ingredients: [] });
  s = await p.evaluate(() => ({ open: document.getElementById('ovRecipe').classList.contains('open'), n: meals.length }));
  ok(!s.open && s.n === before, 'AI answer without ingredients/steps: no recipe shown, nothing saved');
  await p.evaluate(() => { close('ovSuggest'); });
  await ai({ title: 'Egg Rice Plate', servings: 2, minutes: 15, perServing: { kcal: 99999, protein: 1, carbs: 1, fat: 1 },
    ingredients: [{ name: 'Eggs', name_en: 'egg', grams: 200 }, { name: 'White rice, dry', name_en: 'white rice', grams: 140 }, { name: 'Olive oil', name_en: 'olive oil', grams: 10 }], steps: ['Cook the rice.', 'Scramble the eggs in the oil.', 'Combine.'] });
  s = await p.evaluate(() => ({ open: document.getElementById('ovRecipe').classList.contains('open'), txt: document.getElementById('rBody').innerText, n: meals.length }));
  ok(s.open && /Egg Rice Plate/.test(s.txt) && /AI recipe/.test(s.txt) && !/99999/.test(s.txt) && s.n === before, 'AI recipe preview: AI macro numbers ignored, nothing saved yet');
  await p.click('#rYes'); await sleep(600);
  s = await p.evaluate(() => ({ n: meals.length, last: meals[meals.length - 1] }));
  ok(s.n === before + 1 && s.last.name === 'Egg Rice Plate' && s.last.recipe.source === 'ai' && s.last.kcal < 500, 'AI recipe saved only after Save Recipe; macros come from the food list');
  // ---- unknown ingredient → estimate label, goes to the Cook form instead of a silent save
  await go('#meals');
  await ai({ title: 'Mystery Dish', servings: 1, ingredients: [{ name: 'Zorblax root', name_en: 'zorblax', grams: 100 }, { name: 'Eggs', name_en: 'egg', grams: 100 }], steps: ['Do one thing.', 'Do another.'] });
  s = await p.evaluate(() => document.getElementById('rBody').innerText); ok(/Estimate/.test(s) && /Zorblax/i.test(s), 'unknown ingredient: labelled Estimate and named');
  await p.click('#rYes'); await sleep(700);
  s = await p.evaluate(() => ({ n: meals.length, cook: document.getElementById('ovCook').classList.contains('open'), name: document.getElementById('cName').value }));
  ok(s.n === before + 1 && s.cook && s.name === 'Mystery Dish', 'not fully matched: opens the Cook form to pick the food, not saved yet');
  // ---- edit + delete saved recipe still work (existing Cook form)
  await p.evaluate(() => { close('ovCook'); }); await go('#meals');
  const id = await p.evaluate(() => meals[0].id); await p.evaluate(id => openMeal(id), id); await sleep(300); await p.click('#mdEdit'); await sleep(600);
  s = await p.evaluate(() => ({ cook: document.getElementById('ovCook').classList.contains('open'), name: document.getElementById('cName').value, del: !document.getElementById('cDelete').classList.contains('hide') }));
  ok(s.cook && /Chicken/.test(s.name) && s.del, 'saved recipe opens for editing with Delete available');
  // ---- Greek + no page errors
  await p.evaluate(() => { close('ovCook'); lang = 'el'; applyLang && applyLang(); renderAll(); }); await go('#meals');
  s = await p.evaluate(() => document.querySelector('#rpGrid .rptile b').textContent); ok(/[Α-Ωα-ω]/.test(s), `Greek preset titles (${s})`);
  s = await p.evaluate(() => { const a = Recipes.presets().map(r => Recipes.nutrition(r, r.servings).kcal); lang = 'en'; return { el: a, en: Recipes.presets().map(r => Recipes.nutrition(r, r.servings).kcal) }; });
  ok(JSON.stringify(s.el) === JSON.stringify(s.en), `Greek and English presets give the same calories (${s.el.join(', ')})`);
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await p.screenshot({ path: process.env.RP_SHOT || '/tmp/claude-0/s/recipes.png' });
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed.'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crash: ' + e.message); process.exit(1); });
