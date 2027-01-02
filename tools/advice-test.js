#!/usr/bin/env node
// Suggested against done (pure, no browser): the real js/athlete/advice.js with hand-worked answers. Run: node tools/advice-test.js   (exit 1 = a check failed)
// Covers: reading rep ranges, the judge at its exact limits, body weight and assisted machines, reps in reserve, where a suggestion comes from (recorder, scorecard),
// what is never judged, the counts, the plan's reps / sets / rests / grey numbers, damaged records, and that nothing is changed.
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.resolve(__dirname, '..');
let fails = 0, n = 0; const ok = (c, m) => { n++; if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } }, J = JSON.stringify;
const DAY = 864e5, T0 = Date.UTC(2026, 11, 1, 18), iso = ms => new Date(ms).toISOString();
function make(o){ const c = { console, sessions: [], isHold: id => id === 'plank', isCardio: id => id === 'run', gymIsAssist: id => id === 'assist_dip',
    loadOf: (id, w) => id === 'assist_dip' ? Math.max(0, 80 - w) : id === 'dips' ? 80 + (+w || 0) : +w || 0,
    Lat: { unitW: (x, z) => x.cv && x.cv.l === 'total' && !z.side ? (+z.w || 0) / 2 : +z.w || 0 }, ...o }; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(root, 'js/athlete/advice.js'), 'utf8') + '\n;this.A = AdviceCheck;', c); return c; }
let id = 0; const set = (w, r, o) => ({ id: 'z' + ++id, w: String(w), r: String(r), done: true, type: 'N', ...o }), ex = (exId, reps, sets, o) => ({ exId, reps, rest: 120, sets, ...o }), ses = (k, exercises, o) => ({ id: 's' + k, date: iso(T0 + k * DAY).slice(0, 10), start: iso(T0 + k * DAY), exercises, ...o });
const plain = v => JSON.parse(J(v)), c = make(), A = c.A, v = (q, sets, plan, load) => { const j = A.judge(q, sets, plan, load); return j && j.v; };

// 1. rep ranges
[['6-8', [6, 8]], ['6–8', [6, 8]], [' 10 - 15 ', [10, 15]], ['12', [12, 12]], [7, [7, 7]], ['12-8', [8, 12]], ['', null], [null, null], ['failure', null], ['0', null], ['5-8 reps', null], [undefined, null]].forEach(([a, b]) => ok(J(plain(A.range(a))) === J(b), `range ${J(a)} → ${J(b)}`));

// 2. the judge, at its limits: asked 100 kg x 8-10
const Q = { w: 100, r: '8-10' }; ok(v(Q, [{ w: 100, r: 8 }]) === 'fits' && v(Q, [{ w: 100, r: 10 }]) === 'fits', 'did it: fits'); ok(v(Q, [{ w: 100, r: 7 }]) === 'fits', 'one rep short still fits'); ok(v(Q, [{ w: 100, r: 6 }]) === 'heavy', 'two reps short = too heavy');
ok(v(Q, [{ w: 100, r: 13 }]) === 'fits' && v(Q, [{ w: 100, r: 14 }]) === 'light', 'three reps over fits, four = too light'); ok(v(Q, [{ w: 100, r: 5 }, { w: 90, r: 14 }]) === 'fits', 'the best set of the day decides, not the first');
{ const j = A.judge(Q, [{ w: 110, r: 8 }]); ok(j.v === 'light' || j.could === 12, `a heavier set is worked back to the suggested weight (110x8 = about ${j.could} at 100)`); ok(j.took === false && j.direct === false, 'another weight: not taken, not direct'); }
ok(A.judge(Q, [{ w: 102.5, r: 8 }]).took === true && A.judge(Q, [{ w: 102.5, r: 8 }]).direct === false, 'within 3 %: they took the advice'); ok(A.judge(Q, [{ w: 100, r: 8 }]).direct === true, 'the same weight: direct proof');
ok(A.judge({ w: 5, r: 10 }, [{ w: 4.5, r: 10 }]).took === true && A.judge({ w: 5, r: 10 }, [{ w: 4, r: 10 }]).took === false, 'light weights: half a kilo is the same weight, a whole one is not');
ok(v({ w: 7, r: 6 }, [{ w: 7, r: 6 }], '12-20') === 'fits', '"do 6 again" is judged on the 6 that were asked, not on the 12 of the plan'); ok(v({ w: 30, r: 10 }, [{ w: 30, r: 15 }], '10-15') === 'fits', 'reaching the top of the plan is no "too light"');
ok(v({ w: 100, r: 8 }, [{ w: 100, r: 6, rir: 2 }]) === 'fits' && v({ w: 100, r: 8 }, [{ w: 100, r: 6, rir: '' }]) === 'heavy', 'reps in reserve count when they were typed, an empty box is not read as 0 extra'); ok(v({ w: 100, r: 8 }, [{ w: 100, r: 6, rir: -3 }]) === 'heavy', 'a damaged negative reserve changes nothing');
ok(A.judge({ w: 100, r: 8 }, [{ w: 20, r: 1 }]).could === 0, 'never a negative number of reps');

