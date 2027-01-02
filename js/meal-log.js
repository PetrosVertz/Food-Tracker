// Meal Rhythm, part 1: the food and supplement recorder (owner, 2 Jan 2027: "the food and supplement recorder"). Hidden: no screen, no question.
// Food Track · Gym Buddy — plain browser script, after workout-log.js (its gym partner). Plan and owner messages: docs/meal-rhythm/PLAN.md.
//
// How it watches: saveLog() (js/wire/03-fridge-today.js) is the one door every change of the diary goes through, so sync() compares the diary with how it
// looked at the save before and writes down what is different (added, corrected, deleted, put back, moved to another day). Whoever made the change (a tap, Undo,
// a coach) does not matter. Only HOW a food was added is told (via()), because the diary itself does not show it. Supplements: setTakes() and the coach's
// "tick a supplement" card tell supp() before they save.
//
// On the entry: e.rec, small, synced and in backups like the rest of it (absent on older entries, never filled in later):
//   { at, h?, t?, g0?, k0? }   at  the minute it was really logged (minutes since 1970)
//     h  how: s Log Food (search or browse) · b scanned · c Food Coach · p Food Coach, from a photo · m a saved meal · h a food tapped on the Food Library home · q Quick Add
//        y Copy Yesterday · f Fill My Macros · l the amount window · r a recipe serving · u used from the fridge
//     t  where its time comes from: absent = logged as they ate · 1 = they picked the time · 2 = the app filled it in (so it says nothing about when they eat)
//     g0 the amount before their first correction · k0 the calories before they corrected only the nutrition
// On a supplement day: suppLog[day].rec = { supplement id: the minute it was really ticked }.
// The history goes to Store.big 'mlog:<the day it happened>' (this device, not in backups), the newest 90 days, as [minute, code, id, …]:
//   + added [id, day, how] · - deleted [id, day, name, kcal] · < put back [id, day] · > moved [id, from, to] · e corrected [id, day, a | t | n, before, after] · s ticked [supplement id, day] · x unticked
const MealLog = (() => {
  const BIG = 'mlog:', KEEP = 90, MAX = 500, NEAR = 20, MORN = 300;
  const G = n => { try{ return (0, eval)(n); }catch(e){ return undefined; } };
  const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d), minute = () => Math.floor(Date.now() / 6e4), dayOf = m => new Date(m * 6e4).toLocaleDateString('en-CA');
  const hm = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m && +m[1] < 24 ? +m[1] * 60 + +m[2] : null; };
  let P = null, VIA = null, H = null; const GONE = new Map(), SGONE = new Map();   // P: the diary at the last save { id → { d, t, g, k, x } }; GONE: what was deleted since the app was opened

  const snap = (e, d) => ({ d, t: e.time, g: e.amt, k: e.kcal, x: [e.p, e.c, e.f].join('|') });
  function read(log){ const m = new Map(); Object.keys(log || {}).forEach(d => { if(isDay(d) && Array.isArray(log[d])) log[d].forEach(e => { if(!e || typeof e !== 'object' || !e.id) return; m.set(m.has(e.id) ? d + '/' + e.id : e.id, [e, d]); }); }); return m; }
  const base = log => { const m = new Map(); read(log).forEach(([e, d], k) => m.set(k, snap(e, d))); return m; };

  // ---------------------------------------------------------------- the history (this device only)
  function put(...evs){ if(!evs.length) return; const B = (G('Store') || {}).big; if(!B || !B.put) return; const k = BIG + dayOf(minute());
    if(!H || H.k !== k){ const was = B.get ? B.get(k) : null; H = { k, e: was && Array.isArray(was.e) ? was.e.slice() : [] }; }
    H.e.push(...evs); if(H.e.length > MAX) H.e.splice(0, H.e.length - MAX);
    Promise.resolve(B.put(k, { e: H.e.slice() })).then(() => { const l = B.list(BIG); l.slice(0, Math.max(0, l.length - KEEP)).forEach(x => B.del(x)); }).catch(() => {}); }

  // when it was eaten, in minutes since 1970. A time after midnight on a diary day means the night that ends that day when it was logged then
  function eaten(e, d){ const m = hm(e.time); if(m == null || !isDay(d)) return null; const [y, mo, da] = d.split('-').map(Number), a = Math.floor(new Date(y, mo - 1, da, 0, m).getTime() / 6e4), b = a + 1440, at = e.rec && e.rec.at;
    return at && m < MORN && Math.abs(at - b) < Math.abs(at - a) ? b : a; }

  // ---------------------------------------------------------------- writing down
  // how the foods saved next are added; holds until the tap that said it is over. o.set = they picked the time; o.of = the entry this one replaces
  function via(h, o){ const v = VIA = { h, ...(o || {}) }; Promise.resolve().then(() => { if(VIA === v) VIA = null; }); }
  function stamp(e, d, now){ const v = VIA || {}, was = v.of && (P.get(v.of) || GONE.get(v.of)), r = { at: now, ...(v.h ? { h: v.h } : {}) }, e0 = eaten({ time: e.time, rec: r }, d);
    if(was && was.r){ const k = { ...was.r }; if(k.g0 == null && was.g !== e.amt) k.g0 = was.g; return k; }
    if(e0 != null && Math.abs(now - e0) > NEAR) r.t = v.set === true ? 1 : v.set === false ? 2 : d === dayOf(now) ? 1 : 2; return r; }
  function sync_(log){ const now = minute(); if(!P) P = base((G('Store') || { load: () => ({}) }).load('dayLog', {}));
    Object.keys(log).forEach(d => { if(isDay(d) && Array.isArray(log[d])) log[d].forEach(e => { if(e && typeof e === 'object' && !e.id){ const f = (G('Store') || {}).newId; if(f) e.id = f(); } }); });
    const cur = read(log), ev = [], next = new Map();
    P.forEach((p, k) => { if(cur.has(k)) return; GONE.set(k, { ...p, r: p.r }); ev.push([now, '-', k, p.d, String(p.n || '').slice(0, 40), Math.round(+p.k || 0)]); });
    cur.forEach(([e, d], k) => { const p = P.get(k);
      if(!p){ if(e.rec && GONE.has(k)){ GONE.delete(k); ev.push([now, '<', k, d]); } else { e.rec = stamp(e, d, now); GONE.delete(k); ev.push([now, '+', k, d, e.rec.h || '']); } }
      else { const r = { ...(e.rec || {}) }, o = p.r || {}; let ch = false; if(r.g0 == null && o.g0 != null) r.g0 = o.g0; if(r.k0 == null && o.k0 != null) r.k0 = o.k0;   // Undo may put back a copy from before the correction
        if(p.d !== d) ev.push([now, '>', k, p.d, d]);
        if(p.g !== e.amt){ ch = true; ev.push([now, 'e', k, d, 'a', p.g, e.amt]); if(r.g0 == null) r.g0 = p.g; else if(r.g0 === e.amt) delete r.g0; }
        else if(p.k !== e.kcal && Math.abs((+e.kcal || 0) - (+p.k || 0)) > 2){ ch = true; ev.push([now, 'e', k, d, 'n', p.k, e.kcal]); if(r.k0 == null) r.k0 = p.k; else if(r.k0 === e.kcal) delete r.k0; }
        if(p.t !== e.time){ ch = true; ev.push([now, 'e', k, d, 't', p.t, e.time]); r.t = 1; }
        if(ch){ if(Object.keys(r).length) e.rec = r; else delete e.rec; } } });
    cur.forEach(([e, d], k) => { const s = snap(e, d); s.n = e.name; if(e.rec) s.r = e.rec; next.set(k, s); }); P = next; if(GONE.size > 300) [...GONE.keys()].slice(0, 100).forEach(k => GONE.delete(k)); put(...ev); }
  // before every save of the diary. A fault here never stops a save
  function sync(log){ try{ if(log && typeof log === 'object') sync_(log); }catch(e){ console.warn('meal recorder', e); P = null; } }
  // a supplement day just before it is saved: the takes before and after
  function supp(rec, d, id, before, after){ try{ if(!rec || !isDay(d)) return; const a = (before || []).length, b = (after || []).length, now = minute(), key = d + '/' + id + '/' + JSON.stringify(after || []); if(a === b) return;
      const r = { ...(rec.rec || {}) }; if(b > a){ r[id] = SGONE.get(key) || now; SGONE.delete(key); put([now, 's', id, d]); } else { if(r[id]) SGONE.set(d + '/' + id + '/' + JSON.stringify(before), r[id]); if(!b) delete r[id]; put([now, 'x', id, d]); }
      if(Object.keys(r).length) rec.rec = r; else delete rec.rec; }catch(e){ console.warn('meal recorder', e); } }
  { const S = G('Store'); if(S && S.onChange) S.onChange((n, ch, how) => { if(n === 'dayLog' && how !== 'save'){ P = null; GONE.clear(); } }); }   // an import or the online copy changed the diary underneath: it is read again, nobody "added" those foods now

  // ---------------------------------------------------------------- reading it (the one door for everybody else)
  // is the time of this entry when they really ate? true (logged as they ate, or they picked the time) · false (the app filled it in) · null (from before the recorder)
  const sure = e => { const r = e && e.rec; return !r || !r.at ? r && r.t === 1 ? true : null : r.t !== 2; };
  // a diary day: n foods, rec = how many were recorded, live = logged within the day's own hours as they ate (%), late = logged on a later day, fixed = corrected, how = { code: n }
  function day(d, log){ const l = ((log || G('dayLog') || {})[d] || []).filter(e => e && typeof e === 'object'), o = { n: l.length, rec: 0, live: 0, picked: 0, filled: 0, late: 0, fixed: 0, how: {} };
    l.forEach(e => { const r = e.rec; if(!r || !r.at) return; o.rec++; if(r.t === 1) o.picked++; else if(r.t === 2) o.filled++; else o.live++; if(r.at - (eaten({ time: '23:59' }, d) || 0) > MORN) o.late++; if(r.g0 != null || r.k0 != null) o.fixed++; if(r.h) o.how[r.h] = (o.how[r.h] || 0) + 1; }); return o; }
  // the minute of the day a supplement was really taken: live ticks only, a tick added for an earlier day says nothing → minute | null; undefined = from before the recorder
  function took(d, id, log){ const v = (log || G('suppLog') || {})[d] || {}, tk = ((v.takes || {})[id] || []), at = (v.rec || {})[id], m = hm(tk[tk.length - 1]); if(!tk.length) return null; if(!at) return undefined; const s = eaten({ time: tk[tk.length - 1], rec: { at } }, d); return s != null && Math.abs(at - s) <= 180 ? m : null; }
  // the last n days in numbers (the Beta profiler): how they log
  function stats(n){ const out = { days: 0, foods: 0, recorded: 0, asTheyAte: 0, timePicked: 0, timeFilledIn: 0, onALaterDay: 0, corrected: 0, how: {} }, L = G('dayLog') || {}, from = dayOf(minute() - (n || 30) * 1440);
    Object.keys(L).filter(d => isDay(d) && d >= from).forEach(d => { const o = day(d, L); if(!o.n) return; out.days++; out.foods += o.n; out.recorded += o.rec; out.asTheyAte += o.live; out.timePicked += o.picked; out.timeFilledIn += o.filled; out.onALaterDay += o.late; out.corrected += o.fixed; Object.entries(o.how).forEach(([k, v]) => { out.how[k] = (out.how[k] || 0) + v; }); }); return out; }
  // the one owner of "what is a meal": times (minutes, sorted or not) under 45 minutes apart are one meal → [{ at, last }]. Readers: js/know.js, js/athlete/usage.js, js/athlete/mealflow.js
  function meals(mins){ const out = []; mins.slice().sort((a, b) => a - b).forEach(m => { const l = out[out.length - 1]; if(!l || m - l.last > 45) out.push({ at: m, last: m }); else l.last = m; }); return out; }
  const history = d => { const B = (G('Store') || {}).big, v = B && B.get && B.get(BIG + d); return v && Array.isArray(v.e) ? v.e : []; };
  return { sync, via, supp, sure, day, took, stats, meals, history, eaten, KEEP };
})();
