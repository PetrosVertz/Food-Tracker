#!/usr/bin/env node
// Beta profiler checks (pure, no browser): the real js/profiler.js on a synthetic history. Run: node tools/profiler-test.js   (exit 1 = a check failed)
// Covers: empty app, report shape, observations, strength / consistency / nutrition indicators, forecast check, early-retest outcome,
// bounded log, no writes to app data, unknown stays unknown.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0, n = 0; const ok = (c, m) => { n++; if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const DAY = 864e5, NOW = Date.UTC(2026, 10, 23, 12), iso = ms => new Date(ms).toISOString(), key = ms => iso(ms).slice(0, 10);
function make(seed){
  const mem = {}, ctx = { console, Date: class extends Date { constructor(...a){ super(...(a.length ? a : [NOW])); } static now(){ return NOW; } }, Math, JSON, Set, Map, Object, Array, Number, String, isFinite, isNaN, parseFloat, Intl, Blob: class { constructor(p, o){ this.p = p; this.type = o && o.type; } } };
  vm.createContext(ctx);
  ctx.Store = { load: (k, d) => k in mem ? JSON.parse(JSON.stringify(mem[k])) : d, save: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)); return true; } };
  ctx.mem = mem; ctx.Phone = { shareFile: async () => 'shared', download(){} };
  vm.runInContext(`
    const VERSION = 'test';
    const LIBX = { bench: { id: 'bench', en: 'Bench press', m: 'chest', mu: { chest_mid: 100 } }, squat: { id: 'squat', en: 'Squat', m: 'quads', mu: { quads: 100 } }, run: { id: 'run', en: 'Run', m: 'cardio', mu: {} } };
    const exById = id => LIBX[id] || { id, en: id, m: 'other', mu: {} };
    const e1rm = (w, r) => w * (1 + r / 30);
    const dayInfo = () => ({ type: 'gym' });
    let profile = { sex: 'm', height: 180 }, weights = {}, targets = { gym: { k: 2800, p: 160, c: 300, f: 80 }, rest: { k: 2500, p: 160, c: 250, f: 80 } }, settings = {}, ui = { lang: 'en' };
    let dayLog = {}, foods = [], meals = [], fridge = [], supps = [], logPhr = {}, logFix = {}, sessions = [], exCustom = [], tpls = [], gymPlan = {};
    const RecoveryPlus = { snapshot: () => ({ v: 1, engineVersion: 't', dataFreshness: 'current', groups: { chest: { state: 'recovering', detail: 'recovering', hoursLeft: 20, conf: 'moderate' }, quads: { state: 'ready' } }, muscleHeads: {}, readiness: { level: 'normal', conf: 'low' }, overall: { assessment: 'ready', confidence: 'low' } }) };
  `, ctx);
  vm.runInContext(read('js/profiler.js') + '\n;this.Profiler = Profiler;', ctx);
  if(seed) seed(ctx, mem);
  return ctx;
}
const run = (ctx, code) => vm.runInContext(code, ctx);
const sess = (i, day, ex) => ({ id: 's' + i, date: key(day), start: iso(day), mins: 60, vol: 5000, prs: [], exercises: ex });
const sets = (w, r, k) => Array.from({ length: k }, () => ({ w: String(w), r: String(r), done: true, type: 'N' }));

