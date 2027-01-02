#!/usr/bin/env node
// Away Mode (js/away.js, owner 22 Dec 2026): when the Gym Coach asks, what away days leave alone, how it ends. Run: node tools/away-test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0; const check = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if(!c) fails++; };
const TODAY = '2026-12-22';   // a Tuesday
const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), wd = d => new Date(d + 'T12:00:00Z').getUTCDay(), back = n => add(TODAY, -n);
const RealDate = Date; class FD extends RealDate { constructor(...a){ if(a.length) super(...a); else super(TODAY + 'T12:00:00'); } static now(){ return new RealDate(TODAY + 'T12:00:00').getTime(); } }
const SUPP = read('js/supplements.js').split('\n').filter(l => /^const (suppDueOn|suppBorn|suppAway) =/.test(l)).join('\n') + '\n' + read('js/supplements.js').match(/function suppWeek[\s\S]*?return n; \}/)[0];

// 60 days of a steady routine (gym Mon Wed Fri Sun, one supplement a day, food), then `gone` days with nothing. o changes a part.
function app(gone, o){ o = o || {};
  const c = { console, Date: FD, todayKey: () => TODAY, addDays: add, t: (k, p) => k + (p ? JSON.stringify(p) : ''), lang: 'en', profile: { sex: 'm' }, days: {}, weights: {}, sessions: [], tpls: [{ id: 'a', exercises: [] }], dayLog: {}, suppLog: {},
    supps: [{ id: 'cr', name: 'Creatine', qid: 'creatine', often: 'daily', createdAt: '2026-01-01T10:00:00Z' }], gymPlan: { 0: { tpl: 'a' }, 1: { tpl: 'a' }, 3: { tpl: 'a' }, 5: { tpl: 'a' } },
    targets: { goal: 'bulk', gym: { k: 2500, p: 150, c: 300, f: 70 }, rest: { k: 2500, p: 150, c: 300, f: 70 } }, saveProfile: () => true, renderAll(){}, Store: { onChange(){}, load: (k, f) => f, save: () => true } };
  c.planFor = d => { const p = c.gymPlan[wd(d)]; return p && p.tpl !== 'rest' ? { type: 'gym', tpl: p.tpl } : { type: 'rest' }; }; c.dayInfo = d => c.days[d] || c.planFor(d); c.targetFor = d => c.targets.gym; c.takesOf = (d, id) => ((c.suppLog[d] || {}).takes || {})[id] || [];
  for(let i = 1; i <= 60; i++){ const d = back(i), g = i <= gone; c.weights[d] = 80;
    if(c.gymPlan[wd(d)] && (!g || (o.keep || '').includes('gym'))) c.sessions.push({ id: 's' + i, date: d, start: d + 'T18:00:00', exercises: [{ exId: 'x', sets: [{ done: true, w: 50, r: 8 }] }] });
    if(!g || (o.keep || '').includes('supp')) c.suppLog[d] = { takes: { cr: ['09:00'] } };
    if(!g || (o.keep || '').includes('food')) c.dayLog[d] = [{ id: 'f' + i, name: 'Food', kcal: 2500, p: 150, c: 300, f: 70, time: '20:00' }]; }
  if(o.setup) o.setup(c); vm.createContext(c);
  vm.runInContext(SUPP + '\n' + ['js/away.js', 'js/meal-log.js', 'js/athlete/usage.js', 'js/data/supplements.js', 'js/supp-advice.js', 'js/athlete/state.js', 'js/athlete/thinks.js', 'js/athlete/checkins.js'].map(read).join('\n;\n') + '\n;this.X = { Away, AthleteState, CoachThinks, AthleteCheckins, SuppAdvice, suppWeek, suppStreak, UsageProfile };', c);
  return Object.assign(c.X, { c }); }

