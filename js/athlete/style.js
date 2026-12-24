// Athlete Profile · Training Style and Resting Style (owner, 24 Dec 2026: "a more detailed profile for training style and resting style").
// Food Track · Gym Buddy — plain browser script, after thinks.js. Read-only and worked out from the finished workouts of the last 12 weeks; nothing
// new is saved, so workouts done before this update count too. Light sessions (GymIntel.light), Away days, 1RM attempts and cardio are left out;
// too little data → that part is absent, never guessed. Readers: the two cards on the Athlete Profile page (cards(), drawn by CoachThinks.render),
// CoachThinks.lines() keys `tstyle` / `rest`, the coaches (ai(), the look-up trainingStyle), gymStyleRead() (the REAL rest, not the timer's),
// exRest() in js/gym.js (the rest timer of a new exercise card), the Athlete Picture and the profile export.
//
//   train()  { n, k, own, readK, perWk, sets, exs, mins, reps: { lo, hi, zones: [1-5, 6-12, 13+ in %] }, fail: { pct, last }, rir, load, prog, big, first, gear, extras, variety, split, lately, sure }
//   rest()   { n, w, s, size, big, small, timer: { cut, on, over in %, set, kind }, even, sets, fail, between, fade, cost, holds, lately, sure }
//   timer(exId) → seconds for a new card's rest timer | null (= the exercise's own default)
//   restsOf(x)  → the rests inside one saved exercise card: [{ i, gap, s, a, b }]
//
// HOW A REST IS READ. A set is ticked when it ends, so from one tick to the next = the rest + the next set. The set itself is taken off as an
// ESTIMATE (SEC: 3 s a rep + 10 s to set up and tick; a hold: its seconds). A Left / Right pair and a set with its drop stages are one set: the rest runs
// from the last tick of one to the first of the next. Gaps under 20 s (ticked together) or over 10 min (a pause), supersets and rests with a warm-up in between say nothing.

