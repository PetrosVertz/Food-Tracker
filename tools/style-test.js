#!/usr/bin/env node
// Training Style and Resting Style (js/athlete/style.js) against pretend lifters whose TRUE habits are known: the app must find them again from the
// ticked sets alone, and say nothing where the records cannot tell. Uses the real state.js (what short rests cost) and the real gymStyleRead()
// (js/gym.js). Offline, no browser. Run: node tools/style-test.js      Exit code 1 = a rule broke.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0, passes = 0; const ok = (c, m) => { if(c){ passes++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } };
const dk = d => d.toLocaleDateString('en-CA'), TODAY = dk(new Date()), back = n => { const x = new Date(TODAY + 'T12:00:00'); x.setDate(x.getDate() - n); return dk(x); };
const gym = read('js/gym.js'), a0 = gym.indexOf('function gymStyleRead('), a1 = gym.indexOf('const gsName =');
if(a0 < 0 || a1 < a0){ console.log('FAIL  gymStyleRead() not found in js/gym.js'); process.exit(1); }
const SRC = [read('js/athlete/state.js'), gym.slice(a0, a1), read('js/workout-log.js'), read('js/athlete/style.js')].join('\n;\n') + '\n;this.__A = { AthleteState, AthleteStyle, gymStyle, gymStyleRead };';
// id: [name, pattern, equipment, default rest]
const EX = { bench: ['Bench press', 'press_h', 'barbell', 180], squat: ['Squat', 'squat', 'barbell', 180], row: ['Barbell row', 'row', 'barbell', 120], ohp: ['Overhead press', 'press_v', 'barbell', 180], curl: ['Curl', 'curl', 'dumbbell', 90],
  lateral: ['Lateral raise', 'raise', 'dumbbell', 60], pushdown: ['Pushdown', 'ext', 'cable', 90], legext: ['Leg extension', 'legext', 'machine', 90], plank: ['Plank', 'core_stab', 'bodyweight', 60], deadlift: ['Deadlift', 'hinge', 'barbell', 180], assist: ['Assisted pull-up', 'pulldown', 'machine', 120], mypec: ['My pec squeeze', 'press_h', 'dumbbell', 90, { custom: true, mus: ['chest'] }], mypress: ['My press', 'press_h', 'dumbbell', 90, { custom: true, mus: ['chest', 'triceps'] }] };
const MU = { press_h: { chest_mid: 60, triceps: 40 }, press_v: { delt_front: 70, triceps: 30 }, row: { lats: 60, delt_rear: 20, biceps: 20 }, pulldown: { lats: 100 }, squat: { quads: 60, glutes: 40 }, hinge: { hamstrings: 60, glutes: 40 }, legext: { quads: 100 }, curl: { biceps: 100 }, ext: { triceps: 100 }, raise: { delt_side: 100 } };
const DAY_SETS = vm.runInNewContext(gym.match(/const DAY_SETS = (\{[^}]*\})/)[0].replace('const DAY_SETS =', '(') + ')');
function boot(o){ const off = [], c = { console: { log(){}, warn(...x){ console.log('WARN', ...x); } }, Date, Math, JSON, Object, Array, Set, Map, String, Number, WeakMap, Promise, RegExp, setTimeout(){}, active: null, isFinite, isNaN, todayKey: () => TODAY, profile: { ...(o && o.profile) }, sessions: [], dayLog: {}, weights: {},
    exById: id => EX[id] ? { id, en: EX[id][0], p: EX[id][1], e: EX[id][2], rest: EX[id][3], m: 'x', mu: MU[EX[id][1]] || {}, ...EX[id][4] } : { id, en: id, el: id, m: 'other', e: 'machine', p: 'press_h', mu: { chest_mid: 100 }, rest: 90 }, exName: id => (EX[id] || [id])[0], DAY_SETS, isCardio: () => false, isHold: id => id === 'plank', gymIsAssist: id => id === 'assist',
    isMainSet: s => s.type !== 'W' && s.side !== 'R' && !s.drop, groupSets: () => (o && o.groups) || { chest: 96, back: 96 }, t: (k, p) => k + (p ? JSON.stringify(p) : ''), off, CoachThinks: { off: () => off, fixes: () => ({}) } };
  vm.createContext(c); vm.runInContext(SRC, c); return Object.assign(c.__A, { c, off }); }
