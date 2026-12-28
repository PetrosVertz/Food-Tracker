#!/usr/bin/env node
// Away Mode in the real app (js/away.js, owner 22 Dec 2026): the Gym Coach's notification after days with the routine broken → the window → pause →
// Week Planner / My Food Log / Athlete Profile show it → I'm Back; his chat card does the same. Run: node tools/away-e2e.js   (SHOT=<folder> saves pictures)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms)), SHOT = process.env.SHOT;
const NOW = new Date('2026-12-24T11:00:00');   // a Thursday; the routine broke on Monday
async function app(browser, scheme, lang, key){
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, deviceScaleFactor: SHOT ? 2 : 1, serviceWorkers: 'block' });
  await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => r.abort());
  const page = await ctx.newPage(); page.errs = []; page.on('pageerror', e => page.errs.push(e.message)); await page.clock.install({ time: NOW });
  await page.addInitScript(({ lang, key, scheme }) => { if(localStorage.getItem('ft.ui.v1')) return; const day = k => { const d = new Date('2026-12-24T18:00:00'); d.setDate(d.getDate() - k); return d; }, dk = d => d.toLocaleDateString('en-CA');
    const ses = [], sl = {}, log = {}; for(let k = 4; k <= 40; k++){ const d = day(k), id = dk(d); if([1, 3, 5].includes(d.getDay())) ses.push({ id: 'w' + k, date: id, start: d.toISOString(), end: new Date(+d + 36e5).toISOString(), mins: 60, name: 'Push', type: 'push', exercises: [{ exId: 'bench', sets: [{ id: 'a' + k, type: 'N', w: '80', r: '8', done: true }] }] });
      sl[id] = { takes: { cr: ['09:00'] } }; log[id] = [{ id: 'f' + k, kind: 'food', name: 'Rice', amt: 100, unit: 'g', kcal: 2400, p: 150, c: 280, f: 60, time: '20:00' }]; }
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('ft.ui.v1', { setupDone: true, lang, theme: { mode: scheme }, lastBackup: new Date().toISOString(), stk: { intro: 1, intro0: 1 } }); if(key) put('ft.settings.v1', { geminiKey: 'test-key', model: 'gemini-flash-latest' });
    put('ft.gym.sessions', ses); put('ft.supplog.v1', sl); put('ft.log.v1', log); put('ft.supps.v1', [{ id: 'cr', name: 'Creatine', qid: 'creatine', dose: 5, unit: 'g', often: 'daily', createdAt: '2026-01-01T10:00:00Z' }]);
    put('ft.gym.plan', { 1: { tpl: 'gym' }, 3: { tpl: 'gym' }, 5: { tpl: 'gym' } }); }, { lang, key, scheme });
  await page.goto(`http://localhost:${port}/`); await page.clock.runFor(3500); await sleep(500); return page; }
