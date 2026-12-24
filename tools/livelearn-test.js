#!/usr/bin/env node
// The rest curve and the hidden effort (js/athlete/livelearn.js) on pretend lifters whose TRUE curve is known: found again when it is there, silent when it is not, and
// switched off by itself when it stops being right. Uses the real recorder's reader (js/workout-log.js) and the real grey numbers (setMemory, js/gym.js).
// Offline, no browser. Run: node tools/livelearn-test.js      Exit code 1 = a rule broke.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0, passes = 0; const ok = (c, m) => { if(c){ passes++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } }, J = JSON.stringify, near = (a, b, t) => Math.abs(a - b) <= t;
const gym = read('js/gym.js'), cut = (a, b) => { const i = gym.indexOf(a), j = gym.indexOf(b, i); if(i < 0 || j < 0){ console.log(`FAIL  js/gym.js: "${a}" … "${b}" not found`); process.exit(1); } return gym.slice(i, j); };
const SRC = [cut('function exMain(', 'function newSet('), cut('const SX_KEYS', '// the reps hint from a suggestion'), read('js/workout-log.js'), read('js/athlete/livelearn.js')].join('\n;\n') + '\n;this.__A = { WorkoutLog, LiveLearn, setMemory, exTired };';
const dk = d => d.toLocaleDateString('en-CA'), TODAY = dk(new Date()), back = n => { const x = new Date(TODAY + 'T12:00:00'); x.setDate(x.getDate() - n); return dk(x); };
const EX = { bench: ['barbell', { chest_mid: 60, triceps: 40 }], row: ['barbell', { lats: 60, biceps: 20 }], curl: ['dumbbell', { biceps: 100 }], plank: ['bodyweight', { abs: 100 }] };
function boot(){ const c = { console: { log(){}, warn(...x){ console.log('WARN', ...x); } }, Date, Math, JSON, Object, Array, Set, Map, WeakMap, String, Number, Promise, isFinite, isNaN, RegExp, setTimeout(){}, active: null, sessions: [], profile: {}, HEADS: {}, todayKey: () => TODAY, exById: id => ({ id, e: (EX[id] || ['machine'])[0], mu: (EX[id] || [0, {}])[1], m: 'x' }),
    isHold: id => id === 'plank', isCardio: () => false, gymBwDash: () => false, loadOf: (id, w) => +w || 0, e1rm: (w, r) => w * (1 + r / 30), r25: x => Math.round(x / 2.5) * 2.5, exCalibOk: () => true, GymIntel: { light: () => new Set() }, RecoveryCore: { effortOf: s => s.effort10 || null } };
  vm.createContext(c); vm.runInContext(SRC, c); return Object.assign(c.__A, { c }); }
// numbers that look random but are the same on every run
const rng = seed => { let s = seed * 7919 + 13; const u = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; for(let i = 0; i < 9; i++) u(); return { u, g: () => Math.sqrt(-2 * Math.log(u() + 1e-9)) * Math.cos(6.283 * u()) }; };
// a pretend lifter: per workout [[exId, weight, first reps, sets]], rest(i, j) in seconds, kept(T, exId) = the true share of reps that comes back, noise in reps. rec = with a recording (exact rests and set lengths)
function lifter(o){ const A = boot(), R = rng(o.seed || 1), N = o.n || 40; for(let i = 0; i < N; i++){ let T = Date.parse(back((N - i) * 2) + 'T18:00:00'); const day = back((N - i) * 2), rec = { v: 1, s: {}, t: {}, live: 100 }, hard = o.hard ? o.hard(i, R) : 0, xs = (o.list || [['bench', 80, 10, 4], ['row', 70, 10, 4]]).map(([exId, w, r0, k], xi) => { let r = r0 + Math.round(R.g() * (o.day == null ? .6 : o.day)); const sets = []; T += 240e3;
      for(let j = 0; j < k; j++){ const rest = j ? Math.max(20, Math.round(o.rest(i, j, R) * (1 + .3 * hard * (o.fx ? 1 : 0)))) : 0; if(j) r = Math.max(1, Math.round(r * o.kept(rest, exId, i) - (o.fx ? .9 * hard : 0) + R.g() * (o.noise == null ? .5 : o.noise))); const work = Math.round(r * 3 * (1 + (o.fx ? .15 * hard : 0) + R.g() * .05)) + 6; T += (rest + work) * 1000; const id = `s${i}_${xi}_${j}`; sets.push({ id, type: 'N', w: String(w), r: String(r), done: true, at: T }); rec.s[id] = j ? [rest, 's', work] : [null, '1']; }
      return { exId, rest: 120, reps: '8-12', sets }; });
    A.c.sessions.push({ id: 'w' + i, date: day, start: day + 'T18:00:00', end: new Date(T).toISOString(), clock0: Date.parse(day + 'T18:00:00'), exercises: xs, ...(o.old ? {} : { rec }), ...(o.rate ? { effort10: o.rate(i, hard, R) } : {}) }); }
  return A; }
