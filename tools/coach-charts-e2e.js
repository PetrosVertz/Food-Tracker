#!/usr/bin/env node
// Coaches 2.0 step 5: chart cards in the coach chat (drawn from the app's records, the AI only picks the kind). Run: node tools/coach-charts-e2e.js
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
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); let sawProtocol = false;
  await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), async (route, req) => {
    const u = req.url(); if(!/generativelanguage/.test(u)) return route.abort();
    if(req.method() === 'GET') return route.fulfill({ json: { models: [{ name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] }] } });
    const p = (((JSON.parse(req.postData() || '{}').contents || [])[0] || {}).parts || [])[0].text || ''; if(/"chart": \{"kind"/.test(p)) sawProtocol = true;
    return route.fulfill({ json: gem({ intent: 'answer', reply: 'Here is your protein this week.', complex: false, items: [], meals: [], chart: { kind: 'protein', days: 7, kcal: 99999 } }) });
  });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(() => { localStorage.clear(); const t = new Date(), d = n => { const x = new Date(t); x.setDate(x.getDate() - n); return x.toLocaleDateString('en-CA'); };
    localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));
    localStorage.setItem('ft.targets.v1', JSON.stringify({ goal: 'bulk', bw: 80, gym: { k: 2800, p: 180, c: 320, f: 80 }, rest: { k: 2400, p: 170, c: 250, f: 75 } }));
    const log = {}; for(let i = 0; i < 5; i++) log[d(i)] = [{ id: 'e' + i, time: '12:00', kind: 'meal', name: 'Chicken', amt: 200, unit: 'g', kcal: 600 + i * 50, p: 120 + i * 10, c: 50, f: 20 }];
    localStorage.setItem('ft.log.v1', JSON.stringify(log)); const w = {}; for(let i = 0; i < 4; i++) w[d(i * 3)] = 80 + i * .4; localStorage.setItem('ft.weights.v1', JSON.stringify(w)); });
  await page.goto(`http://localhost:${port}/?r=1`); await sleep(500);
  const kinds = await page.evaluate(() => Object.fromEntries(['weight', 'kcal', 'protein', 'macros', 'recovery', 'sets', 'strength'].map(k => { const r = CoachCharts.render({ kind: k, days: 7, exercise: 'bench press' }); return [k, r ? (/<svg/.test(r.html) ? 'svg' : 'text') : null]; })));
  ok(kinds.weight === 'svg' && kinds.kcal === 'svg' && kinds.protein === 'svg' && kinds.macros === 'svg', `charts from the app's records: weight, kcal, protein, macros draw (${JSON.stringify(kinds)})`);
  ok(kinds.strength === null && await page.evaluate(() => CoachCharts.render({ kind: 'nonsense' }) === null), 'no data or an unknown kind → no chart (never invented)');
  await page.evaluate(() => { Coach.open('chef'); const ta = $('coachIn'); ta.value = 'how is my protein this week?'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork'), null, { timeout: 30000 }); await sleep(200);
  const card = await page.evaluate(() => { const c = document.querySelector('#coachList .ccard.chartcard'); return c ? { title: c.querySelector('.cchead b').textContent, svg: !!c.querySelector('svg'), txt: c.textContent } : null; });
  ok(sawProtocol && card && /Protein vs Target/.test(card.title) && card.svg && !/99999/.test(card.txt) && /160 g \/ 170/.test(card.txt), 'chat: the coach picked "protein"; the card is drawn from the diary and targets (the AI\'s own numbers are ignored)');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
