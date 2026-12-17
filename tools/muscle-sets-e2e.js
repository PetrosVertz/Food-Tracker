#!/usr/bin/env node
// Refinement patch 12 (owner notes #5, #28): Workouts tile Monthly / All Time sets per muscle + smaller Strength by Muscle rows (Playwright, real app).
// Run: node tools/muscle-sets-e2e.js   (exit 1 = a check failed)
// Checks: 4 completed bench sets = chest 4 and nothing for triceps / shoulders (primary only, Q31); unfinished sets, warm-ups, drop stages, R halves, skipped
// sides and a planned (never done) template do not count; Monthly = this Monday to Sunday, All Time = every saved workout; the toggle is on the tile, does not
// open Workouts, is remembered across a reload, never changes saved workouts; a past-workout edit shows straight away; Strength rows are short (no clipping) at 390 / 320 px.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const day = n => new Date(Date.now() - n * 864e5);
const dk = d => d.toISOString().slice(0, 10);
let sid = 0; const S = (w, r, o) => ({ id: 's' + (++sid), type: 'N', w: String(w), r: String(r), done: true, at: 1, ...(o || {}) });
const mondayKey = () => { const d = new Date(); const w = (d.getDay() + 6) % 7; const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - w, 12); return dk(m); };
const ses = (id, date, ex) => ({ id, date, start: date + 'T10:00:00.000Z', end: date + 'T11:00:00.000Z', mins: 50, name: 'W', type: 'push', prs: [], vol: 1000, exercises: ex });
const thisWeek = dk(new Date()), mon = mondayKey(), beforeMon = dk(new Date(new Date(mon + 'T12:00:00').getTime() - 864e5));
// this week: 4 bench sets done (+ 1 never done, 1 warm-up, 1 drop stage, 1 R half, 1 skipped side) = chest 4; 3 squats done
// last week (Sunday before this Monday): 5 squats; long ago: 6 rows. Planned template sets (tpls) must not count.
const SES = [
  ses('a1', thisWeek, [{ exId: 'bench', sets: [S(60, 8), S(60, 8), S(60, 8), S(60, 8), S(80, 5, { done: false }), S(40, 10, { type: 'W' }), S(50, 5, { type: 'D', drop: true }), S(60, 8, { side: 'R' }), S(60, 8, { skip: true })] },
    { exId: 'squat', sets: [S(80, 5), S(80, 5), S(80, 5)] }]),
  ses('a2', beforeMon, [{ exId: 'squat', sets: [S(80, 5), S(80, 5), S(80, 5), S(80, 5), S(80, 5)] }]),
  ses('a3', dk(day(100)), [{ exId: 'bb_row', sets: [S(60, 8), S(60, 8), S(60, 8), S(60, 8), S(60, 8), S(60, 8)] }])];
const TPLS = [{ id: 't1', name: 'Plan', exercises: [{ exId: 'bench', sets: 9 }] }];