// ---------- when it asks ----------
let A = app(3), s = A.Away.suspect();
check(s && s.from === back(3) && s.days === 3 && s.quiet.length >= 2, `3 days with everything quiet: it asks, from the first broken day (${JSON.stringify(s)})`);
let ci = A.AthleteCheckins.next('gym'); check(ci && ci.key === 'away:' + back(3) && ci.alert && ci.now && ci.away.from === back(3), 'the Gym Coach has the card at once, with the "!"');
check(!app(0).Away.suspect() && !app(1).Away.suspect(), 'a steady routine or one bad day: nothing');
A = app(3, { keep: 'food' }); check(A.Away.suspect(), 'gym and supplements missed while food is still logged (the owner\'s own trip): it asks');
check(!app(3, { keep: 'supp food' }).Away.suspect(), 'only the gym missed, the rest kept: nothing');
check(!app(3, { setup: c => { c.supps = []; c.dayLog = {}; c.sessions = c.sessions.filter((x, i) => i % 3 === 0); } }).Away.suspect(), 'someone who never kept the routine is not asked');
check(app(4, { setup: c => { c.supps = []; c.dayLog = {}; } }).Away.suspect(), 'gym is the only thing they use: two planned workouts missed in a row is enough');
check(!app(3, { setup: c => { c.sessions.push({ id: 't', date: TODAY, start: TODAY + 'T09:00:00', exercises: [] }); } }).Away.suspect(), 'already trained today: nothing');
check(!app(40).Away.suspect(), 'weeks of silence: that is the new normal, not asked');
// owner, 31 Dec 2026: "the coaches never asked me if I am away these past 10 days"
const thin = (g, f, sp) => c => { c.sessions = c.sessions.filter((x, i) => g === 5 ? !(i % 2) : i % 10 < g); const cut = (o, n) => Object.keys(o).forEach((d, i) => { if(n === 5 ? i % 2 : i % 10 >= n) delete o[d]; }); cut(c.dayLog, f); cut(c.suppLog, sp); c.weights = {}; };
for(const n of [5, 10, 14, 18, 20]){ check((app(n, { setup: thin(7, 7, 7) }).Away.suspect() || {}).from === back(n), `${n} silent days after a routine kept 7 times in 10: it asks, from the first one`);
  const x = app(n, { setup: thin(5, 5, 5) }).Away.suspect(); check(x && x.days >= n, `${n} silent days, a routine kept only half the time: it asks too`); }
{ const c = c => { c.supps = []; c.suppLog = {}; c.dayLog = {}; c.weights = {}; c.gymPlan = {}; c.sessions = c.sessions.filter(x => [1, 5].includes(wd(x.date))); }; check(!app(3, { setup: c }).Away.suspect(), 'only two workouts a week and nothing else: a usual gap is not asked about'); }
{ const X = app(10, { setup: thin(5, 5, 5) }); X.Away.answer('break'); X.AthleteCheckins.dismiss('away:' + X.Away.suspect().from, true); const q = X.AthleteCheckins.next('gym'); check(!q || !/^away:/.test(q.key), 'Just A Break after silence: not asked again'); }
A = app(3); const r0 = A.Away.answer('break'); check(r0 && A.AthleteCheckins.next('gym') && !/^away/.test(A.AthleteCheckins.next('gym').key) || !A.AthleteCheckins.next('gym'), 'Just A Break: not asked again for the same days'); check(!A.Away.now(), '… and nothing is paused');

// ---------- what a trip leaves alone ----------
const B0 = app(0), G = app(10), W = app(10); W.Away.start('travel', back(10));
const real = X => X.AthleteState.habits().real, line = (X, k) => (X.CoachThinks.lines().find(l => l.key === k) || {}).text;
check(real(G) < real(B0) - .3 && Math.abs(real(W) - real(B0)) <= .2, `training days a week: at home ${real(B0)}, 10 days gone ${real(G)}, the same with Away Mode ${real(W)}`);
check(line(W, 'when') === line(B0, 'when'), 'usual training days unchanged');
check(line(W, 'protein') === line(B0, 'protein') && line(B0, 'protein'), 'protein habit unchanged');
const m0 = B0.AthleteState.maintenance(), m1 = W.AthleteState.maintenance(); check(m0 && m1 && m0.kcal === m1.kcal, `maintenance unchanged (${m0 && m0.kcal} / ${m1 && m1.kcal})`);
const H = app(10, { setup: c => { for(let i = 1; i <= 10; i++) c.weights[back(i)] = 82; } }); H.Away.start('travel', back(10)); check(H.AthleteState.maintenance().kcal === m0.kcal, 'weight gained on the trip does not move the maintenance');
check(Math.abs(W.CoachThinks.meter().pct - B0.CoachThinks.meter().pct) <= 1, 'How Well I Know You does not drop');
const adv = X => X.SuppAdvice.review().flags.map(f => f.code); check(adv(G).includes('not_steady') && !adv(W).includes('not_steady') && adv(W).includes('steady'), 'supplements: no "not steady" for the days away');
check(!W.suppWeek(W.c.supps[0], TODAY).includes('n') && G.suppWeek(G.c.supps[0], TODAY).includes('n'), 'supplement bars: grey instead of red'); check(W.suppStreak(W.c.supps[0], TODAY) >= 40 && G.suppStreak(G.c.supps[0], TODAY) === 0, 'the supplement run goes on over the trip');
check(!W.AthleteCheckins.next('gym') || !/^(legs|away)/.test(W.AthleteCheckins.next('gym').key), 'no nudges and no second question while away');
check(W.c.sessions.length === G.c.sessions.length && /travelling since/.test(W.Away.aiLine()), 'nothing logged is touched; the coaches are told');

