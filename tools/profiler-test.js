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
  // 2 Jan 2027 (owner): planned reps + suggested weight next to what was done, how the coaches are used, which pages, the app version of each error
  { const at = NOW - 2 * DAY, advice = ctx => vm.runInContext(read('js/athlete/advice.js') + '\n;this.AdviceCheck = AdviceCheck;', ctx);
    const A = make((ctx, mem) => { advice(ctx); run(ctx, 'sessions = ' + JSON.stringify([0, 1, 2].map(i => ({ ...sess(i, at - (2 - i) * 3 * DAY, [{ exId: 'bench', reps: '8-12', rest: 120, sets: sets(80, i === 2 ? 5 : 9, 3) }, { exId: 'squat', rest: 180, sets: sets(100, 5, 2) }]) }))));
      ctx.AthleteScore = { _list: () => [0, 1, 2].map(i => ({ ex: 'bench', at: at - (2 - i) * 3 * DAY - 36e5, w: 80, r: 9, rg: '8-12', act: 'reps' })) }; });
    const R = A.Profiler.report(), w = R.workouts[2].exercises; ok(R.schema === 3 && w[0].plannedReps === '8-12' && w[1].plannedReps === null, 'item 1: the planned reps stand next to the sets; none planned = null, not a guess');
    ok(w[0].suggested === '80x8-12' && w[0].suggestionWas === 'heavy' && w[0].repsPossibleAtIt === 5 && w[0].suggestionKind === 'reps' && !('suggested' in w[1]), `item 2: the suggested weight, its kind and how it turned out (${JSON.stringify([w[0].suggested, w[0].suggestionWas])}); unknown is left out`);
    ok(R.advice.n === 3 && R.advice.fits === 2 && R.advice.heavy === 1 && R.advice.latest.length === 3 && !JSON.stringify(R.advice.latest).includes('"ses"'), 'item 2: the totals and the newest rows agree with the workouts'); ok(A.Profiler.report({ brief: true }).advice === null, 'the short report leaves the heavy parts out');
    { const many = JSON.parse(JSON.stringify(R)); ok(Array.isArray(R.fileNotes) && R.observations.every(o => !/suggestion|timer|Coach cards|plan asks/i.test(o)), 'the new notes are in the file only, never among the lines the User Profile page prints'); many.fileNotes = ['PROBE']; ok(!A.Profiler.text(many).includes('PROBE') && !/80x8-12|heavy/.test(A.Profiler.text()), 'the page text leaves them out'); }
    { const M = make(ctx => { advice(ctx); const t = i => NOW - (20 - i * 3) * DAY; run(ctx, 'sessions = ' + JSON.stringify([0, 1, 2, 3, 4].map(i => sess(i, t(i), [{ exId: 'bench', reps: '12-20', rest: 120, sets: sets(80, 6, 2) }])))); ctx.AthleteScore = { _list: () => [0, 1, 2, 3, 4].map(i => ({ ex: 'bench', at: t(i) - 36e5, w: 80, r: 12, rg: '12-20', act: 'reps' })) }; }), N = M.Profiler.report().fileNotes;
      ok(N.some(x => /suggestions checked: 5\. Fitted 0%, too heavy 5, too light 0 \(still few\)/.test(x)) && N.some(x => /bench 12-20 \(really 6\)/.test(x)), 'the file says it in words: 5 suggestions, all too heavy, because the plan asks 12-20 and they do 6'); }
    const P = make(); ok(P.Profiler.report().advice === null && P.Profiler.report().coaches.suggestions.answered === 0, 'without the comparison file and the coaches: null and zeros, no crash'); }
  { const SECRET = 'my secret knee', d = n => key(NOW - n * DAY), C = make(ctx => { const q = (who, text) => ({ who, text, at: 1 });
      ctx.AthleteChats = { records: () => [{ id: 'gym', day: d(0), msgs: [q('me', SECRET), q('bot', SECRET), q('me', 'b'), null] }, { id: 'gym', day: d(50), msgs: [q('me', 'x'), q('bot', 'y')] }, { id: 'chef', day: d(1), msgs: [q('bot', 'hello')] }] };
      const L = (sp, act, k) => ({ at: NOW - DAY, sp, act, i: 0, ...(k ? { k } : {}), x: SECRET }); ctx.AthleteMemory = { ledger: () => [L('gym', 'apply', 'swap'), L('gym', 'apply', 'swap'), L('gym', 'undo', 'swap'), L('gym', 'dismiss', 'swap'), L('chef', 'dismiss'), L('gym', 'other', 'swap'), L('gym', 'apply', SECRET), null], restingAll: () => [] }; });
    const r = C.Profiler.report(), c = r.coaches, sw = c.suggestions.byKind.find(x => x.kind === 'swap'); ok(c.chats.gym.questions === 3 && c.chats.gym.answers === 2 && c.chats.gym.daysAsked === 2 && c.chats.gym.questionsLast30d === 2 && c.chats.gym.daysLast30d === 1 && c.chats.gym.lastDay === d(0), 'item 3: questions and days per coach, all time and the last 30 days ' + JSON.stringify(c.chats.gym));
    ok(c.chats.food.questions === 0 && c.chats.food.daysAsked === 0 && c.chats.food.lastDay === null, 'item 3: a coach that only spoke by itself was not asked'); ok(sw.applied === 2 && sw.undone === 1 && sw.refused === 1 && sw.keptPct === 33 && c.suggestions.applied === 3 && c.suggestions.refused === 2, 'item 3: applied, undone and refused per kind ' + JSON.stringify(sw));
    ok(!C.Profiler.text().includes(SECRET) && c.suggestions.byKind.some(x => x.kind === 'other'), 'item 3: no message, card name or odd label ever gets into the file'); }
  { let T = NOW; const G = make(); run(G, 'var libShown = k => k !== "fridge"; var GSEC = { "gym-week": 1, "gym-prog": 1 };'); const D0 = G.Date; G.Date = class extends D0 { constructor(...a){ super(...(a.length ? a : [T])); } static now(){ return T; } }; const p = G.Profiler, rep = () => p.report().pagesUsed, pg = (r, k) => r.pages.find(x => x.name === k) || {};
    ok(rep().since === null && rep().pages.length === 0 && rep().neverOpened.length === 0, 'item 4: before any counting it says so, and calls nothing unused');
    p.page('today'); p.page('today'); T += 3 * 6e4; p.page('gym-prog'); T += 9 * 36e5; p.page('today'); T += 6e4; p.win('ovFood'); p.win('ovFood'); let r = rep(); ok(pg(r, 'today').opened === 2 && pg(r, 'today').minutes === 4 && pg(r, 'today').days === 1, 'item 4: the same page drawn twice is one visit; minutes add up ' + JSON.stringify(pg(r, 'today')));
    ok(pg(r, 'gym-prog').minutes === 30, 'item 4: a phone put down for 9 hours counts 30 minutes at most'); ok(r.windows[0].name === 'Food' && r.windows[0].opened === 2 && !('minutes' in r.windows[0]), 'item 4: windows are counted apart'); ok(r.neverOpened.includes('gym-week') && !r.neverOpened.includes('today') && !r.neverOpened.includes('fridge'), 'item 4: pages never opened are named, hidden ones are not');
    T += DAY; p.page('gym'); p.page('today'); r = rep(); ok(pg(r, 'today').days === 2 && pg(r, 'today').opened === 3, 'item 4: different days are counted'); const was = JSON.stringify(G.mem.profiler); rep(); rep(); ok(was === JSON.stringify(G.mem.profiler), 'item 4: looking at the report twice counts nothing twice');
    ['<img src=x>', '', null, undefined, 7, 'x'.repeat(60), 'a b'].forEach(x => { p.page(x); p.win(x); }); p.flushPages(); ok(Object.keys(G.mem.profiler.pages).every(k => ['today', 'gym', 'gym-prog', 'w:Food'].includes(k)), 'item 4: odd names are never saved'); for(let i = 0; i < 400; i++) p.win('ovX' + i); p.flushPages(); ok(Object.keys(G.mem.profiler.pages).length === 150 && G.mem.profiler.pages.today, 'item 4: at most 150 names, the ones really used stay');
    const old = { v: 1, since: NOW - 9 * DAY, opens: { [key(NOW)]: 2 }, errors: [{ at: 5, msg: 'old', src: '' }], forecasts: [], workouts: [{ id: 'w' }] }, O = make((ctx, mem) => { mem.profiler = JSON.parse(JSON.stringify(old)); }); O.Profiler.page('today'); O.Profiler.flushPages(); const m = O.mem.profiler; ok(m.pages.today.n === 1 && m.since === old.since && JSON.stringify([m.opens, m.errors, m.workouts]) === JSON.stringify([old.opens, old.errors, old.workouts]), 'an older log without pages is added to, nothing in it is lost');
    const bad = [{ pages: 'x' }, { pages: [1] }, { pages: { today: 7 } }, { pages: { today: { n: 'a', d: null, s: 'b' } } }, { vers: 'x' }]; ok(bad.every(b => { const B = make((ctx, mem) => { mem.profiler = { ...old, ...b }; }); B.Profiler.page('today'); const r = B.Profiler.report(); return r.pagesUsed && r.pagesUsed.pages.find(x => x.name === 'today').opened === 1 && Array.isArray(r.log.versions); }), 'a damaged page count starts again instead of breaking the report'); }
  { const E = make((ctx, mem) => { mem.profiler = { v: 1, since: NOW, opens: {}, forecasts: [], workouts: [], vers: [['old', NOW - DAY]], errors: [{ at: 1, msg: 'a', src: '' }, { at: 2, msg: 'a', src: '', v: 'old' }, { at: 3, msg: 'b', src: '' }] }; }); let r = E.Profiler.report(); const a = r.log.errors.find(e => e.msg === 'a'); ok(a.versions.join() === 'old' && a.withoutVersion === 1 && a.inThisVersion === false && r.log.errors.find(e => e.msg === 'b').withoutVersion === 1, 'item 5: old errors without a version are counted as such, never given one'); ok(r.fileNotes.some(o => /^None of the caught errors/.test(o)), 'item 5: it says when all errors are from older versions');
    E.Profiler.page('gym'); E.Profiler.logError('a', 'x.js:1'); E.Profiler.logError('a', 'x.js:1'); E.Profiler.tick('open'); E.Profiler.tick('open'); r = E.Profiler.report(); const z = r.log.errors.find(e => e.msg === 'a'); ok(z.versions.join() === 'old,test' && z.inThisVersion === true && z.pages.join() === 'gym' && z.times === 4, 'item 5: a new error carries its version and the page it happened on ' + JSON.stringify(z.versions)); ok(r.log.versions.map(v => v.version).join() === 'old,test', 'item 5: each app version is listed once, with its first day'); }
  console.log(`\n${n - fails}/${n} profiler checks pass`); process.exit(fails ? 1 : 0);
})();
