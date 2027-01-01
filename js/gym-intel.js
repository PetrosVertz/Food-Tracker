// Gym Coach intelligence: the quiet, deterministic part of the coach. Plain code, no AI call anywhere in this file.
// Food Track · Gym Buddy — plain browser script, loaded after gym.js (uses gym.js / wire/04 helpers only inside functions).
//
// What it does (all local, all from what the athlete actually logged):
//   hist / evidence      the comparable history of one exercise and how much it can be trusted (sessions, recency against the athlete's OWN rhythm,
//                        consistency, breaks, whether effort was logged). Used to set how firmly to recommend; never shown as a number.
//   progression          double progression from real sets: add reps inside the range, add weight only when the top of the range is reached
//                        convincingly (all sets, twice in a row, or logged reps-in-reserve), one weak day is not a trend, a break means rebuild.
//                        suggestFor() (gym.js) uses it, so the live workout hints and the coach agree.
//   live / nudge         what is happening in the running workout (sets, drops, overlap, what is left) and, rarely, ONE proactive hint
//                        (each hint once per workout, at most two per workout, dismissed ones never again).
//   proposal / applyOp   a change the coach PROPOSES (weight, reps, sets, swap, add) is checked against the running workout and the exercise
//                        library; only the user's Apply runs applyOp, which returns its own undo. Nothing here saves on its own.
//   recovery             the ONE door to recovery for the coach: a RECOVERY+ snapshot when that exists (versioned, may be stale), else the
//                        current estimate (gym.js recMapNow). Never computes recovery itself. Unknown stays unknown.
//   brief / voice        the coach's personality and a small, task-specific context packet per message (a bench question does not carry the
//                        whole exercise library or every saved workout).
//   memory               device-only (Store 'gymCoach'): recent chat lines per coach window, hints already shown, past proposals + outcome.
//
// Exercise-science basis (kept here, not shown to users): double progression and small load steps (ACSM 2009 progression position stand;
// Helms et al. 2016 RIR-based RPE), reps-in-reserve as optional extra signal (Zourdos et al. 2016), set-to-set rep loss at a fixed load being
// normal with short rests (Willardson 2006; Senna et al. 2011), roughly 10+ hard sets per muscle per week for growth with diminishing returns per
// session (Schoenfeld et al. 2017; Pelland et al. 2024 dose-response), and strength mostly kept over 2–3 weeks off with a quick return
// (McMaster et al. 2013; Ogasawara et al. 2013). Thresholds below are deliberately conservative and relative to the athlete's own data.

// owner 8 Dec 2026 (items 5-6): Recalibrate after an odd jump → profile.exCalib[exId] = 'YYYY-MM-DD'; sessions of that exercise before that day
// stop counting in its stats (history, set memory, bests, progression, rank). The workouts themselves are never changed. Damaged values: ignored.
function exCalibOk(exId, ses){ const p = typeof profile !== 'undefined' && profile, m = p && p.exCalib && typeof p.exCalib === 'object' && !Array.isArray(p.exCalib) ? p.exCalib : null;
  const cut = m && typeof m[exId] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m[exId]) ? m[exId] : null; if(!cut || !ses) return true;
  return String(ses.date || String(ses.start || '').slice(0, 10)) >= cut; }
