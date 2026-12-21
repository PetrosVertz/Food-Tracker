#!/usr/bin/env node
// Coaches 2.0 step 3: the late-night "which day?" bubble in the real app (Playwright, clock fixed at 01:10). Run: node tools/lateday-e2e.js
// A food saved for today between 00:00 and 05:00 asks Yesterday / Today (+ back arrow); Yesterday moves it, Back removes it (nothing logged),
// Today keeps it; the session's answer is followed without asking; viewing yesterday's diary never asks; the habit is saved in profile.lateDay.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.on('pageerror', e => errs.push(e.message));
  const night = new Date(); night.setHours(1, 10, 0, 0);
  await page.clock.install({ time: night }); await page.clock.resume();
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() })); });
  await page.addInitScript(() => { window.__lateDayTest = true; });   // the bubble ignores automated browsers unless a test opts in
  await page.goto(`http://localhost:${port}/?r=1`); await sleep(500);
  const add = name => page.evaluate(n => { const d = todayKey(); (dayLog[d] = dayLog[d] || []).push({ id: 'x' + Math.random().toString(36).slice(2, 7), time: nowHM(), kind: 'meal', name: n, amt: 100, unit: 'g', kcal: 200, p: 10, c: 20, f: 5 }); saveLog(); renderAll(); }, name);
  const where = name => page.evaluate(n => { const t = todayKey(), y = addDays(t, -1); return (dayLog[t] || []).some(e => e.name === n) ? 'today' : (dayLog[y] || []).some(e => e.name === n) ? 'yesterday' : 'none'; }, name);
  const bubble = () => page.evaluate(() => { const b = document.getElementById('lateDay'); return b ? { pills: [...b.querySelectorAll('.ldpill')].map(x => x.textContent), on: (b.querySelector('.ldpill.on') || {}).dataset?.ld || null, back: !!b.querySelector('.ldback') } : null; });

  // 1. Back: nothing logged anywhere
  await add('Toast'); await sleep(250); let b = await bubble();
  ok(b && b.pills.length === 2 && /^Yesterday \(\w+\)$/.test(b.pills[0]) && /^Today \(\w+\)$/.test(b.pills[1]) && b.back, `01:10: the first food asks "Is this food for…" with Yesterday / Today pills and a back arrow (${b && b.pills.join(' / ')})`);
  ok(b && b.on === 'y' && await where('Toast') === 'today', 'pre-selected at 01:10: Yesterday (Today only when quiet after 04:00); nothing moved until a pill is tapped');
  await page.click('#lateDay .ldback'); await sleep(200);
  ok(await where('Toast') === 'none' && !(await bubble()), 'Back: the food is not logged anywhere');
  // 2. Yesterday: moved, and the session follows without asking
  await add('Pizza'); await sleep(250);
  ok((await bubble()).on === 'y', 'pre-selected: active in the last 2 hours → Yesterday');
  await page.click('#lateDay [data-ld="y"]'); await sleep(250);
  ok(await where('Pizza') === 'yesterday', 'Yesterday: the food goes to yesterday');
  await add('Beer'); await sleep(250);
  ok(!(await bubble()) && await where('Beer') === 'yesterday', 'the session remembers the answer: the next food goes to yesterday without asking');
  const prof = await page.evaluate(() => JSON.parse(localStorage.getItem('ft.profile.v1') || '{}').lateDay);
  ok(prof && prof.s && prof.s.pick === 'y' && prof.h['1'] && prof.h['1'].y === 1, 'the answer and the habit are saved (profile.lateDay, in backups)');
  // 3. viewing yesterday's diary: never asks; editing an existing entry: never asks
  await page.evaluate(() => { profile.lateDay.s = null; saveProfile(); curDay = addDays(todayKey(), -1); });
  await page.evaluate(() => { const d = curDay; (dayLog[d] = dayLog[d] || []).push({ id: 'yy1', time: '23:00', kind: 'meal', name: 'Soup', amt: 100, unit: 'g', kcal: 100, p: 5, c: 10, f: 2 }); saveLog(); });
  await sleep(200); ok(!(await bubble()), 'viewing yesterday: logging there never asks');
  await page.evaluate(() => { curDay = todayKey(); });
  // owner 22 Dec 2026: the Supplements box is on yesterday, where the late-night food went
  ok(await page.evaluate(() => { const k = supps; supps = [{ id: 's1', name: 'Creatine', dose: 5, unit: 'g', often: 'daily', times: ['any'] }]; curDay = addDays(todayKey(), -1); renderToday(); const r = !!document.querySelector('#suppShow .spbox:not(.shold)'); supps = k; curDay = todayKey(); renderToday(); return r; }), 'a food answered Yesterday: the Supplements box shows on yesterday');
  // 4. Today keeps it; the settings button forgets the habit
  await add('Milk'); await sleep(250); await page.click('#lateDay [data-ld="t"]'); await sleep(200);
  ok(await where('Milk') === 'today', 'Today: the food stays on today');
  await page.evaluate(() => { const d = todayKey(), e = dayLog[d].find(x => x.name === 'Milk'); e.amt = 200; saveLog(); }); await sleep(200);
  ok(!(await bubble()), 'editing an existing entry never asks');
  await page.evaluate(() => LateDay.reset()); ok(await page.evaluate(() => !profile.lateDay), 'Ask Me Again clears what it learned');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