const AthleteStyle = (() => {
  const G = n => { try{ return (0, eval)(n); }catch(e){ return undefined; } };
  const DAYS = 84, MIN_W = 4, GAP = [20, 600], SEC = { rep: 3, set: 10, max: 100 }, BIGP = ['press_h', 'press_v', 'row', 'pulldown', 'squat', 'hinge', 'lunge', 'dip', 'pushup'];
  const T_ = (k, o) => { const f = G('t'); return typeof f === 'function' ? f(k, o) : k; };
  const E = s => { const f = G('esc'); return typeof f === 'function' ? f(String(s)) : String(s).replace(/[&<>"]/g, ''); };
  const today = () => { const f = G('todayKey'); return typeof f === 'function' ? f() : new Date().toLocaleDateString('en-CA'); };
  const addD = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
  const up = a => a.slice().sort((x, y) => x - y), q = (a, p) => { const s = up(a); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : null; }, med = a => q(a, .5);
  const avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), pct = (a, b) => b ? Math.round(100 * a / b) : 0, r5 = v => Math.round(v / 5) * 5, r30 = v => Math.max(30, Math.min(300, Math.round(v / 30) * 30));
  const byN = (n, a, b) => n >= b ? 'sure' : n >= a ? 'fair' : 'learning';
  const ex = id => { try{ const f = G('exById'); return (f && f(id)) || {}; }catch(e){ return {}; } }, on = (f, id) => { try{ const g = G(f); return typeof g === 'function' && !!g(id); }catch(e){ return false; } };
  // known = still in the list: a deleted own exercise comes back from exById() as a plain stand-in (name = id, "machine", "chest"), which says nothing about how they train
  const known = id => { const e = ex(id); return !!e.en && e.en !== id; };
  // several muscles at once; an own exercise only gets a pattern from its first muscle, so it is big when they chose two muscles or more
  const isBig = id => { const e = ex(id); return BIGP.includes(e.p) && !(e.custom && Array.isArray(e.mus) && e.mus.length < 2); }, off = k => { try{ const C = G('CoachThinks'); return !!C && C.off().includes(k); }catch(e){ return false; } };
  const clk = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

  // ---------------------------------------------------------------- the records
  // one set as the lifter counts it: the main set with its Right half and its drop stages; brk = a warm-up came before it
  function units(x){ const out = []; let u = null, brk = false;
    (Array.isArray(x.sets) ? x.sets : []).forEach(z => { if(!z || !z.done || z.skip) return; if(z.type === 'W'){ u = null; brk = true; return; }
      if(z.drop){ if(u) u.all.push(z); return; }
      if(z.side === 'R'){ if(u && u.z.side === 'L' && !u.all.some(y => y.side === 'R')) u.all.push(z); return; }
      u = { z, all: [z], brk }; brk = false; out.push(u); });
    return out; }
  const secOf = (id, z) => on('isHold', id) ? Math.min(300, +z.r || 0) + SEC.set : Math.min(SEC.max, (+z.r || 0) * SEC.rep + SEC.set);
  const ends = u => u.all.map(z => +z.at || NaN);
  // ses = the workout it belongs to: with a recording (js/workout-log.js) the rests that were really measured, else worked out from the ticks as above
  function restsOf(x, ses){ if(!x || x.ss || x.attempt) return []; const W = ses && ses.rec ? G('WorkoutLog') : null, xi = W ? ses.exercises.indexOf(x) : -1;
    if(xi >= 0){ const l = W.rows(ses).filter(r => r.xi === xi && r.type !== 'W').sort((a, b) => (a.at || 0) - (b.at || 0)); return l.map((r, i) => i && !r.kind && r.rest > 0 && 'srel'.includes(r.how) ? { i, last: i === l.length - 1, gap: Math.round(r.rest + (r.work || r.w0)), s: r.rest, a: l[i - 1].z, b: r.z, how: r.how } : null).filter(Boolean); }
    const U = units(x), out = [];
    for(let i = 1; i < U.length; i++){ const a = U[i - 1], b = U[i]; if(b.brk) continue; const end = Math.max(...ends(a)), first = Math.min(...ends(b)), gap = (first - end) / 1000;
      if(!(end > 0) || !(first > 0) || !(gap >= GAP[0] && gap <= GAP[1])) continue;
      const work = b.all.filter(z => +z.at - first < 5000).reduce((s, z) => s + secOf(x.exId, z), 0);   // both sides (or all drop stages) ticked at once = all of that work came before the tick
      out.push({ i, last: i === U.length - 1, gap: Math.round(gap), s: Math.max(5, Math.round(gap - work)), a: a.z, b: b.z }); }
    return out; }
  const lifting = s => s.exercises.filter(x => x && x.exId && !x.attempt && !on('isCardio', x.exId) && units(x).length);
  function list(){ const A = G('Away'), n = A && A.reach ? A.reach(DAYS) : DAYS, from = addD(today(), -n); let L = new Set(); try{ const GI = G('GymIntel'); if(GI && GI.light) L = GI.light(); }catch(e){}
    return (G('sessions') || []).filter(s => s && s.date && s.date >= from && Array.isArray(s.exercises) && !s.light && !L.has(s.id) && !(A && A.isOff && A.isOff(s.date))).map(s => ({ s, x: lifting(s) })).filter(o => o.x.length)
      .sort((a, b) => String(a.s.start || a.s.date).localeCompare(String(b.s.start || b.s.date))); }

  // ---------------------------------------------------------------- how they train
  function train_(){ const S = list(); if(S.length < MIN_W) return null; const out = { n: S.length }, C = S.flatMap(o => o.x.map(x => ({ x, u: units(x), d: o.s.date }))), Z = C.flatMap(c => c.u.map((u, i) => ({ z: u.z, id: c.x.exId, last: i === c.u.length - 1, of: c.u.length })));
    // the style's name has one owner, gymStyleRead() (js/gym.js): sets per muscle a week, reps, failure and real rest; an Intensity they picked wins
    let rd = null; try{ rd = G('gymStyleRead') ? G('gymStyleRead')() : null; }catch(e){} const own = (G('profile') || {}).gymStyle;
    out.own = ['low', 'mid', 'high'].includes(own); out.readK = rd ? rd.k : null; out.k = out.own ? own : out.readK; if(!out.k) return null; if(rd) out.perWk = rd.perWk;
    out.sets = med(S.map(o => o.x.reduce((a, x) => a + units(x).length, 0))); out.exs = med(S.map(o => new Set(o.x.map(x => x.exId)).size));
    { const m = S.map(o => +o.s.mins).filter(v => v >= 10 && v <= 240); if(m.length >= MIN_W) out.mins = med(m); }
    const R = Z.filter(o => +o.z.r > 0 && !on('isHold', o.id)).map(o => +o.z.r); if(R.length >= 20){ const a = pct(R.filter(r => r <= 5).length, R.length), c = pct(R.filter(r => r >= 13).length, R.length); out.reps = { lo: q(R, .25), hi: q(R, .75), zones: [a, 100 - a - c, c] }; }
    // failure is only known when they mark it: none marked says nothing about how hard they push
    if(Z.length >= 20){ const F = Z.filter(o => o.z.type === 'F'), many = F.filter(o => o.of >= 2); if(F.length) out.fail = { pct: Math.max(1, pct(F.length, Z.length)), last: many.length >= 8 && many.filter(o => o.last).length >= many.length * .7 };
      const rr = Z.filter(o => o.z.rir != null && o.z.rir !== '' && isFinite(+o.z.rir)).map(o => +o.z.rir); if(rr.length >= Z.length * .3 && rr.length >= 12) out.rir = med(rr); }
    // the weight from set to set inside an exercise: same · up (lighter first) · down (heaviest first, then back off)
    { const P = { same: 0, up: 0, down: 0, mixed: 0 }; let n = 0; C.forEach(c => { const w = c.u.map(u => +u.z.w || 0); if(w.length < 2 || w.some(v => !(v > 0))) return; n++;
        const d = w.slice(1).map((v, i) => (v - w[i]) / w[i]).map(v => Math.abs(v) <= .02 ? 0 : Math.sign(v)); P[d.every(v => !v) ? 'same' : d.every(v => v >= 0) ? 'up' : d.every(v => v <= 0) ? 'down' : 'mixed']++; });
      if(n >= 8){ const [k, v] = Object.entries(P).sort((a, b) => b[1] - a[1])[0]; out.load = { k: k !== 'mixed' && v >= n * .55 ? k : 'mixed', pct: pct(v, n) }; } }
    // how a lift goes up from one workout to the next (same machine set-up): more reps at the same weight, or more weight
    { const by = {}; let kg = 0, rp = 0; C.forEach(c => { const k = [c.x.exId, JSON.stringify(c.x.cv || 0), c.x.att || ''].join('|'), sg = on('gymIsAssist', c.x.exId) ? -1 : 1, t = c.u.map(u => ({ w: (+u.z.w || 0) * sg, r: +u.z.r || 0 })).filter(z => z.r > 0).sort((a, b) => b.w - a.w || b.r - a.r)[0]; if(!t || on('isHold', c.x.exId)) return;
        const p = by[k]; if(p){ if(t.w > p.w) kg++; else if(t.w === p.w && t.r > p.r) rp++; } by[k] = t; });
      if(kg + rp >= 8){ const s = rp / (kg + rp); out.prog = { k: s >= .65 ? 'reps' : s <= .35 ? 'load' : 'both', kg, reps: rp }; } }
    const K_ = Z.filter(o => known(o.id)); if(K_.length >= 20){ out.big = pct(K_.filter(o => isBig(o.id)).length, K_.length); const M = S.filter(o => o.x.every(x => known(x.exId)) && o.x.some(x => isBig(x.exId)) && o.x.some(x => !isBig(x.exId)));
      const st = o => o.x.map(x => ({ x, t: Math.min(...units(x).map(u => Math.min(...ends(u)))) })).sort((a, b) => a.t - b.t || 0)[0].x; if(M.length >= MIN_W){ const f = M.filter(o => isBig(st(o).exId)).length; out.first = f >= M.length * .7 ? 'big' : f <= M.length * .3 ? 'small' : null; }
      const K = { free: ['barbell', 'dumbbell', 'kettlebell'], machine: ['machine'], cable: ['cable'], body: ['bodyweight'], band: ['band'] }; out.gear = Object.entries(K).map(([k, l]) => ({ k, pct: pct(K_.filter(o => l.includes(ex(o.id).e)).length, K_.length) })).filter(g => g.pct >= 3); }
    // extras they use in a fifth of their workouts or more (and at least 3): warm-ups, drop sets, supersets, one side at a time, half reps, negatives
    { const all = o => o.x.flatMap(x => x.sets.filter(z => z && z.done)), H = { warm: o => all(o).some(z => z.type === 'W'), drop: o => all(o).some(z => z.drop), ss: o => o.x.some(x => x.ss), side: o => all(o).some(z => z.side), half: o => all(o).some(z => +z.hr > 0), neg: o => all(o).some(z => +z.ng > 0) };
      out.extras = Object.entries(H).map(([k, f]) => ({ k, n: S.filter(f).length })).filter(e => e.n >= 3 && e.n >= S.length * .2).sort((a, b) => b.n - a.n).map(e => ({ ...e, pct: pct(e.n, S.length) })); }
    if(S.length >= 8){ const c = {}; C.forEach(k => { c[k.x.exId] = (c[k.x.exId] || 0) + 1; }); const v = Object.values(c), share = v.filter(n => n >= 4).reduce((a, b) => a + b, 0) / C.length; out.variety = { k: share >= .7 ? 'steady' : share <= .4 ? 'changes' : 'some', n: v.length }; }
    // the split, from the muscles each workout's sets really trained (DAY_SETS, js/data/gym.js). A pull day with some shoulder work is still a pull day: two thirds decide
    { const D = G('DAY_SETS'), n = {}; if(D){ S.forEach(o => { const sc = { push: 0, pull: 0, legs: 0 }; o.x.forEach(x => { if(!known(x.exId)) return; const u = units(x).length; Object.entries(ex(x.exId).mu || {}).forEach(([m, v]) => Object.keys(sc).forEach(k => { if((D[k] || []).includes(m)) sc[k] += v * u; })); });
          const up_ = sc.push + sc.pull, all = up_ + sc.legs; if(!all) return; const k = sc.legs / all > .6 ? 'legs' : sc.legs / all > .2 ? 'full' : sc.push / up_ >= .65 ? 'push' : sc.push / up_ <= .35 ? 'pull' : 'upper'; n[k] = (n[k] || 0) + 1; });
        const N = S.length, h = (...l) => l.reduce((a, k) => a + (n[k] || 0), 0) / N;
        out.split = h('full') >= .6 ? 'full' : ['push', 'pull', 'legs'].every(k => h(k) >= .15) && h('push', 'pull', 'legs') >= .75 ? 'ppl' : h('upper') >= .25 && h('legs', 'full') >= .2 && h('upper', 'legs', 'full') >= .75 ? 'ul' : null; } }
    { const cut = addD(today(), -28), a = S.filter(o => o.s.date >= cut), b = S.filter(o => o.s.date < cut), m = l => med(l.map(o => o.x.reduce((n, x) => n + units(x).length, 0)));
      if(a.length >= 4 && b.length >= 6 && Math.abs(m(a) - m(b)) >= Math.max(3, m(b) * .25)) out.lately = { now: m(a), was: m(b) }; }
    out.sure = byN(S.length, 8, 16); return out; }

  // ---------------------------------------------------------------- how they rest
  function rows(){ const R = []; list().forEach((o, si) => o.x.forEach((x, xi) => restsOf(x, o.s).forEach(r => R.push({ ...r, id: x.exId, si, c: si + '.' + xi, d: o.s.date, t: +x.rest || 0 })))); return R; }
  // the difference of two groups, only when it is clear: 15 s or more apart and over the noise (2 standard errors)
  function clear(a, b){ if(a.length < 8 || b.length < 8) return null; const v = l => { const m = avg(l); return l.reduce((s, x) => s + (x - m) ** 2, 0) / (l.length - 1) / l.length; }, d = avg(a) - avg(b); return Math.abs(d) >= 15 && Math.abs(d) >= 2 * Math.sqrt(v(a) + v(b)) ? r5(d) : null; }
  const sizeOf = s => s >= 150 ? 'long' : s < 90 ? 'short' : 'mid';
  function rest_(){ const R = rows(), w = new Set(R.map(r => r.si)).size; if(R.length < 12 || w < MIN_W) return null;
    const out = { n: R.length, w, s: r5(med(R.map(r => r.s))) }; out.size = sizeOf(out.s);
    const part = f => { const l = R.filter(f); return l.length >= 8 ? { s: r5(med(l.map(r => r.s))), n: l.length } : null; }; out.big = part(r => known(r.id) && isBig(r.id)); out.small = part(r => known(r.id) && !isBig(r.id));
    // against the timer that ran: cut = started 15 s (20 %) or more before it ended; over = 30 s (30 %) or more after, so walking back to the bar is still "on time"
    { const T = R.filter(r => r.t > 0); if(T.length >= 12){ const c = pct(T.filter(r => r.t - r.s > Math.max(15, r.t * .2)).length, T.length), v = pct(T.filter(r => r.s - r.t > Math.max(30, r.t * .3)).length, T.length), on_ = 100 - c - v;
        out.timer = { cut: c, on: on_, over: v, set: med(T.map(r => r.t)), kind: c >= 50 ? 'cut' : v >= 50 ? 'over' : on_ >= 50 ? 'on' : 'mixed' }; } }
    // each rest against their usual one on that exercise, so a day of curls is never read as "shorter rests"
    const by = {}; R.forEach(r => (by[r.id] = by[r.id] || []).push(r)); Object.values(by).forEach(l => { const m = med(l.map(r => r.s)); l.forEach(r => { r.x = r.s - m; r.k = l.length >= 4 ? r.s / m : null; }); });
    const K = R.filter(r => r.k != null); if(K.length >= 20){ const iq = q(K.map(r => r.k), .75) - q(K.map(r => r.k), .25); out.even = iq <= .3 ? 'even' : iq >= .65 ? 'varies' : null; }
    { const cards = {}; R.forEach(r => (cards[r.c] = cards[r.c] || []).push(r)); const d = Object.values(cards).filter(l => l.length >= 2).map(l => l[l.length - 1].s - l[0].s); if(d.length >= 8){ const m = med(d), same = d.filter(v => Math.sign(v) === Math.sign(m)).length; if(Math.abs(m) >= 15 && same >= d.length * .65) out.sets = r5(m); } }
    { const hard = r => r.a.type === 'F' || (r.a.rir != null && r.a.rir !== '' && +r.a.rir === 0), d = clear(K.filter(hard).map(r => r.x), K.filter(r => !hard(r)).map(r => r.x)); if(d) out.fail = d; }
    // from the last set of one exercise to the start of the next (its first set taken off): moving, setting up, waiting for a machine
    { const B = []; list().forEach(o => { const X = o.x.filter(x => !x.ss).map(x => { const z = x.sets.filter(y => y && y.done && +y.at > 0).sort((a, b) => a.at - b.at); return z.length ? { a: +z[0].at, b: +z[z.length - 1].at, w: secOf(x.exId, z[0]) } : null; }).filter(Boolean).sort((a, b) => a.a - b.a);
        for(let i = 1; i < X.length; i++){ const g = (X[i].a - X[i - 1].b) / 1000; if(g >= GAP[0] && g <= 1200) B.push(Math.max(5, g - X[i].w)); } }); if(B.length >= 8) out.between = r5(med(B)); }
    // the reps they lose from set to set at the same weight, rests as they take them
    { const F = []; list().forEach(o => o.x.forEach(x => { const u = units(x).map(k => k.z); if(x.ss || u.length < 2 || on('isHold', x.exId) || u.some(z => !(+z.r > 0) || (+z.w || 0) !== (+u[0].w || 0))) return; F.push((+u[0].r - +u[u.length - 1].r) / (u.length - 1)); })); if(F.length >= 8) out.fade = Math.round(avg(F) * 2) / 2; }
    // what the rest costs, per exercise: AthleteState.lifts() (compared at the same place in the workout)
    { let L = {}; try{ L = G('AthleteState').lifts(); }catch(e){} const l = Object.entries(L); out.cost = l.filter(([, v]) => v.restCost).map(([id, v]) => ({ id, ...v.restCost })).sort((a, b) => b.reps - a.reps); out.holds = l.filter(([, v]) => v.restOk).sort((a, b) => b[1].n - a[1].n).map(([id, v]) => ({ id, ...v.restOk })); }
    { const cut = addD(today(), -28), d = clear(R.filter(r => r.d >= cut).map(r => r.x), R.filter(r => r.d < cut).map(r => r.x)); if(d) out.lately = d; }
    out.sure = R.length >= 60 && w >= 10 ? 'sure' : R.length >= 25 && w >= 6 ? 'fair' : 'learning'; return out; }

  // kept until the workouts, the profile, the day or the light sessions change
  let KP = {}; const ver = () => { let v = {}; try{ v = G('AthleteState').versions() || {}; }catch(e){} const p = G('profile') || {}, s = G('sessions') || [], z = s[s.length - 1] || {}; return [today(), s.length, z.id, z.vol, v.sessions || 0, v.exCustom || 0, p.gymStyle || '', JSON.stringify(p.away || 0)].join('|'); };
  const kept = (n, f) => () => { const k = ver(); if(KP[n] && KP[n].k === k) return KP[n].v; let v = null; try{ v = f(); }catch(e){ console.warn('style', n, e); } KP[n] = { k, v }; return v; };
  const train = kept('t', train_), rest = kept('r', rest_), restRows = kept('w', rows);

  // the rest timer of a NEW card: what they usually take on that exercise (6+ rests in 3+ workouts), else on lifts of that size once the app is fairly sure.
  // An exercise where shorter rests cost them reps gets their longer rest, never less than its default: a habit that hurts is not copied.
  // Never under half the exercise's default: who always starts a bit before the bell would otherwise get a shorter timer on every new card, and shorter again after that.
  // Not Right on Resting Style → null (the default). A rest saved in a workout template is theirs and is never touched
  function timer(id){ if(!id || off('rest') || on('isCardio', id)) return null; const l = (restRows() || []).filter(r => r.id === id), r = rest(), low = Math.floor((ex(id).rest || 90) / 60) * 30, t30 = s => Math.max(low, r30(s));
    // Recorder 1.0 step 3 (owner, 24 Dec 2026): the shortest rest that still keeps the reps, once that is known (LiveLearn.need): also under the floor below, for somebody whose reps hold after a real 30 s.
    // Never shorter than what they take themselves (their shorter rests, the lowest quarter): it follows them, it does not rush them
    const own = l.length >= 6 && new Set(l.map(x => x.si)).size >= 3, LL = G('LiveLearn'), nd = own && LL ? LL.need(id) : null; if(nd) return r30(Math.max(nd, q(l.map(x => x.s), .25)));
    const c = r && r.cost.find(x => x.id === id); if(c) return r30(Math.max(ex(id).rest || 90, c.long - SEC.set - 24));
    if(own) return t30(med(l.map(x => x.s)));
    const p = r && r.sure !== 'learning' ? (isBig(id) ? r.big : r.small) : null; return p ? t30(p.s) : null; }

  // ---------------------------------------------------------------- in words
  const xn = id => { const f = G('exName'); return typeof f === 'function' ? f(id) : ex(id).en || id; }, sgn = d => T_(d > 0 ? 'styLonger' : 'styShorter', { n: Math.abs(d) });
  const icon = (k, s) => { const f = G('svgIcon'); return typeof f === 'function' ? f(k, s || 18, 2) : ''; };
  const row = (l, v, note, bar) => ({ l: T_(l), v, note: note || '', bar });
  // the one line of About You (also the coaches' answer without AI); the numbers stay in sub, so the Monday review does not call every new number news
  function trainLine(){ const o = train(); return o ? { text: T_('styLine_' + o.k), sub: o.perWk ? T_('styLineN', { n: o.perWk, w: o.n }) : T_('styFromW', { n: o.n }) } : null; }
  const rirTxt = n => T_(n <= 0 ? 'styRir0' : n === 1 ? 'styRir1' : 'styRir', { n });
  function trainRows(o){ const L = [];
    if(o.own && o.readK && o.readK !== o.k) L.push(row('styYours', T_('styT_' + o.k), T_('styYoursN', { k: T_('styT_' + o.readK) })));
    if(o.perWk) L.push(row('styVol', T_('styVolV', { n: o.perWk }), [T_('stySetsN', { n: o.sets }), T_('styExsN', { n: o.exs }), o.mins ? T_('styMinN', { n: o.mins }) : ''].filter(Boolean).join(' · ') + ' ' + T_('styPerW')));
    if(o.reps) L.push(row('styReps', T_(o.reps.lo === o.reps.hi ? 'styRepsOne' : 'styRepsV', { a: o.reps.lo, b: o.reps.hi }), '', { c: 'seq', p: o.reps.zones.map((v, i) => [T_('styZ' + i), v]) }));
    if(o.fail) L.push(row('styFail', T_('styPct', { p: o.fail.pct }), [o.fail.last ? T_('styFailLast') : '', o.rir != null ? rirTxt(o.rir) : ''].filter(Boolean).join(' · '))); else if(o.rir != null) L.push(row('styRirL', rirTxt(o.rir)));
    if(o.load) L.push(row('styLoad', T_('styLoad_' + o.load.k), T_('styLoadN_' + o.load.k)));
    if(o.prog) L.push(row('styProg', T_('styProg_' + o.prog.k), T_('styProgN', { a: o.prog.reps, b: o.prog.kg })));
    if(o.big != null) L.push(row('styBig', T_('styPct', { p: o.big }), T_('styBigN') + (o.first ? ' ' + T_('styFirst_' + o.first) : '')));
    if(o.gear && o.gear.length > 1) L.push(row('styGear', '', '', { c: 'list', p: o.gear.slice().sort((a, b) => b.pct - a.pct).map(g => [T_('styGear_' + g.k), g.pct]) }));
    if(o.split) L.push(row('stySplit', T_('stySplit_' + o.split)));
    if(o.extras && o.extras.length) L.push(row('styExtras', '', T_('styExtrasN', { l: o.extras.map(e => T_('styX_' + e.k) + ' ' + e.pct + '%').join(' · ') })));
    if(o.variety) L.push(row('styVar', T_('styVar_' + o.variety.k), T_('styVarN', { n: o.variety.n })));
    if(o.lately) L.push(row('styLately', T_(o.lately.now > o.lately.was ? 'styLateMore' : 'styLateLess'), T_('styLateN', { a: o.lately.now, b: o.lately.was })));
    return L; }
  function restRowsTxt(o){ const L = [];
    if(o.big && o.small && Math.abs(o.big.s - o.small.s) >= 10){ L.push(row('styRBig', clk(o.big.s))); L.push(row('styRSmall', clk(o.small.s))); }
    if(o.timer) L.push(row('styRTimer', '', T_('styRTN', { t: clk(o.timer.set) }), { c: 'div', p: [[T_('styRCut'), o.timer.cut], [T_('styROn'), o.timer.on], [T_('styROver'), o.timer.over]] }));
    if(o.even) L.push(row('styREven', T_('styREven_' + o.even), T_('styREvenN')));
    if(o.sets) L.push(row('styRSets', sgn(o.sets), T_(o.sets > 0 ? 'styRSetsUp' : 'styRSetsDn')));
    if(o.fail) L.push(row('styRFail', sgn(o.fail), T_('styRFailN')));
    if(o.between) L.push(row('styRBtw', clk(o.between), T_('styRBtwN')));
    if(o.fade != null) L.push(row('styRFade', o.fade <= 0 ? T_('styRFade0') : T_(o.fade === 1 ? 'styRFade1' : 'styRFadeN', { n: o.fade }), T_('styRFadeS')));
    o.cost.slice(0, 2).forEach(c => L.push(row('styRCost', T_(c.reps === 1 ? 'styRCost1' : 'styRCostN', { n: c.reps }), T_('styRCostS', { x: xn(c.id), a: clk(c.short), b: clk(c.long) }))));
    if(o.holds.length) L.push(row('styRHold', '', T_('styRHoldN', { l: o.holds.slice(0, 3).map(h => xn(h.id)).join(' · ') })));
    if(o.lately) L.push(row('styLately', sgn(o.lately), T_(o.lately > 0 ? 'styRLateUp' : 'styRLateDn')));
    return L; }

  // ---------------------------------------------------------------- the two cards
  // list = one bar per kind (how much of each, one colour); seq / div = one bar in parts, each part named with its number under it
  const barHtml = b => b.c === 'list' ? `<ul class="stylist">${b.p.map(([l, v]) => `<li><span>${E(l)}</span><div aria-hidden="true"><i style="width:${v}%"></i></div><b>${v}%</b></li>`).join('')}</ul>`
    : `<div class="stybar ${b.c}" aria-hidden="true">${b.p.map(([, v], j) => v > 0 ? `<i class="k${j}" style="flex:${v} 1 0"></i>` : '').join('')}</div><ul class="stykey ${b.c}">${b.p.map(([l, v], j) => v > 0 ? `<li><i class="k${j}" aria-hidden="true"></i>${E(l)} <b>${v}%</b></li>` : '').join('')}</ul>`;
  function card(key, ic, title, head, say, L, o, n){ const conf = { learning: 'low', fair: 'medium', sure: 'high' }[o.sure];
    return `<section class="card stycard" data-sty="${key}"><div class="styhd"><span class="thkic" aria-hidden="true">${icon(ic)}</span><div><h3>${E(title)}</h3><p class="styhead">${E(head)}</p></div></div><p class="stysay">${E(say)}</p>`
      + `<ul class="styrows">${L.map(r => `<li><div class="styl"><span>${E(r.l)}</span>${r.v ? `<b>${E(r.v)}</b>` : ''}</div>${r.bar ? barHtml(r.bar) : ''}${r.note ? `<small>${E(r.note)}</small>` : ''}</li>`).join('')}</ul>`
      + `<div class="styft"><small>${E(n + ' · ' + T_('thkSure', { c: T_('thkConf_' + conf) }))}</small><div class="stybtns">${key === 'tstyle' ? `<button type="button" class="thkoff" data-thkfix="tstyle">${E(T_('thkFix'))}</button>` : ''}<button type="button" class="thkoff" data-thkoff="${key}">${E(T_('thkForget'))}</button></div></div></section>`; }
  function cards(){ const a = off('tstyle') ? null : train(), b = off('rest') ? null : rest(), h = [];
    if(a) h.push(card('tstyle', 'gym', T_('styTT'), T_('styT_' + a.k), T_('styS_' + a.k), trainRows(a), a, T_('styFromW', { n: a.n })));
    if(b) h.push(card('rest', 'clock', T_('styRT'), T_('styRSize_' + b.size, { t: clk(b.s) }), T_('styRSay' + (b.timer ? '_' + b.timer.kind : '')), restRowsTxt(b), b, T_('styFromR', { n: b.n, w: b.w })));
    // not enough yet: what to do, never an empty space (nothing for somebody who does not train with the app, or who said it is not right)
    const any = (G('sessions') || []).length > 0, tip = !any || off('rest') ? '' : a && !b ? 'styNoRest' : !a && !b && !off('tstyle') ? 'styNone' : ''; if(tip) h.push(`<p class="hint styhint">${E(T_(tip))}</p>`);
    return { html: h.join(''), keys: [a && 'tstyle', b && 'rest'].filter(Boolean) }; }

  // ---------------------------------------------------------------- for the coaches (English, short; long = the look-up trainingStyle)
  const KN = { low: 'low volume, high intensity', mid: 'in between', high: 'high volume, lower intensity' }, GN = { free: 'free weights', machine: 'machines', cable: 'cables', body: 'body weight', band: 'bands' };
  function ai(long){ const out = [], a = off('tstyle') ? null : train(), b = off('rest') ? null : rest(), j = l => l.filter(Boolean).join(', ');
    if(a) out.push('training style (their records): ' + j([KN[a.readK || a.k] + (a.own && a.readK && a.readK !== a.k ? ` (they chose ${KN[a.k]})` : ''), `${a.sets} working sets over ${a.exs} exercises${a.mins ? ` in about ${a.mins} min` : ''}`, a.reps && `mostly ${a.reps.lo}-${a.reps.hi} reps`, a.fail && `${a.fail.pct}% of sets to failure${a.fail.last ? ' (mostly the last one)' : ''}`,
      a.load && a.load.k !== 'mixed' && { same: 'the same weight on every set', up: 'lighter first, building up', down: 'heaviest set first, then lighter' }[a.load.k], a.prog && { reps: 'goes up in reps before weight', load: 'goes up in weight before reps', both: 'goes up in reps and weight in turn' }[a.prog.k],
      ...(long ? [a.rir != null && `usually ${a.rir} reps in reserve`, a.reps && `sets by reps: 1-5 ${a.reps.zones[0]}%, 6-12 ${a.reps.zones[1]}%, 13+ ${a.reps.zones[2]}%`, a.big != null && `${a.big}% of sets on compound lifts${a.first ? `, ${a.first === 'big' ? 'compound' : 'single-muscle'} lifts first` : ''}`, a.gear && a.gear.length && a.gear.map(g => `${GN[g.k]} ${g.pct}%`).join(' / '),
        a.split && { full: 'full body workouts', ppl: 'push / pull / legs split', ul: 'upper / lower split' }[a.split], a.extras.length && 'uses ' + a.extras.map(e => `${{ warm: 'warm-up sets', drop: 'drop sets', ss: 'supersets', side: 'one side at a time', half: 'half reps', neg: 'negatives' }[e.k]} in ${e.pct}% of workouts`).join(' and '),
        a.variety && { steady: 'keeps the same exercises', some: 'keeps a core and changes the rest', changes: 'changes exercises often' }[a.variety.k], a.lately && `lately ${a.lately.now} sets a workout, before ${a.lately.was}`, `from ${a.n} workouts, ${a.sure}`] : [])]));
    if(b) out.push('resting style (estimated from when they tick sets, the set itself taken off): ' + j([`about ${clk(b.s)} between sets${b.big && b.small ? ` (compound lifts ${clk(b.big.s)}, single-muscle lifts ${clk(b.small.s)})` : ''}`, b.timer && { cut: `usually starts before the rest timer ends (${b.timer.cut}%)`, on: 'mostly follows the rest timer', over: `usually rests longer than the timer (${b.timer.over}%)`, mixed: 'sometimes under, sometimes over the timer' }[b.timer.kind],
      b.fail && `${Math.abs(b.fail)} s ${b.fail > 0 ? 'longer' : 'shorter'} after a set to failure`, ...(long ? [b.sets && `rests get ${Math.abs(b.sets)} s ${b.sets > 0 ? 'longer' : 'shorter'} from the first to the last set`, b.between && `about ${clk(b.between)} between exercises`, b.fade != null && `loses about ${b.fade} reps per set at the same weight`,
        ...b.cost.slice(0, 3).map(c => `${ex(c.id).en || c.id}: about ${c.reps} more reps lost after ${clk(c.short)} than after ${clk(c.long)} from set to set`), b.holds.length && 'reps hold after shorter rests on ' + b.holds.slice(0, 4).map(h => ex(h.id).en || h.id).join(' and '), b.lately && `lately ${Math.abs(b.lately)} s ${b.lately > 0 ? 'longer' : 'shorter'} than before`, `from ${b.n} rests in ${b.w} workouts, ${b.sure}`] : [])])
      + '; use these rests in plans, longer where short rests cost them reps');
    return out; }

  return { train, rest, timer, restsOf, trainLine, cards, card, ai, _clear(){ KP = {}; } };
})();
