#!/usr/bin/env node
// Workout streak + Streak Freeze (refinement Patch 27: owner notes #4, #31, #32; OWNER_DECISIONS Q1–Q6) in js/streak.js,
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
const rec = (o = {}) => Object.assign({ v: 1, rules: 2, since: '2026-11-02', epoch: '2026-11-02', base: 0, best: 0, plan: [['', 3]], tg: {}, rs: [], fz: { n0: 1, seal: '', ev: {} } }, o);
const run = (d, r, today) => E.compute(d, rec(r), today);
const kinds = v => v.freeze.log.map(x => x.kind + '@' + x.at).join(',');

// ---------- #31: the streak bumps with each workout day; the weekly goal only keeps it or zeroes it ----------
{
  let v = run(days('2026-11-02', '2026-11-03'), {}, '2026-11-04');
  check(v.total === 2 && v.state === 'on', 'two workouts so far this week: streak 2 already (bumps with each workout, not at week end)');
  v = run(days('2026-11-02', '2026-11-03', '2026-11-04'), {}, '2026-11-04');
  check(v.total === 3 && v.state === 'met', 'today\'s finished workout counts at once: 3, goal met');
  v = run(days('2026-11-03', '2026-11-05', '2026-11-07'), {}, '2026-11-09');
  check(v.last.o === 'ok' && v.total === 3, '3-day target, three completed: week kept, streak 3');
  v = run(days('2026-11-02', '2026-11-03', '2026-11-05', '2026-11-08'), {}, '2026-11-09');
  check(v.last.o === 'ok' && v.total === 4, '3-day target, four completed: extras count too (4)');
  v = run(days(range('2026-11-02', 5)), { plan: [['', 5]] }, '2026-11-09');
  check(v.last.o === 'ok' && v.total === 5, '5-day target, five completed: kept, 5');
  v = run(days(range('2026-11-02', 4)), { plan: [['', 5]], fz: { n0: 0, seal: '', ev: {} } }, '2026-11-09');
  check(v.last.o === 'fail' && v.total === 0, '5-day target, four completed, no freeze: reset to 0');
  const ses = [{ date: '2026-11-03', exercises: [] }, { date: '2026-11-03', exercises: [] }, { date: '2026-11-05', exercises: [] }, { date: '2026-11-06' }, { date: 'bad', exercises: [] }];
  check(E.qualDays(ses).size === 2, 'Q1: two workouts on one day = one day; a record without exercises (unfinished / discarded) or a bad date never counts');
  v = run(E.qualDays(ses.concat({ date: '2026-11-07', exercises: [] })), {}, '2026-11-09');
  check(v.total === 3, 'double day + two more days: streak 3, not 4');
  v = run(days(range('2026-11-02', 3), range('2026-11-09', 4), range('2026-11-16', 3)), {}, '2026-11-23');
  check(J(v.weeks.slice(0, 3).map(w => w.after)) === '[3,7,10]', 'accumulates across kept weeks: 3, 7, 10');
  v = run(days(range('2026-11-02', 3)), { best: 40 }, '2026-11-23');
  check(v.best === 40 && v.total === 0, 'personal best is kept when the streak resets');
  v = run(days(range('2026-11-02', 3), range('2026-11-09', 2)), {}, '2026-11-11');
  check(v.best === 5 && v.total === 5, 'personal best follows the live count');
}

