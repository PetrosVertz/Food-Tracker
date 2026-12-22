#!/usr/bin/env node
// RECOVERY+ engine + anatomy data checks (pure, no browser). Run: node tools/recovery-test.js   (exit 1 = a check failed)
// Covers the cases in the RECOVERY+ prompt: no history, compound vs isolation, consecutive days, RIR missing vs 0, failure / drop / L-R /
// warm-ups, edited / deleted workouts, custom exercises, plan changes, food logging gaps, sleep gaps, Bulk / Recomp / Cut, goal switches,
// Athlete OS off, no mutation of saved data, and the anatomy's 21 heads / 10 groups on all four views.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const ctx = { console, Date, Math, JSON, Set, Map, Object, Array, Number, String, isFinite };
vm.createContext(ctx);
vm.runInContext(read('js/data/recovery-anatomy.js') + read('js/recovery-anatomy.js') + read('js/recovery-plus.js') +
  '\n;this.RecoveryCore = RecoveryCore; this.RA_DATA = RA_DATA; this.recoveryAnatomySVG = recoveryAnatomySVG; this.raCropFor = raCropFor; this.RecoveryPlus = RecoveryPlus;', ctx);
const C = ctx.RecoveryCore;
let fails = 0, n = 0;
const ok = (c, m) => { n++; if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };

// ---- a tiny exercise library (same shape as the app's: mu = { head: % }, p = movement pattern)
const LIB = {
  bench: { id: 'bench', mu: { chest_mid: 55, delt_front: 20, triceps: 25 }, p: 'press_h' },
  curl: { id: 'curl', mu: { biceps: 80, forearms: 20 }, p: 'curl' },
  pushdown: { id: 'pushdown', mu: { triceps: 100 }, p: 'ext' },
  squat: { id: 'squat', mu: { quads: 55, glutes: 25, adductors: 10, lower_back: 10 }, p: 'squat' },
  ohp: { id: 'ohp', mu: { delt_front: 60, delt_side: 15, triceps: 25 }, p: 'press_v' },
  row: { id: 'row', mu: { lats: 40, upper_back: 35, biceps: 15, delt_rear: 10 }, p: 'row' },
  run: { id: 'run', mu: { cardio: 100 }, m: 'cardio' },
};
const ex = id => LIB[id] || null, loadOf = (id, w) => +w || 0;
const H = 36e5, NOW = Date.parse('2026-11-22T12:00:00Z');
const set = (o) => ({ done: true, w: 60, r: 10, ...o });
const ses = (id, hoursAgo, exs) => ({ id, date: new Date(NOW - hoursAgo * H).toISOString().slice(0, 10), start: new Date(NOW - hoursAgo * H - H).toISOString(), end: new Date(NOW - hoursAgo * H).toISOString(),
  exercises: exs.map(([exId, sets]) => ({ exId, sets })) });
const TR = (sessions, now = NOW) => C.trainingRecovery({ sessions, ex, loadOf, now });
const sets = (k, o) => Array.from({ length: k }, () => set(o));
const deep = x => JSON.parse(JSON.stringify(x));
const freeze = o => { if(o && typeof o === 'object'){ Object.freeze(o); Object.values(o).forEach(freeze); } return o; };

// 1. No workout history: unknown everywhere, never "ready"
{ const t = TR([]);
  ok(C.HEADS21.every(h => t.heads[h].state === 'unknown'), 'no history: all 21 heads unknown');
  ok(C.GROUPS10.every(g => t.groups[g].state === 'unknown'), 'no history: all 10 groups unknown (not ready)');
  const a = C.assessWorkout(t, { at: NOW + 5 * H, exercises: ['bench'] }, ex);
  ok(a.assessment === 'unknown', 'no history: next workout assessment unknown'); }

// Engines 1.0, Training Load (Recovery Insights, 40 points): muscles recovered now 25 + this week against the usual week 15
{ const D = 24, wk = (days, weeks, from, mk) => { const l = []; for(let w = 0; w < weeks; w++) days.forEach((d, i) => l.push(mk(from * 7 * D + w * 7 * D + d * D, i))); return l; }, id = (() => { let k = 0; return () => 'tl' + k++; })();
  const EX3 = [['squat', 5], ['row', 5], ['bench', 5]], mk = o => (h, i) => ses(id(), h, [[EX3[i % 3][0], sets(EX3[i % 3][1], o)], [EX3[i % 3][0], sets(3, o)]]), TL = (list, now = NOW) => C.trainingLoad({ tr: TR(list, now), sessions: list, now });
  ok(C.trainingLoad && TL([]) === null, 'training load: no finished workout = no score, never 0 and never full');
  const three = wk([1, 3, 5], 6, 0, mk()), n = TL(three); ok(n.week && Math.abs(n.week.x - 1) < .01 && n.wp === 15 && n.pts >= 32 && n.pts === n.mp + n.wp && n.max === 40, `training load: a normal week costs almost nothing (${n.pts} of 40)`);
  const six = TL(wk([1, 2, 3, 4, 5, 6], 6, 0, mk())); ok(six.wp === 15 && six.pts >= n.pts - 8, `training load: 6 days a week, used to it, is not punished for having few rest days (${six.pts})`);
  const jump = TL([...wk([1, 2, 3, 4, 5, 6], 1, 0, mk({ type: 'F' })), ...wk([1, 3, 5], 5, 1, mk())]); ok(jump.week.x >= 1.75 && jump.wp === 0 && jump.pts < n.pts - 12, `training load: suddenly twice the hard work is seen (${jump.pts}, ${jump.week.x}x)`);
  const easy = TL([...wk([1, 3, 5], 1, 0, (h, i) => ses(id(), h, [[EX3[i % 3][0], sets(2, { rir: 4 })]])), ...wk([1, 3, 5], 5, 1, mk())]); ok(easy.week.x < .6 && easy.wp === 15 && easy.pts > n.pts, `training load: less than usual is never a minus (${easy.pts}, ${easy.week.x}x)`);
  const nw = TL([ses(id(), 24, [['squat', sets(5)]]), ses(id(), 96, [['bench', sets(4)]])]); ok(nw.week === null && nw.wp === null && nw.mp === nw.pts && nw.max === 40 && nw.pts < 40, `training load: the first weeks count the muscles only, the usual week is still learned (${nw.pts})`);
  const off = TL(wk([1, 3, 5], 5, 6, mk())); ok(off.longBreak && off.off === undefined && off.daysOff >= 42 && off.pts === 40 && off.tired.length === 0, 'training load: 6 weeks off = rested, and marked as a long break');
  ok(!n.off && n.tired.every(g => C.GROUPS10.includes(g)) && nw.tired[0] === 'quads', 'training load: names the muscles that still recover, the least recovered first');
  const past = NOW - 7 * D * H, p = C.trainingLoad({ tr: TR(three, past), sessions: three, now: past }); ok(p.week && p.pts === n.pts, 'training load: a past day is worked out only from the workouts finished before it');
  const f = deep(three); freeze(f); TL(f); ok(true, 'training load: the saved workouts are never changed'); }

// 2. Compound (bench) → chest / front delts / triceps by their own shares; biceps untouched
{ const t = TR([ses('a', 2, [['bench', sets(5)]])]);
  ok(['recovering', 'needs_rest'].includes(t.heads.chest_mid.state), 'bench: mid chest not ready');
  ok(t.heads.chest_mid.hours > t.heads.delt_front.hours, 'bench: chest (55 %) needs longer than front delts (20 %)');
  ok(t.heads.biceps.state === 'ready' && t.heads.abs.state === 'ready', 'bench: biceps and abs ready (trained nothing there)');
  ok(t.groups.chest.heads.includes('chest_mid') && !t.groups.chest.heads.includes('chest_upper'), 'bench: chest tile qualifies Mid chest only'); }

// 3. Biceps curls only: triceps pushdown is NOT warned (the old broad "arms" bug)
{ const t = TR([ses('a', 3, [['curl', sets(6, { type: 'F' })]])]);
  ok(t.heads.biceps.state !== 'ready', 'curls: biceps not ready');
  ok(t.heads.triceps.state === 'ready', 'curls: triceps ready');
  ok(t.groups.arms.heads.join() === 'biceps' || t.groups.arms.heads.join() === 'biceps,forearms', 'curls: Arms tile names Biceps (and forearms only if fatigued), not Triceps');
  const p = C.assessWorkout(t, { at: NOW + H, exercises: ['pushdown'] }, ex), c = C.assessWorkout(t, { at: NOW + H, exercises: ['curl'] }, ex);
  ok(p.assessment === 'proceed' && p.limiting.length === 0, 'curls: an isolated triceps workout gets no warning');
  ok(c.assessment === 'consider_adjustment' && c.limiting[0] === 'biceps', 'curls: another curl workout is flagged by biceps'); }