const GymIntel = (() => {
  const DAY = 864e5, NAME = 'gymCoach';
  const ago = iso => (Date.now() - new Date(iso).getTime()) / DAY;
  const median = a => { const v = a.filter(x => isFinite(x)).sort((x, y) => x - y), n = v.length; return n ? (n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2) : null; };
  const kg = w => `${+(+w).toFixed(2)} kg`;
  const nm = id => { const x = exById(id); return (x && (x.en || x.id)) || id; };
  const lift = id => { const x = exById(id); return !!x && !isCardio(id); };
  // Effort slider (a step 1-10 behind 5 words; the one reader is RecoveryCore.effortOf: not rated = null, never guessed; old 6-level ratings read as their step)
  const efOf = s => typeof RecoveryCore !== 'undefined' && RecoveryCore.effortOf ? RecoveryCore.effortOf(s) : null, EFW = ['Low', 'Medium', 'High', 'Very High', 'Max'];
  const EFN = v => `${EFW[Math.ceil(v / 2) - 1]} (step ${v} of 10)`;
  // what Effort is worth in the weight suggestion: rated room (step 3: Low, or the low half of Medium) or less = like 2+ reps in reserve, but only when
  // the top set has no RIR of its own; rated hold (step 7: Very High / Max) or more = an intermediate / advanced lifter repeats the weight once before going up, unless it was
  // already reached twice in a row or room was logged. Beginners are not slowed down.
  const EFFORT_PROG = { room: 3, hold: 7 };
  // effortCheck: the rating against what was lifted, vs the last comparable workout (same saved workout, else same name). Volume ±: pct;
  // lifts: estimated 1RM per shared lift, ±3 %. hard_down: step 7+ (Very High / Max) with volume down 10 %+ or most shared lifts down; easy_up: step 3
  // or less with volume up 5 %+ or a weight record; harder_same: 4+ steps (two words) harder than last time's rating at about the same volume (±5 %).
  const EFFORT_CHECK = { hard: 7, easy: 3, volDown: -10, volUp: 5, same: 5, liftPct: 3, steps: 4 };
  const bw = id => { const x = exById(id); return !!x && x.e === 'bodyweight'; };
  const assist = id => typeof gymIsAssist === 'function' && gymIsAssist(id);
  // ---- the next weight that really exists (Engines 1.0 fix 7)
  // usedW: the weights this person has logged on it: any dumbbell / kettlebell exercise for those two, this very exercise for machines and cables (a
  // stack has its own steps). nextW(id, w): the next one up (assisted machines: down, less help). What they used before wins when it is close; else 1 kg
  // under 10 kg and 2 kg from there for dumbbells, the next real kettlebell, and 2.5 kg for the rest.
  let UW = {}; if(typeof Store !== 'undefined' && Store.onChange) Store.onChange(n => { if(n === 'sessions' || n === 'exCustom') UW = {}; });
  function usedW(id){ const e = exById(id).e, shared = e === 'dumbbell' || e === 'kettlebell', S = typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions : [], k = (shared ? e : id) + '|' + S.length; if(UW[k]) return UW[k];
    const v = new Set(); if(shared || e === 'machine' || e === 'cable') S.forEach(s => (s && s.exercises || []).forEach(x => { if(!x || (x.cv && x.cv.l === 'total')) return; if(shared ? (exById(x.exId) || {}).e !== e : x.exId !== id) return;
      (x.sets || []).forEach(z => { if(z && z.done && +z.w > 0) v.add(Math.round(+z.w * 100) / 100); }); }));
    return UW[k] = [...v].sort((a, b) => a - b); }
  function nextW(id, w){ const e = exById(id).e, L = usedW(id), dn = assist(id), near = dn ? L.filter(x => x < w - .01).pop() : L.find(x => x > w + .01), gap = near == null ? 0 : Math.abs(near - w);
    if(e === 'dumbbell'){ if(L.length >= 4 && gap && gap <= 2.5) return near; return w < 10 ? Math.floor(w + 1.001) : r25(w + 2, e); }
    if(e === 'kettlebell') return L.length >= 3 && gap && gap <= 8 ? near : KBELLS.find(x => x > w + .01) || w + 4;
    if((e === 'machine' || e === 'cable') && L.length >= 3){ if(gap && gap <= Math.max(5, w * .15)) return near;
      const st = Math.min(...L.slice(1).map((x, i) => x - L[i]).filter(x => x >= 1)); if(isFinite(st) && st <= Math.max(5, w * .15)) return Math.max(0, dn ? w - st : w + st); }
    return Math.max(0, r25(dn ? w - 2.5 : w + 2.5, e)); }
  // rounded to a weight they have: the closest dumbbell they used within 1.25 kg, else r25
  const round = (w, id) => { const e = exById(id).e; if(e === 'dumbbell'){ const L = usedW(id), n = L.length >= 4 ? L.reduce((b, x) => Math.abs(x - w) < Math.abs(b - w) ? x : b, L[0]) : null; if(n != null && Math.abs(n - w) <= 1.25) return n; } return Math.max(0, r25(w, e)); };
  // the harder of two sets: more weight (an assisted machine: less help), then more reps
  const harder = (z, b, id) => { const d = (z.w - b.w) * (assist(id) ? -1 : 1); return d > 0 || (d === 0 && z.r > b.r); };

  // ---------------------------------------------------------------- light sessions (Engines 1.0 fix 4)
  // light() → the ids of workouts done EASY, on purpose or because of illness: they never set the level the app works from (next weights, "stuck",
  // recovery speed, the scorecard). Two ways in: the workout was done in a Light Week (session.light), or it shows: at least half of its exercises
  // were done in the last 4 weeks, and two thirds of those with a top weight 7%+ under last time AND a lower estimated 1RM (lighter for more reps is
  // not a light day). A workout that was HARD at less weight is a bad day, never an easy one: rated High or more on the Effort slider, or with a set to
  // failure / one rep in reserve. A run of them longer than 12 days is the new normal, not a light week, and counts again. An exercise done clearly later
  // in the workout than last time (exTired / tiredNear, D31: its muscles clearly more tired) says nothing: it is lighter because they were tired.
  const LIGHT = { under: .93, share: .66, known: .5, refDays: 28, runDays: 12, hard: 5 };
  let LC = null; if(typeof Store !== 'undefined' && Store.onChange) Store.onChange(n => { if(n === 'sessions' || n === 'profile' || n === 'exCustom') LC = null; });
  function light(){ const S = typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions : [], z = S[S.length - 1] || {}, k = `${S.length}|${z.id}|${z.vol}|${z.light}`; if(LC && LC.S === S && LC.k === k) return LC.v;
    const L = S.filter(s => s && s.start && Array.isArray(s.exercises)).slice().sort((a, b) => String(a.start).localeCompare(String(b.start))), ref = {}, out = new Set(); let run = null;
    L.forEach(s => { if(s.light === true){ out.add(s.id); return; }
      const cur = {}; s.exercises.forEach((x, xi) => { if(!x || !lift(x.exId) || x.attempt || !exCalibOk(x.exId, s)) return; const key = x.exId + (x.cv && x.cv.l === 'total' ? '|t' : '');   // a typed total and a per-hand weight are not compared
        (x.sets || []).forEach(q => { if(!q || !q.done || !isMainSet(q) || !(+q.w > 0) || !(+q.r > 0)) return; const c = cur[key] = cur[key] || { w: 0, e: 0, s, xi }; c.w = Math.max(c.w, +q.w); c.e = Math.max(c.e, e1rm(+q.w, +q.r, x.exId)); }); });
      const ids = Object.keys(cur), at = +new Date(s.start), under = id => cur[id].w <= ref[id].w * LIGHT.under && cur[id].e < ref[id].e * LIGHT.under; let known = ids.filter(id => ref[id] && at - ref[id].at < LIGHT.refDays * DAY);
      if(known.some(under)) known = known.filter(id => { const a = exTired(s, cur[id].xi), b = exTired(ref[id].s, ref[id].xi); return !(a > b && !tiredNear(a, b)); });   // (only worked out when something was lighter: it reads the whole workout)
      const low = known.filter(under);
      const ef = efOf(s), hard = (ef != null && ef >= LIGHT.hard) || s.exercises.some(x => x && (x.sets || []).some(q => q && q.done && isMainSet(q) && (q.type === 'F' || (q.rir != null && q.rir !== '' && +q.rir <= 1))));
      if(!hard && known.length && known.length >= ids.length * LIGHT.known && low.length >= known.length * LIGHT.share){ if(run === null) run = at; if(at - run <= LIGHT.runDays * DAY){ out.add(s.id); return; } }
      run = null; ids.forEach(id => { ref[id] = { ...cur[id], at }; }); });
    LC = { S, k, v: out }; return out; }
  // is the next (or the running) workout a Light Week one? The running workout keeps the choice it started with
  const lightNow = () => { try{ return typeof active !== 'undefined' && active ? active.light === true : typeof lightWk === 'function' && !!lightWk(); }catch(e){ return false; } };

  // ---------------------------------------------------------------- history of one exercise (completed working sets only)
  // → [{ id, date, start, pos, sets: [{ w, r, rir, f }], top: { w, r }, atTop: [reps at the top weight], e1, light? }] oldest first
  // usual(rows) = without the light sessions (every row when there is nothing else)
  const usual = h => { const l = h.filter(x => !x.light); return l.length ? l : h; };
  // One question to the coach asks for the same histories dozens of times, so each saved workout's row is kept until something it is made of is saved
  // again (workouts, own exercises, profile, body weight); like exTired(), a workout object itself is never changed without a save.
  let ROWS = new WeakMap(); if(typeof Store !== 'undefined' && Store.onChange) Store.onChange(n => { if(['sessions', 'exCustom', 'profile', 'weights', 'targets'].includes(n)) ROWS = new WeakMap(); });
  function histRow(s, exId){
    const pos = s.exercises.findIndex(x => x && x.exId === exId); if(pos < 0 || !exCalibOk(exId, s)) return null;
    const sets = s.exercises.filter(x => x && x.exId === exId).flatMap(x => x.sets || [])
      .filter(z => z && z.done && isMainSet(z) && ((z.w !== '' && z.w != null) || bw(exId) || assist(exId)) && +z.r > 0 && isFinite(+z.w))
      .map(z => ({ id: z.id, w: +z.w, r: +z.r, rir: z.rir != null && z.rir !== '' && isFinite(+z.rir) ? +z.rir : null, f: z.type === 'F' }));
    if(!sets.length) return null;
    const top = sets.reduce((b, z) => harder(z, b, exId) ? z : b, sets[0]), e1 = Math.max(0, ...sets.map(z => e1rm(z.w, z.r, exId))), tired = exTired(s, pos), own = typeof tireX === 'function' ? tireX() : 1;
    // Recorder 1.0 step 3: sets done after a much shorter rest than usual are read as if they had rested as usual (only once the length of the rest has proved to matter for this lifter)
    let rs = null; try{ rs = typeof LiveLearn !== 'undefined' ? LiveLearn.rested(s, exId) : null; }catch(e){} const asR = z => rs && rs.reps[z.id] || z.r;
    return { id: s.id, date: s.date, start: s.start, pos, reps: s.exercises[pos].reps, sets, ef: efOf(s), top: { w: top.w, r: top.r }, topSet: top, atTop: sets.filter(z => z.w === top.w).map(asR), ...(rs ? { rushed: { n: rs.n, short: rs.short, usual: rs.usual, top: asR(top) } } : {}),
      e1, tired, e1n: e1 / (1 - tired * own / 100) };   // e1n: the same strength read as if fresh (a tired day is not a weaker athlete)
  }
  function hist(exId, skipId){
    const out = [], LS = light();
    (typeof sessions !== 'undefined' ? sessions : []).forEach(s => { if(!s || !s.start || s.id === skipId || !Array.isArray(s.exercises)) return;
      let c = ROWS.get(s); if(!c) ROWS.set(s, c = {}); const r = c[exId] === undefined ? (c[exId] = histRow(s, exId)) : c[exId]; if(r) out.push(LS.has(s.id) ? { ...r, light: true } : r); });
    return out.sort((a, b) => String(a.start).localeCompare(String(b.start)));
  }
  // ---------------------------------------------------------------- standing still, or down (Engines 1.0 fix 8; the check-ins and the coach read these two)
  // flat(id): is this lift really standing still? Two periods of FLAT weeks for the person's level (a beginner moves every week, an advanced lifter over months):
  // the later one against the one before it, same kind of reps, tired days read as fresh, no light workouts. Its typical level AND its best must both be no
  // better. Too few workouts in either period, or eating under maintenance (holding strength in a cut IS the success) → null. → { weeks } | null
  const FLAT = { beginner: 4, improving: 6, intermediate: 8, advanced: 12 }, inCut = () => typeof targets !== 'undefined' && !!targets && targets.goal === 'cut';
  function flat(id){ if(inCut()) return null; const lv = typeof AthleteProfile !== 'undefined' && AthleteProfile.experienceLevel ? AthleteProfile.experienceLevel().level : '', N = FLAT[lv] || FLAT.intermediate, h = hist(id).filter(x => !x.light && x.e1n > 0 && ago(x.start) <= 14 * N); if(!h.length) return null;
    const L = h[h.length - 1], c = h.filter(x => Math.abs(x.top.r - L.top.r) <= 4), rec = c.filter(x => ago(x.start) <= 7 * N), old = c.filter(x => ago(x.start) > 7 * N); if(rec.length < Math.max(4, Math.round(N * .75)) || old.length < 3) return null;
    const late = l => median(l.slice(Math.floor(l.length / 2)).map(x => x.e1n)), best = l => Math.max(...l.map(x => x.e1n)); return late(rec) <= late(old) * 1.005 && best(rec) <= best(old) * 1.005 ? { weeks: N } : null; }
  // drops(): the four lifts done most in the last 6 weeks, the last TWO times against what is TYPICAL for each (the median of the five times before, so someone who gains fast is measured against now, not against five weeks ago; one lucky best day
  // is not the measure). level 'clear' = two or more lifts 3.5%+ under it both times and all of them together 3%+ down; 'some' = one lift, 2.5%+ together (only next
  // to another sign of tiredness). Picked on simulated lifters: healthy ones never set it off, a worn-out one always does. → { n, of, avg, level: '' | 'some' | 'clear' }
  function drops(){ const n = {}, S = (typeof sessions !== 'undefined' ? sessions : []).filter(s => s && s.start && ago(s.start) <= 42); S.forEach(s => new Set((s.exercises || []).map(x => x && x.exId)).forEach(id => { if(id && lift(id)) n[id] = (n[id] || 0) + 1; }));
    let of = 0, down = 0, sum = 0; Object.keys(n).filter(id => n[id] >= 4).sort((a, b) => n[b] - n[a]).slice(0, 4).forEach(id => { const h = hist(id).filter(x => !x.light && x.e1n > 0 && ago(x.start) <= 42), L = h[h.length - 1]; if(!L) return;
      const c = h.filter(x => Math.abs(x.top.r - L.top.r) <= 4).map(x => x.e1n); if(c.length < 4) return; const b = median(c.slice(-7, -2)), r = c.slice(-2), d = (r[0] + r[1]) / 2 / b - 1; of++; sum += d; if(d <= -.035 && r.every(v => v < b * .99)) down++; });
    const avg = of ? sum / of : 0; return { n: down, of, avg, level: down >= 2 && avg <= -.03 ? 'clear' : down >= 1 && avg <= -.025 ? 'some' : '' }; }

  // the athlete's own rhythm: median days between workouts (last ~12), null with fewer than 3
  function cadence(){
    const st = (typeof sessions !== 'undefined' ? sessions : []).map(s => s && s.start).filter(Boolean).sort().slice(-13).map(s => new Date(s).getTime());
    const gaps = st.slice(1).map((v, i) => (v - st[i]) / DAY).filter(g => g > .3);
    return gaps.length >= 2 ? median(gaps) : null;
  }

  // ---------------------------------------------------------------- how much the history of one exercise supports a conclusion
  // level: none | thin | some | solid. Relative to the athlete's own rhythm, not fixed calendar windows. Missing effort data is just missing.
  function evidence(exId, h){
    h = h || hist(exId, typeof active !== 'undefined' && active ? active.id : null);
    if(!h.length) return { level: 'none', n: 0 };
    const t = h.map(x => new Date(x.start).getTime()), own = median(t.slice(1).map((v, i) => (v - t[i]) / DAY).filter(g => g > .3)), cad = cadence();
    const breakAt = Math.max(14, 3 * Math.max(own || 0, cad || 0, 2.5)), since = ago(h[h.length - 1].start);   // a light workout is not a break, it is only not a measure
    let from = 0; for(let i = 1; i < h.length; i++) if((t[i] - t[i - 1]) / DAY > breakAt) from = i;   // the history since the last break counts most
    const recent = usual(h.slice(from)), last = recent[recent.length - 1], comp = recent.filter(x => Math.abs(x.top.r - last.top.r) <= 4);   // comparable: same kind of rep work
    const e = comp.slice(-5).map(x => x.e1n).filter(v => v > 0), spread = e.length >= 2 ? Math.max(...e) / Math.min(...e) - 1 : null;
    let trend = null;
    if(comp.length >= 3){ const ref = median(comp.slice(-4, -1).map(x => x.e1n)), d = ref ? last.e1n / ref - 1 : 0; trend = d > .02 ? 'up' : d < -.03 ? 'down' : 'flat'; }
    else if(comp.length === 2){ const d = comp[0].e1n ? last.e1n / comp[0].e1n - 1 : 0; trend = d > .02 ? 'up' : d < -.05 ? 'down' : 'flat'; }
    const consistent = spread === null ? null : spread < .15, onBreak = since > breakAt;
    let level = comp.length >= 4 && consistent !== false ? 'solid' : comp.length >= 2 ? 'some' : 'thin';
    if(onBreak) level = level === 'solid' ? 'some' : 'thin';
    return { level, n: h.length, recentN: recent.length, compN: comp.length, onBreak, since: Math.round(since), breakAt: Math.round(breakAt), trend, consistent,
      effort: recent.some(x => x.sets.some(z => z.rir != null || z.f)), effortLast: last.sets.some(z => z.rir != null || z.f), last };
  }

  // ---------------------------------------------------------------- next-session recommendation for one exercise
  // act: start | comeback | increase | consolidate | reps | repeat | hold | lighten | harder | convert (another rep range than last time) | tired (never done this tired before)
  // Same fields suggestFor() always returned ({ w, r, last, first, est, cb, p }) plus act, strength (firm | suggest | tentative) and why (facts).
  // no range given (the coach is asked outside a workout, the scorecard): the one they trained it with last time; an old workout without one: the usual
  // range around its best set; never done: the exercise's default. Asking in a range they do not use would always look like a change of range
  function rangeOf(id){ let x = null, at = ''; (typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions : []).forEach(s => { if(!s || !s.start || !(String(s.start) > at) || !Array.isArray(s.exercises)) return;
      const z = s.exercises.find(q => q && q.exId === id); if(z){ x = z; at = String(s.start); } });
    if(x && /\d/.test(String(x.reps || ''))) return String(x.reps); const h = x ? hist(id) : [], r = h.length ? h[h.length - 1].top.r : 0;
    return r ? bandOf(r) : defReps(exById(id).rest); }
  // what they really do on an exercise (AthleteState.lifts: the middle of their last workouts, 4+ of them), so a new card starts there and not from a
  // general default. → { reps: 'lo-hi', sets: number | null }
  const bandOf = r => r <= 3 ? '1-3' : r <= 5 ? '3-5' : r <= 8 ? '5-8' : r <= 12 ? '8-12' : r <= 15 ? '10-15' : '12-20';
  function mine(id){ let v = null; try{ v = AthleteState.lifts()[id] || null; }catch(e){} return { reps: v && v.reps ? bandOf(v.reps) : rangeOf(id), sets: v && v.sets ? Math.min(8, v.sets) : null }; }
  function progression(exId, reps){
    if(!lift(exId)) return null; reps = reps || rangeOf(exId);
    const [lo, hi] = repRange(reps), all = hist(exId, typeof active !== 'undefined' && active ? active.id : null); const u = usual(all); let h = u;
    if(!h.length){ const ur = (typeof usualReps === 'function' && usualReps(exId)) || hi, est = typeof estimateNew === 'function' ? estimateNew(exId, ur) : null;
      return est ? { act: 'start', first: true, est: true, w: est, r: ur, lo, hi, strength: 'tentative', why: ['no sessions of this exercise yet; estimate from related lifts'] }
        : { act: 'start', first: true, lo, hi, strength: 'tentative', why: ['no sessions of this exercise yet'] }; }
    // owner 22 Dec 2026: judged from the workouts where these muscles were about as tired as now (running workout) or as they usually are
    // (planning: the lower middle of the last 5); light workouts never count (usual). None like it, or only 8+ weeks older ones: all of them, then a little lighter (act 'tired')
    const lx = typeof active !== 'undefined' && active && typeof liveTired === 'function' ? active.exercises.find(x => x.exId === exId && !x.ended) : null, l5 = u.slice(-5).map(x => x.tired).sort((a, b) => a - b);
    const now = lx ? liveTired(lx) : l5[(l5.length - 1) >> 1], near = typeof tiredNear === 'function' ? u.filter(x => tiredNear(x.tired, now)) : u;
    if(near.length && (new Date(u[u.length - 1].start) - new Date(near[near.length - 1].start)) / DAY <= TIRE_STALE()) h = near;
    const p = progress(exId, all, h, lo, hi); p.tired = now; if(h !== u && h.length < u.length) p.why.push('only workouts where these muscles were about as tired are compared');
    if(lx && h === u && !near.length && !p.cb && p.act !== 'light'){ const a = tiredSet(exId, p.w, p.r === `${lo}-${hi}` ? p.last.top.r : p.r, p.from.tired, now);
      if(now > p.from.tired && !tiredNear(now, p.from.tired)) return { ...p, act: 'tired', w: a.w, r: Math.max(1, a.r), strength: 'tentative', why: [...p.why, 'these muscles are more tired today than in any recorded workout of this exercise: a careful, slightly lighter estimate'] }; }
    return p;
  }
  const TIRE_STALE = () => typeof TIRE !== 'undefined' ? TIRE.staleD : 56;
  // all = every comparable session, h = the ones the advice is judged from; from = the session the weight comes from
  function progress(exId, all, h, lo, hi){
    const ev = evidence(exId, all), L = h[h.length - 1], range = `${lo}-${hi}`, strength = { solid: 'firm', some: 'suggest' }[ev.level] || 'tentative';
    const fact = x => `${x.date}: ${x.sets.map(z => `${+z.w}x${z.r}${z.rir != null ? ` (${z.rir} in reserve)` : ''}${z.f ? ' (to failure)' : ''}`).join(', ')}`;
    const base = { lo, hi, last: L, from: L, ev, strength };
    // the app's own comeback rule (a long break for every lift, each lift building back on its own) comes first
    const f = typeof comebackFactor === 'function' ? comebackFactor(exId) : 1;
    if(f < 1){ const pre = comeback && comeback.ref && comeback.ref[exId] ? comeback.ref[exId] : L.top.w;
      return { ...base, act: 'comeback', cb: true, p: Math.round(f * 100), w: round(pre * (assist(exId) ? 2 - f : f), exId), r: range, strength: 'tentative', why: [`back after a break; last before it ${fact(L)}`] }; }
    if(ev.onBreak && !(typeof comeback !== 'undefined' && comeback && comeback.own)){   // own: they chose their normal weights after this break
      const lastAny = (typeof sessions !== 'undefined' ? sessions : []).map(s => s && s.start).filter(Boolean).sort().pop(), still = lastAny && ago(lastAny) < ev.breakAt;
      const k = still ? (ev.since >= 42 ? .85 : .9) : typeof cbBase === 'function' ? cbBase(ev.since) : .9;   // still training other lifts: strength fades less
      return { ...base, act: 'comeback', cb: true, p: Math.round(k * 100), w: bw(exId) ? L.top.w : round(L.top.w * (assist(exId) ? 2 - k : k), exId), r: range, strength: 'tentative',
        why: [`${ev.since} days since the last session of this exercise (usual gap far shorter)`, `last: ${fact(L)}`] }; }
    // Light Week (Engines 1.0 fix 4, the user's own switch): about a tenth under the usual weight for the bottom of the range, never more than last time
    if(lightNow()){ const b = usual(h).slice(-3).reduce((m, x) => x.top.w > m.top.w ? x : m, L), W = b.top.w;
      return { ...base, act: 'light', w: bw(exId) ? W : assist(exId) ? round(W * 1.1, exId) : round(W * .9, exId), r: bw(exId) || !(W > 0) ? Math.max(1, Math.round(b.top.r * .6)) : Math.min(lo, b.top.r), strength: 'firm', why: [`Light Week: about 10% under ${fact(b)}, far from failure; nothing from this week is judged`] }; }
    // the last workout was clearly easier than usual, without the switch: an easy day or a bad one, nobody knows. Pick up where they were before it
    { const z = all[all.length - 1], zs = z.light && (typeof sessions !== 'undefined' ? sessions : []).find(s => s && s.id === z.id); if(zs && zs.light !== true)
      return { ...base, act: 'repeat', w: L.top.w, r: Math.min(hi, L.top.r), strength: 'tentative', why: [`last (clearly easier than usual, so not a measure): ${fact(z)}`, `before it: ${fact(L)}`] }; }
    // one weak day is not a trend: judge from the best of the previous few; two weak days in a row is worth a hold
    let B = L, act = null; const why = [`last: ${fact(L)}`];
    if(h.length >= 2){ const prev = h.slice(-4, -1), best = prev.reduce((b, x) => x.e1n > b.e1n ? x : b, prev[0] || L);
      if(best && best.e1n > 0 && L.e1n < best.e1n * .92){
        const p2 = h[h.length - 2], before = h.slice(-5, -2), ref2 = before.length ? Math.max(...before.map(x => x.e1n)) : 0;
        if(ref2 && p2 !== best && p2.e1n < ref2 * .95){ act = 'hold'; why.push(`the previous session was also below their earlier best (${fact(p2)})`); }
        else { act = 'repeat'; B = best; why.push(`one session below their recent best (${fact(best)}); treat it as an off day`); } } }
    if(act === 'hold') return { ...base, act, w: L.top.w, r: range, strength: 'tentative', why };
    if(act === 'repeat') return { ...base, act, from: B, w: B.top.w, r: Math.min(hi, B.top.r), strength: 'tentative', why };
    if(L !== h[0]) why.push(`before: ${fact(h[h.length - 2])}`);
    // Engines 1.0 fix 10: another rep range than last time → the weight for these reps from the same strength (best set, reps in reserve counted, no more
    // than 15 reps of credit), a rep on the safe side and rounded down. Never under what they already did in this range in the last 12 weeks.
    if(!bw(exId) && !assist(exId) && B.top.w > 0 && (B.top.r >= hi + 3 || B.top.r <= lo - 3)){ const eB = Math.max(...B.sets.map(z => z.w * (1 + Math.min(z.r + (z.rir || 0), 15) / 30))), mid = Math.round((lo + hi) / 2), x = exById(exId).e, to = eB / (1 + (mid + 1) / 30);
      let cw = round(to, exId); if(cw > to + .01) cw = x === 'kettlebell' ? KBELLS.filter(k => k <= to).pop() || KBELLS[0] : x === 'dumbbell' ? Math.max(1, Math.floor(to)) : Math.max(2.5, Math.floor(to / 2.5) * 2.5);
      const same = h.filter(q => q.top.r >= lo - 1 && q.top.r <= hi + 1 && (new Date(L.start) - new Date(q.start)) / DAY <= 84 && B.e1n >= q.e1n * .97).pop(); if(same && B.top.w > same.top.w) cw = Math.max(cw, same.top.w); cw = Math.min(cw, B.top.w * 1.25);
      const was = /\d/.test(String(B.reps || '')) && repRange(B.reps).join() === lo + ',' + hi;   // the same range as last time: just far over or far under it
      if(cw > 0 && Math.abs(cw - B.top.w) > .01 && !(was && B.top.r > hi && nextW(exId, B.top.w) >= cw)){ why.push(was ? `${B.top.r} reps is far ${B.top.r > hi ? 'over' : 'under'} ${range}: the weight comes from the same strength` : `other reps than last time (${range} now): the weight comes from the same strength, a little on the light side`);
        return { ...base, act: !was ? 'convert' : B.top.r > hi ? 'increase' : 'lighten', from: B, w: cw, r: range, strength: 'tentative', why }; } }
    const W = B.top.w, atW = B.atTop, topHit = B.top.r >= hi;
    if(B.rushed && atW.length >= 2) why.push(`${B.rushed.n} of the sets came after a much shorter rest than usual (about ${B.rushed.short} s against ${B.rushed.usual} s): fewer reps there are read as too little rest, not as too much weight`);
    const allHit = atW.length >= 2 && atW.every(r => r >= hi), held = atW.every(r => r >= lo) && (atW.length >= 2 || B.sets.length === 1);   // held: no set at this weight fell under the range
    const prevSame = h.length >= 2 ? h[h.length - 2] : null, twice = !!prevSame && prevSame.top.w === W && prevSame.top.r >= hi;
    const roomRir = B.topSet && B.topSet.rir != null && B.topSet.rir >= 2;   // only when logged; a missing value is never read as 0
    const roomEf = !roomRir && B.topSet && B.topSet.rir == null && B.ef != null && B.ef <= EFFORT_PROG.room, room = roomRir || roomEf;   // Effort: Low or low Medium
    // Coaches 3.0 C10: the experience level sets how fast weights go up — a beginner goes up once the top set reaches the top of the range;
    // an advanced lifter needs every set there AND it twice in a row (or room logged); intermediate / unknown: as before
    let lvl = 'unknown'; try{ lvl = typeof AthleteProfile !== 'undefined' ? AthleteProfile.experienceLevel().level : typeof AthleteState !== 'undefined' && AthleteState.experience && !(typeof CoachThinks !== 'undefined' && CoachThinks.off().includes('exp')) ? AthleteState.experience().level : 'unknown'; }catch(e){}   // item 10: a corrected level is used   // part 5: the history, else what they typed in the Athlete Profile
    const solid = held && atW.length >= 2 && median(atW) >= hi - 1;   // improving: the middle set at most a rep under the top
    let upOk = lvl === 'beginner' ? held || twice || room : lvl === 'improving' ? allHit || twice || room || solid : lvl === 'advanced' ? allHit && (twice || room) : allHit || (twice && held) || room;   // fix 6: 12, 7 and 5 reps is not ready for more, for a beginner either
    // Learning 1.0 batch 3: progression speed per lift, from the scorecard — the last suggested increases for THIS exercise that were tried.
    // 2 missed in a row → go up only when every set holds the top of the range twice (or with room logged); 3 reached in a row (not advanced)
    // → the top set alone is enough. Nothing logged yet = the usual rule.
    let pace = null; try{ const sc = typeof AthleteScore !== 'undefined' && AthleteScore.forEx ? AthleteScore.forEx(exId, 3) : [];
      if(sc.length >= 2 && !sc[sc.length - 1] && !sc[sc.length - 2]) pace = 'slow'; else if(sc.length >= 3 && sc.every(Boolean) && lvl !== 'advanced') pace = 'fast'; }catch(e){}
    if(pace === 'slow' && topHit){ const was = upOk; upOk = upOk && allHit && (twice || room); if(was && !upOk) why.push('the last two weight increases on this exercise were not reached: going up only once every set holds the top of the range twice'); }
    if(pace === 'fast' && topHit && !upOk){ upOk = true; why.push('the last three weight increases on this exercise were all reached: the top set alone is enough to go up'); }
    if(topHit && upOk && lvl !== 'beginner' && B.ef != null && B.ef >= EFFORT_PROG.hold && !twice && !roomRir){
      why.push(`the top of ${range} was reached but the workout was rated ${EFN(B.ef)} on the Effort slider: the same weight once more before going up`);
      return { ...base, act: 'consolidate', w: W, r: hi, why, effort: B.ef }; }
    // Engines 1.0 fix 3: an exercise that loads a muscle that hurts is never pushed up; the last weight stays the ceiling (the card already warns)
    if(topHit && upOk){ const av = avoidNow(), hurt = av && av(exId);
      if(hurt){ why.push(`it loads the ${hurt.head || hurt.group}, which hurts right now: no increase until it feels fine`); return { ...base, act: 'hold', w: W, r: range, strength: 'tentative', why, hurt: true }; } }
    if(topHit && upOk){
      if(lvl === 'beginner' && !(allHit || twice || room)) why.push('new to lifting: weights can go up once the best set reaches the top of the range and no set falls under it');
      if(lvl === 'improving' && !(allHit || twice || room)) why.push('still gaining quickly: weights go up once the best set reaches the top of the range and most sets are within a rep of it');
      if(lvl === 'advanced') why.push('advanced: going up only once every set holds the top of the range');
      why.push(allHit ? `all ${atW.length} sets at ${kg(W)} reached ${hi}+ reps` : twice ? `top of ${range} reached two sessions in a row at ${kg(W)}` : roomEf ? `top of ${range} reached and the workout was rated ${EFN(B.ef)} on the Effort slider` : `top of ${range} reached with ${B.topSet.rir} reps in reserve logged`);
      if(bw(exId)) return { ...base, act: 'harder', w: W, r: range, why };
      const nw = nextW(exId, W);
      // fix 7: the next weight is a big step (over 10 %): first the reps that make its bottom of the range realistic (at most 5 above the range)
      if(!assist(exId) && W > 0 && (nw - W) / W > .1){ const need = Math.min(hi + 5, Math.ceil(30 * (nw / W * (1 + lo / 30) - 1) - .01));
        if(B.top.r < need){ why.push(`the next weight (${kg(nw)}) is ${Math.round((nw / W - 1) * 100)}% more: a few extra reps at ${kg(W)} first, up to ${need}`); return { ...base, act: 'reps', w: W, r: Math.min(need, B.top.r + 1), why, stretch: need }; } }
      return { ...base, act: 'increase', w: nw, r: range, why };
    }
    if(topHit){ why.push(`top of ${range} reached on one set only`); return { ...base, act: 'consolidate', w: W, r: hi, why }; }
    if(B.rushed && B.top.r < lo && B.rushed.top >= lo){ why.push(`under ${lo} reps, but with the usual rest it would have been about ${B.rushed.top}: the same weight again, with the full rest`); return { ...base, act: 'repeat', w: W, r: range, strength: 'tentative', why }; }
    const lowTwice = B.top.r < lo && prevSame && prevSame.top.w === W && prevSame.top.r < lo;
    if(lowTwice && !bw(exId) && !assist(exId)){ why.push(`below ${lo} reps at ${kg(W)} two sessions in a row`); return { ...base, act: 'lighten', w: round(W * .93, exId), r: range, why }; }
    return { ...base, act: 'reps', w: W, r: Math.min(hi, Math.max(lo, B.top.r + 1)), why };
  }

  // ---------------------------------------------------------------- the running workout
  const groupOf = h => HEADS[h] && HEADS[h][2];
  // hard sets per muscle group: groupSets() (gym.js), the app's one counter
  const rushedNow = (act, id, z) => { try{ return typeof LiveLearn !== 'undefined' && LiveLearn.rushed(act, id, z, true); }catch(e){ return false; } };
  function live(act){
    act = act === undefined ? (typeof active !== 'undefined' ? active : null) : act; if(!act || !Array.isArray(act.exercises)) return null;
    const xs = act.exercises.map((x, i) => {
      const d = (x.sets || []).filter(z => z.done && isMainSet(z) && +z.r > 0), planned = (x.sets || []).filter(isMainSet).length, flags = [];
      if(!lift(x.exId)) return { i, exId: x.exId, cardio: true, done: d.length, planned, ended: !!x.ended, flags };
      const h = hist(x.exId, act.id), L = usual(h)[usual(h).length - 1], ev = h.length ? evidence(x.exId, h) : { level: 'none' };
      if(d.length && L && !ev.onBreak){ const f0 = d[0], ref = L.sets[0];
        if(+f0.w >= ref.w && +f0.r >= ref.r + 2) flags.push('ahead');
        else if(+f0.w <= ref.w && +f0.r <= ref.r * .75 && ref.r - +f0.r >= 2) flags.push('below'); }
      let drop = null, first = d[0];   // drop: reps lost from the first to the latest set at the same weight
      for(let k = 1; k < d.length; k++){ if(+d[k].w !== +first.w) first = d[k]; else drop = Math.max(drop || 0, 1 - +d[k].r / +first.r);
        if(+d[k].w !== +d[k - 1].w) continue; const r0 = +d[k - 1].r, r1 = +d[k].r; if(r1 <= r0 * .6 && r0 - r1 >= 3) flags.push((rushedNow(act, x.exId, d[k].id) ? 'short' : 'sharp') + k); }   // short: the reps fell because the rest was short, so no lighter weight is suggested
      return { i, exId: x.exId, done: d.length, planned, ended: !!x.ended, sets: d.map(z => ({ w: +z.w, r: +z.r, rir: z.rir != null && z.rir !== '' ? +z.rir : null })), flags, drop, ev: ev.level, last: L || null, reps: x.reps };
    });
    const g = groupSets([act]), left = xs.filter(x => !x.ended && x.done < x.planned);
    return { name: act.name || act.type || 'workout', mins: act.clock0 ? Math.round((Date.now() - act.clock0) / 6e4) : act.start ? Math.round(ago(act.start) * 1440) : null,
      xs, groups: g, left, cur: typeof act.cur === 'number' ? act.cur : null };
  }

  // 0.7.11 #3: how many of this exercise's latest workouts in a row it was skipped (Skip Exercise, ses.skips), newest first; a workout that
  // did it, or that did not have it at all, is not counted; one that did it ends the run
  function skipRun(exId, exclId){ let n = 0; const ss = (typeof sessions !== 'undefined' ? sessions : []).filter(s => s && s.id !== exclId).sort((a, b) => String(b.start || b.date || '').localeCompare(String(a.start || a.date || '')));
    for(const s of ss){ if((s.skips || []).includes(exId)) { n++; continue; } if((s.exercises || []).some(x => x.exId === exId && (x.sets || []).some(z => z && z.done))) break; }
    return n; }
  const avoidNow = () => { try{ return typeof AthleteGuard !== 'undefined' && AthleteGuard.avoid ? AthleteGuard.avoid() : null; }catch(e){ return null; } };   // exercises that load something that hurts
  // the closest exercise to swap in for one that keeps being skipped: same kind (cardio or not), most alike by muscles (swapMatch), never skipped itself
  function skipAlt(exId, act){ const e = exById(exId); if(!e || typeof EX !== 'function' || typeof swapMatch !== 'function') return null;
    const inWk = new Set((act.exercises || []).map(x => x.exId)), c = isCardio(exId), av = avoidNow();
    const pool = EX().filter(a => a.id !== exId && !inWk.has(a.id) && isCardio(a.id) === c && skipRun(a.id) === 0 && !(av && av(a.id))).map(a => ({ a, m: swapMatch(e.mu || {}, a.mu || {}), h: typeof exHistory === 'function' ? exHistory(a.id).length : 0 }));
    const sc = z => z.m + (z.a.e === e.e ? .12 : 0) + (z.h ? .06 : 0);   // close by muscles first; the same equipment and something they already do win ties
    const best = pool.filter(z => z.m >= .6).sort((p, q) => sc(q) - sc(p))[0]; return best ? best.a.id : null; }
  // ONE proactive hint, rarely: { key, kind, xi, exId, text (strings key + params), op (a change to propose) | null }. Deterministic; no AI.
  // 0.7.11 #18: tendon work. For each muscle with tendon moves (TENDON in data/gym.js) that today's workout trains as a main muscle: working sets
  // of the last 12 weeks vs the 12 before (main sets only, its own tendon moves not counted). Grown by a quarter or more, at least 3 sets a week,
  // some history before (12+ sets), and next to no tendon sets in the last 12 weeks -> that muscle's first tendon move. At most once in 14 days.
  const TENDON_CHECK = { weeks: 12, minSets: 36, minBefore: 12, grow: 1.25, tendonShare: .03, quietD: 14 };
  function tendonNeed(act){ if(typeof TENDON_ON === 'undefined' || !TENDON_ON || typeof TENDON === 'undefined' || typeof sbmPrimary !== 'function' || !act || !Array.isArray(act.exercises)) return null;
    const C = TENDON_CHECK, now = Date.now(), wk = 7 * 864e5, quiet = load().said.some(x => /:tendon/.test(x.key) && now - x.at < C.quietD * 864e5); if(quiet) return null;
    const today = new Set(act.exercises.filter(x => !x.ended && !isCardio(x.exId)).flatMap(x => sbmPrimary(x.exId)));
    const ids = new Set(act.exercises.map(x => x.exId)), main = s => s && s.done && !s.skip && s.type !== 'W' && s.side !== 'R' && !s.drop;
    for(const g of Object.keys(TENDON)){ if(!today.has(g) || TENDON[g].some(id => ids.has(id))) continue;
      let l1 = 0, l0 = 0, tn = 0;
      sessions.forEach(ses => { const age = now - Date.parse(ses.start || ses.date); if(!(age >= 0) || age > 2 * C.weeks * wk) return; const recent = age <= C.weeks * wk;
        (ses.exercises || []).forEach(x => { const n = (x.sets || []).filter(main).length; if(!n) return;
          if(TENDON[g].includes(x.exId)){ if(recent) tn += n; return; } if(!sbmPrimary(x.exId).includes(g)) return; if(recent) l1 += n; else l0 += n; }); });
      if(l1 >= C.minSets && l0 >= C.minBefore && l1 >= C.grow * l0 && tn <= C.tendonShare * l1) return { g, to: TENDON[g][0], l1, l0, tn }; }
    return null; }
  function nudge(act, seenKeys){
    const L = live(act); if(!L) return null; const seen = new Set(seenKeys || []), rej = new Set(load().said.filter(x => x.out === 'no').map(x => x.key));
    if([...seen].filter(k => k.startsWith(act.id + ':')).length >= 2) return null;   // at most two hints in one workout
    const av = avoidNow(), K = k => `${act.id}:${k}`, open = k => !seen.has(K(k)) && !rej.has(K(k));
    // 0.7.11 #3 (Petros): an exercise skipped the last 3+ times in a row and not started today: offer a swap for something close
    for(const x of L.xs){ const ex = act.exercises[x.i]; if(x.ended || x.done || (ex.sets || []).some(z => z.done) || !open('skip' + x.i)) continue;
      const k = skipRun(x.exId, act.id); if(k < 3) continue; const to = skipAlt(x.exId, act); if(!to) continue;
      return { key: K('skip' + x.i), kind: 'skip', xi: x.i, exId: x.exId, text: ['gciNSkip', { n: exName(x.exId), k, to: exName(to) }], op: { type: 'swap', xi: x.i, exId: x.exId, to, why: '', after: false } }; }
    if(act.light) return null;   // Light Week: nothing to push, drop or add
    for(const x of L.xs){ if(x.cardio || x.ended || !x.done) continue;
      const ex = act.exercises[x.i], undone = (ex.sets || []).filter(z => !z.done && z.type !== 'W' && !z.drop).length, last = x.sets[x.sets.length - 1], [, hi] = repRange(ex.reps);
      // ahead of last time and the top of the range already on the first sets: a small step up for what is left (only with some history behind it)
      if(x.flags.includes('ahead') && undone && x.ev !== 'thin' && x.ev !== 'none' && last.r >= hi + 1 && !bw(x.exId) && !assist(x.exId) && !(av && av(x.exId)) && open('up' + x.i)){
        const w = nextW(x.exId, last.w);
        if(w > last.w && w <= last.w * 1.1 + .01) return { key: K('up' + x.i), kind: 'up', xi: x.i, exId: x.exId, text: ['gciNUp', { n: exName(x.exId), r: last.r, w: fmtW(w) }], op: { type: 'weight', xi: x.i, exId: x.exId, w } }; }
      // two big drops in a row at the same weight (well beyond normal set-to-set fatigue): offer a lighter weight for what is left
      const sharp = x.flags.filter(f => f.startsWith('sharp')).length;
      if((sharp >= 2 || (sharp && x.flags.includes('below'))) && undone && !bw(x.exId) && open('drop' + x.i)){
        const w = round(last.w * .9, x.exId);
        if(w > 0 && w < last.w) return { key: K('drop' + x.i), kind: 'drop', xi: x.i, exId: x.exId, text: ['gciNDrop', { n: exName(x.exId), w: fmtW(w) }], op: { type: 'weight', xi: x.i, exId: x.exId, w } }; }
    }
    // 0.7.11 #18 (owner): a muscle in today's workout whose training has grown for months with no tendon work: offer ONE hold (or slow lowering)
    { const tn = tendonNeed(act); if(tn && !(av && av(tn.to)) && open('tendon' + tn.g)) return { key: K('tendon' + tn.g), kind: 'tendon', group: tn.g, text: [typeof HOLD !== 'undefined' && HOLD[tn.to] ? 'gciNTendon' : 'gciNTendonE', { g: ML(tn.g), to: exName(tn.to) }], op: { type: 'add', exId: tn.to, to: tn.to, why: '' } }; }
    // a lot of work for one muscle group in this session and more of it still planned: a heads-up, no change proposed
    for(const [g, v] of Object.entries(L.groups)){ if(v < 12 || !open('vol' + g)) continue;
      const more = L.left.some(x => { const e = exById(x.exId); return e && e.mu && Object.entries(e.mu).some(([h, p]) => p >= 50 && groupOf(h) === g); });
      if(more) return { key: K('vol' + g), kind: 'vol', group: g, text: ['gciNVol', { g: ML(g), n: Math.round(v) }], op: null }; }
    return null;
  }
  const fmtW = w => typeof fmt === 'function' ? fmt(w) : String(w);

  // ---------------------------------------------------------------- proposed changes: check, apply (only on the user's tap), undo
  const OPS = ['weight', 'reps', 'range', 'sets', 'swap', 'add'];   // range: Refinement Patch 39, the exercise's rep target ("8-12")
  const num = (v, lo, hi) => { const n = typeof v === 'number' ? v : typeof v === 'string' && /^\s*\d+(?:[.,]\d+)?\s*$/.test(v) ? +v.replace(',', '.') : NaN; return isFinite(n) && n >= lo && n <= hi ? n : null; };
  const findEx = name => { if(!name || typeof exByName !== 'function') return null; const x = exByName(String(name).slice(0, 80)); return x && x.id ? x : null; };
  // raw = what the AI returned in "change"; act = the running workout. → a normalized op, or null when anything does not check out
  function proposal(raw, act){
    if(!raw || typeof raw !== 'object' || Array.isArray(raw) || !act || !Array.isArray(act.exercises)) return null;
    const type = String(raw.type || '').toLowerCase(); if(!OPS.includes(type)) return null;
    const why = String(raw.why || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    if(type === 'add'){ const to = findEx(raw.to || raw.exercise); if(!to || act.exercises.some(x => x.exId === to.id && !x.ended)) return null; return { type, exId: to.id, to: to.id, why }; }
    // the exercise must be one in this workout: a loose name ("Squat") means the squat they are doing, not some other variant in the library
    const q = norm(String(raw.exercise || '').slice(0, 80)), names = x => { const e = exById(x.exId); return [e.en, e.el, ...(e.al || [])].filter(Boolean).map(norm); };
    let xi = !q ? -1 : act.exercises.findIndex(x => !x.ended && names(x).includes(q));
    if(xi < 0 && q.length >= 4){ const hits = act.exercises.map((x, i) => [x, i]).filter(([x]) => !x.ended && names(x).some(n => n.includes(q) || q.includes(n))); if(hits.length === 1) xi = hits[0][1]; }
    if(xi < 0){ const want = findEx(raw.exercise); if(!want) return null; xi = act.exercises.findIndex(x => x.exId === want.id && !x.ended); }
    if(xi < 0) return null;
    const x = act.exercises[xi], undone = x.sets.filter(z => !z.done && z.type !== 'W' && !z.drop), done = x.sets.filter(z => z.done && isMainSet(z)).length;
    if(type === 'weight'){ const w = num(raw.w, 0, 500); if(w === null || Math.round(w * 4) !== w * 4 || !undone.length || isCardio(x.exId)) return null; return { type, xi, exId: x.exId, w, why }; }
    if(type === 'reps'){ const r = num(raw.r, 1, 50); if(r === null || r % 1 || !undone.length) return null; return { type, xi, exId: x.exId, r, why }; }
    if(type === 'range'){ const m = String(raw.reps == null ? '' : raw.reps).trim().match(/^(\d{1,2})\s*[-–]\s*(\d{1,2})$/); if(!m || isCardio(x.exId)) return null;
      const lo = +m[1], hi = +m[2]; if(lo < 1 || hi > 50 || lo >= hi || hi - lo > 20 || `${lo}-${hi}` === String(x.reps)) return null; return { type, xi, exId: x.exId, reps: `${lo}-${hi}`, why }; }
    if(type === 'sets'){ const n = num(raw.n, 1, 10); if(n === null || n % 1 || n < done || n === x.sets.filter(isMainSet).length) return null; return { type, xi, exId: x.exId, n, why }; }
    const to = findEx(raw.to); if(!to || to.id === x.exId || isCardio(to.id) !== isCardio(x.exId)) return null;   // swap
    // Q35: with sets already done, those stay on this exercise and the sets still to do move to the new one, right after it; none left = ask (none)
    return { type, xi, exId: x.exId, to: to.id, why, after: done > 0, ...(done > 0 && !undone.length ? { none: true } : {}) };
  }
  // the op still fits the workout as it is now (the user may have changed things since the card was shown)
  function stillFits(op, act){ if(!act) return false; if(op.type === 'add') return !act.exercises.some(x => x.exId === op.exId && !x.ended);
    const x = act.exercises[op.xi]; return !!x && x.exId === op.exId && !x.ended; }
  // apply(op, act) → undo(); changes ONLY not-yet-done sets of the named exercise (or adds one). Never touches finished sets or saved sessions.
  function applyOp(op, act){
    if(!stillFits(op, act)) return null;
    const mk = typeof newSet === 'function' ? newSet : () => ({ id: Math.random().toString(36).slice(2), type: 'N', w: '', r: '', done: false });
    // a new exercise card with ITS OWN defaults (rep target from its rest, its rest, load convention, L | R pairs, remembered set types), like adding it by hand
    const fresh = (id, n) => { const e = exById(id), x = { exId: id, reps: isCardio(id) ? '20' : mine(id).reps, rest: exRest(id), sets: Array.from({ length: Math.max(1, n) }, () => mk()) };
      if(typeof cvInit === 'function') cvInit(x); if(typeof wantUni === 'function' && typeof makeUni === 'function' && wantUni(id)) makeUni(x, true);
      if(typeof memTypes === 'function') try{ memTypes(x, x.sets); }catch(e2){}
      if(typeof attInit === 'function') try{ attInit(x); }catch(e3){}
      return x; };
    const curWas = act.cur, shift = at => { if(act.cur != null && act.cur >= at) act.cur++; };
    if(op.type === 'add'){ const x = fresh(op.exId, 3);
      act.exercises.push(x); return () => { const i = act.exercises.indexOf(x); if(i > -1 && !x.sets.some(z => z.done)) act.exercises.splice(i, 1); }; }
    const x = act.exercises[op.xi], open = x.sets.filter(z => !z.done && z.type !== 'W' && !z.drop);
    if(op.type === 'range'){ const was = x.reps; x.reps = op.reps; return () => { if(x.reps === op.reps) x.reps = was; }; }
    if(op.type === 'weight' || op.type === 'reps'){ const k = op.type === 'weight' ? 'w' : 'r', old = open.map(z => [z, z[k]]); open.forEach(z => { z[k] = String(op[k]); });
      return () => old.forEach(([z, v]) => { if(!z.done) z[k] = v; }); }
    if(op.type === 'sets'){ const have = x.sets.filter(isMainSet).length;
      if(op.n > have){ const add = Array.from({ length: op.n - have }, () => (x.uni && typeof uniPair === 'function' ? uniPair() : [mk()])).flat(); x.sets.push(...add);
        return () => add.forEach(z => { const i = x.sets.indexOf(z); if(i > -1 && !z.done) x.sets.splice(i, 1); }); }
      const gone = []; for(let i = x.sets.length - 1; i >= 0 && x.sets.filter(isMainSet).length > op.n; i--){ const z = x.sets[i]; if(!z.done && isMainSet(z)){ gone.unshift([i, z]); x.sets.splice(i, 1); } }
      return () => gone.forEach(([i, z]) => x.sets.splice(Math.min(i, x.sets.length), 0, z)); }
    if(op.type === 'swap'){ const e = exById(op.to);
      if(x.sets.some(z => z.done)){   // Q35: the done sets keep their exercise; the sets still to do leave it and the new exercise gets that many, with its own defaults
        const gone = open.map(z => [x.sets.indexOf(z), z]), left = open.filter(z => z.side !== 'R').length;
        for(let k = gone.length - 1; k >= 0; k--) x.sets.splice(gone[k][0], 1);
        const n = fresh(op.to, left || 3); act.exercises.splice(op.xi + 1, 0, n); shift(op.xi + 1); if(curWas === op.xi && left) act.cur = op.xi + 1;
        return () => { const i = act.exercises.indexOf(n); if(i < 0 || n.sets.some(z => z.done)) return;   // Undo puts back only what was still to do
          act.exercises.splice(i, 1); if(act.cur != null && act.cur > i) act.cur--; else if(act.cur === i) act.cur = curWas;
          gone.forEach(([k, z]) => { if(!x.sets.includes(z)) x.sets.splice(Math.min(k, x.sets.length), 0, z); }); }; }
      const was = { exId: x.exId, rest: x.rest, uni: x.uni, reps: x.reps, ws: x.sets.map(z => [z, z.w]) }; x.exId = op.to; x.rest = exRest(op.to) || x.rest; if(!isCardio(op.to)) x.reps = mine(op.to).reps; x.sets.forEach(z => { if(!z.done){ z.w = ''; } }); if(!x.sets.some(z => z.done) && typeof latReset === 'function'){ was.cv = x.cv; was.sets = x.sets; was.uni2 = x.uni; was.jt = x.jt; latReset(x); }
      return () => { if(!x.sets.some(z => z.done)){ x.exId = was.exId; x.rest = was.rest; x.reps = was.reps; was.ws.forEach(([z, w]) => { z.w = w; }); if(was.sets){ x.sets = was.sets; x.uni = was.uni2; x.jt = was.jt; if(was.cv) x.cv = was.cv; else delete x.cv; } else if(was.uni) x.uni = was.uni; } }; }
    return null;
  }
  // ---------------------------------------------------------------- Refinement Patch 39 (#43): the athlete's own clear instruction, read on the phone
  // Q34: "swap bench for dumbbell press", "change the reps to 10", "make it 4 sets", "6-8 reps on squats", "add face pulls" is done at once (with Undo)
  // through the same checks as a proposal (proposal / applyOp); no AI needed, so it also works offline. Anything unclear asks (ask: which exercise),
  // anything out of range says so (error) and changes nothing. A question ("should I swap bench?") is not an instruction: the AI answers it.
  // directive(text): the message tells the coach to change something (not asks whether to) → true. Used for the AI's "change" as well.
  const LEADW = /^(?:(?:ok(?:ay)?|hey|yo|coach|please|pls|now|so|and|actually|σε παρακαλω|ρε|λοιπον|οκ|και)\s+|(?:can|could|would|will) you\s+|μπορεισ να\s+|let'?s\s+|i want to\s+|θελω να\s+)+/;
  const VERB = /^(?:swap|switch|replace|sub(?:stitute)?|change|set|make|put|do|use|go|add|remove|drop|delete|lower|raise|increase|decrease|bump|cut|give me|αλλαξε|αντικατεστησε|βαλε|κανε|προσθεσε|αφαιρεσε|βγαλε|ανεβασε|κατεβασε|δωσε μου)(?![\p{L}\p{N}])/u;
  const clean = txt => norm(String(txt || '')).replace(/[.!]+$/, '').trim().replace(LEADW, '');
  function directive(txt){ const raw = norm(String(txt || '')).trim(), s = clean(txt);
    if(!s || s.length > 160) return false;
    if(/\?$/.test(raw) && !/^(?:(?:ok(?:ay)?|hey|coach|please)\s+)*(?:can|could|would|will) you\s|^μπορεισ να\s/.test(raw)) return false;   // "should I…?" asks; "can you…?" tells
    if(/^(?:should|shall|would it|is it|do you think|what if|why|how|πρεπει|λεσ να|γιατι|πωσ)(?![\p{L}\p{N}])/u.test(s)) return false;
    return VERB.test(s) || /^instead of\s|^αντι για\s/.test(s)
      || /^(?:\d{1,3}(?:\s*(?:-|–|to)\s*\d{1,3})?|one more|another|an extra|one less|one fewer|ακομα ενα|ακομα μια|αλλο ενα)\s+(?:reps?|sets?|σετ|επαναληψεισ?)\s+(?:on|for|στο|στη|στην|στα|για)\s/.test(s)
      || /^\d{1,3}(?:[.,]\d{1,2})?\s*(?:kg|κιλα)\s+(?:on|for|στο|στη|στην|στα|για)\s/.test(s); }
  const NUMW = { a: 1, an: 1, one: 1, another: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ενα: 1, μια: 1, δυο: 2, τρια: 3, τεσσερα: 4, πεντε: 5, εξι: 6 };
  const SELF = /^(?:it|this|this one|this exercise|that|that one|the current one|current|αυτο|αυτη|αυτην|αυτη την ασκηση|αυτη τη ασκηση|την τρεχουσα)$/;
  const FILL = /(?<![\p{L}\p{N}])(?:the|my|on|for|in|of|to|at|this|that|please|working|ones?|στο|στη|στην|στα|στον|στισ|για|το|τη|την|τα|τον|τισ|του|τησ|των|σε)(?![\p{L}\p{N}])/gu;
  // the exercises in this workout that a few words name → [xi]; '' / "it" → the current one (or the only one still open)
  function inWk(q, act){
    const open = act.exercises.map((x, i) => [x, i]).filter(([x]) => !x.ended);
    q = norm(q).replace(FILL, ' ').replace(/\s+/g, ' ').trim();
    if(!q || SELF.test(q)){ if(act.cur != null && act.exercises[act.cur] && !act.exercises[act.cur].ended) return [act.cur]; return open.length === 1 ? [open[0][1]] : open.map(([, i]) => i); }
    const names = x => { const e = exById(x.exId); return [e.en, e.el, ...(e.al || [])].filter(Boolean).map(n => norm(n)); };
    let hit = open.filter(([x]) => names(x).includes(q));
    if(!hit.length) hit = open.filter(([x]) => names(x).some(n => (q.length >= 3 && n.includes(q)) || (n.length >= 4 && q.includes(n))));
    if(!hit.length){ const ws = q.split(' ').filter(w => w.length >= 3), st = w => w.slice(0, Math.max(3, w.length - 2));
      const sc = open.map(([x, i]) => [i, ws.filter(w => names(x).some(n => n.split(/[^\p{L}\p{N}]+/u).some(y => y.startsWith(st(w)) || w.startsWith(st(y))))).length]);
      hit = ws.length ? sc.filter(z => z[1] === ws.length).map(([i]) => [act.exercises[i], i]) : []; }   // every word must fit ("leg press" is not Bench Press)
    return hit.map(([, i]) => i);
  }
  const named = (act, xi) => exById(act.exercises[xi].exId).en;
  // → null (not an instruction the phone can read: the AI answers) | { raw } (a change, checked by proposal()) | { ask: 'which', xs, raw } | { error, q? }
  function command(txt, act){
    if(!act || !Array.isArray(act.exercises) || !directive(txt)) return null;
    const s = clean(txt);
    const out = (type, q, extra) => { const xs = inWk(q, act); if(!xs.length) return q && !SELF.test(norm(q)) ? { error: 'none', q } : { error: 'none' };
      const raw = { type, ...extra }; if(xs.length > 1) return { ask: 'which', xs, raw }; return { raw: { ...raw, exercise: named(act, xs[0]) } }; };
    const rest = (re) => s.replace(re, ' ').trim().replace(VERB, ' ').replace(/(?<![\p{L}\p{N}])(?:reps?|repetitions?|rep range|range|sets?|working sets?|weight|kg|kilos?|κιλα|επαναληψεισ?|σετ|βαροσ|to|into|σε|με)(?![\p{L}\p{N}])/gu, ' ').replace(/\s+/g, ' ').trim();
    // reps: "8-12 reps", "6 to 8 reps", "10 reps"
    let m = s.match(/(\d{1,3})(?:\s*(?:-|–|to|εωσ|με|ωσ)\s*(\d{1,3}))?\s*(?:reps?|repetitions?|επαναληψεισ?|επαν)(?![\p{L}\p{N}])/u) || s.match(/(?:reps?|rep range|επαναληψεισ?)\s+(?:to|at|σε|στισ)?\s*(\d{1,3})(?:\s*(?:-|–|to|εωσ|με)\s*(\d{1,3}))?(?![\p{L}\p{N}])/u);
    if(m){ const lo = +m[1], hi = m[2] != null ? +m[2] : null;
      if(lo < 1 || lo > 50 || (hi != null && (hi > 50 || hi <= lo || hi - lo > 20))) return { error: 'reps' };
      return out(hi != null ? 'range' : 'reps', rest(new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))), hi != null ? { reps: `${lo}-${hi}` } : { r: lo }); }
    // sets: "4 sets", "one more set", "add a set", "drop a set"
    m = s.match(/(?:^|\s)(\d{1,2}|one|two|three|four|five|six|ενα|μια|δυο|τρια|τεσσερα|πεντε|εξι)\s+(?:working\s+)?(?:sets?|σετ)(?![\p{L}\p{N}])/u);
    const more = /(?:one more|another|an extra|add (?:a|one|another)|ακομα (?:ενα|μια)|αλλο ενα|βαλε (?:ακομα )?ενα|προσθεσε (?:ακομα )?ενα)\s+(?:sets?|σετ)(?![\p{L}\p{N}])/u.test(s);
    const less = /(?:one less|one fewer|(?:remove|drop|cut|take off|delete) (?:a|one|the last)|(?:βγαλε|αφαιρεσε) (?:ενα|το τελευταιο))\s+(?:sets?|σετ)(?![\p{L}\p{N}])/u.test(s);
    if(more || less || (m && !/(?:\d+\s*(?:kg|κιλα))/.test(s))){
      const q = rest(/(?:\d{1,2}|one more|one less|one fewer|one|two|three|four|five|six|another|an extra|a|the last|ακομα|αλλο|ενα|μια|δυο|τρια|τεσσερα|πεντε|εξι)\s+(?:working\s+)?(?:sets?|σετ)/u).replace(/(?<![\p{L}\p{N}])(?:add|remove|drop|cut|take off|delete|ακομα|αλλο|βαλε|βγαλε|αφαιρεσε|προσθεσε)(?![\p{L}\p{N}])/gu, ' ').trim();
      const r0 = out('sets', q, {}); if(!r0.raw && !r0.ask) return r0;
      const xs = r0.raw ? [inWk(q, act)[0]] : r0.xs, nOf = xi => { const have = act.exercises[xi].sets.filter(isMainSet).length; return more ? have + 1 : less ? have - 1 : NUMW[m[1]] || +m[1]; };
      const n = nOf(xs[0]), done = act.exercises[xs[0]].sets.filter(z => z.done && isMainSet(z)).length;
      if(!(n >= 1 && n <= 10)) return { error: 'sets' };
      if(r0.raw && n < done) return { error: 'setsDone', n: done };
      if(r0.ask) return { ask: 'which', xs, raw: { type: 'sets', delta: more ? 1 : less ? -1 : 0, n: more || less ? null : n } };
      return { raw: { ...r0.raw, n } }; }
    // weight: "100 kg", "put 62.5kg on bench"
    m = s.match(/(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:kg|kilos?|κιλα)(?![\p{L}\p{N}])/u);
    if(m){ const w = +m[1].replace(',', '.'); if(!(w >= 0 && w <= 500) || Math.round(w * 4) !== w * 4) return { error: 'weight' };
      return out('weight', rest(new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))), { w }); }
    // swap: "swap A for B", "replace A with B", "do B instead of A", "instead of A do B", "swap it for B"
    let a = null, b = null;
    m = s.match(/^(?:swap|switch|replace|sub(?:stitute)?|change|αλλαξε|αντικατεστησε)\s+(?:out\s+)?(.*?)\s*(?:for|with|to|into|με|σε)\s+(.+)$/u);
    if(m){ a = m[1]; b = m[2]; }
    if(!m && (m = s.match(/^(?:do|use|βαλε|κανε)\s+(.+?)\s+(?:instead of|instead|αντι για|αντι)\s+(.+)$/u))){ b = m[1]; a = m[2]; }
    if(!m && (m = s.match(/^(?:instead of|αντι για)\s+(.+?)\s*,?\s+(?:do|use|βαλε|κανε)\s+(.+)$/u))){ a = m[1]; b = m[2]; }
    if(b != null){ b = b.replace(/^(?:a|an|the|some|το|τη|την|τα|τον|ενα|μια)\s+/, '').replace(/\s+(?:instead|please|αντι)$/, '').trim(); if(/\d/.test(b)) return null;
      const to = findEx(b); if(!to) return { error: 'unknown', q: b };
      return out('swap', a || '', { to: to.en }); }
    // add: "add face pulls", "add a lateral raise at the end"
    m = s.match(/^(?:add|προσθεσε|βαλε)\s+(?:a\s+|an\s+|some\s+|ενα\s+|μια\s+|και\s+)?(.+?)(?:\s+(?:to|in|at the end of|at the end|στην|στο|στο τελοσ)(?:\s+(?:the|my|this|τη|την))?(?:\s+(?:workout|session|προπονηση))?)?$/u);
    if(m && !/\d/.test(m[1]) && !/^(?:workout|session|προπονηση)$/.test(m[1])){ const to = findEx(m[1]); if(!to) return { error: 'unknown', q: m[1] };
      if(act.exercises.some(x => x.exId === to.id && !x.ended)) return { error: 'have', q: to.en };
      return { raw: { type: 'add', to: to.en } }; }
    return null;
  }

  // one line describing the op (for the card): english-free, built from strings
  function describe(op, act){
    const x = op.xi != null && act ? act.exercises[op.xi] : null, cur = k => { const z = x && x.sets.find(s => !s.done && s.type !== 'W' && !s.drop); return z && z[k] !== '' ? z[k] : null; };
    if(op.type === 'weight'){ const c = cur('w'); return c != null ? t('gciOpW', { a: fmtW(+c), b: fmtW(op.w) }) : t('gciOpW0', { b: fmtW(op.w) }); }
    if(op.type === 'reps'){ const c = cur('r'); return c != null ? t('gciOpR', { a: c, b: op.r }) : t('gciOpR0', { b: op.r }); }
    if(op.type === 'range') return t('gciOpRange', { a: x ? x.reps || '–' : '–', b: op.reps });
    if(op.type === 'sets') return t('gciOpS', { a: x ? x.sets.filter(isMainSet).length : '–', b: op.n });
    if(op.type === 'swap') return t(op.none ? 'gciOpAfter' : op.after ? 'gciOpRest' : 'gciOpSwap', { n: exName(op.to), a: x ? x.sets.filter(z => z.done && isMainSet(z)).length : 0 });
    return t('gciOpAdd', { n: exName(op.exId) });
  }

  // ---------------------------------------------------------------- recovery: the one door (RECOVERY+ when it exists, else today's estimate)
  // → { src: 'recovery+' | 'estimate' | 'none', stale, groups: [{ group, state: 'recovering' | 'ready' | 'unknown', hoursLeft }], readiness: { level, note } }
  // RECOVERY+ contract expected (docs/architecture/contracts.md): RecoveryPlus.snapshot() → { v: 1, at, groups: { g: { state, hoursLeft, conf } }, readiness: { level, conf, why } }
  function recovery(){
    try{
      if(typeof RecoveryPlus !== 'undefined' && RecoveryPlus && typeof RecoveryPlus.snapshot === 'function'){
        const s = RecoveryPlus.snapshot();
        // the shared contract: recovery.v1 (or the older { v: 1, groups } subset); snapshotId says which version this coach answer was built on
        if(s && (s.version === 'recovery.v1' || s.v === 1) && s.groups && typeof s.groups === 'object'){
          const stale = !(s.at > 0) || Date.now() - s.at > 6 * 36e5;
          const gl = Object.entries(s.groups).map(([group, v]) => ({ group, state: v && ['recovering', 'ready'].includes(v.state) ? v.state : 'unknown', hoursLeft: v && isFinite(v.hoursLeft) ? Math.round(v.hoursLeft) : null, low: v && v.conf === 'low' }));
          const rd = s.readiness && ['normal', 'reduced', 'low'].includes(s.readiness.level) ? { level: s.readiness.level, note: String(s.readiness.why || '').slice(0, 120) } : { level: 'unknown' };
          // Patch 37: per-head states (rear delts apart from the shoulders), and what RECOVERY+ says about sleep and food (when it has them)
          const heads = {}; Object.entries(s.muscleHeads && typeof s.muscleHeads === 'object' ? s.muscleHeads : {}).forEach(([h, v]) => { if(v) heads[h] = { state: ['recovering', 'ready', 'unknown'].includes(v.state) ? v.state : v.state === 'unknown' ? 'unknown' : v.state ? 'recovering' : 'unknown', conf: ['low', 'moderate', 'high'].includes(v.confidence) ? v.confidence : null }; });
          const sp = s.support || {}, sleep = sp.sleep && sp.sleep.observedNights ? { status: String(sp.sleep.status || 'unknown'), nights: sp.sleep.observedNights } : null,
            food = sp.nutrition && sp.nutrition.eligibleCompletedDays ? { status: String(sp.nutrition.status || 'unknown'), days: sp.nutrition.eligibleCompletedDays } : null;
          return { src: 'recovery+', stale, groups: gl, heads, sleep, food, fresh: s.dataFreshness || null, readiness: rd, id: s.snapshotId || null, next: s.nextWorkout || null };
        }
      }
    }catch(e){ console.warn('recovery+', e); }
    const f = typeof recMapNow === 'function' ? recMapNow : null; if(!f) return { src: 'none', stale: false, groups: [], readiness: { level: 'unknown' } };
    const m = f() || {};
    // legacy fallback (only when RECOVERY+ is not loaded): the old map; 'unk' stays unknown
    return { src: 'estimate', stale: false, groups: Object.entries(m).map(([group, v]) => ({ group, state: !v || v.st === 'unk' ? 'unknown' : v.st !== 'ok' ? 'recovering' : 'ready', hoursLeft: v && v.h > 0 ? Math.round(v.h) : 0 })),
      readiness: { level: 'unknown' } };
  }

  // ---------------------------------------------------------------- what the message is about (word rules, EN + GR; no AI)
  const INTENTS = [
    ['debrief', /how did (my|the|today|it)|last (workout|session)|\breview\b|debrief|πώς πήγε|τελευταία προπόνηση|σημερινή προπόνηση/i],
    ['workout', /\b(workout|routine|program+e?|split|plan|build|create|make me|suggest a|improve|session for)\b|πρόγραμμα|φτιάξε|πρότεινε|βελτίωσε|προπόνηση για/i],
    ['next', /\bnext\b|what now|after this|what should i do|επόμεν|τι να κάνω (τώρα|μετά)/i],
    ['progress', /increase|heavier|\bweight|\bkg\b|kilo|progress|stronger|weaker|plateau|stuck|\breps?\b|another set|one more set|αύξ|βάρος|κιλά|δυνατ|αδύναμ|κόλλησ|επαναλήψ|σετ ακόμα|άλλο σετ/i],
    ['volume', /\bsets?\b|volume|too much|enough|frequency|σετ|όγκο|πολύ|αρκετ|συχνότητα/i],
    ['recovery', /sore|recover|rest day|tired|fatigue|sleep|pain|hurt|cooked|fried|toast(ed)?\b|wrecked|smoked|destroyed|gassed|burn(ing|s)?\b|exhausted|doms\b|pump(ed)?\b|nuked|blown|torched|fatigued|tight\b|stiff|achy|aching|tweak(ed)?|strain(ed)?|niggle|deload|overtrain|burnt? ?out|no energy|feel (weak|flat|off|heavy)|πιασ|πόνο|πονάει|κουρασ|ξεκούρ|αποκατάσταση|ύπνο|ψήθηκ|κάηκ|καίνε|καίει|διαλύθηκ|ξεθεώθηκ|ψόφησ|τελείωσα|πέθανα|σκοτώθηκ|πιάσιμο|φούσκωμα|τράβηγμα|μουδιά/i],
    ['technique', /form|technique|how (do|to)|cue|grip|stance|τεχνική|πώς κάνω|λαβή|στάση/i],
  ];
  function intentOf(text){ const s = String(text || ''); for(const [k, re] of INTENTS) if(re.test(s)) return k; return 'chat'; }
  // exercises the message names (from what the athlete actually does first, then the whole library by name / alias); at most 3
  function mentioned(text){
    const q = ' ' + norm(text) + ' '; if(q.trim().length < 3) return [];
    const own = new Set(), add = id => { if(id && lift(id)) own.add(id); };
    if(typeof active !== 'undefined' && active) active.exercises.forEach(x => add(x.exId));
    (typeof sessions !== 'undefined' ? sessions : []).slice(-30).forEach(s => (s.exercises || []).forEach(x => add(x.exId)));
    (typeof tpls !== 'undefined' && tpls ? tpls : []).forEach(tp => (tp.exercises || []).forEach(x => add(x.exId)));
    const words = x => [x.en, x.el, ...(x.al || [])].filter(Boolean).map(norm).filter(w => w.length >= 3);
    const hit = (ids, lim) => { const out = []; for(const id of ids){ const x = exById(id); const ws = words(x);
      const best = Math.max(0, ...ws.map(w => q.includes(' ' + w + ' ') || q.includes(' ' + w + 's ') ? w.length : 0));
      if(best) out.push([id, best]); } return out.sort((a, b) => b[1] - a[1]).slice(0, lim).map(z => z[0]); };
    let r = hit([...own], 3);
    if(!r.length){ const short = { bench: 'bench', squat: 'squat', deadlift: 'deadlift', ohp: 'ohp', 'πάγκο': 'bench', 'καθίσματα': 'squat', 'άρσεις θανάτου': 'deadlift' };
      Object.entries(short).forEach(([w, id]) => { if(q.includes(' ' + norm(w)) && exById(id) && !r.includes(id)) r.push(id); });
      if(!r.length) r = hit(EX().filter(x => !isCardio(x.id) && !x.custom).map(x => x.id), 2); }
    return [...new Set(r)].slice(0, 3);
  }

  // ---------------------------------------------------------------- Patch 37 (#23): the body part a message is about (EN + GR word rules; no AI)
  // Order matters: a matched phrase is taken out, so "back shoulders" is the rear delts and not also "back".
  const MUS = [
    [/rear (delt|shoulder)s?|back (of (my|the) )?(delts?|shoulders?)|posterior delts?|πίσω ώμ\S*|οπίσθι\S* (δελτ|ώμ)\S*/g, ['delt_rear']],
    [/side delts?|lateral delts?|πλάγι\S* (δελτ|ώμ)\S*/g, ['delt_side']], [/front delts?|front (of (my|the) )?shoulders?|μπροστιν\S* ώμ\S*|πρόσθι\S* δελτ\S*/g, ['delt_front']],
    [/lower back|μέση\b|οσφυ\S*/g, ['lower_back']], [/upper back|πάνω πλάτη/g, ['upper_back']], [/\btraps?\b|τραπεζ\S*/g, ['traps']], [/\blats?\b|\bwings\b|πλατύ\S*|φτερά/g, ['lats']],
    [/shoulders?|delts?|boulders?|caps\b|ώμ\S*|δελτοειδ\S*/g, ['delt_front', 'delt_side', 'delt_rear']], [/\bback\b|πλάτη/g, ['lats', 'upper_back', 'traps']],
    [/chest|pecs?\b|πεκς|στήθ\S*/g, ['chest_upper', 'chest_mid', 'chest_lower']], [/biceps?|bis\b|δικέφαλ\S*/g, ['biceps']], [/triceps?|tris\b|τρικέφαλ\S*/g, ['triceps']],
    [/forearms?|\bgrip\b|\bwrists?\b|πήχ\S*|καρπ\S*/g, ['forearms']], [/\babs\b|\bcore\b|obliques?|six ?pack|κοιλιακ\S*|φέτες/g, ['abs', 'obliques']], [/hamstrings?|hammies|οπίσθιοι μηρ\S*/g, ['hamstrings']],
    [/quads?\b|thighs?|τετρακέφαλ\S*|μηρ\S*/g, ['quads']], [/glutes?|butt\b|booty|γλουτ\S*|κώλο\S*/g, ['glutes']], [/calf|calves|γάμπ\S*/g, ['calves']] ];
  function muscles(text){ let q = ' ' + String(text || '').toLowerCase() + ' '; const out = [];
    MUS.forEach(([re, hs]) => { re.lastIndex = 0; if(re.test(q)){ hs.forEach(h => { if(HEADS[h] && !out.includes(h)) out.push(h); }); q = q.replace(re, ' '); } re.lastIndex = 0; });
    return out.slice(0, 6); }
  const HN = h => (HEADS[h] && HEADS[h][0]) || h;
  // one exercise's share of a head (library %), and the movement it is (so the AI can talk about pulling vs pressing overlap)
  const share = (id, h) => { const e = exById(id); return e && e.mu && e.mu[h] ? e.mu[h] : 0; };
  const MOVE = { press_h: 'horizontal press (push)', press_v: 'overhead press (push)', fly: 'fly', row: 'row (pull)', pulldown: 'pulldown / pull-up (pull)', pullover: 'pullover (pull)', shrug: 'shrug (pull)',
    raise: 'raise', curl: 'curl', ext: 'extension', squat: 'squat', hinge: 'hinge', lunge: 'lunge', pushup: 'push-up (push)', dip: 'dip (push)', hang: 'hang', carry: 'carry' };
  const moveOf = id => { const p = exById(id).p; return MOVE[p] || (p ? String(p).replace(/_/g, ' ') : 'other'); };
  // spots(text) → [{ start, end, id }]: exercise names written in a coach's reply, so each can open its window (owner, 1 Jan 2027). Names of two words or
  // more from the library, hyphens and a plural s ignored; what they have logged also by its short name ("preacher curl" = their EZ bar preacher
  // curl) and by one word ("squat", never the "squat rack"). Each exercise once, the longest name wins. Names only: nothing is guessed from it.
  let SP = { k: '' }; const spW = w => { const x = norm(w); return x.length > 3 && /[^s]s$/.test(x) ? x.slice(0, -1) : x; }, spT = s => String(s || '').match(/[\p{L}\p{N}]+/gu) || [];
  const SP_EQ = /^(ez|bar|barbell|dumbbell|cable|machine|smith|kettlebell|band|plate|loaded|seated|standing|lever)$/;
  function spotMap(){ const S = typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions : [], L = EX(), k = [S.length, L.length].join('|'); if(SP.k === k) return SP;
    const all = new Map(), own = new Map(), mine = new Set(S.flatMap(s => (s && s.exercises || []).map(x => x && x.exId)));
    const put = (M, ws, id) => { const p = ws.join(' '); if(!p) return; if(!M.has(p)) M.set(p, id); else if(M.get(p) !== id) M.set(p, null); };   // two exercises with one name: neither
    L.forEach(x => { if(!x || isCardio(x.id)) return; const nms = [x.en, x.el].map(n => spT(n).map(spW)).filter(w => w.length);
      nms.forEach(w => { if(w.length > 1) all.set(w.join(' '), x.id); }); (x.al || []).map(n => spT(n).map(spW)).filter(w => w.length > 1).forEach(w => { if(!all.has(w.join(' '))) all.set(w.join(' '), x.id); });
      if(mine.has(x.id)) nms.forEach(w => { put(own, w, x.id); let s = w.slice(); while(s.length > 2 && SP_EQ.test(s[0])) s = s.slice(1); if(s.length !== w.length) put(own, s, x.id); }); });
    return SP = { k, all, own }; }
  function spots(text){ const s = String(text || ''), W = [...s.matchAll(/[\p{L}\p{N}]+/gu)].map(m => ({ a: m.index, b: m.index + m[0].length, w: spW(m[0]) })), M = spotMap(), out = [], had = new Set();
    for(let i = 0; i < W.length; i++) for(let n = Math.min(7, W.length - i); n > 0; n--){ if(n > 1 && /[.!?;:,\n]/.test(s.slice(W[i].a, W[i + n - 1].b))) continue;
      const p = W.slice(i, i + n).map(x => x.w).join(' '), id = n > 1 ? M.own.get(p) || M.all.get(p) : M.own.get(p); if(!id) continue;
      if(n === 1 && W[i + 1] && /^(rack|bar|day|pattern|movement|stand|στάση)$/.test(W[i + 1].w)) break;
      if(!had.has(id)){ had.add(id); out.push({ start: W[i].a, end: W[i + n - 1].b, id }); } i += n - 1; break; }
    return out; }
  // facts about the muscles in question: this session (done apart from planned), the last 7 days, RECOVERY+, food today/yesterday, and what is unknown
  function bodyPack(hs, mode){
    const out = [`The athlete asks about: ${hs.map(HN).join(', ')}.`], unknown = [];
    const act = mode === 'live' && typeof active !== 'undefined' && active ? active : null;
    if(act){ const done = [], todo = [], hit0 = hitsFrom([act]), eff = Math.max(0, ...hs.map(h => hit0[h] || 0));
      act.exercises.forEach(x => { const sh = Math.max(0, ...hs.map(h => share(x.exId, h))); if(!sh || isCardio(x.exId)) return;
        const d = (x.sets || []).filter(z => z.done && isMainSet(z)).length, p = (x.sets || []).filter(z => !z.done && isMainSet(z) && !x.ended).length;
        if(d){ done.push(`${nm(x.exId)} (${moveOf(x.exId)}): ${d} sets done, works it about ${sh}%`); }
        if(p) todo.push(`${nm(x.exId)} ${p} sets`); });
      out.push(done.length ? `This workout, COMPLETED sets that train it: ${done.join('; ')}. About ${Math.round(eff * 10) / 10} hard sets' worth for it so far.` : 'This workout: no completed sets that train it yet.');
      if(todo.length) out.push(`Still PLANNED in this workout (not done; do not count them): ${todo.join('; ')}.`); }
    // the last 7 days of finished workouts (fractional: a row counts partly for the rear delts), and when it was last trained before today
    const fin = (typeof sessions !== 'undefined' ? sessions : []).filter(s => s && s.start && s.exercises && (!act || s.id !== act.id));
    const wk = fin.filter(s => ago(s.start) <= 7), hit = wk.length ? hitsFrom(wk, false) : {};
    const sets7 = Math.round(hs.reduce((a, h) => Math.max(a, hit[h] || 0), 0) * 10) / 10;
    const lastS = fin.filter(s => s.exercises.some(x => hs.some(h => share(x.exId, h) >= 20) && (x.sets || []).some(z => z.done && isMainSet(z)))).sort((a, b) => String(b.start).localeCompare(String(a.start)))[0];
    out.push(`Finished workouts, last 7 days: about ${sets7} hard sets for it (secondary work counted partly).${lastS ? ` Last trained before now: ${lastS.date} (${(n => n === 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago')(typeof daysUntil === 'function' ? Math.max(0, -daysUntil(lastS.date)) : Math.max(0, Math.round(ago(lastS.start))))}) with ${lastS.exercises.filter(x => hs.some(h => share(x.exId, h) >= 20)).map(x => nm(x.exId)).join(', ')}.` : ' Not trained in any recorded workout before this one.'}`);
    // RECOVERY+ (the authority): the heads themselves when it has them, else their group
    const r = recovery();
    if(r.src === 'none') { out.push('Recovery: no RECOVERY+ data.'); unknown.push('recovery status'); }
    else { const rows = hs.map(h => { const v = r.heads && r.heads[h], g = r.groups.find(x => x.group === groupOf(h));
        if(v) return `${HN(h)} ${v.state}${v.conf ? ` (confidence ${v.conf})` : ''}`;
        return g ? `${HN(h)}: only the ${g.group} group is known, ${g.state}${g.hoursLeft ? ` ~${g.hoursLeft} h` : ''}` : `${HN(h)} unknown`; });
      out.push(`Recovery (${r.src === 'recovery+' ? 'RECOVERY+' : 'app estimate from logged sets'}${r.stale || r.fresh === 'stale' ? ', may be out of date' : ''}; finished workouts only, not this one): ${rows.join('; ')}.`);
      if(r.stale || r.fresh === 'stale') unknown.push('whether the recovery reading is current');
      if(rows.some(x => /unknown/.test(x))) unknown.push('recovery of some of these muscles'); }
    if(r.sleep) out.push(`Sleep (RECOVERY+, ${r.sleep.nights} nights logged): ${r.sleep.status}.`); else unknown.push('sleep (no sleep data)');
    // food: today and yesterday as logged; unlogged food is unknown, never a deficit
    try{ if(typeof dayLog !== 'undefined' && typeof dayTotals === 'function'){ const d = todayKey(), y = new Date(Date.now() - 864e5).toLocaleDateString('en-CA'), tg = typeof targetFor === 'function' ? targetFor(d) : null;
      const day = (k, lab) => { const n = (dayLog[k] || []).length; if(!n) return `${lab}: nothing logged (unknown, not zero)`; const x = dayTotals(k), last = (dayLog[k] || []).map(e => e && e.time).filter(Boolean).sort().pop();
        return `${lab}: ${n} entries${last ? `, last at ${last}` : ''}, ${Math.round(x.kcal)} kcal, protein ${Math.round(x.p)} g, carbs ${Math.round(x.c)} g`; };
      const n = (dayLog[d] || []).length, tot = n ? dayTotals(d) : null, thin = !n || n <= 2 || (tg && tg.k && tot.kcal < tg.k * .4);
      out.push(`Food as logged — ${day(d, 'today')}; ${day(y, 'yesterday')}${tg ? `. Targets: ${tg.k} kcal, protein ${tg.p} g` : ''}.${thin ? ' Today\'s log looks incomplete: do not conclude they under-ate.' : ''}`);
      if(thin) unknown.push('how much they really ate today'); } }catch(e){}
    unknown.push('whether it feels like a pump / burn, soreness or pain', 'any training or activity outside the app');
    out.push(`Not known from the app: ${[...new Set(unknown)].join('; ')}.`);
    out.push('How to answer this one: explain it from the facts above in plain words, like a coach who looked at their log (e.g. which of today\'s exercises hit it, pulling and pressing overlap, recent volume, recovery, food). Keep what the records show apart from what you think is likely, and say so ("from your log…", "my guess is…"). Planned sets are not done. If the answer depends on something unknown, ask ONE short follow-up question at the end. If they mention pain that is sharp, in a joint, or with clicking, numbness or swelling: tell them to stop that movement, ask where and what it feels like, and suggest a physio or doctor if it stays; never diagnose. Do not change their workout; offer a change only if they ask.');
    return out.join('\n');
  }

  // ---------------------------------------------------------------- compact context packets (plain text for the prompt)
  const line = (x) => `${x.date} ${x.sets.map(z => `${+z.w}x${z.r}${z.rir != null ? '@' + z.rir + 'RIR' : ''}${z.f ? 'F' : ''}`).join(' ')}${x.light ? ' (a light session, not their level)' : ''}`;
  const ACT_TXT = { start: 'no history: start conservatively', comeback: 'returning after a break: rebuild below the old weight', increase: 'ready for a small weight increase',
    consolidate: 'same weight, get more sets to the top of the range', reps: 'same weight, add a rep', repeat: 'one off day: repeat the best recent weight',
    hold: 'two weaker sessions: hold the weight, keep reps clean', light: 'their Light Week: easy on purpose, do not push', lighten: 'reps below the range twice: a slightly lighter weight', harder: 'bodyweight top of range: add load or a harder version', convert: 'another rep range than last time: the weight for these reps from the same strength', tired: 'the muscles are already tired at this point of the workout: a slightly lighter set' };
  function focusPack(ids){
    return ids.map(id => { const x = exById(id), act = typeof active !== 'undefined' && active ? active.exercises.find(z => z.exId === id) : null;
      const reps = (act && act.reps) || rangeOf(id);
      const h = hist(id, typeof active !== 'undefined' && active ? active.id : null), p = progression(id, reps), ev = p && p.ev;
      const evTxt = !h.length ? 'none' : `${ev.level} (${h.length} sessions logged${ev.onBreak ? `, ${ev.since} days since last` : ''}${ev.trend ? `, trend ${ev.trend}` : ''}${ev.effort ? '' : ', effort/RIR not logged'})`;
      const rec = p ? `${ACT_TXT[p.act] || p.act}${p.w ? `: ${+p.w} kg x ${p.r}` : ''}; recommend ${p.strength === 'firm' ? 'plainly' : p.strength === 'suggest' ? 'as a suggestion' : 'tentatively'}` : '';
      return `- ${nm(id)} (${x.e}, target ${reps} reps). Recorded: ${h.length ? h.slice(-4).map(line).join(' | ') : 'nothing yet'}. Evidence: ${evTxt}. App's progression read: ${rec}.${p && p.why ? ' Facts: ' + p.why.join('; ') + '.' : ''}`; }).join('\n');
  }
  function athletePack(){
    const s = typeof gymStyle === 'function' ? gymStyle() : { k: 'mid' };
    return `Athlete (everything else about them is in the shared fact sheet): style ${s.k}${typeof gymReps === 'function' && gymReps() ? `, chosen rep range ${gymReps()}` : ''}.`;
  }
  // Coaches 3.0 C11: equipment learned from what they log — saved workouts + the last 180 days (and at least the last 20 workouts): the
  // types they use, and for machines the exact machines (one machine logged does not mean the gym has every machine). Not Right on
  // About You (key 'equip') = no filter (every exercise).
  function equipUsed(){ const S = typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions : [], from = new Date(Date.now() - 180 * 864e5).toLocaleDateString('en-CA');
    const types = new Set(), machines = new Set();
    [...(typeof tpls !== 'undefined' && tpls ? tpls : []).flatMap(tp => tp.exercises || []), ...S.filter((s, i) => s && ((s.date || '') >= from || i >= S.length - 20)).flatMap(s => s.exercises || [])]
      .forEach(x => { const r = x && x.exId ? exById(x.exId) : null; if(!r || !r.e) return; types.add(r.e); if(r.e === 'machine') machines.add(r.id); });
    return { types, machines }; }
  const equipOff = () => { try{ return typeof CoachThinks !== 'undefined' && CoachThinks.off().includes('equip'); }catch(e){ return false; } };
  function equipment(){ const u = equipUsed(); return { types: [...u.types], machines: [...u.machines] }; }
  function equipPack(){ return equipOff() ? [] : [...equipUsed().types]; }
  function machinePack(){ if(equipOff()) return ''; const m = [...equipUsed().machines]; if(!m.length) return '';
    return ` Machines: only the ones they have used (${m.slice(0, 12).map(id => { const r = exById(id); return r && r.en || id; }).join(', ')}); ask before suggesting another machine.`; }
  function historyPack(n, skip){ return (typeof sessions !== 'undefined' ? sessions : []).slice().sort((a, b) => String(b.start).localeCompare(String(a.start))).slice(skip || 0, n).map(s =>
    `- ${s.date} ${s.name || s.type || ''}: ${(s.exercises || []).map(x => { const d = (x.sets || []).filter(z => z.done && isMainSet(z)); if(!d.length) return null; if(isCardio(x.exId)) return nm(x.exId);
      const top = d.filter(z => z.w !== '' && +z.r > 0).sort((a, b) => +b.w - +a.w || +b.r - +a.r)[0]; return `${nm(x.exId)} ${d.length}x${top ? ` top ${+top.w}x${top.r}` : ''}`; }).filter(Boolean).join(', ')}`).join('\n') || '- none yet'; }
  function savedPack(){ return (typeof tpls !== 'undefined' && tpls ? tpls : []).map(tp => `- "${tp.name}" (${tp.type}): ${tp.exercises.map(e => `${nm(e.exId)} ${e.sets}x${e.reps}${realTx(e)}`).join(', ')}`).join('\n') || '- none yet'; }
  // what they really do on an exercise (AthleteState.lifts(): the middle of their last 12 weeks), said only when it differs from the plan
  function realTx(e){ let v = null; try{ v = typeof AthleteState !== 'undefined' && AthleteState.lifts ? AthleteState.lifts()[e.exId] : null; }catch(x){} if(!v || !v.reps) return '';
    const m = String(e.reps || '').match(/\d+/g) || [], lo = +m[0], hi = +(m[1] || m[0]); return v.reps < lo || v.reps > hi || (v.sets && v.sets !== +e.sets) ? ` (really ${v.sets || e.sets}x about ${v.reps})` : ''; }
  // owner, 1 Jan 2027 ("do you have a preacher bench?" to someone who logs preacher curls): what they train with is proof of what they have
  function knownPack(){ if(equipOff()) return ''; const from = new Date(Date.now() - 180 * 864e5).toLocaleDateString('en-CA'), n = {};
    (typeof sessions !== 'undefined' ? sessions : []).forEach(s => { if((s.date || '') >= from) (s.exercises || []).forEach(x => { if(lift(x.exId)) n[x.exId] = (n[x.exId] || 0) + 1; }); });
    const l = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([id]) => nm(id));
    return l.length ? `Done in the last 6 months (so they HAVE the bench, rack, bar or machine for these: never ask): ${l.join(', ')}.` : ''; }
  function progressingPack(){ const ids = [...new Set((typeof sessions !== 'undefined' ? sessions : []).slice(-12).flatMap(s => (s.exercises || []).map(x => x.exId)))].filter(lift);
    const up = [], down = []; ids.forEach(id => { const e = evidence(id); if(e.level === 'none' || e.onBreak) return; if(e.trend === 'up') up.push(nm(id)); else if(e.trend === 'down' && e.compN >= 3) down.push(nm(id)); });
    return (up.length ? `Progressing well (keep these): ${up.join(', ')}. ` : '') + (down.length ? `Slipping lately: ${down.join(', ')}.` : ''); }
  function livePack(){ const L = live(); if(!L) return 'No workout running.';
    return `Workout running now: "${L.name}"${L.mins != null ? `, ${L.mins} min in` : ''}. In order:\n` + L.xs.map(x => `${x.i + 1}. ${nm(x.exId)}${x.i === L.cur ? ' [current]' : ''}${x.ended ? ' [finished]' : ''}: ${x.cardio ? `${x.done} done` : `${x.done}/${x.planned} sets${x.sets && x.sets.length ? ' ' + x.sets.map(z => `${z.w}x${z.r}${z.rir != null ? '@' + z.rir + 'RIR' : ''}`).join(' ') : ''}${x.reps ? `, target ${x.reps}` : ''}${x.last ? `; last time ${line(x.last)}` : '; first time'}${x.flags.length ? `; notes: ${x.flags.map(f => f.startsWith('sharp') ? 'big rep drop between sets at the same weight' : f === 'ahead' ? 'ahead of last time' : 'well below last time on the first set').join(', ')}` : ''}${x.drop != null && !x.flags.some(f => f.startsWith('sharp')) ? `; rep loss between sets ${Math.round(x.drop * 100)}% (normal fatigue)` : ''}`}`).join('\n')
      + `\nWorked so far this session (hard sets): ${Object.entries(L.groups).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ') || 'nothing yet'}.`; }
  // the rating against the results (see EFFORT_CHECK) → { code, e, pct?, prev? } or null (not rated, nothing comparable, or no disagreement)
  function effortCheck(ses){ const e = efOf(ses), LS = light(); if(!e || !ses || LS.has(ses.id) || !Array.isArray(ses.exercises)) return null; const C = EFFORT_CHECK;
    const all = (typeof sessions !== 'undefined' ? sessions : []).filter(s => s && s.id !== ses.id && !LS.has(s.id) && Array.isArray(s.exercises) && String(s.start) < String(ses.start));
    const prev = all.filter(s => ses.tplId ? s.tplId === ses.tplId : (s.name || '') === (ses.name || '') && !!ses.name).pop(); if(!prev) return null;
    const pct = +prev.vol > 0 && isFinite(+ses.vol) ? Math.round((+ses.vol - +prev.vol) / +prev.vol * 100) : null;
    let up = 0, down = 0; ses.exercises.filter(x => x && lift(x.exId)).forEach(x => { const h = hist(x.exId), cur = h.find(z => z.id === ses.id), pv = h.filter(z => z.id === prev.id)[0]; if(!cur || !pv || !pv.e1) return;
      const d = (cur.e1 / pv.e1 - 1) * 100; if(d >= C.liftPct) up++; else if(d <= -C.liftPct) down++; });
    const wPR = (ses.prs || []).some(p => p.kind === 'w'), pe = efOf(prev);
    if(e >= C.hard && ((pct != null && pct <= C.volDown) || (down >= 2 && down > up))) return { code: 'hard_down', e, pct, down, prev: prev.id };
    if(e <= C.easy && ((pct != null && pct >= C.volUp) || wPR || (up >= 2 && up > down))) return { code: 'easy_up', e, pct, up, prev: prev.id };
    if(pe && e - pe >= C.steps && pct != null && Math.abs(pct) <= C.same) return { code: 'harder_same', e, pe, pct, prev: prev.id };
    return null; }
  function debriefPack(){ const s = (typeof sessions !== 'undefined' ? sessions : []).slice().sort((a, b) => String(b.start).localeCompare(String(a.start)))[0]; if(!s) return 'No finished workout yet.';
    const rows = (s.exercises || []).filter(x => lift(x.exId)).map(x => { const h = usual(hist(x.exId).filter(z => z.start < s.start)), cur = hist(x.exId).find(z => z.id === s.id); if(!cur) return null;
      const prev = h[h.length - 1], d = prev && prev.e1 ? Math.round((cur.e1 / prev.e1 - 1) * 100) : null;
      return `- ${nm(x.exId)}: ${line(cur)}${prev ? `; previous ${line(prev)}${d != null ? ` (estimated strength ${d >= 0 ? '+' : ''}${d}% on the workout before; one workout, not a trend)` : ''}` : '; first time'}`; }).filter(Boolean);
    const pr = (s.prs || []).map(p => `${nm(p.exId)} ${p.kind === 'v' ? 'volume' : p.kind === 'w' ? `weight ${p.w} kg x ${p.r}` : p.kind}`);
    const e = efOf(s), ck = e ? effortCheck(s) : null, ckTx = !ck ? '' : ck.code === 'hard_down' ? ` It felt hard but they lifted less than last time${ck.pct != null ? ` (volume ${ck.pct}%)` : ''}: possibly sleep, food or tiredness building up; ask, do not diagnose.`
      : ck.code === 'easy_up' ? ' It felt easy and they beat last time: room to add weight next time.' : ` The same work felt ${ck.e - ck.pe} steps harder than last time (${EFN(ck.pe)}): watch recovery.`;
    const lt = s.light === true ? ' Done in their Light Week: easy on purpose, never call it a step back.' : light().has(s.id) ? ' Clearly lighter than usual (an easy day, or they were not well): not a step back.' : '';
    return `Last finished workout: ${s.date} "${s.name || s.type || ''}", ${s.mins || '?'} min.${lt}\n${rows.join('\n') || '- no lifting sets'}${pr.length ? `\nRecords: ${pr.join(', ')}.` : ''}${e ? `\nEffort slider: they rated it ${EFN(e)}.${ckTx}` : '\nEffort slider: not rated.'}`; }
  function pastPack(){ const said = load().said.filter(x => Date.now() - x.at < 21 * DAY).slice(-4); if(!said.length) return '';
    return `Your earlier proposals and what the athlete did: ${said.map(x => `${x.txt}: ${x.out === 'yes' ? 'applied' : x.out === 'no' ? 'declined' : x.out === 'undo' ? 'applied then undone' : 'no answer'}`).join('; ')}. Do not push a declined one again unless asked.`; }

  // brief(mode, chatId, text) → { text, intent, focus, muscles, chars }. Coaches 2.0: no word rules pick the parts any more — every message gets the
  // same full packet (athlete, live workout, equipment, saved and recent workouts, the week, progressing lifts, recovery, the last workout, food)
  // and the AI picks what it uses; more comes through the data tools (AthleteTools). Exercise and muscle NAMES in the message are still looked
  // up (that is parsing, not routing): their detail packs go in, and a follow-up within 30 minutes keeps them. intent is always 'all' now.
  const FOCUS = {};
  // the exercises and muscles a message is about, kept for a follow-up within 30 minutes (and for the offline answer)
  function focusOf(mode, id, text){
    let ids = mentioned(text), mus = muscles(text);
    const prev = FOCUS[id], recent = prev && Date.now() - prev.at < 30 * 6e4;
    if(!ids.length && recent) ids = prev.ids;
    if(!mus.length && recent && !mentioned(text).length) mus = prev.mus || [];
    if(!ids.length && mode === 'live' && typeof active !== 'undefined' && active){ const c = typeof active.cur === 'number' ? active.exercises[active.cur] : null, x = c || [...active.exercises].reverse().find(z => z.sets.some(s => s.done));
      if(x && lift(x.exId)) ids = [x.exId]; }
    FOCUS[id] = { ids, mus, at: Date.now() }; return { ids, mus };
  }
  function brief(mode, id, text){
    const { ids, mus } = focusOf(mode, id, text);
    const eq = equipPack(), parts = [athletePack()], last = mode !== 'live' && !/no finished/i.test(debriefPack());
    if(mode === 'live') parts.push(livePack());
    if(ids.length) parts.push('About the exercises in question:\n' + focusPack(ids));
    if(mus.length) parts.push(bodyPack(mus, mode));
    // item 19 (one sheet): recovery, hard sets this week, food, body weight and goal come ONCE, in the shared fact sheet (AI.knows('gym') →
    // AthleteContext); this packet carries only what is gym-only (live workout, exercises asked about, equipment, saved and recent workouts,
    // progressing lifts, the last workout, past proposals). The food diary in detail: the diary data tool.
    parts.push(`Equipment they use: ${eq.join(', ') || 'unknown (assume a normal gym)'}.${eq.length ? machinePack() : ''}`, knownPack(), `Saved workouts (PLANNED sets x reps; "really" = what they actually do: it wins, never quote the plan's reps as theirs):\n${savedPack()}`, `Recent workouts (newest first${last ? '; the last one is below in full' : ''}; all the others: the workouts look-up):\n${historyPack(9, last ? 1 : 0)}`, progressingPack(), typeof CoachCharts !== 'undefined' && CoachCharts.facts ? CoachCharts.facts(mus, true) : '');
    if(mode !== 'live') parts.push(debriefPack());
    const past = pastPack(); if(past) parts.push(past);
    const txt = parts.filter(Boolean).join('\n');
    return { text: txt, intent: 'all', focus: ids, muscles: mus, chars: txt.length };
  }
  // the exercise names the AI may use when it builds a workout: the athlete's equipment only (all when unknown), no cardio
  function names(){ const u = equipOff() ? null : equipUsed(), ok = x => !u || !u.types.size || (x.e === 'machine' ? u.machines.has(x.id) : u.types.has(x.e) || x.e === 'bodyweight');   // C11: machines one by one
    return EX().filter(x => x.m !== 'cardio' && x.en && ok(x)).map(x => x.en).join('; '); }

  // ---------------------------------------------------------------- the coach's voice (shared rules; the JSON shape stays in gym.js)
  function voice(){
    return `${AI.voice('gym')}Here you are Gym Coach in the workout tracker, on the gym floor with them. Protective means pain, form and real overreaching; normal fatigue is just training. Practical, and good company: gym banter is welcome when they are in the mood, a word or two between sets when they are mid-workout. No empty motivation ("you got this!"), no repeated openers, no sign-offs; say hi back when they say hi. Respect that the athlete decides.
This is a real conversation, not a ticket: talk with them about their workouts, performance and how they feel; pick up what they said earlier in the chat; react to what they just did; a question back is fine when it helps (one at a time).
You speak lifter: read gym slang naturally (cooked, fried, gassed, pump, DOMS, PR, RPE / RIR, to failure, grinder, ego lift, junk volume, deload, bro split, PPL, push / pull / legs day, mind-muscle, superset, drop set, cut / bulk / recomp, gains, hit legs, Greek gym talk too) and answer in the same relaxed language; never correct their wording.
Depth follows the athlete: a simple question gets a simple answer (one to three sentences). When they ask why, push back, or use training-science terms, explain with their own recorded numbers and go deeper each time, still conversational, never a lecture. Do not just agree: weigh their argument; change your advice only if it holds up, and say so plainly.
Facts: use only the recorded data below. Never invent sessions, weights, reps or effort. Missing data is unknown, not bad: no reps-in-reserve logged does not mean failure, no sleep data does not mean poor sleep, no food logs does not mean under-eating, no soreness report does not mean none. Do not diagnose physiological causes from workout logs. Recovery figures are estimates: real performance today and what the athlete says outrank them, and they never forbid training.
Keep the analysis to yourself: no scores, confidence levels, percentages of certainty, data-quality talk or app internals. If the evidence is thin, say it in plain words ("that's one session so far"). Match how firmly you recommend to the app's progression read when one is given.
You advise; the athlete decides. Never say you changed, saved, added or applied anything.`;
  }

  // ---------------------------------------------------------------- local answers when the AI cannot be reached (offline, no key, provider down)
  function offline(text, mode, id){
    const it = intentOf(text); let ids = mentioned(text);
    if(!ids.length && FOCUS[id]) ids = FOCUS[id].ids;
    if(!ids.length && mode === 'live' && typeof active !== 'undefined' && active){ const x = typeof active.cur === 'number' ? active.exercises[active.cur] : null; if(x && lift(x.exId)) ids = [x.exId]; }
    if(ids.length && (it === 'progress' || it === 'chat' || it === 'next')){ const id = ids[0], x = exById(id), a = typeof active !== 'undefined' && active ? active.exercises.find(z => z.exId === id) : null;
      const p = progression(id, a && a.reps); if(!p) return '';
      const n = exName(id), w = p.w ? fmtW(p.w) : null;
      const k = { start: w ? 'gciLStart' : 'gciLStartN', comeback: 'gciLBack', increase: 'gciLUp', consolidate: 'gciLCons', reps: 'gciLReps', repeat: 'gciLRepeat', hold: 'gciLHold', lighten: 'gciLLight', harder: 'gciLHarder', tired: 'gciLTired', convert: 'gciLConv' }[p.act];
      return k ? t(k, { n, w, r: p.r }) : ''; }
    if(it === 'next' && mode === 'live'){ const L = live(); const nx = L && L.left.find(x => !x.done) || (L && L.left[0]); if(nx) return t('gciLNext', { n: exName(nx.exId) }); }
    // Learning 1.0 batch 5: a recovery question → RECOVERY+'s own reading (muscles still recovering, hours); anything else the app has
    // learned (training days, level, strength goals…) → CoachThinks.answer(); else nothing (the usual "couldn't answer")
    if(it === 'recovery' && !ids.length && typeof RecoveryPlus !== 'undefined'){ try{ const r = RecoveryPlus.compute(), tr = r && r.tr;
      if(tr && tr.evidence && tr.evidence.sessionsTotal){ const G = RecoveryCore.GROUPS10.map(g => [g, tr.groups[g]]).filter(([, v]) => v && (v.state === 'recovering' || v.state === 'needs_rest')).sort((a, b) => b[1].hours - a[1].hours);
        const nm = g => typeof ML === 'function' ? ML(g) : g;
        return G.length ? t('offRecov', { l: G.slice(0, 4).map(([g, v]) => t('offRecItem', { g: nm(g), h: v.hours })).join(', ') }) : t('offRecovNone'); } }catch(e){} }
    try{ if(typeof CoachThinks !== 'undefined' && CoachThinks.answer){ const a = CoachThinks.answer(text, 'gym'); if(a) return a; } }catch(e){}
    return '';
  }

  // ---------------------------------------------------------------- device-only memory (Store 'gymCoach')
  const EMPTY = () => ({ v: 1, chats: {}, seen: null, said: [] });
  let M = null;
  function load(){ if(M) return M; const m = typeof Store !== 'undefined' ? Store.load(NAME, null) : null; M = m && m.v === 1 ? { ...EMPTY(), ...m, said: Array.isArray(m.said) ? m.said : [] } : EMPTY(); return M; }
  const save = () => { if(typeof Store !== 'undefined') Store.save(NAME, M); };
  const KEEP = 150, CUT = 600, OLD = 7 * DAY;   // the Gym Coach chat on this phone: the last 150 messages, kept 7 days
  // chats: what the coach window shows, as plain text (cards keep only their title and line; no photos, no buttons)
  function chatSave(id, msgs, scope){ const m = load();
    if(!msgs){ delete m.chats[id]; save(); return; }
    const list = msgs.filter(x => !x.work).slice(-KEEP).map(x => ({ who: x.who === 'me' ? 'me' : 'bot', ...(x.first ? { first: true } : {}), ...(/^[a-z]{2,12}$/.test(x.by || '') ? { by: x.by } : {}), ...(/^[a-z0-9]{2,12}$/.test(x.kw || '') ? { kw: x.kw } : {}), ...(/^[a-z0-9]{2,12}$/.test(x.kwa || '') ? { kwa: x.kwa } : {}), text: String(x.text || (x.img ? '[photo]' : '')).slice(0, CUT),
      ...(x.cards ? { cards: x.cards.slice(0, 12).map(c => ({ title: String(c.title || '').slice(0, 80), sub: String(c.sub || '').slice(0, 120), ...(c.done ? { done: String(c.done).slice(0, 80) } : {}) })) } : {}),
      ...(fuelOk(x.fuel) ? { fuel: { d: x.fuel.d, w: x.fuel.w } } : {}) }));
    m.chats[id] = { at: Date.now(), scope: scope || null, msgs: list }; save(); }
  // Carb and Protein Timing (Dec 2026): the Gym Coach's window card keeps { d, w } and comes back with live numbers and its buttons (Fuel.chatMsg)
  const fuelOk = f => !!(f && /^\d{4}-\d{2}-\d{2}$/.test(String(f.d || '')) && /^(pre|post)$/.test(String(f.w || '')));
  function fuelBack(x){ if(!fuelOk(x.fuel) || typeof Fuel === 'undefined') return null; let m = null; try{ m = Fuel.chatMsg({ d: x.fuel.d, w: x.fuel.w, done: x.cards && x.cards[0] && x.cards[0].done || '' }); }catch(e){} return m; }
  function chatLoad(id, scope){ const c = load().chats[id]; if(!c || !Array.isArray(c.msgs) || Date.now() - c.at > OLD || (c.scope || null) !== (scope || null)) return null;
    return c.msgs.map(x => fuelBack(x) || ({ who: x.who === 'me' ? 'me' : 'bot', text: String(x.text || ''), ...(x.first ? { first: true } : {}), ...(/^[a-z]{2,12}$/.test(x.by || '') ? { by: x.by } : {}), ...(/^[a-z0-9]{2,12}$/.test(x.kw || '') ? { kw: x.kw } : {}), ...(/^[a-z0-9]{2,12}$/.test(x.kwa || '') ? { kwa: x.kwa } : {}), ...(x.cards ? { cards: x.cards.map(cd => ({ title: cd.title, sub: cd.sub, done: cd.done || '', cls: 'old', actions: [], cid: Math.random().toString(36).slice(2) })) } : {}) })); }
  // hints already shown (this workout only)
  function seen(wid){ const m = load(); return m.seen && m.seen.w === wid ? m.seen.keys.slice() : []; }
  function markSeen(wid, key){ const m = load(); if(!m.seen || m.seen.w !== wid) m.seen = { w: wid, keys: [] }; if(!m.seen.keys.includes(key)) m.seen.keys.push(key); save(); }
  // proposals and what happened to them: out = 'yes' | 'no' | 'undo' | null
  function said(key, txt){ const m = load(), x = { at: Date.now(), key: String(key).slice(0, 80), txt: String(txt || '').slice(0, 100), out: null }; m.said.push(x); if(m.said.length > 30) m.said.splice(0, m.said.length - 30); save(); return x; }
  function outcome(x, out){ if(!x) return; x.out = out; save(); }
  // Patch 36: preference changes the coach already asked about (one question per change, kept even if declined; a new change asks again)
  function prefAsked(sig){ const m = load(); return Array.isArray(m.pref) && m.pref.some(x => x && x.sig === sig); }
  function prefMark(sig){ const m = load(); m.pref = (Array.isArray(m.pref) ? m.pref : []).filter(x => x && x.sig !== sig).concat([{ sig: String(sig).slice(0, 40), at: Date.now() }]).slice(-10); save(); }
  function forget(){ M = EMPTY(); Object.keys(FOCUS).forEach(k => delete FOCUS[k]); if(typeof Store !== 'undefined') Store.save(NAME, null); }

  // owner 8 Dec 2026 (items 5-7): an odd jump in one finished workout — this session's best estimated 1RM against the middle of the last three
  // sessions of the same exercise (2+ needed, inside 8 weeks): 30%+ up or 30%+ down (a drop after a 3-week break is expected, never flagged).
  // A likely typo here or in the past; the Gym Coach asks once (check-in 'odd'). Weight-only (bodyweight reps and holds are not judged).
  function odd(ses){ const out = []; if(!ses || !Array.isArray(ses.exercises) || ses.light === true || (ses.exercises.length > 1 && light().has(ses.id))) return out; const day = String(ses.date || String(ses.start || '').slice(0, 10)), seen = new Set();
    ses.exercises.forEach(x => { if(!x || seen.has(x.exId) || x.attempt || (typeof isCardio === 'function' && isCardio(x.exId)) || bw(x.exId) || (typeof isHold === 'function' && isHold(x.exId))) return; seen.add(x.exId);
      const now = (x.sets || []).filter(z => z && z.done && isMainSet(z) && +z.w > 0 && +z.r > 0 && +z.r <= 15).map(z => ({ w: +z.w, r: +z.r, e: e1rm(+z.w, +z.r, x.exId) }));
      if(!now.length) return; const top = now.reduce((a, b) => b.e > a.e ? b : a);
      const prev = usual(hist(x.exId, ses.id)).filter(h => String(h.date) < day && ago(h.date) <= 56).slice(-3); if(prev.length < 2) return;
      const es = prev.map(h => h.e1).sort((a, b) => a - b), ref = es[Math.floor(es.length / 2)], L = prev[prev.length - 1]; if(!(ref > 0)) return;
      const k = top.e / ref, gap = (Date.parse(day) - Date.parse(String(L.date))) / 864e5;
      if(k >= 1.3 || (k <= .7 && gap < 21)) out.push({ exId: x.exId, up: k > 1, pct: Math.round(Math.abs(k - 1) * 100), from: { w: L.top.w, r: L.top.r }, to: { w: top.w, r: top.r }, day }); });
    return out; }
  // the packet's parts one by one, for the Athlete Tree (js/athlete/tree.js)
  const pack = { live: livePack, focus: focusPack, body: bodyPack, saved: savedPack, history: historyPack, progressing: progressingPack, debrief: debriefPack, past: pastPack, known: knownPack, athlete: athletePack, names,
    equipLine(){ const e = equipPack(); return `${e.join(', ') || 'unknown (assume a normal gym)'}.${e.length ? machinePack() : ''}`; } };
  return { pack, light, LIGHT, lightNow, tendonNeed, TENDON_CHECK, skipRun, skipAlt, odd, hist, effortCheck, EFFORT_PROG, EFFORT_CHECK, cadence, evidence, progression, rangeOf, mine, nextW, flat, drops, live, nudge, proposal, stillFits, applyOp, describe, directive, command, inWk, recovery, intentOf, mentioned, muscles, spots, brief, focusOf, names, equipment, voice, offline,
    chatSave, chatLoad, seen, markSeen, said, outcome, prefAsked, prefMark, forget, _reset(){ M = null; Object.keys(FOCUS).forEach(k => delete FOCUS[k]); } };
})();