const shot = async (page, n) => { if(SHOT) await page.screenshot({ path: path.join(SHOT, n + '.png') }); };
const vis = (page, s) => page.evaluate(q => { const e = document.querySelector(q); return !!e && e.getClientRects().length > 0; }, s);
const step = async (page, ms) => { await page.clock.runFor(ms || 700); await sleep(350); };
(async () => {
  const browser = await pw.chromium.launch();
  await Promise.all([
    (async () => { const page = await app(browser, 'dark', 'en', false), txt = s => page.evaluate(q => (document.querySelector(q) || {}).textContent || '', s);
      const n = await page.evaluate(() => ({ on: document.getElementById('toast').classList.contains('show'), m: document.getElementById('toastMsg').textContent, b: document.getElementById('toastAct').textContent }));
      ok(n.on && /off for 3 days/.test(n.m) && n.b === 'Pause', `opening the app after 3 broken days: the notification (${n.m})`); await shot(page, '1-notification');
      await page.evaluate(() => document.getElementById('toastAct').click()); await step(page);
      ok(await vis(page, '#ovAway.open [data-aw="start"]') && await vis(page, '#ovAway [data-aw="break"]') && await page.inputValue('#awFrom') === '2026-12-21', 'Pause opens the window: first day filled in, Just A Break offered; no AI key needed'); await shot(page, '2-window');
      await step(page); for(let i = 0, y = null; i < 20; i++){ const n = await page.evaluate(() => document.querySelector('#ovAway .sheet').getBoundingClientRect().top); if(n === y) break; y = n; await step(page, 200); }   // the window has finished sliding in
      const fit = await page.evaluate(() => { const b = document.querySelector('#ovAway .sheet'), r = b.getBoundingClientRect(), f = document.getElementById('awayFt').getBoundingClientRect(); return b.scrollWidth <= b.clientWidth + 1 && f.bottom <= innerHeight && [...document.querySelectorAll('#ovAway button,#ovAway input')].every(e => { const q = e.getBoundingClientRect(); return !q.width || (q.left >= r.left - 1 && q.right <= r.right + 1); }); }); ok(fit, 'the window fits the phone, nothing cut off');
      await page.click('#ovAway [data-awwhy="sick"]'); await page.click('#ovAway [data-awwhy="travel"]'); await page.click('#ovAway [data-aw="start"]'); await step(page);
      ok(await page.evaluate(() => profile.away.length === 1 && profile.away[0].from === '2026-12-21' && profile.away[0].why === 'travel' && JSON.parse(localStorage.getItem('ft.profile.v1')).away.length === 1), 'Pause My Routine saves the trip from its first day');
      ok(await vis(page, '#dBlocks [data-away]') && await vis(page, '#dBlocks [data-gymstart]'), 'My Food Log says Away, and a workout can still be started'); await step(page, 9500); await shot(page, '3-food-log');
      await page.evaluate(() => { location.hash = '#gym'; }); await step(page);
      const wp = await page.evaluate(() => ({ red: document.querySelectorAll('#ghWeek .wpd.skip').length, aw: [...document.querySelectorAll('#ghWeek .wpd em')].filter(e => e.textContent === 'Away').length, pl: document.querySelectorAll('#ghWeek .wpd.away i svg').length })); ok(wp.red === 0 && wp.aw === 4 && wp.pl === 4, `Week Planner: Monday to today are grey "Away" with a plane (rest days too), no red X (${JSON.stringify(wp)})`); await shot(page, '4-gym');
      const bn = await page.evaluate(() => { const a = document.querySelector('#gBanner .awban'), r = a && a.getBoundingClientRect(), b = a && a.querySelector('[data-awoff]').getBoundingClientRect(); return r && { h: Math.round(r.height), right: r.right - b.right, fit: a.scrollWidth <= a.clientWidth, t: a.textContent }; });
      ok(bn && bn.h <= 60 && bn.right < 14 && bn.fit, `Gym Buddy home: the slim yellow Away Mode note with Disable on the right (${JSON.stringify(bn)})`);
      await page.click('#gBanner [data-awoff]'); await step(page); ok(await page.evaluate(() => !Away.now() && !document.querySelector('#gBanner .awban')), 'Disable ends Away Mode and the note goes'); await page.evaluate(() => document.getElementById('toastAct').click()); await step(page); ok(await page.evaluate(() => !!Away.now() && !!document.querySelector('#gBanner .awban')), 'Undo brings both back');
      await page.evaluate(() => { const td = todayKey(), keep = [profile.away, sessions.slice()]; window.__k = keep; profile.away = []; sessions.splice(0, sessions.length, ...sessions.filter(s => s.date <= addDays(td, -14))); renderGym(); }); await step(page);
      const bk = await page.evaluate(() => { const a = document.querySelector('#gBanner .alert'); return a && { h: Math.round(a.getBoundingClientRect().height), t: a.textContent }; }); ok(bk && bk.h <= 60 && /since your last workout/.test(bk.t), `the long-break note is slim (${JSON.stringify(bk)})`); await shot(page, '4b-break');
      await page.evaluate(() => { profile.away = window.__k[0]; sessions.splice(0, sessions.length, ...window.__k[1]); renderGym(); }); await step(page);
      for(const h of ['today', 'food', 'foods', 'mymeals', 'supps', 'knows', 'gym-lib', 'gym-prog', 'gym-rec', 'gym-week', 'profile', 'settings']){ await page.evaluate(h => { location.hash = '#' + h; }, h); await step(page);
        const b = await page.evaluate(() => { const pg = document.querySelector('section.page:not(.hide):not(.pghost)'), a = [...pg.querySelectorAll('.awban')].filter(e => e.offsetHeight), r = a[0] && a[0].getBoundingClientRect(), pin = (pg.querySelector(':scope>.pcar:not(.hide)') || pg.querySelector(':scope>header')).getBoundingClientRect().bottom;
          return { n: a.length, gap: r && Math.round(r.top - pin), h: r && Math.round(r.height), hit: !!r && !!document.elementFromPoint(r.right - 40, r.top + r.height / 2).closest('[data-awoff]') }; });
        ok(b.n === 1 && b.gap >= 10 && b.gap <= 14 && b.h <= 60 && b.hit, `#${h}: the Away Mode note is at the top and Disable can be tapped (${JSON.stringify(b)})`); await shot(page, 'pg-' + h); }
      await page.evaluate(() => { location.hash = '#gym'; }); await step(page);
      await page.evaluate(() => openStreak()); await step(page); ok(/Streak Protected/.test(await txt('#stkBody')), 'the streak window says Streak Protected'); await shot(page, '5-streak'); await page.click('#stkBody [data-stkrules]'); await step(page); ok(await txt('#stkRulesBody .srcard:last-child h3') === 'Away Mode', 'Streak Rules explains Away Mode'); await page.evaluate(() => document.querySelector('#stkRulesBody .srcard:last-child').scrollIntoView({ block: 'end' })); await step(page); await shot(page, '5b-rules'); await page.evaluate(() => close('ovStkRules')); await step(page); await page.evaluate(() => close('ovStreak')); await step(page);
      await page.evaluate(() => { location.hash = '#knows'; }); await step(page); ok(/paused since/.test(await txt('#apForm')), 'the Athlete Profile shows the pause'); await page.evaluate(() => document.querySelector('#apForm [data-away]').scrollIntoView({ block: 'center' })); await step(page); await shot(page, '6-profile');
      await page.click('#apForm [data-away]'); await step(page); await shot(page, '7-paused'); await page.click('#ovAway [data-aw="stop"]'); await step(page);
      ok(await page.evaluate(() => !Away.now() && Away.list()[0].to === '2026-12-23'), "I'm Back ends it yesterday"); await page.evaluate(() => document.getElementById('toastAct').click()); await step(page); ok(await page.evaluate(() => !!Away.now()), 'Undo brings it back');
      await page.evaluate(() => Away.stop()); await page.click('#apForm [data-away]'); await step(page); await page.click('#ovAway [data-awrm]'); await step(page); ok(await page.evaluate(() => !Away.list().length), 'an earlier trip can be removed');
      ok(!page.errs.length, 'no page errors' + page.errs.join(' | ')); })(),
    (async () => { const page = await app(browser, 'light', 'el', true); await shot(page, 'el-1-notification');
      ok(await page.evaluate(() => /3 μέρες/.test(document.getElementById('toastMsg').textContent) && [...document.querySelectorAll('.coachpill,.coachbub')].some(e => e.classList.contains('alert'))), 'Greek: the notification, and the "!" on the Gym Coach');
      await page.evaluate(() => { document.getElementById('toast').classList.remove('show'); location.hash = '#gym'; }); await step(page); await page.evaluate(() => Coach.open('gym')); await step(page, 1500); await shot(page, 'el-2-chat');
      ok(await page.evaluate(() => document.querySelectorAll('#coachList .cicard .ccacts .ccbtn').length === 3), 'the Gym Coach\'s chat card: Just A Break / Sick / Travelling');
      ok(await page.evaluate(() => { const c = document.querySelector('#coachList .cicard').getBoundingClientRect(); return [...document.querySelectorAll('#coachList .cicard .ccbtn')].every(b => { const r = b.getBoundingClientRect(); return r.left >= c.left + 8 && r.right <= c.right - 8 && b.scrollWidth <= b.clientWidth + 1; }); }), 'the three answers fit inside the card');
      await page.click('#coachList .cicard .ccbtn.pri'); await step(page); ok(await page.evaluate(() => !!Away.now() && !!document.querySelector('#coachList .cicard [data-cundo]')), 'Travelling in the chat pauses the routine, with Undo'); await shot(page, 'el-3-done');
      await page.evaluate(() => { Coach.minimize(); }); await step(page); await page.evaluate(() => $('toast').classList.remove('show')); await step(page); await shot(page, 'el-3b-gym'); await page.evaluate(() => Away.openWin()); await step(page); await shot(page, 'el-4-window');
      ok(!page.errs.length, 'no page errors (Greek, Light)' + page.errs.join(' | ')); })(),
  ]);
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