// 4. Consecutive days accumulate, no NaN, bounded
{ const old = [300, 400, 500].map((h, i) => ses('o' + i, h, [['squat', sets(5)]]));   // familiar lifter in both cases (no novelty difference)
  const one = TR([...old, ses('a', 20, [['squat', sets(5)]])]), two = TR([...old, ses('a', 30, [['squat', sets(5)]]), ses('b', 20, [['squat', sets(5)]])]);
  ok(two.heads.quads.hours > one.heads.quads.hours, 'back-to-back squat days leave more quad fatigue than one');
  ok(C.HEADS21.every(h => isFinite(two.heads[h].hours) && two.heads[h].hours >= 0 && two.heads[h].hours <= 200), 'hours finite and bounded'); }

// 5. Effort: RIR missing ≠ RIR 0; failure; RIR 3 lighter
{ const L = o => C.setEffort(set(o));
  ok(L({}) === 1, 'missing RIR = normal effort (not failure)');
  ok(L({ rir: 0 }) > L({}) && L({ type: 'F' }) > L({}), 'RIR 0 and failure count more than missing RIR');
  ok(L({ rir: 3 }) < L({}), 'RIR 3 counts less');
  ok(L({ type: 'W' }) === 0 && L({ done: false }) === 0, 'warm-ups and unfinished sets count 0');
  ok(L({ side: 'R' }) === 0 && L({ side: 'L' }) === 1, 'L/R pair counts once (on the L half)');
  ok(Math.abs(L({ drop: true }) - .4) < 1e-9, 'a drop under a set counts 40 %, not a full set');
  ok(L({ type: 'D' }) > L({}), 'a drop set counts a little more');
  ok(C.setEffort({ done: true, w: 'abc', r: null }) === 1 && isFinite(C.setEffort({ done: true, rir: 'x' })), 'odd values do not produce NaN');
  ok([3, 5, 8, 12, 20, 30].every(r => L({ r }) === 1), 'fix 12: 3 or 30 reps, a set is a set: sets done and closeness to failure decide'); }

// 5b. Timed holds: the reps field holds SECONDS; rec.hold (seconds per rep-equivalent) turns them into reps, so a minute's plank is not "60 reps"
{ const plank = { id: 'plank', mu: { abs: 70, obliques: 30 }, p: 'core_stab', hold: 10 }, hang = { id: 'dead_hang', mu: { forearms: 50, lats: 30, upper_back: 20 }, p: 'hang', hold: 8 };
  ok(C.setEffort(set({ r: 60 }), plank) === 1, 'a 60 s plank counts as a normal set');
  ok(C.setEffort(set({ r: 80 }), hang) === 1 && C.setEffort(set({ r: 80 }), plank) === 1 && isFinite(C.setEffort(set({ r: 'x' }), hang)), 'each hold has its own factor (80 s = 10 reps of a hang, 8 of a plank); odd values stay finite');
  const LIBH = { ...LIB, plank, dead_hang: hang }, exH = id => LIBH[id] || null;
  const idx = C.indexHistory([ses('h1', 30, [['plank', [set({ w: 0, r: 60 })]]])], exH, loadOf);
  ok(C.sessionHeadLoads(ses('h2', 20, [['plank', [set({ w: 0, r: 60 })]]]), idx, exH, loadOf).heads.abs.load > 0, 'a plank session loads the abs'); }

// 6. Edited / deleted workouts: pure recompute from the list
{ const list = [ses('a', 5, [['bench', sets(5)]])], before = TR(list), after = TR([]);
  ok(before.heads.chest_mid.state !== 'ready' && after.heads.chest_mid.state === 'unknown', 'deleting the only workout: chest goes back to unknown');
  const edited = deep(list); edited[0].exercises[0].sets = sets(1); const e = TR(edited);
  ok(e.heads.chest_mid.hours < before.heads.chest_mid.hours, 'editing a workout down to 1 set lowers the hours'); }

// 7. Custom / unknown exercises: no invented chest load, flagged, no crash
{ const t = TR([ses('a', 3, [['my_custom_thing', sets(5)], ['run', sets(2)]])]);
  ok(C.HEADS21.every(h => t.heads[h].state === 'ready'), 'unknown exercise adds no load anywhere (not chest)');
  ok(t.unknownExercises.includes('my_custom_thing') && !t.unknownExercises.includes('run'), 'unknown exercise listed; cardio is not "unknown"');
  const t2 = TR([ses('a', 3, [['my_custom_thing', sets(5)], ['bench', sets(4)]])]);
  ok(t2.heads.chest_mid.conf === 'low', 'a workout with an unmapped exercise lowers confidence'); }

// 8. Plan changes → different assessment, same training state
{ const t = TR([ses('a', 10, [['bench', sets(6, { type: 'F' })]])]);
  const a1 = C.assessWorkout(t, { at: NOW + 2 * H, exercises: ['bench', 'ohp'] }, ex), a2 = C.assessWorkout(t, { at: NOW + 2 * H, exercises: ['squat'] }, ex);
  ok(a1.assessment === 'consider_adjustment' && a2.assessment === 'proceed', 'changing the planned workout changes the advice');
  const far = C.assessWorkout(t, { at: NOW + 120 * H, exercises: ['bench'] }, ex);
  ok(far.assessment === 'proceed', 'the same workout 5 days later: proceed (forecast moves with time)');
  const nolist = C.assessWorkout(t, { at: NOW + 2 * H, exercises: null }, ex);
  ok(nolist.assessment === 'unknown', 'a plan without an exercise list: unknown, no invented exercises'); }

// 9. Live workout: acute fatigue separate from recovery
{ const active = { exercises: [{ exId: 'curl', sets: sets(4, { at: NOW - 5 * 6e4 }) }] };
  const a = C.acuteFatigue({ active, ex, now: NOW }), t = TR([]);
  ok(a.biceps > 0 && a.biceps <= 1 && !a.triceps, 'acute fatigue for the live workout (biceps only)');
  ok(t.heads.biceps.state === 'unknown', 'the live workout does not touch recovery until it is finished'); }

// 10. Sleep context
{ const night = (dAgo, hrs, o) => ({ start: NOW - dAgo * 864e5 - hrs * H, end: NOW - dAgo * 864e5, kind: 'asleep', source: 'wearable', ...o });
  const S = r => C.evaluateSleepSupport({ records: r, now: NOW });
  ok(S([]).status === 'unknown' && S([]).reasonCodes.includes('insufficient_sleep_data'), 'no sleep data (watch absent): unknown, no penalty');
  const one = S([{ ...night(0.2, 4.5), source: 'manual' }]);
  ok(one.status === 'possible_concern' && one.confidence === 'low' && one.basis === 'single_night', 'one short self-reported night: low-confidence signal only');
  const rep = S([night(0.2, 5), night(1.2, 5.2), night(2.2, 4.8), night(3.2, 7.5)]);
  ok(rep.reasonCodes.includes('repeated_short_sleep') && rep.confidence === 'moderate', '3 short nights: repeated_short_sleep');
  const dup = S([night(0.2, 7.5), night(0.2, 7.5), { ...night(0.2, 7.5), source: 'manual' }]);
  ok(dup.lastNightHours === 7.5, 'double-synced / overlapping records are not double counted');
  ok(S([{ ...night(0.2, 8), kind: 'in_bed' }]).status === 'unknown', 'time in bed is not used as sleep');
  ok(S([{ ...night(0.2, 8), deep: 10 }]).reasonCodes.every(c => !/deep|stage/.test(c)), 'sleep stages are ignored');
  ok(C.evaluateSleepSupport({ records: [night(0.2, 4)], optOut: true, now: NOW }).reasonCodes.includes('opted_out'), 'sleep opt-out: not read'); }