// ---------- #32 / Q2 / Q3: the Streak Freeze is used by itself ----------
{
  let v = run(days('2026-11-03', '2026-11-05'), { base: 10 }, '2026-11-09');
  check(v.last.o === 'saved' && v.total === 12 && v.freeze.n === 0 && kinds(v) === 'u@2026-11-08', 'two of three, freeze held: used at week end, streak kept (10 + 2 = 12), none left');
  v = run(days('2026-11-03', '2026-11-05', '2026-11-10', '2026-11-12'), { base: 10 }, '2026-11-16');
  check(J(v.weeks.slice(0, 2).map(w => w.o)) === '["saved","fail"]' && v.total === 0, 'missed again with no freeze: reset (one freeze, used once)');
  v = run(days('2026-11-03'), { base: 10 }, '2026-11-09');
  check(v.last.o === 'saved' && v.total === 11 && kinds(v) === 'u@2026-11-07', 'one of three: the freeze steps in as soon as the goal is out of reach (end of Saturday)');
  v = run(days(), { base: 5 }, '2026-11-09');
  check(v.last.o === 'fail' && v.total === 0 && v.freeze.n === 1 && !v.freeze.log.length, 'Q3: a zero-workout week is never rescued; the freeze is kept');
  // early use, today still open
  v = run(days('2026-11-02'), { base: 4 }, '2026-11-07');
  check(v.state === 'last' && v.freeze.n === 1, 'Saturday, 1 of 3, Saturday not trained yet: today still counts, freeze not used, last chance');
  v = run(days('2026-11-02'), { base: 4 }, '2026-11-08');
  check(v.state === 'saved' && v.week.used === '2026-11-07' && v.freeze.n === 0 && v.total === 5, 'Sunday: out of reach → freeze already used, streak kept');
  v = run(days('2026-11-02', '2026-11-08'), { base: 4 }, '2026-11-08');
  check(v.state === 'saved' && v.total === 6, 'Q2: a workout after the freeze was used still counts (+1)');
  v = run(days('2026-11-02', '2026-11-08'), { base: 4 }, '2026-11-09');
  check(v.last.o === 'saved' && v.total === 6 && v.freeze.log.filter(x => x.kind === 'u').length === 1, 'week closes: no second freeze taken');
  // no workout yet: defer, a later first workout triggers it
  v = run(days(), { base: 4 }, '2026-11-07');
  check(v.state === 'saver' && v.freeze.n === 1, 'no workout yet and out of reach: freeze waits (one workout and it protects)');
  v = run(days('2026-11-07'), { base: 4 }, '2026-11-07');
  check(v.state === 'saved' && v.week.used === '2026-11-07' && v.total === 5, 'first workout on Saturday: the freeze is used at once, streak 5');
  // no freeze: early reset shown as 0
  v = run(days('2026-11-02'), { base: 4, fz: { n0: 0, seal: '', ev: {} } }, '2026-11-08');
  check(v.state === 'reset' && v.total === 0 && v.kept === 5, 'out of reach with no freeze: shown as 0 right away');
}

// ---------- #32 / Q5: one at a time, earned with 5 days in a week, never expires ----------
{
  let v = run(days(range('2026-11-02', 5)), { fz: { n0: 0, seal: '', ev: {} } }, '2026-11-09');
  check(v.freeze.n === 1 && kinds(v) === 'e@2026-11-06', 'five training days in a week, none held: one freeze earned (on the 5th day)');
  v = run(days(range('2026-11-02', 5)), {}, '2026-11-09');
  check(v.freeze.n === 1 && kinds(v) === 'x@2026-11-06', 'five days while one is held: cap 1, the award is dropped, not saved for later');
  v = run(days(range('2026-11-02', 7)), { fz: { n0: 0, seal: '', ev: {} } }, '2026-11-09');
  check(v.freeze.n === 1 && v.freeze.log.filter(x => x.kind === 'e').length === 1, 'seven days: still only one freeze (judged once per week)');
  v = run(days(range('2026-11-02', 5), '2026-11-08'), { plan: [['', 7]] }, '2026-11-09');
  check(kinds(v) === 'x@2026-11-06,u@2026-11-07' && v.freeze.n === 0 && v.last.o === 'saved', '7-day goal: 5th day dropped (full), freeze used Saturday, Sunday\'s 6th day does not earn again');
  v = run(days(range('2026-11-02', 5), '2026-11-08', range('2026-11-09', 5)), { plan: [['', 7]], tg: { '2026-11-09': 5 } }, '2026-11-16');
  check(v.freeze.n === 1 && v.weeks[1].earned === '2026-11-13', 'next eligible 5-day week earns it back');
  const many = []; for (let w = '2026-11-02'; w < '2027-03-01'; w = E.add(w, 7)) many.push(...range(w, 3));
  v = run(days(many), {}, '2027-03-01');
  check(v.freeze.n === 1 && !v.freeze.log.length, 'no monthly expiry: the starting freeze is still there four months later');
  v = run(days('2026-11-03', '2026-11-05', '2026-11-10', '2026-11-12'), { base: 3 }, '2026-12-07');
  check(v.freeze.n === 0, 'no new freeze on the 1st of a month (monthly saver removed)');
  v = run(days(range('2026-11-02', 2), range('2026-11-09', 3), range('2026-11-16', 2)), { fz: { n0: 1, seal: '', ev: {} } }, '2026-11-23');
  check(J(v.weeks.slice(0, 3).map(w => w.o)) === '["saved","ok","fail"]', 'freeze used, then a kept week does not refill it (only 5 days does)');
  v = run(E.qualDays(range('2026-11-02', 4).map(d => ({ date: d, exercises: [] })).concat({ date: '2026-11-05', exercises: [] })), { fz: { n0: 0, seal: '', ev: {} } }, '2026-11-09');
  check(v.freeze.n === 0, 'Q1: five workouts on four days do not reach the 5-day mark');
}

