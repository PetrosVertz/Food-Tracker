#!/usr/bin/env node
// The slim Gym Day / Rest Day pill on My Food Log (owner 22 Dec 2026) in the real app. Run: node tools/gymday-pill-e2e.js [--shots DIR]
// One centred pill, nothing cut (EN + GR, 390 / 320 wide, dark + light), no workout name or time; Skip and Workout are press and hold
// (a tap only shows the hint), Undo and Resume are taps, a trained day shows a gold Done, a redraw mid-hold does nothing.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright'), si = process.argv.indexOf('--shots'), SHOTS = si > 0 ? process.argv[si + 1] : '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const base = () => `http://localhost:${srv.address().port}`, sleep = ms => new Promise(r => setTimeout(r, ms)), errs = [];
async function open(browser, { day = 'gym', lang = 'en', mode = 'dark', w = 390 } = {}){
  const ctx = await browser.newContext({ viewport: { width: w, height: 844 } }); await ctx.route(u => !u.href.startsWith(base()), r => r.abort());
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message)); await page.clock.setFixedTime(new Date(2026, 11, 16, 16, 20)); await page.goto(base() + '/');
  await page.evaluate(([day, lang, mode]) => { localStorage.clear(); const s = (k, v) => localStorage.setItem(k, JSON.stringify(v)), T = '2026-12-16', d = new Date(2026, 11, 16, 14);
    s('ft.ui.v1', { setupDone: true, stk: { intro0: 1, intro: 1 }, lang, timeFmt: '12', theme: { mode, preset: 'lime' }, lastBackup: d.toISOString() });
    s('ft.targets.v1', { goal: 'bulk', bw: 80, gym: { k: 2800, p: 180, c: 320, f: 80 }, rest: { k: 2400, p: 170, c: 250, f: 75 } });
    s('ft.days.v1', { [T]: day === 'rest' ? { type: 'rest' } : { type: 'gym', work: 'push', time: '18:00' } });
    s('ft.gym.sessions', day === 'done' ? [{ id: 's0', name: 'Push', type: 'push', date: T, start: d.toISOString(), end: new Date(+d + 45e5).toISOString(), mins: 75, exercises: [], vol: 0, kcal: 300 }] : []); }, [day, lang, mode]);
  await page.goto(base() + '/?r=1#today'); await page.waitForSelector('#dBlocks .gdline .gymdaybtns'); await sleep(600); return page; }
const look = p => p.evaluate(() => { const L = document.querySelector('.gdline'), r = L.getBoundingClientRect(), lab = L.querySelector('.gdlab'), m = document.querySelector('.macrocard').getBoundingClientRect();
  const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const btns = [...L.querySelectorAll('.gymdaybtns>*')].map(b => { const c = getComputedStyle(b), q = b.getBoundingClientRect(), x = lum(c.color), y = lum(c.backgroundColor.startsWith('rgb') ? c.backgroundColor : 'rgb(0,0,0)');
    return { t: b.textContent, h: q.height, cr: (Math.max(x, y) + .05) / (Math.min(x, y) + .05), rgb: c.backgroundColor.startsWith('rgb'), cut: b.scrollWidth > b.clientWidth + 1 }; });
  return { h: r.height, w: r.width, off: Math.abs(r.left + r.right - innerWidth), inside: r.left >= 0 && r.right <= innerWidth, gap: m.top - r.bottom, cut: lab.scrollWidth > lab.clientWidth + 1 || L.scrollWidth > L.clientWidth + 1, lab: lab.textContent, txt: L.innerText.replace(/\s+/g, ' ').trim(), btns, day: dayInfo(curDay).type, live: !!active }; });
