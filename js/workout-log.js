// The workout recorder (owner, 24 Dec 2026: "a hidden counter … to have a full view of the workout", "record the whole workout"). Hidden: no screen, no question.
// Food Track · Gym Buddy — plain browser script, after gym.js. Plan and owner messages: docs/recorder-v1/PLAN.md.
//
// How it watches: saveG('act') (js/wire/04-gym.js) is the one door every change of the live workout goes through, so sync() compares the workout with how it
// looked at the save before and writes down what is different (added, removed, swapped, ticked, corrected …). Whoever made the change (a tap, Undo, a coach) does not
// matter. Only four things are told directly because the workout itself does not show them: rest skipped / ±15 s / the bell, the numbers a set showed, a pain mark.
//
// Live: active.tl = { v, t0 (ms), e: [[seconds since t0, code, …]], st? (how they were at the start), part? (the recorder started in the middle) }. Codes:
//   a added [exId] · d removed [exId] · w swapped [from, to] · m moved [exId] · x ended [exId] · k skipped [exId] · o reopened [exId] · c rest setting [exId, s]
//   s set ticked [set id, exId, type + side, w, r, shown w, shown r] · f the same, but filled in by End Workout · u unticked [set id] · e corrected [set id, w, r]
//   g what the Gym Coach suggested when the exercise began [exId, w, r, act] · r rest timer [s] · + changed by [s] · - skipped · ! rang on time
//   p pain mark [group, level, exId, set id] · h app hidden for [s] · l app opened again after it was closed · q finished ['you' | 'auto' | 'asked']
// Saved with the workout: ses.rec, small, synced and in backups like the rest of it (absent on older workouts, never filled in later):
//   { v: 1, s: { set id: [rest s | null, how, set length s | null, kind, shown] }, t: { pre, lift, rest, move, pause, post } seconds, live: 0-100,
//     st?: { r: { group: hours left }, lv, eat, kc, caf, d: { group: days } }, ch?: { a, d, w }, fix?, warm?: [sets, s], pain?: [[group, level, exId, set id]], part? }
//   how   s = they pressed Skip and went · r = they went when it rang · e = estimated (the tick minus the set itself) · l = went late, estimated · p = a pause
//         b = ticked together with the set before (says nothing) · f = filled in at the end · 1 = the first set
//   kind  0 same exercise · 1 another exercise · 2 after a warm-up set · 3 superset partner      shown  1 = did what the grey numbers said · [w, r] = they said this
//   hr    is kept free for a watch (heart rate); nothing writes or reads it yet.
// The full timeline goes to Store.big 'wlog:<day>:<id>' (this device, not in backups), the newest 60 workouts.
const WorkoutLog = (() => {
  const V = 1, KEEP = 60, MAX = 900, REP = 3, SETUP = 10, BIG = 'wlog:';
  const G = n => { try{ return (0, eval)(n); }catch(e){ return undefined; } };
  const call = (n, ...a) => { try{ const f = G(n); return typeof f === 'function' ? f(...a) : undefined; }catch(e){ return undefined; } };
  const num = v => v === '' || v == null || !isFinite(+v) ? null : +v, kind = z => (z.drop ? 'D' : z.type || 'N') + (z.side || '');
  let L = null; const TOLD = new Map();   // L: the workout as it was at the last save { id, cards, rt, kn }

  // ---------------------------------------------------------------- writing down (live)
  const put = (a, ms, ...ev) => { const E = a.tl.e; if(E.length >= MAX && !'sfuq'.includes(ev[0])) return null; const x = [Math.max(0, Math.round((ms - a.tl.t0) / 1000)), ...ev]; E.push(x); return x; };
  const card = x => ({ x, id: x.exId, end: !!x.ended, rest: +x.rest || 0, ids: (x.sets || []).filter(z => z && z.done).map(z => z.id) });
  const val = z => z.w + '|' + z.r;
  function base(a){ const kn = new Map(); a.exercises.forEach(x => (x.sets || []).forEach(z => { if(z && z.done) kn.set(z.id, val(z)); })); return { id: a.id, cards: a.exercises.map(card), rt: a.restT ? a.restT.end : null, kn }; }
  function begin(a){ const now = Date.now(), t0 = Date.parse(a.start) || now, mid = a.exercises.some(x => (x.sets || []).some(z => z && z.done));
    a.tl = { v: V, t0, e: [], ...(a.exercises.length ? { p: a.exercises.map(x => x.exId) } : {}), ...(mid ? { part: Math.round((now - t0) / 1000) } : {}) };
    if(!mid) setTimeout(() => { try{ if(G('active') === a && a.tl && !a.tl.e.some(e => e[1] === 's')) a.tl.st = before(); const LL = G('LiveLearn'); if(LL) LL.tests(); }catch(e){} }, 1200); }   // (and the rest curve is worked out here, in a quiet moment, not at the first tick)
  // how recovered they were before the first set (RECOVERY+ keeps one picture a day, and the evening's replaces it)
  function before(){ const R = G('RecoveryPlus'), s = R && R.snapshot ? R.snapshot() : null, r = {}; if(!s) return {};
    Object.entries(s.groups || {}).forEach(([g, v]) => { if(v && v.state === 'recovering') r[g] = Math.round(+v.hoursLeft || 0); }); return { r, ...(s.readiness && s.readiness.level && s.readiness.level !== 'unknown' ? { lv: s.readiness.level } : {}) }; }
  function sync_(a, fin){ const now = Date.now();
    if(!a.tl || a.tl.v !== V || !Array.isArray(a.tl.e)){ begin(a); L = base(a); return; }
    if(!L || L.id !== a.id){ if(a.tl.e.length) put(a, now, 'l'); L = base(a); return; }
    const old = L.cards, ref = new Map(old.map(c => [c.x, c])), kn = L.kn; let hit = a.exercises.map(x => ref.get(x) || null);
    if(!hit.some(Boolean)) hit = a.exercises.map((x, i) => old[i] && old[i].id === x.exId ? old[i] : null);   // the workout was read in again: the same cards, new objects
    old.forEach(c => { if(!hit.includes(c)) put(a, now, 'd', c.id); });
    { let top = -1; hit.forEach((c, i) => { if(!c) return; const k = old.indexOf(c); if(k < top) put(a, now, 'm', a.exercises[i].exId); top = Math.max(top, k); }); }
    const ticks = [];
    a.exercises.forEach((x, i) => { const c = hit[i], sets = (x.sets || []).filter(Boolean);
      if(!c) put(a, now, 'a', x.exId); else { if(c.id !== x.exId) put(a, now, 'w', c.id, x.exId); else if((+x.rest || 0) !== c.rest) put(a, now, 'c', x.exId, +x.rest || 0);
        if(!!x.ended !== c.end && !fin) put(a, now, x.ended ? x.skipped ? 'k' : 'x' : 'o', x.exId);
        c.ids.forEach(id => { if(kn.has(id) && !sets.some(z => z.id === id)){ put(a, now, 'u', id); kn.delete(id); } }); }
      sets.forEach(z => { if(!z.done){ if(kn.has(z.id)){ put(a, now, 'u', z.id); kn.delete(z.id); } return; }
        if(!kn.has(z.id)) ticks.push([+z.at || now, x, z]); else if(kn.get(z.id) !== val(z)){ const l = a.tl.e[a.tl.e.length - 1]; if(l && l[1] === 'e' && l[2] === z.id){ l[3] = z.w; l[4] = z.r; } else put(a, now, 'e', z.id, z.w, z.r); }
        kn.set(z.id, val(z)); }); });
    ticks.sort((p, q) => p[0] - q[0]).forEach(([ms, x, z]) => { if(!a.tl.e.some(e => e[1] === 'g' && e[2] === x.exId)){ const s = call('suggestFor', x.exId, x.reps); if(s && s.w != null) put(a, ms, 'g', x.exId, num(s.w), String(s.r == null ? '' : s.r), s.first ? 'first' : s.act || ''); }
      put(a, ms, fin ? 'f' : 's', z.id, x.exId, kind(z), z.w, z.r, ...(TOLD.get(z.id) || [])); TOLD.delete(z.id); });
    if(a.restT && a.restT.end !== L.rt && Math.abs(a.restT.end - now - a.restT.total * 1000) < 3000) put(a, a.restT.end - a.restT.total * 1000, 'r', a.restT.total);
    L.rt = a.restT ? a.restT.end : null; L.cards = a.exercises.map(card); }
  // before every save of the live workout; no workout (finished, thrown away) = nothing to watch. A fault here never stops a workout
  function sync(a){ try{ if(!a || !Array.isArray(a.exercises)){ L = null; TOLD.clear(); return; } sync_(a); }catch(e){ console.warn('recorder', e); } }
  // 'skip' · 'add' (v seconds, end = the timer's new end) · 'ring' (end: only when it really rang then; a phone that was locked rang nothing)
  function rest(what, v, end){ try{ const a = G('active'); if(!a || !a.tl) return; const now = Date.now();
      if(what === 'skip') put(a, now, '-'); else if(what === 'add'){ put(a, now, '+', v); if(L) L.rt = end; } else if(what === 'ring' && now - end < 2500 && !(typeof document !== 'undefined' && document.hidden)) put(a, end, '!'); }catch(e){} }
  // the grey numbers a set showed at the moment it was ticked ('' or a never-done exercise's 0 = nothing was suggested)
  function told(id, w, r){ if(num(w) == null && num(r) == null) return; TOLD.set(id, [num(w), num(r)]); }
  // seconds from the end of a set (its tick time) to the Skip that followed | null (not skipped, or only put away at once)
  function skipped(at){ const a = G('active'); if(!a || !a.tl || !Array.isArray(a.tl.e) || !(at > 0)) return null; const from = (at - a.tl.t0) / 1000, e = a.tl.e.filter(e => e[1] === '-' && e[0] >= from - 1).pop(); return e && e[0] - from >= 12 ? Math.round(e[0] - from) : null; }
  // a muscle marked by the Gym Coach during the workout: tied to the last ticked set. → undo()
  function pain(group, level){ try{ const a = G('active'); if(!a || !a.tl) return () => {}; const z = a.tl.e.filter(e => e[1] === 's').pop(), ev = put(a, Date.now(), 'p', group, level, z ? z[3] : null, z ? z[2] : null);
      return () => { const i = a.tl ? a.tl.e.indexOf(ev) : -1; if(i >= 0) a.tl.e.splice(i, 1); }; }catch(e){ return () => {}; } }

  // ---------------------------------------------------------------- understanding it
  // when a set was really finished: a set unticked to correct it and ticked again keeps its first time; one unticked within 20 s was a slip, so the later tick counts
  function tickAt(E, id){ const u = E.filter(e => e[2] === id && (e[1] === 's' || e[1] === 'f' || e[1] === 'u')); let i = u.length - 1; while(i >= 0 && u[i][1] === 'u') i--; if(i < 0) return null;
    let t = u[i]; for(let k = i - 1; k > 0; k--) if(u[k][1] === 'u'){ const p = u[k - 1]; if(p[1] !== 'u' && u[k][0] - p[0] > 20) t = p; else break; } return t; }
  const secOf = (id, z) => call('isHold', id) ? Math.min(300, +z.r || 0) + 5 : Math.min(100, (+z.r || 0) * REP + (z.drop ? 5 : SETUP));
  const lim = (id, l) => { const h = !!call('isHold', id), n = l.reduce((a, z) => a + (+z.r || 0), 0); return h ? [n * .8, n + 25] : [Math.max(3, n), n * 4.5 + 20 * l.length]; };
  // the sets as a lifter counts them (Left + Right, a set + its drop stages = one), in the order they were really done
  function units(ses, E, t0){ const U = [];
    (ses.exercises || []).forEach((x, xi) => { if(!x || !Array.isArray(x.sets)) return; let u = null, n = 0;
      x.sets.forEach(z => { if(!z || !z.done || z.skip) return; const ev = E && tickAt(E, z.id), t = ev ? ev[0] : +z.at > 0 ? (+z.at - t0) / 1000 : null, o = { z, t, f: !!ev && ev[1] === 'f', told: ev && ev.length > 7 ? [ev[7], ev[8]] : null };
        if(u && (z.drop || (z.side === 'R' && u.z.side === 'L' && !u.all.some(q => q.z.side === 'R' && !q.z.drop)))){ u.all.push(o); return; }
        u = { x, xi, z, id: z.id, type: z.type || 'N', n: z.type === 'W' ? 0 : ++n, all: [o] }; U.push(u); }); });
    U.forEach(u => { const T = u.all.map(o => o.t).filter(t => t != null && isFinite(t)); u.first = T.length ? Math.min(...T) : null; u.end = T.length ? Math.max(...T) : null; u.f = u.all.some(o => o.f); u.told = u.all[0].told;
      const pre = u.all.filter(o => o.t != null && o.t - u.first < 5).map(o => o.z); u.w0 = pre.reduce((s, z) => s + secOf(u.x.exId, z), 0); u.lim = lim(u.x.exId, pre); });
    return U; }
  // one set after another: how long they rested before it, and how the app knows
  function resolve(ses, tl){ const E = tl && Array.isArray(tl.e) ? tl.e : null, t0 = tl ? tl.t0 : Date.parse(ses.start || '') || 0, all = units(ses, E, t0), U = all.filter(u => u.first != null).sort((a, b) => a.first - b.first || a.xi - b.xi), T = E ? E.filter(e => 'r+-!'.includes(e[1])) : [];
    const sum = { pre: 0, lift: 0, rest: 0, move: 0, pause: 0, post: 0 }, c0 = +ses.clock0 > 0 ? (+ses.clock0 - t0) / 1000 : 0; let P = null;
    U.forEach(u => { u.rest = null; u.work = null; let w = u.w0; const inner = u.end - u.first;
      if(!P){ u.how = u.f ? 'f' : '1'; u.kind = 0; sum.pre = Math.max(0, u.first - c0 - w); }
      else { const gap = u.first - P.end, ev = T.filter(e => e[0] >= P.end - 3 && e[0] <= u.first + 1), at = c => { const l = ev.filter(e => e[1] === c); return l.length ? l[l.length - 1][0] : null; }, tm = ev.filter(e => e[1] === 'r' || e[1] === '+').reduce((s, e) => s + e[2], 0) || +P.x.rest || 0, sk = at('-'), rg = at('!');
        u.kind = P.x !== u.x ? (u.x.ss && u.x.ss === P.x.ss ? 3 : 1) : P.type === 'W' && u.type !== 'W' ? 2 : 0; const est = Math.max(5, gap - w);
        if(u.f) u.how = 'f'; else if(gap < Math.max(8, u.lim[0])){ u.how = 'b'; w = Math.max(0, gap); }
        else if(gap > 600 + w || gap - w > tm + 300){ u.how = 'p'; u.rest = est; }
        else { // the rest ended when they pressed Skip, or when it rang, if what is left fits one set. Skip right after the tick only puts the timer away; Skip just before the next tick came after the set
          const end = sk != null && sk - P.end >= 12 ? sk : sk == null ? rg : null, left = end == null ? null : u.first - end;
          if(left != null && left >= u.lim[0] && left <= u.lim[1]){ u.how = end === sk ? 's' : 'r'; u.rest = Math.max(1, end - P.end); u.work = left; w = left; } else { u.how = left != null && left > u.lim[1] ? 'l' : 'e'; u.rest = est; } }
        if(u.rest != null) sum[u.how === 'p' ? 'pause' : u.kind === 1 ? 'move' : 'rest'] += u.rest; }
      sum.lift += w + inner; P = u; });
    if(P && ses.end) sum.post = Math.max(0, (Date.parse(ses.end) - t0) / 1000 - P.end);
    Object.keys(sum).forEach(k => { sum[k] = Math.round(sum[k]); }); return { all, U, sum }; }
  const shown = u => { const s = u.told; if(!s) return 0; const same = (a, b) => a == null || a === num(b); return same(s[0], u.z.w) && same(s[1], u.z.r) ? 1 : s; };
  function build(tl, ses){ const R = resolve(ses, tl), E = tl.e, rec = { v: V, s: {}, t: R.sum };
    R.all.forEach(u => { const r = [u.rest == null ? null : Math.round(u.rest), u.how || 'f', u.work == null ? null : Math.round(u.work), u.kind || 0, shown(u)]; while(r.length > 2 && !r[r.length - 1]) r.pop(); rec.s[u.id] = r; });
    rec.live = R.all.length ? Math.round(100 * R.all.filter(u => u.how && u.how !== 'b' && u.how !== 'f').length / R.all.length) : 0;
    const st = { ...(tl.st || {}), ...around(ses) }; if(Object.keys(st).length) rec.st = st;
    // what they changed: only against a plan, and only what is left of it (added and taken away again = nothing; A → B → C = A → C)
    if(tl.p && tl.p.length){ const has = new Set((ses.exercises || []).map(x => x.exId)), w = {}, a = new Set(), d = new Set();
      E.forEach(e => { if(e[1] === 'w'){ const from = Object.keys(w).find(k => w[k] === e[2]) || e[2]; if(from === e[3]) delete w[from]; else w[from] = e[3]; } else if(e[1] === 'a'){ if(d.has(e[2])) d.delete(e[2]); else a.add(e[2]); } else if(e[1] === 'd'){ if(a.has(e[2])) a.delete(e[2]); else d.add(e[2]); } });
      const ch = { a: [...a].filter(id => has.has(id)), d: [...d].filter(id => !has.has(id)), w: Object.entries(w).filter(([f, t]) => tl.p.includes(f) && has.has(t)) }; Object.keys(ch).forEach(k => { if(!ch[k].length) delete ch[k]; }); if(Object.keys(ch).length) rec.ch = ch; }
    const fix = E.filter(e => e[1] === 'u' || e[1] === 'e').length; if(fix) rec.fix = fix;
    const wu = R.U.filter(u => u.type === 'W'), f = R.U.find(u => u.type !== 'W'); if(wu.length && f) rec.warm = [wu.filter(u => u.first < f.first).length, Math.max(0, Math.round(f.first - f.w0 - Math.max(0, (+ses.clock0 > 0 ? +ses.clock0 - tl.t0 : 0) / 1000)))];
    const p = E.filter(e => e[1] === 'p').map(e => e.slice(2)); if(p.length) rec.pain = p; if(tl.part) rec.part = 1; return rec; }
  // around the workout, from what is logged by the time it ends: the last food and the last caffeine before it (minutes), and the days since each muscle was trained
  function around(ses){ const out = {}, t0 = Date.parse(ses.start || ''); if(!(t0 > 0)) return out; const D = G('dayLog') || {}, SL = G('suppLog') || {}, S = new Date(t0), day = d => d.toLocaleDateString('en-CA'), Y = new Date(t0); Y.setDate(Y.getDate() - 1);
    const mins = (d, tm) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(tm || '')); if(!m) return null; const x = new Date(d); x.setHours(+m[1], +m[2], 0, 0); const v = Math.round((t0 - x) / 6e4); return v >= 0 ? v : null; };
    const food = [], caf = []; [S, Y].forEach(d => { (D[day(d)] || []).forEach(e => { const m = e && mins(d, e.time); if(m == null) return; if(+e.kcal > 40) food.push([m, +e.kcal]); if(/coffee|espresso|cappuccino|energy drink|pre.?workout|καφ[εέ]|εσπρ[εέ]σο|καπουτσ[ιί]νο/i.test(e.name || '')) caf.push(m); });
      const T = (SL[day(d)] || {}).takes || {}; (G('supps') || []).forEach(s => { if(!s || !/^(caffeine|prewo|greentea)$/.test(s.qid || '') && !/caffeine|pre.?workout|καφε[ιΐ]νη/i.test(s.name || '')) return; (T[s.id] || []).forEach(x => { const m = mins(d, x && typeof x === 'object' ? x.time || x.t : x); if(m != null) caf.push(m); }); }); });
    if(food.length){ const m = Math.min(...food.map(f => f[0])); if(m <= 1440){ out.eat = m; out.kc = Math.round(food.filter(f => f[0] <= 240).reduce((a, f) => a + f[1], 0)); } } if(caf.length && Math.min(...caf) <= 720) out.caf = Math.min(...caf);
    const gr = s => new Set((s.exercises || []).filter(x => x && (x.sets || []).some(z => z && z.done && z.type !== 'W')).map(x => (call('exById', x.exId) || {}).m).filter(m => m && m !== 'other')), mine = [...gr(ses)], d = {};
    (G('sessions') || []).filter(s => s && s.id !== ses.id && s.start && Date.parse(s.start) < t0).sort((a, b) => String(b.start).localeCompare(String(a.start))).slice(0, 40).forEach(s => { const g = gr(s); mine.forEach(m => { if(d[m] === undefined && g.has(m)) d[m] = Math.round((new Date(ses.date + 'T12:00:00') - new Date(s.date + 'T12:00:00')) / 864e5); }); });
    if(Object.keys(d).length) out.d = d; return out; }

  // End Workout: a = the live workout, ses = the workout about to be saved (its kept sets), how = true (ended by itself) | 'asked' | falsy
  function finish(a, ses, how){ try{ if(!a || !a.tl) return; sync_(a, true); put(a, Date.now(), 'q', how === true ? 'auto' : how === 'asked' ? 'asked' : 'you'); ses.rec = build(a.tl, ses); keep(ses, a.tl); }catch(e){ console.warn('recorder', e); } finally { delete ses.tl; L = null; TOLD.clear(); } }
  function keep(ses, tl){ const B = (G('Store') || {}).big; if(!B || !B.put) return; Promise.resolve(B.put(BIG + ses.date + ':' + ses.id, { id: ses.id, tl })).then(() => { const k = B.list(BIG); k.slice(0, Math.max(0, k.length - KEEP)).forEach(x => B.del(x)); }).catch(() => {}); }

  // ---------------------------------------------------------------- reading it (the one door for everybody else)
  let C = new WeakMap(); { const S = G('Store'); if(S && S.onChange) S.onChange(n => { if(n === 'sessions' || n === 'exCustom') C = new WeakMap(); }); }
  // rows(ses): every set of a workout, in the order it was done: { xi, exId, id, z, n (its number among the working sets, warm-up 0), type, rest (s | null), how, work (s | null), kind, shown }.
  // With a recording: what was recorded. Without (older workouts): the same, estimated from the tick times. live = the running workout, always worked out fresh
  function rows(ses, live){ if(!ses || !Array.isArray(ses.exercises)) return []; if(!live && C.has(ses)) return C.get(ses); const s = ses.rec && ses.rec.v === V && ses.rec.s, R = resolve(ses, live ? ses.tl : null);
    const out = (s ? R.all : R.U).map(u => { const r = s && s[u.id]; return { xi: u.xi, exId: u.x.exId, id: u.id, z: u.z, all: u.all.map(o => o.z), n: u.n, type: u.type, at: u.first, w0: u.w0, ...(r ? { rest: r[0], how: r[1], work: r[2] == null ? null : r[2] || null, kind: r[3] || 0, shown: r[4] || 0 } : s ? { rest: null, how: 'f', work: null, kind: 0, shown: 0 } : { rest: u.rest == null ? null : Math.round(u.rest), how: u.how, work: u.work == null ? null : Math.round(u.work), kind: u.kind, shown: live ? shown(u) : 0 }) }; });
    if(!live) C.set(ses, out); return out; }
  const timeline = id => { const B = (G('Store') || {}).big, k = B && B.list(BIG).find(x => x.endsWith(':' + id)); return k ? (B.get(k) || {}).tl || null : null; };

  if(typeof document !== 'undefined' && document.addEventListener){ let hid = 0; document.addEventListener('visibilitychange', () => { try{ if(document.hidden){ hid = Date.now(); return; } const a = G('active'); if(hid && a && a.tl && L && L.id === a.id && Date.now() - hid >= 5000) put(a, hid, 'h', Math.round((Date.now() - hid) / 1000)); hid = 0; }catch(e){} }); }
  return { sync, rest, told, skipped, pain, finish, rows, timeline, KEEP, _: { build, resolve, tickAt } };
})();
