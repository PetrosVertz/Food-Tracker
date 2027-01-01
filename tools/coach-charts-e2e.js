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
    if(mode === 'a9') return route.fulfill({ json: gem({ reply: 'Bench and deadlift side by side, your two weeks, and how to brace. Want a lighter week?', workout: null, style: null, options: ['Yes, Lighter', 'No, Keep Going', 'Yes, Lighter'],
      charts: [{ kind: 'compare', exercise: 'Bench Press', exercise2: 'Deadlift' }, { kind: 'weeks' }, { kind: 'steps', title: 'How To Brace', steps: ['Breathe into your belly', 'Tighten like a punch is coming', 'Keep it through the rep'] }] }) });
    if(mode === 'a9b') return route.fulfill({ json: gem({ reply: 'Got it, we keep going.', workout: null, style: null }) });
    if(mode === 'none') return route.fulfill({ json: gem({ reply: 'Looking at your training, you are doing fine.', workout: null, style: null }) });
    return route.fulfill({ json: gem({ intent: 'answer', reply: 'Here is your protein this week.', complex: false, items: [], meals: [], chart: { kind: 'protein', days: 7, kcal: 99999 } }) });
  });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  // days 1-3 of a month: the coaches' monthly look back comes first, so the other check-ins are tried 10 days later
  if(new Date().getDate() <= 3) await page.addInitScript(() => { const Real = Date, by = 10 * 864e5; window.Date = class extends Real { constructor(...a){ if(a.length) super(...a); else super(Real.now() + by); } static now(){ return Real.now() + by; } }; });   // only the date moves, the timers stay real
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(() => { localStorage.clear(); const t = new Date(), d = n => { const x = new Date(t); x.setDate(x.getDate() - n); return x.toLocaleDateString('en-CA'); };
    localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));
    localStorage.setItem('ft.targets.v1', JSON.stringify({ goal: 'bulk', bw: 80, gym: { k: 2800, p: 180, c: 320, f: 80 }, rest: { k: 2400, p: 170, c: 250, f: 75 } }));
    const log = {}; for(let i = 0; i < 5; i++) log[d(i)] = [{ id: 'e' + i, time: '12:00', kind: 'meal', name: 'Chicken', amt: 200, unit: 'g', kcal: i === 1 ? 1100 : 600 + i * 50, p: 120 + i * 10, c: 50, f: 20 }];
    localStorage.setItem('ft.log.v1', JSON.stringify(log)); const w = {}; for(let i = 0; i < 4; i++) w[d(i * 3)] = 80 + i * .4; localStorage.setItem('ft.weights.v1', JSON.stringify(w));
    const ses = [5, 3, 1].map((n, i) => { const st = new Date(Date.now() - n * 864e5 + (n === 1 ? 20 * 36e5 : 0)); return { id: 's' + i, date: st.toLocaleDateString('en-CA'), start: new Date(st - 36e5).toISOString(), end: st.toISOString(), mins: 55, vol: 3200 + i * 200, name: 'Push', type: 'push',
      exercises: [{ exId: 'bench', sets: [1, 2, 3].map(k => ({ id: 'x' + i + k, type: 'N', w: String(80 + i * 2.5), r: '8', done: true })) }] }; });
    localStorage.setItem('ft.gym.sessions', JSON.stringify(ses)); });
  await page.goto(`http://localhost:${port}/?r=1`); await sleep(500);
  const kinds = await page.evaluate(() => Object.fromEntries(['weight', 'kcal', 'protein', 'macros', 'recovery', 'sets', 'strength'].map(k => { const r = CoachCharts.render({ kind: k, days: 7, exercise: 'squat' }); return [k, r ? (/<svg/.test(r.html) ? 'svg' : 'text') : null]; })));
  ok(kinds.weight === 'svg' && kinds.kcal === 'svg' && kinds.protein === 'svg' && kinds.macros === 'text', `charts from the app's records: weight, kcal, protein, macros draw (${JSON.stringify(kinds)})`);
  // owner, 9 Dec 2026: the coach's one-line takeaway is the card's headline: plain words only (markup stripped), never on a chart with no data
  { const sy = await page.evaluate(() => { const g = CoachCharts.render({ kind: 'protein', days: 7, say: 'You are <b>short</b> today: one [big] protein dinner fixes it.' }), d = document.createElement('div'); d.innerHTML = g.html;
      const p = d.querySelector('.ccsay'); return { t: p && p.textContent, tags: p ? p.children.length : -1, none: CoachCharts.render({ kind: 'strength', exercise: 'squat', say: 'Nice work there' }) === null, plain: !/ccsay/.test(CoachCharts.render({ kind: 'protein', days: 7 }).html) }; });
    ok(sy.t === 'You are short today: one big protein dinner fixes it.' && sy.tags === 0 && sy.none && sy.plain, `coach headline on a chart: plain words, no markup, no chart without data (${JSON.stringify(sy)})`); }
  ok(kinds.strength === null && await page.evaluate(() => CoachCharts.render({ kind: 'nonsense' }) === null), 'no data or an unknown kind → no chart (never invented)');
  // owner, 9 Dec 2026: 13 more charts (food, recovery, strength, progress, injury), each drawn only from the app's own records
  { const nk = await page.evaluate(() => { const N = ['fibre', 'proteinmeals', 'consistency', 'electrolytes', 'readiness', 'forecast', 'prs', 'volume', 'lifts', 'weightgoal', 'workouts', 'injuries', 'injuryhistory'];
      const none = N.filter(k => CoachCharts.render({ kind: k }) !== null && !['consistency', 'volume', 'workouts', 'lifts', 'readiness', 'forecast', 'injuryhistory', 'proteinmeals', 'fibre'].includes(k));
      const tk = todayKey(); dayLog[tk].push({ id: 'z1', time: '08:10', kind: 'meal', name: 'Oats', amt: 80, unit: 'g', kcal: 300, p: 12, c: 50, f: 6, fib: 8, na: 400, k: 900 });
      dayLog[tk].push({ id: 'z2', time: '19:30', kind: 'meal', name: 'Fish', amt: 200, unit: 'g', kcal: 350, p: 40, c: 0, f: 12, fib: 2, na: 2100, k: 800 });
      profile.goalWeight = { kg: 85, at: Date.now() }; sessions[2].prs = [{ kind: 'w', exId: 'bench', w: 85, r: 8 }];
      injFlags.push({ group: 'chest', level: 'red', days: 14, at: Date.now() - 3 * 864e5, ses: 's2' }); const old = new Date(Date.now() - 20 * 864e5);
      sessions.push({ id: 'old', date: old.toLocaleDateString('en-CA'), start: old.toISOString(), mins: 50, exercises: [{ exId: 'bench', sets: [{ type: 'N', w: '75', r: '8', done: true }] }] });
      const out = {}; N.forEach(k => { const g = CoachCharts.render({ kind: k, days: 7 }); out[k] = g ? g.html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) : null; });
      const cal = CoachCharts.render({ kind: 'consistency' }); out.cells = cal ? (cal.html.match(/<i class="t-/g) || []).length - 3 : 0;
      const el = CoachCharts.render({ kind: 'electrolytes' }); out.over = el ? /b-warn/.test(el.html) : null; out.noHours = !/\bhours?\b|\d+\s*h\b/.test(String(out.forecast || ''));
      dayLog[tk].splice(-2); delete profile.goalWeight; delete sessions[2].prs; injFlags.pop(); sessions.pop();
      return { out, none }; });
    const o = nk.out, drawn = Object.keys(o).filter(k => !['cells', 'over', 'noHours'].includes(k) && o[k]);
    ok(nk.none.length === 0, `new charts with no data for them stay away (${JSON.stringify(nk.none)})`);
    ok(drawn.length >= 11 && !o.readiness && /of 34 g today/.test(o.fibre) && /of 3 meals reached 32 g/.test(o.proteinmeals) && o.cells === 28 && o.over === true && /85 kg × 8/.test(o.prs || '')
      && /Goal 85 kg/.test(o.weightgoal || '') && /Chest/.test(o.injuries || '') && /sets this week/.test(o.volume || '') && o.noHours, `13 more charts draw from the records (${drawn.length} drew: ${JSON.stringify(o).slice(0, 700)} … ${JSON.stringify({ cells: o.cells, over: o.over, noHours: o.noHours, wg: o.weightgoal, inj: o.injuries, ih: o.injuryhistory, wo: o.workouts })})`); }
  await page.evaluate(() => { Coach.open('chef'); const ta = $('coachIn'); ta.value = 'how is my protein this week?'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(200);
  const card = await page.evaluate(() => { const c = document.querySelector('#coachList .ccard.chartcard'); return c ? { title: c.querySelector('.cchead b').textContent, svg: !!c.querySelector('svg'), txt: c.textContent } : null; });
  // owner, 22 Dec 2026: the graph window + its flowing motion: a new card's bars rise once, survive the chat's redraws, and end exactly as drawn
  { const g = await page.evaluate(async () => { await new Promise(r => setTimeout(r, 2200)); const s = document.querySelector('#coachList .chartcard svg.gwin'), b = [...s.querySelectorAll('.gf-bar')];
      const base = b.map(x => Math.round(+x.getAttribute('y') + +x.getAttribute('height'))); return { bars: b.length, tall: b.some(x => +x.getAttribute('height') > 60), base: new Set(base).size, clean: !s._gfEnd && !s.querySelector('[transform]'), sunk: /inset/.test(getComputedStyle(s).boxShadow) }; });
    ok(g.bars === 5 && g.tall && g.base === 1 && g.clean && g.sunk, `chat graph: in the graph window, bars at full height after the motion (${JSON.stringify(g)})`); }
  ok(sawProtocol && card && /Protein vs Target/.test(card.title) && card.svg && !/99999/.test(card.txt) && /120of 170 g today/.test(card.txt) && /160/.test(card.txt), 'chat: the coach picked "protein"; the card is drawn from the diary and targets (the AI\'s own numbers are ignored)');
  // Coaches 3.0 B1: yesterday's log (1,100 kcal of 2,400: in the band where the app cannot tell, Learning 1.0 batch 4) looks half-logged → "Was that everything?" with Yes / No; the answer is kept in the profile
  { const ci = await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .cicard')].find(e => /Was that everything you ate/.test(e.textContent)); return c ? [...c.querySelectorAll('button')].map(b => b.textContent) : null; });
    ok(ci && ci.join('|') === 'No, I Missed Some|Yes, That Was All', `B1: the Food Coach asks whether yesterday's light log was everything (${JSON.stringify(ci)})`);
    await page.evaluate(() => [...document.querySelectorAll('#coachList .cicard button')].find(b => /Yes, That Was All/.test(b.textContent)).click()); await sleep(300);
    ok(await page.evaluate(() => { const y = new Date(); y.setDate(y.getDate() - 1); const k = y.toLocaleDateString('en-CA'); return profile.dayFull && profile.dayFull[k] === 1 && AthleteState.dayStatus(k) === 'full' && /a full day/.test($('coachList').textContent); }), 'B1: "Yes, That Was All" marks it a full day (saved in the profile)'); }
  // Coach chat spec follow-up: the gym chat shows two cards in one answer (recovery as words, the last workout); chips always bring their card
  await page.evaluate(() => { Coach.minimize(); close('ovCoach'); location.hash = '#gym'; });
  await sleep(500); mode = 'gym2';
  await page.evaluate(() => { Coach.open('gym'); const ta = $('coachIn'); ta.value = 'how am I recovering?'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(300);
  const g = await page.evaluate(() => [...document.querySelectorAll('#coachList .ccard.chartcard')].map(c => ({ t: c.querySelector('.cchead b').textContent, x: c.textContent })));
  const rec = g.find(c => /Muscle Recovery/.test(c.t)), wk = g.find(c => /Last Workout: Push/.test(c.t));
  ok(rec && /(Fresh|Recovering|Fatigued)/.test(rec.x) && !/\d+\s?h\b/.test(rec.x) && wk && /3 sets/.test(wk.x) && /55/.test(wk.x), `gym chat: two cards in one answer, recovery as Fresh / Recovering / Fatigued (no hours) and the last workout (${g.map(c => c.t).join(' + ')})`);
  ok(await page.evaluate(() => { const r = CoachCharts.render({ kind: 'strength' }); return !!(r && r.title === t('chProgress') && /<svg/.test(r.html) && /data-cxmus="chest"/.test(r.html)); }), 'strength card with no exercise named: the whole body, never one lift');
  mode = 'none'; const n0 = g.length;
  await page.click('#coachChips [data-cg="recovery"]');
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(300);
  const n1 = await page.evaluate(() => [...document.querySelectorAll('#coachList .ccard.chartcard')].filter(c => /Muscle Recovery/.test(c.textContent)).length);
  ok(n1 === 2, `a quick-reply chip brings its card even when the AI picked none ("Am I Recovered?" → recovery card; ${n0} → ${n1} recovery cards)`);
  await page.click('#coachChips [data-cg="progress"]');
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(300);
  ok(await page.evaluate(() => [...document.querySelectorAll('#coachList .ccard.chartcard')].some(c => /Your Progress/.test(c.textContent) && /overall strength/.test(c.textContent) && c.querySelector('svg'))), '"How Am I Progressing?" brings the whole-body progress card');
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
      form: o.form && n(o.form.html, '.ccic li') >= 2, att: o.att && n(o.att.html, '.attspin, .attvid') === 1 && /·/.test(o.att.title) && n(o.att.html, '.ccmh') >= 1 && n(o.att.html, '.ccmus li[style*="--mc"]') >= 1, attT: o.att && o.att.title,
      mp: o.mp && n(o.mp.html, '.ccpie .arc') === 3 && /Protein/.test(o.mp.html) && /%/.test(o.mp.html), mp7: o.mp7 && /5 Days/.test(o.mp7.title), fp: o.fp && n(o.fp.html, '.ccrank li') >= 1 && /Chicken/.test(o.fp.html), none: o.none === null }; });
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
  // Coaches 3.0 A9: more pieces — two lifts compared, two weeks as a table, progress bars, sets vs a good range, an exercise's sessions, exercises side by side, steps
  const a9 = await page.evaluate(() => { sessions.forEach((s, i) => s.exercises.push({ exId: 'deadlift', sets: [{ id: 'd' + i, type: 'N', w: String(120 + i * 5), r: '5', done: true }] })); gymPlan[1] = { tpl: 't1' }; gymPlan[4] = { tpl: 't1' };
    const r = k => CoachCharts.render(k), d = document.createElement('div'), n = (h, q) => { d.innerHTML = h; return d.querySelectorAll(q).length; }, tx = h => { d.innerHTML = h; return d.textContent; };
    const cmp = r({ kind: 'compare', exercise: 'Bench Press', exercise2: 'Deadlift' }), wk = r({ kind: 'weeks' }), gl = r({ kind: 'goals' }), st = r({ kind: 'sets' }), hi = r({ kind: 'history', exercise: 'Deadlift' }),
      ex = r({ kind: 'exercises', list: 'Bench Press|Deadlift|Squat' }), sp = r({ kind: 'steps', title: 'Brace', steps: ['One', 'Two'] });
    return { cmp: !!cmp && n(cmp.html, 'svg path.ln') === 2 && /Bench/.test(cmp.html) && /Deadlift/.test(cmp.html) && (tx(cmp.html).match(/\+\d/g) || []).length === 2,
      same: r({ kind: 'compare', exercise: 'Bench Press', exercise2: 'Bench Press' }) === null && r({ kind: 'compare', exercise: 'Bench Press', exercise2: 'Squat' }) === null,
      wk: !!wk && n(wk.html, 'tbody tr') === 4 && /Workouts/.test(wk.html), gl: !!gl && n(gl.html, '.ccring') === 3 && /\/ 2[48]00/.test(tx(gl.html)) && /\/ 2/.test(tx(gl.html)),
      st: !!st && n(st.html, '.ccband') > 0 && /10–20/.test(st.html), hi: !!hi && n(hi.html, 'tbody tr') === 3 && /130 kg × 5/.test(tx(hi.html)), hi0: r({ kind: 'history', exercise: 'Squat' }) === null,
      ex: !!ex && n(ex.html, '.gcmt') === 3 && n(ex.html, '[data-cxdemo]') === 3, ex1: r({ kind: 'exercises', list: 'Bench Press|zzzz nothing' }) === null,
      sp: !!sp && sp.title === 'Brace' && n(sp.html, 'ol li') === 2, sp1: r({ kind: 'steps', steps: ['Only one'] }) === null }; });
  ok(a9.cmp && a9.same, `A9 compare: two lifts' estimated 1RM on one chart with their change; the same lift twice or one with no history → no chart (${JSON.stringify({ c: a9.cmp, s: a9.same })})`);
  ok(a9.wk && a9.gl && a9.st, `A9 this week vs last week table, progress bars toward today's targets and the week's planned workouts, sets with the 10-20 band (${JSON.stringify({ w: a9.wk, g: a9.gl, s: a9.st })})`);
  ok(a9.hi && a9.hi0 && a9.ex && a9.ex1 && a9.sp && a9.sp1, `A9 an exercise's recent sessions as a table, exercises side by side (Watch Form on each; fewer than two known → none), numbered steps (${JSON.stringify(a9)})`);
  mode = 'a9';
  await page.evaluate(() => { const ta = $('coachIn'); ta.value = 'compare my bench and deadlift'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(300);
  const a9c = await page.evaluate(() => { const ms = [...document.querySelectorAll('#coachList .cmsg')], i = ms.findIndex(m => /compare my bench and deadlift/.test(m.textContent)), after = ms.slice(i + 1);
    return { t: after.filter(m => m.querySelector('.chartcard')).map(m => m.querySelector('.cchead b').textContent), opts: [...document.querySelectorAll('#coachList .copts [data-cst]')].map(b => b.textContent), last: after.length && after[after.length - 1].classList.contains('copts') }; });
  ok(a9c.t.length === 3 && /Strength Compared/.test(a9c.t[0]) && /This Week/.test(a9c.t[1]) && /How To Brace/.test(a9c.t[2]) && a9c.opts.join('|') === 'Yes, Lighter|No, Keep Going' && a9c.last, `in the chat: three pieces in one answer, then the answer buttons last (no repeats) (${JSON.stringify(a9c)})`);
  mode = 'a9b';
  await page.click('#coachList .copts [data-cst="No, Keep Going"]');
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(300);
  ok(await page.evaluate(() => !document.querySelector('#coachList .copts') && [...document.querySelectorAll('#coachList .cmsg.me')].pop().textContent.includes('No, Keep Going') && /we keep going/.test($('coachList').textContent)), 'a tap on an answer button sends it as your reply; the buttons go away');
  // Coaches 3.0 B2: 4 weeks of complete days while losing 0.5 kg/week on a bulk → a target change is offered; Show Me → the usual Apply card
  await page.evaluate(() => { Coach.minimize(); close('ovCoach'); location.hash = '#today'; });
  await page.evaluate(() => { const t0 = new Date(), d = n => { const x = new Date(t0); x.setDate(x.getDate() - n); return x.toLocaleDateString('en-CA'); };
    for(let i = 1; i <= 28; i++) dayLog[d(i)] = [{ id: 'm' + i, time: '13:00', kind: 'meal', name: 'Rice Bowl', amt: 500, unit: 'g', kcal: 2500, p: 170, c: 300, f: 70 }];
    Object.keys(weights).forEach(k => delete weights[k]); for(let i = 35; i >= 1; i -= 2) weights[d(i)] = 82 - (35 - i) / 7 * .5;
    delete profile.age; profile.checkins.day.food = null; Coach.dismiss('chef'); });   // a fresh chat (one check-in per chat a day)
  await sleep(300); await page.evaluate(() => Coach.open('chef')); await sleep(600);
  const tc = await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .cicard')].pop(); return c ? { t: c.textContent, b: [...c.querySelectorAll('button')].map(b => b.textContent) } : null; });
  ok(tc && /you burn about/.test(tc.t) && /go up/.test(tc.t) && tc.b.join('|') === 'Not Now|Show Me', `B2: the Food Coach offers a target change from the real maintenance (${tc && tc.t.replace(/\s+/g, ' ').slice(0, 140)})`);
  await page.evaluate(() => [...document.querySelectorAll('#coachList .cicard button')].find(b => b.textContent === 'Show Me').click()); await sleep(700);
  const k0 = await page.evaluate(() => targets.gym.k);
  const ap = await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .ccard')].find(x => /New Daily Targets/.test(x.textContent) && x.querySelector('.ccbtn.pri')); if(!c) return null; const t = c.textContent; c.querySelector('.ccbtn.pri').click(); return t; }); await sleep(400);
  const k1 = await page.evaluate(() => targets.gym.k);
  ok(ap && k1 === k0 + 400, `B2: Show Me → the New Daily Targets card; Apply changes the targets (gym day ${k0} → ${k1} kcal)`);
  // the age, once: the next day's check-in (with the target change done) asks for it
  await page.evaluate(() => { profile.checkins.day.food = null; Coach.minimize(); close('ovCoach'); Coach.dismiss('chef'); }); await sleep(300); await page.evaluate(() => Coach.open('chef')); await sleep(600);
  const ag = await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .cicard')].pop(); return c && c.querySelector('.ciage') ? c.textContent : null; });
  ok(ag && /How old are you/.test(ag), 'B2: the Food Coach asks for the age once, with a number box');
  await page.fill('#coachList .cicard .ciage', '34'); await page.evaluate(() => [...document.querySelectorAll('#coachList .cicard button')].find(b => b.textContent === 'Save').click()); await sleep(300);
  ok(await page.evaluate(() => profile.age === 34 && /Saved: 34/.test($('coachList').textContent) && JSON.parse(localStorage.getItem('ft.profile.v1') || '{}').age === 34), 'B2: Save keeps the age in the profile');
  // Coaches 3.0 B4: What Your Coach Thinks Of You — its own Food Library page (#knows): the meter, lines from the records, Not Right hides one (Undo)
  await page.evaluate(() => { Coach.minimize(); close('ovCoach'); location.hash = '#knows'; }); await sleep(700);
  const kn = await page.evaluate(() => { const v = $('knowsView'); return { shown: !v.classList.contains('hide'), title: $('pgFoods').querySelector('header h1').textContent, h2: (v.querySelector('#knowsThinks .thkh') || {}).textContent || '', meter: !!v.querySelector('.thkmeter svg'),
    keys: [...v.querySelectorAll('[data-thkoff]')].map(b => b.dataset.thkoff), pill: !!document.querySelector('#fTabs .pcrow>button[data-car="knows"]'), fab: $('fab').classList.contains('hide'), form: !!v.querySelector('#apForm') }; });
  ok(kn.shown && kn.title === 'Athlete Profile' && kn.form && /What Your Coach Thinks Of You/.test(kn.h2) && kn.meter && kn.keys.includes('maint') && kn.pill && kn.fab, `B4: the Athlete Profile page: title, profile form, meter, lines from the records (${kn.keys.join(', ')}), no floating button`);
  await page.evaluate(() => document.querySelector('#knowsView [data-thkoff="maint"]').click()); await sleep(300);
  ok(await page.evaluate(() => !document.querySelector('#knowsView [data-thkoff="maint"]') && profile.thinksOff && profile.thinksOff.maint && /won't use that/.test(document.body.textContent)), 'B4: Not Right hides the line and says the coaches will not use it');
  await page.evaluate(() => { const b = [...document.querySelectorAll('#toast button, .toast button')].find(x => /Undo/i.test(x.textContent)); if(b) b.click(); }); await sleep(300);
  ok(await page.evaluate(() => !!document.querySelector('#knowsView [data-thkoff="maint"]') && !(profile.thinksOff && profile.thinksOff.maint)), 'B4: Undo brings it back');
  ok(await page.evaluate(() => /How sure: (high|medium|low)/.test($('knowsThinks').textContent)), 'item 20: lines show how sure the app is (from the learned half of the Athlete Profile)');
  // item 10: Correct It — a box under the line; the answer replaces the line ("You said: …"), the coaches use it, Undo on the corrected line removes it
  await page.evaluate(() => document.querySelector('#knowsView [data-thkfix="maint"]').click()); await sleep(200);
  await page.fill('#thkFixIn', '2450'); await page.evaluate(() => document.querySelector('#knowsView [data-fixsave]').click()); await sleep(300);
  ok(await page.evaluate(() => !document.querySelector('#knowsView [data-thkoff="maint"]') && /You said: About 2,?450 kcal a day/.test($('knowsView').textContent) && profile.thinksFix.maint.v === '2450'
    && /their maintenance is about 2450 kcal/.test(AthleteContext.build(Supervisor.spec('chef'), {}).text)), 'item 10: Correct It saves the answer, shows it in place of the line, and the coaches use it');
  await page.evaluate(() => document.querySelector('#knowsView [data-thkunfix="maint"]').click()); await sleep(300);
  ok(await page.evaluate(() => !!document.querySelector('#knowsView [data-thkoff="maint"]') && !profile.thinksFix), 'item 10: Undo on the corrected line brings the learned one back');
  // Coaches 3.0 B5: 5 weeks of training, then the same weights for 3 reps less, two workouts in a row (Engines 1.0 fix 8: one bad day is no reason any more; much less weight on purpose is a light day) → the Gym Coach offers a lighter week; Show Me → a saved-workout card (Apply / Undo)
  await page.evaluate(() => { location.hash = '#today'; const t0 = new Date(), d = n => { const x = new Date(t0); x.setDate(x.getDate() - n); return x.toLocaleDateString('en-CA'); };
    tpls.push({ id: 'tB5', name: 'Push Day', type: 'push', exercises: [{ exId: 'bench', sets: 4, reps: '6-8', rest: 120 }, { exId: 'cable_fly', sets: 3, reps: '10-12', rest: 60 }] }); saveG('tpl');
    sessions.splice(0); let k = 0; for(let n = 40; n >= 1; n -= 3, k++){ const dr = n <= 4 ? 3 : 0, S = (w, r) => [1, 2, 3].map(() => ({ type: 'N', w: String(w), r: String(r - dr), done: true }));
      sessions.push({ id: 'b5' + k, date: d(n), start: d(n) + 'T18:00:00', tplId: 'tB5', name: 'Push Day', type: 'push', exercises: [{ exId: 'bench', sets: S(100 + k * 2, 8) }, { exId: 'dips', sets: S(40 + k, 8) }, { exId: 'squat', sets: S(120 + k, 5) }] }); }
    saveG('ses'); profile.checkins.day.gym = null; Coach.dismiss('gym'); });
  await sleep(300); await page.evaluate(() => Coach.open('gym')); await sleep(700);
  const lw = await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .cicard')].pop(); return c ? { t: c.textContent, b: [...c.querySelectorAll('button')].map(b => b.textContent) } : null; });
  ok(lw && /lighter week/.test(lw.t) && lw.b.join('|') === 'Not Now|Show Me', `B5: the Gym Coach offers a lighter week (${lw && lw.t.replace(/\s+/g, ' ').slice(0, 140)})`);
  await page.evaluate(() => [...document.querySelectorAll('#coachList .cicard button')].find(b => b.textContent === 'Show Me').click()); await sleep(700);
  const nb5 = await page.evaluate(() => tpls.length);   // Engines 1.0 fix 4: one card that turns the Light Week on (before: a lighter copy of one saved workout)
  const sw = await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .ccard')].find(x => /Start A Light Week/.test(x.textContent) && x.querySelector('.ccbtn.pri')); if(!c) return null; const t = c.textContent; c.querySelector('.ccbtn.pri').click(); return t; }); await sleep(400);
  const nt = await page.evaluate(() => ({ n: tpls.length, lw: lightWk() }));
  ok(sw && nt.n === nb5 && nt.lw && nt.lw.day === 1, `B5: Show Me → the Light Week card; Apply turns it on, no saved workout is added (${JSON.stringify(nt)})`);
  // Coaches 3.0 B6: a check-in waits and it is the hour this person usually eats → a quiet dot on the Food Coach pill; opening it clears the dot
  await page.evaluate(() => { Coach.minimize(); close('ovCoach'); Coach.dismiss('gym'); Coach.dismiss('chef'); location.hash = '#today'; const t0 = new Date(), hm = String(t0.getHours()).padStart(2, '0') + ':' + String(t0.getMinutes()).padStart(2, '0');
    const d = n => { const x = new Date(t0); x.setDate(x.getDate() - n); return x.toLocaleDateString('en-CA'); };
    for(let i = 2; i <= 20; i++) dayLog[d(i)] = [{ id: 'n' + i, time: hm, kind: 'meal', name: 'Rice Bowl', amt: 500, unit: 'g', kcal: 2500, p: 170, c: 300, f: 70 }];
    dayLog[d(1)] = [{ id: 'n1', time: hm, kind: 'meal', name: 'Apple', amt: 150, unit: 'g', kcal: 1200, p: 2, c: 70, f: 1 }]; profile.checkins.day.food = null; delete profile.checkins.off['dayfull:' + d(1)]; if(profile.dayFull) delete profile.dayFull[d(1)]; });
  await sleep(700);
  const dot = await page.evaluate(() => { Coach.nudge(); const p = $('cp-chef'); return { vis: p && !p.classList.contains('hide'), dot: p && p.classList.contains('new'), bg: p ? getComputedStyle(p, '::after').backgroundColor : '' }; });
  ok(dot.vis && dot.dot && dot.bg && dot.bg !== 'rgba(0, 0, 0, 0)', `B6: at your usual eating hour a waiting check-in puts a dot on the Food Coach pill (${JSON.stringify(dot)})`);
  await page.evaluate(() => $('cp-chef').click()); await sleep(800);
  ok(await page.evaluate(() => !$('cp-chef').classList.contains('new') && !!document.querySelector('#coachList .cicard') && /Was that everything/i.test([...document.querySelectorAll('#coachList .cicard')].pop().textContent)), 'B6: opening the coach clears the dot and shows the check-in');
  await page.evaluate(() => { Coach.nudge(); }); ok(await page.evaluate(() => !$('cp-chef').classList.contains('new')), 'B6: once a day (no second dot)');
  // the goal weight on About You
  await page.evaluate(() => { Coach.minimize(); close('ovCoach'); const t0 = new Date(); Object.keys(weights).forEach(k => delete weights[k]);
    for(let i = 28; i >= 0; i -= 2){ const x = new Date(t0); x.setDate(x.getDate() - i); weights[x.toLocaleDateString('en-CA')] = 80 + i / 7 * .5; } profile.goalWeight = { kg: 75, at: todayKey() }; saveProfile(); location.hash = '#knows'; });
  await sleep(800);
  ok(await page.evaluate(() => /At this pace you reach 75 kg around/.test($('knowsView').textContent) && !!document.querySelector('#knowsView [data-thkoff="goal"]')), 'B6: About You shows when you reach your goal weight at this pace');
  // Coaches 3.0 B7: cycle tracking in Settings › Body — only when Female is picked, off by default; on → the start day and length; Delete removes it
  await page.evaluate(() => { profile.sex = 'm'; delete profile.cycle; saveProfile(); location.hash = '#today'; fillSettings(); open('ovSBody'); }); await sleep(500);
  ok(await page.evaluate(() => $('cycBox').classList.contains('hide')), 'B7: no cycle tracking box for a male profile');
  await page.evaluate(() => document.querySelector('#sSex button[data-v="f"]').click()); await sleep(200);
  ok(await page.evaluate(() => !$('cycBox').classList.contains('hide') && !$('cycOn').checked && $('cycMore').classList.contains('hide') && !profile.cycle), 'B7: Female picked → the box shows, off, nothing saved');
  await page.evaluate(() => { profile.sex = 'f'; saveProfile(); $('cycOn').click(); }); await sleep(200);
  await page.evaluate(() => $('cycToday').click()); await sleep(200);
  ok(await page.evaluate(() => profile.cycle && profile.cycle.on === true && profile.cycle.starts[0] === todayKey() && /Day 1 of a cycle of about 28 days/.test($('cycNow').textContent) && JSON.parse(localStorage.getItem('ft.profile.v1') || '{}').cycle.on === true), 'B7: on + My Period Started Today → saved in the profile, day 1');
  ok(await page.evaluate(() => /period started in the last few days/.test(AthleteContext.build(Supervisor.spec('chef'), {}).text)), 'B7: the coaches get the private line');
  { const D = '/tmp/claude-0/s/731562043791/scratchpad/'; if(process.env.B7SHOT){ await page.evaluate(() => { ui.theme = { ...(ui.theme || {}), mode: 'light' }; applyTheme(); $('cycBox').scrollIntoView(); }); await sleep(300); await page.screenshot({ path: D + 'b7-set.png' }); } }
  await page.evaluate(() => $('cycDel').click()); await sleep(300); await page.evaluate(() => $('askYes').click()); await sleep(300);
  ok(await page.evaluate(() => !profile.cycle && !$('cycOn').checked && !/cycle tracking/.test(AthleteContext.build(Supervisor.spec('chef'), {}).text)), 'B7: Delete Cycle Data (after asking) removes it all');
  await page.evaluate(() => close('ovSBody'));
  // Coaches 3.0 C2: a finished workout with a new best → the dot on the Gym Coach at once; opening it shows one short line about it
  await page.evaluate(() => { Coach.minimize(); close('ovCoach'); Coach.dismiss('gym'); profile.checkins.day.gym = null; location.hash = '#gym';
    sessions.push({ id: 'c2s', date: todayKey(), start: todayKey() + 'T07:00:00', name: 'Push', type: 'push', prs: [{ exId: 'bench', kind: 'w', w: 102.5, r: 5 }], exercises: [{ exId: 'bench', sets: [{ type: 'N', w: '102.5', r: '5', done: true }] }] }); saveG('ses'); });
  await sleep(2200);
  ok(await page.evaluate(() => $('cp-gym').classList.contains('new')), 'C2: a new best → a dot on the Gym Coach right away');
  await page.evaluate(() => Coach.open('gym')); await sleep(700);
  ok(await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .cicard')].pop(); return !!c && /New best on Bench press: 102.5 kg × 5/i.test(c.textContent) && !!c.querySelector('svg'); }), 'C2: the Gym Coach says it in one line, with the strength chart');
  await page.evaluate(() => { Coach.minimize(); close('ovCoach'); });
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