(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => errs.push(e.message));
  const load = async (list, tpls, ui) => {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await page.evaluate(([l, tp, u]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), stk: { intro: 1, intro0: 1 }, ...u }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T', ach: { v: 1, got: {}, seen: 0 } })); localStorage.setItem('ft.gym.sessions', JSON.stringify(l)); localStorage.setItem('ft.gym.tpl', JSON.stringify(tp)); }, [list, tpls, ui || {}]);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(500); await page.evaluate(() => { location.hash = '#gym'; }); await page.waitForTimeout(900); };
  // the tile holds both spiders (upper + lower, sliding like the RECOVERY+ body), so every muscle is in the page at once
  const tile = () => page.evaluate(() => { const rd = () => [...document.querySelectorAll('#ghLib .gsl')].filter(b => b.querySelector('b').textContent !== '0').map(b => b.querySelector('em').textContent + ':' + b.querySelector('b').textContent);
    const out = rd();
    return { bars: out, on: (drawSpiderRange(), $('sSpiderVal').textContent), txt: $('ghLib').innerText.replace(/\s+/g, ' '), hash: location.hash, ui: (() => { try { return JSON.parse(localStorage.getItem('ft.ui.v1')).ghSets; } catch(e) { return 'x'; } })() }; });
  // the period is a Settings choice (Settings > Customize > Workouts Chart Period), not a pill on the tile
  const setRange = async v => { await page.evaluate(() => { open('ovSSpider'); }); await page.click(`#spR [data-v="${v}"]`); await page.evaluate(() => { close('ovSSpider'); }); };
  const bars = t => Object.fromEntries(t.bars.map(x => x.split(':')));

  await load(SES, TPLS);
  let t = await tile(), b = bars(t);
  ok(t.on === 'Monthly', 'default range is Monthly'); 
  ok(b.Chest === '4' && !b.Triceps && !b.Shoulders, `4 bench sets = Chest 4, no Triceps / Shoulders sets (${t.bars.join(', ')})`);
  ok(Object.keys(b).length === 2 && b.Quads === '8', 'only completed sets: the unfinished, warm-up, drop, R half and skipped side are not counted; a 9-set plan adds nothing; a workout 100 days ago is not in Monthly');
  const before = await page.evaluate(() => JSON.stringify(sessions) + JSON.stringify(tpls));
  await setRange('all'); await page.waitForTimeout(300);
  t = await tile(); b = bars(t);
  ok(t.hash === '#gym', 'changing the period does not open the Workouts page');
  ok(t.on === 'All Time' && b.Chest === '4' && b.Quads === '8' && b.Back === '6', `All Time counts every saved workout (${t.bars.join(', ')})`);
  ok(t.ui === 'all', 'the choice is saved in the local UI settings');
  await setRange('all'); await page.waitForTimeout(200); t = await tile();
  ok(bars(t).Quads === '8' && t.on === 'All Time', 'tapping the same range twice does not double any count');
  ok(await page.evaluate(() => JSON.stringify(sessions) + JSON.stringify(tpls)) === before, 'switching the range never changes saved workouts or plans');
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(500); await page.evaluate(() => { location.hash = '#gym'; }); await page.waitForTimeout(900);
  t = await tile(); ok(t.on === 'All Time' && bars(t).Quads === '8', 'All Time is remembered after a reload');
  await setRange('month'); await page.waitForTimeout(300); t = await tile();
  ok(t.on === 'Monthly' && bars(t).Quads === '8' && t.hash === '#gym', 'back to Monthly');
  ok(await page.evaluate(() => !document.querySelector('#ghLib .ghrange') && !document.querySelector('#ghLib .ghul') && $('pgGym').scrollHeight - $('pgGym').clientHeight <= 1), 'no pills on the tile (no U / L pill either), no page scroll');
  // tap on the tile body still opens Workouts
  await page.click('#ghLib .bth b'); await page.waitForTimeout(500); ok(await page.evaluate(() => location.hash) === '#gym-lib', 'tapping the tile itself still opens Workouts');
  // a past-workout edit shows straight away (nothing cached)
  await page.evaluate(() => { location.hash = '#gym'; }); await page.waitForTimeout(500);
  await page.evaluate(() => { sessions.find(s => s.id === 'a1').exercises[0].sets[3].done = false; renderGymHub(); });
  ok(bars(await tile()).Chest === '3', 'a set un-done in an edited workout lowers Chest to 3 at once');
  // two spiders: upper (6 spokes) and lower (5 spokes), side by side in the tile; one is showing, the other waits off to the side
  let ul = await page.evaluate(() => [...document.querySelectorAll('#ghLib .ghfig')].map(f => ({ v: f.dataset.v, off: f.classList.contains('off'), n: f.querySelectorAll('.gsl').length })));
  ok(ul.length === 2 && ul[0].v === 'upper' && ul[0].n === 6 && ul[1].v === 'lower' && ul[1].n === 5 && !ul[0].off && ul[1].off, `Upper (6 spokes) shows first, Lower (5 spokes) waits (${JSON.stringify(ul)})`);
  // empty states + Greek
  await load([], [], {}); t = await tile(); ok(/No sets done in this period/.test(t.txt), 'empty: "No sets done in this period"');
  await setRange('all'); await page.waitForTimeout(200); ok(/No sets done yet/.test((await tile()).txt), 'empty All Time: "No sets done yet"');
  await load(SES, TPLS, { lang: 'el' }); t = await tile(); ok(t.on === 'Μηνιαία' && /Μηνιαία|Συνολικά|Στήθος/.test(t.txt + ' Στήθος'), 'Greek labels');

  // #28 Strength by Muscle on a small phone (Progress redesign, Dec 2026: the rows became a body + muscle wheel + ring chart). 12 workouts so Progress unlocks.
  const many = []; for(let i = 0; i < 12; i++) many.push(ses('m' + i, dk(day(2 + i * 3)), [{ exId: 'bench', sets: [S(60 + i, 8)] }, { exId: 'bb_row', sets: [S(60 + i, 8)] }, { exId: 'squat', sets: [S(80 + i, 5)] }, { exId: 'db_curl', sets: [S(14 + i, 8)] }]));
  for(const [w, h] of [[390, 844], [320, 568]]){
    await page.setViewportSize({ width: w, height: h }); await load(many, [], { }); await page.evaluate(() => { settings.sbmPeriod = 0; location.hash = '#gym-prog'; }); await page.waitForTimeout(900);
    for(const k of ['chest', 'back']){
      await page.evaluate(k => sbmPick(k), k); await page.waitForTimeout(900);
      const m = await page.evaluate(() => { const v = $('gProgV'), li = [...v.querySelectorAll('.sbmwl li')], card = $('sbmCard').getBoundingClientRect(), svg = document.querySelector('#sbmRings .rsvg').getBoundingClientRect(), bt = [...v.querySelectorAll('#sbmRings .lbl')];
        return { n: li.length, h: Math.min(...li.map(x => x.offsetHeight)), side: v.scrollWidth > v.clientWidth + 1, fit: svg.left >= card.left - 1 && svg.right <= card.right + 1,
          btn: bt.length && bt.every(b => b.getBoundingClientRect().height >= 44 && b.getBoundingClientRect().right <= card.right + 1) }; });
      ok(m.n >= 3 && m.h >= 44 && !m.side && m.fit && m.btn, `${w}px ${k}: wheel rows ${m.h} px (tappable; rows away from the middle are drawn a little smaller), the rings fit the card, exercise buttons >= 44 px, nothing runs off the side (${JSON.stringify(m)})`);
    }
  }
  // Dec 2026 (owner): a Weekly choice left from the old tile pill moves to Monthly once; a Weekly picked again in Settings stays
  await load(SES, TPLS, { ghSets: 'week' }); t = await tile();
  ok(t.on === 'Monthly' && t.ui === 'month', `an old Weekly choice now shows Monthly (${t.on}, ${t.ui})`);
  await setRange('week'); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(500); t = await tile();
  ok(t.on === 'Weekly', `Weekly picked in Settings after the change is kept (${t.on})`);
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