// ---------- Q4: an all-rest planner turns streaks off and resets them at once ----------
{
  let v = run(days(range('2026-11-02', 3), '2026-11-09', '2026-11-10'), { plan: [['', 3], ['2026-11-11', 0]], rs: ['2026-11-11'], base: 8 }, '2026-11-11');
  check(v.state === 'off' && !v.on && v.total === 0 && v.freeze.n === 1, 'active streak (with a freeze) switched to all-rest midweek: 0 now, off, freeze kept');
  check(v.best === 11, 'personal best from before the reset is kept');
  v = run(days(range('2026-11-02', 3), '2026-11-09', '2026-11-10'), { plan: [['', 3], ['2026-11-11', 0]], rs: ['2026-11-11'], base: 8, fz: { n0: 0, seal: '', ev: {} } }, '2026-11-11');
  check(v.state === 'off' && v.total === 0 && v.freeze.n === 0, 'same switch without a freeze: 0, off');
  v = run(days(range('2026-11-16', 5)), { plan: [['', 3], ['2026-11-11', 0]], rs: ['2026-11-11'], base: 8, fz: { n0: 0, seal: '', ev: {} } }, '2026-11-23');
  check(v.total === 0 && v.freeze.n === 0 && v.weeks[2].o === 'off', 'while off: workouts add nothing and earn no freeze');
  v = run(days('2026-11-03'), { plan: [['', 0]], rs: ['2026-11-02'], base: 5 }, '2026-11-05');
  check(v.state === 'off' && v.total === 0, 'starting with all-rest: no streak at all (the carried-over count is not used)');
  v = run(days('2026-11-03', '2026-11-05', range('2026-11-10', 3)), { plan: [['', 0], ['2026-11-04', 3]], rs: ['2026-11-02'], base: 5 }, '2026-11-16');
  check(v.weeks[0].o === 'off' && v.weeks[1].o === 'ok' && v.total === 3, 'reactivation: counts again from the Monday after, from zero (old count never back)');
  v = run(days('2026-11-03', range('2026-11-09', 3)), { plan: [['', 3], ['2026-11-04', 0], ['2026-11-04', 3]], rs: ['2026-11-04'], base: 6 }, '2026-11-16');
  check(v.weeks[0].o === 'off' && v.total === 3, 'switched to all-rest and back the same day: the reset stays (recorded once)');
  v = run(days('2026-11-03', '2026-11-05', '2026-11-07'), { plan: [['', 3], ['2026-11-11', 0]], rs: ['2026-11-11'] }, '2026-11-16');
  check(v.weeks[0].o === 'ok' && v.weeks[1].o === 'off' && v.total === 0, 'history replay keeps the reset (no count restored by re-judging)');
}

// ---------- Q6: freeze events, once written, never change (no award minted by an edit) ----------
{
  const fzUsed = { n0: 1, seal: '2026-11-02', ev: { '2026-11-02': { u: '2026-11-08' } } };
  let v = run(days('2026-11-03', '2026-11-05', '2026-11-07'), { fz: fzUsed }, '2026-11-09');
  check(v.last.o === 'ok' && v.freeze.n === 0 && v.freeze.conflicts.length === 1 && v.freeze.conflicts[0].why === 'notNeeded', 'a workout added to a protected week: week kept, the used freeze is NOT handed back (flagged for the owner)');
  v = run(days('2026-11-03'), { fz: { n0: 1, seal: '2026-11-02', ev: {} } }, '2026-11-09');
  check(v.last.o === 'fail' && v.freeze.n === 1, 'a sealed week re-judged after an edit: reset, but no freeze is spent after the fact');
  v = run(days('2026-11-03'), { fz: { n0: 0, seal: '2026-11-02', ev: { '2026-11-02': { e: '2026-11-06' } } } }, '2026-11-09');
  check(v.freeze.n === 1, 'an earned freeze stays earned even if an edit later removes days');
  v = run(days(range('2026-11-02', 5)), { fz: { n0: 0, seal: '2026-11-02', ev: {} } }, '2026-11-09');
  check(v.freeze.n === 0, 'imported days in a sealed week: no freeze minted silently');
  const r0 = rec({ fz: { n0: 1, seal: '', ev: {} } }), d0 = days('2026-11-03', '2026-11-05', range('2026-11-09', 5));
  const a = E.compute(d0, r0, '2026-11-16');
  const ev = {}; a.freeze.log.forEach(x => { (ev[x.w] = ev[x.w] || {})[x.kind] = x.at; });
  const b = E.compute(d0, rec({ fz: { n0: 1, seal: '2026-11-09', ev } }), '2026-11-16');
  check(J(a.weeks) === J(b.weeks) && a.freeze.n === b.freeze.n && a.total === b.total && !b.freeze.conflicts.length, 'replaying with the written ledger gives the same answer (idempotent across restart)');
}