const curve = (D, tau) => T => 1 - D * Math.exp(-(T - 120) / tau), mix = l => (i, j, R) => l[Math.floor(R.u() * l.length)] + Math.round(R.g() * 4);

// ---- 1. a lifter whose rests matter
{ const A = lifter({ rest: mix([45, 90, 150, 210]), kept: curve(.18, 120) }), L = A.LiveLearn, t = L.tests(); ok(t.curve.on && t.rest.on, `rests matter: both tests are won (${J([t.curve, t.rest])})`);
  const k = [45, 90, 180].map(T => L.keep('bench', T)), w = [45, 90, 180].map(curve(.18, 120)); ok(k.every((v, i) => near(v, w[i], .07)), `the curve is found again: ${k.map(v => Math.round(v * 100) + ' %')} (true: ${w.map(v => Math.round(v * 100) + ' %')})`);
  const c = L.curve('bench'); ok(c && c.by[60] < c.by[120] && c.by[120] < c.by[180] && !c.by[240 + 1] && c.sure === 'sure', `for the profile: ${J(c)}`);
  const a = L.next('bench', { w: 80, r: 10 }, 80, 45), b = L.next('bench', { w: 80, r: 10 }, 80, 200), d = L.next('bench', { w: 80, r: 10 }, 70, 200); ok(a < b && near(a, 6.6, .8) && near(b, 9, .8) && d > b + 3, `the next set after 45 s, after 3:20, and lighter: ${[a, b, d].map(v => v.toFixed(1))}`);
  const n = L.need('bench'); ok(n >= 150 && n <= 210, `the shortest rest that keeps 9 of 10 reps: ${n} s (true: 190 s)`); ok(L.need('curl') === null && L.keep('curl', 60) !== null && L.curve('curl') === null, 'an exercise never done: no own curve, no own rest'); }
{ const A = lifter({ rest: mix([45, 90, 150, 210]), kept: curve(.18, 120), old: true }), t = A.LiveLearn.tests(); ok(t.curve.on && t.rest.on, `workouts from before the recorder count too, estimated (${J(t.rest)})`); }

// ---- 2. the owner's cousin: always about 30 s, and his reps hold
{ const A = lifter({ rest: (i, j, R) => 30 + Math.round(R.g() * 5), kept: () => .97, noise: .3 }), L = A.LiveLearn; ok(L.need('bench') === 30, `30 s keeps his reps: the timer may go to a real 30 s (${L.need('bench')})`); const t = L.tests(); ok(!t.rest.on, 'nothing is claimed about longer rests he never took'); ok(L.curve('bench') === null, '… and no curve is shown'); }
{ const A = lifter({ rest: (i, j, R) => 30 + Math.round(R.g() * 5), kept: () => .7, noise: .3 }), L = A.LiveLearn; ok(L.need('bench') === null, '30 s that costs a third of the reps is not called enough'); const v = L.next('bench', { w: 80, r: 10 }, 80, 30); ok(v && near(v, 7, .6), `his own drop is learned: 10 reps, then about ${v && v.toFixed(1)}`); }

// ---- 3. silent when there is nothing to find
{ let c = 0, r = 0, e = 0; const N = 30; for(let s = 1; s <= N; s++){ const A = lifter({ seed: s, rest: mix([60, 120, 180]), kept: () => .9, noise: 1.2, hard: (i, R) => R.g(), rate: (i, h, R) => Math.max(1, Math.min(10, Math.round(6 + R.g() * 1.5))) }), t = A.LiveLearn.tests(); if(t.rest.on) r++; if(t.effort.on) e++; if(t.curve.on) c++; }
  ok(r <= 4, `the length of the rest does not matter: claimed in ${r} of ${N} lifters`); ok(e <= 4, `the rating has nothing to do with the workout: hidden effort switched on in ${e} of ${N}`); ok(c >= N * .6, `the same drop every time still beats "your best set" as the grey number (${c} of ${N})`); }
{ const A = lifter({ n: 5, rest: mix([60, 120]), kept: curve(.2, 120) }); ok(!A.LiveLearn.tests().curve.on && A.LiveLearn.next('bench', { w: 80, r: 10 }, 80, 60) === null, 'few workouts: everything stays as it is today'); ok(boot().LiveLearn.tests().curve.on === false && boot().LiveLearn.need('bench') === null, 'no workouts at all: no error'); }

// ---- 4. it switches itself off
{ const f = i => T => 1, A = lifter({ n: 80, rest: mix([45, 90, 150, 210]), kept: (T, id, i) => i < 50 ? curve(.18, 120)(T) : 1, noise: .4 }), L = A.LiveLearn; const all = A.c.sessions; A.c.sessions = all.slice(0, 50); L._clear(); ok(L.tests().rest.on, 'in use after 50 workouts'); A.c.sessions = all; L._clear(); ok(!L.tests().rest.on || L.keep('bench', 45) > .9, `their body changed (reps hold now): off, or learned anew (${J(L.tests().rest)})`); }