// the pretend lifter: day = days ago; list = [[exId, sets, extra]], set = { w, r, rest (true seconds of rest before it), ...fields }. A set takes 3 s a rep + 10 s, plus the jitter
let jit = 0; const J = n => { jit = (jit * 1103515245 + 12345) % 2147483648; return Math.round((jit / 2147483648 - .5) * 2 * n); };   // the same numbers on every run
function workout(A, day, list, extra){ let T = Date.parse(back(day) + 'T18:00:00'); const xs = list.map(([exId, sets, x]) => ({ exId, rest: (EX[exId] || [])[3] || 90, ...(x || {}), sets: sets.map(s => { const { rest, work, ...z } = s; T += ((rest || 0) + (work != null ? work : z.drop ? 0 : (exId === 'plank' ? z.r : z.r * 3) + 10)) * 1000; return { type: 'N', done: true, ...z, w: String(z.w), r: String(z.r), at: T }; }) }));
  A.c.sessions.push({ id: 's' + A.c.sessions.length, date: back(day), start: back(day) + 'T18:00:00', mins: 60, exercises: xs, ...(extra || {}) }); }
const near = (a, b, t) => Math.abs(a - b) <= t, sets = (n, w, r, rest, f) => Array.from({ length: n }, (_, i) => ({ w, r, rest: i ? rest + J(8) : 200, ...(f ? f(i) : {}) }));

// ---- 1. Resting style: the true rests come back out
{ const A = boot(); for(let i = 0; i < 12; i++) workout(A, 3 + i * 4, [['bench', sets(4, 80, 8, 170)], ['row', sets(4, 70, 8, 170)], ['curl', sets(3, 15, 12, 60)], ['lateral', sets(3, 10, 15, 60)]]);
  const r = A.AthleteStyle.rest(); ok(r && near(r.big.s, 170, 5) && near(r.small.s, 60, 5), `rest: big lifts 2:50, small lifts 1:00, the set itself taken off (${JSON.stringify([r.big, r.small])})`);
  ok(r.n === 12 * 10 && r.w === 12 && r.sure === 'sure', 'rest: every rest between two sets counted once');
  ok(near(r.between, 200, 5), `rest: 3:20 between exercises (${r.between})`); ok(r.fail === undefined && r.sets === undefined && r.lately === undefined, 'rest: no habit where there is none');
  ok(r.even === 'even', 'rest: the same rest every time = steady, although big and small lifts differ');
  ok(A.AthleteStyle.timer('bench') === 180 && A.AthleteStyle.timer('curl') === 60, 'timer: a known exercise starts from the usual rest on it, in steps of 30 s');
  ok(A.AthleteStyle.timer('deadlift') === 180 && A.AthleteStyle.timer('pushdown') === 60, 'timer: an exercise never done starts from the usual rest on lifts of its size');
  A.off.push('rest'); ok(A.AthleteStyle.timer('curl') === null && !/resting style/.test(A.AthleteStyle.ai(true).join()), 'Not Right on Resting Style: the timers go back to the defaults, the coaches do not get it'); }
{ const mk = f => { const A = boot(); for(let i = 0; i < 10; i++) workout(A, 3 + i * 4, [['bench', sets(4, 80, 8, f(180))], ['curl', sets(4, 15, 12, f(90))]]); return A.AthleteStyle.rest().timer; };
  const c = mk(t => t * .5), o = mk(t => t), v = mk(t => t * 1.6), m = mk(t => t + 20);
  ok(c.kind === 'cut' && c.cut >= 95 && o.kind === 'on' && o.on >= 90 && v.kind === 'over' && v.over >= 95, `timer: skipped, followed and overrun are told apart (${JSON.stringify([c, o, v])})`);
  ok(m.kind === 'on', 'timer: starting 20 s after the bell is still on time'); ok([c, o, v].every(x => x.cut + x.on + x.over === 100), 'timer: the three parts make 100 %'); }
{ const A = boot(); for(let i = 0; i < 18; i++) workout(A, 3 + i * 4, [['bench', [{ w: 80, r: 8, rest: 0, type: i % 2 ? 'F' : 'N' }, { w: 80, r: 8, rest: (i % 2 ? 200 : 140) + J(5) }, { w: 80, r: 7, rest: 140 + J(5), type: 'N' }]], ['curl', sets(3, 15, 12, 60)]]);
  ok(near(A.AthleteStyle.rest().fail, 60, 10), `failure: a minute longer after a set to failure (${A.AthleteStyle.rest().fail})`); }
{ const A = boot(); for(let i = 0; i < 12; i++) workout(A, 3 + i * 4, [['bench', [{ w: 80, r: 8, rest: 0 }, { w: 80, r: 7, rest: 90 + J(5) }, { w: 80, r: 6, rest: 120 + J(5) }, { w: 80, r: 5, rest: 150 + J(5) }]]]);
  const r = A.AthleteStyle.rest(); ok(near(r.sets, 60, 10), `set by set: a minute more at the end of the exercise (${r.sets})`); ok(r.fade === 1, 'set by set: one rep lost per set at the same weight'); }
{ const A = boot(); for(let i = 0; i < 20; i++) workout(A, 3 + i * 4, [['bench', sets(4, 80, 8, i < 6 ? 90 : 150)]]);
  ok(near(A.AthleteStyle.rest().lately, -60, 12), `lately: a minute shorter in the last 4 weeks (${A.AthleteStyle.rest().lately})`); }