// ---------- notices: each said once ----------
{
  let v = run(days('2026-11-07'), { base: 4 }, '2026-11-07');
  check(E.notices(v).some(x => x.key === 'used:2026-11-02'), 'freeze used this week: one "protected" message');
  v = run(days('2026-11-07'), { base: 4 }, '2026-11-09');
  check(E.notices(v).filter(x => x.key === 'used:2026-11-02').length === 1, 'the same week seen next Monday: same key, so it is not shown again');
  v = run(days(range('2026-11-02', 5)), { fz: { n0: 0, seal: '', ev: {} } }, '2026-11-06');
  check(E.notices(v).some(x => x.kind === 'earned'), 'earned a freeze: one message');
  v = run(days('2026-11-02'), { plan: [['', 3], ['2026-11-04', 0]], rs: ['2026-11-04'], base: 4 }, '2026-11-04');
  check(E.notices(v).some(x => x.key === 'off:2026-11-04'), 'all-rest switch: one "reset" message');
  v = run(days(), { plan: [['', 0]], rs: ['2026-11-04'], since: '2026-11-04' }, '2026-11-04');
  check(!E.notices(v).some(x => x.kind === 'off'), 'a new user with an empty planner: no "reset" message (nothing was lost)');
}

// ---------- planner: targets locked at Monday ----------
{
  const plan = [['', 3], ['2026-11-04', 5]];
  check(E.planTarget(plan, '2026-11-02') === 3 && E.planTarget(plan, '2026-11-09') === 5, 'planner changed on Wednesday: this week stays 3, next Monday 5');
  check(E.planTarget([['', 3], ['2026-11-09', 5]], '2026-11-09') === 3, 'a change made ON Monday applies from the following Monday');
  let v = run(days(range('2026-11-02', 3), range('2026-11-09', 4)), { plan, fz: { n0: 0, seal: '', ev: {} } }, '2026-11-16');
  check(v.weeks[0].t === 3 && v.weeks[0].o === 'ok' && v.weeks[1].t === 5 && v.weeks[1].o === 'fail', 'week 1 judged on 3, week 2 on 5');
  v = run(days(range('2026-11-02', 3), range('2026-11-09', 4)), { plan, tg: { '2026-11-09': 4 } }, '2026-11-16');
  check(v.weeks[1].t === 4 && v.weeks[1].o === 'ok', 'a locked week target wins over the planner log');
}