// 3. body weight and assisted machines
const bw = w => 80 + w, as = w => Math.max(0, 80 - w); ok(v({ w: 0, r: 10 }, [{ w: 0, r: 10 }], null, bw) === 'fits' && v({ w: 0, r: 10 }, [{ w: 0, r: 7 }], null, bw) === 'heavy' && v({ w: 0, r: 8 }, [{ w: 0, r: 12 }], null, bw) === 'light', 'body weight (0 kg) is judged on reps');
ok(v({ w: 10, r: 8 }, [{ w: 0, r: 15 }], null, bw) === 'fits', '+10 kg asked, body weight x15 done: the whole load counts'); ok(v({ w: 20, r: 8 }, [{ w: 30, r: 8 }], null, as) === 'heavy' && v({ w: 30, r: 8 }, [{ w: 20, r: 8 }], null, as) === 'light', 'assisted: less help is harder, not easier');
ok(A.judge({ w: 0, r: 8 }, [{ w: 0, r: 8 }]) === null, '0 kg on a normal exercise says nothing'); ok(A.judge({ w: 90, r: 8 }, [{ w: 20, r: 8 }], null, as) === null, 'more help than they weigh: no answer, no crash');

// 4. nothing to judge → null, never a miss
[[null, [{ w: 1, r: 1 }]], [{ w: 50, r: 8 }, []], [{ w: 50, r: 8 }, null], [{ w: null, r: 8 }, [{ w: 50, r: 8 }]], [{ w: '', r: 8 }, [{ w: 50, r: 8 }]], [{ w: 50, r: '' }, [{ w: 50, r: 8 }]], [{ w: -5, r: 8 }, [{ w: 50, r: 8 }]], [{ w: 50, r: 8 }, [{ w: 50, r: 0 }]], [{ w: 'x', r: 8 }, [{ w: 50, r: 8 }]], [{ w: 50, r: 8 }, [null, { w: 'abc', r: 5 }]]].forEach(([q, s]) => ok(A.judge(q, s) === null, `no answer for ${J(q)} against ${J(s)}`));

// 5. where a suggestion comes from
{ const S = [ses(1, [ex('bench', '6-8', [set(80, 7)])]), ses(3, [ex('bench', '6-8', [set(82.5, 6)]), ex('row', '8-12', [set(60, 10)])])];
  const tl = { s3: { e: [[0, 'a', 'x'], [5, 'g', 'bench', 82.5, '6-8', 'increase'], [9, 's', 'z', 'bench']] } }, list = [{ ex: 'row', at: T0 + 1 * DAY + 1e6, w: 60, r: 8, rg: '8-12', act: 'reps' }, { ex: 'bench', at: T0 + 1 * DAY + 1e6, w: 70, r: 6, rg: '6-8', act: 'reps' }, { ex: 'row', at: T0 + 9 * DAY, w: 99, r: 8, act: 'late' }];
  const d = make({ sessions: S, WorkoutLog: { timeline: id => tl[id] || null, rows: () => [] }, AthleteScore: { _list: () => list } }), R = plain(d.A.rows());
  ok(R.length === 2 && R[0].id === 'bench' && R[0].kg === 82.5 && R[0].from === 'live' && R[0].act === 'increase', 'the recorder comes first: what was said during the workout'); ok(R[1].id === 'row' && R[1].kg === 60 && R[1].from === 'after the workout before', 'else what was written down after the workout before; a later note is never used');
  ok(R[0].did === '82.5x6' && R[0].plan === '6-8' && R[0].date === S[1].date, 'a row says the plan, the suggestion and what was done');
  const e = make({ sessions: [ses(3, [ex('row', '5-8', [set(60, 7)])])], AthleteScore: { _list: () => list } }); ok(e.A.rows().length === 0, 'trained in other reps than it was meant for: no test'); ok(make({ sessions: S }).A.rows().length === 0, 'without the recorder and the scorecard: nothing, no crash');
  const b = make({ sessions: S, WorkoutLog: { timeline(){ throw new Error('x'); }, rows(){ throw new Error('x'); } }, AthleteScore: { _list(){ throw new Error('x'); } } }); ok(b.A.rows().length === 0 && b.A.summary().n === 0 && b.A.rests().n === 0, 'a broken helper is unknown, not a crash'); }

