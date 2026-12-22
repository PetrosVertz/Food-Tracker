#!/usr/bin/env node
// First setup + app tour (Dec 2026, owner-approved Version 2 mock-up) in the real app (Playwright). Run: node tools/setup-tour-e2e.js [--shots DIR]
// A new user gets the full-screen setup (Welcome without a numbered list, the phone's language), Skip on every page saves nothing,
// a filled setup saves sex / age / height / weight / goal / training / food (Type It In too) and Gym Buddy is the first tab; the tour
// (17 screens, 54 parts, every word in both languages, pictures on disk) steps, jumps, pauses, shows the finger, follows Reduce Motion;
// Settings › About › Watch The Tour Again; the backup reminder switch; an old supplement with no times no longer breaks a workout.
const path = require('path'), fs = require('fs'), http = require('http');
const root = path.resolve(__dirname, '..'), SHOTS = (process.argv.indexOf('--shots') > 0 && process.argv[process.argv.indexOf('--shots') + 1]) || null;
let pass = 0, fails = 0;
const must = (c, m) => { if(c){ pass++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } };
function serve(){ const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  return new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); }); }
async function fresh(browser, port, o = {}){
  const ctx = await browser.newContext({ viewport: o.vp || { width: 390, height: 844 }, locale: o.locale || 'en-GB', reducedMotion: o.still ? 'reduce' : 'no-preference', colorScheme: o.scheme || 'dark', isMobile: true, hasTouch: true });
  await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => r.abort());
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if(m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); if(o.seed) await p.evaluate(o.seed); if(o.seed) await p.reload({ waitUntil: 'load' });
  await p.waitForTimeout(900); return p; }
const shot = async (p, n) => { if(SHOTS){ fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); } };
const openIds = p => p.evaluate(() => [...document.querySelectorAll('.overlay.open')].map(o => o.id));
const next = async (p, ms = 650) => { await p.click('[data-sunav="next"]'); await p.waitForTimeout(ms); };
const skip = async (p, ms = 650) => { await p.click('[data-sunav="skip"]'); await p.waitForTimeout(ms); };