const hold = async (p, sel, ms) => { const b = await p.locator(sel).boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await sleep(ms); };
// a quick press inside the page: down and up in the same instant, so a slow machine can never turn it into a hold
const quick = (p, sel) => p.evaluate(sel => { const b = document.querySelector(sel); for(const k of ['pointerdown', 'pointerup']) b.dispatchEvent(new PointerEvent(k, { bubbles: true, button: 0 })); b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); }, sel);
(async () => {
  const browser = await pw.chromium.launch();
  // one page per language + theme; the day, the width and the font change inside it (loading the app again for every look was too slow on GitHub)
  const DAYS = ['gym', 'rest', 'done'];
  for(const lang of ['en', 'el']) await Promise.all(['dark', 'light'].map(async mode => { const p = await open(browser, { lang, mode });
    const looks = DAYS.map(day => ({ day, w: 390 })); if(mode === 'dark') looks.push(...DAYS.map(day => ({ day, w: 320 })), { day: 'gym', w: 390, font: 'DejaVu Sans' }, { day: 'gym', w: 320, font: 'DejaVu Sans' });   // a phone font much wider than Inter
    for(const o of looks){ const n = [o.day, lang, o.w, mode, o.font].filter(Boolean).join(' '); await p.setViewportSize({ width: o.w, height: 844 });
      await p.evaluate(([o, T]) => { let st = $('gdFont'); if(!st){ st = document.createElement('style'); st.id = 'gdFont'; document.head.append(st); } st.textContent = o.font ? `#dBlocks *{font-family:'${o.font}',sans-serif!important}` : '';
        days[T] = o.day === 'rest' ? { type: 'rest' } : { type: 'gym', work: 'push', time: '18:00' };
        sessions = o.day === 'done' ? [{ id: 's0', name: 'Push', type: 'push', date: T, start: T + 'T12:00:00Z', end: T + 'T13:15:00Z', mins: 75, exercises: [], vol: 0, kcal: 300 }] : []; renderTodayRec(); }, [o, '2026-12-16']);
      await sleep(350); const s = await look(p);
      if(SHOTS){ fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, n.replace(/ /g, '-') + '.png'), clip: { x: 0, y: 0, width: o.w, height: 400 } }); }
      ok(s.btns.length === (o.day === 'gym' ? 2 : 1) && s.h <= 46 && s.off <= 2 && s.inside && !s.cut && Math.abs(s.gap - 12) <= 1 && s.btns.every(b => b.h === 32 && !b.cut), `${n}: slim, centred, nothing cut, 12 px over the macros (${s.h} × ${Math.round(s.w)}, gap ${s.gap}, "${s.txt}")`);
      ok(s.btns.every(b => !b.rgb || b.cr >= 4.5), `${n}: button text reads (${s.btns.map(b => b.cr.toFixed(1)).join(', ')})`);
      ok(!/push|PM|:/i.test(s.txt), `${n}: no workout name, no time`); }
    await p.context().close(); }));

  let p = await open(browser), s = await look(p);
  ok(s.lab === 'Gym Day' && s.btns.map(b => b.t).join() === 'Skip,Workout', 'gym day: Skip and Workout');
  await quick(p, '[data-skipday]'); await sleep(300); s = await look(p);
  ok(s.day === 'gym' && (await p.locator('#toastMsg').textContent()) === 'Hold To Skip', 'a tap on Skip only shows Hold To Skip');
  await sleep(800); ok((await look(p)).day === 'gym', 'still a gym day later');
  const held = await p.evaluate(() => { const b = document.querySelector('[data-skipday]'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); const on = b.classList.contains('holding'); renderTodayRec(); return on; });
  ok(held, 'the pill fills while held'); await sleep(900); ok((await look(p)).day === 'gym', 'redrawn while held: nothing is skipped');
  await hold(p, '[data-skipday]', 950); await p.mouse.up(); await p.waitForSelector('[data-unskip]');
  if(await p.locator('.ov.open').count()) console.log('     (a window is open after Skip)');
  s = await look(p); ok(s.day === 'rest' && s.lab === 'Gym Skipped' && s.btns[0].t === 'Undo', `holding Skip skips: "${s.txt}"`);
  await p.locator('[data-unskip]').click(); await sleep(200); s = await look(p); ok(s.day === 'gym' && s.btns.length === 2, 'Undo (a tap) brings the gym day back');
  await quick(p, '[data-gymstart]'); await sleep(700); ok(!(await look(p)).live, 'a tap on Workout does not start');
  await hold(p, '[data-gymstart]', 750); await p.mouse.up(); await p.waitForFunction(() => !!active); await sleep(1200); s = await look(p); ok(s.live, 'holding Workout starts the workout');
  await p.evaluate(() => { $('ovExPick').classList.remove('open'); $('ovSession').classList.remove('open'); renderTodayRec(); }); await sleep(500); s = await look(p); ok(s.btns.map(b => b.t).join() === 'Resume', 'running: only Resume');
  await p.locator('[data-gymresume]').click(); await p.waitForFunction(() => $('ovSession').classList.contains('open')); ok(await p.evaluate(() => $('ovSession').classList.contains('open')), 'Resume is a tap'); await p.context().close();
  p = await open(browser, { day: 'rest' }); s = await look(p); ok(s.lab === 'Rest Day' && s.btns.map(b => b.t).join() === 'Workout', 'rest day: only Workout');
  ok(await p.evaluate(() => !document.querySelector('#pgToday .stkbub') && !document.querySelector('#dBlocks .gdline>:not(.gdlab):not(.gymdaybtns)') && document.querySelectorAll('#pgFoods .stkbub,#pgGym .stkbub').length === 2), 'no streak and no Gym Day / Rest Day icon on My Food Log; the streak stays on Database and Gym Buddy'); await p.context().close();
  p = await open(browser, { day: 'done' }); s = await look(p); ok(s.btns.map(b => b.t).join() === 'Done', 'trained today: a gold Done, no Skip or Workout'); await p.context().close();
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL Error: the test stopped: ' + String(e && e.message || e).split('\n').slice(0, 12).join(' | ')); process.exit(1); });