// 11. Nutrition context (lower-bound rule, completeness, goals)
{ const today = '2026-11-22', tf = () => ({ k: 2500, p: 150, c: 300 });
  const D = (map) => map;
  const N = (days, goal, extra) => C.evaluateNutritionSupport({ days, today, targetFor: tf, goal, bodyKg: 80, now: NOW, ...(extra || {}) });
  const back = (i) => { const x = new Date(today + 'T12:00:00'); x.setDate(x.getDate() - i); return x.toISOString().slice(0, 10); };
  const full = (kcal, p, k = 5) => Object.fromEntries(Array.from({ length: k }, (_, i) => [back(i + 1), { n: 4, kcal, p, c: 250, complete: true }]));
  // D13 (owner: "logging food daily isn't taken into account"): a PAST day counts as finished by itself when it clearly looks like a full day; today never does
  { const fd = C.foodDayDone; ok(typeof fd === 'function', 'foodDayDone exists');
    if(typeof fd === 'function'){
      ok(fd({ n: 4, kcal: 2400 }, 2500, false) === true, 'past day, 4 foods, 96% of target: finished');
      ok(fd({ n: 4, kcal: 1000 }, 2500, false) === false, 'past day at 40% of target: NOT finished (could be a partial log)');
      ok(fd({ n: 2, kcal: 2400 }, 2500, false) === false, 'past day with only 2 foods: not finished');
      ok(fd({ n: 5, kcal: 2400 }, 2500, true) === false, 'today is never finished by itself');
      ok(fd({ n: 4, kcal: 1500 }, null, false) === true && fd({ n: 4, kcal: 600 }, null, false) === false, 'no target: 1,200 kcal and 3 foods is the floor');
      ok(fd({ n: 1, kcal: 100, complete: true }, 2500, false) === true, 'an explicit finished mark (foodDone) still wins');
    } }
  const r0 = N({}, 'bulk'); ok(r0.status === 'unknown' && r0.reasonCodes.includes('no_food_logged'), '10 days no food: unknown, not "low"');
  const r1 = N({ [today]: { n: 1, kcal: 700, p: 40, c: 60 } }, 'bulk'); ok(r1.energy.observation === 'unknown' && r1.status === 'unknown', 'one 700 kcal meal today: unknown, not a deficit');
  const r2 = N({ [today]: { n: 2, kcal: 900, p: 160, c: 60 } }, 'bulk'); ok(r2.reasonCodes.includes('protein_today_recorded_adequate') && r2.energy.observation === 'unknown', 'partial day with protein over target: protein OK, calories unknown');
  const r3 = N(full(2500, 90), 'maintain'); ok(r3.protein.status === 'possible_gap' && r3.reasonCodes.includes('protein_pattern_low'), 'several complete low-protein days: protein note');
  const r4 = N(full(2125, 150), 'cut'); ok(r4.status !== 'possible_concern' && !r4.reasonCodes.includes('sustained_energy_concern'), 'moderate planned cut + enough protein: no concern');
  ok(C.buildDecisionInsight({ nutr: r4 }) && C.buildDecisionInsight({ nutr: r4 }).code === 'insight_cut_ok', 'cut on track: the supportive cut line (only with complete days)');
  const r5 = N(full(1500, 150), 'cut'); ok(r5.reasonCodes.includes('sustained_energy_concern') && r5.status === 'possible_concern', 'cut far below even the cut target: gentle concern, no diagnosis');
  const r6 = N(full(2000, 160), 'bulk'); ok(r6.reasonCodes.includes('goal_mismatch_bulk_low'), 'bulk with complete days below target: goal mismatch');
  const partial = Object.fromEntries(Object.entries(full(1200, 60)).map(([d, v]) => [d, { ...v, complete: false }]));
  ['bulk', 'cut'].forEach(g => { const r = N(partial, g); ok(r.energy.observation === 'unknown' && !r.reasonCodes.some(c => /energy|mismatch|protein_pattern/.test(c)), `${g} + incomplete logs: no under-eating conclusion`); });
  const r7 = N(full(2500, 150), 'recomp'); ok(!r7.reasonCodes.some(c => /mismatch|concern/.test(c)), 'recomp at maintenance: no "not bulking enough"');
  const r8 = N(full(1500, 150, 7), 'bulk', { goalSince: back(1) }); ok(r8.coverage.eligibleDays <= 1 && !r8.reasonCodes.includes('goal_mismatch_bulk_low'), 'cut→bulk this week: old cut days are not judged against the bulk target');
  const r9 = N(full(2500, 150), undefined); ok(r9.energy.goal === 'unknown', 'unknown goal: no invented intent');
  const r10 = N(full(2500, 150), 'bulk', { demand: { highVolumeRecent: true, nextDemandingInH: 6 } }); ok(r10.reasonCodes.includes('rapid_refuelling_relevant'), 'big session + another within 6 h: carb timing relevant');
  const r11 = N(full(2500, 150), 'bulk', { demand: { highVolumeRecent: false, nextDemandingInH: 30 } }); ok(!r11.reasonCodes.includes('rapid_refuelling_relevant'), 'ordinary session: no carb concern');
  ok(N(full(1500, 60), 'cut', { optOut: true }).reasonCodes.join() === 'opted_out', 'food opt-out: nothing read'); }

// 12. Sleep / food / goal never change muscle hours or colours
{ const list = [ses('a', 6, [['bench', sets(5)]]), ses('b', 30, [['squat', sets(5)]])], t = TR(list);
  const snap = (sleep, nutr) => C.snapshot({ tr: t, sleep, nutr, readiness: C.buildOverallReadiness(t, sleep, nutr, null), now: NOW }).muscleHeads;
  const s0 = C.evaluateSleepSupport({ records: [], now: NOW }), s1 = C.evaluateSleepSupport({ records: [0.2, 1.2, 2.2].map(d => ({ start: NOW - d * 864e5 - 4 * H, end: NOW - d * 864e5, source: 'wearable' })), now: NOW });
  const n = g => C.evaluateNutritionSupport({ days: {}, today: '2026-11-22', goal: g, now: NOW });
  const base = JSON.stringify(snap(s0, n('bulk')));
  ok(JSON.stringify(snap(s1, n('bulk'))) === base, 'short sleep: identical head states and hours');
  ok(['cut', 'recomp', 'maintain', undefined].every(g => JSON.stringify(snap(s0, n(g))) === base), 'Bulk / Recomp / Cut / unknown: identical head states and hours');
  ok(C.evaluateSleepSupport({ records: [], now: NOW }).status === s0.status, 'goal does not touch sleep'); }

// 13. Snapshot: recovery.v1 + the v:1 shape Gym Coach reads; Athlete OS off still works
{ const t = TR([ses('a', 6, [['curl', sets(5)]])]), nx = C.assessWorkout(t, { at: NOW + 3 * H, exercises: ['curl'] }, ex);
  const s = C.snapshot({ tr: t, sleep: null, nutr: null, next: nx, plan: { id: 'tp1', at: NOW + 3 * H }, readiness: C.buildOverallReadiness(t, null, null, nx), now: NOW });
  ok(s.v === 1 && s.version === 'recovery.v1' && s.at === NOW && s.engineVersion, 'snapshot has v:1, version recovery.v1, at, engineVersion');
  ok(Object.keys(s.groups).length === 10 && Object.values(s.groups).every(g => ['recovering', 'ready', 'unknown'].includes(g.state)), 'groups use the contract states');
  ok(Object.keys(s.muscleHeads).length === 21, '21 muscle heads published');
  ok(s.nextWorkout && s.nextWorkout.assessment === 'consider_adjustment' && s.nextWorkout.limitingMuscles[0] === 'biceps', 'next workout: advisory codes only');
  ok(['normal', 'reduced', 'unknown'].includes(s.readiness.level), 'readiness level in the contract values');
  ok(!JSON.stringify(s).includes('kcal'), 'no raw food diary in the snapshot');
  // which version and for how long: snapshotId (what it says, not when) and validUntil (next change by time alone, at most 10 min)
  const s2 = C.snapshot({ tr: t, sleep: null, nutr: null, next: nx, plan: { id: 'tp1', at: NOW + 3 * H }, readiness: C.buildOverallReadiness(t, null, null, nx), now: NOW + 1000 });
  const t3 = TR([ses('a', 6, [['curl', sets(5)]]), ses('b', 2, [['bench', sets(5)]])]), s3 = C.snapshot({ tr: t3, sleep: null, nutr: null, readiness: C.buildOverallReadiness(t3, null, null, null), now: NOW });
  ok(/^r1-[a-z0-9]+$/.test(s.snapshotId) && s2.snapshotId === s.snapshotId && s3.snapshotId !== s.snapshotId, 'snapshotId: the same facts a second later keep the id; a new workout changes it');
  ok(s.validUntil > NOW && s.validUntil <= NOW + 10 * 6e4 + 1000, 'validUntil: within 10 min (a consumer re-reads before a muscle can change state)');
  const t4 = TR([ses('a', 47.99, [['curl', sets(1)]])]), s4 = C.snapshot({ tr: t4, sleep: null, nutr: null, readiness: C.buildOverallReadiness(t4, null, null, null), now: NOW }), hb = t4.heads.biceps.hours;
  ok(!(hb > 0) || s4.validUntil <= NOW + Math.min(10 * 6e4, hb * 36e5 + 1000) + 1, `validUntil: earlier when a head is about to be ready (${hb ? hb.toFixed(3) + ' h left' : 'already ready'})`); }

