#!/usr/bin/env node
// Consistency Streak + Streak Shields (owner ruleset + approved mock-up, 20 Dec 2026; replaces the Patch 27 Streak Freeze) in js/streak.js,
// and Stats pins + 24-hour rotation (js/profile.js). Runs offline in Node (no browser). Run:  node tools/streak-test.js      Exit code 1 = a rule broke.
// Calendar used below (2026): Mondays are 2 Nov, 9 Nov, 16 Nov, 23 Nov, 30 Nov, 7 Dec … 28 Dec; 4 Jan 2027 is a Monday.

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0, passes = 0;
const check = (cond, msg) => { if (cond) { passes++; console.log('ok    ' + msg); } else { fails++; console.log('FAIL  ' + msg); } };
const J = JSON.stringify;

// the pure engine (no app globals)
const E = (() => { const c = { console }; vm.createContext(c); vm.runInContext(read('js/streak.js') + '\n;this.__S = Streak;', c); return c.__S; })();
const days = (...list) => new Set(list.flat());
const range = (from, n) => Array.from({ length: n }, (_, i) => E.add(from, i));
const rec = (o = {}) => Object.assign({ v: 1, rules: 3, since: '2026-11-02', epoch: '2026-11-02', base: 0, best: 0, plan: [['', 3]], tg: {}, rs: [], sh: { n0: 0, seal: '', ev: {} } }, o);
const sh = (n0, o = {}) => ({ sh: Object.assign({ n0, seal: '', ev: {} }, o) });
const run = (d, r, today) => E.compute(d, rec(r), today);
const kinds = v => v.shields.log.map(x => x.kind + '@' + x.at).join(',');
// ---------- rule 2: each workout day adds +1 at once, up to the plan ----------
{
  let v = run(days('2026-11-02'), {}, '2026-11-02');
  check(v.total === 1 && v.state === 'on', 'first workout of the week: streak 1 at once');
  v = run(days('2026-11-02', '2026-11-03'), {}, '2026-11-04');
  check(v.total === 2 && v.state === 'on' && v.week.need === 1, 'second workout: streak 2, one more needed');
  v = run(days('2026-11-02', '2026-11-03', '2026-11-04'), {}, '2026-11-04');
  check(v.total === 3 && v.state === 'met', 'third workout: 3, plan met');
  v = run(days(range('2026-11-02', 4)), {}, '2026-11-05');
  check(v.total === 3 && v.week.done === 4, 'a 4th workout above a plan of 3 (Shields not full): streak stays 3, it goes towards a Shield');
  const ses = [{ date: '2026-11-03', exercises: [] }, { date: '2026-11-03', exercises: [] }, { date: '2026-11-05', exercises: [] }, { date: '2026-11-06' }, { date: 'bad', exercises: [] }];
  check(E.qualDays(ses).size === 2, 'two workouts on one day = one day; a record without exercises or a bad date never counts');
  v = run(days(range('2026-11-02', 3), range('2026-11-09', 3), range('2026-11-16', 3)), {}, '2026-11-23');
  check(J(v.weeks.slice(0, 3).map(w => w.after)) === '[3,6,9]' && v.total === 9, 'plans met three weeks running: 3, 6, 9');
  v = run(days(range('2026-11-02', 3)), { best: 40 }, '2026-11-23');
  check(v.best === 40 && v.total === 0, 'the longest streak is kept when the streak resets');
  v = run(days(range('2026-11-02', 3), range('2026-11-09', 2)), {}, '2026-11-11');
  check(v.best === 5 && v.total === 5, 'the longest follows the live count');
  v = run(days(range('2026-11-02', 7)), { plan: [['', 7]] }, '2026-11-09');
  check(v.weeks[0].t === 5 && v.last.o === 'ok' && v.total === 5, 'a planner with 7 Gym Days counts as a plan of 5');
}

