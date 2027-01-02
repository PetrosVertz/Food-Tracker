#!/usr/bin/env node
// Usage Profile (js/athlete/usage.js, owner 31 Dec 2026): pretend people with different ways of recording. How soon a real absence is noticed, how often a normal
// week is mistaken for one; Away Mode by itself after 21 empty days; the streak's 3-week rule; recorded away days count a quarter; comeback weights. Run: node tools/usage-test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0; const check = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if(!c) fails++; };
const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), wd = d => new Date(d + 'T12:00:00Z').getUTCDay();
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const SRC = ['js/away.js', 'js/meal-log.js', 'js/athlete/usage.js', 'js/athlete/state.js', 'js/athlete/thinks.js', 'js/streak.js', 'js/athlete/checkins.js'].map(f => read(f)).join('\n;\n') + '\n;this.X = { Away, UsageProfile, AthleteState, CoachThinks, Streak };';
const START = '2026-10-01';
// who: food / supp / weigh = chance a day; gym = { weekday: chance }. Records run to `last`; the day read is `today`
function make(who, seed){ const R = rng(seed), c = { console, now: START, dayLog: {}, suppLog: {}, weights: {}, sessions: [], days: {}, tpls: [{ id: 'a' }], gymPlan: {}, profile: { sex: 'm' }, lang: 'en', targets: { goal: 'bulk' }, supps: [], ui: { setupDone: true },
    t: (k, p) => k + (p ? JSON.stringify(p) : ''), saveProfile: () => true, renderAll(){}, Store: { onChange(){}, d: {}, load(k, f){ return this.d[k] ? JSON.parse(JSON.stringify(this.d[k])) : f; }, save(k, v){ this.d[k] = JSON.parse(JSON.stringify(v)); return true; } }, planFor: () => ({ type: 'rest' }), dayInfo: () => ({ type: 'rest' }), targetFor: () => ({ k: 2500, p: 150, c: 300, f: 70 }) };
  c.todayKey = () => c.now; c.addDays = add; c.put = (d, w) => { w = w || who; if(R() < (w.food || 0)) c.dayLog[d] = [{ id: 'f' + d, name: 'Food', kcal: 2500, p: 150, c: 300, f: 70, time: '09:00' }, { id: 'g' + d, name: 'Food', kcal: 300, p: 20, time: '20:00' }];
    if(R() < (w.supp || 0)) c.suppLog[d] = { takes: { cr: ['09:00'] } }; if(R() < (w.weigh || 0)) c.weights[d] = 80; if(R() < ((w.gym || {})[wd(d)] || 0)) c.sessions.push({ id: 's' + d, date: d, start: d + 'T18:00:00', planned: [['x', 3]], exercises: [{ exId: 'x', sets: [1, 2, 3].map(() => ({ done: true, w: 50, r: 8 })) }] }); };
  vm.createContext(c); vm.runInContext(SRC, c); return Object.assign(c, c.X); }

const G4 = { 1: .92, 2: .9, 4: .92, 5: .85 }, PEOPLE = {
  'steady, logs everything': { food: .95, supp: .95, gym: G4, weigh: .3 }, 'gym + food': { food: .8, gym: { 1: .85, 3: .85, 5: .8 } }, 'food only, most days': { food: .75 },
  'logs half the time': { food: .5, supp: .5, gym: { 1: .6, 4: .6 } }, 'gym only, 3 days': { gym: { 1: .9, 3: .9, 5: .9 } }, 'gym only, 2 days, ragged': { gym: { 2: .7, 6: .7 } }, 'now and then': { food: .2, gym: { 6: .4 } } };