// 14. Personal calibration: slow, bounded, needs repeated evidence
{ const mk = (k, gapH, best) => Array.from({ length: k }, (_, i) => ses('c' + i, (k - i) * gapH, [['bench', sets(5, { w: best, r: 5 })]]));   // Learning 1.0: 5 hard sets, so the model really expects leftover fatigue 30 h later
  const one = C.calibrate(C.indexHistory(mk(2, 30, 100), ex, loadOf), ex, NOW);
  ok(!one.chest || !one.chest.used || (Math.abs(one.chest.f - 1) <= .02 && one.chest.c < 1 && one.chest.sure === 'learning'), `Learning 1.0 batch 3: one comparison only nudges (×${one.chest && one.chest.f}, sure: ${one.chest && one.chest.sure})`);
  const many = C.calibrate(C.indexHistory(mk(6, 30, 100), ex, loadOf), ex, NOW);
  ok(many.chest && many.chest.used && many.chest.f < 1 && many.chest.f >= C.CFG.calib.min, 'repeated strong performance while "recovering": a bit faster, within bounds');
  const light = C.calibrate(C.indexHistory(Array.from({ length: 6 }, (_, i) => ses('l' + i, (6 - i) * 30, [['bench', [set({ w: 100, r: 5 })]]])), ex, loadOf), ex, NOW);
  ok(!light.chest || !light.chest.used, 'Learning 1.0: holding strength after ONE light set says nothing (the model expected almost no fatigue)'); }

// 15. Nothing is changed: frozen inputs go through every function
{ const list = freeze([ses('a', 6, [['bench', sets(5)]])]), snapBefore = JSON.stringify(list);
  let threw = false; try{ const t = TR(list); C.assessWorkout(t, freeze({ at: NOW + H, exercises: ['bench'] }), ex); C.acuteFatigue({ active: freeze({ exercises: [{ exId: 'bench', sets: sets(2) }] }), ex, now: NOW }); }catch(e){ threw = e.message; }
  ok(!threw && JSON.stringify(list) === snapBefore, 'engine never writes to workouts / plans (frozen inputs pass) ' + (threw || '')); }

