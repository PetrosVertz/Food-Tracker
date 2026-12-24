#!/usr/bin/env node
// Your First Workout in the setup, Pre-Saved workouts, the short welcome and the first-press tips (Dec 2026) in the real app (Playwright).
// Run: node tools/first-workout-e2e.js [--shots DIR]   (exit 1 = a check failed)
const path = require('path'), fs = require('fs'), http = require('http');
const root = path.resolve(__dirname, '..'), SHOTS = (process.argv.indexOf('--shots') > 0 && process.argv[process.argv.indexOf('--shots') + 1]) || null;
let pass = 0, fails = 0; const must = (c, m) => { if(c){ pass++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const serve = () => new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); });
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch(e) { console.log('skip: no Playwright'); process.exit(process.argv.includes('--strict') ? 1 : 0); }
  const srv = await serve(), port = srv.address().port, browser = await chromium.launch();
  const fresh = async (o = {}) => { const ctx = await browser.newContext({ viewport: o.vp || { width: 390, height: 844 }, locale: o.locale || 'en-GB', colorScheme: o.scheme || 'dark', isMobile: true, hasTouch: true });
    await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => r.abort()); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-24T10:00:00')); await p.goto(`http://localhost:${port}/`, { waitUntil: 'load' });   // a Thursday
    if(o.seed){ await p.evaluate(o.seed); await p.reload({ waitUntil: 'load' }); } await p.waitForTimeout(900); return p; };
  const shot = async (p, n) => { if(SHOTS){ fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); } };
  const W = (p, ms) => p.waitForTimeout(ms), nav = async (p, k) => { await p.click(`[data-sunav="${k}"]`); await W(p, 600); };
  const openIds = p => p.evaluate(() => [...document.querySelectorAll('.overlay.open')].map(o => o.id));
  const save = async p => { await p.click('#tpSave'); await W(p, 400); await p.click('#tnSave'); await W(p, 600); };
  const inView = p => p.evaluate(() => { const c = document.querySelector('.tipcard').getBoundingClientRect(), r = document.querySelector('.tipring').getBoundingClientRect(); return c.top >= 0 && c.bottom <= innerHeight + 1 && r.width > 20 && r.height > 20 && (r.bottom <= c.top || r.top >= c.bottom); });
  const toFirst = async p => { await nav(p, 'next'); await nav(p, 'skip'); await nav(p, 'skip'); await nav(p, 'next'); };   // Welcome, General, About You, Your Training (M W F)

  async function filled(){
    const p = await fresh(); await toFirst(p);
    must(/Page 4 of 6/.test(await p.textContent('.su-pg')) && await p.locator('[data-supre],[data-suown]').count() === 2 && await p.textContent('[data-sunav="skip"]') === 'Later', 'the page offers Use Pre-Saved, Pick My Own and Later'); await shot(p, '1-first');
    await p.click('[data-supre]'); await W(p, 400);
    must((await p.locator('[data-supick] > b').allTextContents()).join() === 'Push,Pull,Legs', 'Pre-Saved: Push, Pull and Legs'); await shot(p, '2-presaved');
    must(await p.evaluate(() => PRE_WORKOUTS.every(w => w.ex.length === 5 && new Set(w.ex).size === 5 && w.ex.every(id => { const x = EX().find(e => e.id === id); return x && ['dumbbell', 'cable', 'machine'].includes(x.e); }))), 'every Pre-Saved exercise exists and needs only dumbbells, cables or a basic machine');
    await p.click('[data-sunav="back"]'); await W(p, 300); must(await p.isVisible('[data-supre]'), 'Back leaves the list, not the page');
    await p.click('[data-supre]'); await W(p, 300); await p.click('[data-supick="push"]'); await W(p, 700);
    must((await openIds(p)).join() === 'ovSetup,ovTpl' && await p.locator('#tpList .tpcard').count() === 5 && await p.evaluate(() => tpls.length === 0), 'Push opens in the real editor, not saved yet'); await shot(p, '3-editor');
    must(await p.evaluate(() => { const r = document.querySelector('#tpSave').getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e.closest('#tpSave'); }), 'the editor is on top of the setup');
    await p.click('#tpList [data-i="0"] [data-su]'); await save(p);
    must(await p.evaluate(() => tpls.length === 1 && tpls[0].name === 'Push' && tpls[0].exercises[0].sets === 4) && /Push/.test(await p.textContent('.su-mine')) && /Monday/.test(await p.textContent('.su-mine')), 'saved with the change; the setup shows it, planned for Monday'); await shot(p, '4-saved');
    await p.click('[data-supre]'); await W(p, 300); await p.click('[data-supick="pull"]'); await W(p, 600); await save(p);
    must(/Wednesday/.test(await p.locator('.su-mine').nth(1).textContent()), 'a second one goes on the next training day');
    await nav(p, 'next'); await nav(p, 'skip');
    must(await p.evaluate(() => gymPlan[1].tpl === tpls[0].id && gymPlan[3].tpl === tpls[1].id && gymPlan[5].tpl === 'gym'), 'the Week Planner has Push on Monday, Pull on Wednesday, Friday free to choose');
    await W(p, 2300);
    must(await p.textContent('#tipT') === 'Gym Buddy' && /1 of 5/.test(await p.textContent('.tipn')) && await inView(p), 'the short welcome opens on the real page'); await shot(p, '5-welcome');
    must(await p.evaluate(() => document.querySelectorAll('#ghWeek .wpd.skip').length === 0 && document.querySelectorAll('#ghWeek .wpd.gym').length === 3), 'set up on a Thursday: Monday and Wednesday are not marked as missed');
    let ok5 = true; for(let i = 0; i < 4; i++){ await p.click('[data-tip2="go"]'); await W(p, 350); ok5 = ok5 && await inView(p); }
    must(ok5 && await p.textContent('#tipT') === 'Start Workout', 'five cards, each on the screen beside its button'); await shot(p, '6-welcome-start');
    await p.click('[data-tip2="go"]'); await W(p, 300); must(await p.evaluate(() => !Tips.running()), 'Done closes the welcome');
    for(const h of ['gym-lib', 'gym-rec', 'gym-prog', 'gym-week', 'today', 'food', 'profile']){ await p.evaluate(h => go(h), h); await W(p, 1300);
      const r = await p.evaluate(() => Tips.running()); must(r && await inView(p), `first time on #${h}: one tip, on the screen`); await shot(p, 'tip-' + h); if(r) await p.click('[data-tip2="go"]'); }
    await p.evaluate(() => go('gym-lib')); await W(p, 1300); must(await p.evaluate(() => !Tips.running()), 'the second time: no tip');
    await p.evaluate(() => startSession(tpls[0])); await W(p, 1900); must(await p.evaluate(() => Tips.running()) && await p.textContent('#tipT') === 'Your Exercise' && await inView(p), 'the first live workout: one tip on the exercise'); await shot(p, 'tip-live');
    await p.click('[data-tip2="go"]');
    must(!p.errs.length, 'no page errors (filled path) ' + (p.errs[0] || '')); await p.context().close(); }

  async function later(){
    const p = await fresh(); await toFirst(p); await nav(p, 'skip'); await nav(p, 'skip'); await W(p, 2300);
    await p.keyboard.press('Escape'); await W(p, 200); must(await p.evaluate(() => !Tips.running() && tpls.length === 0), 'Later saves no workout; Escape closes the welcome');
    must(await p.isVisible('[data-ghfirst]') && await p.evaluate(() => { const b = document.querySelector('[data-ghfirst]'), r = b.getBoundingClientRect(), k = document.querySelector('#ghLib').getBoundingClientRect(); return r.height >= 40 && r.bottom <= k.bottom && r.right <= k.right && b.scrollWidth <= b.clientWidth + 1; }), 'Gym Buddy shows Make Your First, inside its card'); await shot(p, '7-later');
    await p.click('[data-ghfirst]'); await W(p, 900); must((await openIds(p)).join() === 'ovTplNew' && await p.isVisible('#tnPre') && await p.evaluate(() => document.querySelector('#tnSaved').getBoundingClientRect().bottom <= Math.min(innerHeight, document.querySelector('#tnBody').getBoundingClientRect().bottom) + 1), 'it opens Add Workout with Use Pre-Saved, all three buttons whole'); await shot(p, '8-add');
    await p.click('#tnPre'); await W(p, 700); must(await p.evaluate(() => document.querySelector('#tnTitle').offsetHeight < 40), 'the Pre-Saved title is on one line'); await shot(p, '9-add-list'); await p.click('[data-tnp="legs"]'); await W(p, 700); await save(p);
    must(await p.evaluate(() => tpls.length === 1 && tpls[0].name === 'Legs') && !(await p.locator('[data-ghfirst]').count()), 'Legs is saved and the button goes away');
    await p.evaluate(() => go('gym-week')); await W(p, 1300); await p.click('[data-tip2="alt"]'); await p.evaluate(() => go('food')); await W(p, 1300);
    must(await p.evaluate(() => !Tips.running() && ui.tips.off === true), 'Turn Off Tips stops them all');
    await p.evaluate(() => document.querySelector('[data-sp="ovSAbout"]').click()); await W(p, 400); must(await p.evaluate(() => { const c = document.getElementById('tipsOn'), was = c.checked; c.click(); return !was && Tips.on(); }), 'Settings, About: the switch shows Off and turns them on again'); await shot(p, 'about');
    must(!p.errs.length, 'no page errors (later path) ' + (p.errs[0] || '')); await p.context().close(); }

  async function own(){   // Greek, small phone, Light; training days skipped
    const p = await fresh({ locale: 'el-GR', vp: { width: 360, height: 640 }, scheme: 'light' }); await nav(p, 'next'); for(let i = 0; i < 3; i++) await nav(p, 'skip'); await shot(p, 'el-first');
    await p.click('[data-supre]'); await W(p, 400); must(await p.evaluate(() => { const b = document.querySelector('.su-bd'); return b.scrollWidth <= b.clientWidth; }), 'Greek, small phone: nothing is wider than the screen'); await shot(p, 'el-pre'); await p.click('[data-sunav="back"]'); await W(p, 300);
    await p.click('[data-suown]'); await W(p, 1000); must((await openIds(p)).includes('ovExPick'), 'Pick My Own opens the exercise list');
    await p.evaluate(() => { close('ovExPick'); TP.exercises.push(exDefaults('goblet')); drawTpl(); }); await W(p, 500); await save(p);
    must(await p.evaluate(() => tpls.length === 1 && !SUP.skipped.includes('first')) && await p.isVisible('.su-mine'), 'their own workout is saved in the setup'); await nav(p, 'next'); await nav(p, 'skip');
    must(await p.evaluate(() => !Object.keys(gymPlan).length), 'training days skipped: nothing is put in the Week Planner'); await W(p, 2300);
    must(await inView(p), 'Greek, small phone: the welcome card fits'); await shot(p, 'el-welcome'); await p.click('[data-tip2="alt"]'); await W(p, 200);
    await p.evaluate(() => go('gym-rec')); await W(p, 1300); must(await inView(p), 'Greek, small phone: a long tip fits'); await shot(p, 'el-tip');
    must(!p.errs.length, 'no page errors (Greek) ' + (p.errs[0] || '')); await p.context().close(); }

  async function old(){   // someone who already uses the app
    const p = await fresh({ seed: () => { localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en' })); } });
    await p.evaluate(() => { gymPlan[1] = { tpl: 'gym' }; saveG('plan'); go('gym'); renderAll(); }); await W(p, 300);
    must(await p.evaluate(() => document.querySelectorAll('#ghWeek .wpd.skip').length === 1), 'an existing user keeps the red X for a missed day');
    await p.evaluate(() => go('gym-rec')); await W(p, 1300); must(await p.evaluate(() => !Tips.running() && !ui.tips), 'an existing user gets no surprise tips');
    await p.evaluate(() => { tpls.push({ id: 'old1', name: 'Mine', type: 'full', exercises: [exDefaults('bench')] }); saveG('tpl'); go('gym'); openSetup(); }); await W(p, 400); await nav(p, 'next'); await nav(p, 'skip'); await nav(p, 'skip'); await nav(p, 'next'); await nav(p, 'skip'); await nav(p, 'skip');
    must(await p.evaluate(() => tpls.length === 1 && gymPlan[1].tpl === 'gym' && !ui.setupAt), 'the setup run again: old workouts are not put on gym days by themselves');
    must(!p.errs.length, 'no page errors (existing user) ' + (p.errs[0] || '')); await p.context().close(); }
  try { for(const r of await Promise.allSettled([filled(), later(), own(), old()])) if(r.status === 'rejected') must(false, 'stopped halfway: ' + String(r.reason.message).slice(0, 400)); }
  finally { await browser.close(); srv.close(); }
  console.log(fails ? `\n${fails} check(s) failed` : `\nAll checks passed (${pass})`); process.exit(fails ? 1 : 0);
})();