const LIMIT = { 'steady, logs everything': 3, 'gym + food': 4, 'food only, most days': 5, 'logs half the time': 6, 'gym only, 3 days': 9, 'gym only, 2 days, ragged': 21, 'now and then': 24 };   // 24 = never by the question: Away Mode comes on by itself at 21
let asksHome = 0, daysHome = 0;
for(const [name, who] of Object.entries(PEOPLE)){ let wrong = 0, n = 0, wait = [];
  for(let seed = 1; seed <= 12; seed++){ const A = make(who, seed * 97); let d = START, run = 0; for(let i = 0; i < 90; i++, d = add(d, 1)){ A.now = d; if(i >= 21){ n++; const on = !!A.UsageProfile.unusual(); if(on && !run) wrong++; run = on; } A.put(d); }
    let k = 0; for(; k < 24; k++){ A.now = add(d, k); if(k && A.UsageProfile.unusual()) break; } wait.push(k); }
  wait.sort((a, b) => a - b); const mid = wait[6], per = wrong / (n / 30); asksHome += wrong; daysHome += n;
  check(mid <= LIMIT[name], `${name}: really away is noticed after ${mid} empty days (at most ${LIMIT[name]}; slowest ${wait[11]})`); check(per <= (name === 'now and then' ? .5 : .35), `${name}: at home it asks wrongly ${per.toFixed(2)} times a month`); }
console.log(`      all together: ${(asksHome / (daysHome / 30)).toFixed(2)} wrong questions a month`);

// ---------- not known yet ----------
{ const A = make({ food: 1 }, 1); let d = START; for(let i = 0; i < 4; i++, d = add(d, 1)) A.put(d); A.now = add(d, 6); check(!A.UsageProfile.unusual(), 'a new person: 6 empty days, nothing yet'); A.now = add(d, 7); const u = A.UsageProfile.unusual(); check(u && !u.known && u.days === 7 && A.Away.suspect(), 'a new person: a week with nothing, it asks'); }
{ const A = make({}, 1); A.now = '2026-12-31'; check(!A.UsageProfile.unusual() && A.UsageProfile.silent() === null && !A.Away.auto(), 'nothing ever recorded: no question, no Away Mode'); }

// ---------- the picture ----------
{ const A = make(PEOPLE['steady, logs everything'], 5); let d = START; for(let i = 0; i < 70; i++, d = add(d, 1)) A.put(d); A.now = d; const p = A.UsageProfile.profile();
  check(p.known && p.food.daysPerWeek > 6 && p.food.timesPerDay === 2 && p.food.firstAt === '09:00' && p.food.longestRun >= 10 && p.gym.logsEverySet === true && p.gym.chanceByWeekday.Mon > 70 && p.gym.chanceByWeekday.Sun <= 15, `the picture: food ${p.food.daysPerWeek} days a week, ${p.food.timesPerDay} times a day, longest run ${p.food.longestRun}; every set logged; Mondays ${p.gym.chanceByWeekday.Mon} %, Sundays ${p.gym.chanceByWeekday.Sun} %`);
  const s = JSON.stringify([A.dayLog, A.sessions, A.suppLog, A.profile]); A.UsageProfile.unusual(); A.UsageProfile.profile(); check(s === JSON.stringify([A.dayLog, A.sessions, A.suppLog, A.profile]), 'it only reads'); }

// ---------- 21 empty days ----------
{ const A = make(PEOPLE['steady, logs everything'], 9); let d = START; for(let i = 0; i < 60; i++, d = add(d, 1)) A.put(d); d = add(Object.keys(A.dayLog).sort().pop(), 3); A.dayLog[add(d, -1)] = [{ id: 'l', kcal: 900, p: 40, time: '10:00' }];   // food logged after the last workout: a real day
  A.now = add(d, 20); check(!A.Away.auto(), '20 empty days: not by itself yet'); A.now = add(d, 21); const a = A.Away.auto(); check(a && a.from === d && A.Away.now().why === 'break' && A.Away.isOff(d) && !A.Away.isOff(add(d, -1)), '21 empty days: Away Mode comes on, from the first empty day (not from the last workout)');
  a.undo(); check(!A.Away.now() && !A.Away.auto(), 'Undo: off again, and it does not come back for the same days');
  A.profile.checkins = null; A.Away.auto(); A.now = add(d, 22); check(!A.Away.home(), 'still nothing: no question'); A.dayLog[A.now] = [{ id: 'n', kcal: 500, p: 20, time: '10:00' }]; const h = A.Away.home(); check(h && h.any && h.last === add(A.now, -1), 'the first thing logged again: "Are you back?"');
  A.Away.answer('stop', { last: h.last }); check(!A.Away.now() && A.Away.list()[0].to === add(A.now, -1), "I'm Back ends it the day before"); }