{ let T = 180, got = []; for(let g = 0; g < 8; g++){ const A = boot(); for(let i = 0; i < 8; i++) workout(A, 3 + i * 4, [['bench', sets(4, 80, 8, Math.max(20, T - 40)), { rest: T }]]); T = A.AthleteStyle.timer('bench'); got.push(T); }
  ok(got.every(v => v >= 90), `timer: always starting 40 s early never shrinks it under half the default (${got.join(', ')})`); }

// ---- 2. what must NOT be read as a rest
{ const one = (list, x) => { const A = boot(); workout(A, 3, [['bench', list, x]]); return A.AthleteStyle.restsOf(A.c.sessions[0].exercises[0]).map(r => r.s); };
  ok(one([{ w: 80, r: 8, rest: 0 }, { w: 80, r: 8, rest: 120 }]).join() === '120', 'one rest, exactly'); ok(!one([{ w: 80, r: 8, rest: 0 }, { w: 80, r: 8, rest: 0, work: 2 }]).length, 'sets ticked together at the end say nothing');
  ok(!one([{ w: 80, r: 8, rest: 0 }, { w: 80, r: 8, rest: 900 }]).length, 'a gap over 10 minutes is a pause'); ok(!one([{ w: 80, r: 8, rest: 0 }, { w: 80, r: 8, rest: 60 }], { ss: 'a' }).length, 'supersets are left out');
  ok(!one([{ w: 80, r: 8, rest: 0 }, { w: 40, r: 5, rest: 60, type: 'W' }, { w: 80, r: 8, rest: 60 }]).length, 'a warm-up in between: no rest is read across it');
  ok(one([{ w: 80, r: 8, rest: 0 }, { w: 60, r: 6, drop: 1, work: 20 }, { w: 80, r: 8, rest: 120 }]).join() === '120', 'drop stages belong to their set: the rest starts after the last one');
  ok(one([{ w: 20, r: 10, side: 'L', rest: 0 }, { w: 20, r: 10, side: 'R', rest: 0 }, { w: 20, r: 10, side: 'L', rest: 90 }, { w: 20, r: 10, side: 'R', rest: 0 }]).join() === '90', 'Left then Right is one set, never a rest in the middle');
  ok(one([{ w: 20, r: 10, side: 'L', rest: 0 }, { w: 20, r: 10, side: 'R', rest: 0, work: 0 }, { w: 20, r: 10, side: 'L', rest: 90, work: 80 }, { w: 20, r: 10, side: 'R', rest: 0, work: 0 }]).join() === '90', 'both sides ticked with one tap: the work of both is taken off');
  const P = boot(); workout(P, 3, [['plank', [{ w: 0, r: 60, rest: 0 }, { w: 0, r: 60, rest: 45 }]]]); ok(P.AthleteStyle.restsOf(P.c.sessions[0].exercises[0])[0].s === 45, 'a hold takes its seconds, not 3 s a rep');
  const O = boot(); O.c.sessions.push({ id: 'o', date: back(3), start: back(3), exercises: [{ exId: 'bench', sets: [{ w: 80, r: 8, done: true }, { w: 80, r: 8, done: true }] }] }); ok(!O.AthleteStyle.restsOf(O.c.sessions[0].exercises[0]).length, 'old sets without a tick time: nothing, no error'); }

