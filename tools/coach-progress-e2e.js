#!/usr/bin/env node
// Owner, 1 Jan 2027: a general "how am I progressing?" showed a chest dips graph, and the coach did not know the user was away. In the real app:
// the whole-body progress card, one muscle's card, words and cards with the same numbers, exercise links and the windows they open, the text while
// it is being written, and the coach's opening while away. Run: node tools/coach-progress-e2e.js (SHOT=<folder> saves pictures, LIGHT=1 in Light mode)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms)), SHOT = process.env.SHOT || '', LIGHT = !!process.env.LIGHT;
const gem = o => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] } }], usageMetadata: { promptTokenCount: 500, candidatesTokenCount: 60, totalTokenCount: 560 } });
(async () => {
  const browser = await pw.chromium.launch(), errs = []; let reply = {}, prompt = '';
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOT ? 2 : 1, colorScheme: LIGHT ? 'light' : 'dark' });
  await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), async (route, req) => { const u = req.url(); if(!/generativelanguage/.test(u)) return route.abort();
    if(req.method() === 'GET') return route.fulfill({ json: { models: [{ name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] }] } });
    prompt = JSON.stringify(req.postData() || ''); return route.fulfill({ json: gem({ workout: null, style: null, ...reply }) }); });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(light => { localStorage.clear(); const dk = d => d.toLocaleDateString('en-CA'), d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x; };
    localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', theme: light ? 'light' : 'dark', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest', theme: light ? 'light' : 'dark' }));
    localStorage.setItem('ft.targets.v1', JSON.stringify({ goal: 'bulk', bw: 80, gym: { k: 2800, p: 180, c: 320, f: 80 }, rest: { k: 2400, p: 170, c: 250, f: 75 } })); localStorage.setItem('ft.weights.v1', JSON.stringify({ [dk(d(3))]: 80 }));
    // ten weeks of Push / Pull / Legs, every second day, until 13 days ago; chest dips are the lift done most often
    const P = { Push: [['bench', 80, 8, .5], ['dips', 0, 10, 0], ['ohp', 45, 8, .25]], Pull: [['lat_pulldown', 60, 10, .6], ['ez_preacher', 24, 12, .35], ['dips', 0, 10, 0]], Legs: [['hack_squat', 100, 6, 1.5], ['leg_ext', 50, 12, -.2], ['dips', 0, 10, 0]] }, ses = [];
    for(let n = 83, i = 0; n >= 13; n -= 2, i++){ const nm = ['Push', 'Pull', 'Legs'][i % 3], x = d(n); x.setHours(18, 0, 0, 0); ses.push({ id: 's' + i, date: dk(x), start: x.toISOString(), end: new Date(+x + 36e5).toISOString(), mins: 60, vol: 5000, name: nm, type: nm.toLowerCase(),
      exercises: P[nm].map(([id, w, r, up]) => ({ exId: id, sets: [1, 2, 3].map(k => ({ id: 'z' + i + id + k, type: 'N', w: String(Math.round((w + up * i) * 2) / 2 || ''), r: String(r), done: true })) })) }); }
    localStorage.setItem('ft.gym.sessions', JSON.stringify(ses)); }, LIGHT);
  await page.goto(`http://localhost:${port}/?r=1`); await sleep(500);
  await page.evaluate(() => { tpls.push({ id: 't1', name: 'Legs', type: 'legs', exercises: [{ exId: 'hack_squat', sets: 3, reps: '10-15' }] }); saveG('tpl'); for(let i = 0; i < 7; i++) gymPlan[i] = { tpl: 't1' }; saveG('plan'); });
  const idle = () => page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 });
  const ask = async (q, r) => { reply = r; await page.evaluate(q => { const ta = $('coachIn'); ta.value = q; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); }, q); await sleep(150); await idle(); await sleep(500); };
  const last = () => page.evaluate(() => { const ms = [...document.querySelectorAll('#coachList .cmsg')], i = ms.map(m => m.classList.contains('me')).lastIndexOf(true); return ms.slice(i + 1).flatMap(m => [...m.querySelectorAll('.chartcard .cchead b')].map(b => b.textContent)); });
  const shot = async n => { if(SHOT){ await sleep(900); await page.screenshot({ path: path.join(SHOT, n + (LIGHT ? '-light' : '') + '.png') }); } };
  const shut = id => page.evaluate(id => close(id), id).then(() => sleep(450));

  await page.evaluate(() => Coach.open('gym')); await sleep(600);
  ok(await page.evaluate(() => !document.querySelector('#ovCoach .chead .aibadge') && /AI Assistant/.test($('coachList').textContent)), 'no AI label next to the date; "AI Assistant" stays under his name');
  // 1. general question: the AI picks chest dips, the app shows the whole body
  await ask('How is my strength progressing lately?', { reply: 'You are getting stronger where it counts. Your bench press and lat pulldown moved up over the last weeks, while leg extensions stayed flat.\n\n- Bench press: 3 sets of 8-10 reps\n- EZ-bar preacher curls: rest 2-3 minutes', chart: { kind: 'strength', exercise: 'Chest dips', say: 'Your strength went up across most of your muscles after the training block you finished, and the only thing that stood still were the leg extensions, which we can fix.' } });
  let c = await last(); ok(c.join() === 'Your Progress', `a general progress question: the whole body, never one exercise (${c.join(' + ')})`);
  const g = await page.evaluate(() => { const o = sbmOverview(), k = [...document.querySelectorAll('.chartcard')].pop(), x = [...document.querySelectorAll('#coachList .ctext')].filter(e => /getting stronger where/.test(e.textContent)).pop(); return { card: k.querySelector('.ccbig b').textContent, want: sbmPct(o.pct), rows: k.querySelectorAll('[data-cxmus]').length, sorted: o.rows.every((r, i, a) => !i || a[i - 1].pct >= r.pct), facts: CoachCharts.facts([]),
    links: [...x.querySelectorAll('.cxl')].map(b => b.dataset.cxinfo), nums: [...x.querySelectorAll('.cnum')].map(b => b.textContent), lead: x.querySelector('.clead').textContent, page: o.rows.every(r => { const m = sbmMuscles().find(q => q.key === r.key); return Math.abs(sbmStat(m).pct - r.pct) < 1e-9; }) }; });
  ok(g.card === g.want && g.rows >= 5 && g.sorted && g.page, `the card: overall ${g.card}, ${g.rows} muscles, the Progress page's own numbers`);
  ok(g.facts.includes('overall ' + g.want.replace('−', '-')) && /Main lifts/.test(g.facts), `the coach reads the same number in his facts (${g.facts.slice(0, 260)}…)`);
  // Athlete Tree: the saved workouts are their own branch; planned reps never go out without what they really do next to them
  const pl = await page.evaluate(() => AthleteTree.open(['plan']).text);
  ok(prompt.includes('Strength progress, the one answer') && !/x ?10-15/.test(prompt.replace(/[^\n]*really 3x about 6[^\n]*/g, '')) && /really 3x about 6/.test(pl), 'his request carries them, and planned 10-15 reps never come without what they really do');
  ok(['bench', 'lat_pulldown', 'leg_ext', 'ez_preacher'].every(x => g.links.includes(x)), `exercise names in the text are links (${g.links.join(', ')})`);
  ok(g.nums.includes('8-10 reps') && g.nums.includes('2-3 minutes'), `a whole range stands out, not half of it (${g.nums.join(' | ')})`);
  ok(g.lead === 'You are getting stronger where it counts.', `only the short opening is bold (${g.lead})`);
  await shot('1-progress'); await page.evaluate(() => { const l = $('coachList'); l.scrollTop = l.scrollHeight; }); await shot('1b-progress-card');
  // 2. the windows, opened over the chat
  await page.evaluate(() => document.querySelector('#coachList .cxl[data-cxinfo="ez_preacher"]').click()); await sleep(600);
  ok(await page.evaluate(() => $('ovExInfo').classList.contains('open') && $('ovCoach').classList.contains('open') && !!$('eiProg')), 'a tap on a name opens the exercise, with a Progress button'); await shot('2-exinfo');
  await page.click('#eiProg'); await sleep(600);
  ok(await page.evaluate(() => $('ovSbmEx').classList.contains('open') && $('sbmExT').textContent === exName('ez_preacher') && !!document.querySelector('#sbmExBody svg')), 'Progress opens its graph, best set and last workouts'); await shot('3-exprogress');
  await shut('ovSbmEx'); await shut('ovExInfo');
  ok(await page.evaluate(() => $('ovCoach').classList.contains('open') && !document.querySelector('.overlay.open:not(#ovCoach)')), 'closing them comes back to the chat');
  await page.evaluate(() => document.querySelector('#coachList [data-cxmus]').click()); await sleep(600);
  ok(await page.evaluate(() => $('ovSbm').classList.contains('open')), 'a muscle row opens that muscle'); await page.evaluate(() => document.querySelector('#sbmBody [data-sbmx]').click()); await sleep(500);
  ok(await page.evaluate(() => $('ovSbmEx').classList.contains('open')), 'and its exercises open from there'); await shut('ovSbmEx'); await shut('ovSbm');
  // 3. one muscle
  await ask('What about my biceps?', { reply: 'Your biceps are coming along nicely with the preacher curls.' });
  c = await last(); const m = await page.evaluate(() => { const k = [...document.querySelectorAll('.chartcard')].pop(); return { ex: [...k.querySelectorAll('[data-cxprog]')].map(b => b.dataset.cxprog), svg: !!k.querySelector('svg.ccv'), lnk: [...document.querySelectorAll('#coachList .ctext')].filter(e => /coming along/.test(e.textContent)).pop().querySelectorAll('.cxl').length }; });
  ok(c.length === 1 && /Biceps/.test(c[0]) && m.svg && m.ex.includes('ez_preacher') && m.lnk === 1, `"What about my biceps?": the biceps card with its exercises, even when the AI picked none (${c.join()}, ${m.ex.join()})`);
  ok(/ez_preacher|preacher curl \d+ sets, best/i.test(prompt), 'and the coach had the biceps numbers in front of him'); await page.evaluate(() => { const l = $('coachList'); l.scrollTop = l.scrollHeight; }); await shot('4-biceps');
  // 4. what the filter keeps
  const f = await page.evaluate(() => { const k = (q, r, l) => CoachCharts.fit(l, { text: q, reply: r || '' }).map(x => x.kind).join(); const S = [{ kind: 'strength', exercise: 'Bench Press' }];
    return { own: k('how is my bench progressing?', '', S), rec: k('am I recovered?', '', [{ kind: 'recovery' }]), none: k('what should I train today?', '', []), plan: k('Improve one of my workouts', 'ok', []), said: k('any weak points?', 'Your bench press lags behind.', S), off: k('any weak points?', 'Legs lag behind.', S), sore: k('what about my biceps?', 'They are still recovering.', []), el: k('Πώς προχωράει η δύναμή μου;', '', S), legs: k('are my legs stronger?', '', []) }; });
  ok(f.own === 'strength' && f.rec === 'recovery' && !f.none && !f.plan && f.said === 'strength' && !f.off && !f.sore && f.el === 'progress' && f.legs === 'muscleprogress', `other questions keep their own cards (${JSON.stringify(f)})`);
  ok(await page.evaluate(() => { const r = CoachCharts.render({ kind: 'weight', say: 'x' }) , s = CoachCharts.render({ kind: 'progress', say: 'Most of your muscles moved up after the training block you finished, and the one thing that stood still was the leg extensions which we can still fix together' }); const d = document.createElement('div'); d.innerHTML = s.html; const h = d.querySelector('.ccsay').textContent; return h.length <= 140 && /\w…$/.test(h) && !/toge…$/.test(h); }), 'a long headline ends at a whole word');
  // 5. the text while it is being written looks like the finished text (the squeezed columns of the recording)
  const st = await page.evaluate(() => { const l = $('coachList'), mk = (c, h) => { const d = document.createElement('div'); d.className = 'cmsg bot'; d.innerHTML = `<div class="ctext ${c}">${h}</div>`; l.appendChild(d); const e = d.firstChild, p = [...e.querySelectorAll('p')].map(x => x.getBoundingClientRect()), s = getComputedStyle(e), r = { w: Math.round(p[0].width), below: p[1].top >= p[0].bottom && p[2].top >= p[1].bottom, fs: s.fontSize, c: s.color }; d.remove(); return r; }; const h = '<p>One line of words here.</p><p>Two lines of words here.</p><p>Three.</p>'; return [mk('cwork clive', h), mk('', h)]; });
  ok(st[0].below && JSON.stringify(st[0]) === JSON.stringify(st[1]), `while it is written: same width, size and colour, paragraphs under each other (${JSON.stringify(st[0])})`);
  // 6. away
  await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 10); const b = new Date(); b.setDate(b.getDate() + 6); window.BK = b; Away.start('travel', d.toLocaleDateString('en-CA')); AthleteMemory.accept([{ kind: 'context', topic: 'all', key: 'trip', days: 20, text: `Away travelling, back on ${b.getDate()} ${b.toLocaleDateString('en-GB', { month: 'long' })}` }], 'gym', {}); });
  const aw = await page.evaluate(() => ({ back: Away.backOn(), want: BK.toLocaleDateString('en-CA'), hi: Away.hello(), txt: AI.knows('gym') }));
  ok(aw.back === aw.want && /I know you’re away until \d+ \w+/.test(aw.hi), `the coach opens knowing the trip (${aw.hi})`);
  ok(/no workout planned \(they are away/.test(aw.txt) && !/Tomorrow: gym/.test(aw.txt) && !/Next planned workout/.test(aw.txt) && !/tomorrow is a big/.test(aw.txt) && /WEEK PLAN DOES NOT APPLY/.test(aw.txt), 'his facts no longer say "Tomorrow: Legs" while they are away');
  await page.evaluate(() => { Coach.minimize(); close('ovCoach'); Coach.dismiss('gym'); GymIntel.chatSave('gym', null, null); }); await page.goto(`http://localhost:${port}/?r=2`); await sleep(500); await page.evaluate(() => Coach.open('gym')); await sleep(900);
  ok(await page.evaluate(() => /I know you’re away until/.test($('coachList').textContent)), 'a fresh chat starts with it'); await shot('5-away');
  // 7. Open Progress leaves the chat for the page
  await page.evaluate(() => { const ta = $('coachIn'); ta.value = 'How is my strength progressing lately?'; }); await ask('How is my strength progressing?', { reply: 'Good overall.' });
  await page.evaluate(() => [...document.querySelectorAll('[data-cxgo]')].pop().click()); await sleep(900);
  ok(await page.evaluate(() => location.hash === '#gym-prog' && !$('ovCoach').classList.contains('open')), 'Open Progress goes to the Progress page, the chat waits in its bubble');
  // 8. owner, 2 Jan 2027: a lift with its facts = a title and one bullet per fact; no dotted lines; Open Progress on two chest lifts opens the Chest window
  await page.evaluate(() => Coach.open('gym')); await sleep(600);
  await ask('Can you compare bench and dips for my chest', { reply: 'Bench press moved the most for your chest: 90 kg for 8 now.\n\nChest dips are close behind at +15%.\n\n- Bench press: 19 sets, best 70 kg x 7, +17%\n- Chest dips: 23 sets, best 15 reps, +15%\n\nWhich one do you want to push?', chart: { kind: 'compare', exercise: 'Bench press', exercise2: 'Chest dips' } });
  const look = () => page.evaluate(() => { const e = [...document.querySelectorAll('#coachList .ctext')].filter(x => x.querySelector('.cgt')).pop(); return e ? { h: [...e.querySelectorAll('.cgt')].map(x => x.textContent), li: [...e.querySelectorAll('li')].map(x => x.textContent), line: [...e.querySelectorAll('.cxl')].map(x => getComputedStyle(x).textDecorationLine).join(), x: e.querySelectorAll('.cxl').length } : null; });
  const tbl = () => page.evaluate(() => { const T = [...document.querySelectorAll('#coachList .ctbl')].pop(); if(!T) return null; const w = T.parentNode; return { r: [...T.rows].map(r => [...r.cells].map(c => c.textContent).join('|')), up: [...T.querySelectorAll('td.up')].map(x => x.textContent).join(), fits: w.scrollWidth <= w.clientWidth && [...T.querySelectorAll('thead th')].every(c => c.textContent.includes(' ') || c.getBoundingClientRect().height < 32), dn: [...T.querySelectorAll('td.dn')].map(x => x.textContent).join(), line: [...document.querySelectorAll('#coachList .cxl')].every(x => getComputedStyle(x).textDecorationLine === 'none') }; });
  let fx = await tbl(); ok(fx && fx.r.join(' / ') === '|Bench press|Chest dips / Progress|+17%|+15% / Sets|19|23 / Best|70 kg × 7|15 reps' && fx.up === '+17%,+15%' && fx.fits && fx.line, `two lifts with their facts in a comma list become a side-by-side table, only the change coloured, no dotted names (${JSON.stringify(fx)})`);
  const nmx = await page.evaluate(() => { const k = [...document.querySelectorAll('.chartcard')].pop(), v = k.querySelector('svg.ccv').getBoundingClientRect(), T = [...k.querySelectorAll('svg.ccv .nm')]; return { t: T.map(x => x.textContent.trim()), inn: T.every(x => { const r = x.getBoundingClientRect(); return r.right <= v.right && r.top >= v.top && r.bottom <= v.bottom; }) }; });
  ok(nmx.inn && nmx.t.join('|') === 'Bench Press|Chest Dips', `the graph has the whole names (${JSON.stringify(nmx)})`);
  const lng = await page.evaluate(() => { const was = exName; const R = ['Incline dumbbell bench press', 'Πιέσεις επικλινούς πάγκου με αλτήρες'], out = []; let i = 0; window.exName = () => R[i++ % 2]; const g = CoachCharts.render({ kind: 'compare', exercise: 'Bench press', exercise2: 'Chest dips' }); window.exName = was;
    const d = document.createElement('div'); d.className = 'chartcard'; d.style.width = '300px'; d.innerHTML = g.html; document.querySelector('#coachList').appendChild(d); const v = d.querySelector('svg.ccv').getBoundingClientRect(), b = [...d.querySelectorAll('svg.ccv .nm')].map(x => x.getBoundingClientRect()); d.remove(); const s = b.sort((p, q) => p.top - q.top); return s.every(r => r.right <= v.right + .5 && r.top >= v.top && r.bottom <= v.bottom) && s[0].bottom < s[1].top; });
  ok(lng, 'long names wrap inside the graph and never touch each other');
  await shot('6-compare-card'); await page.evaluate(() => { const e = [...document.querySelectorAll('#coachList .ctbl')].pop(); e.scrollIntoView({ block: 'center' }); }); await shot('6-compare-text');
  await page.evaluate(() => { location.hash = '#gym-week'; }); await sleep(400); await page.evaluate(() => [...document.querySelectorAll('[data-cxgo]')].pop().click()); await sleep(1100);
  const chestT = await page.evaluate(() => ({ hash: location.hash, open: $('ovSbm').classList.contains('open'), chat: $('ovCoach').classList.contains('open'), cur: SBM.cur, t: $('sbmT').textContent }));
  ok(chestT.hash === '#gym-prog' && chestT.open && !chestT.chat && chestT.cur === 'chest' && chestT.t === 'Chest', `Open Progress: the Progress page with the Chest window already open (${JSON.stringify(chestT)})`); await shot('7-chest'); await shut('ovSbm');
  ok(await page.evaluate(() => location.hash === '#gym-prog' && !document.querySelector('.overlay.open')), 'closing it leaves the Progress page');
  await page.evaluate(() => Coach.open('gym')); await sleep(600); await page.evaluate(() => [...document.querySelectorAll('[data-cxgo]')].pop().click()); await sleep(1100); ok(await page.evaluate(() => $('ovSbm').classList.contains('open')), 'the same when the Progress page is already behind the chat'); await shut('ovSbm');
  ok(await page.evaluate(() => CoachCharts.muscleOf({ kind: 'compare', exercise: 'Bench press', exercise2: 'Lat pulldown' }) === '' && CoachCharts.muscleOf({ kind: 'prs' }) === '' && CoachCharts.muscleOf(null) === ''), 'lifts of different muscles, or a card about none: the page alone');
  // other ways the same list can arrive, and the ones that must stay as they were
  await page.evaluate(() => Coach.open('gym')); await sleep(600);
  await ask('and written properly?', { reply: 'Here they are, side by side for you to read.\n\n**Bench press**\n- 19 sets\n- Best: 70 kg x 7\n\n**Chest dips:**\n\n- 23 sets\n- Best: 15 reps' }); fx = await look();
  ok(fx && fx.h.join('|') === 'Bench press|Chest dips' && fx.li.join('|') === '19 sets|Best: 70 kg × 7|23 sets|Best: 15 reps', `a bold name over its bullets is the same title (${JSON.stringify(fx)})`);
  await ask('nested?', { reply: 'Here they are, side by side for you to read.\n\n- Bench press:\n  - 19 sets\n  - Best 70 kg x 7\n- Chest dips:\n  - 23 sets' }); fx = await look();
  ok(fx && fx.h.join('|') === 'Bench press|Chest dips' && fx.li.join('|') === '19 sets|Best 70 kg × 7|23 sets', `nested bullets too (${JSON.stringify(fx)})`);
  // Style 1 + Style 3 as the coach is asked to write them; while it is written no raw "|" is ever seen
  await page.evaluate(() => { window.PIPE = 0; window.PO = new MutationObserver(() => { if(/\|/.test($('coachList').textContent)) PIPE++; }); PO.observe($('coachList'), { childList: true, subtree: true, characterData: true }); });
  await ask('compare my chest lifts', { reply: 'Bench press is your strongest mover.\n\nYou went from 60 kg to 70 kg for 7 reps, and dips are right behind it.\n\n| Lift | Progress | Best set | Sets |\n| --- | --- | --- | --- |\n| Bench press | +17% | 70 kg x 7 | 19 |\n| Chest dips | +15% | 15 reps | 23 |\n\nDips use your body weight, and your last weigh-in was 34 days ago, so read that one as a rough number.\n\nWant to push bench again, or give dips a turn?' });
  fx = await tbl(); const hd = await page.evaluate(() => { PO.disconnect(); const e = document.querySelectorAll('#coachList .clead.big'), x = e[e.length - 1]; return { t: x && x.textContent, fs: x && getComputedStyle(x).fontSize, pipe: PIPE }; });
  ok(fx.r.join(' / ') === '|Bench press|Chest dips / Progress|+17%|+15% / Best set|70 kg × 7|15 reps / Sets|19|23' && hd.t === 'Bench press is your strongest mover.' && hd.fs === '19px' && !hd.pipe, `his own table: two lifts side by side, the answer as a headline, no raw table signs while it is written (${JSON.stringify([fx, hd])})`);
  await page.evaluate(() => [...document.querySelectorAll('#coachList .clead.big')].pop().scrollIntoView({ block: 'start' })); await shot('8-table2');
  await ask('and three?', { reply: 'Bench press leads the three.\n\n| Lift | Progress | Best set |\n|---|---|---|\n| Bench press | +17% | 70 kg x 7 |\n| Incline dumbbell bench press | -3% | 30 kg x 10 |\n| Chest dips | +15% | 15 reps |\n\nDips are close behind.' }); fx = await tbl();
  ok(fx.r.length === 4 && fx.r[2] === 'Incline dumbbell bench press|−3%|30 kg × 10' && fx.dn === '−3%' && fx.fits, `three lifts go down the side and still fit (${JSON.stringify(fx)})`);
  await page.evaluate(() => [...document.querySelectorAll('#coachList .ctbl')].pop().scrollIntoView({ block: 'center' })); await shot('9-table3');
  await ask('ελληνικά;', { reply: 'Οι πιέσεις πάγκου πάνε καλύτερα.\n\n| Άσκηση | Πρόοδος | Καλύτερο σετ |\n|---|---|---|\n| Πιέσεις επικλινούς πάγκου με αλτήρες | +17% | 70 κιλά x 7 |\n| Βυθίσεις στήθους | +15% | 15 επαναλήψεις |' }); fx = await tbl();
  ok(fx.r.length === 3 && fx.fits && fx.r[2].includes('70 κιλά × 7'), `long Greek names fit too (${JSON.stringify(fx)})`); await page.evaluate(() => [...document.querySelectorAll('#coachList .ctbl')].pop().scrollIntoView({ block: 'center' })); await shot('10-greek');
  const rws = () => page.evaluate(() => { const u = [...document.querySelectorAll('#coachList .crows')].pop(); return u ? { tag: u.tagName, r: [...u.children].map(l => [...l.querySelectorAll('.crn,.crv,small')].map(x => x.textContent).join(' ~ ')), up: u.querySelectorAll('.crv.up').length, fits: u.scrollWidth <= u.clientWidth } : null; });
  await page.evaluate(() => { PIPE = 0; PO.observe($('coachList'), { childList: true, subtree: true, characterData: true }); });
  await ask('show me my push workout', { reply: 'Your push day is short and heavy.\n\n1. Bench press | 3 x 8 | 80 kg, rest 3 min\n2. Incline dumbbell bench press | 3 x 10 | 30 kg, rest 2 min\n3. Chest dips | 3 x 15\n\nStart with the bench while you are fresh.' }); let rw = await rws(); const pp = await page.evaluate(() => { PO.disconnect(); return PIPE; });
  ok(rw && rw.tag === 'OL' && rw.r.join(' / ') === '1. Bench press ~ 3 × 8 ~ 80 kg, rest 3 min / 2. Incline dumbbell bench press ~ 3 × 10 ~ 30 kg, rest 2 min / 3. Chest dips ~ 3 × 15' && rw.fits && !pp, `a workout as clean rows, numbered, no raw signs while written (${JSON.stringify([rw, pp])})`);
  await page.evaluate(() => [...document.querySelectorAll('#coachList .crows')].pop().scrollIntoView({ block: 'center' })); await shot('11-rows');
  await ask('and what moved?', { reply: 'Both moved up nicely in the last three months.\n\n- Bench press: up from 60 kg, +17%\n- Chest dips: 23 sets, last one felt easy, +15%' }); rw = await rws();
  ok(rw && rw.r.join(' / ') === 'Bench press ~ +17% ~ Up from 60 kg / Chest dips ~ +15% ~ 23 sets · Last one felt easy' && rw.up === 2, `facts that do not line up become rows, the change on the right (${JSON.stringify(rw)})`);
  const n0 = await page.evaluate(() => document.querySelectorAll('#coachList .cgt').length);
  await ask('tips?', { reply: 'Three small things would help you the most right now.\n\n- Protein first: eggs, yoghurt, chicken\n- Sleep: get to bed earlier, because that is where the 2 missing reps are hiding right now\n- Rest 2-3 minutes, then go again' });
  ok(await page.evaluate(n => document.querySelectorAll('#coachList .cgt').length === n && [...document.querySelectorAll('#coachList .ctext')].pop().querySelectorAll('ul>li').length === 3, n0), 'ordinary tips stay ordinary bullets');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
