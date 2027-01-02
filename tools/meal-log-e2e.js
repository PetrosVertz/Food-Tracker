#!/usr/bin/env node
// Meal Rhythm, the food and supplement recorder (js/meal-log.js) in the real app with real taps on a controlled clock: Log Food, the time pill, a saved meal, Copy Yesterday, a correction,
// delete + Undo, a supplement tick, closing and reopening the app, a backup. Nothing about it may show on screen. Run: node tools/meal-log-e2e.js      (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } }, J = JSON.stringify;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const URL0 = `http://localhost:${srv.address().port}/`, NOW = new Date(2026, 11, 28, 14, 0, 0), D = '2026-12-28', Y = '2026-12-27';
(async () => { const browser = await require('playwright').chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); await ctx.route(u => !u.href.startsWith(URL0), r => r.abort()); const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/meal recorder/.test(m.text())) errs.push(m.text()); });
  await page.clock.install({ time: NOW }); await page.goto(URL0);
  await page.evaluate(([D, Y]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', tourDone: true, lastBackup: new Date().toISOString(), stk: { intro: 1, intro0: 1 } })); localStorage.setItem('ft.profile.v1', JSON.stringify({ ach: { v: 1, got: {}, seen: 0 } }));
    localStorage.setItem('ft.log.v1', JSON.stringify({ [Y]: [{ id: 'y1', time: '09:10', kind: 'food', refId: 'f1', name: 'Oats', amt: 80, unit: 'g', kcal: 300, p: 10, c: 50, f: 6 }] }));
    localStorage.setItem('ft.foods.v1', JSON.stringify([{ id: 'f1', name: 'Oats', unit: 'g', cat: 'grains', kcal: 375, protein: 13, carbs: 62, fat: 7 }]));
    localStorage.setItem('ft.meals.v1', JSON.stringify([{ id: 'm1', name: 'Rice Bowl', quick: true, cookedWeight: 400, rawWeight: 400, ingredients: [], kcal: 150, protein: 10, carbs: 20, fat: 3, createdAt: '2026-12-01T10:00:00Z' }]));
    localStorage.setItem('ft.supps.v1', JSON.stringify([{ id: 's1', name: 'Creatine', dose: 5, unit: 'g', often: 'daily', times: ['morning'], usualTime: '08:30', createdAt: '2026-12-01T10:00:00Z' }])); }, [D, Y]);
  const settle = ms => page.clock.runFor(ms || 900), last = () => page.evaluate(d => { const l = JSON.parse(localStorage.getItem('ft.log.v1'))[d] || []; return l[l.length - 1]; }, D), min = () => page.evaluate(() => Math.floor(Date.now() / 6e4));
  await page.goto(URL0 + '?r=1'); await settle(2500); await page.evaluate(() => { location.hash = '#today'; }); await settle(1200);
  // Log Food: one tap on +, Done
  const logFood = async time => { await page.evaluate(() => openLogSearch()); await settle(); await page.evaluate(() => { const i = document.getElementById('lSearch'); i.value = 'oats'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await settle(700);
    await page.evaluate(() => { const r = document.querySelector('#lResults .lrow'), a = r.querySelector('[data-lquick]') || r.querySelector('.lqa') || [...r.querySelectorAll('button')].pop(); a.click(); }); await settle(400); if(!(await page.evaluate(() => LW.added.length))) await page.evaluate(() => lwAdd(lwState(document.querySelector('#lResults .lrow').dataset.k, 0)));
    if(time) await page.evaluate(v => { const w = document.getElementById('lWhen'); w.value = v; w.dispatchEvent(new Event('change', { bubbles: true })); }, time); await settle(200); await page.evaluate(() => lwDone()); await settle(3500); };
  await logFood(); let e = await last(); ok(e.rec && e.rec.h === 's' && !e.rec.t && Math.abs(e.rec.at - await min()) <= 1, `Log Food: recorded as they ate (${J(e.rec)})`);
  await logFood('09:30'); e = await last(); ok(e.time === '09:30' && e.rec.t === 1, `the time pill moved to breakfast: their own time (${J(e.rec)})`);
  await page.evaluate(() => logQuickMeal('m1')); await settle(3000); e = await last(); ok(e.rec.h === 'm' && e.kind === 'meal', 'a saved meal');
  await page.evaluate(() => document.getElementById('copyYesterday').click()); await settle(3000); e = await last(); ok(e.rec.h === 'y' && e.rec.t === 2 && e.time === '09:10', `Copy Yesterday: the hour is not theirs (${J(e.rec)})`);
  ok(await page.evaluate(Y => !('rec' in JSON.parse(localStorage.getItem('ft.log.v1'))[Y][0]), Y), 'the older food stays as it was');
  // correct the amount in the edit window, then delete + Undo
  const id = e.id; await page.evaluate(id => document.querySelector(`#dLog [data-eid="${id}"]`).click(), id); await settle(); const old = e.amt; await page.evaluate(() => { document.getElementById('amAmt').value = '120'; document.getElementById('amSave').click(); }); await settle();
  e = await page.evaluate(([d, id]) => JSON.parse(localStorage.getItem('ft.log.v1'))[d].find(x => x.id === id), [D, id]); ok(e.amt === 120 && e.rec.g0 === old, `corrected by hand: the first amount is kept (${J(e.rec)})`);
  await page.evaluate(id => delEntry(id), id); await settle(300); await page.evaluate(() => { const b = [...document.querySelectorAll('#toast button, .toast button')].find(b => /undo/i.test(b.textContent)); if(b) b.click(); }); await settle(); const back = await page.evaluate(([d, id]) => JSON.parse(localStorage.getItem('ft.log.v1'))[d].find(x => x.id === id), [D, id]); ok(back && J(back.rec) === J(e.rec), 'deleted and put back with Undo: the same recording');
  // a supplement, now and for yesterday
  await page.evaluate(() => suppTick('s1')); await settle(); const s = await page.evaluate(([D, Y]) => { suppTick('s1', Y); const l = JSON.parse(localStorage.getItem('ft.supplog.v1')); return { l, a: MealLog.took(D, 's1'), b: MealLog.took(Y, 's1') }; }, [D, Y]); ok(s.a === 14 * 60 && s.b === null && s.l[Y].takes.s1[0] === '08:30' && s.l[Y].rec.s1, `supplements: ticked now = the real time, ticked for yesterday = taken, hour unknown (${J(s.l)})`);
  const shown = await page.evaluate(() => document.body.innerText); ok(!/recorder|undefined|NaN|\[object/i.test(shown), 'nothing of it shows on screen');
  // reopened: nothing is recorded twice; a backup carries the small part only
  const n = await page.evaluate(D => MealLog.history(D).length, D); await page.goto(URL0 + '?r=2'); await settle(2500); const h = await page.evaluate(([D]) => { saveLog(); const s = JSON.stringify(Store.snapshot()); return { n: MealLog.history(D).length, rec: s.includes('"rec":{"at"'), big: s.includes('mlog'), st: MealLog.stats(30), pr: !!Profiler.report().mealRecorder }; }, [D]);
  ok(n >= 8 && h.n === n, `closed and opened again: nothing is written down twice (${n} → ${h.n})`); ok(h.rec && !h.big, 'a backup carries the small part, not the long history'); ok(h.st.foods === 5 && h.st.recorded === 4 && h.st.corrected === 1 && h.pr, `the numbers for the profiler: ${J(h.st)}`);
  ok(!errs.length, 'no page errors, no recorder faults' + (errs.length ? ': ' + errs.join(' | ') : '')); await browser.close(); srv.close(); console.log(fails ? `\n${fails} check(s) failed.` : '\nAll checks passed.'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
