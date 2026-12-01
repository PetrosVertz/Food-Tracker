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
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); let sawProtocol = false, mode = 'food';
  await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), async (route, req) => {
    const u = req.url(); if(!/generativelanguage/.test(u)) return route.abort();
    if(req.method() === 'GET') return route.fulfill({ json: { models: [{ name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] }] } });
    const p = (((JSON.parse(req.postData() || '{}').contents || [])[0] || {}).parts || [])[0].text || ''; if(/"chart": \{"kind"/.test(p)) sawProtocol = true;
    if(mode === 'gym2') return route.fulfill({ json: gem({ reply: 'Here is where your muscles stand and how the last session went.', workout: null, style: null, charts: [{ kind: 'recovery' }, { kind: 'workout' }] }) });
    if(mode === 'mark') return route.fulfill({ json: gem({ reply: 'Part one about your chest.\n[[chart]]\nPart two about the session you did.\n[[chart]]\nPart three, the plan.', workout: null, style: null, charts: [{ kind: 'recovery' }, { kind: 'workout' }] }) });
    if(mode === 'pics') return route.fulfill({ json: gem({ reply: 'Here is how bench press works.', workout: null, style: null, charts: [{ kind: 'muscles', exercise: 'Bench Press' }, { kind: 'form', exercise: 'Bench Press' }] }) });
    if(mode === 'none') return route.fulfill({ json: gem({ reply: 'Looking at your training, you are doing fine.', workout: null, style: null }) });
    return route.fulfill({ json: gem({ intent: 'answer', reply: 'Here is your protein this week.', complex: false, items: [], meals: [], chart: { kind: 'protein', days: 7, kcal: 99999 } }) });
  });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(() => { localStorage.clear(); const t = new Date(), d = n => { const x = new Date(t); x.setDate(x.getDate() - n); return x.toLocaleDateString('en-CA'); };
    localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));
    localStorage.setItem('ft.targets.v1', JSON.stringify({ goal: 'bulk', bw: 80, gym: { k: 2800, p: 180, c: 320, f: 80 }, rest: { k: 2400, p: 170, c: 250, f: 75 } }));
    const log = {}; for(let i = 0; i < 5; i++) log[d(i)] = [{ id: 'e' + i, time: '12:00', kind: 'meal', name: 'Chicken', amt: 200, unit: 'g', kcal: 600 + i * 50, p: 120 + i * 10, c: 50, f: 20 }];
    localStorage.setItem('ft.log.v1', JSON.stringify(log)); const w = {}; for(let i = 0; i < 4; i++) w[d(i * 3)] = 80 + i * .4; localStorage.setItem('ft.weights.v1', JSON.stringify(w));
    const ses = [5, 3, 1].map((n, i) => { const st = new Date(Date.now() - n * 864e5 + (n === 1 ? 20 * 36e5 : 0)); return { id: 's' + i, date: st.toLocaleDateString('en-CA'), start: new Date(st - 36e5).toISOString(), end: st.toISOString(), mins: 55, vol: 3200 + i * 200, name: 'Push', type: 'push',
      exercises: [{ exId: 'bench', sets: [1, 2, 3].map(k => ({ id: 'x' + i + k, type: 'N', w: String(80 + i * 2.5), r: '8', done: true })) }] }; });
    localStorage.setItem('ft.gym.sessions', JSON.stringify(ses)); });
  await page.goto(`http://localhost:${port}/?r=1`); await sleep(500);
  const kinds = await page.evaluate(() => Object.fromEntries(['weight', 'kcal', 'protein', 'macros', 'recovery', 'sets', 'strength'].map(k => { const r = CoachCharts.render({ kind: k, days: 7, exercise: 'squat' }); return [k, r ? (/<svg/.test(r.html) ? 'svg' : 'text') : null]; })));
  ok(kinds.weight === 'svg' && kinds.kcal === 'svg' && kinds.protein === 'svg' && kinds.macros === 'svg', `charts from the app's records: weight, kcal, protein, macros draw (${JSON.stringify(kinds)})`);
  ok(kinds.strength === null && await page.evaluate(() => CoachCharts.render({ kind: 'nonsense' }) === null), 'no data or an unknown kind → no chart (never invented)');
  await page.evaluate(() => { Coach.open('chef'); const ta = $('coachIn'); ta.value = 'how is my protein this week?'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(200);
  const card = await page.evaluate(() => { const c = document.querySelector('#coachList .ccard.chartcard'); return c ? { title: c.querySelector('.cchead b').textContent, svg: !!c.querySelector('svg'), txt: c.textContent } : null; });
  ok(sawProtocol && card && /Protein vs Target/.test(card.title) && card.svg && !/99999/.test(card.txt) && /160 g \/ 170/.test(card.txt), 'chat: the coach picked "protein"; the card is drawn from the diary and targets (the AI\'s own numbers are ignored)');
  // Coach chat spec follow-up: the gym chat shows two cards in one answer (recovery as words, the last workout); chips always bring their card
  await page.evaluate(() => { Coach.minimize(); close('ovCoach'); location.hash = '#gym'; });
  await sleep(500); mode = 'gym2';
  await page.evaluate(() => { Coach.open('gym'); const ta = $('coachIn'); ta.value = 'how am I recovering?'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(300);
  const g = await page.evaluate(() => [...document.querySelectorAll('#coachList .ccard.chartcard')].map(c => ({ t: c.querySelector('.cchead b').textContent, x: c.textContent })));
  const rec = g.find(c => /Muscle Recovery/.test(c.t)), wk = g.find(c => /Last Workout: Push/.test(c.t));
  ok(rec && /(Fresh|Recovering|Fatigued)/.test(rec.x) && !/\d+\s?h\b/.test(rec.x) && wk && /3 sets/.test(wk.x) && /55/.test(wk.x), `gym chat: two cards in one answer, recovery as Fresh / Recovering / Fatigued (no hours) and the last workout (${g.map(c => c.t).join(' + ')})`);
  ok(await page.evaluate(() => { const r = CoachCharts.render({ kind: 'strength' }); return !!(r && /Bench/i.test(r.title) && /<svg/.test(r.html)); }), 'strength card with no exercise named: your most-trained lift');
  mode = 'none'; const n0 = g.length;
  await page.click('#coachChips [data-cg="recovery"]');
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(300);
  const n1 = await page.evaluate(() => [...document.querySelectorAll('#coachList .ccard.chartcard')].filter(c => /Muscle Recovery/.test(c.textContent)).length);
  ok(n1 === 2, `a quick-reply chip brings its card even when the AI picked none ("Am I Recovered?" → recovery card; ${n0} → ${n1} recovery cards)`);
  await page.click('#coachChips [data-cg="strength"]');
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(300);
  ok(await page.evaluate(() => [...document.querySelectorAll('#coachList .ccard.chartcard')].some(c => /Strength/.test(c.textContent) && c.querySelector('svg'))), '"How Am I Progressing?" brings a strength progression chart');
  // text, chart, text, chart, text: each part waits for the one before it (the chart pops in after its paragraph, then the next paragraph is written)
  mode = 'mark';
  await page.evaluate(() => { const ta = $('coachIn'); ta.value = 'walk me through it'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  let early = false, saw = false;
  for(let i = 0; i < 800; i++){ const st = await page.evaluate(() => { const l = $('coachList'), t = l.textContent; return { w: !!l.querySelector('.cwork'), rv: l.hasAttribute('data-revealing'), two: /Part two/.test(t), three: /Part three/.test(t), cards: [...l.querySelectorAll('.chartcard')].length }; });
    if(!st.w && st.rv){ saw = true; if(st.three && st.cards < 4) early = true; }
    if(!st.w && !st.rv && saw) break; await sleep(15); }
  const order = await page.evaluate(() => { const ms = [...document.querySelectorAll('#coachList .cmsg')], i = ms.findIndex(m => /walk me through it/.test(m.textContent));
    return ms.slice(i + 1).map(m => m.querySelector('.chartcard') ? (/Recovery/.test(m.textContent) ? 'R' : 'W') : /Part one/.test(m.textContent) ? '1' : /Part two/.test(m.textContent) ? '2' : /Part three/.test(m.textContent) ? '3' : '?').join(''); });
  ok(order === '1R2W3' && saw && !early, `charts sit between the paragraphs where Coach put them and come in one after another (${order})`);
  // pictures the app already draws, and pies for food (owner follow-up)
  const pics = await page.evaluate(() => { const r = k => CoachCharts.render(k); const o = {
      body: r({ kind: 'body', muscle: 'chest' }), body2: r({ kind: 'body', muscle: 'legs' }), body0: r({ kind: 'body' }), muscles: r({ kind: 'muscles', exercise: 'Bench Press' }), form: r({ kind: 'form', exercise: 'Bench Press' }), att: r({ kind: 'attachment', exercise: 'Triceps Pushdown' }) || r({ kind: 'attachment', exercise: 'pushdown' }),
      mp: r({ kind: 'macropie' }), mp7: r({ kind: 'macropie', days: 5 }), fp: r({ kind: 'foodpie' }), none: r({ kind: 'muscles', exercise: 'zzzz nothing' }) };
    const d = document.createElement('div'), n = (h, q) => { d.innerHTML = h; return d.querySelectorAll(q).length; };
    return { body: o.body && n(o.body.html, '.ccbt') === 1 && /Chest/.test(o.body.html) && n(o.body.html, '.ccbt svg') === 1 && o.body2 && n(o.body2.html, '.ccbt') === 4 && o.body0 && n(o.body0.html, '.ccbt') >= 1 && !/Calves/.test(o.body0.html), muscles: o.muscles && n(o.muscles.html, 'svg') > 0 && n(o.muscles.html, '[data-cxdemo]') === 1 && /Bench/.test(o.muscles.title),
      form: o.form && n(o.form.html, '.ccul li') >= 2, att: o.att && n(o.att.html, '.attspin, .attvid') === 1 && /·/.test(o.att.title) && n(o.att.html, '.ccmh') >= 1 && n(o.att.html, '.ccmus li[style*="--mc"]') >= 1, attT: o.att && o.att.title,
      mp: o.mp && n(o.mp.html, '.ccpie g circle') === 3 && /Protein/.test(o.mp.html) && /%/.test(o.mp.html), mp7: o.mp7 && /5 Days/.test(o.mp7.title), fp: o.fp && n(o.fp.html, '.ccpie g circle') >= 1 && /Chicken/.test(o.fp.html), none: o.none === null }; });
  ok(pics.body && pics.muscles && pics.form && pics.att && pics.none, `pictures from the app: RECOVERY+ in pieces (just the chest; legs = 4 groups; none named = only the groups not fresh), muscles an exercise works (with Watch Form), form cues, the attachment tile (spinning model, Main / Also Works lists colour-coded) (${pics.attT}); unknown exercise → nothing`);
  ok(pics.mp && pics.mp7 && pics.fp, 'food pies: today\'s macro split (protein / carbs / fat with grams and %), the last days\' average, calories by food');
  mode = 'pics';
  await page.evaluate(() => { const ta = $('coachIn'); ta.value = 'how do I bench?'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(300);
  const pc = await page.evaluate(() => [...document.querySelectorAll('#coachList .chartcard')].slice(-2).map(c => c.querySelector('.cchead b').textContent));
  ok(pc.length === 2 && /Muscles: Bench/.test(pc[0]) && /Form: Bench/.test(pc[1]), `in the chat: the muscles picture and the form card (${pc.join(' + ')})`);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#coachList [data-cxdemo]')].pop(); b.scrollIntoView({ block: 'center' }); });
  await page.evaluate(() => [...document.querySelectorAll('#coachList [data-cxdemo]')].pop().click()); await sleep(600);
  ok(await page.evaluate(() => $('ovDemo').classList.contains('open') && $('ovCoach').classList.contains('open')), 'Watch Form opens the form demo over the chat (the chat stays open behind it)');
  await page.evaluate(() => close('ovDemo')); await sleep(300);
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
