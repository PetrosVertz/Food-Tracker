// Workout Rhythm (docs/recorder-v1/PLAN.md, step 4; owner, 24 Dec 2026): what the recorded workouts (sessions[].rec, js/workout-log.js) say about the whole hour, not only the sets.
// Food Track · Gym Buddy — plain browser script, after livelearn.js. Read-only, nothing saved. Only recorded workouts of the last 12 weeks that were mostly ticked live; no light weeks, no Away days.
// A part is only said when it is clear (enough workouts on both sides and over the noise: two standard errors), else it is absent, never guessed.
//
//   read() → { n, sure, mins, split: { lift, rest, move, pause } %, fade: { min, pct }, swaps: [{ tpl, from, to, n }], hour: { best, pct }, busy: { from, to, extra }, side: { less, reps },
//              warm: { sets, secs, pct? }, pain: [{ g, exId, n }] } | null
//   forecast(list) → the minutes a workout will take them: list = [{ exId, sets, reps, rest, ss }] (a saved workout's exercises), from their own set lengths, rests and moves, corrected by how
//              the last ones really went | null (under 5 recorded workouts)
//   Readers: the Workout Rhythm card on the Athlete Profile page (card(), "Not Right" key `flow`), the coaches (ai(), look-up trainingStyle), the start list (forecast), the check-in `swapplan`, the profile export.
const WorkoutFlow = (() => {
  const G = n => { try{ return (0, eval)(n); }catch(e){ return undefined; } }, on = (f, ...a) => { try{ const g = G(f); return typeof g === 'function' ? g(...a) : undefined; }catch(e){ return undefined; } };
  const T_ = (k, o) => { const f = G('t'); return typeof f === 'function' ? f(k, o) : k; }, xn = id => on('exName', id) || id;
  const avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; }, clip = (v, a, b) => Math.max(a, Math.min(b, v));
  const DAYS = 84, MIN = 5, byN = n => n >= 16 ? 'sure' : n >= 8 ? 'fair' : 'learning';
  // the difference of two groups when it is over the noise, else null
  function clear(a, b, n, least){ if(a.length < n || b.length < n) return null; const v = l => { const m = avg(l); return l.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, l.length - 1) / l.length; }, d = avg(a) - avg(b); return Math.abs(d) >= least && Math.abs(d) >= 2 * Math.sqrt(v(a) + v(b)) ? d : null; }
  function list(){ const W = G('WorkoutLog'), A = G('Away'); let L = new Set(); try{ L = G('GymIntel').light(); }catch(e){} if(!W) return []; const from = new Date(Date.now() - (A && A.reach ? A.reach(DAYS) : DAYS) * 864e5).toLocaleDateString('en-CA');
    return (G('sessions') || []).filter(s => s && s.rec && s.rec.v === 1 && s.rec.t && !s.rec.part && +s.rec.live >= 50 && s.date >= from && Array.isArray(s.exercises) && !s.light && !L.has(s.id) && !(A && A.isOff && A.isOff(s.date))).sort((a, b) => String(a.start).localeCompare(String(b.start))).map(s => ({ s, t: s.rec.t, R: W.rows(s) })); }

  function read_(){ const S = list(); if(S.length < MIN) return null; const out = { n: S.length, sure: byN(S.length) };
    const tot = o => o.t.pre + o.t.lift + o.t.rest + o.t.move + o.t.pause; out.mins = Math.round(med(S.map(o => (tot(o) + (o.t.post || 0)) / 60)));
    { const a = { lift: avg(S.map(o => o.t.lift / tot(o))), rest: avg(S.map(o => o.t.rest / tot(o))), move: avg(S.map(o => (o.t.move + o.t.pre) / tot(o))) }; Object.keys(a).forEach(k => { a[k] = Math.round(a[k] * 100); }); a.pause = Math.max(0, 100 - a.lift - a.rest - a.move); out.split = a; }
    // each first set of an exercise against their usual one on it (estimated strength, a slow climb over the weeks taken off): the material for the next three
    const P = []; S.forEach((o, k) => { const seen = new Set(), t0 = Date.parse(o.s.start), h = new Date(o.s.start).getHours(); o.R.slice().sort((a, b) => (a.at || 0) - (b.at || 0)).forEach(r => { if(r.type === 'W') return; const e = on('isHold', r.exId) ? 0 : on('e1rm', +r.z.w, +r.z.r, r.exId); if(!(e > 0)) return; const key = r.exId + '|' + r.n; if(seen.has(key)) return; seen.add(key); P.push({ k, key, first: r.n === 1, id: r.exId, m: r.z.at ? (r.z.at - (+o.s.clock0 || t0)) / 6e4 : null, h, l: Math.log(e), warm: o.R.some(q => q.type === 'W' && q.exId === r.exId) }); }); });
    { const by = {}; P.forEach(p => (by[p.key] = by[p.key] || []).push(p)); Object.values(by).forEach(l => { if(l.length < 4) return; const mx = avg(l.map(p => p.k)), my = avg(l.map(p => p.l)), sxx = l.reduce((a, p) => a + (p.k - mx) ** 2, 0), b = sxx ? l.reduce((a, p) => a + (p.k - mx) * (p.l - my), 0) / (sxx + 50) : 0; l.forEach(p => { p.d = p.l - my - b * (p.k - mx); }); }); }
    const Q = P.filter(p => p.d != null);
    // from which minute on the same sets go clearly worse than when they come earlier: the minute that splits their sets best
    { let top = 0; [30, 40, 50, 60, 75].forEach(M => { const a = Q.filter(p => p.m != null && p.m >= M).map(p => p.d), b = Q.filter(p => p.m != null && p.m < M).map(p => p.d), d = clear(a, b, 12, .025); if(d == null || d >= 0) return; const v = d * d * a.length * b.length / (a.length + b.length); if(v > top){ top = v; out.fade = { min: M, pct: Math.round(-d * 100) }; } }); }
    { const part = h => h < 12 ? 'morning' : h < 17 ? 'midday' : 'evening', by = {}; Q.filter(p => p.first).forEach(p => { const k = part(p.h); by[k] = by[k] || { s: new Set(), d: [] }; by[k].s.add(p.k); by[k].d.push(p.d); }); const l = Object.entries(by).filter(([, v]) => v.s.size >= 4).sort((a, b) => avg(b[1].d) - avg(a[1].d));
      if(l.length >= 2){ const rest = l.slice(1).flatMap(x => x[1].d), d = clear(l[0][1].d, rest, 8, .02); if(d != null) out.hour = { best: l[0][0], pct: Math.round(d * 100) }; } }
    // walking to the next exercise takes longer at some hours: a sign of waiting for a machine
    { const by = {}; S.forEach(o => { const h = new Date(o.s.start).getHours(), k = Math.floor(h / 2) * 2, l = o.R.filter(r => r.kind === 1 && r.rest > 0 && r.how !== 'p').map(r => r.rest); if(l.length) (by[k] = by[k] || []).push(avg(l)); }); const E = Object.entries(by).filter(([, l]) => l.length >= 4).sort((a, b) => avg(b[1]) - avg(a[1]));
      if(E.length >= 2){ const d = clear(E[0][1], E.slice(1).flatMap(x => x[1]), 4, 45); if(d != null) out.busy = { from: +E[0][0], to: +E[0][0] + 2, extra: Math.round(d / 5) * 5 }; } }
    // left against right, only where each side was typed on its own: which one loses more reps from the first to the last pair at the same weight
    { const D = []; S.forEach(o => o.s.exercises.forEach(x => { const L = [], R = []; (x.sets || []).forEach(z => { if(!z || !z.done || z.type === 'W' || z.drop || !(+z.r > 0)) return; if(z.side === 'L') L.push(z); else if(z.side === 'R') R.push(z); }); const n = Math.min(L.length, R.length); if(n < 2 || L[0].w !== L[n - 1].w || R[0].w !== R[n - 1].w || L[0].w !== R[0].w) return; if(L.slice(0, n).every((z, i) => z.r === R[i].r)) return D.push(0); D.push((L[0].r - L[n - 1].r) - (R[0].r - R[n - 1].r)); }));
      if(D.length >= 8){ const m = avg(D), sd = Math.sqrt(D.reduce((a, v) => a + (v - m) ** 2, 0) / (D.length - 1) / D.length); if(Math.abs(m) >= .5 && Math.abs(m) >= 2 * sd) out.side = { less: m > 0 ? 'L' : 'R', reps: Math.round(Math.abs(m) * 10) / 10 }; } }
    { const w = S.filter(o => Array.isArray(o.s.rec.warm)); if(w.length >= 3){ out.warm = { sets: med(w.map(o => o.s.rec.warm[0])), secs: med(w.map(o => o.s.rec.warm[1])), n: w.length }; const both = k => Q.some(p => p.key === k && p.warm) && Q.some(p => p.key === k && !p.warm), F = Q.filter(p => p.first && both(p.key)), d = clear(F.filter(p => p.warm).map(p => p.d), F.filter(p => !p.warm).map(p => p.d), 6, .02); if(d != null) out.warm.pct = Math.round(d * 100); } }
    { const c = {}; S.forEach(o => { const seen = new Set(); (o.s.rec.pain || []).forEach(p => { const k = p[0] + '|' + p[2]; if(!p[2] || seen.has(k)) return; seen.add(k); c[k] = (c[k] || 0) + 1; }); }); const l = Object.entries(c).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ g: k.split('|')[0], exId: k.split('|')[1], n })); if(l.length) out.pain = l.slice(0, 3); }
    { const l = swaps(); if(l.length) out.swaps = l; } return out; }
  // the same swap in each of the last 3 workouts (or more) started from a saved workout that still has the old exercise
  function swaps(){ const out = []; (G('tpls') || []).forEach(tp => { if(!tp || !Array.isArray(tp.exercises)) return; const from = (G('sessions') || []).filter(s => s && s.tplId === tp.id && s.rec).sort((a, b) => String(b.start).localeCompare(String(a.start))); if(from.length < 3) return;
      const w = s => (s.rec.ch && s.rec.ch.w) || []; w(from[0]).forEach(([a, b]) => { if(!tp.exercises.some(e => e.exId === a) || tp.exercises.some(e => e.exId === b)) return; let n = 0; for(const s of from){ if(w(s).some(q => q[0] === a && q[1] === b)) n++; else break; } if(n >= 3) out.push({ tpl: tp.id, name: tp.name || '', from: a, to: b, n }); }); }); return out; }

  // ---------------------------------------------------------------- how long will it take
  const repsOf = r => { const m = String(r || '').match(/\d+/g); return m ? avg(m.slice(0, 2).map(Number)) : 10; };
  function know(S){ const by = {}, all = { rest: [], pace: [], move: [] }; S.forEach(o => o.R.forEach(r => { if(r.type === 'W') return; const e = by[r.exId] = by[r.exId] || { rest: [], work: [] }; if(r.rest > 0 && !r.kind && r.how !== 'p'){ e.rest.push(r.rest); all.rest.push(r.rest); } if(r.work > 0){ e.work.push(r.work); if(+r.z.r > 0 && !on('isHold', r.exId)) all.pace.push(r.work / r.z.r); } if(r.kind === 1 && r.rest > 0 && r.how !== 'p') all.move.push(r.rest); }));
    return { by, rest: med(all.rest), pace: all.pace.length >= 8 ? med(all.pace) : 4, move: all.move.length >= 5 ? med(all.move) : 150, pre: med(S.map(o => o.t.pre)) || 60 }; }
  function raw(K, l){ let s = K.pre; l.forEach((x, i) => { const e = K.by[x.exId] || { rest: [], work: [] }, ex = on('exById', x.exId) || {}, n = Math.max(1, +x.sets || 3), sides = x.uni ? 2 : 1, work = e.work.length >= 3 ? med(e.work) : on('isHold', x.exId) ? repsOf(x.reps) + 5 : repsOf(x.reps) * K.pace + 5, rest = e.rest.length >= 3 ? med(e.rest) : +x.rest || ex.rest || K.rest || 90;
      s += (i ? (x.ss && l[i - 1].ss === x.ss ? 20 : K.move) : 0) + n * work * sides + (n - 1) * rest; }); return s / 60; }
  const asList = s => s.exercises.map(x => ({ exId: x.exId, sets: (x.sets || []).filter(z => z && z.done && z.type !== 'W' && !z.drop && z.side !== 'R').length, reps: med((x.sets || []).filter(z => z && +z.r > 0).map(z => +z.r)) || 10, rest: x.rest, ss: x.ss, uni: (x.sets || []).some(z => z && z.side) }));
  // corr: how the last ten really went against the same sum, each worked out from the workouts before it; err: how far off that was, in minutes
  function model(){ const S = list(); if(S.length < MIN) return null; const real = o => (o.t.pre + o.t.lift + o.t.rest + o.t.move + o.t.pause) / 60, C = []; S.forEach((o, i) => { if(i < 3 || i < S.length - 10) return; const v = raw(know(S.slice(0, i)), asList(o.s)); if(v > 5) C.push([real(o) / v, v, real(o)]); }); const K = know(S), corr = C.length >= 2 ? clip(med(C.map(c => c[0])), .6, 1.6) : 1;
    return { K, corr, n: S.length, err: C.length ? med(C.map(c => Math.abs(c[1] * corr - c[2]))) : null }; }
  function forecast(l){ const m = kept('m', model); if(!m || !Array.isArray(l) || !l.length) return null; const x = l.filter(e => e && e.exId && !on('isCardio', e.exId)); if(!x.length || (m.err != null && m.err > 15)) return null; return Math.max(5, Math.round(raw(m.K, x) * m.corr)); }

  let KP = {}; const S_ = G('Store'); if(S_ && S_.onChange) S_.onChange(n => { if(['sessions', 'exCustom', 'profile', 'tpls'].includes(n)) KP = {}; });
  function kept(k, f){ const s = G('sessions') || [], z = s[s.length - 1] || {}, v = [s.length, z.id, on('todayKey'), (G('tpls') || []).length].join('|'); if(!KP[k] || KP[k].v !== v){ let r = null; try{ r = f(); }catch(e){ console.warn('flow', k, e); } KP[k] = { v, r }; } return KP[k].r; }
  const read = () => kept('r', read_), off = () => { try{ return G('CoachThinks').off().includes('flow'); }catch(e){ return false; } };

  // ---------------------------------------------------------------- the card and the words
  const clk = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0'), hr = h => String(h % 24).padStart(2, '0') + ':00', part = g => on('ML', g) || g;
  function rows(o){ const L = [], row = (l, v, note, bar) => L.push({ l: T_(l), v: v || '', note: note || '', bar }), s = o.split;
    row('flwSplit', '', T_('flwSplitN'), { c: 'seq', p: [[T_('flwLift'), s.lift], [T_('flwRest'), s.rest], [T_('flwMove'), s.move], ...(s.pause >= 2 ? [[T_('flwPause'), s.pause]] : [])] });
    if(o.fade) row('flwFade', T_('flwFadeV', { n: o.fade.min }), T_('flwFadeN', { p: o.fade.pct }));
    if(o.hour) row('flwHour', T_('flwHour_' + o.hour.best), T_('flwHourN', { p: o.hour.pct }));
    if(o.busy) row('flwBusy', hr(o.busy.from) + ' – ' + hr(o.busy.to), T_('flwBusyN', { t: clk(o.busy.extra) }));
    if(o.side) row('flwSide', T_('flwSide_' + o.side.less), T_('flwSideN', { n: o.side.reps }));
    if(o.warm) row('flwWarm', T_(o.warm.sets === 1 ? 'flwWarm1' : 'flwWarmV', { n: o.warm.sets, t: clk(o.warm.secs) }), o.warm.pct ? T_(o.warm.pct > 0 ? 'flwWarmUp' : 'flwWarmDn', { p: Math.abs(o.warm.pct) }) : '');
    (o.pain || []).forEach(p => row('flwPain', part(p.g), T_('flwPainN', { x: xn(p.exId), n: p.n }))); (o.swaps || []).slice(0, 2).forEach(w => row('flwSwap', '', T_('flwSwapN', { a: xn(w.from), b: xn(w.to), n: w.n, w: w.name })));
    return L; }
  function card(){ const o = off() ? null : read(), A = G('AthleteStyle'); return o && A && A.card ? A.card('flow', 'gauge', T_('flwT'), T_('flwHead', { n: o.mins }), T_('flwSay'), rows(o), o, T_('flwFrom', { n: o.n })) : ''; }
  // for the coaches (English): the short line goes with every question about training, the rest only in the look-up trainingStyle
  function ai(long){ const o = off() ? null : read(); if(!o) return []; const e = id => (on('exById', id) || {}).en || id, L = [`workouts take about ${o.mins} min`]; if(o.fade) L.push(`the same sets go about ${o.fade.pct}% worse after minute ${o.fade.min}: put what matters most before it`);
    (o.pain || []).forEach(p => L.push(`${p.g} complained on ${e(p.exId)} in ${p.n} workouts`));
    if(long){ L.push(`time: lifting ${o.split.lift}%, resting ${o.split.rest}%, between exercises ${o.split.move}%, paused ${o.split.pause}%`); if(o.hour) L.push(`strongest in the ${o.hour.best} (about ${o.hour.pct}%)`); if(o.busy) L.push(`about ${o.busy.extra} s longer to get to the next exercise when starting ${hr(o.busy.from)}-${hr(o.busy.to)} (perhaps a busy gym)`); if(o.side) L.push(`the ${o.side.less === 'L' ? 'left' : 'right'} side loses about ${o.side.reps} more reps over an exercise`);
      if(o.warm) L.push(`warm-up: ${o.warm.sets} sets, ${clk(o.warm.secs)} until the first working set${o.warm.pct ? `, first sets ${Math.abs(o.warm.pct)}% ${o.warm.pct > 0 ? 'better' : 'worse'} with one` : ''}`); (o.swaps || []).forEach(w => L.push(`swapped ${e(w.from)} for ${e(w.to)} the last ${w.n} times in "${w.name}"`));
      const f = (G('tpls') || []).slice(0, 8).map(tp => [tp.name, forecast(tp.exercises)]).filter(x => x[1]); if(f.length) L.push('expected length: ' + f.map(x => `"${x[0]}" ${x[1]} min`).join(', '));
      const C = G('LiveLearn'), ids = C ? [...new Set((G('sessions') || []).slice(-8).flatMap(s => (s.exercises || []).map(x => x.exId)))] : [], c = ids.map(id => [id, C.curve(id)]).filter(x => x[1]).sort((a, b) => b[1].n - a[1].n).slice(0, 4); if(c.length) L.push('share of the reps that comes back after a rest: ' + c.map(([id, v]) => `${e(id)} ${Object.entries(v.by).map(([s, k]) => `${clk(+s)} ${Math.round(k * 100)}%`).join(' / ')}`).join('; ')); }
    return ['workout rhythm (recorded live): ' + L.join(', ')]; }
  return { read, swaps, forecast, card, ai, _: { model }, _clear(){ KP = {}; } };
})();