// ---------- streak ----------
{ const E = make({}, 1).Streak, none = new Set(), rec = { v: 1, rules: 3, since: '2026-11-02', epoch: '2026-11-02', base: 10, best: 10, plan: [['', 3]], tg: {}, rs: [], sh: { n0: 4, seal: '', ev: {} } }, away = d => d >= '2026-11-02';
  let v = E.compute(none, rec, '2026-11-24', away, []); check(v.total === 10, 'streak: away but logging food for 3 weeks: protected');
  v = E.compute(none, rec, '2026-11-24', away, ['2026-11-22']); check(v.total === 0 && v.best === 10 && E.notices(v).some(x => x.kind === 'gone' && x.n === 10 && x.best === 10), 'streak: 3 weeks with nothing at all: 0, even in Away Mode; the best stays; said once');
  v = E.compute(new Set(['2026-11-24', '2026-11-25', '2026-11-27']), rec, '2026-11-28', away, ['2026-11-23']); check(v.total === 3, 'streak: workouts after it start a new one'); }
{ const A = make({ food: 1 }, 1); let d = START; for(let i = 0; i < 10; i++, d = add(d, 1)) A.put(d); A.now = add(d, 30); check(JSON.stringify(A.UsageProfile.goneDays(START)) === JSON.stringify([add(d, 20)]), 'the day the 3 weeks are full: once per silence'); }

// ---------- a quarter ----------
{ const mk = () => { const A = make({ food: 1, gym: { 1: 1, 3: 1, 5: 1 } }, 3); let d = START; for(let i = 0; i < 70; i++, d = add(d, 1)) A.put(d); for(let i = 0; i < 12; i++, d = add(d, 1)){ A.dayLog[d] = [{ id: 'z' + d, kcal: 2000, p: 60, time: '09:00' }, { id: 'y' + d, kcal: 800, p: 30, time: '21:00' }]; } A.now = d; return A; };
  const prot = A => { const m = /"a":(\d+),"b":(\d+)/.exec((A.CoachThinks.lines().find(l => l.key === 'protein') || {}).text || ''); return m ? m[1] / m[2] : null; };
  const H = mk(), W = mk(); W.Away.start('travel', add(W.now, -12)); const h = prot(H), w = prot(W); check(h < .3 && w > .75 && w < 1, `12 days of low-protein food: at home ${Math.round(h * 100)} % of days on target, away ${Math.round(w * 100)} % (counts a little)`);
  const Q = mk(); Q.dayLog = Object.fromEntries(Object.entries(Q.dayLog).filter(([d]) => d < add(Q.now, -12))); Q.Away.start('travel', add(Q.now, -12)); check(prot(Q) === 1, 'the same trip with nothing logged: no effect at all');
  const r = A => A.AthleteState.habits().real; for(let i = 1; i <= 12; i += 6) W.sessions.push({ id: 'h' + i, date: add(W.now, -i), start: add(W.now, -i) + 'T10:00:00', exercises: [{ exId: 'x', sets: [{ done: true, w: 20, r: 10 }] }] }); check(Math.abs(r(W) - r(Q)) <= .2 && r(H) < r(W), `training days a week: nothing logged away ${r(Q)}, two hotel workouts ${r(W)}, the same at home ${r(H)}`); }

