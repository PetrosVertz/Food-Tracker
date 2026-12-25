// RECOVERY+ — the one owner of muscle recovery and, separately, overall readiness (docs/architecture/contracts.md › RECOVERY+).
// Offline, no AI, no network. Two parts:
//  • RecoveryCore: pure functions (no DOM, no globals) — tested in tools/recovery-test.js.
//      trainingRecovery()       local muscle recovery per head (21 heads) → 10 display groups, from finished workouts only
//      acuteFatigue()           short-term fatigue inside the live workout (kept apart; never written into recovery)
//      calibrate()              slow, bounded personal adjustment from comparable performances
//      evaluateSleepSupport()   sleep context (never changes muscle hours)
//      evaluateNutritionSupport() food context, goal-aware (never changes muscle hours; missing / partial logs = unknown)
//      assessWorkout()          a planned workout against the forecast head states → proceed / consider_adjustment / unknown
//      buildOverallReadiness(), buildDecisionInsight(), snapshot()
//  • RecoveryPlus: the app adapter — reads sessions / active / plan / food / goal through the existing globals, caches, and publishes
//      RecoveryPlus.snapshot() (recovery.v1, also the v:1 shape Gym Coach reads). Coaches explain it; they never recompute or overwrite it.
// All numbers below are product heuristics (labelled), not medical constants. Evidence notes: docs/architecture/recovery-plus.md.
const RecoveryCore = (() => {
  const ENGINE = 'recplus-2.0.0';
  const HEADS21 = ['chest_upper', 'chest_mid', 'chest_lower', 'delt_front', 'delt_side', 'delt_rear', 'lats', 'upper_back', 'traps', 'lower_back',
    'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'quads', 'hamstrings', 'glutes', 'abductors', 'adductors', 'calves'];
  const GROUP = { chest_upper: 'chest', chest_mid: 'chest', chest_lower: 'chest', delt_front: 'shoulders', delt_side: 'shoulders', delt_rear: 'shoulders',
    lats: 'back', upper_back: 'back', traps: 'back', lower_back: 'back', biceps: 'arms', triceps: 'arms', forearms: 'arms', abs: 'core', obliques: 'core',
    quads: 'quads', hamstrings: 'hamstrings', glutes: 'glutes', abductors: 'glutes', adductors: 'adductors', calves: 'calves' };
  const GROUPS10 = ['chest', 'shoulders', 'back', 'arms', 'core', 'quads', 'hamstrings', 'glutes', 'adductors', 'calves'];
  const BIG = new Set(['chest_mid', 'chest_upper', 'lats', 'upper_back', 'lower_back', 'quads', 'hamstrings', 'glutes', 'adductors']);
  // ---- configurable heuristics (product choices; the base hours and the 80 % / 24 h rules are the app's existing, unchanged ones)
  const CFG = {
    windowH: 168,          // a workout older than 7 days leaves no residual local fatigue in this model
    readyAt: .2,           // "ready" = estimated residual fatigue ≤ 20 % (the existing ≥ 80 % recovered rule)
    needsRestH: 24,        // more than 24 h left = Needs Rest, 1–24 h = Recovering (existing rule)
    baseH: [48, 36],       // full-recovery time for ~3 hard sets: big / small heads (existing)
    perSetH: 7, maxH: 96,  // +7 h per extra effective hard set, at most 96 h (existing)
    loadFull: 6,           // effective hard sets at which a head's fatigue is "full"
    minLoad: .25,          // below this a head is not counted as trained in that workout
    significant: 25,       // % share of an exercise that makes a head matter for that exercise's warning
    primary: 40,           // % share that makes a head a primary mover
    dropChild: .4,         // a drop under another set adds 40 % of a set (it is not a new full set)
    effort: { fail: 1.3, rir: [1.3, 1.15, 1, .9, .8], dropSet: 1.15, negatives: 1.1, eccentric: 1.15 },
    novelty: [1.15, 1.07, 1],  // first time / 1–2 times before / familiar (repeated-bout effect)
    // Engines 1.0 fix 12: many or few reps no longer change what a set costs (studies do not show that light sets tire a muscle less: near failure they can take
    // longer). Sets done and how close to failure decide. easy: a set with no reps in reserve logged whose estimated 1RM is under 60% of their best was far from failure
    easy: { under: .6, x: .85 },
    calib: { min: .85, max: 1.2, needN: 3, step: .04, days: 90 },
    acuteHalfMin: 25,      // in-workout fatigue fades with a ~25 min half-life (separate from recovery)
    staleLogDays: 21,      // no logged workout for this long: "ready" only with low confidence
    // Effort (the Finished Workout slider; 10 steps behind 5 words, Low · Medium · High · Very High · Max; read through effortOf()): how hard the whole workout felt — mostly GENERAL fatigue (weeks of
    // fatigue, the day-after note), so on muscle hours it is only a very small nudge (owner, 10 Dec 2026: "a really small factor"; at most ±6 %).
    // It multiplies ONLY plain sets: never a set with its own RIR, a failure set / failure drop or a drop set (those already set the hours well);
    // no rating = 1 (exactly as before). hard / easy: from this rating up / down the reasons say the rating was used.
    // x: one factor per step 1-10. An old 6-level rating reads as its step (OLD_EFFORT) and gets exactly its old factor (Light .96 … Brutal 1.06).
    sessionEffort: { x: [.95, .96, .98, 1, 1.01, 1.02, 1.03, 1.04, 1.05, 1.06], hard: 7, easy: 3, noteH: 36 },
  };
  // Effort is saved as sessions[].effort10 (a whole number 1-10, Dec 2026). Workouts rated before that keep effort (1 Light .. 6 Brutal), never
  // rewritten: they read as Light 2 · Easy 3 · Medium 4 · Hard 6 · Very Hard 8 · Brutal 10. The 5 words on screen are 2 steps each (effortWord).
  const OLD_EFFORT = [2, 3, 4, 6, 8, 10];
  // the one reader of a workout's Effort: a whole number 1-10, else null (not rated / broken: never guessed)
  const effortOf = s => !s ? null : Number.isInteger(s.effort10) && s.effort10 >= 1 && s.effort10 <= 10 ? s.effort10 : Number.isInteger(s.effort) && s.effort >= 1 && s.effort <= 6 ? OLD_EFFORT[s.effort - 1] : null;
  // the word shown for a step: 1 Low (1-2) · 2 Medium (3-4) · 3 High (5-6) · 4 Very High (7-8) · 5 Max (9-10); null = not rated
  const effortWord = v => Number.isInteger(v) && v >= 1 && v <= 10 ? Math.ceil(v / 2) : null;
  // does this set already say how hard it was? (RIR logged, or a failure set / finished failure drop)
  const ownEffort = z => (z.rir != null && z.rir !== '' && isFinite(+z.rir)) || z.type === 'F' || !!z.fd || z.type === 'D' || !!z.drop;
  const isNum = x => typeof x === 'number' && isFinite(x);
  const ts = v => { const n = typeof v === 'number' ? v : Date.parse(v); return isFinite(n) ? n : NaN; };
  const sesEnd = s => { const e = ts(s.end); return isFinite(e) ? e : ts(s.start); };
  const headHours = (h, load) => Math.min(CFG.maxH, (BIG.has(h) ? CFG.baseH[0] : CFG.baseH[1]) + CFG.perSetH * Math.max(0, load - 3));
  const stateOfH = h => h > CFG.needsRestH ? 'needs_rest' : h > 0 ? 'recovering' : 'ready';
  const legacySt = st => ({ needs_rest: 'low', recovering: 'mid', ready: 'ok', unknown: 'unk' }[st] || 'unk');
  const CONF = ['unknown', 'low', 'moderate', 'high'], confMin = (a, b) => CONF[Math.min(CONF.indexOf(a), CONF.indexOf(b))];

  // valid muscle map of an exercise: { head: % } for the 21 heads only; null when the exercise has no usable mapping (unknown / custom without muscles)
  function muOf(ex){
    if(!ex || !ex.mu || typeof ex.mu !== 'object') return null;
    const out = {}; let n = 0;
    Object.entries(ex.mu).forEach(([h, v]) => { if(GROUP[h] && isNum(+v) && +v > 0){ out[h] = Math.min(100, +v); n++; } });
    return n ? out : null;
  }
  // effort of one finished set (0 = does not count): warm-ups 0; the R half of an L/R pair 0 (the pair counts once); a drop under a set 0.4
  // rec (optional): the exercise record; a timed hold (rec.hold = seconds per rep-equivalent) counts its seconds ÷ that factor as reps
  const repsOf = (z, rec) => { const n = +z.r || 0; return rec && rec.hold > 0 && n > 0 ? Math.max(1, Math.round(n / rec.hold)) : n; };
  function setEffort(z, rec){
    if(!z || !z.done || z.type === 'W' || z.side === 'R') return 0;
    const E = CFG.effort, rir = isNum(z.rir) ? Math.max(0, Math.round(z.rir)) : (isNum(+z.rir) && z.rir !== '' && z.rir != null ? Math.max(0, Math.round(+z.rir)) : null);
    let e = rir == null ? (z.type === 'F' ? E.fail : 1) : E.rir[Math.min(4, rir)];
    if(z.type === 'F' || z.fd) e = Math.max(e, E.fail);   // Patch 08: a finished failure drop (fd) is real failure work
    if(z.type === 'D') e *= E.dropSet;
    if(+z.ng > 0) e *= E.negatives;
    return (z.drop ? CFG.dropChild : 1) * e;
  }
  const e1 = (load, r) => r >= 1 && r <= 12 && load > 0 ? load * (1 + r / 30) : 0;

  // ---------------------------------------------------------------- history index (built once per data change)
  // ex(exId) → exercise record { mu, p, id, en, m }; loadOf(exId, w) → kg actually moved (bodyweight / assisted conventions)
  function indexHistory(sessions, ex, loadOf){
    const list = (Array.isArray(sessions) ? sessions : []).filter(s => s && Array.isArray(s.exercises) && isFinite(sesEnd(s))).slice().sort((a, b) => sesEnd(a) - sesEnd(b));
    const byEx = {};   // exId → [{ end, best, sid, start, reps, rir, pos }] (Learning 1.0: reps / RIR of the best set and the exercise's place in the workout, for like-with-like)
    list.forEach(s => { const st = ts(s.start), n = s.exercises.length; s.exercises.forEach((x, k) => { if(!x || !x.exId) return; let best = 0, bz = null;
      (x.sets || []).forEach(z => { if(!z || !z.done || z.type === 'W' || z.drop || z.side === 'R') return; const v = e1(loadOf ? loadOf(x.exId, +z.w || 0) : (+z.w || 0), repsOf(z, ex ? ex(x.exId) : null)); if(v > best){ best = v; bz = z; } });
      const rir = bz && bz.rir != null && bz.rir !== '' && isFinite(+bz.rir) ? +bz.rir : bz && bz.type === 'F' ? 0 : null;
      (byEx[x.exId] = byEx[x.exId] || []).push({ end: sesEnd(s), best, sid: s.id, start: isFinite(st) ? st : sesEnd(s), reps: bz ? repsOf(bz, ex ? ex(x.exId) : null) : 0, rir, pos: n > 1 ? k / (n - 1) : 0 }); }); });
    return { list, byEx };
  }
  // per session per head: { load, sets, rirSets, failSets, dropSets, ex:[ids] } + unknown exercises
  // attMu (optional, handoff part 07): (exId, attachmentKey) -> the split with that attachment ({ head: % }) or null. Not chosen or no shift known = the
  // exercise's own split, so the numbers are exactly as before. Pure: the caller passes it in; nothing here reads the screen or the store.
  const muWith = (rec, x, attMu) => { if(attMu && x && x.att && rec){ try{ const m = attMu(x.exId, x.att); if(m) return muOf({ ...rec, mu: m }) || muOf(rec); }catch(e){} } return muOf(rec); };
  function sessionHeadLoads(s, idx, ex, loadOf, attMu, exf, felt){   // exf (C9): { exId: { f } } → o.fl = the load weighted by each exercise's factor · felt: the step (1-10) the recording says, only for a workout they did not rate (strainTest)
    const out = {}, unknown = [], end = sesEnd(s), ef = effortOf(s) || felt || null, efX = ef ? CFG.sessionEffort.x[ef - 1] : 1;
    (s.exercises || []).forEach(x => {
      if(!x || !x.exId) return; const rec = ex(x.exId), mu = muWith(rec, x, attMu);
      const counted = (x.sets || []).filter(z => setEffort(z, rec) > 0);
      if(!counted.length) return;
      if(!mu){ if(!rec || rec.m !== 'cardio') unknown.push(x.exId); return; }
      const prior = (idx.byEx[x.exId] || []).filter(q => q.end < end - 6e4), recent = prior.filter(q => end - q.end <= 90 * 864e5);
      const nov = CFG.novelty[Math.min(2, prior.length >= 3 ? 2 : prior.length ? 1 : 0)];
      const ecc = /hinge|squat|lunge|rdl|split|nordic|bulgarian/i.test(`${rec.p || ''} ${x.exId}`) ? CFG.effort.eccentric : 1;
      const best = Math.max(0, ...recent.map(q => q.best));
      counted.forEach(z => { let e = setEffort(z, rec) * nov * ecc * (ownEffort(z) ? 1 : efX);
        if(best > 0 && z.type !== 'F' && !z.fd && (z.rir == null || z.rir === '')){ const v = e1(loadOf ? loadOf(x.exId, +z.w || 0) : (+z.w || 0), repsOf(z, rec)); if(v > 0 && v < best * CFG.easy.under) e *= CFG.easy.x; }
        Object.entries(mu).forEach(([h, pc]) => { const o = out[h] = out[h] || { load: 0, sets: 0, rirSets: 0, failSets: 0, dropSets: 0, ex: [] };
          o.load += pc / 100 * e; if(exf) o.fl = (o.fl || 0) + pc / 100 * e * (exf[x.exId] ? exf[x.exId].f : 1);
          if(pc >= 10 && !z.drop){ o.sets++; if(z.rir != null && z.rir !== '') o.rirSets++; if(z.type === 'F' || z.rir === 0) o.failSets++; if(z.type === 'D') o.dropSets++; }
          if(pc >= 10 && z.drop && z.fd) o.failSets++;   // Patch 08: a finished failure-drop stage counts as a failure set (plain drops still do not)
          if(!o.ex.includes(x.exId)) o.ex.push(x.exId); }); });
    });
    return { heads: out, unknown };
  }

  // ---------------------------------------------------------------- personal calibration (slow, bounded, needs repeated evidence)
  // Learning 1.0 batch 2: EXPECTED vs ACTUAL. Every time an exercise is done again (24 h to 10 days after a comparable session), the base model
  // (no personal factor) says how much fatigue its main muscle should still carry at the start of that workout, from EVERY workout that trained
  // it; that becomes an expected performance (PERF.k: full leftover fatigue ≈ 30 % weaker; ready, ≤ 20 % left, ≈ 6 %). The real best set is
  // compared with the usual best of comparable sessions (similar reps ± 3, a similar place in the workout, last 60 days, median of up to 3):
  //   held up (≥ 98 % of usual) while the model expected a clear drop (expected ≤ 96 %)  → "recovers faster" evidence
  //   clearly worse than expected (6+ points under)                                       → "recovers slower" evidence (not when the best set had 3+ reps in reserve)
  //   anything else                                                                        → neutral (counts as a comparison, moves nothing)
  // So both directions can be learned at any gap, not only on days the model calls "not ready". o.dayW(day) (optional, 0-1) makes an odd day
  // (very little food logged …) count for less. o.light (a Set of workout ids): easy workouts say nothing about recovery, so they are neither judged
  // nor used as the usual (Engines 1.0 fix 4; before, every light week read as "recovers slower"). Pure: the result is recomputed from the records, never stored as a second truth.
  const PERF = { k: .3, fastHeld: .98, fastExp: .96, slowBy: .06, repsNear: 3, posNear: .34, minGapH: 24, maxGapH: 240, refDays: 60, easyRir: 3 };
  function pairEvidence(idx, ex, now, o){
    o = o || {}; const from = now - CFG.calib.days * 864e5, out = [], easy = o.light && o.light.has ? o.light : new Set();
    // the base model's fatigue history per head (all workouts from 10 days before the window), uncalibrated on purpose
    const hist = {}; idx.list.filter(s => sesEnd(s) >= from - 10 * 864e5 && sesEnd(s) <= now + 6e4).forEach(s => { let r; try{ r = sessionHeadLoads(s, idx, ex, o.loadOf, o.attMu); }catch(e){ return; }
      Object.entries(r.heads).forEach(([h, v]) => { if(v.load < CFG.minLoad) return; (hist[h] = hist[h] || []).push({ end: sesEnd(s), A: Math.min(1, v.load / CFG.loadFull), T: headHours(h, v.load) }); }); });
    const fatigue = (h, t) => Math.min(1, (hist[h] || []).reduce((a, c) => c.end < t - 6e4 ? a + c.A * Math.max(0, 1 - (t - c.end) / 36e5 / c.T) : a, 0));
    const near = (a, b) => (!(a.reps > 0) || !(b.reps > 0) || Math.abs(a.reps - b.reps) <= PERF.repsNear) && Math.abs((a.pos || 0) - (b.pos || 0)) <= PERF.posNear;
    Object.entries(idx.byEx).forEach(([id, arr]) => {
      const mu = muOf(ex(id)); if(!mu) return; const [h, pc] = Object.entries(mu).sort((a, b) => b[1] - a[1])[0]; if(pc < CFG.primary) return;
      for(let i = 1; i < arr.length; i++){ const B = arr[i]; if(easy.has(B.sid) || B.end < from || B.end > now + 6e4 || !(B.best > 0)) continue;
        const all = arr.slice(0, i).filter(A => A.best > 0 && A.end < B.start && B.start - A.end <= PERF.refDays * 864e5 && near(A, B)), prev = all.filter(A => !easy.has(A.sid)); if(!prev.length) continue;
        const gap = (B.start - all[all.length - 1].end) / 36e5; if(gap < PERF.minGapH || gap > PERF.maxGapH) continue;
        const ref = prev.slice(-3).map(x => x.best).sort((a, b) => a - b), mid = ref.length % 2 ? ref[(ref.length - 1) / 2] : (ref[ref.length / 2 - 1] + ref[ref.length / 2]) / 2;
        const F = fatigue(h, B.start), exp = 1 - PERF.k * F, ratio = B.best / mid;
        let w = 1; if(o.dayW){ try{ const x = +o.dayW(new Date(B.start).toISOString().slice(0, 10)); if(isNum(x)) w = Math.max(0, Math.min(1, x)); }catch(e){} }
        const kind = ratio >= PERF.fastHeld && exp <= PERF.fastExp ? 'fast' : ratio <= exp - PERF.slowBy && !(B.rir >= PERF.easyRir) ? 'slow' : 'even';
        out.push({ exId: id, h, g: GROUP[h], at: B.start, gap: Math.round(gap), F: Math.round(F * 100) / 100, exp: Math.round(exp * 1000) / 1000, ratio: Math.round(ratio * 1000) / 1000, kind, w }); }
    });
    return out;
  }
  // Recorder 1.0 step 5 (owner, 24 Dec 2026): a silent test. What the recording says about a workout (LiveLearn.signals(): h = hidden effort: slower reps, bigger drops, longer
  // rests than usual · d = the same work with shorter rests) against what this model got wrong the next time those muscles worked (pairEvidence: ratio − exp, so everything
  // the model already counts is out of it, and nothing is counted twice). Walk-forward, one check per workout: how far off with and without the signal, each time only from
  // the workouts before it. Used only while it wins (16+ checks, over one and a half standard errors, 5 % closer), and then only for a workout they did NOT rate, as a step on the same
  // small Effort table (at most −5 % / +6 % on plain sets). A rating always wins. → { h: { on, n, now, was, b }, d: { … } } (now / was: percent points off)
  const STRAIN = { need: 16, se: 1.5, edge: .95, within: 120, min: .2, ridge: 3, last: 60 };
  function strainTest(idx, pairs, sig, ex){ const out = {}, got = id => sig && (sig.get ? sig.get(id) : sig[id]), by = new Map();
    const tr = new Map(), trains = (s, h) => { let m = tr.get(s); if(!m){ m = new Set(); (s.exercises || []).forEach(x => { const mu = x && muOf(ex(x.exId)); if(mu && (x.sets || []).some(z => setEffort(z, ex(x.exId)) > 0)) Object.entries(mu).forEach(([k, pc]) => { if(pc >= CFG.significant) m.add(k); }); }); tr.set(s, m); } return m.has(h); };
    (Array.isArray(pairs) ? pairs : []).forEach(p => { let s = null; for(let i = idx.list.length - 1; i >= 0; i--){ const q = idx.list[i], e = sesEnd(q); if(e < p.at && trains(q, p.h)){ s = q; break; } } if(!s) return;
      const w = 1 - (p.at - sesEnd(s)) / 36e5 / STRAIN.within, z = got(s.id); if(!z || w < STRAIN.min) return; const b = by.get(p.at) || []; b.push({ r: p.ratio - p.exp, z, w }); by.set(p.at, b); });
    const B = [...by.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1]), av = l => l.reduce((a, v) => a + v, 0) / (l.length || 1);
    ['h', 'd'].forEach(k => { const C = []; let n = 0, mr = 0, mu = 0, sxx = 0, sxy = 0; const beta = () => Math.min(0, sxy / (sxx + STRAIN.ridge));   // harder can only mean weaker next time; the other way round is chance
      B.forEach(l => { const q = l.filter(x => isNum(x.z[k])); if(!q.length) return; const r = av(q.map(x => x.r)), u = av(q.map(x => x.z[k] * x.w)); if(n >= 4) C.push([Math.abs(r - mr - beta() * (u - mu)), Math.abs(r - mr)]); n++; const dr = r - mr, du = u - mu; mr += dr / n; mu += du / n; sxx += du * (u - mu); sxy += du * (r - mr); });
      const L = C.slice(-STRAIN.last), d = L.map(c => c[1] - c[0]), m = av(d), se = Math.sqrt(d.reduce((a, v) => a + (v - m) ** 2, 0) / Math.max(1, d.length - 1) / Math.max(1, d.length)), a = av(L.map(c => c[0])), b = av(L.map(c => c[1])), pt = v => Math.round(v * 1000) / 10;
      out[k] = { on: L.length >= STRAIN.need && m > STRAIN.se * se && a <= b * STRAIN.edge, n: L.length, now: pt(a), was: pt(b), b: Math.round(beta() * 1000) / 1000 }; });
    return out; }
  // the step (1-10; 4 = normal, changes nothing) an unrated workout gets from the winning signal(s) | null
  function strainStep(test, z){ const l = ['h', 'd'].filter(k => test && test[k] && test[k].on && z && isNum(z[k])).map(k => z[k]); return l.length ? Math.max(1, Math.min(10, Math.round(4 + 2 * l.reduce((a, v) => a + v, 0) / l.length))) : null; }
  // how right the base model was (the scorecard's recovery part): a comparison is "right" when the real performance landed within the
  // model's band (neutral), "off" when it was clearly faster or slower. → { n, right, fast, slow, rate (0-1 | null) } over the pairs given
  function pairScore(pairs){ const P = Array.isArray(pairs) ? pairs : [], n = P.length, fast = P.filter(x => x.kind === 'fast').length, slow = P.filter(x => x.kind === 'slow').length;
    return { n, right: n - fast - slow, fast, slow, rate: n ? Math.round((n - fast - slow) / n * 100) / 100 : null }; }
  // Group factor from the pairs (+ soreness ratings that disagreed with the estimate: o.extra = { group: { fast, slow } }, each worth
  // SORE_W — soreness and strength recovery often disagree, so a rating counts for half a workout comparison, at most 3 per side).
  // The factor moves CFG.calib.step per net telling comparison, between min and max. Learning 1.0 batch 3: it slides in — with fewer than
  // CFG.calib.needN (weighted) telling comparisons it is blended with the start factor (c = tell ÷ needN), so there is no sudden jump.
  // o.prior: a starting factor from age / experience; it fades out as the person's own evidence comes in (never raises confidence).
  // o.said (Engines 1.0 fix 16): the factor for what the user said themselves ("I recover slower"). It replaces the age / experience start, and their workouts then count for
  // at most half (SAID_C): their own answer never disappears, and never hides what the lifting shows.
  // o.pairs: pairEvidence already computed (else it is computed here with o.loadOf / o.attMu / o.dayW).
  const SORE_W = .5, SAID_C = .5;
  // Learning 1.0 batch 3: how sure a personal number is, from how many comparisons it rests on (shown as a small label, told to the coaches)
  const SURE = { fair: 4, sure: 10 };
  function sureOf(n){ return n >= SURE.sure ? 'sure' : n >= SURE.fair ? 'fair' : 'learning'; }
  function calibrate(idx, ex, now, o){
    o = o || {}; const ev = {}, pairs = o.pairs || pairEvidence(idx, ex, now, o);
    pairs.forEach(p => { const e = ev[p.g] = ev[p.g] || { fast: 0, slow: 0, n: 0 }; e.n++; if(p.kind === 'fast') e.fast += p.w; else if(p.kind === 'slow') e.slow += p.w; });
    Object.entries(o.extra || {}).forEach(([g, x]) => { if(!GROUPS10.includes(g) || !x) return; const e = ev[g] = ev[g] || { fast: 0, slow: 0, n: 0 };
      const fa = Math.max(0, Math.min(6, x.fast | 0)), sl = Math.max(0, Math.min(6, x.slow | 0)); e.fast += Math.min(3, fa * SORE_W); e.slow += Math.min(3, sl * SORE_W); e.n += fa + sl; e.felt = fa + sl; });
    const out = {}, said = isNum(o.said), pr = said ? Math.max(CFG.calib.min, Math.min(CFG.calib.max, o.said)) : isNum(o.prior) ? Math.max(1, Math.min(CFG.calib.max, o.prior)) : 1, mine = said ? { said: true } : {};
    Object.entries(ev).forEach(([g, e]) => { const tell = e.fast + e.slow, sure = sureOf(e.n);
      if(!(tell > 0)){ out[g] = { f: 1, n: e.n, used: false, c: 0, sure, ...(pr !== 1 ? { prior: pr, ...mine } : {}) }; return; }
      // Learning 1.0 batch 3: sliding confidence — no wall at needN; the evidence takes over from the start factor in steps (c = tell ÷ needN)
      const c = Math.min(said ? SAID_C : 1, tell / CFG.calib.needN), raw = 1 + CFG.calib.step * (e.slow - e.fast);
      const f = Math.max(CFG.calib.min, Math.min(CFG.calib.max, pr * (1 - c) + raw * c));
      out[g] = { f: Math.round(f * 100) / 100, n: e.n, used: true, c: Math.round(c * 100) / 100, sure, ...(pr !== 1 && c < 1 ? { prior: pr } : {}), ...mine, ...(e.felt ? { felt: e.felt } : {}) }; });
    if(pr !== 1) GROUPS10.forEach(g => { if(!out[g]) out[g] = { f: 1, n: 0, used: false, prior: pr, ...mine }; });
    return out;
  }

  // ONE way to count sets for the whole app (Engines 1.0 fix 5; before: three ways, so the same week read 8, 11 or 14 chest sets depending on the page).
  // A done working set (no warm-up, no drop stage, a Left + Right pair once, not skipped) counts 1 for the muscles that do most of the work and half for
  // the helpers: a head with 70%+ of the exercise's top head = 1, 30%+ = half, less = nothing. The parts of one muscle (upper / mid / lower chest; lats, upper back, traps) are one; muscles that only share a group (biceps and
  // triceps, front and rear delts) are counted apart and the group shows its best trained one, so 10-20 sets a week means the same for every group.
  // The attachment's own split counts when one was used (o.attMu). o.undone also counts sets still to do in the running workout.
  // → { n: sets really done, heads: { h: sets }, groups: { g: sets }, direct: { h: sets counted 1 only } }
  const SETW = { full: .7, half: .3 }, UNIT = { chest_upper: 'chest', chest_mid: 'chest', chest_lower: 'chest', lats: 'back', upper_back: 'back', traps: 'back' }, unitOf = h => UNIT[h] || h;
  function setShares(mu){ const top = Math.max(0, ...Object.values(mu || {})), heads = {}, units = {}; if(!(top > 0)) return { heads, units };
    Object.entries(mu).forEach(([h, v]) => { const w = v >= top * SETW.full ? 1 : v >= top * SETW.half ? .5 : 0; if(!w || !GROUP[h]) return; heads[h] = w; units[unitOf(h)] = Math.max(units[unitOf(h)] || 0, w); });
    return { heads, units }; }
  function countSets(list, ex, o){ o = o || {}; const out = { n: 0, heads: {}, groups: {}, direct: {} }, un = {}, add = (m, k, v) => { m[k] = (m[k] || 0) + v; };
    (Array.isArray(list) ? list : []).forEach(s => (s && Array.isArray(s.exercises) ? s.exercises : []).forEach(x => { if(!x || !x.exId) return; const mu = muWith(ex(x.exId), x, o.attMu); if(!mu) return;
      const n = (x.sets || []).filter(z => z && (z.done || (o.undone && !x.ended)) && !z.skip && z.type !== 'W' && !z.drop && z.side !== 'R').length; if(!n) return;
      out.n += n; const w = setShares(mu); Object.entries(w.units).forEach(([u, v]) => add(un, u, v * n)); Object.entries(w.heads).forEach(([h, v]) => { add(out.heads, h, v * n); if(v === 1) add(out.direct, h, n); }); }));
    Object.keys(GROUP).forEach(h => { const v = un[unitOf(h)]; if(v) out.groups[GROUP[h]] = Math.max(out.groups[GROUP[h]] || 0, v); });
    return out; }
  const groupSetsOf = (s, ex, attMu) => countSets([s], ex, { attMu }).groups;   // one workout, per muscle group
  // Learning 1.0 batch 2: how much EXTRA work a muscle group handles. entries = the soreness check-in answers after a workout that gave that
  // group clearly more hard sets than usual: [{ g, s (0-10), x (sets ÷ usual) }]. Per group with 2+ answers (x ≥ 1.3): mean ≤ 3.5 → 'high'
  // (big jumps leave it fresh), ≥ 6.5 → 'low' (big jumps hit it hard), else 'normal'. Soreness is a weak signal, so this is only ever a
  // label for the coaches' suggestions (keep jumps smaller), never a change to hours or readiness. → { group: { level, n, avg } }
  function volumeTolerance(entries){ const by = {};
    (Array.isArray(entries) ? entries : []).forEach(e => { if(!e || !GROUPS10.includes(e.g) || !isNum(+e.s) || !(+e.x >= 1.3)) return; (by[e.g] = by[e.g] || []).push(Math.max(0, Math.min(10, +e.s))); });
    const out = {}; Object.entries(by).forEach(([g, l]) => { if(l.length < 2) return; const avg = Math.round(l.reduce((a, v) => a + v, 0) / l.length * 10) / 10;
      out[g] = { level: avg <= 3.5 ? 'high' : avg >= 6.5 ? 'low' : 'normal', n: l.length, avg }; });
    return out; }

  // Coaches 3.0 C9: which exercises tire this person more (or less) than the model expects — the same expected-vs-actual comparisons as
  // calibrate(), per exercise and RELATIVE to its muscle group's own calibration (so nothing is counted twice). Needs 3 telling comparisons;
  // bounded 0.9–1.15; the combined personal factor on a head's hours stays within CFG.calib min–max. → { exId: { f, n } } (only the ones in use)
  const EXF = { min: .9, max: 1.15, needN: 3, step: .04 };
  function exerciseFactors(idx, ex, now, cal, o){
    o = o || {}; const out = {}, by = {}, pairs = o.pairs || pairEvidence(idx, ex, now, o);
    pairs.forEach(p => { const e = by[p.exId] = by[p.exId] || { fast: 0, slow: 0, n: 0, g: p.g }; e.n++; if(p.kind === 'fast') e.fast += p.w; else if(p.kind === 'slow') e.slow += p.w; });
    Object.entries(by).forEach(([id, e]) => { const tell = e.fast + e.slow; if(!(tell > 0)) return;
      const gf = cal && cal[e.g] && cal[e.g].used ? cal[e.g].f : 1, c = Math.min(1, tell / EXF.needN);   // batch 3: sliding, like calibrate()
      const f = Math.round(Math.max(EXF.min, Math.min(EXF.max, 1 - c + c * (1 + EXF.step * (e.slow - e.fast)) / gf)) * 100) / 100;
      if(Math.abs(f - 1) >= .02) out[id] = { f, n: e.n, sure: sureOf(e.n) }; });
    return out;
  }

  // ---------------------------------------------------------------- local muscle recovery
  // o: { sessions, ex, loadOf, now, calib? } → { heads, groups, evidence, unknownExercises, contrib }
  function trainingRecovery(o){
    const now = isNum(o.now) ? o.now : Date.now(), ex = o.ex, loadOf = o.loadOf;
    const idx = o.idx || indexHistory(o.sessions, ex, loadOf), cal = o.calib || calibrate(idx, ex, now), exf = o.exf || exerciseFactors(idx, ex, now, cal);
    const past = idx.list.filter(s => sesEnd(s) <= now + 6e4);
    const evidence = { sessionsTotal: past.length, recent14: past.filter(s => now - sesEnd(s) <= 14 * 864e5).length,
      lastAt: past.length ? sesEnd(past[past.length - 1]) : null, lastEffort: past.length ? effortOf(past[past.length - 1]) : null, lastSurprise: past.length ? (effortSurprise(past[past.length - 1], past) || {}).kind || null : null };
    const contrib = {}, unknownExercises = new Set();
    past.filter(s => now - sesEnd(s) <= CFG.windowH * 36e5).forEach(s => {
      const r = sessionHeadLoads(s, idx, ex, loadOf, o.attMu, exf, o.felt && o.felt[s.id]); r.unknown.forEach(u => unknownExercises.add(u));
      Object.entries(r.heads).forEach(([h, v]) => { if(v.load < CFG.minLoad) return;
        const cg = cal[GROUP[h]], fg = cg && cg.used ? cg.f : cg && cg.prior ? cg.prior : 1, fx = v.fl > 0 && v.load > 0 ? v.fl / v.load : 1;   // part 4: the age / experience start only until their own evidence
        const f = Math.max(CFG.calib.min, Math.min(CFG.calib.max, fg * fx));   // C9: group × exercise, bounded together
        (contrib[h] = contrib[h] || []).push({ sid: s.id, date: s.date, end: sesEnd(s), load: v.load, A: Math.min(1, v.load / CFG.loadFull), T: headHours(h, v.load) * f,
          sets: v.sets, rirSets: v.rirSets, failSets: v.failSets, dropSets: v.dropSets, ex: v.ex, unknown: r.unknown.length > 0, ...(effortOf(s) ? { effort: effortOf(s) } : {}) }); }); });
    const fatigueAt = (h, t) => Math.min(1, (contrib[h] || []).reduce((a, c) => a + c.A * Math.max(0, 1 - (t - c.end) / 36e5 / c.T), 0));
    const heads = {};
    HEADS21.forEach(h => {
      const cs = contrib[h] || [];
      if(!evidence.sessionsTotal){ heads[h] = { state: 'unknown', hours: null, conf: 'unknown', p: null, reasons: ['no_workout_history'], source: 'unknown', contrib: [] }; return; }
      let lo = now, hi = now + 200 * 36e5;
      if(fatigueAt(h, now) <= CFG.readyAt) hi = now;
      else { for(let i = 0; i < 40 && hi - lo > 6e5; i++){ const m = (lo + hi) / 2; if(fatigueAt(h, m) <= CFG.readyAt) hi = m; else lo = m; } }
      const hours = Math.max(0, Math.ceil((hi - now) / 36e5 - 1e-6)), st = stateOfH(hours), reasons = [];
      let conf = 'moderate';
      if(st === 'ready'){
        if(!cs.length) reasons.push('not_trained_recently');
        else reasons.push('recovered_since_last_workout');
        if(!evidence.lastAt || now - evidence.lastAt > CFG.staleLogDays * 864e5){ conf = 'low'; reasons.push('no_recent_logs'); }
        else if(evidence.recent14 >= 3) conf = 'high';
      } else {
        const sets = cs.reduce((a, c) => a + c.sets, 0), rir = cs.reduce((a, c) => a + c.rirSets, 0);
        reasons.push(cs.length > 1 ? 'accumulated_sessions' : 'recent_training');
        if(cs.some(c => c.failSets)) reasons.push('failure_or_rir0');
        if(cs.some(c => c.dropSets)) reasons.push('drop_sets');
        if(cs.some(c => c.effort >= CFG.sessionEffort.hard)) reasons.push('rated_very_hard'); else if(cs.some(c => c.effort && c.effort <= CFG.sessionEffort.easy)) reasons.push('rated_easy');
        if(cs.some(c => c.unknown)){ conf = 'low'; reasons.push('unmapped_exercise_in_session'); }
        else if(evidence.sessionsTotal < 3){ conf = 'low'; reasons.push('little_history'); }
        else if(sets && rir / sets >= .6 && cal[GROUP[h]] && cal[GROUP[h]].used && cal[GROUP[h]].c >= 1) conf = 'high';
        if(!rir) reasons.push('rir_not_recorded');
        if(cal[GROUP[h]] && cal[GROUP[h]].used && cal[GROUP[h]].f !== 1) reasons.push(cal[GROUP[h]].f > 1 ? 'personal_slower' : 'personal_faster');
      }
      const spread = { low: .35, moderate: .25, high: .15 }[conf] || .3;
      heads[h] = { state: st, hours, conf, p: Math.round((1 - fatigueAt(h, now)) * 100) / 100, reasons, source: 'estimated',
        range: hours > 0 ? [Math.max(1, Math.round(hours * (1 - spread))), Math.round(hours * (1 + spread))] : [0, 0], readyAt: hi, contrib: cs };
    });
    return { heads, groups: groupsOf(heads), evidence, unknownExercises: [...unknownExercises], calib: cal, fatigueAt };
  }
  // a group shows its worst head; "which heads" is kept, so the page can say "Arms · Biceps" and a triceps exercise is judged by triceps only
  function groupsOf(heads){
    const rank = { unknown: -1, ready: 0, recovering: 1, needs_rest: 2 }, out = {};
    GROUPS10.forEach(g => { const hs = HEADS21.filter(h => GROUP[h] === g), known = hs.filter(h => heads[h].state !== 'unknown');
      if(!known.length){ out[g] = { state: 'unknown', hours: null, conf: 'unknown', heads: [], all: hs }; return; }
      const worst = known.reduce((a, h) => rank[heads[h].state] > rank[heads[a].state] || (rank[heads[h].state] === rank[heads[a].state] && heads[h].hours > heads[a].hours) ? h : a, known[0]);
      const not = known.filter(h => heads[h].state !== 'ready').sort((a, b) => heads[b].hours - heads[a].hours);
      out[g] = { state: heads[worst].state, hours: heads[worst].hours, conf: not.length ? not.map(h => heads[h].conf).reduce(confMin) : known.map(h => heads[h].conf).reduce(confMin),
        heads: not, all: hs, range: heads[worst].range }; });
    return out;
  }
  // ---------------------------------------------------------------- what the user reported (Coaches 2.0, owner 2026-12-01)
  // reports: [{ group (one of the 10), score 0-10 (the coach card's soreness slider), at (ms) }]. A BOUNDED input next to the estimate, never a
  // replacement: the newest rating per group counts; 6-10 ("still sore") keeps that group's known heads recovering for at most (score-4)×6 h
  // from the rating (≤ 36 h), counted for 48 h; 0-3 ("fresh") shortens hours left by at most half, counted for 24 h; 4-5 changes nothing.
  // Unknown heads stay unknown. Returns a copy (tr is not changed); reasons say 'user_reported_sore' / 'user_reported_fresh'.
  function applyReports(tr, reports, now){
    now = isNum(now) ? now : Date.now(); const latest = {};
    (Array.isArray(reports) ? reports : []).forEach(r => { if(!r || !GROUPS10.includes(r.group) || !isNum(+r.score) || !isNum(r.at) || r.at > now + 6e4) return;
      const sc = Math.max(0, Math.min(10, Math.round(+r.score))), age = (now - r.at) / 36e5; if(age > 48 || (sc <= 3 && age > 24)) return;
      if(!latest[r.group] || r.at > latest[r.group].at) latest[r.group] = { score: sc, at: r.at, age }; });
    const used = Object.entries(latest).filter(([, r]) => r.score >= 6 || r.score <= 3); if(!used.length) return tr;
    const heads = { ...tr.heads };
    used.forEach(([g, r]) => HEADS21.filter(h => GROUP[h] === g).forEach(h => { const v = heads[h]; if(!v || v.state === 'unknown') return;
      let hours = v.hours, why = '';
      if(r.score >= 6){ const tgt = Math.min(36, (r.score - 4) * 6) - r.age; if(tgt > hours){ hours = Math.ceil(tgt); why = 'user_reported_sore'; } }
      else if(hours > 0){ hours = Math.ceil(hours * (.5 + r.score / 6 * .5)); why = 'user_reported_fresh'; }
      if(!why) return;
      heads[h] = { ...v, hours, state: stateOfH(hours), readyAt: now + hours * 36e5, reasons: [...v.reasons.filter(x => x !== 'recovered_since_last_workout' && x !== 'not_trained_recently'), why],
        range: hours > 0 ? [Math.max(1, Math.round(hours * .75)), Math.round(hours * 1.25)] : [0, 0], source: 'estimated+reported' }; }));
    return { ...tr, heads, groups: groupsOf(heads), reported: used.map(([g, r]) => ({ group: g, score: r.score, at: r.at })) };
  }
  // head state at a future time (no new workouts assumed): hours left shrink with the clock
  function stateAt(tr, h, t){ const v = tr.heads[h]; if(!v || v.state === 'unknown') return { state: 'unknown', hours: null };
    const hrs = Math.max(0, Math.ceil((v.readyAt - t) / 36e5 - 1e-6)); return { state: stateOfH(hrs), hours: hrs }; }

  // ---------------------------------------------------------------- fatigue over weeks (Coaches 3.0 C8) — separate from muscle recovery
  // ---------------------------------------------------------------- Effort as information (owner, Dec 2026)
  // 1. Workout load: how much a workout cost the body = its Effort step (1-10) × its minutes (the session-RPE method used in sport science).
  //    effortLoad(): the last 7 days against the usual week of the last 28 (acute : chronic). spike (1.5×+) = a sudden jump, the classic time
  //    to ease off; low (under 0.6×) = much less than usual. Only when the ratings cover the time well: 6+ rated workouts over 3+ of the 4 weeks
  //    and 70 %+ of the workouts rated (a missing rating is never read as easy). monotony: every day alike (mean ÷ spread of the 7 days).
  //    It never changes muscle hours, readiness or colours: it is information for the check-ins, the coaches and the Athlete profile.
  const EFL = { acuteD: 7, chronicD: 28, spike: 1.5, low: .6, needRated: 6, needWeeks: 3, ratedShare: .7, maxMin: 240 };
  const sesMins = s => { const m = +s.mins; if(isNum(m) && m > 0) return Math.min(EFL.maxMin, m); const a = ts(s.start), b = ts(s.end); return isFinite(a) && isFinite(b) && b > a ? Math.min(EFL.maxMin, (b - a) / 6e4) : null; };
  const sessionLoad = s => { const e = effortOf(s), m = s ? sesMins(s) : null; return e && m ? Math.round(e * m) : null; };
  function effortLoad(sessions, now){
    now = isNum(now) ? now : Date.now(); const D = 864e5;
    const L = (Array.isArray(sessions) ? sessions : []).filter(s => s && isFinite(sesEnd(s)) && sesEnd(s) <= now + 6e4 && now - sesEnd(s) < EFL.chronicD * D), R = L.filter(s => sessionLoad(s) != null);
    const out = { status: 'unknown', rated: R.length, total: L.length }, weeks = new Set(R.map(s => Math.floor((now - sesEnd(s)) / (7 * D)))).size;
    if(R.length < EFL.needRated || weeks < EFL.needWeeks || R.length < L.length * EFL.ratedShare) return out;
    const daily = new Array(EFL.acuteD).fill(0); let acute = 0, all = 0;
    R.forEach(s => { const l = sessionLoad(s), d = Math.floor((now - sesEnd(s)) / D); all += l; if(d < EFL.acuteD){ acute += l; daily[d] += l; } });
    const chronic = all / (EFL.chronicD / 7), mean = acute / EFL.acuteD, sd = Math.sqrt(daily.reduce((a, v) => a + (v - mean) * (v - mean), 0) / EFL.acuteD);
    Object.assign(out, { acute: Math.round(acute), chronic: Math.round(chronic), ratio: chronic > 0 ? Math.round(acute / chronic * 100) / 100 : null, monotony: sd > 0 ? Math.round(mean / sd * 100) / 100 : null });
    out.status = out.ratio == null ? 'unknown' : out.ratio >= EFL.spike ? 'spike' : out.ratio < EFL.low ? 'low' : 'ok';
    return out;
  }
  // 2. Felt harder / easier than expected: from the person's OWN rated workouts of the last 12 weeks (6+), how hard a workout of this size usually
  //    feels for them (a straight line through rating vs the workout's work, the same per-set effort as recovery, so RIR / failure / drops count).
  //    harder = 2+ steps (a whole word) above that, easier = 2+ below. Comparing a person only with themselves removes "everyone rates differently".
  const EFS = { weeks: 12, need: 6, word: 2 };
  const sessionWork = s => (s && s.exercises || []).reduce((a, x) => a + (x && x.sets || []).reduce((b, z) => b + (z ? setEffort(z) || 0 : 0), 0), 0);
  // Engines 1.0: Muscle Recovery, the first part of the Recovery Insights score (js/gym.js recScoreOf), 40 points. Display only.
  //  now  (25): how recovered the trained muscles are at this moment (each group = its least recovered head; big muscles count double)
  //  week (15): the hard work of the last 7 days against the person's own usual week (the middle of the 4 weeks before; 3+ of them trained, else it is
  //             still being learned and "now" counts for all 40). Up to 15% more is free, 75% more = 0. LESS than usual never costs anything.
  // longBreak: the last workout is more than 14 days ago (rested, but not a day to train hard; never called `off`: in the score that means switched off; Away Mode is something else, js/away.js).
  // → { pts, max, mp, mx, wp, wx, week, tired: [groups], longBreak, daysOff } | null
  const TLOAD = { max: 40, now: 25, week: 15, free: 1.15, zero: 1.75, need: 3, big: ['quads', 'back', 'chest', 'hamstrings', 'glutes'], tired: .8, offDays: 14 };
  function trainingLoad(o){ const now = o.now, D = 864e5, L = (Array.isArray(o.sessions) ? o.sessions : []).filter(s => s && isFinite(sesEnd(s)) && sesEnd(s) <= now + 6e4); if(!L.length || !o.tr) return null;
    const g = {}; Object.entries(o.tr.heads).forEach(([h, v]) => { if(!isNum(v.p) || (!(v.contrib || []).length && v.p >= 1)) return; const G = GROUP[h]; g[G] = Math.min(g[G] == null ? 1 : g[G], v.p); });
    let a = 0, w = 0; Object.entries(g).forEach(([G, p]) => { const k = TLOAD.big.includes(G) ? 2 : 1; a += k * p; w += k; }); const A = w ? a / w : 1;
    const work = [0, 0, 0, 0, 0]; let last = 0; L.forEach(s => { const e = sesEnd(s), i = Math.floor(Math.max(0, now - e) / (7 * D)); if(i < 5) work[i] += sessionWork(s); last = Math.max(last, e); });
    const was = work.slice(1).filter(v => v > 0).sort((x, y) => x - y), usual = was.length >= TLOAD.need ? was[was.length >> 1] : null, x = usual ? Math.round(work[0] / usual * 100) / 100 : null;
    const B = x == null ? null : Math.max(0, Math.min(1, 1 - (x - TLOAD.free) / (TLOAD.zero - TLOAD.free))), mx = B == null ? TLOAD.max : TLOAD.now, mp = Math.round(mx * A), wp = B == null ? null : Math.round(TLOAD.week * B), daysOff = Math.floor((now - last) / D);
    const low = Object.entries(g).sort((p, q) => p[1] - q[1]), tired = low.filter(([, p]) => p < TLOAD.tired);
    return { pts: mp + (wp || 0), max: TLOAD.max, mp, mx, wp, wx: TLOAD.week, week: x == null ? null : { x, usual: Math.round(usual * 10) / 10, now: Math.round(work[0] * 10) / 10 }, learned: was.length,
      tired: (tired.length || A >= .9 ? tired : low.slice(0, 1)).map(([G]) => G), longBreak: daysOff > TLOAD.offDays, daysOff }; }
  function effortModel(list){ const P = list.map(x => [sessionWork(x), effortOf(x)]).filter(p => p[0] > 0 && p[1]); if(P.length < EFS.need) return null;
    const mx = P.reduce((a, p) => a + p[0], 0) / P.length, my = P.reduce((a, p) => a + p[1], 0) / P.length, sxx = P.reduce((a, p) => a + (p[0] - mx) * (p[0] - mx), 0), sxy = P.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0);
    const b = sxx > 0 ? Math.max(0, sxy / sxx) : 0; return { n: P.length, at: w => Math.max(1, Math.min(10, my + b * (w - mx))) }; }
  function effortSurprise(s, sessions){ const e = effortOf(s); if(!e) return null; const at = sesEnd(s), W = 7 * 864e5;
    const M = effortModel((Array.isArray(sessions) ? sessions : []).filter(x => x && x !== s && x.id !== s.id && effortOf(x) && sesEnd(x) < at && at - sesEnd(x) < EFS.weeks * W)), w = sessionWork(s);
    if(!M || !(w > 0)) return null; const expected = Math.round(M.at(w) * 10) / 10, diff = Math.round((e - expected) * 10) / 10;
    return { e, expected, diff, n: M.n, kind: diff >= EFS.word ? 'harder' : diff <= -EFS.word ? 'easier' : 'as_expected' }; }
  // 3. The trend: the same kind of workout feeling easier over the weeks = getting fitter; harder = tiredness building. One line through the last
  //    12 weeks (10+ rated workouts); the newer half against the older half of what is left over after the line: 1.5+ steps apart.
  function effortTrend(sessions, now){ now = isNum(now) ? now : Date.now(); const W = 7 * 864e5;
    const L = (Array.isArray(sessions) ? sessions : []).filter(x => x && effortOf(x) && isFinite(sesEnd(x)) && sesEnd(x) <= now + 6e4 && now - sesEnd(x) < EFS.weeks * W && sessionWork(x) > 0).sort((a, b) => sesEnd(a) - sesEnd(b));
    if(L.length < 10) return null; const M = effortModel(L); if(!M) return null;
    const res = L.map(x => effortOf(x) - M.at(sessionWork(x))), h = Math.floor(res.length / 2), av = l => l.reduce((a, v) => a + v, 0) / l.length, d = Math.round((av(res.slice(h)) - av(res.slice(0, h))) * 10) / 10;
    return { n: L.length, diff: d, kind: d <= -1.5 ? 'easier' : d >= 1.5 ? 'harder' : 'steady' }; }

  // Weeks of hard training add up even when every muscle looks ready. Per rolling 7-day week (the last 8), the summed effective load of all
  // heads (the same per-set effort as recovery). base = the median of the weeks with training; a week ≥ 85 % of it is "hard", one under 60 %
  // is "lighter". status: accumulating = 5+ hard weeks in a row up to now with no lighter week (the classic point for a lighter week);
  // ok; unknown = under 6 weeks of history or under 8 workouts in the 8 weeks. Product heuristics; it never changes muscle hours or readiness.
  // Effort: when the latest rated workouts are Very High or Max (effortHard, step 7+) effortRun times in a row, effortStreak hard weeks are enough
  // (the person says it themselves; 5 weeks of numbers alone stay the rule otherwise). Not rated workouts are skipped, never counted as easy.
  const WEEKS = { n: 8, hard: .85, light: .6, streak: 5, needWeeks: 6, needSessions: 8, effortHard: 7, effortRun: 4, effortStreak: 3 };
  const weeksStatus = (hardWeeks, effortRun) => hardWeeks >= WEEKS.streak || (hardWeeks >= WEEKS.effortStreak && effortRun >= WEEKS.effortRun) ? 'accumulating' : 'ok';
  function weeksLoad(o){
    const now = isNum(o.now) ? o.now : Date.now(), idx = o.idx || indexHistory(o.sessions, o.ex, o.loadOf), W = 7 * 864e5;
    const past = idx.list.filter(s => sesEnd(s) <= now + 6e4), loads = new Array(WEEKS.n).fill(0); let inWin = 0;
    past.forEach(s => { const w = Math.floor((now - sesEnd(s)) / W); if(w < 0 || w >= WEEKS.n) return; inWin++;
      const r = sessionHeadLoads(s, idx, o.ex, o.loadOf, o.attMu); Object.values(r.heads).forEach(v => { loads[w] += v.load; }); });
    let effortRun = 0; for(const s of past.slice().reverse().filter(s => now - sesEnd(s) < WEEKS.n * W && effortOf(s))){ if(effortOf(s) >= WEEKS.effortHard) effortRun++; else break; }
    const out = { status: 'unknown', hardWeeksInRow: 0, weeks: loads.map(v => Math.round(v * 10) / 10), kind: 'estimated', effortRun, load: effortLoad(Array.isArray(o.sessions) ? o.sessions : idx.list, now) };
    if(!past.length || now - sesEnd(past[0]) < WEEKS.needWeeks * W || inWin < WEEKS.needSessions) return out;
    const tr = loads.filter(v => v > 0).sort((a, b) => a - b); if(!tr.length) return out;
    const base = tr.length % 2 ? tr[(tr.length - 1) / 2] : (tr[tr.length / 2 - 1] + tr[tr.length / 2]) / 2;
    let k = 0; while(k < WEEKS.n && loads[k] >= base * WEEKS.hard) k++;
    out.hardWeeksInRow = k; out.status = weeksStatus(k, effortRun); if(out.status === 'accumulating' && effortRun >= WEEKS.effortRun) out.byEffort = true; out.base = Math.round(base * 10) / 10;
    out.lighterWeek = loads.slice(0, WEEKS.n).findIndex(v => v < base * WEEKS.light);   // weeks ago of the most recent lighter week (-1 none)
    return out;
  }

  // ---------------------------------------------------------------- in-workout (acute) fatigue — separate from recovery
  function acuteFatigue(o){
    const a = o.active, now = isNum(o.now) ? o.now : Date.now(), out = {}; if(!a || !Array.isArray(a.exercises)) return out;
    a.exercises.forEach(x => { const rec = o.ex(x.exId), mu = muWith(rec, x, o.attMu); if(!mu) return;
      (x.sets || []).forEach(z => { const e = setEffort(z, rec); if(!e) return; const at = isNum(z.at) ? z.at : now, mins = Math.max(0, (now - at) / 6e4), k = Math.pow(.5, mins / CFG.acuteHalfMin);
        Object.entries(mu).forEach(([h, pc]) => { out[h] = (out[h] || 0) + pc / 100 * e * k; }); }); });
    Object.keys(out).forEach(h => { out[h] = Math.round((1 - Math.exp(-out[h] / 3)) * 100) / 100; });
    return out;
  }

  // ---------------------------------------------------------------- sleep context (never changes muscle hours or colours)
  // records: [{ start, end, kind: 'asleep' | 'in_bed' | 'self_report', source: 'manual' | 'wearable', rested? }] — stage fields are ignored on purpose
  function evaluateSleepSupport(o){
    const now = isNum(o.now) ? o.now : Date.now(), base = { evaluatedAt: now, observedNights: 0, sourceQuality: 'none', basis: 'none', confidence: 'unknown' };
    if(o.optOut) return { ...base, status: 'unknown', reasonCodes: ['opted_out'] };
    const recs = (o.records || []).map(r => ({ s: ts(r.start), e: ts(r.end), kind: r.kind || 'asleep', src: r.source === 'wearable' ? 'wearable' : 'manual' }))
      .filter(r => isFinite(r.s) && isFinite(r.e) && r.e > r.s && r.e <= now + 36e5 && r.e - r.s < 20 * 36e5 && r.kind === 'asleep');   // time in bed is not sleep
    if(!recs.length) return { ...base, status: 'unknown', reasonCodes: ['insufficient_sleep_data'] };
    // merge overlapping episodes (double syncs, two sources) — union of time, never added twice
    recs.sort((a, b) => a.s - b.s); const merged = [];
    recs.forEach(r => { const m = merged[merged.length - 1]; if(m && r.s <= m.e + 15 * 6e4){ m.e = Math.max(m.e, r.e); m.src = m.src === r.src ? m.src : 'mixed'; } else merged.push({ ...r }); });
    // main sleep per wake-up: episodes ≥ 3 h; shorter daytime ones are naps (context only, no "credit")
    const main = merged.filter(r => r.e - r.s >= 3 * 36e5), hrs = r => (r.e - r.s) / 36e5;
    const last28 = main.filter(r => now - r.e <= 28 * 864e5), last7 = main.filter(r => now - r.e <= 7 * 864e5), last4 = main.filter(r => now - r.e <= 4 * 864e5);
    const srcs = new Set(last7.map(r => r.src)), sourceQuality = srcs.size > 1 || srcs.has('mixed') ? 'mixed' : srcs.has('wearable') ? 'wearable' : 'manual';
    if(!last7.length) return { ...base, status: 'unknown', reasonCodes: ['sleep_data_stale'], observedNights: 0 };
    const sorted = last28.map(hrs).sort((a, b) => a - b), median = sorted.length >= 7 ? sorted[Math.floor(sorted.length / 2)] : null;
    const shortAt = median ? Math.min(6, median - 1.25) : 6;   // personal baseline when known; 6 h otherwise (7–9 h is general adult guidance, not a cut-off)
    const lastNight = last7[last7.length - 1], fresh = now - lastNight.e <= 20 * 36e5;
    const shortN = last4.filter(r => hrs(r) < shortAt).length, trend7 = last7.reduce((a, r) => a + hrs(r), 0) / last7.length;
    const res = { evaluatedAt: now, observedNights: last7.length, sourceQuality, lastNightHours: fresh ? Math.round(hrs(lastNight) * 10) / 10 : null,
      avg7: last7.length >= 3 ? Math.round(trend7 * 10) / 10 : null, baseline: median ? Math.round(median * 10) / 10 : null, lastUpdatedAt: lastNight.e };
    const qconf = sourceQuality === 'manual' ? 'low' : 'moderate';
    if(last4.length >= 3 && shortN >= 2) return { ...res, status: 'possible_concern', confidence: qconf, basis: 'duration_trend', reasonCodes: ['repeated_short_sleep'] };
    if(fresh && hrs(lastNight) < shortAt) return { ...res, status: 'possible_concern', confidence: 'low', basis: 'single_night', reasonCodes: ['short_sleep_single'] };
    return { ...res, status: 'supportive', confidence: last7.length >= 4 ? qconf : 'low', basis: last7.length >= 3 ? 'duration_trend' : 'single_night', reasonCodes: ['sleep_within_usual'] };
  }

  // ---------------------------------------------------------------- nutrition context (goal-aware; never changes muscle hours)
  // o: { days: { 'YYYY-MM-DD': { kcal, p, c, n, complete } }, today, targetFor(date) → { k, p, c } | null, goal, goalSince, bodyKg, weights: { date: kg },
  //      demand: { highVolumeRecent, nextDemandingInH }, optOut, now }
  // Rules: logged food is a LOWER BOUND; a day with nothing logged is unknown (not zero); today is incomplete until confirmed; deficiency or
  // energy-relation calls use only confirmed-complete days in the last 7, since the goal was last changed.
  const GOALS = { bulk: 'bulk', gain: 'bulk', recomp: 'recomp', cut: 'cut', lose: 'cut', maintain: 'maintain' };
  // D13: a past day with at least 3 foods and 60% of that day's calorie target (1,200 kcal when there is no target) counts as a finished day by itself, so logging
  // every day is enough. Today never does (it may still grow), and a thin day stays unknown, never "under-eating". An explicit foodDone mark still wins.
  function foodDayDone(e, tgK, isToday){ if(!e) return false; if(e.complete) return true; if(isToday) return false;
    return (+e.n || 0) >= 3 && (+e.kcal || 0) >= (isNum(tgK) && tgK > 0 ? .6 * tgK : 1200); }
  function evaluateNutritionSupport(o){
    const now = isNum(o.now) ? o.now : Date.now(), goal = GOALS[o.goal] || 'unknown';
    const out = { evaluatedAt: now, status: 'unknown', confidence: 'unknown', reasonCodes: [], protein: { status: 'unknown', eligibleDays: 0 },
      energy: { goal, observation: 'unknown', completeness: 'unknown' }, carbohydrate: { relevance: 'unknown', status: 'unknown' },
      coverage: { eligibleDays: 0, loggedDays: 0, windowDays: 7, rationale: 'complete_days_only' } };
    if(o.optOut){ out.reasonCodes.push('opted_out'); return out; }
    const today = o.today, days = o.days || {}, dates = [];
    for(let i = 1; i <= 7; i++){ const d = addD(today, -i); if(!o.goalSince || d >= o.goalSince) dates.push(d); }
    if(days[today] && days[today].complete) dates.unshift(today);
    const logged = dates.filter(d => days[d] && days[d].n > 0), complete = logged.filter(d => days[d].complete);
    out.coverage.loggedDays = logged.length; out.coverage.eligibleDays = complete.length; out.coverage.windowDays = dates.length;
    if(o.goalSince && o.goalSince > addD(today, -7)) out.reasonCodes.push('goal_changed_recently');
    const kg = isNum(o.bodyKg) && o.bodyKg > 30 ? o.bodyKg : null;
    const refP = d => { const tg = o.targetFor ? o.targetFor(d) : null; return tg && tg.p > 0 ? tg.p : kg ? 1.6 * kg : null; };
    // protein: enough recorded (lower bound) on most logged days → adequate; a gap only from complete days
    const pDays = logged.filter(d => refP(d)), okP = pDays.filter(d => days[d].p >= .9 * refP(d));
    const gapP = complete.filter(d => refP(d) && days[d].p < .8 * refP(d));
    out.protein.eligibleDays = complete.length;
    if(kg && logged.length) out.protein.observedGPerKg = Math.round(logged.reduce((a, d) => a + (days[d].p || 0), 0) / logged.length / kg * 10) / 10;
    out.protein.thresholdReference = kg ? '1.4-2.0 g/kg (ISSN 2017); your own target first' : 'own_target';
    if(okP.length >= 2 && okP.length >= Math.ceil(pDays.length / 2)) out.protein.status = 'adequate_observed';
    else if(complete.length >= 3 && gapP.length >= Math.ceil(complete.length * 2 / 3)){ out.protein.status = 'possible_gap'; out.reasonCodes.push('protein_pattern_low'); }
    if(days[today] && !days[today].complete && refP(today) && days[today].p >= refP(today)) out.reasonCodes.push('protein_today_recorded_adequate');
    // energy against the user's OWN target for the chosen goal (a planned deficit is normal on a cut)
    out.energy.completeness = complete.length >= 3 ? 'sufficient' : complete.length ? 'limited' : 'unknown';
    let rel = 'unknown';
    if(complete.length >= 3){ const r = complete.map(d => { const tg = o.targetFor && o.targetFor(d); return tg && tg.k > 0 ? days[d].kcal / tg.k : null; }).filter(isNum);
      if(r.length >= 3){ const m = r.reduce((a, b) => a + b, 0) / r.length; out.energy.ratio = Math.round(m * 100) / 100;
        rel = m < .9 ? 'below_target' : m > 1.1 ? 'above_target' : 'consistent_with_target'; out.energy.observation = rel;
        if(goal === 'cut' && m < .75) out.reasonCodes.push('sustained_energy_concern');
        if(goal === 'bulk' && m < .9) out.reasonCodes.push('goal_mismatch_bulk_low');
        if((goal === 'recomp' || goal === 'maintain' || goal === 'unknown') && m < .75) out.reasonCodes.push('sustained_energy_concern'); } }
    else if(logged.length) out.reasonCodes.push('incomplete_food_log');
    else out.reasonCodes.push('no_food_logged');
    // carbohydrate: only relevant with an observed demanding session and another one close behind
    const dmd = o.demand || {};
    out.carbohydrate.relevance = dmd.highVolumeRecent && isNum(dmd.nextDemandingInH) && dmd.nextDemandingInH <= 12 ? 'high_demand' : dmd.highVolumeRecent != null ? 'routine' : 'unknown';
    if(out.carbohydrate.relevance === 'high_demand') out.reasonCodes.push('rapid_refuelling_relevant');
    // weight trend (optional, only with enough weigh-ins)
    const ws = Object.entries(o.weights || {}).filter(([d, v]) => d <= today && d >= addD(today, -28) && +v > 30).sort((a, b) => a[0] < b[0] ? -1 : 1);
    let trend = 'unknown';
    if(ws.length >= 4 && dayDiff(ws[0][0], ws[ws.length - 1][0]) >= 10){ const h = Math.floor(ws.length / 2), a = ws.slice(0, h), b = ws.slice(h), av = x => x.reduce((s, [, v]) => s + +v, 0) / x.length;
      const pct = (av(b) - av(a)) / av(a) * 100; trend = pct > .5 ? 'increasing' : pct < -.5 ? 'decreasing' : 'stable'; }
    out.goalAssessment = { selectedGoal: goal, effectiveFrom: o.goalSince || undefined,
      observedEnergyRelation: rel, observedProteinPattern: out.protein.status === 'adequate_observed' ? 'adequate_observed' : out.protein.status === 'possible_gap' ? 'possible_gap' : 'unknown',
      evidenceDays: complete.length, evidenceCoverage: out.energy.completeness, estimatedWeightTrend: trend,
      confidence: complete.length >= 5 ? 'moderate' : complete.length >= 3 ? 'low' : 'unknown', reasonCodes: out.reasonCodes.filter(c => /goal|energy|protein/.test(c)), assessedAt: new Date(now).toISOString() };
    const concern = out.reasonCodes.some(c => c === 'protein_pattern_low' || c === 'sustained_energy_concern');
    out.status = concern ? 'possible_concern' : out.protein.status === 'adequate_observed' || rel === 'consistent_with_target' ? 'supportive' : 'unknown';
    out.confidence = concern || out.status === 'supportive' ? (complete.length >= 5 ? 'moderate' : 'low') : 'unknown';
    return out;
  }
  function addD(d, n){ const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }
  function dayDiff(a, b){ return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }

  // ---------------------------------------------------------------- planned workout vs forecast (advice only)
  // plan: { at (ms), exercises: [exId] | null }. Per exercise only its significant heads count (a curl never warns a pushdown).
  function assessWorkout(tr, plan, ex){
    if(!plan || !isNum(plan.at)) return null;
    if(!tr.evidence.sessionsTotal) return { assessment: 'unknown', limiting: [], perExercise: [], suggestionCodes: ['log_workouts_for_estimates'] };
    if(!plan.exercises || !plan.exercises.length){
      const not = HEADS21.filter(h => stateAt(tr, h, plan.at).state === 'needs_rest');
      return { assessment: 'unknown', limiting: not, perExercise: [], suggestionCodes: not.length ? ['check_fatigued_muscles'] : ['no_exercise_list'] }; }
    const per = [], lim = {};
    plan.exercises.forEach(id => { const mu = muOf(ex(id)); if(!mu){ per.push({ exId: id, heads: [], unknown: true }); return; }
      const hs = Object.entries(mu).filter(([, pc]) => pc >= CFG.significant).map(([h, pc]) => ({ h, pc, ...stateAt(tr, h, plan.at) })).filter(x => x.state === 'recovering' || x.state === 'needs_rest');
      hs.forEach(x => { const l = lim[x.h] = lim[x.h] || { h: x.h, state: x.state, hours: x.hours, primary: 0, any: 0 }; l.any++; if(x.pc >= CFG.primary) l.primary++; });
      per.push({ exId: id, heads: hs.map(x => ({ h: x.h, state: x.state, hours: x.hours, share: x.pc })) }); });
    const limiting = Object.values(lim).sort((a, b) => (b.state === 'needs_rest') - (a.state === 'needs_rest') || b.primary - a.primary || b.hours - a.hours);
    const hardPrim = limiting.filter(l => l.state === 'needs_rest' && l.primary), recPrim = limiting.filter(l => l.primary);
    const exHit = per.filter(p => p.heads.some(x => x.state === 'needs_rest' && x.share >= CFG.primary)).length;
    let assessment = 'proceed'; const codes = [];
    if(hardPrim.length){ assessment = 'consider_adjustment'; codes.push(exHit >= Math.ceil(plan.exercises.length / 2) ? 'extra_rest_optional' : 'consider_alternative'); }
    else if(recPrim.length){ assessment = 'consider_adjustment'; codes.push('reduce_volume_optional'); }
    else if(limiting.length) codes.push('monitor_performance');
    else codes.push('train_as_planned');
    return { assessment, limiting: limiting.map(l => l.h), limitingDetail: limiting, perExercise: per, suggestionCodes: codes };
  }

  // ---------------------------------------------------------------- overall readiness and the one insight
  function buildOverallReadiness(tr, sleep, nutr, next){
    const reasons = []; let assessment = tr.evidence.sessionsTotal ? 'ready' : 'unknown';
    if(next && next.assessment === 'consider_adjustment'){ assessment = 'caution'; reasons.push('planned_muscles_fatigued'); }
    const demanding = next && next.perExercise && next.perExercise.length >= 3;
    if(sleep && sleep.status === 'possible_concern' && sleep.confidence !== 'low' && sleep.confidence !== 'unknown'){ reasons.push('sleep_pattern'); if(demanding) assessment = assessment === 'unknown' ? 'caution' : 'caution'; }
    if(nutr && nutr.reasonCodes && nutr.reasonCodes.includes('sustained_energy_concern') && nutr.confidence !== 'unknown') reasons.push('energy_support');
    const confidence = assessment === 'unknown' ? 'unknown' : tr.evidence.recent14 >= 3 ? 'moderate' : 'low';
    return { assessment, confidence, reasons, cautionScope: assessment === 'caution' ? (next ? 'next_session' : 'whole_workout') : assessment === 'unknown' ? 'unknown' : 'none' };
  }
  // at most ONE optional insight, never a copy of the decision card: sleep / food context first when it is well supported, then goal context
  function buildDecisionInsight(o){
    const { sleep, nutr, next, recentCodes } = o, c = [];
    // Effort: the last workout was rated step 7+ (Very High / Max) and ended in the last 36 h → a gentle general-fatigue note (never changes hours or colours)
    if(o.lastEffort >= CFG.sessionEffort.hard && isNum(o.lastAt) && isNum(o.now) && o.now - o.lastAt >= 0 && o.now - o.lastAt <= CFG.sessionEffort.noteH * 36e5) c.push({ code: 'insight_hard_effort', topic: 'effort' });
    // Effort: or it felt clearly harder than this person's workouts of that size usually feel (effortSurprise) → the same kind of gentle note
    else if(o.lastSurprise === 'harder' && isNum(o.lastAt) && isNum(o.now) && o.now - o.lastAt >= 0 && o.now - o.lastAt <= CFG.sessionEffort.noteH * 36e5) c.push({ code: 'insight_effort_surprise', topic: 'effort' });
    const demanding = next && next.perExercise && next.perExercise.length >= 3;
    if(sleep && sleep.status === 'possible_concern' && sleep.basis === 'duration_trend' && demanding) c.push({ code: 'insight_sleep_short', topic: 'sleep' });
    if(nutr){ const r = nutr.reasonCodes || [], g = nutr.energy && nutr.energy.goal;
      if(r.includes('sustained_energy_concern')) c.push({ code: g === 'cut' ? 'insight_cut_energy_low' : 'insight_energy_low', topic: 'food' });
      if(r.includes('protein_pattern_low')) c.push({ code: 'insight_protein_gap', topic: 'food' });
      if(r.includes('goal_mismatch_bulk_low')) c.push({ code: 'insight_bulk_low', topic: 'food' });
      if(r.includes('rapid_refuelling_relevant')) c.push({ code: 'insight_carbs_turnaround', topic: 'food' });
      if(g === 'cut' && nutr.energy.observation === 'below_target' && !r.includes('sustained_energy_concern') && nutr.protein.status === 'adequate_observed') c.push({ code: 'insight_cut_ok', topic: 'food' });
      if(g === 'recomp' && nutr.protein.status === 'adequate_observed' && nutr.coverage.eligibleDays >= 3) c.push({ code: 'insight_recomp_ok', topic: 'food' }); }
    const pick = c.find(x => !(recentCodes || []).includes(x.code)) || null;   // a tip already shown on the last days steps aside
    return pick;
  }

  // ---------------------------------------------------------------- the published snapshot (recovery.v1; also the v:1 shape Gym Coach reads)
  const fingerprint = s => { let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };   // FNV-1a, no crypto needed
  function snapshot(o){
    const { tr, sleep, nutr, next, plan, readiness, acute, now, shareSleep, shareFood, weeks, exf } = o;
    const head = {}; HEADS21.forEach(h => { const v = tr.heads[h];
      head[h] = { state: v.state, confidence: v.conf, remainingHoursRange: v.state !== 'unknown' && v.hours > 0 ? v.range : undefined, reasons: v.reasons.slice(), source: v.source }; });
    const groups = {}; GROUPS10.forEach(g => { const v = tr.groups[g];
      groups[g] = { state: v.state === 'unknown' ? 'unknown' : v.state === 'ready' ? 'ready' : 'recovering', detail: v.state, hoursLeft: v.hours, conf: v.conf, heads: v.heads.slice() }; });
    const fresh = tr.evidence.lastAt && now - tr.evidence.lastAt <= 14 * 864e5 ? 'current' : tr.evidence.lastAt ? 'stale' : 'unknown';
    const s = { v: 1, version: 'recovery.v1', at: now, generatedAt: new Date(now).toISOString(), engineVersion: ENGINE, dataFreshness: fresh,
      groups, muscleHeads: head,
      readiness: { level: readiness.assessment === 'caution' ? 'reduced' : readiness.assessment === 'ready' ? 'normal' : 'unknown', conf: readiness.confidence, why: readiness.reasons.join(', ') },
      overall: { assessment: readiness.assessment, confidence: readiness.confidence, reasons: readiness.reasons.slice() },
      provenance: { observedWorkouts: tr.evidence.sessionsTotal > 0, selfReportAvailable: !!(tr.reported && tr.reported.length), optionalSleepAvailable: !!(sleep && sleep.observedNights) },
      support: { evaluatedAt: new Date(now).toISOString(), overallReadinessReasons: readiness.reasons.slice(), cautionScope: readiness.cautionScope } };
    if(next && plan) s.nextWorkout = { workoutId: plan.id || '', scheduledAt: new Date(plan.at).toISOString(), assessment: next.assessment, limitingMuscles: next.limiting.slice(), suggestionCodes: next.suggestionCodes.slice() };
    if(acute && Object.keys(acute).length) s.activeSession = { acuteFatigueByHead: acute, kind: 'estimated' };
    if(exf){ const L = Object.entries(exf).filter(([, v]) => v.f > 1).sort((a, b) => b[1].f - a[1].f).slice(0, 5); if(L.length) s.exerciseFatigue = L.map(([exId, v]) => ({ exId, factor: v.f, kind: 'estimated' })); }   // C9
    if(weeks) s.weeksLoad = { status: weeks.status, hardWeeksInRow: weeks.hardWeeksInRow, kind: 'estimated', ...(weeks.byEffort ? { byEffort: true, effortRun: weeks.effortRun } : {}),
      ...(weeks.load && weeks.load.status !== 'unknown' ? { load: { status: weeks.load.status, ratio: weeks.load.ratio, acute: weeks.load.acute, chronic: weeks.load.chronic, monotony: weeks.load.monotony } } : {}) };   // C8: fatigue over weeks (never in readiness); load: the Effort workout load
    // Athlete Profile part 4: the ONE personal recovery speed (per group): learned from their workouts (+ soreness ratings), or the gentle start from
    // age / experience while there is no evidence yet. f > 1 = slower than the model, < 1 = faster. Other readers (habits, coaches) use this, never their own guess.
    { const pc = tr.calib || {}, pg = {}; GROUPS10.forEach(g => { const c = pc[g]; if(c && c.used && c.f !== 1) pg[g] = { f: c.f, basis: c.felt ? 'workouts_and_ratings' : 'workouts', n: c.n, sure: c.sure || sureOf(c.n), ...(c.said ? { said: true } : {}) };
        else if(c && !c.used && c.prior) pg[g] = { f: c.prior, basis: 'start', sure: 'learning', ...(c.said ? { said: true } : {}) }; });
      if(Object.keys(pg).length) s.personal = { groups: pg, kind: 'estimated' };
      if(o.tol && Object.keys(o.tol).length) s.personal = { ...(s.personal || { groups: {}, kind: 'estimated' }), tolerance: o.tol }; }   // Learning 1.0: extra-work tolerance (a label only)
    if(sleep && shareSleep !== false) s.support.sleep = { status: sleep.status, confidence: sleep.confidence, observedNights: sleep.observedNights, reasons: sleep.reasonCodes.slice(),
      sourceKind: sleep.sourceQuality === 'none' ? 'none' : sleep.sourceQuality, freshness: sleep.observedNights ? 'current' : 'unknown' };
    if(nutr && shareFood !== false) s.support.nutrition = { status: nutr.status, confidence: nutr.confidence, eligibleCompletedDays: nutr.coverage.eligibleDays, reasons: nutr.reasonCodes.slice(),
      goalContext: nutr.energy.goal, goalAssessment: nutr.goalAssessment, freshness: nutr.coverage.loggedDays ? 'current' : 'unknown' };
    // validUntil: when a muscle state next changes with time alone (a head reaches ready, or Needs Rest turns Recovering at 24 h left), at most 10 min ahead,
    // so a consumer that caches the snapshot refreshes in time. snapshotId: a short fingerprint of what it says (not the time), so a consumer can show
    // which version it received and tell a real change from a re-read.
    const edges = []; HEADS21.forEach(h => { const v = tr.heads[h]; if(v.state === 'unknown' || !(v.hours > 0)) return; edges.push(v.hours); if(v.hours > 24) edges.push(v.hours - 24); });
    s.validUntil = now + Math.min(10 * 6e4, ...edges.filter(x => x > 0).map(x => x * 36e5 + 1000));
    s.snapshotId = 'r1-' + fingerprint(JSON.stringify([groups, Object.entries(head).map(([h, v]) => h + v.state), s.readiness.level, s.nextWorkout || null, s.support.nutrition ? s.support.nutrition.status : '', s.support.sleep ? s.support.sleep.status : '']));
    return s;
  }
  return { ENGINE, CFG, HEADS21, GROUP, GROUPS10, muOf, setEffort, indexHistory, sessionHeadLoads, countSets, setShares, SETW, STRAIN, strainTest, strainStep, effortOf, effortWord, OLD_EFFORT, EFL, EFS, sessionLoad, effortLoad, sessionWork, trainingLoad, TLOAD, effortSurprise, effortTrend, weeksStatus, calibrate, exerciseFactors, EXF, pairEvidence, pairScore, PERF, SORE_W, SURE, sureOf, volumeTolerance, groupSetsOf, trainingRecovery, stateAt, acuteFatigue, weeksLoad, WEEKS,
    applyReports, foodDayDone, evaluateSleepSupport, evaluateNutritionSupport, assessWorkout, buildOverallReadiness, buildDecisionInsight, snapshot, legacySt, headHours };
})();

