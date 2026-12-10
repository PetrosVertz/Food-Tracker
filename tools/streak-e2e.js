#!/usr/bin/env node
// Refinement Patch 27 (#4, #31, #32) in the real app (Playwright). Run: node tools/streak-e2e.js   (also run by check.js --boot)
// Clock fixed to Thursday 26 Nov 2026 (Monday = 23 Nov). Week Planner pills: planned + done = tick, planned + missed = red X, today planned = gym icon,
// rest + workout = tick, rest = dash, future planned = gym icon, Skip = red X, a workout added to a skipped day = tick. Streak: +1 per workout day,
// the Streak Freeze card (one, never expires, no challenge), How Streaks Work says reset (not pause), all-rest planner = 0 at once and stays 0.
const path = require('path'), fs = require('fs'), http = require('http');
const root = path.resolve(__dirname, '..');
let pass = 0, fails = 0;
const must = (c, m) => { if(c){ pass++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } };
function serve(){ const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  return new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); }); }
const ses = d => ({ id: 's' + d, date: d, start: d + 'T18:00:00.000Z', vol: 4000, prs: [], exercises: [{ exId: 'bench', sets: [{ w: 80, r: 5, done: true }] }] });
// planner: Mon, Tue, Thu, Sat = Gym; Wed, Fri, Sun = Rest. Done: Mon 23 (planned), Wed 25 (rest day). Tue 24 planned, missed.
function seed(){ const plan = {}; [1, 2, 4, 6].forEach(d => { plan[d] = { tpl: 'gym' }; }); [3, 5, 0].forEach(d => { plan[d] = { tpl: 'rest' }; });
  return { 'ft.gym.plan': plan, 'ft.gym.sessions': [ses('2026-11-23'), ses('2026-11-25')], 'ft.gym.tpl': [], 'ft.profile.v1': { ach: { v: 1, got: {}, seen: 0 } } }; }
async function open(browser, port, o = {}){
  const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.dpr || 1 });
  const p = await ctx.newPage(); await p.clock.setFixedTime(new Date('2026-11-26T12:00:00'));
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if(m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await p.evaluate(([o, sd]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: o.lang || 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 } }));
    for(const [k, v] of Object.entries(sd)) localStorage.setItem(k, JSON.stringify(v)); }, [o, seed()]);
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500);
  await p.evaluate(() => { location.hash = '#gym'; }); await p.waitForTimeout(700);
  return p; }
