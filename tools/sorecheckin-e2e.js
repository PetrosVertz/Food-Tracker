#!/usr/bin/env node
// Learning 1.0 batch 2 (owner 16 Dec 2026): the soreness check-in in the real app. Yesterday's chest work was well over its usual → the Gym Coach
// asks once (no AI call): the chest sets graph and the 0-10 slider in the card; Save is off until a number is picked; Save keeps the rating
// (with the size of the jump, for RECOVERY+'s extra-work tolerance) and leaves Undo. Run: node tools/sorecheckin-e2e.js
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
  let aiCalls = 0; await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => { if(/generativelanguage|anthropic|openai|openrouter/.test(r.request().url())) aiCalls++; return r.abort(); });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(() => { localStorage.clear(); const day = k => { const d = new Date(); d.setDate(d.getDate() - k); d.setHours(18, 0, 0, 0); return d; };
    const wk = (k, n) => { const st = day(k); return { id: 'w' + k, date: st.toLocaleDateString('en-CA'), start: st.toISOString(), end: new Date(+st + 36e5).toISOString(), mins: 60, name: 'Push', type: 'push',
      exercises: [{ exId: 'bench', sets: Array.from({ length: n }, (_, i) => ({ id: 'x' + k + i, type: 'N', w: '80', r: '8', done: true })) }] }; };
    localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));
    localStorage.setItem('ft.gym.sessions', JSON.stringify([30, 23, 16, 9, 4].map(k => wk(k, 4)).concat(wk(1, 9)))); });
  await page.goto(`http://localhost:${port}/?r=1`); await sleep(500);
  await page.evaluate(() => { location.hash = '#gym'; }); await sleep(300);
  await page.evaluate(() => Coach.open('gym')); await sleep(600);
  const sel = '#coachList .ccard.cicard', c0 = await page.evaluate(s => { const c = document.querySelector(s); return c ? { sub: c.textContent, chart: !!c.querySelector('.cchd'), n: c.querySelectorAll('.strack .sn').length,
    save: !c.querySelectorAll('.ccacts .ccbtn')[1].disabled } : null; }, sel);
  ok(c0 && /9 sets, against your usual 4/.test(c0.sub) && c0.chart && c0.n === 11 && !c0.save, `the Gym Coach asks how chest feels: the sets graph and the slider; Save is off until a number is picked (${c0 && c0.sub.slice(0, 80)})`);
  ok(aiCalls === 0, 'no AI request for the check-in');
  if(process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await page.click(`${sel} .strack [data-sv="8"]`); await sleep(150);
  ok(await page.evaluate(s => document.querySelector(s + ' .sn.at').textContent === '8' && !!document.querySelector(s + ' .cchd'), sel), 'tapping 8 sets it; the graph stays above the slider');
  await page.click(`${sel} .ccacts .ccbtn.pri`); await sleep(300);
  const saved = await page.evaluate(() => { const r = Store.big.get('rechist:' + new Date().toLocaleDateString('en-CA')); return { mem: AthleteMemory.list().some(x => x.kind === 'reported' && x.group === 'chest' && x.score === 8), sore: r && r.sore && r.sore.find(x => x.g === 'chest'), asked: profile.checkins.sore && profile.checkins.sore.chest }; });
  ok(saved.mem && saved.sore && saved.sore.s === 8 && saved.sore.x === 2.25 && !!saved.asked, `Save keeps the rating with the size of the jump (×${saved.sore && saved.sore.x}) and the day chest was asked`);
  ok(await page.evaluate(() => !!document.querySelector('#coachList .ccard.cicard [data-cundo]')), 'Save leaves Undo');
  await page.click('#coachList .ccard.cicard [data-cundo]'); await sleep(200);
  ok(await page.evaluate(() => !AthleteMemory.list().some(x => x.kind === 'reported' && x.group === 'chest')), 'Undo takes the rating back');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