// ================================================================ app adapter (reads the app's globals; nothing here writes saved data)
const RecoveryPlus = (() => {
  const C = RecoveryCore, g = n => { try{ return (0, eval)(n); }catch(e){ return undefined; } };
  let cache = null, dirty = true, work = null, dirtyW = true;
  const DEPS = new Set(['sessions', 'exCustom', 'gymPlan', 'tpls', 'days', 'dayLog', 'targets', 'weights', 'sleepLog', 'profile', 'settings']);
  // Engines 1.0 fix 17: the slow part (every workout read again: who recovers how fast, the hard weeks) is redone only when something IT reads changes. Food reaches it in
  // one way only, the odd days (oddDay: very little food around a workout), so logging a meal recounts the food side and nothing else
  const DEPS_W = new Set(['sessions', 'exCustom', 'weights', 'profile', 'settings']);
  // Athlete Profile part 3 (one reading per message): snapshot() is kept for SNAP_MS while nothing it reads has changed, so the fact sheet, the Gym
  // brain and the data tools of one coach answer all see the same verdict (same snapshotId) instead of three slightly different hour counts
  let gen = 0, snap = null; const SNAP_MS = 30000;
  // only what the full calculation reads makes it start again (dirty); the live workout, memories and marks change just the one-reading memo (gen) —
  // the live workout is saved on every ticked set, and a full recount there would stutter the card animations (marks call invalidate() themselves)
  if(typeof Store !== 'undefined' && Store.onChange) Store.onChange(name => { if(DEPS.has(name)){ dirty = true; if(DEPS_W.has(name)) dirtyW = true; gen++; } else if(name === 'athleteMem' || name === 'muscleFlags' || name === 'active') gen++; });
  function invalidate(){ dirty = dirtyW = true; gen++; }
  const attMuFn = (id, k) => { try{ return typeof attShift === 'function' ? attShift(id, k) : null; }catch(e){ return null; } };   // the research table (js/gym.js attShift)
  const exFn = id => { try{ const x = exById(id); return x && x.m === 'other' && !(x.mu && Object.keys(x.mu).length) ? null : x; }catch(e){ return null; } };
  const loadFn = (id, w) => { try{ return loadOf(id, w); }catch(e){ return +w || 0; } };
  // opt-outs (device setting, Settings › AI › RECOVERY+ data; default on): no read, no publish when off
  const useFood = () => !(typeof settings !== 'undefined' && settings && settings.recNoFood);
  const useSleep = () => !(typeof settings !== 'undefined' && settings && settings.recNoSleep);
  // next scheduled workout from the planner (never invented): today if its time has not passed and no workout is logged today, else the next 7 days
  function nextPlan(now){
    if(typeof planFor !== 'function' || typeof todayKey !== 'function') return null;
    const tk = todayKey();
    for(let i = 0; i <= 7; i++){ const d = addDays(tk, i), p = planFor(d); if(!p || p.type !== 'gym') continue;
      if(i === 0 && (typeof sessions !== 'undefined' && sessions.some(s => s.date === d))) continue;
      const at = new Date(`${d}T${p.time || '18:00'}:00`).getTime(); if(i === 0 && at < now - 2 * 36e5) continue;
      const tp = p.tpl && typeof tpls !== 'undefined' && tpls ? tpls.find(x => x.id === p.tpl) : null; if(!tp) continue;   // owner, 24 Dec 2026: only a day with a workout added to it; a plain Gym day is not a planned workout
      return { id: tp.id, name: tp.name, date: d, time: p.time || '18:00', at, exercises: tp.exercises.map(e => e.exId).filter(id => !(exFn(id) && exFn(id).m === 'cardio')) }; }
    return null;
  }
  function foodDays(today){
    const out = {}, L = typeof dayLog !== 'undefined' ? dayLog : {}, D = typeof days !== 'undefined' ? days : {};
    for(let i = 0; i <= 8; i++){ const d = addDays(today, -i), es = Array.isArray(L[d]) ? L[d] : [];
      out[d] = { n: es.length, kcal: es.reduce((a, e) => a + (+e.kcal || 0), 0), p: es.reduce((a, e) => a + (+e.p || 0), 0), c: es.reduce((a, e) => a + (+e.c || 0), 0),
        complete: !!(D[d] && D[d].foodDone) };
      // Engines 1.0 fix 14: one rule for "was this food day complete" everywhere (AthleteState.dayStatus), and the answer to "Was that everything?" always wins.
      // (foodDayDone, D13, only when that part of the app is not there)
      let st = ''; try{ st = typeof AthleteState !== 'undefined' && AthleteState.dayStatus ? AthleteState.dayStatus(d) : ''; }catch(e){}
      if(st){ out[d].complete = st === 'full' || st === 'ok' || (st !== 'part' && out[d].complete); continue; }
      let tk = null; try{ const x = typeof targetFor === 'function' ? targetFor(d) : null; tk = x ? +x.k : null; }catch(e){}
      out[d].complete = C.foodDayDone(out[d], tk, d === today); }
    return out;
  }
  function demand(now, next){
    const S = typeof sessions !== 'undefined' ? sessions : [], last = S.slice().sort((a, b) => String(b.end || b.start).localeCompare(String(a.end || a.start)))[0];
    if(!last) return { highVolumeRecent: null };
    const sets = (last.exercises || []).reduce((a, x) => a + (x.sets || []).filter(z => C.setEffort(z) > 0).length, 0), endAt = Date.parse(last.end || last.start);
    return { highVolumeRecent: now - endAt <= 24 * 36e5 && (sets >= 20 || +last.mins >= 75), nextDemandingInH: next && next.exercises && next.exercises.length >= 4 ? (next.at - now) / 36e5 : null };
  }
  // Learning 1.0 batch 2: an odd day counts for less in the expected-vs-actual learning. The day of the workout or the day before has food
  // logged but under half of that day's calories target (very little food, or a half-logged day: either way not a fair test) → 0.5. No food
  // logged / food sharing off → 1 (unknown is never bad).
  function oddDay(d){ try{ if(!useFood() || typeof dayLog === 'undefined' || typeof targetFor !== 'function') return 1;
      const prev = new Date(d + 'T12:00:00'); prev.setDate(prev.getDate() - 1); const days = [d, prev.toLocaleDateString('en-CA')];
      return days.some(x => { const l = dayLog[x]; if(!Array.isArray(l) || !l.length) return false; const tg = targetFor(x); const k = l.reduce((a, e) => a + (+e.kcal || 0), 0); return tg && +tg.k > 0 && k < tg.k * .5; }) ? .5 : 1; }catch(e){ return 1; } }
  // Learning 1.0 batch 2: the soreness check-in answers kept in the recovery history (x = sets ÷ usual) → the extra-work tolerance per group
  function tolerance(){ try{ if(typeof AthleteRecHist === 'undefined') return {}; const L = [];
      AthleteRecHist.list(180).forEach(r => (Array.isArray(r.sore) ? r.sore : []).forEach(x => { if(x && +x.x > 0) L.push({ g: x.g, s: x.s, x: +x.x }); }));
      return C.volumeTolerance(L); }catch(e){ return {}; } }
  // Learning 1.0 batch 2: how right the base model was over the last 90 days (the scorecard's recovery part; no saved data: recomputed)
  function score(){ try{ const b = compute(Date.now()) && cache && cache.base; const P = b && b.pairs ? b.pairs : [], by = {};
      P.forEach(p => { (by[p.g] = by[p.g] || []).push(p); });
      return { ...C.pairScore(P), groups: Object.fromEntries(Object.entries(by).map(([g, l]) => [g, C.pairScore(l)])) }; }catch(e){ return { n: 0, right: 0, fast: 0, slow: 0, rate: null, groups: {} }; } }
  const oddSig = (S, now) => [...new Set(S.filter(s => s && s.date && now - Date.parse(s.date) < 120 * 864e5).map(s => s.date))].map(d => d + oddDay(d)).join();
  function workPart(S, now, tk){ const od = oddSig(S, now); if(work && !dirtyW && work.S === S && work.day === tk && work.od === od && now >= work.at && now - work.at < 10 * 6e4) return work;
    const idx = C.indexHistory(S, exFn, loadFn), pairs = C.pairEvidence(idx, exFn, now, { loadOf: loadFn, attMu: attMuFn, dayW: oddDay, light: typeof GymIntel !== 'undefined' && GymIntel.light ? GymIntel.light() : null });   // Learning 1.0: expected vs actual
    const calib = C.calibrate(idx, exFn, now, { extra: soreEvidence(), prior: priorNow(), said: saidNow(), pairs }), weeks = C.weeksLoad({ idx, sessions: S, ex: exFn, loadOf: loadFn, now, attMu: attMuFn }), exf = C.exerciseFactors(idx, exFn, now, calib, { pairs });   // C8, C9
    dirtyW = false; return work = { S, at: now, day: tk, od, idx, pairs, calib, weeks, exf, felt: feltNow(S, idx, pairs, now) }; }
  // Recorder 1.0 step 5: the steps for the unrated, recorded workouts of the last 7 days, while the silent test is won. None of those → nothing is worked out at all
  function feltNow(S, idx, pairs, now){ const out = {}; try{ if(typeof LiveLearn === 'undefined' || !LiveLearn.signals) return out; const l = S.filter(s => s && s.rec && !C.effortOf(s) && now - Date.parse(s.end || s.start) <= C.CFG.windowH * 36e5); if(!l.length || S.filter(s => s && s.rec).length < C.STRAIN.need) return out;
      const sig = LiveLearn.signals(), test = sig && C.strainTest(idx, pairs, sig, exFn); if(test && (test.h.on || test.d.on)) l.forEach(s => { const v = C.strainStep(test, sig.get(s.id)); if(v) out[s.id] = v; }); }catch(e){ console.warn('recovery strain', e); } return out; }
  // the two silent tests for the scorecard and the profile export (worked out when asked) | null
  function strain(){ try{ const b = compute(Date.now()) && cache && cache.base, sig = typeof LiveLearn !== 'undefined' && LiveLearn.signals ? LiveLearn.signals() : null; return b && sig ? { ...C.strainTest(b.idx, b.pairs, sig, exFn), used: Object.keys(b.felt || {}).length } : null; }catch(e){ return null; } }
  function compute(now){
    now = now || Date.now();
    if(cache && !dirty && now - cache.base.at < 10 * 6e4 && cache.base.day === todayKey()) return derive(cache.base, now);
    const S = typeof sessions !== 'undefined' ? sessions : [], tk = todayKey(), { at, idx, pairs, calib, weeks, exf, felt } = workPart(S, now, tk);
    const tg = typeof targets !== 'undefined' ? targets : null;
    const next = nextPlan(now);
    const sleep = C.evaluateSleepSupport({ records: useSleep() ? sleepRecords() : [], optOut: !useSleep(), now });
    const nutr = C.evaluateNutritionSupport({ optOut: !useFood(), days: useFood() ? foodDays(tk) : {}, today: tk, targetFor: d => { try{ const x = targetFor(d); return x ? { k: +x.k, p: +x.p, c: +x.c } : null; }catch(e){ return null; } },
      goal: tg && tg.goal, goalSince: tg && tg.goalAt, bodyKg: typeof bodyW === 'function' ? bodyW() : null, weights: typeof weights !== 'undefined' ? weights : {}, demand: demand(now, next), now });
    cache = { base: { at, day: tk, idx, calib, exf, felt, next, sleep, nutr, weeks, pairs } }; dirty = false;
    return derive(cache.base, now);
  }
  // Athlete Profile part 4: a gentle starting recovery speed from what the user told the app (age) and what the history shows (a beginner's
  // muscles get sorer from the same work). Used only for groups with no evidence of their own yet, bounded by CFG.calib.max; 1 = no change.
  const SAID = { slower: 1.1, normal: 1, faster: .93 };   // Engines 1.0 fix 16: the correction on About You (profile.thinksFix.recov)
  function saidNow(){ try{ const x = typeof CoachThinks !== 'undefined' && CoachThinks.fixes ? CoachThinks.fixes().recov : null; return x && SAID[x.v] || null; }catch(e){ return null; } }
  function priorNow(){ let f = 1; try{ const p = typeof profile !== 'undefined' && profile ? profile : {}, age = +p.age;
      if(age >= 60) f *= 1.15; else if(age >= 50) f *= 1.1; else if(age >= 40) f *= 1.05;
      const x = typeof AthleteProfile !== 'undefined' ? AthleteProfile.experienceLevel() : typeof AthleteState !== 'undefined' && AthleteState.experience ? AthleteState.experience() : null; if(x && x.level === 'beginner') f *= 1.05; }catch(e){}   // part 5: history, else the Athlete Profile
    return Math.round(Math.min(C.CFG.calib.max, f) * 100) / 100; }
  // part 4 (owner: "let it learn"): soreness ratings that disagreed with the estimate, from the recovery history (90 days, one per group a day):
  // still sore (6-10) while it said ready = slower; fresh (0-3) while it said recovering = faster. → { group: { fast, slow } }
  function soreEvidence(){ const out = {}; try{ if(typeof AthleteRecHist === 'undefined') return out;
      AthleteRecHist.list(90).forEach(r => (Array.isArray(r.sore) ? r.sore : []).forEach(x => { if(!x || !C.GROUPS10.includes(x.g)) return; const e = out[x.g] = out[x.g] || { fast: 0, slow: 0 };
        if(x.s >= 6 && x.st === 'ready') e.slow++; else if(x.s <= 3 && (x.st === 'recovering' || x.st === 'needs_rest')) e.fast++; })); }catch(e){}
    return out; }
  // part 4: a muscle on the one injury list (marks + what the user said, AthleteGuard) counts in every workout check: the workout is "consider
  // adjustment" with the code avoid_marked_muscle and those heads named, even when the muscle has recovered from training
  function withMarks(a, exIds){ if(!a || a.assessment === 'unknown') return a; let risk = [];
    try{ risk = typeof AthleteGuard !== 'undefined' ? AthleteGuard.workoutRisk(exIds) : []; }catch(e){} if(!risk.length) return a;
    const heads = new Set(a.limiting || []); risk.forEach(r => { const x = exFn(r.exId), mu = x && x.mu || {}; Object.keys(mu).forEach(h => { if(C.GROUP[h] === r.group && (!r.head || h === r.head)) heads.add(h); }); });
    return { ...a, assessment: 'consider_adjustment', limiting: [...heads], suggestionCodes: [...new Set([...(a.suggestionCodes || []), 'avoid_marked_muscle'])], marked: risk.map(r => r.exId) }; }
  // time-dependent part: cheap, recomputed on every read
  // Coaches 2.0: soreness ratings the user gave on a coach's slider card (AthleteMemory kind 'reported' with group + score), read on every
  // derive so a new rating shows at once. 'legs' = quads, hamstrings and glutes.
  function reportsNow(){ try{ if(typeof AthleteMemory === 'undefined' || !AthleteMemory.all) return [];
    return AthleteMemory.all().filter(x => x.kind === 'reported' && x.group && isFinite(+x.score)).flatMap(x => (x.group === 'legs' ? ['quads', 'hamstrings', 'glutes'] : [x.group]).map(g => ({ group: g, score: +x.score, at: x.at }))); }catch(e){ return []; } }
  function derive(b, now){
    const tr0 = C.trainingRecovery({ idx: b.idx, calib: b.calib, exf: b.exf, felt: b.felt, ex: exFn, loadOf: loadFn, now, attMu: attMuFn }), reps = reportsNow(), tr = reps.length ? C.applyReports(tr0, reps, now) : tr0;
    const nextA = b.next ? withMarks(C.assessWorkout(tr, b.next, exFn), b.next.exercises) : null;
    const readiness = C.buildOverallReadiness(tr, b.sleep, b.nutr, nextA);
    const act = typeof active !== 'undefined' && active ? C.acuteFatigue({ active, ex: exFn, now, attMu: attMuFn }) : {};
    return { tr, next: b.next, nextA, sleep: b.sleep, nutr: b.nutr, readiness, acute: act, now, weeks: b.weeks, exf: b.exf, tol: tolerance() };
  }
  // sleep: no sleep source exists in the app today (no watch / Health link; watchSleepHours() was always null). Athlete OS or a future
  // Health adapter may hand records here; nothing is invented.
  function sleepRecords(){ const f = g('athleteSleepRecords'); try{ return typeof f === 'function' ? (f() || []) : []; }catch(e){ return []; } }
  // next = the planned workout's assessment, plan = the planned workout (before: the plan was passed as `next`, so with any planned workout the
  // snapshot threw and Gym Coach / Athlete OS silently fell back to the old estimate)
  function snapKey(){ let m = 0, a = ''; try{ m = typeof AthleteMemory !== 'undefined' ? AthleteMemory.version() : 0; }catch(e){}
    try{ const A = g('active'); a = A ? A.id + ':' + (A.exercises || []).reduce((n, e) => n + (e.sets || []).filter(z => z && z.done).length, 0) : ''; }catch(e){}
    return gen + '|' + m + '|' + a + '|' + todayKey(); }
  function snapshot(){ const k = snapKey(), now = Date.now();
    if(snap && snap.k === k && now - snap.t < SNAP_MS && now >= snap.t && now < snap.until) return JSON.parse(snap.json);
    const r = compute(), s = C.snapshot({ ...r, next: r.nextA, plan: r.next, shareSleep: useSleep(), shareFood: useFood() });
    try{ if(typeof AthleteRecHist !== 'undefined') AthleteRecHist.note(s); }catch(e){}   // Coaches 2.0 step 2: one small daily copy of the verdict (trends), never a recompute
    try{ snap = { k, t: now, until: +s.validUntil || now, json: JSON.stringify(s) }; }catch(e){ snap = null; }
    return s; }
  // Coaches 2.0 step 2: a coach-built workout checked against the forecast before its card shows (read-only; the same assessWorkout as the
  // next planned workout). exIds: library ids; at: when (ms). → { assessment, limiting, suggestionCodes, perExercise } | null
  function whatIf(exIds, at){ const ids = (exIds || []).filter(id => exFn(id)); if(!ids.length) return null; const r = compute();
    return withMarks(C.assessWorkout(r.tr, { at: +at || Date.now(), exercises: ids }, exFn), ids); }
  // the legacy map shape every older caller understands: { group: { h, st: 'ok' | 'mid' | 'low' | 'unk', col, p, heads } }
  function legacyMap(){ const r = compute(), out = {};
    C.GROUPS10.forEach(gr => { const v = r.tr.groups[gr]; const st = C.legacySt(v.state), h = v.hours || 0;
      out[gr] = { h, st, col: st === 'unk' ? null : recColor(h), p: v.state === 'unknown' ? null : Math.min(...v.all.map(x => r.tr.heads[x].p)), heads: v.heads.slice(), conf: v.conf }; });
    return out; }
  // item 7: the muscle groups that were still recovering at a past moment (ms), from the workouts finished before it — the same
  // trainingRecovery as today, so a day the app was not opened can be filled in the recovery history. Training only: past sleep, food and
  // readiness are not rebuilt (unknown). → [groups] | null (no workouts before that moment)
  function recoveringAt(at){ const r = compute(), b = cache && cache.base; if(!b || !(+at < r.now)) return null;
    const tr = C.trainingRecovery({ idx: b.idx, calib: b.calib, exf: b.exf, felt: b.felt, ex: exFn, loadOf: loadFn, now: +at, attMu: attMuFn }); if(!tr.evidence || !tr.evidence.sessionsTotal) return null;
    return C.GROUPS10.filter(gr => tr.groups[gr] && tr.groups[gr].state !== 'unknown' && tr.groups[gr].state !== 'ready'); }
  // Engines 1.0: Muscle Recovery (RecoveryCore.trainingLoad) now, or at a past moment (ms) from the workouts finished before it; past ones are kept
  // with the cached base, so the seven bars of the score window cost their work once
  function load(at){ const r = compute(), S = typeof sessions !== 'undefined' ? sessions : [], b = cache && cache.base; if(!(+at < r.now) || !b) return C.trainingLoad({ tr: r.tr, sessions: S, now: r.now });
    b.past = b.past || {}; if(!(at in b.past)) b.past[at] = C.trainingLoad({ tr: C.trainingRecovery({ idx: b.idx, calib: b.calib, exf: b.exf, felt: b.felt, ex: exFn, loadOf: loadFn, now: +at, attMu: attMuFn }), sessions: S, now: +at });
    return b.past[at]; }
  return { compute, snapshot, whatIf, legacyMap, invalidate, nextPlan, recoveringAt, load, score, strain, tolerance };
})();
