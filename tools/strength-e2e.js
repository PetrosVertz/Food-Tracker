#!/usr/bin/env node
// Refinement patch 11 (owner notes #29, #30): Strength by Muscle data integrity (Playwright, real app).
// Run: node tools/strength-e2e.js   (exit 1 = a check failed)
// Checks: the "biceps ~100+ kg" reading is reproduced from back exercises + body weight (root cause) and no per-muscle kg exists any more
// (not in the data, the sheet, its axis or the Gym hub); only completed main sets count (planned 80 kg vs done 22 kg, warm-ups, drop stages,
// the R side, skipped sides, sets never finished); a skipped side with typed values is not saved as done; a typed total of two bells is read
// per bell; body weight, machine and unilateral fixtures; a change to a past workout shows straight away (nothing cached); the Gym hub
// "best lift" ignores warm-ups and unfinished sets; no per-muscle figure reaches AI / Gym Coach / RECOVERY+ / rank / profile code.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const day = n => new Date(Date.now() - n * 864e5);
let sid = 0; const S = (w, r, o) => ({ id: 's' + (++sid), type: 'N', w: String(w), r: String(r), done: true, at: 1, ...(o || {}) });
const ses = (n, ex) => ({ id: 'w' + n, date: day(n).toISOString().slice(0, 10), start: day(n).toISOString(), end: day(n).toISOString(), mins: 50, name: 'Pull', type: 'pull', prs: [], vol: 1000, exercises: ex });
// Fixture A — the owner's case (#29): body weight 80 kg; the first biceps workout is a back day (chin-ups, pulldown, row, no curls),
// curls come later with 14–16 kg dumbbells. 12 workouts, so Progress is unlocked (10).
const A = [ses(40, [{ exId: 'chinup', sets: [S('', 8), S('', 8)] }, { exId: 'lat_pulldown', sets: [S(75, 10)] }, { exId: 'bb_row', sets: [S(80, 8)] }])];
for(let i = 1; i < 12; i++) A.push(ses(40 - i * 3, [{ exId: 'chinup', sets: [S('', 8 + (i > 6 ? 1 : 0))] }, { exId: 'lat_pulldown', sets: [S(75 + i, 10)] },
  { exId: 'db_curl', sets: [S(14 + (i > 6 ? 2 : 0), 10)] }]));
// Fixture B — #30: completed evidence only. Curls (machine-free dumbbell) 20 × 10, then a workout with a planned 80 × 5 never done, 22 × 10 done,
// a heavy warm-up, a drop stage, the R side of a pair, a skipped side; preacher machine and a two-bell typed total.
// 0.7.11 #12: an exercise's change counts FAM(k) of the way after k earlier workouts with it (js/progress.js sbmFam)
const FAM = k => Math.min(1, .2 + .16 * k), PCT = l => (Math.exp(l) - 1) * 100, ALL = PCT(FAM(1) * Math.log(21 / 20) + FAM(2) * Math.log(22 / 21));
const SHOW = p => { const a = Math.abs(p); return (a < 10 ? Math.round(a * 10) / 10 : Math.round(a)) + '%'; };   // as on screen (sbmPct)
const B = [ses(20, [{ exId: 'db_curl', sets: [S(20, 10)] }, { exId: 'preacher', sets: [S(40, 10)] }]),
  ses(5, [{ exId: 'db_curl', sets: [S(80, 5, { done: false }), S(60, 1, { type: 'W' }), S(22, 10), S(80, 5, { type: 'D', drop: true }), S(90, 5, { side: 'R' }), S(95, 5, { skip: true })] },
    { exId: 'preacher', sets: [S(44, 10)] }])];
for(let i = 0; i < 9; i++) B.push(ses(60 + i * 2, [{ exId: 'bench', sets: [S(60, 8)] }]));   // unrelated, unlocks Progress