// ---------- the app side: saved record, restart, migration, restore, history edits ----------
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
  check(r.since === '2026-11-04' && r.rules === 2 && J(r.plan) === '[["",3]]' && r.tg['2026-11-02'] === 3 && r.fz.n0 === 1 && v.freeze.n === 1, 'first run: record seeded, target locked at 3, one starting freeze');
  S = app([], { ...gp, 2: { tpl: 'gym' }, 4: { tpl: 'gym' } }, '2026-11-04'); v = S.view(); r = JSON.parse(store.streak);
  check(v.week.target === 3 && v.week.next === 5 && J(S.planNote()) === J({ k: 'stkPlanNext', p: { n: 3, m: 5 } }), 'planner edit midweek: this week 3, next week 5, explained');
  S = app([], gp, '2026-11-04'); S.view(); r = JSON.parse(store.streak);
  check(J(r.plan) === '[["",3]]', 'changed back the same day: one entry');
  // all-rest switch: recorded at once, survives a same-day undo and a restart
  const live = ['2026-11-02', '2026-11-03'].map(ses);
  v = app(live, gp, '2026-11-04').view(); check(v.total === 2, 'before the switch: streak 2');
  S = app(live, rest, '2026-11-04'); v = S.view(); r = JSON.parse(store.streak);
  check(v.total === 0 && !v.on && J(r.rs) === '["2026-11-04"]' && J(S.planNote()) === J({ k: 'stkPlanOff', p: {} }), 'all-rest saved: streak 0 now, reset written, message says reset');
  v = app(live.concat(ses('2026-11-05')), gp, '2026-11-05').view(); r = JSON.parse(store.streak);
  check(v.total === 0 && J(r.rs) === '["2026-11-04"]', 'back to a training plan: still 0 this week (no restore), reset recorded once');
  v = app(live.concat(ses('2026-11-05'), ses('2026-11-10')), gp, '2026-11-10').view();
  check(v.on && v.total === 1, 'from next Monday a new streak starts from zero');
  // restart / ledger
  clear();
  const hist = ['2026-11-03', '2026-11-05', '2026-11-10', '2026-11-12'].map(ses);
  app(hist.slice(0, 2), gp, '2026-11-04').view();
  const a = app(hist, gp, '2026-11-16').view(), led = JSON.parse(store.streak).fz;
  const b = app(hist, gp, '2026-11-16').view();
  check(J(a.weeks) === J(b.weeks) && a.freeze.n === b.freeze.n && J(JSON.parse(store.streak).fz) === J(led), 'restart: identical result and ledger');
  check(led.seal === '2026-11-09' && led.ev['2026-11-02'].u === '2026-11-08' && a.weeks[1].o === 'fail', 'ledger: the week-end freeze use written once, finished weeks sealed');
  const c2 = app(hist.concat(ses('2026-11-12'), { ...ses('2026-11-12'), id: 'x2' }), gp, '2026-11-16').view();
  check(J(c2.weeks) === J(a.weeks), 'duplicate completions on one day change nothing');
  // history edit adds a workout to the protected week: count recomputed, freeze not refunded, flagged
  const e1 = app(hist.concat(ses('2026-11-07')), gp, '2026-11-16').view(), rr = JSON.parse(store.streak);
  check(e1.weeks[0].o === 'ok' && e1.freeze.n === 0 && Array.isArray(rr.cf) && rr.cf.length === 1, 'history edit: week re-judged, used freeze stays used, conflict kept for the owner');
  // restore of the same record: no extra freeze
  const saved = store.streak; const r1 = app(hist, gp, '2026-11-20').view(); store.streak = saved; const r2 = app(hist, gp, '2026-11-20').view();
  check(J(r1.freeze.n) === J(r2.freeze.n) && r1.freeze.n === 0, 'restore of the same record: no duplicate freeze');
  // migration from the old monthly-saver record (rules 1)
  clear();
  store.streak = J({ v: 1, since: '2026-11-02', epoch: '2026-11-02', base: 2, best: 9, plan: [['', 3]], tg: { '2026-11-02': 3, '2026-11-09': 3 } });
  const m1 = app(hist, gp, '2026-12-01').view(); r = JSON.parse(store.streak);
  check(r.rules === 2 && r.fz.n0 === 1 && m1.weeks[0].o === 'saved' && m1.freeze.n === 0 && r.best === 9, 'migration: old saver use re-judged once, no December saver, no second starting freeze, best kept');
  const m2 = app(hist, gp, '2026-12-01').view();
  check(J(m2.weeks) === J(m1.weeks) && JSON.parse(store.streak).rules === 2, 'migration runs once (second start: same answer)');
  clear();
  store.streak = J({ v: 1, since: '2026-11-02', epoch: '2026-11-02', base: 4, best: 4, plan: [['', 3], ['2026-11-04', 0]], tg: { '2026-11-02': 3 } });
  const m3 = app(hist.slice(0, 1), rest, '2026-11-12').view(); r = JSON.parse(store.streak);
  check(J(r.rs) === '["2026-11-04"]' && m3.total === 0 && !m3.on, 'migration: an old all-rest pause becomes a reset (no paused count kept)');
  clear();
  store.streak = J({ v: 1, since: '2026-11-02', epoch: '2026-11-02', base: 0, best: 0, plan: [['', 0]], tg: {} });
  const m4 = app([], rest, '2026-11-04').view(); r = JSON.parse(store.streak);
  check(J(r.rs) === '["2026-11-02"]' && !m4.on, 'migration: a user who started all-rest stays off');
  clear();
  const old = ['2026-10-26', '2026-10-28', '2026-10-30', '2026-11-03'].map(ses);
  const c3 = app(old, gp, '2026-11-04').view(); r = JSON.parse(store.streak);
  check(r.base === 3 && c3.total === 4, 'first run on old data: the old streak\'s days before this week carry over (3), this week adds (4)');
  clear();
  const c4 = app(old, rest, '2026-11-04').view(); r = JSON.parse(store.streak);
  check(r.base === 0 && c4.total === 0 && J(r.rs) === '["2026-11-04"]', 'first run with an all-rest planner: no carried-over streak');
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

console.log(fails ? `\n${fails} streak/stats problem(s), ${passes} ok.` : `\nAll ${passes} streak/stats checks passed.`);
process.exit(fails ? 1 : 0);