// ---------- start, stop, undo, the end ----------
A = app(3); let u = A.Away.start('sick', back(3)); check(A.Away.now().why === 'sick' && A.Away.isOff(TODAY) && !A.Away.isOff(back(4)) && !A.Away.isOff(add(TODAY, 1)), 'pause covers the first day up to today'); u(); check(!A.Away.now() && A.c.profile.away === undefined, 'Undo takes it back completely');
check(!A.Away.start('travel', add(TODAY, 1)) && !A.Away.start('travel', back(2), back(5)) && !A.Away.start('x', back(1)), 'impossible dates are refused');
A.Away.start('travel', back(9), back(7)); A.Away.start('travel', back(8), back(5)); check(A.Away.list().length === 1 && A.Away.list()[0].from === back(9) && A.Away.list()[0].to === back(5), 'overlapping trips become one');
A.Away.start('travel', back(1)); A.Away.stop(); check(!A.Away.now() && A.Away.list().length === 2 && A.Away.list()[1].to === back(1), "I'm Back: ends yesterday");
A = app(5, { setup: c => { const d = back(2); c.suppLog[d] = { takes: { cr: ['09:00'] } }; c.dayLog[d] = [{ id: 'z', kcal: 2500, p: 150, time: '20:00' }]; c.sessions.push({ id: 'z', date: d, start: d + 'T18:00:00', exercises: [] }); } });
A.Away.start('travel', back(5)); check(!A.Away.home() && A.Away.now(), 'a normal day from BEFORE it was turned on never counts (owner, 31 Dec 2026: it turned itself off at every opening)');
A.c.profile.away[0].ok = back(5); let e = A.Away.home(); check(e && e.last === back(3) && A.Away.now(), 'a full normal day after it: the coach asks, Away Mode stays on by itself');
ci = A.AthleteCheckins.next('gym'); check(ci && ci.away.rev && ci.away.last === back(3), '… with a card in his chat');
const un = A.Away.answer('stop', { last: e.last }).undo; check(!A.Away.now() && A.Away.list()[0].to === back(3), "I'm Back ends it before that normal day"); un(); check(A.Away.now(), 'Undo brings it back'); A.Away.still(); check(!A.Away.home() && A.Away.now(), 'Still Away: not asked again for that day');
A = app(5, { setup: c => { const d = back(2); c.sessions.push({ id: 'h', date: d, start: d + 'T18:00:00', exercises: [] }); } }); A.Away.start('travel', back(5)); A.c.profile.away[0].ok = back(5); check(!A.Away.home() && A.Away.now(), 'a hotel workout alone: not asked');
A = app(16); A.Away.start('travel', back(16)); check(!A.Away.review(), 'just confirmed: not asked'); A.c.profile.away[0].ok = back(14); ci = A.AthleteCheckins.next('gym'); check(ci && ci.away.rev, 'after 14 days the coach asks if they are still away'); A.Away.still(); check(!A.Away.review() && A.Away.now(), 'Still Away: quiet for 14 more days');
// ---------- the coach knows it without being asked (owner, 1 Jan 2027) ----------
{ const on = (notes, why) => { const x = app(3); x.Away.start(why || 'travel', back(3)); x.c.AthleteMemory = { list: () => notes.map(n => typeof n === 'string' ? { kind: 'context', text: n, day: back(2), at: Date.parse(back(2) + 'T12:00:00') } : n) }; return x.Away; };
  const B = n => on([n]).backOn();
  check(B('Away since 20 December, back on 7 January') === '2027-01-07' && B('Travelling from Dec 19 to Jan 7th') === '2027-01-07' && B('on a trip until 2026-12-28') === '2026-12-28' && B('Λείπει σε ταξίδι, γυρνάει στις 7 Ιανουαρίου') === '2027-01-07', 'the day they are back is read from what they told a coach, over New Year too, English and Greek');
  check(B('Likes training on 7 January roads') === null && B('back on 10 December from a trip') === null && on([{ kind: 'injury', text: 'lower back pain until 3 January', day: back(1) }]).backOn() === null, 'no trip words, a day already gone, an injury note about their back: no date');
  const a = on(['Trip, back on 7 January']), l = a.aiLine(); check(/back on 2027-01-07/.test(l) && /WEEK PLAN DOES NOT APPLY/.test(l) && /do not wait to be asked/.test(l), 'the coaches: away, when back, no planned sessions, say it first');
  check(/coachGymAway/.test(a.hello()) && /coachAwayBack/.test(a.hello()) && on([], 'sick').hello() === 'coachGymSick' && app(3).Away.hello() === '', 'the Gym Coach opens with it; at home the usual opening');
  const br = app(3); br.c.profile.away = [{ from: back(3), to: null, why: 'break' }]; check(br.Away.hello() === '' && !br.Away.paused() && !/WEEK PLAN/.test(br.Away.aiLine()) && a.paused(), 'a break from the app is not a trip: the plan still stands'); }
console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