(async () => {
  // 1. empty app
  let c = make(); let r = c.Profiler.report();
  ok(r.kind === 'food-tracker-beta-profile' && r.training.sessions === 0 && r.food.daysLogged === 0, 'empty app: a valid report, nothing invented');
  ok(r.observations.some(o => /No workouts/.test(o)) && r.observations.some(o => /Food is barely logged/.test(o)), 'empty app: says what is missing');
  ok(r.progress.indicators.every(i => i.verdict === 'not enough data' || i.what === 'recovery advice'), 'empty app: progress says not enough data, never a guess');

  // 2. twelve weeks of a lifter: bench 80 → 92 kg x 5, squat flat, food logged, forecasts saved, one early retest
  c = make((ctx, mem) => {
    const S = [], start = NOW - 84 * DAY;
    for(let w = 0; w < 12; w++) for(const d of [0, 3]){ const t = start + (w * 7 + d) * DAY; S.push(sess(S.length, t, [{ exId: 'bench', rest: 120, sets: sets(80 + w, 5, 3) }, { exId: 'squat', rest: 180, sets: sets(100, 5, 3) }])); }
    // the last bench workout comes 10 h after a forecast that said chest needed 20 more hours, and is worse than normal
    const early = NOW - 2 * DAY, f0 = early - 10 * 36e5;
    S.push(sess(S.length, early, [{ exId: 'bench', rest: 120, sets: sets(70, 5, 3) }]));
    run(ctx, 'sessions = ' + JSON.stringify(S)); const log = {}; for(let i = 0; i < 20; i++) log[key(NOW - i * DAY)] = [{ kcal: 2780, p: 165, c: 300, f: 80 }]; run(ctx, 'dayLog = ' + JSON.stringify(log));
    mem.profiler = { v: 1, since: NOW - 60 * DAY, opens: { [key(NOW)]: 3 }, errors: [], workouts: [], forecasts: [{ at: f0, groups: { chest: { st: 'recovering', h: 20, c: 'moderate' } }, heads: {} }, { at: NOW - 5 * DAY, groups: { chest: { st: 'recovering', h: 6, c: 'low' } }, heads: {} }] };
    run(ctx, 'weights = ' + JSON.stringify({ [key(NOW - 30 * DAY)]: { kg: 80 }, [key(NOW)]: { kg: 82 } }));
  });
  r = c.Profiler.report();
  // Engines 1.0 fix 18: the report reads what the app really stores (targets.gym.k, logFix), and half-logged days stay out of the average (fix 14)
  ok(r.goals && r.goals.gym.kcal === 2800 && r.goals.rest.kcal === 2500, `fix 18: the calorie targets are in the report (${JSON.stringify(r.goals && r.goals.gym)})`);
  { run(c, 'logFix = { "gyros": { name: "Gyros", n: 2 }, "toast": { name: "Toast", n: 1 } }'); ok(c.Profiler.report().food.foodFixes === 2, 'fix 18: the food corrections are counted');
    const part = [key(NOW - 1 * DAY), key(NOW - 2 * DAY)]; run(c, 'dayLog[' + JSON.stringify(part[0]) + '] = [{ kcal: 300, p: 10, c: 30, f: 8 }]; dayLog[' + JSON.stringify(part[1]) + '] = [{ kcal: 300, p: 10, c: 30, f: 8 }];');
    c.AthleteState = { counts: d => !part.includes(d) }; ok(c.Profiler.report().food.avgLast14.kcal === 2780, 'fix 14: half-logged days are not in the average'); delete c.AthleteState; }
  const bench = r.progress.strengthByLift.find(l => l.id === 'bench'), squat = r.progress.strengthByLift.find(l => l.id === 'squat');
  ok(r.training.sessions === 25 && r.training.avgPerWeek >= 1.9, 'lifter: sessions and weekly rate read from the history');
  ok(bench && bench.changePct > 3, 'bench: estimated 1RM trend is up (' + (bench && bench.changePct) + '%)');
  ok(squat && Math.abs(squat.changePct) < 1, 'squat: flat stays flat');
  ok(r.progress.indicators.find(i => i.what === 'strength').verdict === 'improving', 'strength indicator: improving');
  ok(r.food.last30 >= 20 && r.progress.nutritionOutcome.proteinAtLeast90pctOfTarget === 100, 'food: adherence counted on logged days only');
  ok(r.body.change30dKg === 2, 'body: 30-day change from weigh-ins');
  const chk = r.recovery.check; const row = chk.groupRows.find(z => z.status === 'trained_before_ready');
  ok(chk.issued === 2 && row && row.trainedHoursBeforeReady > 5 && row.trainedHoursBeforeReady < 15, 'forecast check: trained about 10 h before the forecast ready time');
  ok(r.progress.earlyRetests.tested === 1 && r.progress.earlyRetests.rows[0].e1rmVsOwnRecentNormPct < -5, 'early retest: the worse session is compared with his own norm');
  ok(r.who.featuresActuallyUsed.includes('logsFood') && r.who.usualTrainingTime, 'who: described from what he did');
  const before = JSON.stringify([run(c, 'sessions'), run(c, 'dayLog'), run(c, 'weights'), run(c, 'profile')]);
  await c.Profiler.exportFile(); c.Profiler.report(); c.Profiler.tick('open');
  ok(before === JSON.stringify([run(c, 'sessions'), run(c, 'dayLog'), run(c, 'weights'), run(c, 'profile')]), 'profiler never changes app data');

  // 3. bounded log and caught errors
  c = make(); for(let i = 0; i < 200; i++){ c.Profiler.logError('e' + i, 'x.js:1'); c.Profiler.afterWorkout({ id: 'w' + i, exercises: [] }); }
  ok(c.mem.profiler.errors.length === 30 && c.mem.profiler.forecasts.length <= 120 && c.mem.profiler.workouts.length <= 60, 'log stays small (errors 30, forecasts 120, workouts 60)');
  ok(c.mem.profiler.forecasts[0].groups.chest.h === 20 && c.mem.profiler.forecasts[0].groups.quads.st === 'ready', 'a forecast is saved as issued');
  // Effort section (Dec 2026): how often the slider is used, the spread over the 5 words, workout load, the trend and "felt harder than expected"
  { const E = make((ctx) => { const S = []; for(let i = 0; i < 10; i++){ const t = NOW - (60 - i * 6) * DAY; S.push({ ...sess(i, t, [{ exId: 'bench', rest: 120, sets: sets(80, 5, 3) }]), ...(i < 8 ? (i % 2 ? { effort10: 9 } : { effort: 2 }) : {}) }); }
      run(ctx, 'sessions = ' + JSON.stringify(S));
      ctx.RecoveryCore = { effortOf: s => Number.isInteger(s.effort10) ? s.effort10 : Number.isInteger(s.effort) ? [2, 3, 4, 6, 8, 10][s.effort - 1] : null, effortWord: v => Math.ceil(v / 2), sessionLoad: s => 60 * (s.effort10 || 3),
        effortLoad: () => ({ status: 'spike', acute: 2700, chronic: 1350, ratio: 2 }), effortTrend: () => ({ kind: 'easier', diff: -2, n: 12 }), effortSurprise: () => ({ kind: 'harder', expected: 4, e: 9 }) }; });
    const R = E.Profiler.report(), ef = R.effort;
    ok(ef.available && ef.ratedLast12w === 8 && ef.workoutsLast12w === 10 && ef.ratedPct === 80 && ef.spread.Max === 4 && ef.spread.Medium === 4 && ef.oldScaleRatings === 4, `Effort: rated share and the spread over the 5 words, old ratings counted as their step (${JSON.stringify(ef.spread)})`);
    ok(ef.last.length === 8 && ef.last[1].word === 'Max' && ef.last[1].felt === 'harder' && ef.last[0].oldScale === true, 'Effort: the last rated workouts with their word, load and how they felt against expectation');
    ok(R.observations.some(o => /Effort slider: 8 of 10 workouts rated/.test(o)) && R.observations.some(o => /Workout load \(Effort × minutes\): this week 2700, usual week 1350 \(2×\): a sudden jump/.test(o))
      && R.observations.some(o => /Effort trend: workouts of the same size feel easier/.test(o)) && R.observations.some(o => /felt harder than workouts of their size/.test(o)), 'Effort: the observations say it in plain words');
    ok(R.observations.some(o => /still uses how hard they felt/.test(o)) && R.who.detailLevel.effortSlider === 'rates 80% of workouts', 'Effort: no RIR but rated workouts → recovery still uses effort (the old "cannot refine" line is gone)'); }
  { const Z = make(); ok(Z.Profiler.report().effort.available === false, 'Effort: without RECOVERY+ loaded the section says not available (nothing invented)'); }
  // Dec 2026: the detailed report. Bodyweight sets, Left / Right pairs, real targets (k), one test per workout, weeks off, the set-by-set log, food days, errors
  { const at = NOW - 3 * DAY, S = (w, r, o) => ({ w: String(w), r: String(r), done: true, type: 'N', ...o });
    const D = make((ctx, mem) => { run(ctx, `LIBX.dips = { id: 'dips', en: 'Chest dips', m: 'chest', e: 'bodyweight', mu: { chest_mid: 100 } }; targets = { gym: { k: 2200, p: 135, c: 300, f: 70 }, rest: { k: 2000, p: 135, c: 250, f: 70 } }; tpls = [{ id: 'p', name: 'PUSH', exercises: [] }]; supps = [{ id: 'cr', name: 'Creatine' }]; var suppLog = {};`);
      const mk = (i, t, x) => ({ ...sess(i, t, [{ exId: 'dips', sets: [S('0', 12, { at: t }), S('', 11, { at: t + 15e4 })] }, { exId: 'bench', sets: [S(20, 8, { side: 'L' }), S(20, 8, { side: 'R' }), S(20, 7, { type: 'F', side: 'L' }), S(20, 7, { side: 'R' })] }]), tplId: 'p', planned: [['dips', 3], ['bench', 2], ['squat', 3]], ...x });
      run(ctx, 'sessions = ' + JSON.stringify([mk(0, NOW - 30 * DAY), mk(1, NOW - 28 * DAY), mk(2, at)]));
      run(ctx, 'dayLog = ' + JSON.stringify({ [key(NOW - 2 * DAY)]: [{ name: 'Oats', time: '08:00', kcal: 1100, p: 70 }, { name: 'Oats', time: '20:00', kcal: 1100, p: 70 }], [key(NOW)]: [{ name: 'Oats', time: '08:00', kcal: 300, p: 10 }] }));
      run(ctx, 'suppLog = ' + JSON.stringify({ [key(NOW - DAY)]: { takes: { cr: [1] } } }));
      const F = h => ({ at: at - h * 36e5, groups: { chest: { st: 'recovering', h: 5, c: 'low' }, quads: { st: 'ready', h: 0 } }, heads: {} }); mem.profiler = { v: 1, since: NOW - 60 * DAY, opens: {}, workouts: [], forecasts: [F(30), F(20), F(12)], errors: [{ at: 1, msg: 'x', src: 'a.js:1' }, { at: 2, msg: 'x', src: 'a.js:1', v: '1' }, { at: 3, msg: 'y', src: 'b.js:1' }] }; });
    const R = D.Profiler.report(), dp = R.training.topExercises.find(x => x.id === 'dips'), last = R.workouts[R.workouts.length - 1];
    ok(dp.bodyweight && dp.sets === 6 && dp.usualReps === 12 && dp.setToSetSeconds === 150 && dp.lastWorkout === 'BWx12, BWx11', 'detail: dips with no kg are counted and shown as body weight (' + dp.lastWorkout + ')');
    ok(R.training.topExercises.find(x => x.id === 'bench').sets === 6 && R.training.avgWorkingSetsPerSession === 4, 'detail: a Left / Right pair is one set, not two');
    ok(last.savedWorkout === 'PUSH' && last.plannedNotDone.join() === 'squat' && last.exercises[0].plannedSets === 3 && last.exercises[0].mainSets === 2 && last.exercises[1].sets === '20x8L, 20x8R, 20x7FL, 20x7R', 'detail: the last workouts set by set, next to the plan (' + JSON.stringify(last.exercises[1].sets) + ')');
    ok(R.training.perWeekLast12.includes(0) && R.training.avgPerWeek < 1, 'detail: a week with no workout counts as 0 (' + R.training.perWeekLast12.join() + ')');
    ok(R.recovery.check.trainedAfterReady === 1 && R.recovery.check.groupRows.length === 1, 'detail: three openings before one workout are one test, not three');
    ok(R.goals.gym.kcal === 2200 && R.progress.nutritionOutcome.daysChecked === 1 && R.progress.nutritionOutcome.kcalWithin10pctOfTarget === 100, 'detail: the calorie targets are read, today (not over) is not judged');
    ok(R.foodDetail.days.length === 2 && R.foodDetail.topFoods[0].name === 'Oats' && R.foodDetail.topFoods[0].times === 3 && R.foodDetail.days[1].countsAsComplete === false && R.supplements[0].daysTakenOfLast14 === 1, 'detail: food day by day, usual foods and supplements');
    ok(R.logging.bodyweightSetsNoKg === 6 && R.logging.weightedSetsNoKg === 0 && R.log.errors.length === 2 && R.log.errors.find(e => e.msg === 'x').times === 2, 'detail: what is missing in the records; the same error is one line');
    ok(R.recovery.recent[0].readyGroups === 1 && R.recovery.recent[0].notReady.chest && !R.recovery.recent[0].notReady.quads, 'detail: saved readings list only what was not ready');
    let calls = 0; D.AthleteState = { habits: () => { calls++; if(calls > 3) throw new Error('loop'); D.Profiler.report({ brief: true }); return { skips: [], swaps: [], sets: [], reps: [] }; }, experience: () => ({ level: 'intermediate' }) }; ok(D.Profiler.report().learned.experience.level === 'intermediate' && calls === 1, 'detail: the report and the habits never ask each other in a circle'); }
  console.log(`\n${n - fails}/${n} profiler checks pass`); process.exit(fails ? 1 : 0);
})();