{ // a workout with a recording (js/workout-log.js): the measured rests are used, whatever the ticks say
  const A = boot(); workout(A, 3, [['bench', [{ w: 80, r: 8, rest: 0 }, { w: 80, r: 8, rest: 120 }, { w: 80, r: 8, rest: 120 }, { w: 80, r: 8, rest: 120 }]]]); const s = A.c.sessions[0], x = s.exercises[0]; x.sets.forEach((z, i) => { z.id = 'r' + i; });
  s.rec = { v: 1, s: { r0: [null, '1'], r1: [30, 's', 28], r2: [95, 'e'], r3: [700, 'p'] }, t: {}, live: 100 }; const l = A.AthleteStyle.restsOf(x, s);
  ok(l.map(r => r.s).join() === '30,95' && l[0].how === 's' && l[0].a === x.sets[0] && l[0].b === x.sets[1], 'recorded: skipped after 30 s = 30 s; the pause is not a rest'); ok(A.AthleteStyle.restsOf(x).map(r => r.s).join() === '120,120,120', '… without the workout at hand: from the ticks, as before'); }

// ---- 3. what short rests cost: seen when it is there, said to be fine only when that is clear
{ const mk = lose => { const A = boot(); for(let i = 0; i < 14; i++){ const sh = i % 2, R = sh ? 45 : 170, l = sh ? lose : 1; workout(A, 3 + i * 4, [['bench', [{ w: 80, r: 12, rest: 0 }, { w: 80, r: 12 - l, rest: R }, { w: 80, r: 12 - 2 * l, rest: R }]]]); } return A; };
  const a = mk(3), b = mk(1), r = a.AthleteStyle.rest(); ok(r.cost.length === 1 && r.cost[0].reps === 2 && !r.holds.length, `cost: 2 more reps lost after short rests (${JSON.stringify(r.cost)})`);
  ok(a.AthleteStyle.timer('bench') >= 180, `timer: a short rest that costs reps is not copied (${a.AthleteStyle.timer('bench')} s)`);
  ok(b.AthleteStyle.rest().holds.length === 1 && !b.AthleteStyle.rest().cost.length, 'cost: the reps hold after short rests → said'); 
  const n = boot(); for(let i = 0; i < 14; i++){ const sh = i % 2, R = sh ? 45 : 170; workout(n, 3 + i * 4, [['bench', [{ w: 80, r: 12, rest: 0 }, { w: 80, r: 10 + (i % 4 < 2 ? 3 : -4), rest: R }, { w: 80, r: 9 + (i % 3 - 1) * 4, rest: R }]]]); }
  ok(!n.AthleteStyle.rest().holds.length && !n.AthleteStyle.rest().cost.length, 'cost: reps all over the place → neither is claimed'); }

