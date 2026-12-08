#!/usr/bin/env node
// Coaches 2.0 (owner 2026-12-01): "legs wrecked" while RECOVERY+ says ready → a soreness slider card; dragging + Apply adjusts RECOVERY+. Run: node tools/soreness-e2e.js
// (was: the late-night "which day?" bubble in the real app (Playwright, clock fixed at 01:10). Run: node tools/lateday-e2e.js
// A food saved for today between 00:00 and 05:00 asks Yesterday / Today (+ back arrow); Yesterday moves it, Back removes it (nothing logged),
// Today keeps it; the session's answer is followed without asking; viewing yesterday's diary never asks; the habit is saved in profile.lateDay.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
const gem = o => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] } }], usageMetadata: { promptTokenCount: 500, candidatesTokenCount: 60, totalTokenCount: 560 } });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), async (route, req) => {
    const u = req.url(); if(!/generativelanguage/.test(u)) return route.abort();
    if(req.method() === 'GET') return route.fulfill({ json: { models: [{ name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] }] } });
    return route.fulfill({ json: gem({ reply: 'RECOVERY+ thinks your legs are fine, but you know them best. How sore, really?', workout: null, style: null, actions: [{ id: 'reportSoreness', args: { group: 'legs' }, why: 'So RECOVERY+ can catch up with how they feel.' }] }) });
  });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(() => { localStorage.clear(); const st = new Date(Date.now() - 70 * 36e5);
    localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));
    localStorage.setItem('ft.gym.sessions', JSON.stringify([{ id: 's1', date: st.toLocaleDateString('en-CA'), start: new Date(st - 36e5).toISOString(), end: st.toISOString(), mins: 60, name: 'Legs', type: 'legs',
      exercises: [{ exId: 'squat', sets: [1, 2, 3, 4].map(i => ({ id: 'x' + i, type: 'N', w: '100', r: '8', done: true })) }] }])); });
  await page.goto(`http://localhost:${port}/?r=1`); await sleep(500);
  const quads = () => page.evaluate(() => { const s = RecoveryPlus.snapshot(); return { st: s.groups.quads.state, h: s.groups.quads.hoursLeft, r: s.muscleHeads.quads.reasons, self: s.provenance.selfReportAvailable }; });
  const q0 = await quads();
  ok(q0.st === 'ready' && !q0.self, `before: RECOVERY+ says the quads are ready (${q0.st})`);
  await page.evaluate(() => { location.hash = '#gym'; }); await sleep(300);
  await page.evaluate(() => { Coach.open('gym'); const ta = $('coachIn'); ta.value = 'my legs are still wrecked from the other day'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(250);
  const sel = '#coachList .ccard.actcard', c0 = await page.evaluate(s => { const c = document.querySelector(s); return c ? { title: c.querySelector('.cchead b').textContent, n: c.querySelectorAll('.strack .sn').length, apply: !c.querySelectorAll('.ccacts .ccbtn')[1].disabled } : null; }, sel);
  ok(c0 && /How Sore Are Your Legs\?/.test(c0.title) && c0.n === 11 && !c0.apply, `the coach offers the soreness slider card (0-10); Apply is disabled until you choose (${c0 && c0.title})`);
  // drag the knob with the finger (mouse) to about 8
  { const lb = await page.evaluate(() => { const r = $('coachList').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); await page.mouse.move(lb.x, lb.y); await page.mouse.wheel(0, 2000); await sleep(400); }   // scroll down to the card, as a person would (frees the question held at the top)
  const tr = await page.evaluate(s => { const r = document.querySelector(s + ' .strack').getBoundingClientRect(); return { x: r.left, y: r.top + r.height / 2, w: r.width }; }, sel);
  const cell = tr.w / 11; await page.mouse.move(tr.x + cell / 2, tr.y); await page.mouse.down();
  for(let i = 1; i <= 8; i++){ await page.mouse.move(tr.x + cell / 2 + i * cell, tr.y); await sleep(20); }
  const mid = await page.evaluate(s => { const k = document.querySelector(s + ' .sknob'); return { tf: k.style.transform, at: (document.querySelector(s + ' .sn.at') || {}).textContent }; }, sel);
  await page.mouse.up(); await sleep(350);
  ok(/translateX/.test(mid.tf) && mid.at === '8', `the knob follows the finger (transform only) and lights up the number under it (${mid.at})`);
  const c1 = await page.evaluate(s => { const c = document.querySelector(s); return { at: (c.querySelector('.sn.at') || {}).textContent, apply: !c.querySelectorAll('.ccacts .ccbtn')[1].disabled }; }, sel);
  ok(c1.at === '8' && c1.apply && (await quads()).st === 'ready', 'let go on 8: it settles there and Apply is enabled; RECOVERY+ unchanged until Apply');
  // Coaches 3.0 C4: "Why?" under the coach's line opens the records the advice used; it stays open while the card redraws
  await page.click(`${sel} .actwhy summary`); await sleep(150);
  const wy = await page.evaluate(s => { const d = document.querySelector(s + ' .actwhy'); return { open: d.open, li: [...d.querySelectorAll('li')].map(x => x.textContent), h: d.querySelector('summary').getBoundingClientRect().height }; }, sel);
  ok(wy.open && wy.li.includes('What you said in this chat') && wy.h >= 32, `C4: "Why?" opens the records behind the card (${wy.li.join(' | ')})`);
  if(process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await page.click(`${sel} .strack [data-sv="7"]`); await sleep(150);
  ok(await page.evaluate(s => document.querySelector(s + ' .sn.at').textContent === '7', sel), 'tapping a number sets it too (7)');
  ok(await page.evaluate(s => document.querySelector(s + ' .actwhy').open, sel), 'C4: … and "Why?" stays open when the card redraws');
  await page.click(`${sel} .ccacts .ccbtn.pri`); await sleep(300);
  const q1 = await quads();
  ok(q1.st !== 'ready' && q1.h > 0 && q1.h <= 18 && q1.r.includes('user_reported_sore') && q1.self, `after Apply: RECOVERY+ keeps the quads recovering ~${q1.h} h (bounded: (7-4)×6 h), reason "user reported", self-report noted`);
  ok(await page.evaluate(() => AthleteMemory.list().some(x => x.kind === 'reported' && x.score === 7 && x.group === 'legs')), 'the rating is kept as a dated memory (in backups) that both coaches see');
  await page.click(`#coachList .ccard.actcard [data-cundo]`); await sleep(200);
  ok((await quads()).st === 'ready', 'Undo: RECOVERY+ goes back to its own estimate');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