(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => errs.push(e.message));
  const load = async (list, extra) => {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await page.evaluate(([l, ex]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.sessions', JSON.stringify(l));
      localStorage.setItem('ft.weights.v1', JSON.stringify({ [new Date(Date.now() - 864e5).toISOString().slice(0, 10)]: 80 })); localStorage.setItem('ft.settings.v1', JSON.stringify({ sbmPeriod: 0 })); if(ex) ex.forEach(([k, v]) => localStorage.setItem(k, v)); }, [list, extra || null]);
    await page.goto(`http://localhost:${port}/?r=${Math.random()}`, { waitUntil: 'load' }); await page.waitForTimeout(500);
  };

  // ---- A: root cause of "biceps 109 kg" (#29)
  await load(A);
  const why = await page.evaluate(() => { const ex = ['chinup', 'lat_pulldown', 'bb_row'].map(id => ({ id, share: +exById(id).mu.biceps, e1: Math.round(e1rm(id === 'chinup' ? 0 : id === 'bb_row' ? 80 : 75, 8 + (id === 'lat_pulldown' ? 2 : 0), id)) }));
    const kg = ex.reduce((a, x) => a + x.e1 * x.share, 0) / ex.reduce((a, x) => a + x.share, 0); return { ex, kg: Math.round(kg), curl: Math.round(e1rm(16, 10, 'db_curl')) }; });
  console.log(`  root cause: the old first biceps reading = share-weighted whole-lift e1RM of ${why.ex.map(x => `${x.id} ${x.e1} kg × ${x.share}%`).join(', ')} = ${why.kg} kg; the curls themselves are only ~${why.curl} kg e1RM`);
  ok(why.kg >= 95 && why.curl < 25, `#29 reproduced: back exercises + 80 kg body weight make a ~${why.kg} kg "biceps" number while curls are ~${why.curl} kg`);
  const st = await page.evaluate(() => { const m = sbmMuscles().find(x => x.key === 'biceps'); return JSON.parse(JSON.stringify(sbmStat(m))); });
  ok(st && st.pct !== undefined && st.pts.length >= 2, 'biceps still has its trend line and % (no replacement metric chosen)');
  ok(st && st.pts.every(p => p.kg === undefined) && !/"kg"/.test(JSON.stringify(st)), '#29 no per-muscle kg in the Strength by Muscle data (quarantined at the source)');
  ok(st && Math.abs(st.pts[0].v - 1) < 1e-9, 'the line starts at 1 = your first reading (a relative index, not kg)');
  await page.evaluate(() => { renderProgress(); openSbm('biceps'); }); await page.waitForTimeout(300);
  // 0.7.11 #17 (owner, newer): the window also shows the REAL best set and lifted volume (kg as lifted, .sbmstats + each exercise's line);
  // #29 still holds for everything else: no estimated per-muscle kg, no "Estimated Strength"
  const sheet = await page.evaluate(() => { const c = $('sbmBody').cloneNode(true); c.querySelectorAll('.sbmstats, .sbmexr em').forEach(e => e.remove()); document.body.appendChild(c); const txt = c.innerText; c.remove();
    return { txt, real: !!$('sbmBody').querySelector('.sbmstats'), ticks: [...document.querySelectorAll('#sbmBody svg text')].map(t => t.textContent), rows: $('gProgV').innerText }; });
  ok(sheet.real && !/\bkg\b|lb\b/i.test(sheet.txt) && !/Estimated Strength/i.test(sheet.txt), `#29 the biceps sheet shows no estimated kg and no "Estimated Strength" (real best set / volume only in their boxes) (${sheet.txt.split('\n')[0]})`);
  const yt = sheet.ticks.slice(0, 3);
  ok(yt.length === 3 && yt.every(x => /%$/.test(x)), `chart axis reads as change since the first reading, not kg: ${yt.join(' / ')}`);
  ok(!/\bkg\b/.test(sheet.rows) && /Biceps/.test(sheet.rows), 'Progress list: rows with %, no kg');
  const hub = await page.evaluate(() => { const s = ghStats().out; return s.map(x => x.key + ':' + x.num + ':' + x.sub); });
  ok(hub.every(x => !(x.startsWith('mus:') && /kg/.test(x))), `Gym hub "most improved muscle" stays a %, no kg (${hub.filter(x => x.startsWith('mus')).join('') || 'none'})`);

  // ---- B: only completed evidence (#30)
  await load(B);
  const b = await page.evaluate(() => { const g = id => exHistory(id).map(h => h.sets.filter(isMainSet).map(s => s.w + 'x' + s.r).join(',')); const m = sbmMuscles().find(x => x.key === 'biceps');
    const s = sbmStat(m); return { curl: g('db_curl'), pre: g('preacher'), pct: s.pct, pts: s.pts.map(p => p.v) }; });
  ok(JSON.stringify(b.curl) === '["20x10","22x10"]', `history main sets = completed only (planned 80, warm-up, drop stage, R side and skipped side 95 out): ${JSON.stringify(b.curl)}`);
  const want = (0.85 * FAM(1) * Math.log(22 / 20) + 0.9 * FAM(1) * Math.log(44 / 40)) / (0.85 + 0.9);
  ok(Math.abs(b.pct - (Math.exp(want) - 1) * 100) < 0.01, `#30 planned 80 kg vs completed 22 kg: biceps moves +${b.pct.toFixed(1)}% from the completed 22 × 10 (and preacher 44 × 10), not the 80, the drop, the R side or the skipped side`);
  // a past workout corrected (what Patch 10's editor does: change, then save): the numbers follow at once (Dec 2026: the page's own memory is
  // dropped on every save of the workouts, js/progress.js sbmCache)
  const b2 = await page.evaluate(() => { const s = sessions.find(x => x.id === 'w5'); s.exercises[0].sets.find(z => z.w === '22').w = '24'; saveG('ses'); const m = sbmMuscles().find(x => x.key === 'biceps');
    renderProgress(); return { pct: sbmStat(m).pct, row: $('gProgV').innerText }; });
  const want2 = (0.85 * FAM(1) * Math.log(24 / 20) + 0.9 * FAM(1) * Math.log(44 / 40)) / (0.85 + 0.9);
  ok(Math.abs(b2.pct - (Math.exp(want2) - 1) * 100) < 0.01 && b2.row.includes(SHOW((Math.exp(want2) - 1) * 100)), `history correction 22 → 24 kg is reflected straight away (+${b2.pct.toFixed(1)}%)`);
  // Gym hub "best lift": no warm-up, no unfinished set
  const best = await page.evaluate(() => { const s = sessions; s.push({ ...s[0], id: 'legacy', start: new Date(Date.now() - 864e5 * 90).toISOString(), date: new Date(Date.now() - 864e5 * 90).toISOString().slice(0, 10),
      exercises: [{ exId: 'bb_row', sets: [{ id: 'l1', type: 'N', w: '200', r: '1' }, { id: 'l2', type: 'W', w: '150', r: '1', done: true }] }] });
    const r = ghStats().out.find(x => x.key === 'best'); s.pop(); return r && r.num + ' ' + r.sub; });
  ok(/^90 kg/.test(best || ''), `Gym hub best lift ignores a warm-up (150), a set never finished (200) and a skipped side (95); 90 = a finished R side: ${best}`);

  // skipped side with typed values is not saved as done when you finish by hand
  await page.evaluate(() => { startSession({ id: 'tp', name: 'Arms', type: 'pull', exercises: [{ exId: 'db_curl', sets: 2, reps: '10', rest: 60, uni: false }] }); }); await page.waitForTimeout(300);
  await page.evaluate(() => { const x = active.exercises[0]; Object.assign(x.sets[0], { w: '20', r: '10', done: true, at: Date.now() }); Object.assign(x.sets[1], { w: '80', r: '5', skip: true }); saveG('act'); });
  await page.evaluate(() => finishWorkout()); await page.waitForTimeout(500);
  const saved = await page.evaluate(() => { const s = sessions.slice().sort((a, b) => b.start.localeCompare(a.start))[0]; return s.exercises[0].sets.map(z => z.w + 'x' + z.r + (z.skip ? 's' : '')); });
  ok(JSON.stringify(saved) === '["20x10"]', `#30 finishing by hand never saves a skipped side as done: ${JSON.stringify(saved)}`);

  // unilateral two-bell typed total is read per bell; body weight lifts include body weight per exercise (unchanged, rank / coach contract)
  const u = await page.evaluate(() => { const s = { id: 'u1', date: todayKey(), start: new Date().toISOString(), exercises: [{ exId: 'db_curl', cv: { l: 'total', n: 2 }, sets: [{ id: 'q', type: 'N', w: '40', r: '10', done: true }] }] };
    sessions.push(s); const h = exHistory('db_curl').pop(); sessions.pop(); return { w: h.top.w, bw: Math.round(e1rm('', 10, 'chinup')) }; });
  ok(+u.w === 20, `two-bell total 40 kg is read as 20 kg per bell (${u.w})`);
  ok(u.bw === Math.round(80 * (1 + 10 / 30)), `body weight lift e1RM per exercise keeps body weight (${u.bw} kg; used by Gym Coach / rank, not shown per muscle)`);

  // ---- no per-muscle figure reaches other systems (static wiring check)
  const users = fs.readdirSync(path.join(root, 'js'), { recursive: true }).filter(f => f.endsWith('.js')).filter(f => /\bsbm(Series|Stat)\b/.test(fs.readFileSync(path.join(root, 'js', f), 'utf8')));
  ok(JSON.stringify(users.map(f => f.split(path.sep).join('/')).sort()) === '["athlete/charts.js","gym.js","progress.js"]', `only the Progress screen, the Gym hub stat and the coach's muscle graph read Strength by Muscle: ${users.join(', ')}`);
  // the coach's muscle graph shows the Progress page's own % and nothing else: no kg of a muscle
  const mg = fs.readFileSync(path.join(root, 'js/athlete/charts.js'), 'utf8').match(/muscleprogress\(a\)\{[^]*?<\/div>` \}; \},\n/)[0];
  ok(mg.includes('(p.v / re[0].v - 1) * 100') && !/\.v\b/.test(mg.replace('(p.v / re[0].v - 1) * 100', '')), 'the coach\'s muscle graph shows the change in %, never a kg per muscle');
  // ---- C: owner answer to Q30 — primary movers only, % per period, graph. Owner 20 Dec 2026: periods are rolling ("1 month is 30 days")
  //      and only workouts inside the period are compared: fewer than 2 there = no line, no %
  const pr = await page.evaluate(() => ({ chin: sbmPrimary('chinup'), pd: sbmPrimary('lat_pulldown'), row: sbmPrimary('bb_row'), curl: sbmPrimary('db_curl'), rev: sbmPrimary('reverse_curl'), ham: sbmPrimary('hammer_curl') }));
  ok(pr.chin.join() === 'back' && pr.pd.join() === 'back' && pr.row.join() === 'back' && pr.curl.join() === 'biceps' && pr.ham.join() === 'biceps' && pr.rev.join() === 'forearms',
    `primary mover only: chin-up / pulldown / row → back, curls → biceps, reverse curl → forearms (${JSON.stringify(pr)})`);
  await load(A);
  const feeds = await page.evaluate(() => sbmStat(sbmMuscles().find(x => x.key === 'biceps')).ex.map(x => x.id));
  ok(JSON.stringify(feeds) === '["db_curl"]', `biceps line fed by curls only, not chin-ups / pulldowns / rows: ${feeds}`);
  // period fixture: 20 × 10 forty days ago (outside the last 30 days), 21 × 10 ten days ago and 22 × 10 today (inside)
  const C = await page.evaluate(() => { const at = d => ({ date: d.toISOString().slice(0, 10), start: d.toISOString(), end: d.toISOString() });
    const mk = (id, d, w) => ({ id, ...at(d), mins: 30, name: 'Arms', type: 'pull', prs: [], vol: 200, exercises: [{ exId: 'db_curl', sets: [{ id: id + 's', type: 'N', w: String(w), r: '10', done: true }] }] });
    return [mk('c1', new Date(Date.now() - 40 * 864e5), 20), mk('c2', new Date(Date.now() - 10 * 864e5), 21), mk('c3', new Date(Date.now() - 6e4), 22)]; });
  const pad = []; for(let i = 0; i < 9; i++) pad.push(ses(200 + i, [{ exId: 'bench', sets: [S(60, 8)] }]));
  // Progress redesign (owner, Dec 2026): All is the default period now
  await load([...C, ...pad], [['ft.settings.v1', '{}']]);
  ok(await page.evaluate(() => sbmPeriod()) === 0, 'no period chosen yet: All (all time) is the default');
  await load([...C, ...pad], [['ft.settings.v1', '{"sbmPeriod":1}']]);
  const m1 = await page.evaluate(() => { const s = sbmStat(sbmMuscles().find(x => x.key === 'biceps')), f = sbmFrom(), want = new Date(); want.setHours(0, 0, 0, 0); want.setDate(want.getDate() - 30);
    return { per: sbmPeriod(), pct: s.pct, dir: s.dir, t0: s.pts[0].t, c2: sessions.find(x => x.id === 'c2').start, rolling: +f === +want }; });
  ok(m1.per === 1 && m1.rolling && Math.abs(m1.pct - PCT(FAM(2) * Math.log(22 / 21))) < 0.01 && m1.t0 === m1.c2 && m1.dir === 'up', `1 month = the last 30 days, compares the first and last workout inside them (21 → 22 = +${m1.pct.toFixed(1)}%), green`);
  await page.evaluate(() => { location.hash = '#gym-prog'; }); await page.waitForTimeout(800);
  const seg = await page.evaluate(() => [...document.querySelectorAll('#gProgV [data-sbmp]')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')));
  ok(seg.join(' ') === '1M* 3M 6M 1Y All', `period chooser on Progress: ${seg.join(' ')}`);
  await page.click('#gProgV [data-sbmp="0"]'); await page.waitForTimeout(200);
  const m0 = await page.evaluate(() => ({ per: sbmPeriod(), saved: JSON.parse(localStorage.getItem('ft.settings.v1')).sbmPeriod, pct: sbmStat(sbmMuscles().find(x => x.key === 'biceps')).pct, row: $('gProgV').innerText }));
  ok(m0.per === 0 && m0.saved === 0 && Math.abs(m0.pct - ALL) < 0.01 && m0.row.includes('+' + SHOW(ALL)), `All: tap saves the choice, % since the first workout (+${m0.pct.toFixed(1)}%) and the row follows`);
  await page.click('#gProgV [data-sbmp="12"]'); await page.waitForTimeout(200);
  const m12 = await page.evaluate(() => { const s = sbmStat(sbmMuscles().find(x => x.key === 'biceps')), want = new Date(); want.setHours(0, 0, 0, 0); want.setDate(want.getDate() - 365);
    return { from: s.from, want: want.toISOString(), t0: s.pts[0].t, first: sessions.find(x => x.id === 'c1').start, pct: s.pct }; });
  ok(m12.from === m12.want && m12.t0 === m12.first && Math.abs(m12.pct - ALL) < 0.01, '1 year = the last 365 days: all three workouts are inside, so the same % as All');
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => sbmPeriod()) === 12, 'the period choice survives a reload');
  // only one workout in the last 30 days (the owner's Cable Rear Delt Fly case, 20 Dec 2026): no %, no line, no Gym hub claim
  await load([C[0], C[2]].concat(pad), [['ft.settings.v1', '{"sbmPeriod":1}']]);
  const e0 = await page.evaluate(() => { const m = sbmMuscles().find(x => x.key === 'biceps'), s = sbmStat(m); renderProgress(); const x = sbmBreak(m).find(q => q.id === 'db_curl');
    return { pct: s.pct, pts: s.pts, row: $('gProgV').innerText, hub: (ghStats().out.find(x => x.key === 'mus') || null), xp: x && x.pct, xc: x && x.chart.length }; });
  ok(e0.pct === undefined && !e0.pts && /–/.test(e0.row) && !/\+\d/.test(e0.row.split('Biceps')[1] || '') && !e0.hub, 'one biceps workout in the last 30 days: no %, a dash, no "most improved" claim on the Gym hub');
  ok(e0.xp === undefined && e0.xc === 1, `the exercise has no % and one point (not compared with the workout 40 days ago): ${JSON.stringify([e0.xp, e0.xc])}`);
  await page.evaluate(() => { SBM.cur = 'biceps'; SBM.list = sbmMuscles().map(m => ({ m, st: sbmStat(m) })); openSbmEx('db_curl'); }); await page.waitForTimeout(300);
  const e1w = await page.evaluate(() => ({ line: !!document.querySelector('#sbmExBody .sbmchart'), none: (document.querySelector('#sbmExBody .sbmnone') || {}).innerText || '', big: document.querySelector('#sbmExBody .sbmcu').textContent, wk: $('sbmExBody').innerText }));
  ok(!e1w.line && /2 workouts/.test(e1w.none) && e1w.big === "–", `exercise window with one workout: no line, a note, no % (${JSON.stringify(e1w)})`);
  ok(/\b1 Workout\b(?!s)/.test(e1w.wk), 'one workout reads "1 Workout", not "1 Workouts"');
  await page.evaluate(() => close('ovSbmEx')); await page.waitForTimeout(300);
  // graph (look B, owner 22 Dec 2026): smooth curve, faint fill, in the sunken graph window, the whole last dot inside it, no glow; sheet says "Since 1 <month>"
  await load([...C, ...pad], [['ft.settings.v1', '{"sbmPeriod":1}']]);
  await page.evaluate(() => { renderProgress(); openSbm('biceps'); }); await page.waitForTimeout(300);
  const g = await page.evaluate(() => { const sp = document.querySelector('#sbmBody .sbmchart'), big = document.querySelector('#sbmBody .sbmchart'), cs = e => getComputedStyle(e);
    const inside = e => { const b = e.getBoundingClientRect(), d = e.querySelector('.gf-tip').getBoundingClientRect(); return d.left > b.left && d.right < b.right && d.top > b.top; };
    const fill = e => [...e.querySelectorAll('path')].some(p => /^url\(#sbmg-/.test(p.getAttribute('fill') || '')), curve = e => [...e.querySelectorAll('path')].some(p => /C/.test(p.getAttribute('d') || ''));
    return { sp: fill(sp) && curve(sp), big: /inset/.test(cs(big).boxShadow) && inside(big) && !big.querySelector('.halo'), head: $('sbmBody').innerText.split('\n').slice(0, 2).join(' ') }; });
  ok(g.sp && g.big, 'muscle window graph: smooth curve, faint colour fill, the sunken graph window, the last dot whole inside it and without a glow');
  // the flowing motion (ui.js graphFlow): the dot rides the line from the first point to the last, then the graph is exactly as drawn; Reduce Motion = simply there
  const fl = await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); openSbm('biceps', null, true); const s = document.querySelector('#sbmBody .sbmchart'), tip = s.querySelector('.gf-tip'), X = [], still = sbmLine(SBM.lines.big.pts, { id: 'zz', label: '', col: 'red', fmt: String });
    for(let i = 0; i < 9; i++){ X.push(+tip.getAttribute('cx')); await w(130); } await w(1400); const end = SBM.lines.big.P.slice(-1)[0][0];
    return { X: X.map(Math.round), up: X.every((x, i) => !i || x >= X[i - 1]) && X[0] < 5 && X[8] > X[2], end: Math.abs(+tip.getAttribute('cx') - end) < .2, clean: !s.querySelector('clipPath, mask') && !s.querySelector('[clip-path], [mask]'), still: !/mask|clip/i.test(still) }; });
  ok(fl.up && fl.end && fl.clean && fl.still, `the graph flows in and ends clean (${JSON.stringify(fl)})`);
  await page.emulateMedia({ reducedMotion: 'reduce' }); const rm = await page.evaluate(() => { openSbm('biceps', null, true); const s = document.querySelector('#sbmBody .sbmchart'); return !s.querySelector('clipPath, mask') && Math.abs(+s.querySelector('.gf-tip').getAttribute('cx') - SBM.lines.big.P.slice(-1)[0][0]) < .2; });
  await page.emulateMedia({ reducedMotion: null }); ok(rm, 'Reduce Motion: the graph is simply there');
  ok(/Since \d+ /.test(g.head), `sheet headline: ${g.head}`);

  // final regression with Patch 10's real editor (Edit Past Workout): lower today's curl 22 → 18 kg, the % follows at once and after a reload
  await page.evaluate(() => { document.querySelectorAll('.overlay.show').forEach(o => close(o.id)); showSummary(sessions.find(s => s.id === 'c3')); }); await page.waitForTimeout(300);
  await page.click('#smEditB'); await page.waitForTimeout(300);
  await page.evaluate(() => { const el = document.querySelector('#heList .hecard[data-x="0"] .herow[data-s="0"] [data-hf="w"]'); el.focus(); el.value = '18'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('#heSave'); await page.waitForTimeout(400);
  const ed = await page.evaluate(() => { const s = sbmStat(sbmMuscles().find(x => x.key === 'biceps')); renderProgress(); return { pct: s.pct, dir: s.dir, w: sessions.find(x => x.id === 'c3').exercises[0].sets[0].w, row: $('gProgV').innerText }; });
  const wantE = PCT(FAM(2) * Math.log(18 / 21));
  ok(ed.w === '18' && Math.abs(ed.pct - wantE) < 0.01 && ed.dir === 'down' && ed.row.includes(SHOW(Math.abs(wantE))), `Patch 10 editor: 22 → 18 kg turns biceps to ${ed.pct.toFixed(1)}% (red) straight away`);
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(500);
  ok(Math.abs(await page.evaluate(() => sbmStat(sbmMuscles().find(x => x.key === 'biceps')).pct) - wantE) < 0.01, 'the corrected % is the same after a reload (nothing cached, nothing stale)');

  // ---- D: Progress redesign (owner, Dec 2026): "the exercise with the most sets logged ... has to weigh more"; rings, windows, no Body Weight
  const D = [ses(20, [{ exId: 'db_curl', sets: [S(20, 10), S(20, 10), S(20, 10)] }, { exId: 'preacher', sets: [S(40, 10)] }]),
    ses(5, [{ exId: 'db_curl', sets: [S(22, 10), S(22, 10), S(22, 10)] }, { exId: 'preacher', sets: [S(48, 10)] }])];
  for(let i = 0; i < 9; i++) D.push(ses(60 + i * 2, [{ exId: 'bench', sets: [S(60, 8)] }]));
  await load(D, [['ft.settings.v1', '{}']]);
  const d = await page.evaluate(() => { const m = sbmMuscles().find(x => x.key === 'biceps'); return { pct: sbmStat(m).pct, sh: ['db_curl', 'preacher'].map(id => +exById(id).mu.biceps) }; });
  const wantD = (d.sh[0] * 6 * FAM(1) * Math.log(22 / 20) + d.sh[1] * 2 * FAM(1) * Math.log(48 / 40)) / (d.sh[0] * 6 + d.sh[1] * 2), oldD = (d.sh[0] * FAM(1) * Math.log(22 / 20) + d.sh[1] * FAM(1) * Math.log(48 / 40)) / (d.sh[0] + d.sh[1]);
  ok(Math.abs(d.pct - PCT(wantD)) < 0.01 && Math.abs(PCT(wantD) - PCT(oldD)) > 0.5, `curls with 6 sets weigh 3 × the preacher's 2 sets: biceps +${d.pct.toFixed(1)}% (share only would be +${PCT(oldD).toFixed(1)}%)`);
  await page.evaluate(() => { location.hash = '#gym-prog'; }); await page.waitForTimeout(800);
  await page.evaluate(() => sbmPick('biceps')); await page.waitForTimeout(1200);
  const r = await page.evaluate(() => ({ weigh: !$('gWeigh').classList.contains('hide') && $('gWeigh').offsetParent !== null, on: [...document.querySelectorAll('#gProgV .sbmfig:not(.off) path.on')].map(p => p.dataset.h),
    wheel: (document.querySelector('.sbmwl li.on') || {}).innerText, badges: [...document.querySelectorAll('#sbmRings .knob text')].map(x => x.textContent), btns: [...document.querySelectorAll('#sbmRings .lbl')].map(b => b.dataset.sbmx), all: document.querySelector('#gProgV [data-sbmp="0"]').classList.contains('on') }));
  ok(!r.weigh, 'Body Weight is not on the Progress page');
  ok(r.all && /Biceps/.test(r.wheel || '') && r.on.includes('biceps'), `biceps picked: on the wheel, lit on the body, All chosen (${JSON.stringify(r.on)})`);
  ok(r.badges.join() === '6,2' && r.btns.join() === 'db_curl,preacher', `ring badges = sets logged (${r.badges}), biggest first; exercise buttons ${r.btns}`);
  await page.click('#sbmRings [data-sbmhub]'); await page.waitForTimeout(700);
  const mw = await page.evaluate(() => ({ open: $('ovSbm').classList.contains('open'), t: $('sbmT').textContent, rows: [...document.querySelectorAll('#sbmBody .sbmexr')].length }));
  ok(mw.open && mw.t === 'Biceps' && mw.rows === 2, `the middle of the rings opens the muscle window with its top exercises (${JSON.stringify(mw)})`);
  await page.click('#sbmBody .sbmexr[data-sbmx="db_curl"]'); await page.waitForTimeout(800);
  const ew = await page.evaluate(() => ({ open: $('ovSbmEx').classList.contains('open'), t: $('sbmExT').textContent, txt: $('sbmExBody').innerText }));
  ok(ew.open && /Curl/i.test(ew.t) && /22 kg × 10/.test(ew.txt) && /\b6\b/.test(ew.txt), `an exercise opens its own window with real sets (${ew.t}: best 22 kg × 10, 6 sets)`);
  await page.evaluate(() => { close('ovSbmEx'); close('ovSbm'); }); await page.waitForTimeout(500);

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
