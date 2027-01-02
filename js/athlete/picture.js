// Learning 1.0 batch 6 · the Athlete Picture: ONE place that joins what the app has worked out about the person, each fact with where it
// came from (src), how sure it is (sure: learning | fair | sure) and the day it was built (at). The owners stay where they are (AthleteProfile's
// learned half, AthleteState, RECOVERY+, the scorecard, CoachThinks); this module only READS and joins them, and the readers read it:
// AthleteProfile.learned() (the Athlete Profile page's How Sure and the coaches' "learned" part), About You (CoachThinks: the how-sure word
// under a line), the Monday review ("now sure about…") and the answer checker (AthleteGuard.certain: a coach that sounds certain where the
// app is not). The user's own corrections win (CoachThinks.fixes: src 'you', sure 'sure'); a line they said is not right is left out.
// Food Track · Gym Buddy — plain browser script, after thinks.js. Nothing is saved; rebuilt at most once a minute (or when the day changes).
//   AthletePicture.facts() → [{ key, value, src, sure, at, fixed? }]     get(key) → fact | null     sure(key) → 'learning' | 'fair' | 'sure' | null
//   snap() → { key: sure } (for "what changed this week")                 nowSure(prev) → [key] facts that became 'sure' since prev

const AthletePicture = (() => {
  const G = n => { try{ return (0, eval)(n); }catch(e){ return undefined; } };
  const today = () => { const f = G('todayKey'); return typeof f === 'function' ? f() : new Date().toLocaleDateString('en-CA'); };
  const CONF = { low: 'learning', medium: 'fair', high: 'sure' };
  const byN = (n, a, b) => n >= b ? 'sure' : n >= a ? 'fair' : 'learning';
  // CoachThinks keys ↔ picture keys (a correction or "Not Right" on About You applies here too)
  const THK = { exp: 'experience', days: 'trainsPerWeek', recov: 'recoverySpeed', maint: 'maintenanceKcal', pace: 'weightTrendKgWeek', effort: 'usualEffort', cook: 'cooking', tstyle: 'trainingStyle', rest: 'restingStyle' };
  let C = null;

  function build(){ const out = [], at = today(), add = (key, value, src, sure, x) => { if(value == null || value === '' || (Array.isArray(value) && !value.length)) return; out.push({ key, value, src, sure, at, ...(x || {}) }); };
    // 1. the Athlete Profile's learned half (its conf becomes how sure)
    let bg = []; try{ const P = G('AthleteProfile'); bg = P && P.background ? P.background() : []; }catch(e){}
    bg.forEach(f => { if(f.key === 'recoveryByMuscle' || f.key === 'maintenanceKcal') return; add(f.key, f.value, f.src, CONF[f.conf] || 'learning'); });
    // 2. maintenance as its range (batch 3)
    try{ const S = G('AthleteState'), m = S && S.maintenance ? S.maintenance() : null; if(m && m.kcal) add('maintenanceKcal', { kcal: m.kcal, lo: m.lo, hi: m.hi }, 'diary + weigh-ins', m.sure || 'fair'); }catch(e){}
    // 3. RECOVERY+: personal recovery speed and extra-work tolerance per muscle group, each with its own how sure
    try{ const R = G('RecoveryPlus'), p = R && R.snapshot ? (R.snapshot() || {}).personal || {} : {};
      Object.entries(p.groups || {}).forEach(([g, x]) => { if(x && x.basis !== 'start') add('recovery:' + g, x.f, 'RECOVERY+ (workouts' + (x.basis === 'workouts_and_ratings' ? ' + soreness ratings' : '') + ')', x.sure || 'learning'); });
      Object.entries(p.tolerance || {}).forEach(([g, x]) => { if(x && x.level !== 'normal') add('tolerance:' + g, x.level, 'soreness check-ins', byN(x.n, 3, 5)); }); }catch(e){}
    // 4. the scorecard: how right the app has been (so the coaches know how far to trust its own numbers) and the optional food ↔ lifting link
    try{ const SC = G('AthleteScore'); if(SC){ const w = SC.weight(); if(w && w.n >= 3) add('weightSuggestions', { rate: w.rate, n: w.n }, 'scorecard (next-weight suggestions checked)', byN(w.n, 5, 15));
      const r = SC.recovery(); if(r && r.n >= 3) add('recoveryModel', { rate: r.rate, n: r.n }, 'scorecard (recovery estimates checked)', byN(r.n, 5, 15));
      const fl = SC.foodLink ? SC.foodLink() : null; if(fl) add('fuelLift', fl, 'scorecard + complete food days', 'sure'); const sl = SC.sleepLink ? SC.sleepLink() : null; if(sl) add('sleepLift', sl, 'scorecard + sleep they logged', 'sure'); const ml = SC.mealLink ? SC.mealLink() : null; if(ml) add('mealLift', ml, 'scorecard + Meal Rhythm', 'sure'); } }catch(e){}
    // the Training Style and Resting Style cards (js/athlete/style.js)
    try{ const Y = G('AthleteStyle'); if(Y){ const a = Y.train(), b = Y.rest(); if(a) add('trainingStyle', { k: a.k, ...(a.perWk ? { perWeek: a.perWk } : {}) }, a.own ? 'you' : 'workouts (last 12 weeks)', a.own ? 'sure' : a.sure); if(b) add('restingStyle', { seconds: b.s, size: b.size }, 'when sets are ticked (last 12 weeks)', b.sure); } }catch(e){}
    // 5. the user's corrections win; what they said is not right is left out
    let fx = {}, off = []; try{ const CT = G('CoachThinks'); if(CT){ fx = CT.fixes(); off = CT.off(); } }catch(e){}
    const drop = new Set(off.map(k => THK[k]).filter(Boolean));
    const res = out.filter(f => !drop.has(f.key));
    Object.entries(fx).forEach(([k, v]) => { const key = THK[k]; if(!key || !v) return; const i = res.findIndex(f => f.key === key), val = key === 'maintenanceKcal' ? { kcal: +v.v } : key === 'trainsPerWeek' ? +v.v : v.v;
      const f = { key, value: val, src: 'you', sure: 'sure', at: v.at || at, fixed: true }; if(i > -1) res[i] = f; else res.push(f); });
    return res; }
  function sig(){ const s = G('sessions'), d = G('dayLog'), w = G('weights'), p = G('profile') || {};
    return [today(), Array.isArray(s) ? s.length : 0, d ? Object.keys(d).length : 0, w ? Object.keys(w).length : 0, JSON.stringify(p.thinksFix || {}).length, JSON.stringify(p.thinksOff || {}).length].join('|'); }
  function facts(){ const k = sig(), now = Date.now(); if(C && C.k === k && now - C.t < 6e4) return C.v; const v = build(); C = { k, t: now, v }; return v; }
  // the readers below go through the module's own object, so a test can stand in for facts()
  const get = key => API.facts().find(f => f.key === key) || null;
  const sure = key => { const f = get(key); return f ? f.sure : null; };
  function snap(){ const o = {}; API.facts().forEach(f => { o[f.key] = f.sure; }); return o; }
  // facts that are 'sure' now and were not in prev (a snap() from an earlier day)
  function nowSure(prev){ const p = prev && typeof prev === 'object' ? prev : {}; return API.facts().filter(f => f.sure === 'sure' && !f.fixed && p[f.key] && p[f.key] !== 'sure').map(f => f.key); }
  const API = { facts, get, sure, snap, nowSure, _clear(){ C = null; } };
  return API;
})();