// ---------- rule 3: Sunday — plan met keeps the points; missed takes them back and uses Shields (1 or 2); not enough → 0 ----------
{
  let v = run(days('2026-11-03', '2026-11-05'), { base: 10, ...sh(1) }, '2026-11-09');
  check(v.last.o === 'saved' && v.last.used === 1 && v.total === 10 && v.shields.n === 0 && kinds(v) === 'u@1', 'two of three, 1 Shield: used, the week\'s points taken back (10, not 12)');
  check(v.frozen && v.state === 'on', 'the week after a save: the flame is frozen until the plan is met');
  v = run(days('2026-11-03', '2026-11-05', range('2026-11-09', 3)), { base: 10, ...sh(1) }, '2026-11-11');
  check(!v.frozen && v.total === 13 && v.state === 'met', 'plan met again: no longer frozen, the streak grows from the saved value (13)');
  v = run(days(), { base: 10, ...sh(2) }, '2026-11-09');
  check(v.last.o === 'saved' && v.last.used === 2 && v.total === 10 && v.shields.n === 0, 'a week with no workout costs 2 Shields');
  v = run(days(), { base: 10, ...sh(1) }, '2026-11-09');
  check(v.last.o === 'fail' && v.total === 0 && v.shields.n === 1, 'no workout and only 1 Shield: the streak goes to 0, the Shield is kept');
  v = run(days('2026-11-03'), { base: 10, ...sh(0) }, '2026-11-09');
  check(v.last.o === 'fail' && v.total === 0, 'missed with no Shields: reset to 0');
  v = run(days('2026-11-03'), { base: 0, ...sh(2) }, '2026-11-09');
  check(v.last.o === 'fail' && v.shields.n === 2 && !v.shields.log.length, 'a streak that was 0 before the week: nothing to protect, no Shield spent');
  v = run(days('2026-11-03', '2026-11-05', '2026-11-10', '2026-11-12'), { base: 10, ...sh(1) }, '2026-11-16');
  check(J(v.weeks.slice(0, 2).map(w => w.o)) === '["saved","fail"]' && v.total === 0, 'missed again with no Shield left: reset');
  v = run(days(), { base: 10, ...sh(4) }, '2026-11-16');
  check(J(v.weeks.slice(0, 2).map(w => w.o)) === '["saved","saved"]' && v.total === 10 && v.shields.n === 0, 'two empty weeks with 4 Shields: 2 + 2 used, streak held at 10');
}

// ---------- this week's state (shown in the window and the coach summary) ----------
{
  let v = run(days('2026-11-02'), { base: 4, ...sh(1) }, '2026-11-07');
  check(v.state === 'last' && v.total === 5, 'Saturday, 1 of 3, not trained today: today still counts, last chance');
  v = run(days('2026-11-02'), { base: 4, ...sh(1) }, '2026-11-08');
  check(v.state === 'saver' && v.week.cost === 1 && v.total === 5 && v.shields.n === 1, 'Sunday, out of reach, 1 Shield: it will save the week (nothing used before Sunday ends)');
  v = run(days(), { base: 4, ...sh(1) }, '2026-11-08');
  check(v.state === 'reset' && v.week.cost === 2, 'no workout, 1 Shield, out of reach: the streak will reset');
  v = run(days('2026-11-02'), { base: 0 }, '2026-11-08');
  check(v.state === 'missed', 'out of reach with nothing carried in: missed');
  v = run(days(), { base: 6, ...sh(0) }, '2026-11-04');
  check(v.week.need === 3 && v.week.open === 5 && v.week.cost === 2 && v.state === 'on', 'Wednesday, nothing yet: 3 needed, 5 days left, would cost 2');
}

// ---------- rules 4–6: earning Shields, the cap, the full-Shield bonus, the maximized week ----------
{
  let v = run(days(range('2026-11-02', 5)), {}, '2026-11-09');
  check(v.shields.n === 1 && kinds(v) === 'e@2026-11-06' && v.weeks[0].earned === '2026-11-06', '5 workouts: 1 Shield earned on the 5th day');
  v = run(days(range('2026-11-02', 5)), {}, '2026-11-06');
  check(v.week.maxed && v.week.earned === '2026-11-06' && v.shields.n === 1 && v.total === 3, 'this week: maximized, the Shield is there at once, streak 3 (the plan)');
  v = run(days(range('2026-11-02', 7)), {}, '2026-11-09');
  check(v.shields.n === 1 && v.total === 3, '6th and 7th workouts add nothing');
  v = run(days(range('2026-11-02', 5)), sh(3), '2026-11-09');
  check(v.shields.n === 4, '3 held + 5 workouts: 4');
  v = run(days(range('2026-11-02', 5)), sh(4), '2026-11-09');
  check(v.shields.n === 4 && !v.shields.log.length && v.total === 5, '4 of 4 at the start: no Shield, every workout above the plan adds to the streak (5)');
  v = run(days(range('2026-11-02', 4)), sh(4), '2026-11-05');
  check(v.total === 4 && v.week.full && v.week.bonus === 1, 'full Shields, 4th workout: +1 (streak 4)');
  v = run(days(range('2026-11-02', 7)), sh(4), '2026-11-09');
  check(v.total === 5, 'full Shields: the bonus stops at 5 workouts (a 7-day week is still 5)');
  v = run(days(range('2026-11-02', 5), range('2026-11-09', 4)), sh(3), '2026-11-12');
  check(v.week.full && v.total === 7, 'the week after reaching 4: extras count for the streak (3 + 4)');
  v = run(days(range('2026-11-02', 4), '2026-11-05'), {}, '2026-11-09');
  check(v.shields.n === 0, 'workouts on four days do not reach the 5-day mark');
  const many = []; for (let w = '2026-11-02'; w < '2027-03-01'; w = E.add(w, 7)) many.push(...range(w, 3));
  v = run(days(many), sh(2), '2027-03-01');
  check(v.shields.n === 4 && kinds(v) === 'e@2026-11-18,e@2026-12-09', 'a 3-day plan kept from 2 Shields: one more every 3 weeks, up to 4, and they never expire');
}