// 6. what is left out, and how sets are read
{ const say = (w, r, act) => () => ({ w, r, act: act || 'reps' }), one = (x, q, o) => make({ sessions: [ses(1, [x], o)] }).A.rows({ suggest: q });
  ok(one(ex('bench', '8', [set(80, 8)]), say(80, 8)).length === 1, 'a normal exercise is one row'); ok(!one(ex('plank', '60', [set(0, 60)]), say(0, 60)).length && !one(ex('run', '20', [set(1, 20)]), say(1, 20)).length, 'timed holds and cardio are left out'); ok(!one(ex('bench', '8', [set(60, 8)]), say(80, 8), { light: true }).length, 'a Light Week is left out');
  ok(!one(ex('bench', '8', [set(80, 8)]), say(70, 8, 'light')).length, 'Light Week advice is left out'); ok(!one(ex('bench', '8', [set(40, 8, { type: 'W' }), set(80, 8, { done: false }), set(80, 8, { skip: true }), set(60, 12, { drop: true })]), say(80, 8)).length, 'warm-ups, drop stages, skipped and unfinished sets prove nothing');
  ok(one(ex('fly', '10', [set(10, 10, { side: 'L' }), set(10, 2, { side: 'R' })]), say(10, 10))[0].v === 'fits', 'a Left / Right pair counts once'); ok(one(ex('db', '10', [set(40, 10)], { cv: { l: 'total', n: 2 } }), say(20, 10))[0].v === 'fits', 'a typed total is read per dumbbell');
  ok(one(ex('bench', '8', [set(80, 8)]), () => { throw new Error('x'); }).length === 0, 'a suggestion that fails is left out'); const twice = make({ sessions: [ses(1, [ex('bench', '8', [set(80, 8)]), ex('bench', '8', [set(60, 8)])])] }).A.rows({ suggest: say(80, 8) }); ok(twice.length === 1 && twice[0].v === 'fits', 'the same exercise twice in a workout is one test, its first time'); }

// 7. the counts add up
{ const P = [[100, 8, 100, 8], [100, 8, 100, 5], [100, 8, 100, 15], [100, 8, 80, 8], [100, 8, 100, 9]], S = P.map((p, i) => ses(i, [ex(i % 2 ? 'row' : 'bench', i < 3 ? '8' : '8-10', [set(p[2], p[3])])])), d = make({ sessions: S }), F = S.concat([ses(8, [ex('new', '8', [set(50, 20)])])]), sg = s => s.id === 's8' ? { w: 20, r: 8, act: 'first' } : { w: 100, r: 8, act: s.id === 's1' ? 'increase' : 'reps' };
  const a = plain(d.A.summary({ sessions: F, suggest: sg })); ok(a.n === 5 && a.fits === 2 && a.heavy === 2 && a.light === 1 && a.fitPct === 40, `5 suggestions: 2 fit, 2 heavy, 1 light (${J([a.n, a.fits, a.heavy, a.light])})`); ok(a.fits + a.heavy + a.light === a.n && a.took.n + a.notTaken.n === a.n && a.took.n === 4 && a.took.pct === 80, 'every row is in exactly one box; 4 of 5 took the weight');
  ['byPlannedReps', 'byKind', 'byExercise'].forEach(k => ok(a[k].reduce((t, r) => t + r.n, 0) === 5 && a[k].every(r => r.fits + r.heavy + r.light === r.n), k + ' adds up to the whole')); ok(a.firstGuesses.n === 1 && a.firstGuesses.light === 1, 'a first guess for a new exercise is counted apart'); ok(/Too few/.test(a.note), 'few suggestions: it says so');
  const z = plain(make().A.summary()); ok(z.n === 0 && z.fitPct === null && z.planSets.workouts === 0 && z.rest.n === 0 && !z.planReps.length, 'an empty app: zeros and unknowns, no percentages'); }