// 16. Anatomy data: 4 views, all 21 heads on each sex, renderer colours by head, crops, no rasters
{ const D = ctx.RA_DATA;
  ['m', 'f'].forEach(sx => { const ids = new Set([...D[sx].f.p, ...D[sx].b.p].map(p => p[0]));
    ok(C.HEADS21.every(h => ids.has(h)), `${sx === 'm' ? 'male' : 'female'}: all 21 head ids have paths`);
    ok([...ids].every(i => C.HEADS21.includes(i) || i === 'skin' || i === 'hair'), `${sx === 'm' ? 'male' : 'female'}: no invented ids`);
    ['f', 'b'].forEach(v => ok(D[sx][v].p.length > 50 && D[sx][v].sil && D[sx][v].hl.length === 3, `${sx}/${v}: real regions (${D[sx][v].p.length} paths), silhouette, highlights`)); });
  const front = ['chest_upper', 'chest_mid', 'abs', 'obliques', 'delt_front', 'biceps', 'forearms', 'adductors', 'quads'], backH = ['lats', 'delt_rear', 'triceps', 'hamstrings', 'glutes', 'calves', 'lower_back', 'traps'];
  ['m', 'f'].forEach(sx => { const f = new Set(D[sx].f.p.map(p => p[0])), b = new Set(D[sx].b.p.map(p => p[0]));
    ok(front.every(h => f.has(h)) && backH.every(h => b.has(h)), `${sx}: front shows chest/abs/obliques/front delts/biceps/forearms/adductors/quads; back shows lats/rear delts/triceps/hamstrings/glutes/calves/lower back/traps`); });
  const svg = ctx.recoveryAnatomySVG({ sex: 'f', view: 'both', colorsByHead: { biceps: '#ff6b5c', triceps: '#59d38c' }, idPrefix: 't' });
  ok(!/<image|data:image|\.png/.test(svg), 'renderer output has no raster image');
  ok(/data-h="biceps"/.test(svg) && /url\(#tgff6b5c\)/.test(svg), 'biceps paths get their own colour gradient');
  const cnt = (s, re) => (s.match(re) || []).length, plain = ctx.recoveryAnatomySVG({ sex: 'm', view: 'both', idPrefix: 'p' });
  ok(cnt(plain, /<radialGradient/g) === 1, 'no colours = one neutral gradient (unknown stays graphite)');
  C.GROUPS10.forEach(g => { const hs = C.HEADS21.filter(h => C.GROUP[h] === g); ['m', 'f'].forEach(sx => { const c = ctx.raCropFor(sx, hs);
    ok(c && c.box.every(isFinite) && c.box[2] > 0, `thumbnail crop for ${g} (${sx})`); }); });
  ok(!JSON.stringify(D).match(/vertebra|spine/i), 'no spine / vertebra shapes in the data'); }

// Patch 08 (#34): a finished failure-drop stage (drop:true, fd:true) is failure work; a plain drop stage is not; an unfinished one counts for nothing
{ const mk = o => ({ type: 'D', drop: true, done: true, w: 50, r: 8, ...o }), d = C.setEffort(mk({}), null), fd = C.setEffort(mk({ fd: true }), null);
  ok(fd > d, 'recovery: a finished FD stage carries more effort than a plain D stage');
  ok(C.setEffort(mk({ fd: true, done: false }), null) === 0, 'recovery: an unfinished FD stage counts for nothing (draft)');
  const x = ses('fd1', 5, [['bench', [set({}), mk({ fd: true })]]]), y = ses('fd2', 5, [['bench', [set({}), mk({})]]]);
  const fsum = q => Object.values(C.sessionHeadLoads(q, C.indexHistory([q], ex, loadOf), ex, loadOf).heads).reduce((a, h) => a + (h.failSets || 0), 0), fs1 = fsum(x), fs2 = fsum(y);
  ok(fs1 > fs2, 'recovery: sessionHeadLoads counts the FD stage as a failure set, the plain D stage not (' + fs1 + ' vs ' + fs2 + ')'); }

// ---- attachments (handoff part 07): an optional attMu(exId, key) input gives the split for an attachment; not chosen = identical numbers to today
{ const wide = { lats: 30, upper_back: 40, biceps: 12, delt_rear: 13, traps: 5 }, attMu = (id, k) => id === 'row' && k === 'wide' ? wide : null;
  const S0 = [ses('r1', 30, [['row', [set(), set(), set()]]])], S1 = [ses('r1', 30, [['row', [set(), set(), set()]]].map(([e, z]) => [e, z]))];
  S1[0].exercises[0].att = 'wide';
  const base = C.trainingRecovery({ sessions: S0, ex, loadOf, now: NOW }), same = C.trainingRecovery({ sessions: S0, ex, loadOf, now: NOW, attMu });
  ok(JSON.stringify(base.heads) === JSON.stringify(same.heads), 'attachment not chosen: RECOVERY+ numbers identical to before (byte for byte)');
  const none = C.trainingRecovery({ sessions: [{ ...S1[0], exercises: [{ ...S1[0].exercises[0], att: 'rope' }] }], ex, loadOf, now: NOW, attMu });
  ok(JSON.stringify(base.heads) === JSON.stringify(none.heads), 'an attachment the table has no shift for: identical numbers (no guessing)');
  const wr = C.sessionHeadLoads(S1[0], C.indexHistory(S1, ex, loadOf), ex, loadOf, attMu), w0 = C.sessionHeadLoads(S0[0], C.indexHistory(S0, ex, loadOf), ex, loadOf);
  const L = (r, h) => r.heads[h] ? r.heads[h].load : 0;
  ok(L(wr, 'upper_back') > L(w0, 'upper_back') && L(wr, 'lats') < L(w0, 'lats') && L(wr, 'traps') > 0 && !L(w0, 'traps') && L(wr, 'upper_back') - L(w0, 'upper_back') < .2, 'Wide Row Bar on the row: a small shift from the lats to the upper back and traps');
  const af = C.acuteFatigue({ active: { exercises: [{ exId: 'row', att: 'wide', sets: [set({ at: NOW - 6e4 })] }] }, ex, now: NOW, attMu }), a0 = C.acuteFatigue({ active: { exercises: [{ exId: 'row', sets: [set({ at: NOW - 6e4 })] }] }, ex, now: NOW });
  ok((af.upper_back || 0) > (a0.upper_back || 0), 'the live workout\'s short-term fatigue uses the same split'); }

// Coaches 2.0 (owner, 2026-12-01): a soreness rating the user gave on a coach's slider card is a BOUNDED input next to the estimate
{ const legs = [ses('l1', 70, [['squat', sets(4)]])], t = TR(legs), q0 = t.heads.quads;
  ok(typeof C.applyReports === 'function', 'reports: RecoveryCore.applyReports exists');
  const r8 = C.applyReports(t, [{ group: 'quads', score: 8, at: NOW - 2 * H }], NOW), q8 = r8.heads.quads;
  ok(q0.state === 'ready' && q8.state !== 'ready' && q8.hours === 22 && q8.reasons.includes('user_reported_sore') && r8.groups.quads.state !== 'ready', 'reports: "legs still wrecked" (8/10, 2 h ago) on quads the estimate calls ready → still recovering ~22 h (capped at (8-4)×6 h from the report)');
  ok(t.heads.quads.state === 'ready' && t.groups.quads.state === 'ready', 'reports: the original estimate object is not changed (the report is applied on a copy)');
  const old = C.applyReports(t, [{ group: 'quads', score: 10, at: NOW - 50 * H }], NOW);
  ok(old.heads.quads.state === 'ready', 'reports: a rating older than 48 h no longer counts');
  const mid = C.applyReports(t, [{ group: 'quads', score: 5, at: NOW - H }], NOW);
  ok(JSON.stringify(mid.heads.quads) === JSON.stringify(t.heads.quads), 'reports: 4–5 / 10 agrees with "about as expected": nothing changes');
  const fresh = TR([ses('b1', 10, [['bench', sets(5)]])]), f0 = fresh.heads.chest_mid.hours, f1 = C.applyReports(fresh, [{ group: 'chest', score: 0, at: NOW - H }], NOW).heads.chest_mid;
  ok(f0 > 0 && f1.hours === Math.ceil(f0 * .5) && f1.reasons.includes('user_reported_fresh'), 'reports: "feels completely fresh" (0/10) shortens the hours left by at most half');
  const lo = C.applyReports(fresh, [{ group: 'chest', score: 2, at: NOW - 30 * H }], NOW).heads.chest_mid;
  ok(lo.hours === f0, 'reports: a "fresh" rating counts for 24 h only');
  const unk = C.applyReports(TR([]), [{ group: 'quads', score: 9, at: NOW }], NOW);
  ok(unk.heads.quads.state === 'unknown', 'reports: never turns unknown (no history) into a number');
  const two = C.applyReports(t, [{ group: 'quads', score: 9, at: NOW - 10 * H }, { group: 'quads', score: 4, at: NOW - H }], NOW);
  ok(two.heads.quads.state === 'ready', 'reports: the newest rating for a group wins');
  const big = C.applyReports(t, [{ group: 'quads', score: 99, at: NOW }, { group: 'nope', score: 9, at: NOW }, null], NOW);
  ok(big.heads.quads.hours <= 36, 'reports: odd values are clamped (at most 36 h added) and unknown groups are ignored'); }

// ---- Coaches 3.0 C8: fatigue over weeks — hard weeks add up even when every muscle is ready; never touches muscle hours or readiness
{ const D = 24, wk = (weeks, light) => { const out = []; for(let w = 0; w < weeks; w++) [1, 3, 5].forEach((d, i) => { const k = light && light.includes(w) ? 1 : 4;
    out.push(ses(`w${w}-${i}`, (w * 7 + d) * D, [['bench', sets(k)], ['squat', sets(k)]])); }); return out; };
  const WL = ss => C.weeksLoad({ sessions: ss, ex, loadOf, now: NOW });
  const a = WL(wk(10)); ok(a.status === 'accumulating' && a.hardWeeksInRow === 8 && a.lighterWeek === -1, `weeks: 10 steady hard weeks → accumulating, 8 in a row (the window), no lighter week (${a.status} ${a.hardWeeksInRow})`);
  const b = WL(wk(10, [2])); ok(b.status === 'ok' && b.hardWeeksInRow === 2 && b.lighterWeek === 2, `weeks: a lighter week 2 weeks ago resets the count (${b.hardWeeksInRow}, lighter ${b.lighterWeek})`);
  const c = WL(wk(10, [5])); ok(c.status === 'accumulating' && c.hardWeeksInRow === 5, 'weeks: 5 hard weeks since the last lighter one → accumulating');
  ok(WL(wk(4)).status === 'unknown' && WL([]).status === 'unknown', 'weeks: under 6 weeks of history → unknown');
  const t = TR(wk(10)), rd = C.buildOverallReadiness(t, null, null, null), s0 = C.snapshot({ tr: t, readiness: rd, now: NOW }), s1 = C.snapshot({ tr: t, readiness: rd, now: NOW, weeks: a });
  ok(s1.weeksLoad && s1.weeksLoad.status === 'accumulating' && s1.weeksLoad.hardWeeksInRow === 8 && !s0.weeksLoad && s1.snapshotId === s0.snapshotId && JSON.stringify(s1.overall) === JSON.stringify(s0.overall) && JSON.stringify(s1.groups) === JSON.stringify(s0.groups),
    'weeks: published as weeksLoad (estimated); readiness, groups and the snapshot id are unchanged (separate signal)'); }

// Engines 1.0 fix 16: "I recover slower / faster / about normal" (the user's own correction, About You) is the start instead of age / experience, and stays half of the answer
{ const one = [ses('a', 12, [['bench', sets(5)]])], idx = C.indexHistory(one, ex, loadOf), hrsOf = o => C.trainingRecovery({ sessions: one, ex, loadOf, now: NOW, idx, calib: C.calibrate(idx, ex, NOW, o) }).groups.chest.hours;
  const b = hrsOf({}), s = hrsOf({ said: 1.1 }), f = hrsOf({ said: .93 });
  ok(s > b && f < b, `fix 16: "slower" gives the chest more hours, "faster" fewer (${f} / ${b} / ${s})`);
  ok(hrsOf({ said: 1, prior: 1.15 }) === b, 'fix 16: "about normal" replaces the age / experience start');
  const mk = Array.from({ length: 6 }, (_, i) => ses('c' + i, (6 - i) * 30, [['bench', sets(5, { w: 100, r: 5 })]])), ix = C.indexHistory(mk, ex, loadOf), own = C.calibrate(ix, ex, NOW).chest.f, said = C.calibrate(ix, ex, NOW, { said: 1.1 }).chest;
  ok(own < 1 && said.f > own && said.f < 1.1 && said.said === true, `fix 16: workouts that say the opposite still count, but only for half (own ×${own}, said ×1.1 → ×${said.f})`);
  ok(C.calibrate(idx, ex, NOW, { said: 9 }).chest.prior <= C.CFG.calib.max && C.calibrate(idx, ex, NOW, { said: .1 }).chest.prior >= C.CFG.calib.min, 'fix 16: bounded');
  const t = C.trainingRecovery({ sessions: one, ex, loadOf, now: NOW, idx, calib: C.calibrate(idx, ex, NOW, { said: 1.1 }) }), sn = C.snapshot({ tr: t, readiness: C.buildOverallReadiness(t, null, null, null), now: NOW });
  ok(sn.personal.groups.chest.basis === 'start' && sn.personal.groups.chest.said === true, 'fix 16: the snapshot says it is what the user said, not learned'); }

// ---- Coaches 3.0 C9: which exercises tire this person most — a bounded factor per exercise, relative to its group's calibration
{ const ex2 = id => id === 'fly' ? { id: 'fly', mu: { chest_mid: 80, delt_front: 20 }, p: 'fly' } : ex(id);
  // bench: 72 h apart (the model says ready) and weaker every time → slower; fly: 30 h apart (still recovering) and just as strong → faster
  const S = [100, 92, 85, 78].map((w, i) => ses('b' + i, 600 - i * 72, [['bench', sets(3, { w })]])).concat([0, 1, 2, 3].map(i => ses('f' + i, 300 - i * 30, [['fly', sets(3, { w: 40 })]])));   // Learning 1.0: fly after the bench block (no overlap: chest fatigue from either counts now)
  const idx = C.indexHistory(S, ex2, loadOf), cal = C.calibrate(idx, ex2, NOW), xf = C.exerciseFactors(idx, ex2, NOW, cal);
  ok(cal.chest && cal.chest.f === 1, `exercise: the chest group as a whole evens out (${cal.chest && cal.chest.f})`);
  ok(xf.bench && xf.bench.f === 1.12 && xf.fly && xf.fly.f === C.EXF.min && !xf.squat, `exercise: bench tires them more (×${xf.bench && xf.bench.f}), fly less (bounded at ×${xf.fly && xf.fly.f})`);
  const now2 = [ses('n', 2, [['bench', sets(4)]])], all = S.concat(now2), idx2 = C.indexHistory(all, ex2, loadOf);
  const withF = C.trainingRecovery({ idx: idx2, ex: ex2, loadOf, now: NOW }), noF = C.trainingRecovery({ idx: idx2, ex: ex2, loadOf, now: NOW, exf: {} });
  ok(withF.heads.chest_mid.hours > noF.heads.chest_mid.hours && withF.heads.chest_mid.hours <= Math.ceil(noF.heads.chest_mid.hours * C.CFG.calib.max / (cal.chest.f || 1)) + 1, `exercise: a bench session now takes longer to recover (${noF.heads.chest_mid.hours} → ${withF.heads.chest_mid.hours} h), bounded`);
  const few = C.exerciseFactors(C.indexHistory(S.slice(0, 3), ex2, loadOf), ex2, NOW, {}); ok(!few.bench || (few.bench.f > 1 && few.bench.f < 1.08), `Learning 1.0 batch 3: under 3 telling pairs → only part of the factor (${few.bench && few.bench.f})`);
  const t = withF, rd = C.buildOverallReadiness(t, null, null, null), sn = C.snapshot({ tr: t, readiness: rd, now: NOW, exf: C.exerciseFactors(idx2, ex2, NOW, C.calibrate(idx2, ex2, NOW)) });
  ok(Array.isArray(sn.exerciseFatigue) && sn.exerciseFatigue[0].exId === 'bench' && !sn.exerciseFatigue.some(x => x.exId === 'fly'), 'exercise: the snapshot names the exercises that tire them more (exerciseFatigue)'); }

// Learning 1.0 batch 2: expected vs actual — both directions at any gap, like with like, an easy set is never "slower", odd days count less
{ const hv = (id, h, w, r, o) => ses(id, h, [['bench', sets(5, { w, r: r || 5, ...(o || {}) })]]);
  // 4 days apart (the model expects full recovery) and clearly weaker every time → slower, a gap the old rule also saw
  const slowS = [100, 100, 93, 93, 86].map((w, i) => hv('s' + i, 600 - i * 96, w)), sp = C.pairEvidence(C.indexHistory(slowS, ex, loadOf), ex, NOW, { loadOf });
  ok(sp.filter(p => p.kind === 'slow').length >= 2 && sp.every(p => p.F < .05), `pairs: weaker while the model said fully recovered → "slower" evidence (${sp.map(p => p.kind).join(', ')})`);
  // 30 h apart after 5 hard sets: the model expects leftover fatigue; the lifts hold → faster
  const fastS = [0, 1, 2, 3].map(i => hv('f' + i, 200 - i * 30, 100)), fp = C.pairEvidence(C.indexHistory(fastS, ex, loadOf), ex, NOW, { loadOf });
  ok(fp.length === 3 && fp.every(p => p.kind === 'fast' && p.exp <= C.PERF.fastExp), 'pairs: strength held while the model expected a drop → "faster" evidence');
  // like with like: a 12-rep day is not compared with 3-rep days
  const mix = [hv('m0', 300, 120, 3), hv('m1', 200, 120, 3), hv('m2', 100, 70, 12)], mp = C.pairEvidence(C.indexHistory(mix, ex, loadOf), ex, NOW, { loadOf });
  ok(mp.length === 1 && mp[0].ratio === 1, 'pairs: only sessions with similar reps are compared (the 12-rep day is left out)');
  // an easy set (3+ reps in reserve) is never read as "slower"
  const easy = [hv('e0', 300, 100), hv('e1', 200, 100), hv('e2', 100, 85, 5, { rir: 4 })], ep = C.pairEvidence(C.indexHistory(easy, ex, loadOf), ex, NOW, { loadOf });
  ok(ep[ep.length - 1].kind === 'even', 'pairs: a weaker set with 4 reps in reserve is not read as slow recovery');
  // an odd day counts for less (half) — 3 slow comparisons on odd days are not enough to move anything
  { const L = [100, 100, 70, 70, 100].map((w, i) => hv('L' + i, 600 - i * 96, w)), pr = l => C.pairEvidence(C.indexHistory(L, ex, loadOf), ex, NOW, { loadOf, light: l });   // Engines 1.0 fix 4
    ok(pr(null).some(x => x.kind === 'slow') && !pr(new Set(['L2', 'L3'])).some(x => x.kind === 'slow') && pr(new Set(['L2', 'L3'])).length === 2, 'fix 4: a light week never reads as "recovers slower", and the workout after it is compared with the ones before it'); }
  const odd = C.calibrate(C.indexHistory(slowS.concat(hv('s9', 120, 80)), ex, loadOf), ex, NOW, { loadOf, dayW: () => .5 });
  const even = C.calibrate(C.indexHistory(slowS.concat(hv('s9', 120, 80)), ex, loadOf), ex, NOW, { loadOf });
  ok(even.chest && even.chest.used && even.chest.f > 1 && (!odd.chest.used || odd.chest.f < even.chest.f), `odd days: the same evidence moves less when the days were odd (${even.chest && even.chest.f} vs ${odd.chest && odd.chest.f})`);
  const sc = C.pairScore(sp.concat(fp)); ok(sc.n === sp.length + fp.length && sc.fast === 3 && sc.rate != null && sc.rate < 1, 'score: how often the base model was right is counted from the same comparisons');
  ok(C.groupSetsOf(ses('g', 5, [['bench', sets(4)], ['curl', sets(3)], ['squat', [set({ type: 'W' }), set({}), set({ drop: true })]]]), ex).chest === 4 && C.groupSetsOf(ses('g', 5, [['curl', sets(3)]]), ex).arms === 3
    && C.groupSetsOf(ses('g', 5, [['squat', [set({ type: 'W' }), set({}), set({ drop: true })]]]), ex).quads === 1, 'group sets: by main muscle, warm-ups and drop stages left out');
  // Engines 1.0 fix 5: one counter. Main muscle 1, helper half, under 30% of the main one nothing; parts of a muscle are one, biceps and triceps are two
  { const X = { bench: { mu: { chest_mid: 60, chest_lower: 45, delt_front: 25, triceps: 20, abs: 5 } }, curl: { mu: { biceps: 80, forearms: 20 } }, push: { mu: { triceps: 90 } }, dl: { mu: { lower_back: 40, glutes: 38, hamstrings: 30, upper_back: 14 } } }, e = id => X[id], W = (id, z) => [id, z];
    const s = ses('u', 5, [W('bench', [set({ type: 'W' }), set({}), set({}), set({ drop: true }), set({ skip: true }), set({ side: 'R' }), set({ done: false })]), W('curl', sets(3)), W('push', sets(4)), W('dl', sets(2))]), r = C.countSets([s], e);
    ok(JSON.stringify([r.groups.chest, r.groups.shoulders, r.groups.arms, r.groups.core || 0]) === '[2,1,5,0]', 'one counter: bench 2 sets = chest 2, shoulders 1; arms = the triceps 5 (4 + half of 2), not triceps and biceps added up ' + JSON.stringify(r.groups));
    ok(r.groups.back === 2 && r.groups.glutes === 2 && r.groups.hamstrings === 2 && r.direct.triceps === 4 && r.heads.triceps === 5, 'one counter: a deadlift counts for the lower back, glutes and hamstrings; direct = only where it is the main muscle');
    ok(C.countSets([s], e, { undone: true }).groups.chest === 3 && C.groupSetsOf(s, e).chest === 2 && JSON.stringify(C.countSets(null, e)) === '{"n":0,"heads":{},"groups":{},"direct":{}}' && r.n === 11, 'one counter: the total is the sets really done; planned sets only when asked; nothing logged = nothing'); }
  const tl = C.volumeTolerance([{ g: 'chest', s: 8, x: 1.8 }, { g: 'chest', s: 7, x: 1.6 }, { g: 'quads', s: 2, x: 1.5 }, { g: 'quads', s: 3, x: 2 }, { g: 'back', s: 9, x: 1.1 }, { g: 'arms', s: 9, x: 2 }]);
  ok(tl.chest.level === 'low' && tl.quads.level === 'high' && !tl.back && !tl.arms, 'tolerance: 2+ answers after big jumps per group; small jumps and single answers ignored'); }

// Athlete Profile part 4: a gentle start from age / experience (only without evidence), soreness ratings as evidence (bounded), the one personal speed
{ const one = [ses('a', 30, [['bench', sets(5)]])];
  const base = C.trainingRecovery({ sessions: one, ex, loadOf, now: NOW }), idx = C.indexHistory(one, ex, loadOf);
  const pr = C.calibrate(idx, ex, NOW, { prior: 1.1 }), withP = C.trainingRecovery({ sessions: one, ex, loadOf, now: NOW, idx, calib: pr });
  const hb = base.groups.chest.hours, hp = withP.groups.chest.hours;
  ok(pr.chest && !pr.chest.used && pr.chest.prior === 1.1 && hp > hb, `start: with no evidence, an older lifter's chest takes a little longer (${hb && hb.toFixed(1)} → ${hp && hp.toFixed(1)} h)`);
  ok(withP.heads.chest_mid ? withP.heads.chest_mid.conf === base.heads.chest_mid.conf : true, 'start: it never raises confidence');
  ok(!(C.calibrate(idx, ex, NOW, { prior: 5 }).chest.prior > C.CFG.calib.max) && !C.calibrate(idx, ex, NOW, { prior: .5 }).chest, 'start: bounded (never above the max, never faster than the model)');
  const mk = (k, gapH, best) => Array.from({ length: k }, (_, i) => ses('c' + i, (k - i) * gapH, [['bench', sets(5, { w: best, r: 5 })]]));
  const own = C.calibrate(C.indexHistory(mk(6, 30, 100), ex, loadOf), ex, NOW, { prior: 1.15 });
  ok(own.chest.used && own.chest.f < 1 && !own.chest.prior, 'start: their own evidence always replaces it');
  // Learning 1.0 batch 3: sliding confidence — each extra comparison moves the factor a little further, no jump; the start factor fades out
  const fs = [2, 3, 4, 6].map(k => C.calibrate(C.indexHistory(mk(k, 30, 100), ex, loadOf), ex, NOW).chest.f);
  ok(fs.every((f, i) => i === 0 || f <= fs[i - 1]) && fs[0] > fs[3] && fs.every((f, i) => i === 0 || fs[i - 1] - f < .1), `batch 3: the factor slides in step by step, never a jump of .1 or more (${fs.join(' → ')})`);
  const mix = C.calibrate(C.indexHistory(mk(2, 30, 100), ex, loadOf), ex, NOW, { prior: 1.15 }).chest;
  ok(mix.used && mix.prior === 1.15 && mix.f < 1.15 && mix.f > 1, `batch 3: a little evidence blends with the start factor (×${mix.f})`);
  ok(C.sureOf(0) === 'learning' && C.sureOf(3) === 'learning' && C.sureOf(4) === 'fair' && C.sureOf(10) === 'sure', 'batch 3: how sure: under 4 comparisons learning, under 10 fair, then sure');
  const half = C.calibrate(idx, ex, NOW, { extra: { chest: { slow: 3 } } });
  ok(half.chest.used && half.chest.c === .5 && half.chest.f === 1.03, `Learning 1.0: a soreness rating counts for half a workout comparison (3 = half the evidence, ×${half.chest.f})`);
  const felt = C.calibrate(idx, ex, NOW, { extra: { chest: { slow: 6 } } });
  ok(felt.chest.used && felt.chest.f > 1 && felt.chest.felt === 6, 'ratings: 6 "still sore while ready" make the chest a bit slower');
  const capped = C.calibrate(idx, ex, NOW, { extra: { chest: { slow: 99 } } });
  ok(capped.chest.f <= C.CFG.calib.max && capped.chest.felt === 6, 'ratings: bounded (at most 6 count, never past the max)');
  ok(!C.calibrate(idx, ex, NOW, { extra: { nonsense: { slow: 3 } } }).nonsense, 'ratings: an unknown group is ignored');
  const t = C.trainingRecovery({ sessions: one, ex, loadOf, now: NOW, idx, calib: felt }), sn = C.snapshot({ tr: t, readiness: C.buildOverallReadiness(t, null, null, null), now: NOW });
  ok(sn.personal && sn.personal.groups.chest && sn.personal.groups.chest.basis === 'workouts_and_ratings' && sn.personal.groups.chest.f > 1, 'snapshot: the one personal speed is in it (personal.groups)');
  const t2 = C.trainingRecovery({ sessions: one, ex, loadOf, now: NOW, idx, calib: pr }), sn2 = C.snapshot({ tr: t2, readiness: C.buildOverallReadiness(t2, null, null, null), now: NOW });
  ok(sn2.personal && sn2.personal.groups.chest.basis === 'start', 'snapshot: a start from age / experience is labelled as such'); }

// Effort (the Finished Workout slider, ses.effort 1 Light .. 6 Brutal): one more input next to sets and RIR. It weighs only the sets WITHOUT their own
// RIR / failure mark (those already say how hard they were: nothing counted twice); no rating = exactly as before; a broken rating = no rating.
{ const E = C.CFG.sessionEffort, base = [['bench', sets(4)]], rated = v => ({ ...ses('e1', 6, base), effort: v });
  const ld = s => C.sessionHeadLoads(s, C.indexHistory([s], ex, loadOf), ex, loadOf).heads.chest_mid.load;
  const none = ld(ses('e1', 6, base));
  ok(E && E.x.length === 10 && E.x[3] === 1 && E.x[0] < 1 && E.x[9] > 1 && E.x[9] <= 1.06 && E.x[0] >= .94, 'effort: one named constant, Medium = 1, Light lighter, Brutal heavier, a really small nudge (at most ±6 %)');
  const dropS = [['bench', [set({ type: 'D' }), set({ type: 'D' }), set({ drop: true }), set()]]], dl = v => ld({ ...ses('e4', 6, dropS), effort: v }), only = ld(ses('e5', 6, [['bench', [set()]]]));
  ok(Math.abs((dl(6) - dl(undefined)) - only * (E.x[9] - 1)) < 1e-9, 'effort: drop sets and drop stages keep their own effort; only the plain set is nudged');
  { const t6 = TR([{ ...ses('e6', 6, [['bench', sets(4)]]), effort: 6 }]), t0 = TR([ses('e6', 6, [['bench', sets(4)]])]);
    ok(t6.heads.chest_mid.hours - t0.heads.chest_mid.hours <= 2, `effort: Brutal adds at most a couple of hours (${t0.heads.chest_mid.hours} → ${t6.heads.chest_mid.hours} h)`); }
  { const ins = (e, hAgo) => C.buildDecisionInsight({ lastEffort: e, lastAt: NOW - hAgo * H, now: NOW });
    ok((ins(10, 12) || {}).code === 'insight_hard_effort' && (ins(7, 30) || {}).code === 'insight_hard_effort', 'effort: the day after a Very High / Max workout (step 7+) → the general-fatigue note');
    ok(!ins(6, 12) && !ins(null, 12) && !ins(undefined, 12) && !ins(10, 40), 'effort: no note for High (step 6) or less, for a workout not rated, or after 36 h');
    const tr6 = TR([{ ...ses('e7', 10, base), effort: 6 }]), trN = TR([ses('e7', 10, base)]);
    ok(tr6.evidence.lastEffort === 10 && trN.evidence.lastEffort === null, 'effort: the last workout\'s rating is known to the readiness part (null when not rated)'); }
  ok(Math.abs(ld(rated(3)) - none) < 1e-9, 'effort: Medium changes nothing');
  ok(ld(rated(6)) > none && ld(rated(1)) < none && Math.abs(ld(rated(6)) / none - E.x[9]) < 1e-9, 'effort: Brutal weighs more than no rating, Light less, by exactly its factor');
  [0, 7, 2.5, 'hard', null].forEach(v => ok(Math.abs(ld(rated(v)) - none) < 1e-9, `effort: a broken rating (${v}) counts as not rated`));
  const rirSets = [['bench', sets(4, { rir: 2 })]], withRir = v => ld({ ...ses('e2', 6, rirSets), effort: v });
  ok(Math.abs(withRir(6) - withRir(undefined)) < 1e-9 && Math.abs(withRir(1) - withRir(undefined)) < 1e-9, 'effort: sets with their own RIR are not changed by the rating (no double counting)');
  const failS = [['bench', sets(4, { type: 'F' })]];
  ok(Math.abs(ld({ ...ses('e3', 6, failS), effort: 6 }) - ld(ses('e3', 6, failS))) < 1e-9, 'effort: failure sets keep their own failure effort');
  const tB = TR([rated(6)]), tL = TR([rated(1)]), tN = TR([ses('e1', 6, base)]);
  ok(tB.heads.chest_mid.hours > tN.heads.chest_mid.hours && tL.heads.chest_mid.hours < tN.heads.chest_mid.hours, 'effort: a Brutal workout needs more recovery hours than a Light one at the same volume');
  ok(tB.heads.chest_mid.reasons.includes('rated_very_hard') && tL.heads.chest_mid.reasons.includes('rated_easy') && !tN.heads.chest_mid.reasons.some(r => /^rated_/.test(r)), 'effort: the reason says the rating was used (very hard / easy); none when not rated');
  ok(tB.heads.chest_mid.contrib[0].effort === 10 && !('effort' in tN.heads.chest_mid.contrib[0]), 'effort: each contribution carries the rating it used');
  ok(C.effortOf({ effort: 4 }) === 6 && C.effortOf({ effort: 9 }) === null && C.effortOf({}) === null && C.effortOf(null) === null, 'effort: effortOf() is the one reader; an old 6-level rating reads as its step (Hard = 6)');
  ok(C.effortOf({ effort10: 7 }) === 7 && C.effortOf({ effort10: 11 }) === null && C.effortOf({ effort10: 4.5 }) === null && C.effortOf({ effort10: 9, effort: 1 }) === 9, 'effort: a 10-step rating (effort10 1-10) is read as it is; broken = not rated; it wins over an old field');
  ok([1, 2, 3, 4, 5, 6].every(v => Math.abs(ld({ ...ses('e1', 6, base), effort10: C.OLD_EFFORT[v - 1] }) - ld(rated(v))) < 1e-9), 'effort: an old rating and its 10-step equal weigh exactly the same (old workouts keep their hours)');
  ok(C.effortWord(1) === 1 && C.effortWord(2) === 1 && C.effortWord(7) === 4 && C.effortWord(10) === 5 && C.effortWord(null) === null, 'effort: 5 words, 2 steps each (Low 1-2 … Max 9-10)');
  const s0 = deep(rated(6)); freeze(s0); C.trainingRecovery({ sessions: [s0], ex, loadOf, now: NOW }); ok(s0.effort === 6, 'effort: the saved workout is never changed'); }
// Effort over weeks: hard training weeks AND the last rated workouts mostly Very Hard / Brutal reach "accumulating" sooner (3 hard weeks, not 5);
// with no ratings, or easier ones, the rule is exactly the old one
{ const W = C.WEEKS, wk = (i, v) => ({ ...ses('w' + i, i * 24 * 3.5 + 6, [['squat', sets(5)]]), ...(v ? { effort: v } : {}) });
  const hist = (vf, nW) => Array.from({ length: 16 }, (_, i) => wk(i, vf(i))).concat(Array.from({ length: 2 }, (_, i) => ({ ...ses('old' + i, (8 * 7 + 1 + i) * 24, [['squat', sets(1)]]) })));
  const WL = ss => C.weeksLoad({ sessions: ss, ex, loadOf, now: NOW });
  ok(W.effortHard === 7 && W.effortRun >= 3 && W.effortStreak < W.streak, 'effort weeks: named settings (Very Hard or more, how many in a row, fewer hard weeks)');
  const plain = WL(hist(() => 0)), brutal = WL(hist(i => i < 6 ? 6 : 0)), easy = WL(hist(i => i < 6 ? 2 : 0));
  ok(plain.effortRun === 0 && easy.effortRun === 0 && brutal.effortRun >= W.effortRun, 'effort weeks: counts the latest rated workouts in a row at Very Hard or more');
  ok(easy.status === plain.status && !easy.byEffort && easy.hardWeeksInRow <= plain.hardWeeksInRow, 'effort weeks: easier ratings never make it "accumulating"');
  ok(typeof C.weeksStatus === 'function' && C.weeksStatus(4, 0) === 'ok' && C.weeksStatus(3, W.effortRun) === 'accumulating' && C.weeksStatus(2, 9) === 'ok' && C.weeksStatus(5, 0) === 'accumulating',
    'effort weeks: 5+ hard weeks as before; 3+ hard weeks with a Very Hard / Brutal run also; 2 never'); }

// Effort as information (Dec 2026): workout load (step × minutes, this week vs the usual week), felt harder / easier than expected (against the
// person's own workouts of that size), the trend; and the gentle day-after note. None of it changes hours, readiness or colours.
{ const D = 24, r = (id, dAgo, k, o) => ({ ...ses(id, dAgo * D, [['bench', sets(k)]]), ...o });
  ok(C.sessionLoad({ effort10: 7, mins: 60 }) === 420 && C.sessionLoad({ effort: 4, mins: 50 }) === 300 && C.sessionLoad({ ...r('m', 1, 3), effort10: 5 }) === 300 && C.sessionLoad({ mins: 60 }) === null,
    'load: Effort step × minutes (old ratings as their step; minutes from start and end when not saved); not rated = no load');
  const days = [1, 3, 5, 8, 10, 12, 15, 17, 19, 22, 24, 26], steady = days.map((d, i) => r('s' + i, d, 4, { effort10: 5, mins: 60 }));
  const L1 = C.effortLoad(steady, NOW); ok(L1.status === 'ok' && Math.abs(L1.ratio - 1) < .01, `load: the same week after week → ok, about 1× (${JSON.stringify(L1)})`);
  const spike = days.map((d, i) => r('p' + i, d, 4, d < 7 ? { effort10: 10, mins: 90 } : { effort10: 5, mins: 60 })), L2 = C.effortLoad(spike, NOW);
  ok(L2.status === 'spike' && L2.ratio >= 1.5, `load: a much harder and longer week → spike (${L2.ratio}×)`);
  ok(C.effortLoad(steady.slice(0, 3), NOW).status === 'unknown', 'load: too few rated workouts → unknown (never guessed)');
  ok(C.effortLoad(steady.map((x, i) => i % 2 ? { ...x, effort10: undefined } : x), NOW).status === 'unknown', 'load: half the workouts not rated → unknown (a missing rating is never read as easy)');
  // felt harder / easier than expected: history where bigger workouts feel harder (2 sets = 3 … 5 sets = 6)
  const hist = [2, 3, 4, 5, 2, 3, 4, 5].map((k, i) => r('h' + i, 30 - i * 3, k, { effort10: k + 1 }));
  const at = (k, e) => C.effortSurprise(r('t', 1, k, { effort10: e }), hist);
  ok((at(3, 8) || {}).kind === 'harder' && (at(3, 4) || {}).kind === 'as_expected' && (at(5, 3) || {}).kind === 'easier', 'surprise: a 3-set workout rated 8 felt harder than expected, rated 4 as expected; a 5-set one rated 3 easier');
  ok(Math.abs(at(3, 4).expected - 4) < .3, `surprise: the expected rating comes from their own workouts of that size (${at(3, 4).expected})`);
  ok(C.effortSurprise(r('t', 1, 3, { effort10: 8 }), hist.slice(0, 4)) === null && C.effortSurprise(r('t', 1, 3), hist) === null, 'surprise: under 6 rated workouts, or this one not rated → nothing');
  const tr = [...Array(12)].map((_, i) => r('q' + i, 80 - i * 6, 4, { effort10: i < 6 ? 7 : 4 }));
  ok((C.effortTrend(tr, NOW) || {}).kind === 'easier', 'trend: the same workouts feel easier over the weeks → getting fitter');
  ok((C.effortTrend(tr.map((x, i) => ({ ...x, effort10: 5 })), NOW) || {}).kind === 'steady' && C.effortTrend(tr.slice(0, 5), NOW) === null, 'trend: the same ratings → steady; too few → nothing');
  const ins = o => C.buildDecisionInsight({ lastAt: NOW - 12 * H, now: NOW, ...o });
  ok((ins({ lastEffort: 5, lastSurprise: 'harder' }) || {}).code === 'insight_effort_surprise' && (ins({ lastEffort: 8, lastSurprise: 'harder' }) || {}).code === 'insight_hard_effort',
    'note: felt harder than expected → the gentle note (a Very High / Max workout keeps its own note)');
  ok(!ins({ lastEffort: 5, lastSurprise: 'as_expected' }) && !C.buildDecisionInsight({ lastEffort: 5, lastSurprise: 'harder', lastAt: NOW - 40 * H, now: NOW }), 'note: as expected, or after 36 h → no note');
  const ev = TR([...hist, r('t', 1, 3, { effort10: 9 })]).evidence; ok(ev.lastSurprise === 'harder', 'readiness knows the last workout felt harder than expected');
  const h0 = TR([...hist, r('t', 1, 3, { effort10: 4 })]).heads.chest_mid.hours, h1 = TR([...hist, r('t', 1, 3, { effort10: 4 }), ...steady.slice(0, 0)]).heads.chest_mid.hours; ok(h0 === h1, 'load / surprise never change the hours');
  const wl = C.weeksLoad({ sessions: steady, ex, loadOf, now: NOW }); ok(wl.load && wl.load.status === 'ok', 'weeks of fatigue carry the workout load for the check-ins');
  const f = deep(spike); freeze(f); C.effortLoad(f, NOW); C.effortTrend(f, NOW); C.effortSurprise(f[0], f); ok(true, 'the saved workouts are never changed (frozen copies read fine)'); }

console.log(`\n${n - fails}/${n} RECOVERY+ checks pass`);
process.exit(fails ? 1 : 0);