// ---------- owner decision J (22 Dec 2026, Engines 1.0 fix 20): your own plan kept 3 weeks in a row earns 1 Shield too ----------
{ const wk = (w, n) => range(w, n), W = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'];
  let v = run(days(wk(W[0], 3), wk(W[1], 3), wk(W[2], 2)), {}, '2026-11-17'); check(v.shields.n === 0 && v.week.run === 2, 'two weeks kept, the third not yet: no Shield, 2 of 3');
  v = run(days(wk(W[0], 3), wk(W[1], 3), wk(W[2], 3)), {}, '2026-11-18'); check(v.shields.n === 1 && v.week.earned === '2026-11-18' && v.week.byPlan && kinds(v) === 'e@2026-11-18', 'the third week kept: 1 Shield on the day the plan is met');
  check(E.notices(v).some(x => x.kind === 'earned' && x.by === 'plan'), 'and its own message');
  v = run(days(wk(W[0], 3), wk(W[1], 3), wk(W[2], 5)), {}, '2026-11-23'); check(v.shields.n === 1, 'the same week also reaches 5 days: still one Shield a week');
  v = run(days(wk(W[0], 3), wk(W[1], 3), wk(W[2], 3), wk(W[3], 3), wk(W[4], 3)), {}, '2026-12-04'); check(v.shields.n === 1 && v.week.run === 1 && v.week.done === 3, 'the count starts again after a Shield (weeks 4 and 5 = 2 of 3)');
  v = run(days(wk(W[0], 3), wk(W[1], 5), wk(W[2], 3)), {}, '2026-11-18'); check(v.shields.n === 1 && kinds(v) === 'e@2026-11-13', 'a Shield from 5 days starts the count again too');
  v = run(days(wk(W[0], 3), wk(W[1], 2), wk(W[2], 3), wk(W[3], 3)), {}, '2026-11-25'); check(v.shields.n === 0 && v.week.run === 1, 'a missed week starts the count again');
  v = run(days(wk(W[0], 3), wk(W[1], 3), wk(W[2], 3)), sh(4), '2026-11-18'); check(v.shields.n === 4 && !v.shields.log.length && v.total === 9, 'with 4 held: nothing to earn, the streak grows as before');
  v = run(days(wk(W[0], 4), wk(W[1], 4), wk(W[2], 4)), { plan: [['', 4]] }, '2026-11-19'); check(v.shields.n === 1 && v.week.earned === '2026-11-19', 'any own plan under 5 days: a 4-day plan too');
  v = run(days(wk(W[0], 3), wk(W[1], 3), wk(W[2], 3)), sh(0, { seal: '2026-11-16' }), '2026-11-24'); check(v.shields.n === 0, 'a finished week already closed never earns one afterwards (an edit or import cannot mint a Shield)');
  const a = run(days(wk(W[0], 3), wk(W[1], 3), wk(W[2], 3)), {}, '2026-11-24'), ev = {}; a.shields.log.forEach(x => { (ev[x.w] = ev[x.w] || {})[x.kind] = x.at; });
  const b = run(days(wk(W[0], 3), wk(W[1], 3), wk(W[2], 3)), sh(0, { seal: '2026-11-16', ev }), '2026-11-24'); check(J(a.weeks) === J(b.weeks) && b.shields.n === 1 && b.week.run === 0, 'replayed from the written ledger: the same answer'); }

