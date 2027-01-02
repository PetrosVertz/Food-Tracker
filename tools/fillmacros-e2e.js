#!/usr/bin/env node
// Refinement Patch 26 (#63, Q25 / final clarification): Fill My Macros cards waiting for Add are grey "would land here" parts of the bars only,
// never eaten; Add turns one into a real diary entry once; the first real food log on a later day deletes the earlier days' waiting cards.
// Real app (Playwright). Run: node tools/fillmacros-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
const shots = (() => { const i = process.argv.indexOf('--shots'); return i > -1 ? process.argv[i + 1] : null; })();

(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const boot = async (p, o = {}) => { await p.goto(`http://localhost:${port}/`);
    await p.evaluate(o => { localStorage.clear();
      localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ ach: { v: 1, got: {}, seen: 0 } }));
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 } })); }, o);
    await p.goto(`http://localhost:${port}/?r=1`); await sleep(1200); };
  const reload = async p => { await p.reload(); await sleep(1200); };
  const go = async (p, h, ms = 700) => { await p.evaluate(h => { location.hash = h; }, h); await sleep(ms); };
  // seeds: targets, a confirmed entry and waiting cards on day A (2 days ago), day B (yesterday) and today
  const seed = (p, small) => p.evaluate(small => {
    const T = todayKey(), A = addDays(T, -2), B = addDays(T, -1), sz = small ? 1 : 1;
    targets = { goal: 'bulk', bw: 80, gym: { k: 2500, p: small ? 60 : 160, c: 300, f: 80 }, rest: { k: 2500, p: small ? 60 : 160, c: 300, f: 80 } }; Store.save('targets', targets);
    const it = (n, g) => ({ name: n, name_en: n, grams: g * sz, from: 'foods' });
    plans = {
      [A]: { meals: [{ time: '12:00', title: 'A lunch', items: [it('Chicken breast', 200), it('Rice', 150)] }, { time: '18:00', title: 'A snack', items: [it('Banana', 120)] }] },
      [B]: { meals: [{ time: '13:00', title: 'B lunch', items: [it('Chicken breast', 150), it('Banana', 100)] }] },
      [T]: { meals: [{ time: '20:00', title: 'Dinner', items: [it('Chicken breast', 250), it('Rice', 200), it('Banana', 100)] }] } };
    Store.save('plans', plans);
    dayLog = { [A]: [{ id: 'cA', time: '09:00', kind: 'meal', name: 'Oats A', amt: 100, unit: 'g', kcal: 380, p: 13, c: 60, f: 7 }],
      [T]: [{ id: 'cT', time: '08:00', kind: 'meal', name: 'Eggs', amt: 100, unit: 'g', kcal: 150, p: 12, c: 1, f: 10 }] };
    saveLog(); curDay = T; renderAll(); return { T, A, B };
  }, small);
  const state = p => p.evaluate(() => ({ plans: JSON.stringify(plans), log: JSON.stringify(dayLog), tot: dayTotals(curDay), pend: planPending(curDay), cards: document.querySelectorAll('#planShow .card.sugg').length,
    kcalTxt: document.querySelector('#dTotals .kcnum').firstChild.textContent,
    bars: ['p', 'c', 'f'].map(k => { const r = document.querySelector(`#dTotals .mrow.hero.${k}`), i = r.querySelector('.hbar i'), g = r.querySelector('.hbar .hproj');
      return { k, w: parseFloat(i.style.width), pw: g ? parseFloat(g.style.width) : null, txt: r.querySelector('.hbar em').textContent }; }) }));

  for(const [w, h, light] of [[390, 844, false], [320, 568, true]]){
    const p = await browser.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(e.message));
    await boot(p, { light }); await go(p, '#today');
    const D = await seed(p); await sleep(1700);   // owner 17 Dec: new foods land one by one and the bar numbers count up (about 1.5 s)
    let s = await state(p);
    const eggs = { p: 12, c: 1, f: 10 };
    // matched cards: the test needs the built-in foods to match
    ok(s.cards === 3 && s.pend.p > 50 && s.pend.c > 50, `${w}: today's three waiting cards show and have macros (P ${Math.round(s.pend.p)} C ${Math.round(s.pend.c)})`);
    // no actual contribution
    ok(s.tot.p === eggs.p && s.tot.c === eggs.c && s.tot.f === eggs.f && s.kcalTxt.trim() === '150', `${w}: totals and calories are the eaten entry only (${s.kcalTxt})`);
    ok(s.bars.every(b => b.txt.trim().startsWith(String(eggs[b.k]) + ' /') || b.txt.includes(`${eggs[b.k]} /`)), `${w}: bar numbers are eaten-only (${s.bars.map(b => b.txt).join(' | ')})`);
    ok(s.bars.every(b => b.pw !== null && b.pw > b.w), `${w}: every macro bar has a grey part past its fill (${s.bars.map(b => b.k + ' ' + b.w.toFixed(1) + '→' + (b.pw || 0).toFixed(1)).join(', ')})`);
    { const tg = await p.evaluate(() => targetFor(curDay)); const exp = Math.min(100, (eggs.p + s.pend.p) / tg.p * 100);
      ok(Math.abs(s.bars[0].pw - exp) < 0.6, `${w}: grey protein part ends where the cards would land (${s.bars[0].pw.toFixed(1)} ≈ ${exp.toFixed(1)}%)`); }
    // Athlete OS / RECOVERY+ read the diary only
    { const a = await p.evaluate(() => { try{ AthleteState._clear && AthleteState._clear(); const n = AthleteState.get('nutrition'); return n && n.eaten; }catch(e){ return 'err ' + e.message; } });
      ok(a && a.protein === eggs.p && a.kcal === 150, `${w}: Athlete OS nutrition.eaten is the eaten entry only (P ${a && a.protein}, ${a && a.kcal} kcal)`); }
    // contrast of the bar number over the grey part
    { const cr = await p.evaluate(() => { const r = document.querySelector('#dTotals .mrow.hero.c'), g = r.querySelector('.hproj'), em = r.querySelector('.hbar em');
        const cv = document.createElement('canvas').getContext('2d'), rgb = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const L = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
        const a = L(rgb(getComputedStyle(em).color)), b = L(rgb(getComputedStyle(g).backgroundColor)); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); });
      ok(cr >= 4.5, `${w} ${light ? 'light' : 'dark'}: bar numbers read at ${cr.toFixed(2)}:1 over the grey part (≥ 4.5)`); }
    if(shots){ fs.mkdirSync(shots, { recursive: true }); await p.evaluate(() => document.getElementById('dTotals').scrollIntoView()); await p.screenshot({ path: path.join(shots, `fill-${w}-${light ? 'light' : 'dark'}.png`) }); }

    // opening the app, browsing history, staging in Log Food and closing without Done: nothing deleted
    const before = s.plans;
    await reload(p); await go(p, '#today');
    ok((await state(p)).plans === before, `${w}: reopening the app deletes nothing`);
    await p.evaluate(D => { curDay = D.A; renderAll(); }, D); await sleep(200);
    ok(await p.evaluate(() => document.querySelectorAll('#planShow .card.sugg').length === 3), `${w}: browsing day A still shows its waiting cards`);
    await p.evaluate(D => { curDay = D.T; renderAll(); }, D); await sleep(200);
    await p.evaluate(() => openLogSearch()); await sleep(400); await p.fill('#lSearch', 'banana'); await sleep(500);
    await p.click('#ovLog .lrow [data-lplus]'); await sleep(300);
    await p.evaluate(() => close('ovLog')); await sleep(400);
    s = await state(p);
    ok(s.plans === before && s.tot.p === eggs.p, `${w}: staging a food and closing Log Food without Done changes nothing`);

    // partial confirmation on today: Add one card
    const p0 = s.pend.p;
    const add = await p.evaluate(() => { const b = document.querySelector('#planShow [data-plog]'); const i = +b.dataset.plog, j = +b.dataset.pj; const it = plans[curDay].meals[i].items[j];
      const x = macrosFor(planItemInfo(it, false).per, Number(it.grams)); planAddItem(i, j); return x; });
    await sleep(300); s = await state(p);
    ok(s.cards === 2, `${w}: Add takes that one card off the waiting list (2 left)`);
    ok(Math.abs(s.tot.p - (eggs.p + add.p)) < 0.05, `${w}: its protein is now eaten once (${s.tot.p} = ${eggs.p} + ${add.p})`);
    ok(Math.abs(s.pend.p - (p0 - add.p)) < 0.05, `${w}: and left the grey part (no double counting: ${s.pend.p.toFixed(1)})`);
    { const n = await p.evaluate(() => (dayLog[curDay] || []).length); ok(n === 2, `${w}: exactly one new diary entry (${n})`); }
    // owner 9 Dec 2026: removing a suggestion takes its grey part off the bars at once (it stayed until something else redrew the page); Undo brings it back
    { const gp = () => p.evaluate(() => parseFloat(document.querySelector('#dTotals .mrow.hero.p .hbar .hproj')?.style.width || '0'));
      const g0 = await gp(), u = await p.evaluate(() => { const b = document.querySelector('#planShow [data-plog]'), i = +b.dataset.plog, j = +b.dataset.pj, it = plans[curDay].meals[i].items[j];
        const x = macrosFor(planItemInfo(it, false).per, Number(it.grams)); let undo = null; const tw = window.toast; window.toast = (m, l, fn) => { undo = fn; }; planDropItem(i, j); window.toast = tw; window.__undo = undo; return x.p; });
      await sleep(200); const g1 = await gp();
      ok(u > 0 && g1 < g0 - 0.5, `${w}: removing a suggestion shrinks the grey protein part at once (${g0.toFixed(1)}% → ${g1.toFixed(1)}%)`);
      await p.evaluate(() => window.__undo()); await sleep(200); const g2 = await gp();
      ok(Math.abs(g2 - g0) < 0.2, `${w}: Undo puts the grey part back (${g2.toFixed(1)}%)`); }
    // that Add was the first real log today, and today is later than A and B: their waiting cards are gone
    const pl = await p.evaluate(() => plans);
    ok(!pl[D.A] || !(pl[D.A].meals || []).some(m => (m.items || []).some(it => it.logged !== true)), `${w}: day A's waiting cards were deleted by today's first log`);
    ok(!pl[D.B] || !(pl[D.B].meals || []).some(m => (m.items || []).some(it => it.logged !== true)), `${w}: day B (multi-day gap: A and B together) too`);
    ok((pl[D.T].meals[0].items || []).filter(it => !it.logged).length === 2, `${w}: today's two other waiting cards stay`);
    ok(await p.evaluate(D => (dayLog[D.A] || []).length === 1 && dayLog[D.A][0].id === 'cA', D), `${w}: day A's eaten food stays untouched`);
    ok(pl[D.A] && (pl[D.A].skip || []).includes('Rice') && (pl[D.A].skip || []).includes('Banana'), `${w}: the left-out names are remembered for the coach (skip list)`);
    // repeat: a second log changes nothing more in plans
    const after1 = JSON.stringify(pl);
    await p.evaluate(() => { const e = { id: 'q2', time: '15:00', kind: 'quick', name: 'Snack', amt: 1, unit: 'g', kcal: 100, p: 5, c: 10, f: 3 }; dayLog[curDay].push(e); saveLog(); return planRollover(); });
    ok(await p.evaluate(() => JSON.stringify(plans)) === after1, `${w}: a second log deletes nothing more (idempotent)`);
    // restart: still the same after a reload
    await reload(p); await go(p, '#today');
    ok(await p.evaluate(() => JSON.stringify(plans)) === after1 && (await state(p)).cards === 2, `${w}: after a restart, the cleanup stays and today's 2 cards are still waiting`);
    // history: day A shows only nothing waiting
    await p.evaluate(D => { curDay = D.A; renderAll(); }, D); await sleep(200);
    ok(await p.evaluate(() => document.querySelectorAll('#planShow .card.sugg').length === 0), `${w}: day A now shows no waiting cards`);
    await p.evaluate(D => { curDay = D.T; renderAll(); }, D); await sleep(200);
    await p.close();
  }

  // over-target projection: the grey part stops at the bar end and the number still shows only what was eaten
  { const p = await browser.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    await boot(p); await go(p, '#today'); await seed(p, true); await sleep(1700);   // the numbers count up first (owner 17 Dec)
    const s = await state(p);
    ok(s.bars[0].pw === 100 && s.bars[0].txt.includes('12 / 60'), `over target: grey protein part is capped at the bar end, number stays ${s.bars[0].txt}`);
    ok(s.tot.p === 12, 'over target: totals still eaten-only');
    // first log of a later day when there is NO earlier plan left: a no-op, never throws
    await p.evaluate(() => { plans = {}; Store.save('plans', plans); }); ok(await p.evaluate(() => planRollover()) === false, 'nothing to clean: no write, no error');
    await p.close(); }

  // the cleanup is by the real calendar day (a log today on a past day in history also counts; future plans stay)
  { const p = await browser.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    await boot(p); await go(p, '#today'); const D = await seed(p);
    await p.evaluate(D => { const F = addDays(D.T, 2); plans[F] = { meals: [{ time: '12:00', title: 'F', items: [{ name: 'Banana', grams: 100 }] }] }; Store.save('plans', plans); }, D);
    // Quick Add path (real UI function) on today
    await p.evaluate(() => { dayLog[curDay].push({ id: 'qa', time: '10:00', kind: 'quick', name: 'Quick', amt: 1, unit: 'g', kcal: 50, p: 1, c: 5, f: 1 }); saveLog(); planRollover(); });
    const pl = await p.evaluate(() => plans);
    ok(!JSON.stringify(pl[D.A] || {}).includes('"logged":false') && (!pl[D.B] || !pl[D.B].meals.length), 'earlier days cleaned');
    ok(pl[addDays_(D.T, 2)] && pl[addDays_(D.T, 2)].meals.length === 1 && pl[D.T].meals[0].items.length === 3, 'today and future-day cards are kept');
    await p.close(); }

  // Engines 1.0 fix 2: the AI's ideas and recipes are checked against the allergies before they are shown (the AI is told, but its answer is not trusted)
  for(const light of [false, true]){ const p = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: shots ? 2 : 1 }); p.on('pageerror', e => errs.push(e.message));
    let answer = {}, asked = ''; await p.route(/generativelanguage\.googleapis\.com/, (route, q) => { asked = q.postData() || '';
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] }) }); });
    await boot(p, { light }); await go(p, '#today'); await seed(p); await sleep(300);
    const it = n => ({ name: n, name_en: n, grams: 100, from: 'foods' }), IDEA = { ok: { title: 'Chicken and Rice', items: [it('Chicken breast'), it('Rice')] }, nut: { title: 'Bowl', items: [it('Banana'), it('Walnuts')] }, pork: { title: 'Pork Chop', items: [it('Pork chop')] } };
    const fill = async (allergies, avoid, titles) => { answer = { pick: false, tip: '', meals: titles.map(k => ({ time: '20:00', kcal: 400, protein: 30, carbs: 40, fat: 8, why: '', ...IDEA[k] })) };
      const r = await p.evaluate(async ([allergies, avoid]) => { plans = {}; Store.save('plans', plans); renderPlan(); profile.foodPrefs = { allergies, allergyText: '', avoid, avoidText: '' };
      document.getElementById('toastMsg').textContent = ''; document.getElementById('planBtn').click(); for(let i = 0; i < 40 && planCtl; i++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 60));
      return { saved: JSON.stringify(plans[curDay] || null), cards: [...document.querySelectorAll('#planShow .nmt')].map(x => x.textContent), toast: document.getElementById('toastMsg').textContent }; }, [allergies, avoid]); return { ...r, told: /ALLERGIC/.test(asked) }; };
    let r = await fill(['tree_nuts'], [], ['ok', 'nut']);
    ok(r.told && r.cards.join() === 'Chicken breast,Rice' && !/Walnut/.test(r.saved) && /left out because of your allergies: 1 \(Tree Nuts\)/.test(r.toast), `allergy ${light ? 'light' : 'dark'}: the idea with walnuts is not shown or saved, and the app says so (${r.toast})`);
    r = await fill(['tree_nuts'], [], ['nut']); ok(!r.cards.length && r.saved === 'null' && /Every idea had something from your allergy list in it \(Tree Nuts\)/.test(r.toast), 'allergy: only an unsafe idea came back → nothing shown, plain message');
    r = await fill([], ['pork'], ['ok', 'pork']); ok(r.cards.length === 3 && /you avoid: Pork/.test(r.toast), 'avoided food: the idea stays, with a note');
    r = await fill([], [], ['ok', 'nut']); ok(r.cards.length === 4 && !r.toast, 'no food rules: ideas untouched, no message');
    // a recipe from the AI with an allergen never opens; a preset that has it opens with a note
    const rec = await p.evaluate(async () => { profile.foodPrefs = { allergies: ['tree_nuts', 'milk'], allergyText: '', avoid: [], avoidText: '' }; const ing = n => ({ name: n, name_en: n, grams: 100, note: null });
      let out = {}; const ask = Supervisor.ask; Supervisor.ask = async () => ({ title: 'Pasta', servings: 1, minutes: 20, ingredients: [ing('Pasta'), ing('Pesto')], steps: ['Boil.', 'Mix.'] });
      SG.sel.add('pasta'); open('ovSuggest'); document.getElementById('sgGo').click(); await new Promise(r => setTimeout(r, 400)); out.open = document.getElementById('ovRecipe').classList.contains('open'); out.toast = document.getElementById('toastMsg').textContent;
      Supervisor.ask = ask; close('ovSuggest'); await showRecipe(Recipes.presets().find(x => /Oats/.test(x.title)), 'preset'); await new Promise(r => setTimeout(r, 500)); const n = document.querySelector('#rBody .fpwarn'); out.note = n && n.textContent; return out; });
    ok(!rec.open && /Tree Nuts/.test(rec.toast), `allergy: a recipe with pesto is not shown to someone allergic to nuts (${rec.toast})`);
    ok(/your allergy list: Milk/.test(rec.note || ''), `allergy: a preset recipe with milk says so (${rec.note})`);
    if(shots){ fs.mkdirSync(shots, { recursive: true }); await sleep(400); await p.screenshot({ path: path.join(shots, `allergy-recipe-${light ? 'light' : 'dark'}.png`) }); }
    // the Food Coach's ideas use the same door
    const say = await p.evaluate(async () => { const said = [], cards = []; const it = n => ({ name: n, name_en: n, grams: 100 });
      await logQSuggest({ say: x => said.push(x), cards: l => { cards.push(...l); return l; }, ask: async () => ({}) }, 'Two ideas.', [{ title: 'Chicken', items: [it('Chicken breast')] }, { title: 'Nut mix', items: [it('Cashews')] }], 'x', true); return { said, n: cards.length }; });
    ok(say.n === 1 && /left out because of your allergies: 1/.test(say.said[0]) && /^Two ideas\./.test(say.said[0]), `allergy: Food Coach shows the safe idea and says one was left out (${say.said[0].replace(/\n+/g, ' / ')})`);
    await p.close(); }

  // every confirmed log path calls the cleanup (source check, so a new path cannot silently skip it)
  { const src = f => fs.readFileSync(path.join(root, f), 'utf8');
    const t = src('js/today.js'), w3 = src('js/wire/03-fridge-today.js'), fo = src('js/food.js'), me = src('js/meal.js');
    ok(/concat\(list\); saveLog\(\);[^\n]*\n\s*planRollover\(\)/.test(t), 'Log Food Done runs the cleanup');
    ok(/l\.push\(entry\); saveLog\(\); planRollover\(\)/.test(t), 'Quick Add runs the cleanup');
    ok(/Store\.save\('plans', plans\); planRollover\(\); renderAll\(\)/.test(t), 'Fill My Macros Add runs the cleanup (after the card is marked added)');
    ok(/x\.ch\.update\(x\.card, \{ done: msg, undo \}\); planRollover\(\)/.test(t), 'Food Coach Add runs the cleanup');
    ok((w3.match(/planRollover\(\)/g) || []).length === 3, 'amount sheet (log, use + log) and Copy Yesterday run the cleanup');
    ok(/m\.cookedWeight\)+;\n\s*planRollover\(\)/.test(fo), 'Quick Meals log runs the cleanup');
    ok(/push\(e\); saveLog\(\); planRollover\(\)/.test(me), 'Food Coach meal log runs the cleanup');
    ok(!/plans/.test(src('js/recovery-plus.js')) && !/\bplans\b/.test(src('js/athlete/state.js')), 'RECOVERY+ and Athlete OS state never read the Fill My Macros cards');
  }

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

function addDays_(d, n){ const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); }