// ---- 5. hidden effort
{ const A = lifter({ n: 60, fx: true, rest: (i, j, R) => 120 + Math.round(R.g() * 8), kept: () => .95, noise: .4, hard: (i, R) => R.g(), rate: (i, h, R) => Math.max(1, Math.min(10, Math.round(6 + 1.6 * h + R.g() * .7))) }), L = A.LiveLearn, t = L.tests(); ok(t.effort.on, `slower reps, bigger drops, longer rests tell how hard it felt (${J(t.effort)})`);
  const s = A.c.sessions.slice(20).map(x => [L.effort(x), x.effort10]).filter(x => x[0]), m = l => l.reduce((a, b) => a + b, 0) / l.length, x = s.map(v => v[0].h), y = s.map(v => v[1]), r = m(x.map((v, i) => (v - m(x)) * (y[i] - m(y)))) / Math.sqrt(m(x.map(v => (v - m(x)) ** 2)) * m(y.map(v => (v - m(y)) ** 2))); ok(r > .6, `it goes with their own ratings (r = ${r.toFixed(2)})`); ok(s.every(v => v[0].step >= 1 && v[0].step <= 10), 'a step of the same slider'); }

// ---- 5b. how much being tired costs THIS lifter: curls sometimes first, sometimes after rows and presses; beta = their true share of the general estimate
{ const tired = (beta, seed) => { const A = boot(), R = rng(seed); for(let i = 0; i < 60; i++){ const day = back((60 - i) * 2); let T = Date.parse(day + 'T18:00:00'); const order = i % 2 ? ['curl', 'row', 'bench'] : ['row', 'bench', 'curl'], s = { id: 'w' + i, date: day, start: day + 'T18:00:00', clock0: T, exercises: [] };
      order.forEach(id => { const x = { exId: id, rest: 90, sets: [] }; s.exercises.push(x); for(let j = 0; j < 4; j++){ T += 150e3; x.sets.push({ id: `${i}${id}${j}`, type: 'N', w: '20', r: '10', done: true, at: T }); if(!j){ const E = 20 * (1 + 14 / 30) * (1 - beta * A.exTired(s, s.exercises.length - 1, true) / 100) * (1 + R.g() * .012); x.sets[0].r = String(Math.max(1, Math.round(30 * (E / 20 - 1) * 2) / 2)); } } }); A.c.sessions.push(s); }
    return A.LiveLearn; };
  const a = tired(.2, 3), t = a.tests(); ok(t.tired.on && a.tire() < .6, `hardly weaker when tired: the estimate shrinks to their own (${a.tire().toFixed(2)} of it, true .2; ${J(t.tired)})`); let n = 0; for(let s = 1; s <= 10; s++) if(tired(1, s).tests().tired.on) n++; ok(n <= 1, `as tired as the estimate says: nothing changes (switched on in ${n} of 10)`); }

// ---- 6. what is left out, damaged data, speed
{ const A = lifter({ rest: mix([60, 120]), kept: () => .9 }), L = A.LiveLearn, S = A.c.sessions, n = s => L.pairs(s).length; ok(n(S[0]) === 6, 'three rests on each of two exercises'); const c = f => { const s = JSON.parse(J(S[3])); f(s); return n(s); };
  ok(c(s => { s.exercises[0].ss = 'a'; }) === 3 && c(s => { s.exercises[0].attempt = 1; }) === 3 && c(s => { s.exercises[0].exId = 'plank'; }) === 3, 'supersets, 1RM attempts and holds are left out'); ok(c(s => { s.exercises[0].sets[1].w = '72.5'; }) === 6 && c(s => { s.exercises[0].sets[1].w = '30'; }) === 4, 'another weight is converted; a completely different one is not compared');
  ok(c(s => { delete s.rec; s.exercises[0].sets.forEach(z => { delete z.at; }); }) === 3 && n({ exercises: [null, { sets: 5 }, {}] }) === 0, 'old or damaged workouts: no error'); }
{ const A = lifter({ n: 200, list: [['bench', 80, 10, 4], ['row', 70, 10, 4], ['curl', 14, 12, 3], ['x1', 40, 12, 3], ['x2', 40, 12, 3]], rest: mix([60, 120, 180]), kept: curve(.15, 180) }), t0 = Date.now(); A.LiveLearn.tests(); const ms = Date.now() - t0; ok(ms < 1500, `200 workouts in ${ms} ms, once per change`); }
console.log(fails ? `\n${fails} check(s) failed, ${passes} passed.` : `\nAll ${passes} live-learning checks passed.`); process.exit(fails ? 1 : 0);