// ---- 4. Training style
const many = (A, n, f) => { for(let i = 0; i < n; i++) workout(A, 3 + (n - 1 - i) * 4, f(i)); return A.AthleteStyle.train(); };
{ const A = boot({ groups: { chest: 40, back: 40 } }), t = many(A, 14, i => [['bench', sets(3, 80 + 2.5 * Math.floor(i / 4), 5 + i % 4, 180, j => ({ type: j === 2 ? 'F' : 'N' }))], ['curl', sets(2, 15, 10, 90)]]);
  ok(t.sets === 5 && t.exs === 2 && t.mins === 60 && t.n === 14, `volume: 5 sets, 2 exercises, 60 min (${JSON.stringify([t.sets, t.exs, t.mins])})`); ok(t.load.k === 'same', 'weight: straight sets');
  ok(t.prog.k === 'reps', `progress: reps first, then a step up in weight (${JSON.stringify(t.prog)})`); ok(t.fail.pct === 20 && t.fail.last, `failure: one set in five, the last one (${JSON.stringify(t.fail)})`);
  ok(t.big === 60 && t.first === 'big', 'big lifts: 60 % of the sets, done first'); ok(t.variety.k === 'steady' && t.variety.n === 2 && t.reps.zones.reduce((a, b) => a + b, 0) === 100, 'variety and reps add up');
  ok(!t.extras.length && t.rir === undefined && t.lately === undefined, 'nothing is said about extras, RIR or a change that is not there'); }
{ const up_ = many(boot(), 8, () => [['bench', [60, 70, 80].map(w => ({ w, r: 8, rest: 120 }))]]), dn = many(boot(), 8, () => [['bench', [90, 80, 70].map(w => ({ w, r: 8, rest: 120 }))]]), mx = many(boot(), 8, i => [['bench', (i % 2 ? [60, 80, 70] : [80, 60, 90]).map(w => ({ w, r: 8, rest: 120 }))]]);
  ok(up_.load.k === 'up' && dn.load.k === 'down' && mx.load.k === 'mixed', 'weight: building up, heaviest first and no pattern are told apart'); }
{ const lo = many(boot(), 12, i => [['bench', sets(3, 60 + i * 2.5, 8, 120)]]), as = many(boot(), 12, i => [['assist', sets(3, 40 - i * 2.5, 8, 120)]]); ok(lo.prog.k === 'load', 'progress: more weight every time'); ok(as.prog.k === 'load' && as.prog.kg === 11, 'progress: less help on an assisted machine is more weight'); }
{ const t = many(boot(), 12, i => [['lateral', [{ w: 5, r: 15, type: 'W', rest: 0 }, ...sets(3, 10, 15, 60), { w: 6, r: 12, drop: 1 }]], ['bench', sets(3, 80, 8, 120, () => ({ rir: 2 }))]]);
  ok(t.first === 'small' && t.extras.map(e => e.k).join() === 'warm,drop' && t.extras[0].pct === 100, `extras: warm-ups and drop sets; small lifts first (${JSON.stringify(t.extras)})`); ok(t.rir === 2 && !t.fail, 'effort: 2 reps left; no failure marked → not "0 % to failure"'); ok(t.sets === 6, 'warm-ups and drop stages are not extra working sets'); }
{ const t = many(boot(), 14, i => [['bench', sets(i >= 7 ? 6 : 3, 80, 8, 120)], ['row', sets(3, 80, 8, 120)]]); ok(t.lately && t.lately.now === 9 && t.lately.was === 6, `lately: more sets per workout (${JSON.stringify(t.lately)})`); }

{ const P = [['bench', 'ohp', 'pushdown'], ['row', 'assist', 'curl'], ['squat', 'deadlift', 'legext']], run = f => many(boot(), 12, i => f(i).map(id => [id, sets(3, 40, 8, 100)])).split;
  ok(run(i => P[i % 3]) === 'ppl' && run(i => i % 2 ? [...P[0].slice(0, 2), ...P[1].slice(0, 2)] : P[2]) === 'ul' && run(() => ['bench', 'row', 'squat']) === 'full', 'split: push-pull-legs, upper-lower and full body are told apart'); ok(run(i => P[i % 2]) === null, 'split: push and pull without any legs gets no name'); }
{ const mk = id => many(boot(), 10, () => [['curl', sets(3, 15, 10, 60)], [id, sets(3, 20, 10, 60)]]);
  ok(mk('mypec').big === 0 && mk('mypress').big === 50, 'an own exercise is a big lift only with two muscles or more');
  const A = boot(), t = many(A, 10, () => [['curl', sets(3, 15, 10, 60)], ['c_gone', sets(3, 20, 10, 60)]]); ok(t.big === 0 && t.gear.length === 1 && t.gear[0].k === 'free' && t.gear[0].pct === 100 && t.sets === 6, 'a deleted own exercise counts as sets, but not as a chest machine'); ok(!A.AthleteStyle.rest().big, '… nor as a big lift in the rests'); }

