// Suggested against done (owner, 2 Jan 2027: "a tool that compares what actually has been done to what would be suggested to the user … background work").
// Food Track · Gym Buddy — plain browser script, after scorecard.js. Plain code, no AI, read-only: nothing is saved, nothing shows on screen.
// The ONE judge of a suggestion for people who read the numbers: the Beta profiler report (js/profiler.js) and tools/replay.js both ask it, so they can never disagree.
// (AthleteScore keeps its own stricter "reached it?" for what the app itself learns from; this file changes no advice.)
//   judge()   one suggestion against the sets of that day: fits | heavy | light. could = the reps the day's best set says were possible at the suggested weight
//   rows()    every exercise of every workout that had a suggestion. Where it comes from: the recorder's timeline (what the Gym Coach said when the exercise began),
//             else the suggestion the scorecard wrote down after the workout before; tools/replay.js gives its own (worked out again for that day)
//   summary() the counts, by planned reps, by kind of advice and by exercise; the plan's reps, sets and rests against the real ones; the grey numbers
// Unknown stays unknown: no suggestion, a hold, cardio, a Light Week or a workout without finished sets is left out, never counted as a miss.
const AdviceCheck = (() => {
  const G = n => { try{ return (0, eval)(n); }catch(e){ return undefined; } };
  const call = (n, ...a) => { try{ const f = G(n); return typeof f === 'function' ? f(...a) : undefined; }catch(e){ return undefined; } };
  const r1 = v => Math.round(v * 10) / 10, med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; }, pct = (a, b) => b ? Math.round(100 * a / b) : null;
  const has = v => v !== '' && v != null && isFinite(+v);
  // '6-8' → [6, 8] · 7 or '7' → [7, 7] · anything else → null (never a made-up range)
  function range(v){ const m = String(v == null ? '' : v).match(/^\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*$/); if(!m || !(+m[1] > 0)) return null; const a = +m[1], b = m[2] ? +m[2] : a; return b >= a ? [a, b] : [b, a]; }
  const main = z => !!z && z.done !== false && !z.skip && z.type !== 'W' && !z.drop && z.side !== 'R' && +z.r > 0;
  const unit = (x, z) => { const L = G('Lat'); try{ return L ? +L.unitW(x, z) || 0 : +z.w || 0; }catch(e){ return +z.w || 0; } };
  const skipEx = id => !!call('isHold', id) || !!call('isCardio', id);
  const txt = (x, z) => `${r1(unit(x, z))}x${+z.r}${z.type && z.type !== 'N' ? z.type : ''}${z.side || ''}`;

  // q = { w, r: 7 | '6-8' }, sets = [{ w, r, rir? }] of that day, plan = '5-8' | null, load = weight on the card → kg really moved (body weight, assisted machines)
  // heavy: even the best set says they would have ended 2+ reps under what was asked · light: 4+ reps over it. direct = they really did a set at that weight
  function judge(q, sets, plan, load){
    if(!q || !has(q.w) || +q.w < 0) return null; const ask = range(q.r) || range(plan); if(!ask) return null;
    const L = typeof load === 'function' ? load : w => w, to = L(+q.w), S = (sets || []).filter(z => z && has(z.w === '' ? 0 : z.w) && +z.r > 0); if(!(to > 0) || !S.length) return null;
    const best = Math.max(...S.map(z => L(+z.w || 0) * (1 + (+z.r + (has(z.rir) ? Math.max(0, +z.rir) : 0)) / 30))); if(!(best > 0)) return null;
    const P = range(plan), lo = P ? Math.min(P[0], ask[0]) : ask[0], hi = P ? Math.max(P[1], ask[1]) : ask[1], could = (best / to - 1) * 30, near = z => Math.abs((+z.w || 0) - +q.w) <= Math.max(.6, +q.w * .03);
    return { v: could < lo - 1 ? 'heavy' : could > hi + 3 ? 'light' : 'fits', could: Math.max(0, Math.round(could)), ask: lo === hi ? String(lo) : lo + '-' + hi, took: S.some(near), direct: S.some(z => Math.abs((+z.w || 0) - +q.w) < .01) }; }

  // what the app said for this exercise of this workout, as it was written down then
  function recorded(s, x){
    const W = G('WorkoutLog'); let tl = null; try{ tl = W && W.timeline ? W.timeline(s.id) : null; }catch(e){}
    const g = tl && Array.isArray(tl.e) ? tl.e.find(e => e && e[1] === 'g' && e[2] === x.exId) : null; if(g && has(g[3])) return { w: +g[3], r: g[4], act: g[5] || '', from: 'live' };
    const A = G('AthleteScore'), t0 = Date.parse(s.start || ''); let l = []; try{ l = A && A._list ? A._list() : []; }catch(e){}
    const p = l.filter(q => q.ex === x.exId && q.at < t0).sort((a, b) => a.at - b.at).pop(), P = range(x.reps), R = p ? range(p.rg) : null; if(!p || (P && R && P.join() !== R.join())) return null;   // trained in other reps than it was meant for: no test
    return { w: +p.w, r: p.rg || p.r, act: p.act || '', from: 'after the workout before' }; }

  const sorted = () => { const S = G('sessions'); return (Array.isArray(S) ? S : []).filter(s => s && s.start && isFinite(Date.parse(s.start)) && Array.isArray(s.exercises)).slice().sort((a, b) => String(a.start).localeCompare(String(b.start))); };
  const loadFor = id => w => { const v = call('loadOf', id, w); return isFinite(v) ? v : w; };
  function rowOf(s, x, q){ const sets = (x.sets || []).filter(main); if(!q || !sets.length || skipEx(x.exId)) return null;
    const j = judge(q, sets.map(z => ({ w: unit(x, z), r: z.r, rir: z.rir })), x.reps, loadFor(x.exId)); if(!j) return null;
    return { date: s.date, ses: s.id, id: x.exId, plan: range(x.reps) ? String(x.reps) : null, kg: r1(+q.w), reps: String(q.r), act: String(q.act || ''), from: q.from || null, did: sets.map(z => txt(x, z)).join(', '), ...j }; }
  function rows(o){ o = o || {}; const out = [], sug = o.suggest || recorded;
    (o.sessions || sorted()).forEach(s => { if(s.light === true) return; const seen = new Set(); s.exercises.forEach((x, i) => { if(!x || !x.exId || seen.has(x.exId)) return; seen.add(x.exId); let q = null; try{ q = sug(s, x, i); }catch(e){} if(q && q.act === 'light') return; const r = rowOf(s, x, q); if(r) out.push(r); }); });
    return out; }

  const tally = L => { const c = v => L.filter(r => r.v === v).length, n = L.length; return { n, fits: c('fits'), heavy: c('heavy'), light: c('light'), fitPct: pct(c('fits'), n) }; };
  const by = (L, key) => { const m = {}; L.forEach(r => { const k = key(r) || '?'; (m[k] || (m[k] = [])).push(r); }); return Object.entries(m).sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1)).map(([k, l]) => ({ k, ...tally(l) })); };
  // the first guess for an exercise never done before is a guess by its own name: counted apart
  const first = r => r.act === 'first' || r.act === 'start';

  // the reps each exercise card asks for against the reps really done: the last 6 workouts with it that asked for the same reps as the newest
  function planReps(S){ const m = {}; (S || sorted()).forEach(s => s.exercises.forEach(x => { const P = x && range(x.reps), l = P && !skipEx(x.exId) ? (x.sets || []).filter(main).map(z => +z.r) : []; if(l.length) (m[x.exId] || (m[x.exId] = [])).push({ P, l }); }));
    return Object.entries(m).map(([id, a]) => { const P = a[a.length - 1].P, same = a.filter(q => q.P.join() === P.join()).slice(-6), reps = same.flatMap(q => q.l), real = med(reps);
      return { id, plan: P.join('-'), usual: real, workouts: same.length, sets: reps.length, inRangePct: pct(reps.filter(r => r >= P[0] && r <= P[1]).length, reps.length), off: same.length < 2 || reps.length < 4 ? null : real < P[0] - 1 ? 'under' : real > P[1] + 1 ? 'over' : null }; })
      .sort((a, b) => b.sets - a.sets); }
  // sets: only workouts that saved what their plan asked for (since Dec 2026)
  function planSets(S){ let n = 0, asked = 0, done = 0, less = 0, more = 0, skipped = 0; (S || sorted()).forEach(s => { if(!Array.isArray(s.planned)) return; n++;
      s.planned.forEach(p => { if(!p || !(+p[1] > 0)) return; const d = s.exercises.filter(x => x.exId === p[0]).reduce((a, x) => a + (x.sets || []).filter(main).length, 0); asked += +p[1]; done += d; if(!d) skipped++; else if(d < +p[1]) less++; else if(d > +p[1]) more++; }); });
    return { workouts: n, asked, done, exercisesSkipped: skipped, exercisesWithLess: less, exercisesWithMore: more }; }
  // rests between two sets of the same exercise: the timer of the card against what they took (recorded, or worked out from the ticks; a pause is no rest)
  function rests(S){ const W = G('WorkoutLog'), L = []; if(!W || !W.rows) return { n: 0 };
    (S || sorted()).slice(-40).forEach(s => { let l = []; try{ l = W.rows(s) || []; }catch(e){} l.forEach(u => { const x = s.exercises[u.xi], a = x && +x.rest; if(!(a > 0) || !(+u.rest > 0) || u.kind || !['s', 'r', 'e', 'l'].includes(u.how) || u.type === 'W') return; L.push([a, +u.rest]); }); });
    if(!L.length) return { n: 0 }; const c = f => pct(L.filter(f).length, L.length);
    return { n: L.length, askedSeconds: med(L.map(q => q[0])), takenSeconds: Math.round(med(L.map(q => q[1]))), nearPct: c(([a, t]) => Math.abs(t - a) <= Math.max(15, a * .2)), longerPct: c(([a, t]) => t > a + Math.max(15, a * .2)), shorterPct: c(([a, t]) => t < a - Math.max(15, a * .2)) }; }
  // the grey numbers in a set (only workouts with a recording): did exactly that, more, or less
  function grey(S){ const o = { shown: 0, same: 0, more: 0, less: 0, mixed: 0 }; (S || sorted()).forEach(s => { const R = s.rec && s.rec.s; if(!R) return; s.exercises.forEach(x => { if(skipEx(x.exId) || call('gymIsAssist', x.exId)) return; (x.sets || []).filter(main).forEach(z => { const v = R[z.id] && R[z.id][4]; if(!v) return; o.shown++;
      if(v === 1){ o.same++; return; } const dw = has(v[0]) ? Math.sign((+z.w || 0) - v[0]) : 0, dr = has(v[1]) ? Math.sign(+z.r - v[1]) : 0; if(dw >= 0 && dr >= 0) o.more++; else if(dw <= 0 && dr <= 0) o.less++; else o.mixed++; }); }); }); return o; }

  function summary(o){ o = o || {}; const S = o.sessions || sorted(), all = rows({ ...o, sessions: S }), L = all.filter(r => !first(r)), F = all.filter(first), T = L.filter(r => r.took);
    return { ...tally(L), took: { ...tally(T), pct: pct(T.length, L.length) }, notTaken: tally(L.filter(r => !r.took)), firstGuesses: tally(F),
      byPlannedReps: by(L, r => r.plan), byKind: by(L, r => r.act), byExercise: by(L, r => r.id), planReps: planReps(S), planSets: planSets(S), rest: rests(S), greyNumbers: grey(S),
      note: L.length < 10 ? 'Too few suggestions to judge yet: read single rows, not the percentages.' : L.length < 30 ? 'Under 30 suggestions: a direction, not a proof.' : 'heavy = the best set of that day was 2+ reps short of what was asked at the suggested weight; light = 4+ reps over it.' }; }
  return { range, judge, recorded, rows, rowOf, summary, planReps, planSets, rests, grey };
})();