// ---------- an all-rest planner turns streaks off and resets them at once ----------
{
  let v = run(days(range('2026-11-02', 3), '2026-11-09', '2026-11-10'), { plan: [['', 3], ['2026-11-11', 0]], rs: ['2026-11-11'], base: 8, ...sh(2) }, '2026-11-11');
  check(v.state === 'off' && !v.on && v.total === 0 && v.shields.n === 2 && v.best === 11, 'switched to all-rest midweek: 0 now, off, Shields and the longest kept');
  v = run(days(range('2026-11-16', 5)), { plan: [['', 3], ['2026-11-11', 0]], rs: ['2026-11-11'], base: 8 }, '2026-11-23');
  check(v.total === 0 && v.shields.n === 0 && v.weeks[2].o === 'off', 'while off: workouts add nothing and earn no Shield');
  v = run(days('2026-11-03', '2026-11-05', range('2026-11-10', 3)), { plan: [['', 0], ['2026-11-04', 3]], rs: ['2026-11-02'], base: 5 }, '2026-11-16');
  check(v.weeks[0].o === 'off' && v.weeks[1].o === 'ok' && v.total === 3, 'back on: counts again from the next Monday, from zero');
  v = run(days('2026-11-03', range('2026-11-09', 3)), { plan: [['', 3], ['2026-11-04', 0], ['2026-11-04', 3]], rs: ['2026-11-04'], base: 6 }, '2026-11-16');
  check(v.weeks[0].o === 'off' && v.total === 3, 'all-rest and back the same day: the reset stays');
}

// ---------- the Shield ledger: once written, never changes ----------
{
  let v = run(days('2026-11-03', '2026-11-05', '2026-11-07'), sh(1, { seal: '2026-11-02', ev: { '2026-11-02': { u: 1 } } }), '2026-11-09');
  check(v.last.o === 'ok' && v.shields.n === 0 && v.shields.conflicts[0].why === 'notNeeded', 'a workout added to a saved week: kept, the used Shield is NOT handed back (flagged)');
  v = run(days('2026-11-03'), { base: 5, ...sh(1, { seal: '2026-11-02' }) }, '2026-11-09');
  check(v.last.o === 'fail' && v.shields.n === 1, 'a sealed week re-judged after an edit: reset, but no Shield spent after the fact');
  v = run(days('2026-11-03'), sh(0, { seal: '2026-11-02', ev: { '2026-11-02': { e: '2026-11-06' } } }), '2026-11-09');
  check(v.shields.n === 1, 'an earned Shield stays earned if an edit removes days');
  v = run(days(range('2026-11-02', 5)), sh(0, { seal: '2026-11-02' }), '2026-11-09');
  check(v.shields.n === 0, 'imported days in a sealed week: no Shield minted silently');
  const d0 = days('2026-11-03', '2026-11-05', range('2026-11-09', 5)), a = E.compute(d0, rec({ base: 4, ...sh(1) }), '2026-11-16');
  const ev = {}; a.shields.log.forEach(x => { (ev[x.w] = ev[x.w] || {})[x.kind] = x.at; });
  const b = E.compute(d0, rec({ base: 4, ...sh(1, { seal: '2026-11-09', ev }) }), '2026-11-16');
  check(J(a.weeks) === J(b.weeks) && a.shields.n === b.shields.n && a.total === b.total && !b.shields.conflicts.length, 'replaying with the written ledger gives the same answer');
}

// ---------- notices: each said once ----------
{
  let v = run(days('2026-11-03'), { base: 4, ...sh(2) }, '2026-11-09');
  check(E.notices(v).some(x => x.key === 'used:2026-11-02' && x.kind === 'saved' && x.n === 1), 'a saved week: one "saved" message saying 1 Shield');
  v = run(days('2026-11-03'), { base: 4, ...sh(0) }, '2026-11-09');
  check(E.notices(v).some(x => x.kind === 'lost'), 'a lost streak: one message');
  v = run(days(range('2026-11-02', 5)), {}, '2026-11-06');
  check(E.notices(v).some(x => x.kind === 'earned'), 'earned a Shield: one message');
  v = run(days(), { base: 4, ...sh(1) }, '2026-11-08');
  check(E.notices(v).some(x => x.kind === 'risk'), 'not enough Shields and out of reach: one warning');
  v = run(days('2026-11-02'), { plan: [['', 3], ['2026-11-04', 0]], rs: ['2026-11-04'], base: 4 }, '2026-11-04');
  check(E.notices(v).some(x => x.key === 'off:2026-11-04'), 'all-rest switch: one "reset" message');
  v = run(days(), { plan: [['', 0]], rs: ['2026-11-04'], since: '2026-11-04' }, '2026-11-04');
  check(!E.notices(v).some(x => x.kind === 'off'), 'a new user with an empty planner: no "reset" message');
  v = run(days(), {}, '2026-11-04'); v.mig3 = { at: '2026-11-04', base: 0, n0: 0, fresh: 1 };
  check(!E.notices(v).some(x => x.kind === 'new3'), 'a brand-new user: no "your streak now has Shields" message');
  v.mig3 = { at: '2026-11-04', base: 5, n0: 1 };
  check(E.notices(v).some(x => x.key === 'rules3'), 'an existing user moved to Shields: told once');
}

