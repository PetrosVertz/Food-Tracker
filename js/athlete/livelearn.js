// What the recorded workouts teach the app about this lifter (docs/recorder-v1/PLAN.md, step 2; owner, 24 Dec 2026): the rest curve and the hidden effort.
// Food Track · Gym Buddy — plain browser script, after style.js. Read-only: everything is worked out again from the finished workouts (WorkoutLog.rows), nothing is saved.
//
//   REST CURVE   how many of the reps come back after a rest: kept(T) = 1 - D x e^(-(T - 120) / tau). D = what they lose after 2 minutes, per exercise, leaning on
//                all their lifts and those on a careful start value; tau = how much the length of the rest matters to them (one per person; endless = not at all).
//   HIDDEN EFFORT  how hard a workout was compared with THEIR normal, without asking: slower reps, more reps lost than the rest explains, longer rests of their own.
//
// SILENT TESTS (owner: "used only if it beats today's method"). Workouts are walked in order: the answer for each one is worked out from the workouts BEFORE it, then compared with
// what really happened and with what the app does without this. The newest checks decide, every time again, so something that stops being right switches itself off:
//   curve   reps of the next set, against the grey numbers of a set (setMemory, js/gym.js)            → next()
//   rest    the same, against "the same drop whatever the rest": does the length of the rest matter?  → need() may name a rest from the curve
//   effort  their Effort slider, against their usual answer                                           → effort().step for a workout they did not rate
//   tired   the first set of an exercise done at another point of the workout than last time, against the general estimate (TIRE, js/gym.js)  → tire(): how much of it fits them
// Readers use next(), need(), keep(), rested(), rushed(), tire(), effort(), tests(); a test that is off makes next() / step / rested() null and tire() 1: the app works as before.
const LiveLearn = (() => {
  const G = n => { try{ return (0, eval)(n); }catch(e){ return undefined; } };
  const on = (f, ...a) => { try{ const g = G(f); return typeof g === 'function' ? g(...a) : undefined; }catch(e){ return undefined; } };
  const avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; }, clip = (v, a, b) => Math.max(a, Math.min(b, v));
  const DAYS = 400, CHECK = 60, LAST = 20, FADE = .98, REF = 120, TAU = [60, 90, 120, 180, 240, 360, 600, Infinity], TAU0 = 180, D0 = .15, LAM = 5, KNOWN = { s: 1, r: 1, e: .6, l: .5 }, FLAT = TAU.length - 1;
  const SD = { pace: .15, drop: .12, rest: .35 };
  const xOf = (T, i) => TAU[i] === Infinity ? 1 : Math.exp(-(clip(T, 15, 420) - REF) / TAU[i]);
  // what a set weighs (body weight and help included); without a known load only sets of the same weight are compared
  const load = (id, w) => { const v = on('loadOf', id, w); return v > 0 ? v : +w > 0 ? +w : 0; };
  // the reps a set stands for at another weight (the app's own strength formula): 80 kg x 8 = about 10 at 75 kg
  const asReps = (id, w, r, w2) => { const a = load(id, w), b = load(id, w2); return (+w || 0) === (+w2 || 0) ? +r : a > 0 && b > 0 ? 30 * (a * (1 + r / 30) / b - 1) : null; };

  // the finished workouts that say something: no light week, no Away days, mostly ticked live
  function list(){ let L = new Set(); try{ const g = G('GymIntel'); if(g && g.light) L = g.light(); }catch(e){} const A = G('Away'), from = Date.now() - DAYS * 864e5, W = G('WorkoutLog'); if(!W) return [];
    return (G('sessions') || []).filter(s => s && s.date && Array.isArray(s.exercises) && Date.parse(s.start || s.date) >= from && !s.light && !L.has(s.id) && !(A && A.isOff && A.isOff(s.date))).sort((a, b) => String(a.start || a.date).localeCompare(String(b.start || b.date)))
      .map(s => ({ s, R: W.rows(s) })).filter(o => o.R.length >= 2 && o.R.filter(r => r.how !== 'b' && r.how !== 'f').length >= o.R.length * .5); }
  // two working sets in a row on one exercise with the rest between them: { id, x, a, b, T, q (how sure the rest is), n, eq (the first set's reps at the second one's weight), k (kept) }
  function pairs(o){ const by = new Map(), out = []; o.R.forEach(r => { if(r.type === 'W') return; if(!by.has(r.xi)) by.set(r.xi, []); by.get(r.xi).push(r); });
    by.forEach((l, xi) => { const x = o.s.exercises[xi]; if(!x || x.ss || x.attempt || on('isHold', x.exId) || on('isCardio', x.exId)) return; l.sort((p, q) => (p.at || 0) - (q.at || 0) || p.n - q.n);
      for(let i = 1; i < l.length; i++){ const a = l[i - 1], b = l[i], q = KNOWN[b.how]; if(!q || b.kind || !(b.rest > 0) || !(+a.z.r > 0) || !(+b.z.r > 0) || a.all.some(z => z.drop)) continue;
        const eq = asReps(x.exId, a.z.w, +a.z.r, b.z.w); if(!(eq >= 3) || eq > 40 || eq < a.z.r * .6 || eq > a.z.r * 1.8) continue; out.push({ id: x.exId, x, xi, a, b, T: b.rest, q, n: b.n, eq, k: +b.z.r / eq }); } });
    return out; }

  // ---------------------------------------------------------------- the curve: running sums, one row per tau, so walking through a year of workouts is one pass
  const zero = () => TAU.map(() => [0, 0]), model = () => ({ all: zero(), ex: {}, n: 0, dd: 0, by: {} });
  function learn(m, p){ const d = clip(1 - p.k, -.3, .8), e = m.ex[p.id] = m.ex[p.id] || { t: zero(), dd: 0, n: 0, T: [] }; TAU.forEach((_, i) => { const x = xOf(p.T, i); [m.all[i], e.t[i]].forEach(s => { s[0] += p.q * x * x; s[1] += p.q * x * d; }); }); e.dd += p.q * d * d; e.n++; m.n++; e.T.push(p.T); m.fit = null; }
  // older workouts count a little less each time (half after about 35), so a changed body is learned again
  function fade(m){ m.all.forEach(s => { s[0] *= FADE; s[1] *= FADE; }); Object.values(m.ex).forEach(e => { e.t.forEach(s => { s[0] *= FADE; s[1] *= FADE; }); e.dd *= FADE; }); m.fit = null; }
  const dAll = (m, i) => (m.all[i][1] + LAM * D0) / (m.all[i][0] + LAM), dEx = (m, id, i) => { const e = m.ex[id], A = dAll(m, i); return e ? (e.t[i][1] + LAM * A) / (e.t[i][0] + LAM) : A; };
  // the tau that explains their sets best; the usual value (180 s) until their own say otherwise
  function fit(m){ if(m.fit != null) return m.fit; let best = null, at = 3; TAU.forEach((tau, i) => { if(i === FLAT) return; let e = .03 * Math.log(tau / TAU0) ** 2; Object.keys(m.ex).forEach(id => { const x = m.ex[id], D = dEx(m, id, i); e += x.dd - 2 * D * x.t[i][1] + D * D * x.t[i][0]; }); if(best == null || e < best - 1e-9){ best = e; at = i; } }); return m.fit = at; }
  const lost = (m, id, T, i) => clip(dEx(m, id, i) * xOf(T, i), -.1, .75);

  // the newest checks: how far off the new way and the old way were (in reps, or steps). On = clearly better, not by luck: over one standard error and 5 % (2 % where the difference is small by nature)
  function verdict(C, min, edge){ const l = C.slice(-CHECK), n = l.length; if(!n) return { on: false, n: 0 }; const d = l.map(c => c[1] - c[0]), m = avg(d), se = Math.sqrt(d.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, n - 1) / n), a = avg(l.map(c => c[0])), b = avg(l.map(c => c[1])), r = v => Math.round(v * 100) / 100;
    return { on: n >= min && new Set(l.map(c => c[2])).size >= 4 && m > se && a <= b * edge, n, now: r(a), was: r(b) }; }

  // ---------------------------------------------------------------- hidden effort: a workout against their normal so far (h: 0 = normal, + = harder; in their own usual spread)
  function feel(m, o, P){ const B = m.by, f = { pace: [], drop: [], rest: [] }, i = fit(m);
    o.R.forEach(r => { const e = B[r.exId]; if(!e || r.type === 'W') return; if(r.work > 0 && +r.z.r > 0 && e.pace.length >= 4) f.pace.push(Math.log(r.work / r.z.r / med(e.pace))); if(r.rest > 0 && !r.kind && r.how !== 'r' && KNOWN[r.how] && e.rest.length >= 4) f.rest.push(Math.log(r.rest / med(e.rest))); });
    P.forEach(p => { if(m.ex[p.id] && m.ex[p.id].n >= 4) f.drop.push(1 - p.k - lost(m, p.id, p.T, i)); });
    const z = Object.keys(f).filter(k => f[k].length >= 3).map(k => clip(avg(f[k]) / SD[k], -2.5, 2.5)); return z.length ? { h: Math.round(avg(z) * 100) / 100, n: z.length, parts: Object.fromEntries(Object.keys(f).filter(k => f[k].length >= 3).map(k => [k, Math.round(avg(f[k]) * 100) / 100])) } : null; }
  // how tight the rests were against their usual ones on the same exercises (0 = normal, + = shorter rests, the same work in less time; in the usual spread)
  function dense(m, o){ const l = []; o.R.forEach(r => { const e = m.by[r.exId]; if(e && r.type !== 'W' && r.rest > 0 && !r.kind && KNOWN[r.how] && e.rest.length >= 4) l.push(Math.log(med(e.rest) / r.rest)); }); return l.length >= 4 ? Math.round(clip(avg(l) / SD.rest, -2.5, 2.5) * 100) / 100 : null; }
  function note(m, o){ o.R.forEach(r => { if(r.type === 'W') return; const e = m.by[r.exId] = m.by[r.exId] || { pace: [], rest: [] }; if(r.work > 0 && +r.z.r > 0){ e.pace.push(r.work / r.z.r); if(e.pace.length > 40) e.pace.shift(); } if(r.rest > 0 && !r.kind && KNOWN[r.how]){ e.rest.push(r.rest); if(e.rest.length > 40) e.rest.shift(); } }); }

  // ---------------------------------------------------------------- the walk: predict, compare, learn
  function walk(lite){ const L = list(),   // lite: only what signals() needs (no checks, no grey numbers of that day), for RECOVERY+ when the app opens
      m = model(), C = { curve: [], rest: [], effort: [], tired: [] }, TR = { last: {}, sxx: 0, sxy: 0 }, E = new Map(), Z = new Map(), from = L.length - LAST, rated = { x: [], sxx: 0, sxy: 0 }; const RC = G('RecoveryCore'), stepOf = s => RC && RC.effortOf ? RC.effortOf(s) : null, before = {};   // before: the workouts so far that have an exercise, per exercise
    L.forEach((o, k) => { const P = pairs(o), i = fit(m), mem = new Map();
      if(!lite && k >= from && m.n >= 12) P.forEach(p => { const r = +p.b.z.r, new_ = Math.abs(p.eq * (1 - lost(m, p.id, p.T, i)) - r); C.rest.push([new_, Math.abs(p.eq * (1 - lost(m, p.id, p.T, FLAT)) - r), o.s.id]);
        // the grey numbers that set would have had that day: the real setMemory(), given only the workouts before it
        if(!mem.has(p.xi)) mem.set(p.xi, on('setMemory', p.x, o.s.id, { ses: before[p.id] || [], tired: on('exTired', o.s, p.xi), day: o.s.date }) || {}); const sl = on('setSlots', p.x.sets) || [], g = mem.get(p.xi)[sl[p.x.sets.indexOf(p.b.z)]]; if(!g || !(+g.r > 0)) return; const was = asReps(p.id, g.w, +g.r, p.b.z.w); if(was > 0) C.curve.push([new_, Math.abs(was - r), o.s.id]); });
      // the same first set at another tiredness than last time (within 4 weeks, about the same reps): did their strength change as much as the estimate says?
      if(!lite) firsts(o).forEach(f => { const l = TR.last[f.id]; TR.last[f.id] = f; if(!l || f.at - l.at > 28 * 864e5 || Math.abs(f.r - l.r) > 4) return; const x = (f.v - l.v) / 100, y = -Math.log(f.e / l.e); if(Math.abs(x) < .03 || Math.abs(y) > .25) return; C.tired.push([Math.abs(tireOf(TR) * x - y) * 100, Math.abs(x - y) * 100, o.s.id]); TR.sxx += x * x; TR.sxy += x * y; });
      const h = feel(m, o, P), st = stepOf(o.s), d = dense(m, o); if(h) E.set(o.s.id, h); if(h || d != null) Z.set(o.s.id, { ...(h ? { h: h.h } : {}), ...(d != null ? { d } : {}) });
      if(st != null){ if(rated.x.length >= 3){ const base = med(rated.x.slice(-20)); if(h){ C.effort.push([Math.abs(clip(base + slope(rated) * h.h, 1, 10) - st), Math.abs(base - st), o.s.id]); rated.sxx += h.h * h.h; rated.sxy += h.h * (st - base); } } rated.x.push(st); }
      fade(m); P.forEach(p => learn(m, p)); note(m, o); if(!lite) new Set(o.s.exercises.map(x => x && x.exId)).forEach(id => { (before[id] = before[id] || []).push(o.s); }); });
    return { m, E, Z, base: rated.x.length >= 3 ? med(rated.x.slice(-20)) : null, b: slope(rated), tire: tireOf(TR), P: L.length, t: { curve: verdict(C.curve, 15, .95), rest: verdict(C.rest, 20, .98), effort: verdict(C.effort, 8, .95), tired: verdict(C.tired, 12, .97) } }; }
  const tireOf = t => clip((t.sxy + .02) / (t.sxx + .02), .2, 2.2);   // 1 = the general estimate, until their own workouts say otherwise
  function firsts(o){ const seen = new Set(); return o.R.filter(r => r.n === 1 && !seen.has(r.exId) && seen.add(r.exId)).map(r => ({ id: r.exId, r: +r.z.r, e: on('e1rm', +r.z.w, +r.z.r, r.exId), v: on('exTired', o.s, r.xi), at: Date.parse(o.s.start || o.s.date) })).filter(f => f.e > 0 && f.v >= 0 && !on('isHold', f.id)); }
  const slope = r => clip((r.sxy + 5) / (r.sxx + 5), 0, 3);   // steps of the slider for one unit of h: 1 until their own answers say otherwise

  let K = null, gen = 0; const S_ = G('Store'); if(S_ && S_.onChange) S_.onChange(n => { if(['sessions', 'exCustom', 'profile'].includes(n)){ K = null; gen++; } });
  let busy = false;   // the walk asks setMemory(), which asks back here: then the answer is "as before"
  const key = () => { const s = G('sessions') || [], z = s[s.length - 1] || {}; return s.length + '|' + z.id + '|' + on('todayKey'); };
  const all = () => { if(busy) return null; const k = key(); if(!K || K.k !== k){ let v = null; busy = true; try{ v = walk(); }catch(e){ console.warn('livelearn', e); } busy = false; K = { k, v }; } return K.v; };
  const sure = n => n >= 30 ? 'sure' : n >= 12 ? 'fair' : 'learning';

  // the share of the reps that comes back on this exercise after T seconds (0-1) | null. Known from 6 rests on it, or from 30 rests on all their lifts together
  function keep(id, T){ const v = all(); if(!v || !((v.m.ex[id] || {}).n >= 6 || v.m.n >= 30)) return null; return 1 - lost(v.m, id, T, v.t.rest.on ? fit(v.m) : FLAT); }
  // the curve of an exercise for the profile and the coaches: { n, sure, by: { 30: .7, … } }, only the lengths near what they really did (a curve never tested at 3 minutes says nothing about it)
  function curve(id){ const v = all(), e = v && v.m.ex[id]; if(!e || e.n < 6 || !v.t.rest.on) return null; const by = {}, s = e.T.slice().sort((a, b) => a - b), lo = s[Math.floor(s.length * .1)] - 20, hi = s[Math.floor((s.length - 1) * .9)] + 20; [30, 60, 90, 120, 180, 240].forEach(T => { if(T >= lo && T <= hi) by[T] = Math.round(keep(id, T) * 100) / 100; }); return Object.keys(by).length >= 2 ? { n: e.n, sure: sure(e.n), by } : null; }
  // the reps to expect on the next set: a = the set just done { w, r }, w = the next set's weight, T = the rest they took or will take → a number | null (the silent test says no, or too little known)
  function next(id, a, w, T){ const v = all(); if(!v || !v.t.curve.on || !a || !(+a.r > 0) || !(T > 0) || !((v.m.ex[id] || {}).n >= 4) || on('isHold', id)) return null; const eq = asReps(id, a.w, +a.r, w); if(!(eq > 0) || eq > 60) return null; return Math.max(1, eq * (1 - lost(v.m, id, T, v.t.rest.on ? fit(v.m) : FLAT))); }
  // the shortest rest that still keeps the reps on this exercise, in seconds | null (not known):
  //   · they really did it: 8+ rests of about that length in 3+ workouts, and in the middle of them 90 % or more of the reps came back
  //   · or the curve says so, when the length of the rest has proved to matter and that length is inside what they have tried
  function need(id){ const v = all(), e = v && v.m.ex[id]; if(!e || e.n < 8) return null; const l = v.kept || (v.kept = byLen()), o = l[id] || [];
    let best = null; [30, 60, 90, 120, 150, 180, 240, 300].forEach(T => { if(best != null) return; const q = o.filter(p => Math.abs(p.T - T) <= 15 + T * .1); if(q.length >= 8 && new Set(q.map(p => p.s)).size >= 3 && med(q.map(p => p.k)) >= .9) best = T; });
    if(v.t.rest.on && e.n >= 12){ const s = e.T.slice().sort((a, b) => a - b), i = fit(v.m), c = [30, 60, 90, 120, 150, 180, 210, 240, 270, 300].find(T => T >= s[Math.floor(s.length * .1)] - 15 && T <= s[Math.floor((s.length - 1) * .9)] + 15 && lost(v.m, id, T, i) <= .1); if(c && (best == null || c < best) && !o.filter(p => Math.abs(p.T - c) <= 20).some((p, j, q) => q.length >= 5 && med(q.map(z => z.k)) < .87)) best = c; }
    return best; }
  function byLen(){ const out = {}; list().slice(-60).forEach(o => pairs(o).forEach(p => (out[p.id] = out[p.id] || []).push({ T: p.T, k: p.k, s: o.s.id }))); return out; }
  // the rest before a set against their usual one on that exercise: rushed = under 70 % of it (live = the running workout)
  function usualRest(v, id){ const e = v && v.m.by[id]; return e && e.rest.length >= 6 ? med(e.rest) : null; }
  function rushed(s, id, setId, live){ const v = all(), u = usualRest(v, id), W = G('WorkoutLog'); if(!u || !W || !s) return false; const r = W.rows(s, live).find(x => x.id === setId); return !!r && r.rest > 0 && !!KNOWN[r.how] && !r.kind && r.rest < u * .7; }
  // the reps of an exercise as if every rest had been their usual one: { reps: { set id: n }, n (sets changed), short, usual (seconds) } | null (no rushed set, or rests have not proved to matter)
  function rested(s, id){ const v = all(), u = usualRest(v, id), W = G('WorkoutLog'); if(!u || !W || !v.t.rest.on || !(v.m.ex[id] && v.m.ex[id].n >= 8)) return null; const o = {}, i = fit(v.m), sh = []; let top = 0, c = 1;   // c: a rushed rest also takes reps from the sets after it
    W.rows(s).filter(r => r.exId === id && r.type !== 'W').sort((a, b) => (a.at || 0) - (b.at || 0)).forEach(r => { const n = +r.z.r || 0; top = Math.max(top, n); if(r.rest > 0 && !r.kind && KNOWN[r.how] && r.rest < u * .7){ c *= (1 - lost(v.m, id, u, i)) / (1 - lost(v.m, id, r.rest, i)); sh.push(r.rest); } const q = Math.min(top, n + 6, Math.round(n * c)); if(q > n) o[r.id] = q; });
    return sh.length && Object.keys(o).length ? { reps: o, n: sh.length, short: Math.round(med(sh)), usual: Math.round(u) } : null; }
  const tire = () => { const v = all(); return v && v.t.tired.on ? v.tire : 1; };
  // how hard a finished workout was against their normal: { h, parts, step (1-10 as they would have rated it, only once the test is on) } | null
  function effort(s){ const v = all(), h = v && s && v.E.get(s.id); return h ? { ...h, step: v.t.effort.on && v.base != null ? Math.round(clip(v.base + v.b * h.h, 1, 10)) : null } : null; }
  // what RECOVERY+ tests against the next workout (js/recovery-plus.js, strainTest): Map of session id → { h?: hidden effort, d?: how tight the rests were }
  let KZ = null; const signals = () => { const k = key(); if(K && K.k === k && K.v) return K.v.Z; if(busy) return null; if(!KZ || KZ.k !== k || KZ.n !== gen){ let v = null; try{ v = walk(true).Z; }catch(e){ console.warn('livelearn', e); } KZ = { k, n: gen, v }; } return KZ.v; };
  function tests(){ const v = all(); return v ? { ...v.t, n: v.P, tau: v.t.rest.on ? TAU[fit(v.m)] : null, tire: Math.round(v.tire * 100) / 100 } : null; }
  return { next, need, keep, curve, effort, signals, tests, rushed, rested, tire, pairs: s => { const W = G('WorkoutLog'); return W && s ? pairs({ s, R: W.rows(s) }) : []; }, _clear(){ K = null; gen++; }, _: { verdict } };
})();
