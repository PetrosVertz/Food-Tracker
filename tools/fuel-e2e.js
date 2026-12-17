#!/usr/bin/env node
// Carb and Protein Timing (Dec 2026, owner; mock-up v10) in the real app (Playwright, clock fixed at Wed 16 Dec 2026 16:20). Run: node tools/fuel-e2e.js
// The exam (learned training time: pass / not sure), the windows and their amounts (they add up to the targets), the slider in Full Breakdown
// (heading, no real-start switch, the dot at the time now, the time pill in the 12 / 24 hour setting, drag: a small pill with the exact time,
// release: springs to the middle of the window, the pill opens to its times, frames), rest day, not sure (no times, 29/14/14/14/29),
// the Gym Coach's window card (once, a dot, survives a reload, Open Full Breakdown), and the coaches' links (context line, chart kind "fuel").
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = '2026-12-16';
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => r.abort());
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.clock.setFixedTime(new Date(2026, 11, 16, 16, 20));
  await page.goto(`http://localhost:${port}/`);
  // six Wednesdays of legs at about 6 PM for about 75 min (and last week's day says gym, as a started workout leaves it)
  const seed = steady => page.evaluate(([steady, TODAY]) => { localStorage.clear();
    const dk = d => d.toLocaleDateString('en-CA'), ses = [], days = {};
    for(let w = 1; w <= 6; w++){ const d = new Date(2026, 11, 16 - 7 * w, steady ? 18 : [7, 21, 12, 18, 9, 15][w - 1], steady ? [0, 10, -5, 5, 0, -10][w - 1] : 0); const k = dk(d);
      ses.push({ id: 's' + w, name: 'Legs', type: 'legs', date: k, start: d.toISOString(), end: new Date(d.getTime() + 75 * 6e4).toISOString(), mins: steady ? [75, 70, 80, 75, 72, 78][w - 1] : [30, 120, 75, 50, 140, 90][w - 1], exercises: [], vol: 0, kcal: 300 });
      days[k] = { type: 'gym', work: 'legs', time: '18:00' }; }
    localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', timeFmt: '12', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.targets.v1', JSON.stringify({ goal: 'bulk', bw: 80, gym: { k: 2800, p: 180, c: 320, f: 80 }, rest: { k: 2400, p: 170, c: 250, f: 75 } }));
    localStorage.setItem('ft.gym.sessions', JSON.stringify(ses)); localStorage.setItem('ft.days.v1', JSON.stringify(days));
    localStorage.setItem('ft.log.v1', JSON.stringify({ [TODAY]: [{ id: 'a', kind: 'quick', name: 'Oats', time: '09:00', p: 10, c: 54, f: 6, kcal: 310 }, { id: 'b', kind: 'quick', name: 'Rice cakes', time: '15:30', p: 3, c: 32, f: 1, kcal: 150 }] })); }, [steady, TODAY]);
  await seed(true); await page.goto(`http://localhost:${port}/?r=1`); await sleep(700);

  // ---- the exam and the windows ----
  const A = await page.evaluate(() => { const ex = Fuel.exam(todayKey()), f = Fuel.plan(); return { today: todayKey(), ex, src: f.src, sure: f.sure, start: f.start, keys: f.segs.map(s => s.k), pre: f.segs[1], c: f.segs.reduce((a, s) => a + s.c, 0), p: f.segs.reduce((a, s) => a + s.p, 0), geo: f.geo.map(g => +(g[1] - g[0]).toFixed(1)) }; });
  ok(A.today === TODAY, `the clock is fixed on ${TODAY} (${A.today})`);
  ok(A.ex.pass && A.ex.score >= 70 && A.ex.sameDay, `steady Wednesdays pass the exam (score ${A.ex.score}: ${JSON.stringify(A.ex.parts)})`);
  ok(A.src === 'learned' && A.sure && A.start === 1080, `the learned time is used: 6:00 PM (${A.src}, ${A.start})`);
  ok(A.keys.join() === 'ftEarly,ftPre,ftWorkout,ftPost,ftLate', `five windows on a gym day (${A.keys.join(' · ')})`);
  ok(A.pre.a === 900 && A.pre.b === 1080 && Math.round(A.pre.ce) === 32 && Math.round(A.pre.c) === 112, `Pre-Workout 3–6 PM: 32 of 112 g carbs eaten (${A.pre.a}-${A.pre.b}, ${A.pre.ce}/${Math.round(A.pre.c)})`);
  ok(Math.round(A.c) === 320 && Math.round(A.p) === 180, `the windows add up to the day's targets (carbs ${Math.round(A.c)}, protein ${Math.round(A.p)})`);
  ok(A.geo[1] >= 14 && A.geo[2] >= 14 && A.geo[3] >= 14 && Math.abs(A.geo.reduce((a, v) => a + v, 0) - 100) < .5, `pre, workout and post get at least 14 % of the bar (${A.geo.join(' · ')})`);

  // ---- Full Breakdown: the slider ----
  await page.evaluate(() => $('advBtn').click()); await sleep(700);
  const B = await page.evaluate(() => ({ open: $('ovAdv').classList.contains('open'), head: document.querySelector('#ovAdv .advtiming .advh').textContent.trim(), sw: !!$('realStart'),
    name: document.querySelector('#dTiming .ftname').textContent, pill: document.querySelector('#dTiming .ftpill').textContent, on: [...document.querySelectorAll('#dTiming .ftico.on')].length,
    onPre: !!document.querySelector('#dTiming .ftwic .ftico.on'), m: Fuel._ft.m }));
  ok(B.open && B.head === 'Carb and Protein Timing', `Full Breakdown shows "Carb and Protein Timing" (${B.head})`);
  ok(!B.sw, 'the Use My Real Workout Start Time switch is gone');
  ok(B.name === 'Pre-Workout' && B.m === 980, `the dot starts at the time now (4:20 PM → ${B.name}, minute ${B.m})`);
  ok(/^3:00\s*–\s*6:00\s*PM$/.test(B.pill.replace(/ /g, ' ')), `the time pill is compact in 12-hour time ("${B.pill}")`);
  ok(B.on === 1 && B.onPre, 'only the Pre-Workout icon is lit');
  await page.evaluate(() => { ui.timeFmt = '24'; renderToday(); }); await sleep(200);
  const p24 = await page.evaluate(() => document.querySelector('#dTiming .ftpill').textContent);
  ok(p24 === '15:00–18:00', `the pill follows the 24-hour setting ("${p24}")`);
  await page.evaluate(() => { ui.timeFmt = '12'; renderToday(); }); await sleep(200);

  // drag: frames, the small pill with the exact time, release → the middle of the window, the pill opens to its times
  const r = await page.evaluate(() => { const b = document.querySelector('#dTiming .ftrack').getBoundingClientRect(); return { x: b.left, y: b.top + b.height / 2, w: b.width }; });
  const x0 = r.x + r.w * (await page.evaluate(() => Fuel.pctOf(Fuel._ft.f, Fuel._ft.m))) / 100;
  await page.evaluate(() => { window.__fr = []; let l = performance.now(); const f = t => { window.__fr.push(t - l); l = t; if(window.__fr.length < 400) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await page.mouse.move(x0, r.y); await page.mouse.down();
  for(let i = 1; i <= 24; i++){ await page.mouse.move(x0 + (r.x + r.w * .7 - x0) * i / 24, r.y); await sleep(16); }
  const D = await page.evaluate(() => { const p = document.querySelector('#dTiming .ftpill'); return { mini: p.classList.contains('mini'), txt: p.textContent, name: document.querySelector('#dTiming .ftname').textContent, drag: Fuel._ft.drag }; });
  ok(D.drag && D.mini && /^\d{1,2}:\d{2}\s*[AP]M$/.test(D.txt.replace(/ /g, ' ')), `while dragging: a small pill with the exact time ("${D.txt}")`);
  ok(D.name === 'Workout', `the card follows the dot (${D.name})`);
  await page.mouse.up(); await sleep(900);
  const R = await page.evaluate(() => { const f = Fuel._ft.f, s = f.segs[Fuel.segAt(f, Fuel._ft.m)]; const p = document.querySelector('#dTiming .ftpill');
    return { m: Fuel._ft.m, mid: (s.a + s.b) / 2, mini: p.classList.contains('mini'), txt: p.textContent, fit: p.scrollWidth <= p.clientWidth + 1, lit: !!document.querySelector('#dTiming .ftwic[data-j="2"] .ftico.on'), fr: window.__fr.slice() }; });
  ok(R.m === R.mid, `let go: the dot springs to the middle of the window (${R.m} = ${R.mid})`);
  ok(!R.mini && /–/.test(R.txt) && R.fit, `the pill opens back to the window's times and fits ("${R.txt}")`);
  ok(R.lit, 'the Workout icon is lit');
  const fr = R.fr.slice(5).sort((a, b) => a - b), p50 = fr[Math.floor(fr.length / 2)];
  ok(p50 < 20, `the drag runs at the screen's pace (middle frame ${p50.toFixed(1)} ms)`);
  // keyboard: arrow → the next window
  await page.focus('#dTiming .ftrack'); await page.keyboard.press('ArrowRight'); await sleep(500);
  ok(await page.evaluate(() => document.querySelector('#dTiming .ftname').textContent) === 'Post-Workout', 'arrow key: the next window');

  // ---- rest day and "not sure yet" ----
  const RS = await page.evaluate(() => { days[todayKey()] = { type: 'rest' }; const f = Fuel.plan(); delete days[todayKey()]; return { keys: f.segs.map(s => s.k), c: f.segs.reduce((a, s) => a + s.c, 0) }; });
  ok(RS.keys.join() === 'ftMorning,ftMidday,ftEvening' && Math.round(RS.c) === 250, `rest day: Morning · Midday · Evening, adding up to the rest-day carbs (${Math.round(RS.c)})`);
  await seed(false); await page.goto(`http://localhost:${port}/?r=2`); await sleep(700);
  await page.evaluate(() => $('advBtn').click()); await sleep(600);
  const N = await page.evaluate(() => { const f = Fuel.plan(); return { sure: f.sure, score: Fuel.exam(todayKey()).score, geo: f.geo.map(g => Math.round(g[1] - g[0])), pill: document.querySelector('#dTiming .ftpill').hidden, name: document.querySelector('#dTiming .ftname').textContent, due: Fuel.due() }; });
  ok(!N.sure && N.score < 70, `scattered workout times fail the exam (score ${N.score})`);
  ok(N.geo.join() === '29,14,14,14,29' && N.pill, `not sure: the workout in the middle, no clock times (${N.geo.join(' · ')})`);
  ok(N.name === 'Pre-Workout' && !N.due, 'not sure: the dot waits on Pre-Workout and the coach sends no card');

  // ---- the Gym Coach's window card ----
  await seed(true); await page.goto(`http://localhost:${port}/?r=3`); await sleep(5200);   // the first check runs a few seconds after start
  const C = await page.evaluate(() => ({ sent: ui.fuelSent, again: Fuel.tick(), dot: ['cp-gym', 'cb-gym'].some(id => $(id) && $(id).classList.contains('new')) }));
  ok(C.sent && C.sent.d === TODAY && C.sent.pre === 1, `the pre-workout card was sent once the window was open (${JSON.stringify(C.sent)})`);
  ok(C.again === false, 'it is sent only once');
  await page.evaluate(() => Coach.open('gym')); await sleep(600);
  const K = await page.evaluate(() => { const c = document.querySelector('#coachList .ccard.ftchat'); return c && { name: c.querySelector('.fth b').textContent, pill: c.querySelector('.ftpill').textContent, btns: [...c.querySelectorAll('.ccbtn')].map(b => b.textContent), text: [...document.querySelectorAll('#coachList .cmsg.bot')].map(m => m.textContent).join(' | ') }; });
  ok(K && K.name === 'Pre-Workout' && /6:00/.test(K.pill), `the chat card: Pre-Workout with its times (${K && K.pill})`);
  ok(K && K.btns.join() === 'Dismiss,Open Full Breakdown', `its buttons: ${K && K.btns.join(' / ')}`);
  ok(K && /Training at 6:00\s*PM/.test(K.text.replace(/ /g, ' ')), 'the coach says when the training is');
  await page.evaluate(() => Coach.minimize()); await page.goto(`http://localhost:${port}/?r=4`); await sleep(900);
  await page.evaluate(() => Coach.open('gym')); await sleep(600);
  const K2 = await page.evaluate(() => { const c = document.querySelector('#coachList .ccard.ftchat'); return c && { btns: c.querySelectorAll('.ccbtn').length, stats: !!c.querySelector('.ftstats') }; });
  ok(K2 && K2.btns === 2 && K2.stats, 'after a restart the card comes back whole, with its buttons');
  await page.evaluate(() => [...document.querySelectorAll('#coachList .ccard.ftchat .ccbtn')].pop().click()); await sleep(1400);
  const O = await page.evaluate(() => ({ open: $('ovAdv').classList.contains('open'), name: document.querySelector('#dTiming .ftname').textContent }));
  ok(O.open && O.name === 'Pre-Workout', `Open Full Breakdown opens it on that window (${O.name})`);
  // saved chat: only a well-formed { d, w } is kept; anything else comes back as a plain old card
  const G = await page.evaluate(() => { GymIntel.chatSave('fueltest', [{ who: 'bot', text: '', cards: [{ title: 'x' }], fuel: { d: 'bad', w: 'evil' } }, { who: 'bot', text: '', cards: [{ title: '' }], fuel: { d: todayKey(), w: 'post', x: 1 } }]);
    const m = GymIntel.chatLoad('fueltest'); GymIntel.chatSave('fueltest', null); return m.map(x => x.fuel ? JSON.stringify(x.fuel) : 'none'); });
  ok(G[0] === 'none' && G[1] === JSON.stringify({ d: TODAY, w: 'post' }), `the saved chat keeps only a well-formed window card (${G.join(' · ')})`);
  // post-workout: once the workout is really finished
  const P = await page.evaluate(() => { sessions.push({ id: 'now', name: 'Legs', type: 'legs', date: todayKey(), start: new Date(2026, 11, 16, 15, 0).toISOString(), mins: 70, exercises: [], vol: 0, kcal: 300 });
    const f = Fuel.plan(), post = f.segs.find(s => s.ic === 'post'); return { src: f.src, post: [post.a, post.b], due: Fuel.due(16 * 60 + 20) }; });
  ok(P.src === 'done' && P.post[0] === 970 && P.due && P.due.w === 'post', `after a finished workout the post-workout window starts at its real end (${P.post.join('-')}, due ${JSON.stringify(P.due)})`);

  // ---- the coaches' links ----
  const L = await page.evaluate(() => ({ line: Fuel.coachLine(), ctx: AthleteContext.build({ id: 'gymx', scopes: ['dayplan'], budget: 4000 }).text, chart: (CoachCharts.render({ kind: 'fuel', window: 'pre' }) || {}).html || '', kinds: CoachCharts.kinds().includes('fuel') }));
  ok(/Carb and protein timing today/.test(L.line) && /Post-Workout 16:10-18:10: carbs 0\/112 g/.test(L.line), 'the coaches read today\'s windows with eaten / suggested');
  ok(/Carb and protein timing today/.test(L.ctx), 'it is in the coaches\' shared day plan');
  ok(L.kinds && /Pre-Workout/.test(L.chart) && /ftstats/.test(L.chart), 'the coaches can show the card in an answer (chart "fuel")');

  // ---- Light mode: the coloured words read clearly ----
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; }); await sleep(200);
  const CR = await page.evaluate(() => { const lum = c => { const m = c.match(/[\d.]+/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
    const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const bgOf = el => { while(el){ const b = getComputedStyle(el).backgroundColor; if(b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; el = el.parentElement; } return 'rgb(255,255,255)'; };
    return ['.fts.c small', '.fts.p small', '.ftrow.el small'].map(q => { const e = document.querySelector('#dTiming ' + q); return [q, +cr(getComputedStyle(e).color, bgOf(e)).toFixed(2)]; }); });
  CR.forEach(([q, v]) => ok(v >= 4.5, `Light mode: ${q} reads at ${v}:1`));

  // ---- early and late workouts (Dec 2026 fix): the windows still add up, the post-workout window runs past midnight, the icons never touch ----
  const EL = await page.evaluate(() => { const x0 = new Date(todayKey() + 'T12:00:00'); x0.setDate(x0.getDate() + 1); const d = x0.toLocaleDateString('en-CA'), out = {};   // tomorrow: no workout done yet
    ['23:00', '00:00', '04:30', '21:30'].forEach(tm => { days[d] = { type: 'gym', work: 'legs', time: tm }; const f = Fuel.plan(d), tg = targetFor(d), sum = k => Math.round(f.segs.reduce((a, s) => a + s[k], 0));
      const sp = Fuel.iconSpots(f).map(x => x[1]), gaps = sp.slice(1).map((v, i) => v - sp[i]);
      out[tm] = { c: sum('c'), p: sum('p'), tc: tg.c, tp: tg.p, post: (f.segs.find(s => s.ic === 'post') || {}).b, keys: f.segs.map(s => s.k).join(), lo: Math.min(...sp), hi: Math.max(...sp), gap: gaps.length ? Math.min(...gaps) : 99, range: f.segs.find(s => s.ic === 'post') ? Fuel.range(f.segs.find(s => s.ic === 'post')) : '' }; });
    delete days[d]; return out; });
  Object.entries(EL).forEach(([tm, x]) => {
    ok(x.c === Math.round(x.tc) && x.p === Math.round(x.tp), `${tm} workout: the windows add up to the targets (carbs ${x.c}/${x.tc}, protein ${x.p}/${x.tp}; ${x.keys})`);
    ok(x.lo >= 3 && x.hi <= 97 && x.gap >= 9, `${tm} workout: window icons inside the bar and clear of each other (${x.lo.toFixed(1)}–${x.hi.toFixed(1)} %, closest ${x.gap.toFixed(1)} %)`); });
  ok(EL['23:00'].post > 1440 && /AM/.test(EL['23:00'].range), `11 PM workout: the post-workout window runs past midnight (${EL['23:00'].range})`);
  // ---- the bar starts at the real sunrise of the day (owner 17 Dec 2026), from the phone's time zone; Athens: 7:35 in December, 6:03 in June ----
  { const cx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/Athens' }); await cx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => r.abort());
    const pa = await cx.newPage(); pa.on('pageerror', e => errs.push(e.message)); await pa.clock.setFixedTime(new Date('2026-12-17T10:00:00Z')); await pa.goto(`http://localhost:${port}/`); await sleep(800);
    const SR = await pa.evaluate(() => { localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
      targets = { goal: 'bulk', bw: 80, gym: { k: 2800, p: 180, c: 320, f: 80 }, rest: { k: 2400, p: 170, c: 250, f: 75 } }; const d = todayKey();
      dayLog[d] = [{ id: 'x', kind: 'quick', name: 'Night snack', time: '05:30', p: 10, c: 20, f: 2, kcal: 140 }];
      const rest = Fuel.plan(d); days[d] = { type: 'gym', work: 'legs', time: '18:00' }; const gym = Fuel.plan(d); days[d] = { type: 'gym', work: 'legs', time: '06:00' }; const early = Fuel.plan(d);
      return { dec: Fuel.sunrise('2026-12-17'), jun: Fuel.sunrise('2026-06-21'), rest0: rest.segs[0].a, restC: rest.segs[0].ce, gym0: gym.segs[0].a, gymK: gym.segs[0].k, gymC: gym.segs[0].ce, geo0: gym.geo[0][0],
        early0: early.segs[0].a, earlyK: early.segs[0].k, range: Fuel.range(rest.segs[0]) }; });
    ok(Math.abs(SR.dec - 455) <= 2 && Math.abs(SR.jun - 363) <= 2, `Athens sunrise from the time zone: 17 Dec ${Math.floor(SR.dec / 60)}:${String(SR.dec % 60).padStart(2, '0')}, 21 Jun ${Math.floor(SR.jun / 60)}:${String(SR.jun % 60).padStart(2, '0')}`);
    ok(SR.rest0 === SR.dec && SR.gym0 === SR.dec && SR.gymK === 'ftEarly' && SR.geo0 === 0 && /7:35/.test(SR.range), `the bar starts at sunrise on rest and gym days (Morning ${SR.range})`);
    ok(SR.restC === 20 && SR.gymC === 20, 'food eaten before sunrise (5:30 AM) still counts in the first window');
    ok(SR.earlyK === 'ftPre' && SR.early0 === 180, 'a 6 AM workout: the bar starts earlier, at its 3 AM pre-workout window');
    await cx.close(); }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