// ---------- planner: targets locked at Monday ----------
{
  const plan = [['', 3], ['2026-11-04', 5]];
  check(E.planTarget(plan, '2026-11-02') === 3 && E.planTarget(plan, '2026-11-09') === 5, 'planner changed on Wednesday: this week stays 3, next Monday 5');
  check(E.planTarget([['', 3], ['2026-11-09', 5]], '2026-11-09') === 3, 'a change made ON Monday applies from the following Monday');
  let v = run(days(range('2026-11-02', 3), range('2026-11-09', 4)), { plan }, '2026-11-16');
  check(v.weeks[0].t === 3 && v.weeks[0].o === 'ok' && v.weeks[1].t === 5 && v.weeks[1].o === 'fail', 'week 1 judged on 3, week 2 on 5');
  v = run(days(range('2026-11-02', 3), range('2026-11-09', 4)), { plan, tg: { '2026-11-09': 4 } }, '2026-11-16');
  check(v.weeks[1].t === 4 && v.weeks[1].o === 'ok', 'a locked week target wins over the planner log');
}

// ---------- the app side: saved record, restart, move from the Streak Freeze rules, history edits ----------
{
  const store = {};
  const app = (sessions, gymPlan, today) => {
    const c = { console, JSON, setTimeout() {}, toast() {}, t: k => k, Store: { load: (k, fb) => (k in store ? JSON.parse(store[k]) : fb), save: (k, v) => { store[k] = JSON.stringify(v); return true; }, onChange() {} } };
    vm.createContext(c);
    vm.runInContext(`var sessions = ${J(sessions)}, gymPlan = ${J(gymPlan)}, tpls = [], days = {}, ui = { stk: {} }; var todayKey = () => '${today}'; var planFor = () => null;\n` + read('js/streak.js') + '\n;this.__S = Streak;', c);
    return c.__S;
  };
  const clear = () => { for (const k of Object.keys(store)) delete store[k]; };
  const gp = { 1: { tpl: 'gym' }, 3: { tpl: 'gym' }, 5: { tpl: 'gym' } }, rest = {}, ses = d => ({ id: 's' + d, date: d, start: d + 'T18:00:00', exercises: [{}] });
  let S = app([], gp, '2026-11-04');
  let v = S.view(), r = JSON.parse(store.streak);
  check(r.since === '2026-11-04' && r.rules === 3 && J(r.plan) === '[["",3]]' && r.tg['2026-11-02'] === 3 && r.sh.n0 === 0 && v.shields.n === 0 && r.mig3.fresh === 1, 'first run: record seeded on the Shield rules, plan locked at 3, a new user starts with 0 Shields');
  check(!S.pending().some(x => x.kind === 'new3'), 'first run: no "now has Shields" message');
  S = app([], { ...gp, 2: { tpl: 'gym' }, 4: { tpl: 'gym' } }, '2026-11-04'); v = S.view();
  check(v.week.target === 3 && v.week.next === 5 && J(S.planNote()) === J({ k: 'stkPlanNext', p: { n: 3, m: 5 } }), 'planner edit midweek: this week 3, next week 5, explained');
  S = app([], gp, '2026-11-04'); S.view(); r = JSON.parse(store.streak);
  check(J(r.plan) === '[["",3]]', 'changed back the same day: one entry');
  const live = ['2026-11-02', '2026-11-03'].map(ses);
  v = app(live, gp, '2026-11-04').view(); check(v.total === 2, 'before an all-rest switch: streak 2');
  S = app(live, rest, '2026-11-04'); v = S.view(); r = JSON.parse(store.streak);
  check(v.total === 0 && !v.on && J(r.rs) === '["2026-11-04"]' && J(S.planNote()) === J({ k: 'stkPlanOff', p: {} }), 'all-rest saved: streak 0 now, reset written');
  v = app(live.concat(ses('2026-11-05')), gp, '2026-11-05').view(); check(v.total === 0, 'back to a training plan midweek: still 0 this week (no restore)');
  v = app(live.concat(ses('2026-11-05'), ses('2026-11-10')), gp, '2026-11-10').view();
  check(v.on && v.total === 1, 'from next Monday a new streak starts from zero');
  // restart / ledger
  clear();
  const hist = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-10', '2026-11-12'].map(ses);
  app(hist.slice(0, 2), gp, '2026-11-04').view();
  const a = app(hist, gp, '2026-11-16').view(), led = JSON.parse(store.streak).sh;
  const b = app(hist, gp, '2026-11-16').view();
  check(J(a.weeks) === J(b.weeks) && a.shields.n === b.shields.n && J(JSON.parse(store.streak).sh) === J(led), 'restart: identical result and ledger');
  check(led.seal === '2026-11-09' && led.ev['2026-11-02'].e === '2026-11-06' && led.ev['2026-11-09'].u === 1 && a.weeks[1].o === 'saved' && a.total === 3 && a.shields.n === 0, 'ledger: Shield earned in week 1, used for week 2 (written once); finished weeks sealed');
  const c2 = app(hist.concat({ ...ses('2026-11-12'), id: 'x2' }), gp, '2026-11-16').view();
  check(J(c2.weeks) === J(a.weeks), 'two workouts on one day change nothing');
  const e1 = app(hist.concat(ses('2026-11-14')), gp, '2026-11-16').view(), rr = JSON.parse(store.streak);
  check(e1.weeks[1].o === 'ok' && e1.shields.n === 0 && Array.isArray(rr.cf) && rr.cf.length === 1, 'history edit: week re-judged, the used Shield stays used, flagged for the owner');
  // move from the Streak Freeze rules (rules 2) — numbers kept, a held freeze becomes a Shield
  clear();
  const h2 = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-16'].map(ses);
  store.streak = J({ v: 1, rules: 2, since: '2026-11-02', epoch: '2026-11-02', base: 0, best: 9, plan: [['', 3]], tg: { '2026-11-02': 3, '2026-11-09': 3, '2026-11-16': 3 }, rs: [], fz: { n0: 1, seal: '2026-11-09', ev: {} } });
  S = app(h2, gp, '2026-11-18'); const m1 = S.view(); r = JSON.parse(store.streak);
  check(r.rules === 3 && r.base === 6 && r.epoch === '2026-11-16' && r.e2 === '2026-11-02' && r.sh.n0 === 1 && m1.total === 7 && m1.shields.n === 1 && r.best === 9, 'move to Shields: streak before this week kept (6), this week counted again (7), the held Streak Freeze became 1 Shield, longest kept');
  check(J(r.fz) === J({ n0: 1, seal: '2026-11-09', ev: {} }) && r.mig3.base === 6 && r.mig3.n0 === 1 && !r.mig3.fresh, 'the old freeze ledger is kept untouched; the move is noted');
  check(S.pending().some(x => x.kind === 'new3'), 'existing user: told once that the streak now has Shields');
  const m2 = app(h2, gp, '2026-11-18').view();
  check(J(m2.weeks) === J(m1.weeks) && JSON.parse(store.streak).epoch === '2026-11-16', 'the move runs once (second start: same answer)');
  clear();
  store.streak = J({ v: 1, rules: 2, since: '2026-11-02', epoch: '2026-11-02', base: 5, best: 5, plan: [['', 3]], tg: { '2026-11-02': 3 }, rs: [], fz: { n0: 1, seal: '', ev: {} } });
  const m3 = app(['2026-11-02'].map(ses), gp, '2026-11-08').view(); r = JSON.parse(store.streak);
  check(r.sh.n0 === 1 && r.base === 5 && m3.total === 6 && m3.state === 'saver', 'a freeze the old rules used THIS week is handed back as a Shield (this week is judged again)');
  // the oldest record (rules 1) moves through both steps
  clear();
  store.streak = J({ v: 1, since: '2026-11-02', epoch: '2026-11-02', base: 2, best: 9, plan: [['', 3]], tg: { '2026-11-02': 3, '2026-11-09': 3 } });
  const m4 = app(['2026-11-03', '2026-11-05', '2026-11-10', '2026-11-12'].map(ses), gp, '2026-12-01').view(); r = JSON.parse(store.streak);
  check(r.rules === 3 && r.best === 9 && r.epoch === '2026-11-30' && m4.total === 0, 'a rules-1 record moves to Shields; best kept');
  clear();
  store.streak = J({ v: 1, since: '2026-11-02', epoch: '2026-11-02', base: 4, best: 4, plan: [['', 3], ['2026-11-04', 0]], tg: { '2026-11-02': 3 } });
  const m5 = app([ses('2026-11-03')], rest, '2026-11-12').view(); r = JSON.parse(store.streak);
  check(r.rs.includes('2026-11-04') && m5.total === 0 && !m5.on, 'an old all-rest pause stays a reset after the move');
  clear();
  const old = ['2026-10-26', '2026-10-28', '2026-10-30', '2026-11-03'].map(ses);
  const c3 = app(old, gp, '2026-11-04').view(); r = JSON.parse(store.streak);
  check(r.base === 3 && c3.total === 4 && r.sh.n0 === 0, 'first run on old data: the old streak carries over (3), this week adds (4), 0 Shields');
  clear();
  const c4 = app(old, rest, '2026-11-04').view(); r = JSON.parse(store.streak);
  check(r.base === 0 && c4.total === 0 && J(r.rs) === '["2026-11-04"]', 'first run with an all-rest planner: no carried-over streak');
  const sm = app(old, gp, '2026-11-04').summary();
  check(sm.shieldsHeld === 0 && sm.shieldMax === 4 && typeof sm.saversHeld === 'number' && sm.kind === 'calculated', 'coach summary carries the Shields');
}