// ---------- back after a break: the weights ----------
{ const g = read('js/gym.js'), c = {}; vm.createContext(c); vm.runInContext(g.match(/const CB_PTS[\s\S]*?\nfunction cbBase[\s\S]*?\/ 100; }/)[0] + ';this.f = cbBase;', c); const v = [14, 21, 31, 42, 63, 84, 200].map(n => Math.round(c.f(n) * 100)); check(v.join() === '95,90,85,80,75,70,70', `comeback weights after 14, 21, 31, 42, 63, 84, 200 days: ${v.join(', ')} %`);
  let ok = true; for(let i = 14; i < 120; i++) if(c.f(i + 1) > c.f(i)) ok = false; check(ok, 'a longer break never means a heavier start'); }
{ const g = read('js/gym.js'), take = (a, b) => { const i = g.indexOf(a), j = g.indexOf(b, i); if(i < 0 || j < 0) throw new Error('usage-test: not found ' + a); return g.slice(i, j); }, c = { sessions: [], active: null, comeback: null, away: [], isCardio: id => id === 'run', addDays: add, todayKey: () => '2026-12-31' };
  c.Away = { list: () => c.away }; c.at = 0; c.Date = class extends Date { constructor(...a){ a.length ? super(...a) : super(c.at); } static now(){ return c.at; } }; vm.createContext(c);
  vm.runInContext(take('const CB_DAYS', '\n\n') + '\n' + take('const CB_PTS', '// Gym Coach intelligence') + '\n' + take('function cbPlan', 'function startSession') + ';this.F = { f: comebackFactor, easy: cbEasy, plan: cbPlan };', c);
  const T0 = Date.parse('2027-01-04T18:00:00Z'), D = n => new Date(T0 + n * 864e5).toISOString(), did = (n, id) => c.sessions.push({ start: D(n), exercises: [{ exId: id, sets: [{ done: true }] }] }), pc = (n, id) => { c.at = T0 + n * 864e5; return Math.round(c.F.f(id) * 100); };
  c.comeback = { at: D(0), base: .7, gap: 90, ref: { bench: 80, squat: 120 } }; did(0, 'bench');
  check(pc(2, 'bench') === 73 && pc(2, 'squat') === 70, 'comeback: the bench goes up after a bench day, the squat waits for its own'); did(2, 'bench'); did(4, 'bench'); did(6, 'bench'); did(8, 'bench'); did(10, 'bench'); did(12, 'bench');
  check(pc(7, 'bench') === 80 && pc(14, 'bench') === 90 && pc(21, 'bench') === 100, 'trained every other day after 12+ weeks off: 80, 90, 100 % after 1, 2, 3 weeks, never faster'); check(pc(20, 'squat') === 70 && pc(43, 'squat') === 100, 'an exercise not done yet still starts light, for six weeks'); check(pc(3, 'curl') === 100, 'an exercise first done after the break has nothing to build back');
  c.comeback = { at: D(0), base: .95, gap: 14, ref: { bench: 80 } }; c.sessions = []; did(0, 'bench'); check(pc(4, 'bench') === 100, 'two weeks off: normal again from the second time'); 
  const P = c.F.plan; check(P(6) === null && P(10) === null && P(14).base === .95 && P(30).base === .86, 'no comeback under 14 days off in good health');
  c.away = [{ why: 'sick', from: '2026-12-22', to: '2026-12-28' }]; check(P(6) === null && P(10).base === .95 && P(10).easy && P(14).base === .9 && P(30).base === .81, 'sick: 5 % lighter, and already after a week off'); c.away = [{ why: 'sick', from: '2026-11-01', to: '2026-11-08' }]; check(P(10) === null, 'an older sickness does not count');
  c.comeback = { at: D(0), base: .95, gap: 10, sick: 1, ref: {} }; c.at = T0 + 3 * 864e5; const e1 = c.F.easy(); c.at = T0 + 5 * 864e5; check(e1 && !c.F.easy(), 'sick: fewer sets for the first four days'); }
console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