(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch(e) { console.log('skip: no Playwright'); process.exit(process.argv.includes('--strict') ? 1 : 0); }
  const srv = await serve(), port = srv.address().port, browser = await chromium.launch();
  try {
    // 0. the tour data: 17 screens, 54 parts, pictures on disk, words in both languages
    { const p = await fresh(browser, port);
      const d = await p.evaluate(() => { const out = {}; for(const L of ['en', 'el']){ const sc = TOUR_SHOTS[L]; out[L] = { n: sc.length, parts: sc.reduce((a, z) => a + z.stops.length, 0), imgs: sc.map(z => z.img),
        miss: sc.flatMap(z => [['trS_' + z.n], ...z.stops.map(s => ['tr_' + s[5] + 'T', 'tr_' + s[5], ...(s[6] ? [s[6]] : [])])].flat()).filter(k => !S[k] || !S[k][0] || !S[k][1]) }; } return out; });
      for(const L of ['en', 'el']){ must(d[L].n === 17 && d[L].parts === 54, `tour data (${L}): 17 screens, 54 parts (${d[L].n}, ${d[L].parts})`);
        must(d[L].imgs.every(f => fs.existsSync(path.join(root, f))), `tour pictures (${L}): all 17 are on disk`);
        must(!d[L].miss.length, `tour words (${L}): every screen name, part title, part text and button has English and Greek` + (d[L].miss.length ? ': missing ' + d[L].miss.slice(0, 5).join(', ') : '')); }
      await p.context().close(); }

    // 1. a brand-new user on a Greek phone: the setup is full screen, in Greek, Welcome has a thank-you and no numbered list
    let p = await fresh(browser, port, { locale: 'el-GR' });
    let ids = await openIds(p), box = await p.evaluate(() => { const r = document.querySelector('#suBody').getBoundingClientRect(); return [r.width, r.height, document.documentElement.lang, document.querySelector('.su-start h1').textContent, document.querySelectorAll('.su-start li,.su-start [class*="num"]').length]; });
    must(ids.includes('ovSetup'), 'new user: the setup opens by itself');
    must(box[0] >= 389 && box[1] >= 843, `the setup covers the whole screen (${box[0]} × ${box[1]})`);
    must(box[2] === 'el' && /Καλώς/.test(box[3]), 'a Greek phone gets the setup in Greek');
    must(box[4] === 0, 'Welcome: no numbered list');
    await shot(p, '01-welcome-el');
    // 2. Skip on every page: nothing is saved, the tour opens, Skip Tour → Opening Gym Buddy → Gym Buddy
    await next(p); for(let i = 0; i < 4; i++) await skip(p);
    await p.waitForTimeout(800); ids = await openIds(p);
    must(ids.includes('ovTour'), 'after the last page the tour opens');
    let saved = await p.evaluate(() => ({ ui: JSON.parse(localStorage.getItem('ft.ui.v1')), prof: profile, tg: targets, plan: gymPlan, w: Object.keys(weights).length }));
    must(saved.ui.setupDone && saved.ui.gymFirst && saved.ui.lang === 'el', 'Skip on every page: setup is done, Gym Buddy first, the language kept');
    must(!saved.prof.sex && !saved.prof.height && !saved.prof.age && !saved.prof.expSelf && !saved.prof.foodPrefs && !saved.w && !Object.keys(saved.plan).length, 'Skip on every page: nothing about the user is saved');
    await p.click('.tr-skip'); await p.waitForTimeout(500);
    must(await p.isVisible('.su-done'), 'Skip Tour: Opening Gym Buddy shows');
    must(/Παραλείφθηκαν/.test(await p.textContent('.su-done p')), 'the done page names the skipped pages');
    await p.waitForTimeout(2200); ids = await openIds(p);
    must(!ids.length && (await p.evaluate(() => location.hash)) === '#gym', 'then the setup closes on Gym Buddy');
    must(!p.errs.length, 'no page errors (skip path)' + (p.errs.length ? ': ' + p.errs[0] : ''));
    await p.context().close();

    // 3. a filled setup in English: General applies at once, every choice is saved
    p = await fresh(browser, port, { locale: 'en-GB' });
    await next(p); await shot(p, '02-general');
    await p.click('[data-suth="dark"]'); await p.waitForTimeout(200);
    must(await p.evaluate(() => document.documentElement.dataset.theme === 'dark'), 'General: Dark applies at once');
    await p.click('[data-suun="imperial"]'); await p.click('[data-subk]');
    must(await p.evaluate(() => ui.units.w === 'lb' && ui.units.h === 'ft'), 'General: Imperial applies at once');
    await skip(p); await p.waitForTimeout(100);
    must(await p.evaluate(() => !ui.units && !ui.bkRemindOff), 'General: Skip puts units back and keeps the backup reminder');
    await p.click('[data-sunav="back"]'); await p.waitForTimeout(600);
    await p.click('[data-subk]'); await next(p);
    // About You: Continue needs a weight; the calories follow as they type
    await next(p, 400); must(await p.evaluate(() => SUP.step === 'you'), 'About You: Continue without a weight stays on the page');
    await p.click('[data-susex="f"]'); await p.fill('#suAge', '28'); await p.fill('#suH', '168'); await p.fill('#suBw', '62'); await p.click('[data-sugoal="recomp"]'); await p.waitForTimeout(200);
    must(/\d,?\d{3} \/ \d,?\d{3} kcal/.test(await p.textContent('#suKcal')), 'About You: gym / rest day calories show as they type');
    must(await p.evaluate(() => { const c = [...document.querySelectorAll('[data-sugoal] span')]; return c.length === 3 && c.every(s => s.scrollHeight <= s.clientHeight + 1); }), 'About You: every goal line fits on one line');
    await shot(p, '03-you'); await next(p);
    await p.click('[data-sugym="2"]'); await p.click('[data-sutod="morning"]'); await p.click('[data-suexp="new"]');
    must(/4 days/.test(await p.textContent('.su-count')), 'Your Training: the day count follows the taps');
    await shot(p, '04-train'); await next(p);
    await p.click('[data-fp="milk"]'); await p.click('[data-fp="halal"]'); await p.click('[data-fptype="d"]'); await p.fill('[data-fpadd="d"] input', 'Kiwi'); await p.press('[data-fpadd="d"] input', 'Enter'); await p.waitForTimeout(150);
    must(await p.evaluate(() => !document.querySelector('[data-fp="alcohol"]') && document.querySelectorAll('.fpchips[data-fpside="a"] [data-fp]').length === 14), 'Your Food: 14 allergens, Alcohol no longer offered');
    must(!(await p.evaluate(() => document.querySelector('[data-suall]').classList.contains('on'))), 'Your Food: I Eat Everything turns off when something is picked');
    await shot(p, '05-food'); await next(p, 900);
    saved = await p.evaluate(() => ({ ui: JSON.parse(localStorage.getItem('ft.ui.v1')), prof: profile, tg: targets, plan: Object.keys(gymPlan).sort().join(','), w: Object.values(weights) }));
    must(saved.prof.sex === 'f' && saved.prof.age === 28 && saved.prof.height === 168 && saved.w[0] === 62, 'saved: sex, age, height and weight');
    must(saved.tg.goal === 'recomp' && saved.tg.gym.k > 1000, 'saved: the goal and its calorie targets');
    must(saved.plan === '1,2,3,5' && saved.prof.gymTime === '08:00' && saved.prof.expSelf === 'new', 'saved: training days, morning, Beginner');
    must(JSON.stringify(saved.prof.foodPrefs) === JSON.stringify({ allergies: ['milk'], allergyText: '', avoid: ['halal'], avoidText: 'Kiwi' }), 'saved: food choices, with the typed word');
    must(saved.ui.bkRemindOff === true && saved.ui.gymFirst === true, 'saved: backup reminder off; Gym Buddy first');
    // 4. the tour: outlines, timer, Next / Back, tap sides, finger, scroll
    await p.waitForTimeout(1200); await shot(p, '06-tour');
    let tr = await p.evaluate(() => { const b = document.querySelector('.tr-ring').getBBox(), s = TOUR_SHOTS.en[0].stops[0]; return { bars: document.querySelectorAll('.tr-bars i').length, b: [b.x, b.y, b.width, b.height].map(Math.round), s: s.slice(0, 4), card: document.querySelector('.tr-card').classList.contains('on'), t: document.querySelector('.tr-title').textContent }; });
    must(tr.bars === 17 && tr.card && tr.t === 'Workouts', 'tour: 17 bars, the first part paused with its card');
    must(tr.b.every((v, i) => Math.abs(v - tr.s[i]) <= 2), `tour: the outline sits on the part (${tr.b} vs ${tr.s})`);
    let w0 = await p.evaluate(() => parseFloat(document.querySelector('.tr-time i').style.width) || 0); await p.waitForTimeout(700);
    let w1 = await p.evaluate(() => parseFloat(document.querySelector('.tr-time i').style.width) || 0);
    must(w1 > w0, `tour: the timer line runs (${w0}% → ${w1}%)`);
    await p.click('.tr-pp'); w0 = await p.evaluate(() => document.querySelector('.tr-time i').style.width); await p.waitForTimeout(500);
    must(w0 === await p.evaluate(() => document.querySelector('.tr-time i').style.width), 'tour: Pause stops the timer'); await p.click('.tr-pp');
    await p.click('.tr-next'); await p.waitForTimeout(700); must(await p.textContent('.tr-title') === 'RECOVERY+', 'tour: Next goes to the next part');
    await p.click('.tr-back'); await p.waitForTimeout(700); must(await p.textContent('.tr-title') === 'Workouts', 'tour: Back goes to the part before');
    for(let i = 0; i < 7; i++){ await p.click('.tr-next'); await p.waitForTimeout(650); }
    must(await p.textContent('.tr-next') === 'Start Workout', 'tour: the last Gym Buddy part says Start Workout');
    const before = await p.evaluate(() => document.querySelector('.tr-dot').style.left);
    await p.click('.tr-next'); await p.waitForTimeout(150);
    const d1 = await p.evaluate(() => ({ on: document.querySelector('.tr-dot').classList.contains('on'), l: document.querySelector('.tr-dot').style.left, t: document.querySelector('.tr-dot').style.top }));
    await p.waitForTimeout(1300); await shot(p, '07-finger');
    const d2 = await p.evaluate(() => ({ via: TOUR_SHOTS.en[1].via, l: document.querySelector('.tr-dot').style.left, t: document.querySelector('.tr-dot').style.top, ph: document.querySelector('.tr-dot').dataset.ph }));
    must(d1.on && d1.l !== d2.l && d2.l === d2.via[0] + 'px', `tour: the dot appears away from Start Workout (${d1.l}, ${d1.t}) and travels to it (${d2.l}, ${d2.t})`);
    await p.waitForTimeout(1500); must(await p.textContent('.tr-title') === 'Saved Workouts', 'tour: after the press the Start Workout screen shows');
    await p.click('.tr-zr', { position: { x: 200, y: 60 } }); await p.waitForTimeout(500); must(await p.textContent('.tr-chip') === 'Live Workout', 'tour: tapping the right side jumps to the next screen');
    await p.click('.tr-zl', { position: { x: 20, y: 60 } }); await p.waitForTimeout(500); must(await p.textContent('.tr-chip') === 'Start Workout', 'tour: tapping the left side goes back one screen');
    await p.evaluate(() => { for(let i = 0; i < 13; i++) document.querySelector('.tr-zr').click(); }); await p.waitForTimeout(1300);
    must(await p.textContent('.tr-chip') === 'Social Hub', 'tour: right taps reach the Social Hub');
    let scr = false; for(let i = 0; i < 12 && !scr; i++){ await p.click('.tr-next'); for(let j = 0; j < 6 && !scr; j++){ await p.waitForTimeout(60); scr = await p.evaluate(() => !!document.querySelector('.tr-shots img.tr-scroll,.tr-shots img.tr-nomove')); } }
    await p.waitForTimeout(1400); must(scr && await p.textContent('.tr-title') === 'Leaderboards', 'tour: the lower Social Hub comes in as a page scroll, not a swipe');
    await p.evaluate(() => { for(let i = 0; i < 9; i++) document.querySelector('.tr-zr').click(); }); await p.waitForTimeout(400);
    await p.evaluate(() => { document.querySelector('.tr-zr').click(); }); await p.waitForTimeout(600);
    must(await p.isVisible('.su-done'), 'tour: past the last screen it ends on Opening Gym Buddy');
    await p.waitForTimeout(2200); must(!(await openIds(p)).length, 'the app is open on Gym Buddy');
    // 5. Settings › About › Watch The Tour Again; Your Data › Weekly Backup Reminder
    await p.evaluate(() => { go('settings'); open('ovSAbout'); }); await p.waitForTimeout(400); await p.evaluate(() => document.getElementById('tourAgainBtn').click()); await p.waitForTimeout(900);
    must((await openIds(p)).join() === 'ovTour', 'Settings › About › Watch The Tour Again opens the tour alone');
    await p.click('.tr-skip'); await p.waitForTimeout(600); must(!(await openIds(p)).length, 'Skip Tour from Settings just closes it (no setup page)');
    await p.evaluate(() => { document.querySelector('[data-sp="ovSData"]').click(); }); await p.waitForTimeout(500);
    must(await p.evaluate(() => document.getElementById('bkRemOn').checked === false), 'Settings › Your Data: the backup reminder switch shows Off');
    await p.evaluate(() => { const c = document.getElementById('bkRemOn'); c.click(); }); must(await p.evaluate(() => !ui.bkRemindOff), 'Settings › Your Data: turning it on saves');
    must(!p.errs.length, 'no page errors (filled path + tour)' + (p.errs.length ? ': ' + p.errs[0] : ''));
    await p.context().close();

    // 6. Reduce Motion: the timer starts paused and no finger travels
    p = await fresh(browser, port, { still: true, seed: () => localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en' })) });
    await p.evaluate(() => Tour.start()); await p.waitForTimeout(400);
    must(await p.evaluate(() => document.querySelector('.tr-pp').getAttribute('aria-label') === 'Play'), 'Reduce Motion: the tour waits (Play shows)');
    for(let i = 0; i < 8; i++){ await p.click('.tr-next'); await p.waitForTimeout(80); }
    must(await p.evaluate(() => !document.querySelector('.tr-dot').classList.contains('on')) && await p.textContent('.tr-chip') === 'Start Workout', 'Reduce Motion: no finger, the next screen opens at once');
    await p.context().close();

    // 7. small phone: the setup still fits, buttons on screen
    p = await fresh(browser, port, { vp: { width: 375, height: 667 } }); await next(p); await next(p);
    const ft = await p.evaluate(() => document.querySelector('.su-ft .primary').getBoundingClientRect().bottom); must(ft <= 667, `small phone: Continue stays on screen (${Math.round(ft)} px)`);
    await p.context().close();

    // 8. an old saved supplement with no times no longer breaks opening a workout; a saved Alcohol still shows
    p = await fresh(browser, port, { seed: () => { localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', gymFirst: true }));
      Store.save('supps', [{ id: 'cr', name: 'Creatine', dose: '5', unit: 'g', often: 'daily' }]); profile.foodPrefs = { allergies: [], allergyText: '', avoid: ['alcohol'], avoidText: '' }; saveProfile(); } });
    await p.evaluate(() => startSession(null)); await p.waitForTimeout(800);
    must(!p.errs.length && (await openIds(p)).includes('ovSession'), 'an old supplement with no times: the workout opens' + (p.errs.length ? ': ' + p.errs[0] : ''));
    must(await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = foodPrefsHtml(profile.foodPrefs); return !!d.querySelector('[data-fp="alcohol"].on'); }), 'a saved Alcohol still shows (and stays) in Food Preferences');
    await p.context().close();
  } catch(e) { fails++; console.log('FAIL  ' + (e.message || e).split('\n')[0]); }
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : `All checks passed (${pass})`); process.exit(fails ? 1 : 0);
})();