// ---------- Stats: two pins, 24-hour rotation ----------
{
  const g = { console, ui: {}, profile: {}, saveUI() {}, Date };
  vm.createContext(g);
  vm.runInContext(read('js/profile.js').replace(/^const /gm, 'var ') + '\n;this.__P = { pinToggle, statRotate, statsPick, STAT_N, STAT_PIN_MAX, statPins };', g);
  const P = g.__P;
  check(P.STAT_PIN_MAX === 2, 'stats: at most two pins');
  let r = P.pinToggle([], 'a'); check(J(r.pins) === '["a"]' && !r.full, 'pin one');
  r = P.pinToggle(['a'], 'b'); check(J(r.pins) === '["a","b"]', 'pin two, in your order');
  r = P.pinToggle(['a', 'b'], 'c'); check(r.full && J(r.pins) === '["a","b"]', 'a third pin is refused (limit reached), nothing replaced');
  r = P.pinToggle(['a', 'b'], 'c', 'a'); check(J(r.pins) === '["b","c"]', 'replace only after you choose which pin');
  r = P.pinToggle(['a', 'b'], 'a'); check(J(r.pins) === '["b"]', 'unpin');
  g.profile.statPins = ['a', 'b', 'c', 'd']; check(J(P.statPins()) === '["a","b"]', 'an older saved list of up to six pins: only the first two count (not rewritten)');
  const pool = 'abcdefghijklmnop'.split(''), t0 = Date.UTC(2026, 10, 22, 9);
  const A = P.statRotate(null, pool, t0).R;
  check(A.ids.length === P.STAT_N && A.next === t0 + 864e5, 'first rotation: six picks, next change in 24 hours');
  let same = true; for (const h of [1, 5, 12, 23.9]) { const x = P.statRotate(A, pool, t0 + h * 36e5); if (x.changed || J(x.R.ids) !== J(A.ids)) same = false; }
  check(same, 'no reroll before 24 hours (reload / restart / navigation)');
  const B = P.statRotate(A, pool, t0 + 864e5 + 1); check(B.changed && J(B.R.ids) !== J(A.ids) && !B.R.ids.some(id => A.ids.includes(id)), 'after 24 hours: a new set, none repeated when there are enough stats');
  const few = ['a', 'b', 'c', 'd', 'e', 'f', 'g'], F1 = P.statRotate(null, few, t0).R, F2 = P.statRotate(F1, few, t0 + 864e5 + 1).R;
  check(J(F2.ids.slice().sort()) !== J(F1.ids.slice().sort()), 'few stats: consecutive sets still differ when an alternative exists');
  const tiny = P.statRotate(null, ['a', 'b'], t0).R; check(tiny.ids.length === 2, 'fewer stats than slots: shows what exists, nothing invented');
  const lost = P.statRotate(A, pool.filter(id => id !== A.ids[0]), t0 + 36e5);
  check(lost.changed && !lost.R.ids.includes(A.ids[0]) && J(lost.R.ids.slice(0, 5)) === J(A.ids.slice(1)) && lost.R.next === A.next, 'pool shrinks: the missing stat is replaced, the others and the 24-hour clock stay');
  const back = P.statRotate(A, pool, A.at - 3 * 864e5); check(back.changed, 'a clock moved back by days does not freeze the rotation');
  // the grid: pins first, never duplicated, rest from the rotation
  const all = pool.map(id => ({ id }));
  g.profile.statPins = [A.ids[2], 'p']; g.ui.statRot = A;
  const shown = P.statsPick(all, t0 + 36e5).map(x => x.id);
  check(shown.length === 6 && shown[0] === A.ids[2] && shown[1] === 'p' && new Set(shown).size === 6, 'pinned first, no stat shown twice');
  check(J(P.statsPick(all, t0 + 2 * 36e5).map(x => x.id)) === J(shown), 'pinned + rotating stay the same within the day');
  const next = P.statsPick(all, t0 + 864e5 + 60e3).map(x => x.id); check(next[0] === A.ids[2] && next[1] === 'p', 'pinned stats never rotate');
}

