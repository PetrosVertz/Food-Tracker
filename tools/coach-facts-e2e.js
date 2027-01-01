#!/usr/bin/env node
// Owner, 1 Jan 2027: "the coach lacks knowledge of me even though I use the app every day". The facts every AI request gets, for someone who logs everything
// daily, in the real app: nothing falls out, one number per fact, every background system speaks, and the six newer cards draw. Run: node tools/coach-facts-e2e.js
const fs = require('fs'), path = require('path'), http = require('http'), pw = require('playwright');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const SHOT = process.env.SHOT || '', LIGHT = !!process.env.LIGHT, EL = !!process.env.EL;
(async () => {
  const port = srv.address().port, errs = [], b = await pw.chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOT ? 2 : 1 });
  await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => r.abort()); const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({ time: new Date('2026-11-20T15:30:00') });   // a fixed Friday in the middle of a rank season: the same answer on any day the test runs
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(([light, el]) => { localStorage.clear(); const dk = d => d.toLocaleDateString('en-CA'), D = n => { const x = new Date(); x.setDate(x.getDate() - n); return x; }, S = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    S('ft.ui.v1', { setupDone: true, lang: el ? 'el' : 'en', theme: light ? 'light' : 'dark', lastBackup: new Date().toISOString() }); S('ft.settings.v1', { geminiKey: 'k', model: 'gemini-flash-latest', theme: light ? 'light' : 'dark' });
    S('ft.targets.v1', { goal: 'bulk', bw: 80, gym: { k: 2900, p: 180, c: 340, f: 80 }, rest: { k: 2500, p: 180, c: 260, f: 80 } }); S('ft.profile.v1', { sex: 'm', height: 181 });
    const w = {}, log = {}; for(let n = 150; n >= 0; n -= 2) w[dk(D(n))] = +(78 + (150 - n) * .02 + (n % 3) * .3).toFixed(1);
    const F = [['Oats', '08:10', 380, 13, 60, 7], ['Greek yogurt', '11:00', 190, 20, 8, 10], ['Chicken breast with rice', '14:10', 720, 65, 80, 10], ['Protein shake', '18:00', 220, 40, 10, 3], ['Beef steak and potatoes', '21:10', 860, 60, 70, 32]];
    for(let n = 150; n >= 0; n--) log[dk(D(n))] = F.slice(0, n ? 5 : 2).map((f, i) => ({ id: 'e' + n + i, kind: 'meal', name: f[0], time: f[1], kcal: f[2] + (n % 5) * 20, p: f[3], c: f[4], f: f[5], amt: 300, unit: 'g' })); S('ft.weights.v1', w); S('ft.log.v1', log);
    const P = { 'Push A': [['bench', 70, 6, .4], ['incline_db', 26, 8, .15], ['ohp', 42, 7, .2], ['lateral_db', 10, 13, .03], ['pushdown', 25, 12, .2]], 'Pull A': [['lat_pulldown', 60, 9, .3], ['bb_row', 60, 8, .3], ['reverse_fly', 12, 14, .03], ['ez_preacher', 24, 11, .12]], 'Legs A': [['hack_squat', 90, 6, .9], ['rdl', 80, 8, .5], ['leg_ext', 50, 12, .3], ['seated_calf', 40, 14, .3]] }, ses = [];
    // every second day for five months, with a 16-day break that ended 10 days ago
    for(let n = 150, i = 0; n >= 1; n -= 2, i++){ if(n > 11 && n < 26) continue; const nm = Object.keys(P)[i % 3], x = D(n); x.setHours(18, 5, 0, 0); let at = +x; const k2 = n <= 11 ? .9 : 1;
      ses.push({ id: 's' + i, tplId: 't' + i % 3, date: dk(x), start: x.toISOString(), mins: 65, effort10: (i % 4) + 5, vol: 5200, name: nm, type: ['push', 'pull', 'legs'][i % 3], prs: i % 5 ? [] : [{ exId: P[nm][0][0], kind: 'w', w: 70 + i * .4, r: 6 }],
        exercises: P[nm].map(([id, w0, r, up]) => ({ exId: id, sets: [0, 1, 2, 3].map(k => { at += 150e3; return { id: 'z' + i + id + k, type: k === 3 && i % 2 ? 'F' : 'N', w: String(Math.round((w0 + up * i) * k2 * 2) / 2), r: String(r - (k > 2 ? 1 : 0)), done: true, at }; }) })), end: new Date(at).toISOString() }); }
    S('ft.gym.sessions', ses); }, [LIGHT, EL]);
  await page.goto(`http://localhost:${port}/?r=1`); await page.clock.runFor(1500);
  await page.evaluate(() => {
    ['Push A', 'Pull A', 'Legs A'].forEach((n, i) => tpls.push({ id: 't' + i, name: n, type: ['push', 'pull', 'legs'][i], exercises: sessions.find(s => s.name === n).exercises.map(x => ({ exId: x.exId, sets: 4, reps: '10-15', rest: 120 })) })); saveG('tpl'); [1, 3, 5].forEach((d, i) => { gymPlan[d] = { tpl: 't' + i }; }); saveG('plan');
    ['Creatine', 'Vitamin D', 'Omega 3', 'Magnesium'].forEach((n, i) => supps.push({ id: 'su' + i, name: n, dose: '1', often: 'daily', createdAt: '2026-01-01T10:00:00Z' })); Store.save('supps', supps);
    for(let n = 40; n >= 0; n--) suppLog[addDays(todayKey(), -n)] = { takes: Object.fromEntries(supps.filter((s, i) => i === 1 || (n + i) % 4).map(s => [s.id, ['09:00']])) }; Store.save('suppLog', suppLog);
    for(let n = 6; n >= 0; n--) sleepLog[addDays(todayKey(), -n)] = [6.5, 7.5, 5.5, 8.5][n % 4]; Store.save('sleepLog', sleepLog);
    const N = ['Wants a wider back and bigger arms', 'Goal: 100 kg bench press by summer', 'Trains in the evening after work', 'Works at a desk, long hours', 'Prefers hack squat over barbell squat', 'Hates burpees and long cardio', 'Gym has two cable towers', 'Likes detailed answers with reasons', 'Cooks on Sundays for the week', 'Does not like fish', 'Left shoulder clicks on wide grip bench', 'Works late on Mondays', 'Lives in Greece, eats Greek food',
      'Was on a cut until September', 'Plays football on some Saturdays', 'Uses straps on rows', 'Wants abs to show by June', 'Rarely trains on Sunday', 'Coffee before training', 'Allergic to walnuts', 'Trains alone, no spotter', 'Exam week until Friday'];
    N.forEach((x, i) => AthleteMemory.accept([{ kind: i === 21 ? 'context' : i === 10 ? 'injury' : i === 7 ? 'preference' : 'profile', topic: [8, 9, 12, 19].includes(i) ? 'food' : [0, 1, 4, 10, 15, 20].includes(i) ? 'gym' : 'all', key: 'k' + i, text: x, days: 20 }], 'gym', { day: todayKey() }));
    for(let n = 6; n >= 1; n--){ const d = Date.now() - n * 864e5; AthleteChats.archive(n % 2 ? 'gym' : 'chef', [0, 1, 2, 3].flatMap(i => [{ who: 'me', text: 'A question about leg day number ' + i, at: d + i * 6e4, mid: 'm' + n + i }, { who: 'bot', text: 'Keep the hack squat first for three weeks. Then we look again.', at: d + i * 6e4 + 3e4 }]), d); }
    Know.daily(true); });
  await page.clock.runFor(1500);
  const R = await page.evaluate(() => { const o = {}; ['gym', 'chef', 'fridge'].forEach(id => { AthleteContext._clear(); o[id] = AthleteContext.build(Supervisor.spec(id), {}); }); AthleteContext._clear(); o.small = AthleteContext.build({ ...Supervisor.spec('gym'), id: 'small', budget: 6000 }, {});
    o.over = sbmOverview(); o.pct = sbmPct(o.over.pct).replace('−', '-'); o.brief = AthleteTree.packet('what about my biceps?', { coach: 'gym', chat: 'facts' }).text; return o; });
  const g = R.gym.text;
  ok(!R.gym.dropped.length && !R.chef.dropped.length && g === R.chef.text, `someone who logs daily: nothing falls out, both coaches read the same ${R.gym.chars} letters (limit ${R.gym.budget})`);
  const P = [['what the app learned', /What the app learned about them/], ['habits', /Training habits/], ['their history', /Timeline \(/], ['earlier chats', /Earlier chats/], ['supplements', /Supplements \(ticked[^\n]*Vitamin D 28\/28[^\n]*Today: taken/], ['the week plan', /Week plan they set: Mon Push A, Wed Pull A, Fri Legs A/], ['sleep in hours', /Sleep \(hours they logged\): last 6\.5 h/], ['the last 7 days of food', /Last 7 days \(7 complete\): average/],
    ['ranks', /Ranks this season/], ['the comeback', /Back from a break: 1[56] days without a workout/], ['rest between sets', /from set to set/], ['effort', /on the Effort slider/], ['what the coach said last', /the coach's last answer began: "Keep the hack squat first for three weeks\."/]];
  P.forEach(([n, r]) => ok(r.test(g), `the coach reads ${n}`));
  ok(g.includes('overall ' + R.pct) && (g.match(/overall [+-]/g) || []).length === 1 && !/vs the 4 weeks before/.test(g) && !/Strength \(estimated 1RM\)/.test(g), `one set of strength numbers, the Progress page's own (${R.pct})`);
  ok(!/told the coaches:/.test(g) && (g.match(/bigger arms/g) || []).length === 1, 'a note is said once, not again in the history'); ok((g.match(/male, 181 cm/g) || []).length === 1, 'body facts once');
  ok(/Biceps, what trains it/.test(R.brief) && !/Strength progress, the one answer/.test(R.brief), 'the Gym Coach adds only the muscle they asked about');
  ok(R.small.chars <= 6000 && /Not all shown here for space[^\n]*\([a-zA-Z]+\)/.test(R.small.text) && /Left shoulder clicks/.test(R.small.text) && /walnuts/.test(R.small.text), `when it does not fit: shortened, and told what is missing and where to look (${R.small.text.split('\n').pop().slice(0, 200)})`);
  ok(R.fridge.chars <= 2000 && /walnuts/.test(R.fridge.text) && /fish/.test(R.fridge.text) && !/shoulder|straps|spotter|81 kg/.test(R.fridge.text), `Kitchen ideas get the food notes (they fell out whole before), nothing about training or injuries (${R.fridge.chars} letters)`);
  // a trip told in a chat with Away Mode off, then on
  const A = await page.evaluate(() => { AthleteMemory.accept([{ kind: 'context', topic: 'all', key: 'trip', days: 20, text: 'Travelling, back on 27 November' }], 'gym', { day: todayKey() }); AthleteContext._clear(); const off = AthleteContext.build(Supervisor.spec('gym'), {}).text; const u = Away.start('travel', addDays(todayKey(), -3)); AthleteContext._clear(); const on = AthleteContext.build(Supervisor.spec('gym'), {}).text; const bk = Away.backOn(); u(); return { off, on, bk, left: Away.now() }; });
  ok(/told a coach about a trip/.test(A.off) && !/told a coach about a trip/.test(g), 'a trip told in a chat counts, even with Away Mode off');
  ok(A.bk === '2026-11-27' && /PAUSED while they are away/.test(A.on) && /no workout planned/.test(A.on) && !/gym day planned/.test(A.on) && !A.left, 'with Away Mode on: no workout today, the week plan is paused, back on 27 November');
  // the cards
  const C = await page.evaluate(() => Object.fromEntries(['effort', 'rest', 'rank', 'sleep', 'supplements', 'comeback'].map(k => { const r = CoachCharts.render({ kind: k }), d = document.createElement('div'); if(r) d.innerHTML = r.html; return [k, r ? { t: r.title, x: d.textContent.replace(/\s+/g, ' ').slice(0, 260), links: d.querySelectorAll('[data-cxprog],[data-cxinfo]').length, gold: d.querySelectorAll('.b-gold').length } : null]; })));
  ok(C.effort && C.rest && C.rest.links >= 4 && C.rank && C.rank.links >= 3 && C.sleep && C.supplements && C.supplements.gold === 1 && C.comeback && C.comeback.links >= 4, 'effort, rest, rank, sleep, supplements (all taken = gold) and comeback cards draw');
  if(SHOT || Object.values(C).includes(null)) console.log(JSON.stringify(C, null, 1));
  ok(await page.evaluate(() => { const S = sessions.splice(0), sl = { ...sleepLog }, su = supps.splice(0); Object.keys(sleepLog).forEach(k => delete sleepLog[k]); const z = ['effort', 'rest', 'rank', 'sleep', 'supplements', 'comeback', 'progress'].every(k => !CoachCharts.render({ kind: k })); AthleteContext._clear(); const tx = [CoachCharts.facts([]), CoachCharts.more()].join(''); sessions.push(...S); supps.push(...su); Object.assign(sleepLog, sl); return z && !tx; }), 'nothing recorded: no card and no made-up fact');
  ok(await page.evaluate(() => { const f = window.tierFor; window.tierFor = () => ({ rerank: true, last: 8, lastLabel: 'Gold III' }); const r = CoachCharts.render({ kind: 'rank' }), m = CoachCharts.more(); window.tierFor = f; return !!r && /Gold III/.test(r.html) && /Ranks from last season/.test(m); }), 'a new season: last season\'s ranks, said as last season\'s');
  ok(await page.evaluate(() => CoachCharts.kinds().length === 43 && CoachCharts.kinds().every(k => Supervisor.protocol('gym', 0, true).includes(`"${k}"`))), 'the coach knows all 43 kinds of card');
  if(SHOT){ await page.evaluate(() => Coach.open('gym')); await page.clock.runFor(800); for(const set of [['progress'], ['effort', 'rest'], ['rank', 'sleep'], ['supplements', 'comeback']]){
    await page.evaluate(k => { const l = $('coachList'); l.innerHTML = k.map(x => { const r = CoachCharts.render({ kind: x, say: 'A short line about what this means for you.' }); return `<div class="cmsg bot"><div class="chartcard"><div class="cchead"><b>${r.title}</b></div>${r.html}</div></div>`; }).join(''); l.scrollTop = 0; }, set); await page.clock.runFor(1500);
    await page.screenshot({ path: path.join(SHOT, 'cards-' + set[0] + (LIGHT ? '-light' : '') + (EL ? '-el' : '') + '.png') }); } }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
