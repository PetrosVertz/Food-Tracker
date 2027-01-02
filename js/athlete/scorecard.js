// Learning 1.0 batch 2 · the silent scorecard: the app writes down what it predicted and checks it when the answer arrives, so it can
// say how right it has been (owner, 16 Dec 2026: "under wraps": shown only in Settings › AI and the Beta profiler report, never pushed).
// Food Track · Gym Buddy — plain browser script, after rechist.js. Plain code, no AI.
//   recovery  how often RECOVERY+'s base model was right (RecoveryPlus.score(): the expected-vs-actual comparisons, recomputed from the
//             workouts, nothing saved here)
//   weight    the Gym Coach's next-weight suggestion (GymIntel.progression) for each exercise of a finished workout, checked at the next
//             workout with that exercise: "hit" = a working set at that weight (or more) with at least the suggested reps.
//             forEx() feeds this back into the next suggestion for that exercise (batch 3: progression speed per lift).
// Saved: Store.big 'score:w' = [{ ex, at (ms), w, r, act, rg? (the rep range it was meant for, '8-12'), t? (tiredness it was meant for, exTired) }] on this device only (never in backups, rebuilt by use), newest 300, one open
// prediction per exercise (a newer one replaces it). A damaged list reads as empty; nothing else is written.

const AthleteScore = (() => {
  const KEY = 'score:w', MAX = 300, DAY = 864e5;
  const big = () => (typeof Store !== 'undefined' && Store.big) ? Store.big : null;
  const list = () => { const b = big(), l = b ? b.get(KEY) : null; return Array.isArray(l) ? l.filter(x => x && typeof x.ex === 'string' && +x.at > 0 && x.w != null && +x.w >= 0 && +x.r > 0) : []; };
  // the reps to reach: a number, or the low end of a range ("6-8" after a weight increase)
  const repsOf = r => Math.round(parseFloat(r)) || 0;
  const kind = id => { try{ return typeof gymIsAssist === 'function' && gymIsAssist(id) ? 'assist' : (exById(id) || {}).e === 'bodyweight' ? 'bw' : ''; }catch(e){ return ''; } };
  const S = () => typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions : [];
  const startOf = s => { const v = Date.parse(s && (s.start || s.date) || ''); return isFinite(v) ? v : 0; };
  const work = z => z && z.done && !z.skip && z.type !== 'W' && !z.drop && z.side !== 'R';

  // after a finished workout (the live workout is already closed): the next suggestion for each of its exercises
  function afterWorkout(ses, now){
    const b = big(); if(!b || !ses || !Array.isArray(ses.exercises) || typeof GymIntel === 'undefined' || !GymIntel.progression) return 0;
    now = now || Date.now(); const L = list(); let n = 0;
    [...new Set(ses.exercises.filter(x => x && x.exId && (x.sets || []).some(work)).map(x => x.exId))].forEach(ex => {
      let p = null; try{ p = GymIntel.progression(ex, (ses.exercises.find(x => x.exId === ex) || {}).reps); }catch(e){ p = null; }
      // Engines 1.0 fix 13: an increase answers with a rep RANGE ('8-12'): reaching it = that weight for the bottom of the range. (Before, it read as no number, so not one
      // increase was ever written down and forEx() below never had anything to learn from)
      const r = p ? +p.lo > 0 && /\d\s*[-–]\s*\d/.test(String(p.r)) ? +p.lo : repsOf(p.r) : 0, rg = p && +p.lo > 0 && +p.hi > 0 ? p.lo + '-' + p.hi : '';
      if(!p || p.w == null || !(+p.w > 0 || (+p.w === 0 && kind(ex))) || !(r > 0) || p.est || p.act === 'harder' || p.act === 'light') return;   // a Light Week number is not a prediction: the open one waits; estimates for a new lift are not the coach's call yet
      const i = L.findIndex(x => x.ex === ex && !done(x)); if(i > -1) L.splice(i, 1);
      L.push({ ex, at: now, w: +p.w, r, ...(rg ? { rg } : {}), act: String(p.act || '').slice(0, 12), ...(p.tired >= 0 ? { t: Math.round(p.tired * 10) / 10 } : {}) }); n++; });
    if(n) b.put(KEY, L.slice(-MAX)).catch(() => {});
    return n;
  }
  // the first workout after the prediction that has the exercise with a working set → { hit, at } | null (still open).
  // Fairer check (Dec 2026): a clearly lighter day is not a test of the suggestion (top working weight more than 15 % under it, or the
  // workout rated Low effort: 1-2 of 10) — the next workout with the exercise decides instead. Two lighter days in a row → { skip } (not judged).
  const effort = s => { try{ return typeof RecoveryCore !== 'undefined' && RecoveryCore.effortOf ? RecoveryCore.effortOf(s) : null; }catch(e){ return null; } };
  const easy = () => { try{ return typeof GymIntel !== 'undefined' && GymIntel.light ? GymIntel.light() : new Set(); }catch(e){ return new Set(); } };   // Engines 1.0 fix 4: light workouts are no test at all
  // 22 Dec 2026: the suggestion was for muscles about as tired as x.t; done clearly more tired that day = not a test of it either
  const moreTired = (x, s) => { if(!(x.t >= 0) || typeof exTired !== 'function') return false; const i = s.exercises.findIndex(e => e.exId === x.ex), v = exTired(s, i); return v > x.t && !tiredNear(v, x.t); };
  const otherReps = (x, s) => { if(!x.rg || typeof repRange !== 'function') return false; const e = s.exercises.find(z => z.exId === x.ex); return !!(e && /\d/.test(String(e.reps || ''))) && repRange(e.reps).join('-') !== x.rg; };   // fix 13: trained in another rep range that day
  function outcome(x){ const LS = easy(), ss = S().filter(q => !LS.has(q.id) && startOf(q) > x.at + 6e4 && (q.exercises || []).some(e => e && e.exId === x.ex && (e.sets || []).some(work))).sort((a, b) => startOf(a) - startOf(b)).slice(0, 2);
    for(const s of ss){ const sets = s.exercises.filter(e => e.exId === x.ex).flatMap(e => (e.sets || []).filter(work)), at = startOf(s);
      const as = kind(x.ex) === 'assist'; if(sets.some(z => (as ? (+z.w || 0) <= x.w + .01 : (+z.w || 0) >= x.w - .01) && +z.r >= x.r)) return { hit: true, at };
      const top = Math.max(0, ...sets.map(z => +z.w || 0)), ef = effort(s), light = (!as && top < x.w * .85) || (ef != null && ef <= 2) || moreTired(x, s) || otherReps(x, s);
      if(!light) return { hit: false, at }; }
    return ss.length >= 2 ? { skip: true, at: startOf(ss[1]) } : null; }
  const done = x => !!outcome(x);
  // → { n, hit, rate (0-1 | null), open } over the last `days` (default 90)
  function weight(days){ const from = Date.now() - (days || 90) * DAY; let n = 0, hit = 0, open = 0;
    list().filter(x => x.at >= from).forEach(x => { const o = outcome(x); if(!o){ open++; return; } if(o.skip) return; n++; if(o.hit) hit++; });
    return { n, hit, rate: n ? Math.round(hit / n * 100) / 100 : null, open }; }
  // Learning 1.0 batch 3: the last n weight INCREASES the coach suggested for one exercise that have been tried → [true (reached) | false]
  // oldest first. GymIntel.progression() uses it to go up more carefully (2 missed in a row) or a little sooner (3 reached in a row).
  function forEx(ex, n){ n = n || 3; const out = [];
    list().filter(x => x.ex === ex && x.act === 'increase').slice(-(n + 2)).forEach(x => { const o = outcome(x); if(o && !o.skip) out.push(!!o.hit); });
    return out.slice(-n); }
  // Learning 1.0 batch 6 (item 28, optional): does eating to target the day before go with reaching the coach's suggested weight? Only from
  // the scorecard's own checked suggestions; the day before must be a complete food day (AthleteState.counts). Fed = 95 %+ of that day's
  // calorie target, under = below 85 %. Said ONLY when sure: 8+ checks on each side and a gap of 25 points or more → { fed, under, nFed, nUnder }
  // (rates 0-1), else null. A link, never a cause; the coaches word it that way.
  // Athlete Tree step 7: the same honest test for the night before a workout: 7+ hours against less than 6.5 (the sleep they logged) → { long, short, nLong, nShort } | null
  function sleepLink(){ let H = null; try{ H = Object.fromEntries((CoachCharts.nights(400, true) || []).map(x => [x.d, x.h])); }catch(e){} if(!H) return null; const g = { long: [0, 0], short: [0, 0] };
    list().forEach(x => { const o = outcome(x); if(!o || o.skip) return; const h = H[new Date(o.at).toLocaleDateString('en-CA')], k = h >= 7 ? 'long' : h < 6.5 ? 'short' : null; if(!k) return; g[k][0]++; if(o.hit) g[k][1]++; });
    if(g.long[0] < 8 || g.short[0] < 8) return null; const a = g.long[1] / g.long[0], b = g.short[1] / g.short[0]; return Math.abs(a - b) >= .25 ? { long: Math.round(a * 100) / 100, short: Math.round(b * 100) / 100, nLong: g.long[0], nShort: g.short[0] } : null; }
  // Meal Rhythm steps 5 and 6: the checked suggestions as [{ d: the day, hit }]: one door for every honest test on them
  function checks(){ return list().map(x => { const o = outcome(x); return o && !o.skip ? { d: new Date(o.at).toLocaleDateString('en-CA'), hit: !!o.hit } : null; }).filter(Boolean); }
  // Meal Rhythm step 6: two silent tests on HOW they ate, by the same rule and stricter: 8+ checks on each side from 5+ different days, a gap of 25 points and over the noise (two standard
  // errors). carbs = 25+ g against 10 g or less in the 3 hours before that workout (its hours trusted) · spread = the complete day before with protein in 3+ meals against 2 or fewer.
  // → { carbs?: { yes, no, nYes, nNo }, spread?: … } (rates 0-1) | null. A link, never a cause; nothing else in the app changes because of it.
  function mealLink(){ const F = typeof MealFlow !== 'undefined' ? MealFlow : null; if(!F || !F.carbsBefore) return null; const out = {}, L = checks(), test = (k, f) => { const g = { yes: [], no: [] }, memo = {}; L.forEach(x => { const v = x.d in memo ? memo[x.d] : memo[x.d] = f(x.d); if(v === true) g.yes.push(x); else if(v === false) g.no.push(x); });
      const days = l => new Set(l.map(x => x.d)).size, r = l => l.filter(x => x.hit).length / l.length; if(g.yes.length < 8 || g.no.length < 8 || days(g.yes) < 5 || days(g.no) < 5) return; const a = r(g.yes), b = r(g.no), e = Math.sqrt(a * (1 - a) / g.yes.length + b * (1 - b) / g.no.length);
      if(Math.abs(a - b) >= .25 && Math.abs(a - b) >= 2 * e) out[k] = { yes: Math.round(a * 100) / 100, no: Math.round(b * 100) / 100, nYes: g.yes.length, nNo: g.no.length }; };
    test('carbs', F.carbsBefore); test('spread', F.spreadBefore); return Object.keys(out).length ? out : null; }
  function foodLink(){ const St = typeof AthleteState !== 'undefined' ? AthleteState : null, DL = typeof dayLog !== 'undefined' && dayLog ? dayLog : null; if(!St || !St.counts || !DL || typeof targetFor !== 'function') return null;
    const g = { fed: [0, 0], under: [0, 0] };
    list().forEach(x => { const o = outcome(x); if(!o || o.skip) return; const d0 = new Date(o.at); d0.setDate(d0.getDate() - 1); const d = d0.toLocaleDateString('en-CA');
      if(!St.counts(d)) return; let tg = null; try{ tg = targetFor(d); }catch(e){} if(!tg || !(+tg.k > 0)) return;
      const r = (DL[d] || []).reduce((a, e) => a + (+e.kcal || 0), 0) / +tg.k, k = r >= .95 ? 'fed' : r < .85 ? 'under' : null; if(!k) return; g[k][0]++; if(o.hit) g[k][1]++; });
    if(g.fed[0] < 8 || g.under[0] < 8) return null; const fed = g.fed[1] / g.fed[0], under = g.under[1] / g.under[0];
    return Math.abs(fed - under) >= .25 ? { fed: Math.round(fed * 100) / 100, under: Math.round(under * 100) / 100, nFed: g.fed[0], nUnder: g.under[0] } : null; }
  function recovery(){ try{ return typeof RecoveryPlus !== 'undefined' && RecoveryPlus.score ? RecoveryPlus.score() : null; }catch(e){ return null; } }
  // live: the silent tests on the recorded workouts (rest curve, hidden effort; js/athlete/livelearn.js): how far off the new way and the old way were, and which are in use
  function summary(){ let live = null; try{ live = typeof LiveLearn !== 'undefined' ? LiveLearn.tests() : null; if(live && typeof RecoveryPlus !== 'undefined' && RecoveryPlus.strain) live.strain = RecoveryPlus.strain(); }catch(e){} return { recovery: recovery(), weight: weight(), live, meals: mealLink() }; }
  function clear(){ const b = big(); if(b) b.del(KEY).catch(() => {}); }
  return { afterWorkout, forEx, checks, foodLink, sleepLink, mealLink, weight, recovery, summary, clear, _list: list };
})();