// ---------- Away Mode (owner, 22 Dec 2026): a missed week while away costs 1 Shield at most and never resets the streak ----------
{
  const R = (x) => ({ epoch: '2026-11-02', base: 10, best: 10, plan: [['', 3]], tg: {}, rs: [], sh: { n0: 0, seal: '', ev: {} }, ...x });
  const off = (a, b) => d => d >= a && d <= b, none = new Set(), wk = off('2026-11-03', '2026-11-06'), N0 = n => R({ sh: { n0: n, seal: '', ev: {} } });
  let v = E.compute(none, N0(0), '2026-11-09'); check(v.total === 0, 'away: without it, a missed week and no Shields still resets');
  v = E.compute(none, N0(0), '2026-11-09', wk); check(v.total === 10 && v.weeks[0].o === 'saved' && v.weeks[0].used === 0 && v.weeks[0].away, 'away: no Shields left, the streak is kept for free');
  v = E.compute(none, N0(3), '2026-11-09', wk); check(v.total === 10 && v.shields.n === 2, 'away: a week with no workout costs 1 Shield, not 2');
  v = E.compute(none, N0(0), '2026-11-09', off('2026-11-03', '2026-11-03')); check(v.total === 0, 'away: one day away does not excuse three missed workouts');
  v = E.compute(new Set(['2026-11-02', '2026-11-04']), N0(0), '2026-11-09', off('2026-11-06', '2026-11-07')); check(v.total === 10, 'away: two done and the rest missed while away: protected');
  v = E.compute(new Set(['2026-11-02', '2026-11-04', '2026-11-06']), N0(2), '2026-11-09', off('2026-11-07', '2026-11-08')); check(v.total === 13 && v.shields.n === 2, 'away: the plan was met anyway: points stay, no Shield used');
  v = E.compute(none, R({ sh: { n0: 2, seal: '2026-11-02', ev: { '2026-11-02': { u: 2 } } } }), '2026-11-09', wk); check(v.total === 10 && v.shields.n === 1, 'away: noted after the week closed: it counts as 1 Shield instead of 2');
  v = E.compute(none, R({ sh: { n0: 0, seal: '2026-11-02', ev: {} } }), '2026-11-10', wk); check(v.total === 10, 'away: noted after the streak was reset: the streak comes back');
  { const wk3 = (...m) => new Set(m.flatMap(d => [0, 2, 4].map(i => E.add(d, i)))), kept = wk3('2026-11-02', '2026-11-09', '2026-11-23'), gone = off('2026-11-16', '2026-11-22');   // Engines 1.0 fix 20: 3 weeks of the own plan = a Shield
    const a = E.compute(kept, N0(0), '2026-11-28', gone), b = E.compute(kept, N0(0), '2026-11-28'); check(a.week.earned === '2026-11-27' && a.week.byPlan && a.weeks[2].away && !b.week.earned, `away: a week away neither breaks nor counts towards 3 weeks in a row (${a.week.earned})`);
    const c = E.compute(wk3('2026-11-02', '2026-11-09'), N0(0), '2026-11-24', gone); check(c.week.run === 2 && !c.weeks[2].earned, 'away: the week away itself is not the third week'); }
  v = E.compute(none, N0(0), '2026-11-05', d => d >= '2026-11-03' && d <= '2026-11-05'); check(v.state === 'away' && v.total === 10 && v.week.cost === 0 && !E.notices(v).length, 'away now: this week is protected, no warnings');
}

console.log(fails ? `\n${fails} streak/stats problem(s), ${passes} ok.` : `\nAll ${passes} streak/stats checks passed.`);
process.exit(fails ? 1 : 0);