// ---- 5. who gets nothing, and what is left out
{ const A = boot(); ok(A.AthleteStyle.train() === null && A.AthleteStyle.rest() === null && A.AthleteStyle.timer('bench') === null && !A.AthleteStyle.ai(true).length && !A.AthleteStyle.cards().html, 'a new user: nothing, no hint, default timers');
  for(let i = 0; i < 3; i++) workout(A, 3 + i * 4, [['bench', sets(6, 80, 8, 60)]]); ok(A.AthleteStyle.rest() === null && /styNone/.test(A.AthleteStyle.cards().html), '3 workouts are too few: a hint says what is missing'); }
{ const A = boot(); for(let i = 0; i < 6; i++) workout(A, 3 + i * 4, [['bench', sets(4, 80, 8, 120)]]); for(let i = 0; i < 6; i++) workout(A, 4 + i * 4, [['bench', sets(4, 40, 8, 30)]], { light: true }); workout(A, 100, [['bench', sets(9, 40, 8, 30)]]);
  const r = A.AthleteStyle.rest(); ok(r.w === 6 && near(r.s, 120, 5), 'Light Weeks and workouts older than 12 weeks are left out');
  A.c.sessions[0].exercises.push({ exId: 'curl', attempt: true, sets: [{ w: '30', r: '1', done: true, at: 1 }, { w: '32', r: '1', done: true, at: 2e5 }] }, { exId: 'curl', sets: [] }, { exId: 'curl', sets: [{}, { done: true, r: 'x' }] }); A.AthleteStyle._clear(); ok(A.AthleteStyle.rest().s === r.s && !!A.AthleteStyle.train(), 'a 1RM attempt and damaged records change nothing and break nothing'); }
{ const A = boot({ profile: { gymStyle: 'high' }, groups: { chest: 8, back: 8 } }); for(let i = 0; i < 8; i++) workout(A, 3 + i * 4, [['bench', sets(3, 100, 5, 200, () => ({ type: 'F' }))]]);
  const t = A.AthleteStyle.train(); ok(t.k === 'high' && t.own && t.readK === 'low', 'their own choice wins; what the workouts say is kept next to it'); ok(/styYours/.test(A.AthleteStyle.cards().html), '… and the card says both');
  A.off.push('tstyle'); ok(!/data-sty="tstyle"/.test(A.AthleteStyle.cards().html) && !A.AthleteStyle.ai(true).some(x => /training style/.test(x)) && A.gymStyle().read === null, 'Not Right on Training Style: no card, not with the coaches, suggestions stop reading it'); }
// the Intensity reading uses the rest really taken: the timer says 3:00, they start after a minute
{ const A = boot({ groups: { chest: 40 } }); for(let i = 0; i < 8; i++) workout(A, 3 + i * 4, [['bench', sets(4, 60, 10, 60)]]); ok(A.gymStyleRead().rest === 60, `Intensity: 60 s of real rest, not the timer's 180 (${A.gymStyleRead().rest})`);
  A.c.sessions.forEach(s => s.exercises.forEach(x => x.sets.forEach(z => { delete z.at; }))); ok(A.gymStyleRead().rest === 180, 'Intensity: no tick times → the timer, as before'); }
console.log(fails ? `\n${fails} check(s) failed, ${passes} passed.` : `\nAll ${passes} style checks passed.`); process.exit(fails ? 1 : 0);