// 8. the plan's reps against the real ones
{ const mk = (id, reps, l, k) => ses(k, [ex(id, reps, l.map(r => set(50, r)))]), pr = S => plain(make({ sessions: S }).A.planReps());
  ok(pr([mk('a', '12-20', [7, 6], 1), mk('a', '12-20', [8, 7], 2)])[0].off === 'under', 'plan 12-20, really 7: under'); ok(pr([mk('a', '5-8', [12, 12], 1), mk('a', '5-8', [11, 12], 2)])[0].off === 'over', 'plan 5-8, really 12: over'); ok(pr([mk('a', '8-12', [7, 7], 1), mk('a', '8-12', [7, 7], 2)])[0].off === null, 'one rep under is not off the plan');
  ok(pr([mk('a', '12-20', [5, 5, 5, 5], 1)])[0].off === null && pr([mk('a', '12-20', [5], 1), mk('a', '12-20', [5], 2)])[0].off === null, 'one workout or three sets are too little to say it'); const ch = pr([mk('a', '12-20', [6, 6], 1), mk('a', '12-20', [6, 6], 2), mk('a', '5-8', [6, 6], 3), mk('a', '5-8', [7, 6], 4)])[0]; ok(ch.plan === '5-8' && ch.off === null && ch.workouts === 2 && ch.inRangePct === 100, 'the plan was changed: only the workouts with the new reps count');
  ok(pr([mk('plank', '60', [30, 30], 1), mk('plank', '60', [30, 30], 2)]).length === 0 && pr([mk('a', '', [5, 5], 1)]).length === 0, 'holds and cards without reps are left out'); }

// 9. sets, rests, grey numbers
{ const S = [ses(1, [ex('a', '8', [set(50, 8), set(50, 8)]), ex('b', '8', [set(50, 8), set(50, 8), set(50, 8), set(50, 8)])], { planned: [['a', 3], ['b', 3], ['c', 2], null, ['d']] }), ses(2, [ex('a', '8', [set(50, 8)])])], p = plain(make({ sessions: S }).A.planSets());
  ok(J(p) === J({ workouts: 1, asked: 8, done: 6, exercisesSkipped: 1, exercisesWithLess: 1, exercisesWithMore: 1 }), 'sets: asked 8, done 6, one skipped, one less, one more; a workout without a plan is unknown ' + J(p));
  const R = [[240, 's'], [120, 'r'], [130, 'e'], [60, 'l'], [900, 'p'], [null, 'f'], [200, 's', 1], [300, 's', 0, 'W']].map(([rest, how, kind, type]) => ({ xi: 0, rest, how, kind: kind || 0, type: type || 'N' })), q = plain(make({ sessions: [S[1]], WorkoutLog: { rows: () => R, timeline: () => null } }).A.rests());
  ok(q.n === 4 && q.askedSeconds === 120 && q.nearPct === 50 && q.longerPct === 25 && q.shorterPct === 25, 'rests: pauses, other exercises, warm-ups and unknown ones are left out ' + J(q));
  const g = [set(80, 8), set(85, 8), set(80, 6), set(85, 6), set(80, 8)], G = plain(make({ sessions: [ses(1, [ex('bench', '8', g)], { rec: { s: { [g[0].id]: [60, 's', 20, 0, 1], [g[1].id]: [60, 's', 20, 0, [80, 8]], [g[2].id]: [60, 's', 20, 0, [80, 8]], [g[3].id]: [60, 's', 20, 0, [80, 8]], [g[4].id]: [60, 's'] } } })] }).A.grey()); ok(J(G) === J({ shown: 4, same: 1, more: 1, less: 1, mixed: 1 }), 'grey numbers: the same, more, less, and heavier for fewer reps ' + J(G)); }

// 10. damaged records, and nothing is ever changed
{ const bad = [null, {}, { start: 'nonsense', exercises: [] }, { id: 'q', start: iso(T0) }, ses(1, [null, {}, { exId: 'a' }, { exId: 'a', reps: '8', sets: [null, {}, { done: true }] }]), ses(2, [ex('bench', '8', [set(80, 8)])])], d = make({ sessions: bad }); let r = null; try{ r = d.A.summary({ suggest: () => ({ w: 80, r: 8, act: 'reps' }) }); }catch(e){ r = e.message; } ok(r && r.n === 1 && r.fits === 1, 'damaged workouts are stepped over, the good one still counts ' + J(r && r.n));
  const no = make({ sessions: 'x' }); ok(no.A.summary().n === 0, 'a workout list that is not a list reads as empty'); const S = [ses(1, [ex('bench', '8', [set(80, 8)])])], f = make({ sessions: S }), was = J(S); f.A.summary({ suggest: () => ({ w: 80, r: 8 }) }); ok(J(S) === was, 'it never changes a workout');
  ok(!/Store\s*\.\s*(save|big)|localStorage|innerHTML|toast\(|fetch/.test(fs.readFileSync(path.join(root, 'js/athlete/advice.js'), 'utf8')), 'the file has no saving, no screen and no network in it'); }
console.log(`\n${n - fails}/${n} suggested-against-done checks pass`); process.exit(fails ? 1 : 0);