const pills = p => p.evaluate(() => [...document.querySelectorAll('#ghWeek .wpd')].map(e => e.className.replace('wpd ', '') + ':' + (e.querySelector('i svg path') ? e.querySelector('i svg path').getAttribute('d').slice(0, 6) : 'dash')));
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch(e) { console.log('skip: no Playwright'); process.exit(process.argv.includes('--strict') ? 1 : 0); }
  const srv = await serve(), port = srv.address().port, browser = await chromium.launch();
  const X = 'M6 6l1', TICK = 'M5 12.';
  try {
    let p = await open(browser, port);
    let w = await pills(p);
    must(w[0] === 'done:' + TICK, 'Mon, planned + trained: green tick (' + w[0] + ')');
    must(w[1] === 'skip:' + X, 'Tue, planned + missed: red X (' + w[1] + ')');
    must(w[2] === 'done:' + TICK, 'Wed, rest day with a workout: tick (' + w[2] + ')');
    must(/^gym today:/.test(w[3]) && !w[3].includes(X), 'Thu (today), planned, not trained yet: gym icon, not an X (' + w[3] + ')');
    must(w[4] === 'rest:dash' && w[6] === 'rest:dash', 'Fri / Sun, rest without a workout: dash');
    must(/^gym:/.test(w[5]), 'Sat, future planned day: gym icon (' + w[5] + ')');
    let s = await p.evaluate(() => { const i = document.querySelectorAll('#ghWeek .wpd')[1].querySelector('i'), cs = getComputedStyle(i), v = Streak.view();
      return { aria: i.getAttribute('aria-label'), role: i.getAttribute('role'), bg: cs.backgroundColor, danger: getComputedStyle(document.documentElement).getPropertyValue('--t-danger').trim(), total: v.total, bub: document.querySelector('.stkbub b') && document.querySelector('.stkbub b').textContent, state: v.state }; });
    must(s.aria === 'Skipped' && s.role === 'img', 'the red X is announced as "Skipped"');
    must(s.total === 2 && s.state === 'on', `streak bumps per workout: 2 workout days this week = streak ${s.total} (${s.state})`);
    // Skip today → red X; then a workout logged for the missed Tuesday (history correction) → tick, streak +1
    await p.evaluate(() => { curDay = todayKey(); setDay({ type: 'rest', skipped: true }); renderAll(); }); await p.waitForTimeout(200);
    w = await pills(p);
    must(w[3] === 'skip today:' + X, 'Skip on today\'s planned workout: red X (' + w[3] + ')');
    await p.evaluate(s => { sessions.push(s); saveG('sessions'); renderAll(); }, ses('2026-11-24')); await p.waitForTimeout(200);
    w = await pills(p); s = await p.evaluate(() => Streak.view().total);
    must(w[1] === 'done:' + TICK && s === 3, 'a workout added for Tuesday: X becomes a tick and the streak follows (3)');
    await p.evaluate(() => { sessions.splice(sessions.findIndex(x => x.date === '2026-11-24'), 1); saveG('sessions'); renderAll(); }); await p.waitForTimeout(200);
    w = await pills(p); s = await p.evaluate(() => Streak.view().total);
    must(w[1] === 'skip:' + X && s === 2, 'that workout removed again: back to the red X, streak 2');
    // the streak window
    await p.evaluate(() => openStreak()); await p.waitForTimeout(400);
    s = await p.evaluate(() => { const b = $('stkBody'); return { sh: b.querySelectorAll('.stksavers .stkshield').length, on: b.querySelectorAll('.stksavers .stkshield.on').length, txt: b.querySelector('.stksavers').textContent,
      chal: !!b.querySelector('.stkchal'), how: [...b.querySelectorAll('.stkhow li')].map(l => l.textContent), n: b.querySelector('.stkn').textContent }; });
    must(s.sh === 1 && s.on === 1 && /Streak Freeze/.test(s.txt) && /1\/1/.test(s.txt) && /Complete 5 workouts in a week to earn 1/.test(s.txt), 'Streak Freeze card: one filled shield, "1/1" and the earn rule line');
    must(!s.chal && !s.how.some(x => /Consistency|every month|expire at the end|kept, not lost/i.test(x)), 'no Consistency Challenge, no monthly / expiring savers, no "kept, not lost"');
    must(s.how.some(x => /Rest Days turns streaks off and resets your streak to 0/.test(x)) && s.how.some(x => /Train 5 days in one week/.test(x)) && s.how.some(x => /adds 1 to your streak/.test(x)), 'How Streaks Work: +1 per workout, 5 days earn a freeze, all-rest = reset to 0');
    must(s.n === '2', 'streak window shows 2');
    await p.screenshot({ path: path.join(process.env.SHOTS || '/tmp', 'p27-streak-dark.png') });
    await p.evaluate(() => close('ovStreak')); await p.waitForTimeout(300);
    // all-rest planner: 0 at once, reset saved, back to Gym Days: still 0
    await p.evaluate(() => { for(let d = 0; d < 7; d++) gymPlan[d] = { tpl: 'rest' }; saveG('plan'); renderAll(); }); await p.waitForTimeout(400);
    s = await p.evaluate(() => { const v = Streak.view(), r = JSON.parse(localStorage.getItem('ft.streak.v1')); return { total: v.total, on: v.on, rs: r.rs, fz: v.freeze.n, toast: $('toast').textContent, bub: document.querySelector('.stkbub b') && document.querySelector('.stkbub b').textContent }; });
    must(s.total === 0 && !s.on && s.rs.includes('2026-11-26') && s.fz === 1, `all-rest planner: streak 0 now, reset saved, freeze kept (${JSON.stringify(s.rs)})`);
    must(/reset to 0/.test(s.toast), 'the planner message says reset: "' + s.toast.trim() + '"');
    await p.evaluate(() => { [1, 2, 4, 6].forEach(d => { gymPlan[d] = { tpl: 'gym' }; }); saveG('plan'); renderAll(); }); await p.waitForTimeout(300);
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(600);
    s = await p.evaluate(() => { const v = Streak.view(); return { total: v.total, on: v.on, next: v.week.next }; });
    must(s.total === 0 && !s.on && s.next === 4, 'Gym Days back the same day + restart: still 0 and off this week; new streak from Monday (goal 4)');
    must(!p.errs.length, 'no page errors ' + p.errs.join(' | '));
    await p.context().close();
    // light + Greek look
    p = await open(browser, port, { light: true, lang: 'el', w: 320, h: 640 });
    s = await p.evaluate(() => { const i = document.querySelectorAll('#ghWeek .wpd')[1].querySelector('i'); const c = getComputedStyle(i); return { bg: c.backgroundColor, fg: c.color, w: document.documentElement.scrollWidth }; });
    const L = c => { const [r, g, b] = c.match(/\d+/g).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
    const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    must(ratio(s.bg, s.fg) >= 4.5 && s.w <= 320, `light mode: red X readable (${ratio(s.bg, s.fg).toFixed(1)}:1), no sideways scroll at 320 px`);
    await p.screenshot({ path: path.join(process.env.SHOTS || '/tmp', 'p27-planner-light-el.png') });
    await p.evaluate(() => openStreak()); await p.waitForTimeout(400);
    s = await p.evaluate(() => $('stkBody').textContent);
    must(/Πάγωμα Σερί/.test(s) && !/Challenge/.test(s), 'Greek: Πάγωμα Σερί, no challenge');
    await p.screenshot({ path: path.join(process.env.SHOTS || '/tmp', 'p27-streak-light-el.png') });
    await p.context().close();
    p = await open(browser, port, {});
    s = await p.evaluate(() => { const i = document.querySelectorAll('#ghWeek .wpd')[1].querySelector('i'); const c = getComputedStyle(i); return { bg: c.backgroundColor, fg: c.color }; });
    must(ratio(s.bg, s.fg) >= 4.5, `dark mode: red X readable (${ratio(s.bg, s.fg).toFixed(1)}:1)`);
    await p.context().close();
  } catch(e) { fails++; console.log('FAIL  ' + (e && e.stack || e)); }
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails} check(s) failed, ${pass} ok.` : `\nAll ${pass} checks passed.`);
  process.exit(fails ? 1 : 0);
})();
