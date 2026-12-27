#!/usr/bin/env node
// Week Planner without Advanced + saving past workouts (owner, 24 Dec 2026), in the real app (Playwright). Run: node tools/planner-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http'), pw = require('playwright');
const root = path.join(__dirname, '..'), SHOT = process.env.SHOT; let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), sleep = ms => new Promise(r => setTimeout(r, ms));
const ses = (i, name, exs, tplId) => ({ id: 's' + i, date: day(i + 8), start: day(i + 8) + 'T10:00:00.000Z', end: day(i + 8) + 'T11:00:00.000Z', mins: 60, name, type: 'push', tplId: tplId || null, prs: [], kcal: 200, vol: 100,
  exercises: exs.map(id => ({ exId: id, reps: '8', rest: 90, sets: [1, 2].map(k => ({ id: id + i + k, type: 'N', w: '60', r: '8', done: true })) })) });
(async () => {
  const b = await pw.chromium.launch(), url = `http://localhost:${srv.address().port}/`, errs = [];
  const open = async (o = {}) => { const p = await b.newPage({ viewport: { width: o.w || 390, height: o.h || 844 } }); p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(e.message)); await p.goto(url);
    await p.evaluate(([o, s]) => { localStorage.clear(); const S = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      S('ft.ui.v1', { setupDone: true, lang: o.lang || 'en', wpAdv: true, seedClean053: true, lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 } }); S('ft.profile.v1', { sex: 'm', name: 'T' });
      S('ft.gym.tpl', [{ id: 't1', name: 'Push A', type: 'push', exercises: [{ exId: 'bench', sets: 3, reps: '8', rest: 90 }] }]); S('ft.gym.sessions', s);
      S('ft.gym.plan', { 1: { tpl: 't1', time: '07:00', work: { from: '09:00', to: '17:00' } }, 2: { tpl: 'rest' } }); }, [o, [ses(0, 'Old Push', ['bench', 'ohp'], 'deleted'), ses(1, 'Push A', ['ohp'])]]);
    await p.goto(url + '?r=1'); await sleep(800); await p.evaluate(h => { location.hash = '#' + h; }, o.hash || 'gym-week'); await sleep(900); return p; };
  const shot = (p, n) => SHOT ? p.screenshot({ path: `${SHOT}/${n}.png` }) : null, isOpen = (p, id) => p.evaluate(i => document.getElementById(i).classList.contains('open'), id);

  { const p = await open(), more = wd => p.evaluate(w => Math.round(document.querySelector(`#gPlanV [data-wd="${w}"] .wpmore`).getBoundingClientRect().height), wd), plan = () => p.evaluate(() => JSON.parse(localStorage.getItem('ft.gym.plan')));
    ok(await p.evaluate(() => !document.querySelector('#wpAdv,#gPlanV select') && !/work\b/i.test(document.getElementById('gPlanV').innerText.replace(/Workout/g, ''))), 'no Advanced switch, no Add Work');
    const pill = await p.evaluate(() => { const R = s => document.querySelector('#gPlanV [data-wd="1"] ' + s).getBoundingClientRect(), a = R('.wpadd'), x = R('.wprm'), c = R('.wpclk'), k = document.querySelector('#gPlanV [data-wd="1"]').getBoundingClientRect(); return { in: x.left > a.left && x.right <= a.right && x.top >= a.top && x.bottom <= a.bottom, right: c.left > a.right && c.right < k.right, x: x.width >= 44 && x.height >= 44, h: Math.abs(a.height - c.height) < 1 }; });
    ok(pill.in && pill.right && pill.x && pill.h, 'the cross is inside the workout pill, the time pill on its right ' + JSON.stringify(pill));
    ok(/7:00/.test(await p.textContent('#gPlanV [data-wd="1"] .wpclk')), 'the time pill shows the saved time');
    const same = await p.evaluate(() => { const i = document.querySelector('#gPlanV [data-wd="1"] [data-wptime]'); i.focus(); i.value = '19:30'; i.dispatchEvent(new Event('change', { bubbles: true })); return i.isConnected; });
    const g0 = (await plan())[1]; ok(same && g0.time === '19:30' && g0.tpl === 't1' && g0.work.from === '09:00' && /(19|7):30/.test(await p.textContent('#gPlanV [data-wd="1"] .wpclk')), 'a new time is saved and shown, the time wheel stays open, the rest of the day is kept'); await shot(p, 'time');
    ok(await p.evaluate(() => planFor([0, 1, 2, 3, 4, 5, 6].map(n => addDays(todayKey(), n)).find(d => new Date(d + 'T12:00:00').getDay() === 1)).time === '19:30'), 'the app plans with the new time');
    await p.evaluate(() => { const i = document.querySelector('#gPlanV [data-wd="1"] [data-wptime]'); i.value = ''; i.dispatchEvent(new Event('change', { bubbles: true })); }); ok(!('time' in (await plan())[1]) && (await p.textContent('#gPlanV [data-wd="1"] .wpclk')).trim() === 'Time', 'cleared: the pill says Time');
    await p.evaluate(() => { const i = document.querySelector('#gPlanV [data-wd="1"] [data-wptime]'); i.value = '07:00'; i.dispatchEvent(new Event('change', { bubbles: true })); i.blur(); });
    ok(await more(1) > 40 && await more(2) === 0 && /Push A/.test(await p.textContent('#gPlanV [data-wd="1"] .wpadd')), 'an old planned day shows its workout; a rest day is closed');
    const fr = await p.evaluate(async () => { const m = document.querySelector('#gPlanV [data-wd="2"] .wpmore'), o = []; document.querySelector('#gPlanV [data-wd="2"] [data-wpset="gym"]').click();
      for(let i = 0; i < 40; i++){ await new Promise(requestAnimationFrame); o.push(Math.round(m.getBoundingClientRect().height)); } return o; });
    ok(new Set(fr).size > 4 && fr.every((v, i) => !i || v >= fr[i - 1]) && fr[fr.length - 1] > 40, `Gym: the card opens smoothly (${fr.filter((v, i) => i % 5 === 0).join(' ')})`);
    ok((await p.textContent('#gPlanV [data-wd="2"] .wpadd')).trim() === 'Add Workout Plan' && (await plan())[2].tpl === 'gym', 'pill says Add Workout Plan, day saved as Gym'); await shot(p, 'planner');
    await p.click('#gPlanV [data-wd="2"] .wpadd'); await sleep(700); ok(await isOpen(p, 'ovWpPick') && await p.locator('#wpkBody [data-wptpl]').count() === 1 && await p.locator('#wpkBody [data-wpses]').count() === 2 && await p.locator('#wpkBody [data-wpnew]').count() === 1, 'window: Empty Workout, saved and past workouts'); await shot(p, 'pick');
    await p.click('#wpkBody [data-wptpl]'); await sleep(600); ok(!(await isOpen(p, 'ovWpPick')) && (await plan())[2].tpl === 't1', 'saved workout goes on the day');
    await p.click('#gPlanV [data-wd="2"] [data-wprm]'); await sleep(300); ok((await plan())[2].tpl === 'gym', 'the cross takes the workout off, still a Gym day');
    const was = await p.evaluate(() => localStorage.getItem('ft.gym.sessions'));
    for(const wd of [2, 3]){ if(wd === 3) await p.click('#gPlanV [data-wd="3"] [data-wpset="gym"]'); await sleep(500); await p.click(`#gPlanV [data-wd="${wd}"] .wpadd`); await sleep(600); await p.click('#wpkBody [data-wpses="s0"]'); await sleep(600); }
    const r = await p.evaluate(() => ({ t: JSON.parse(localStorage.getItem('ft.gym.tpl')), g: JSON.parse(localStorage.getItem('ft.gym.plan')) }));
    ok(r.t.length === 2 && r.t[1].name === 'Old Push' && r.t[1].exercises.length === 2 && r.t[1].exercises[0].sets === 2 && r.g[2].tpl === r.t[1].id && r.g[3].tpl === r.t[1].id, 'past workout: saved once, planned on both days');
    ok(was === await p.evaluate(() => localStorage.getItem('ft.gym.sessions')), 'the past workout itself did not change');
    await p.click('#gPlanV [data-wd="4"] [data-wpset="gym"]'); await sleep(500); await p.click('#gPlanV [data-wd="4"] .wpadd'); await sleep(600); await p.click('#wpkBody [data-wpnew]'); await sleep(1200);
    ok(await isOpen(p, 'ovTpl') && await isOpen(p, 'ovExPick'), 'Empty Workout opens the create window on the exercise list');
    await p.evaluate(() => { close('ovExPick'); TP.exercises.push({ exId: 'bench', sets: 3, reps: '8', rest: 90 }); commitTpl('Built Now'); }); await sleep(700);
    ok(await p.evaluate(() => planTpl(4) && planTpl(4).name === 'Built Now'), 'the workout built there goes on that day');
    await p.click('#gPlanV [data-wd="5"] [data-wpset="gym"]'); await sleep(500); await p.click('#gPlanV [data-wd="5"] .wpadd'); await sleep(600); await p.click('#wpkBody [data-wpnew]'); await sleep(1000); await p.evaluate(() => { close('ovExPick'); close('ovTpl'); }); await sleep(600);
    await p.evaluate(() => { openTpl(null); TP.exercises.push({ exId: 'ohp', sets: 3, reps: '8', rest: 90 }); commitTpl('Other'); }); await sleep(500); ok((await plan())[5].tpl === 'gym', 'left without saving: a later new workout does not land on the day');
    const g1 = (await plan())[1]; ok(g1.time === '07:00' && g1.work.from === '09:00', 'old saved time and work hours are kept in the saved data');
    await p.evaluate(() => delTpl('t1')); await sleep(300); ok((await plan())[1].tpl === 'gym', 'deleting a planned workout keeps the Gym day'); await p.evaluate(() => document.querySelector('#toastUndo,#toast button').click()); await sleep(300); ok((await plan())[1].tpl === 't1', 'Undo puts it back on the day');
    await p.click('#gPlanV [data-wd="1"] [data-wpset="rest"]'); await sleep(600); ok(await more(1) === 0, 'Rest closes the card'); await p.close(); }

  { const p = await open({ hash: 'gym-lib', h: 600 }), names = () => p.evaluate(() => JSON.parse(localStorage.getItem('ft.gym.tpl')).map(x => x.name)); const was = await p.evaluate(() => localStorage.getItem('ft.gym.sessions'));
    await shot(p, 'lib'); await p.click('[data-libjump]'); await sleep(900); const top = await p.evaluate(() => document.querySelector('[data-libsec="past"]').getBoundingClientRect().bottom < innerHeight); ok(top, 'the Past Workouts pill brings that list on screen');
    await p.click('.card[data-ses="s0"] [data-sessave]'); await sleep(700); ok(await isOpen(p, 'ovSaveTpl') && !(await isOpen(p, 'ovSummary')) && await p.inputValue('#svName') === 'Old Push', 'save button on a past workout opens the name window'); await shot(p, 'save');
    await p.click('#svSave'); await sleep(700); ok((await names()).join() === 'Push A,Old Push', 'it is in Saved Workouts');
    await p.click('.card[data-ses="s1"] .name'); await sleep(900); await shot(p, 'summary'); await p.click('#smBody [data-smtpl]'); await sleep(700); ok(await p.inputValue('#svName') === 'Push A 2', 'from the opened past workout too; a taken name gets a number');
    await p.click('#svSave'); await sleep(700); ok((await names()).join() === 'Push A,Old Push,Push A 2', 'saved as a third workout'); ok(was === await p.evaluate(() => localStorage.getItem('ft.gym.sessions')), 'the history did not change');
    await p.reload(); await sleep(900); ok(await p.locator('.card[data-tp]').count() === 3, 'still there after a restart'); await p.close(); }

  { const p = await open({ hash: 'gym-rec' }), look = plan => p.evaluate(pl => { Object.keys(gymPlan).forEach(k => delete gymPlan[k]); Object.assign(gymPlan, pl); saveG('plan'); renderAll(); recHelpFill(); const n = RecoveryPlus.compute().next; return { n: n && n.name, tx: document.querySelector('#recHelpBd .radc p').textContent }; }, plan);
    const wd = new Date().getDay(), D = i => (wd + i) % 7, none = await look({ [D(1)]: { tpl: 'gym' }, [D(3)]: { tpl: 'gym' } }), some = await look({ [D(1)]: { tpl: 'gym' }, [D(3)]: { tpl: 't1' } });
    ok(!none.n && none.tx === 'No planned workout to compare with.', 'RECOVERY+: plain Gym days show no next workout'); ok(some.n === 'Push A' && some.tx !== none.tx, 'RECOVERY+: the next day with a workout added is the one shown'); await p.close(); }

  for(const o of [{ light: 1, lang: 'el', w: 320, h: 568 }]){ const p = await open(o); await p.click('#gPlanV [data-wd="2"] [data-wpset="gym"]'); await sleep(600); await p.evaluate(() => { tpls[0].name = 'Push And Biceps Heavy Day'; ui.timeFmt = '12'; renderAll(); }); await sleep(300); await shot(p, 'light-el');
    ok(await p.evaluate(() => { const n = document.querySelector('.wpname').getBoundingClientRect(), k = document.querySelector('#gPlanV [data-wd="1"] .wpplan').getBoundingClientRect(), c = document.querySelector('.wpclk').getBoundingClientRect(); return n.width >= 70 && c.right <= k.right + 1; }), '320 px, long name, 12-hour time: both pills fit');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.wpadd span')].every(e => e.scrollWidth <= e.clientWidth + 1 || e.closest('.mq,.mqi'))), 'Greek, Light, 320 px: fits');
    await p.evaluate(() => { location.hash = '#gym-lib'; }); await sleep(900); await shot(p, 'lib-el'); ok(await p.evaluate(() => { const h = document.querySelector('.libh'); return h.scrollWidth <= h.clientWidth; }), 'Greek header row fits'); await p.close(); }
  ok(!errs.length, 'no page errors ' + errs.join(' | ')); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
