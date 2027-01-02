// Beta profiler (pre-release builds): quietly keeps a small log on this device and builds one detailed, readable report of the person's profile,
// habits, training, food and RECOVERY+ behaviour, to export from Settings › User Profile (Beta). It only READS the app's data (never writes it),
// keeps its own small bounded log in Store 'profiler' (device only, never in backups), and sends nothing anywhere: the person taps Export.
// The report is for the owner to read with Claude: summary lines first ("what stands out"), then the numbers, then the recovery forecast journal.
const Profiler = (() => {
  const KEEP_FORECASTS = 120, KEEP_ERRORS = 30, KEEP_DAYS = 120, KEEP_PAGES = 150, KEEP_VERSIONS = 30;
  // read-only access to the app's globals by name (no eval); a missing one is simply undefined
  const GL = {
    profile: () => typeof profile === 'undefined' ? undefined : profile,
    weights: () => typeof weights === 'undefined' ? undefined : weights,
    targets: () => typeof targets === 'undefined' ? undefined : targets,
    settings: () => typeof settings === 'undefined' ? undefined : settings,
    ui: () => typeof ui === 'undefined' ? undefined : ui,
    dayLog: () => typeof dayLog === 'undefined' ? undefined : dayLog,
    foods: () => typeof foods === 'undefined' ? undefined : foods,
    meals: () => typeof meals === 'undefined' ? undefined : meals,
    fridge: () => typeof fridge === 'undefined' ? undefined : fridge,
    suppLog: () => typeof suppLog === 'undefined' ? undefined : suppLog,
    supps: () => typeof supps === 'undefined' ? undefined : supps,
    logPhr: () => typeof logPhr === 'undefined' ? undefined : logPhr,
    foodFix: () => typeof logFix === 'undefined' ? undefined : logFix,   // Engines 1.0 fix 18: the corrections live in logFix (js/today.js), saved as 'foodFix'
    counts: () => typeof AthleteState === 'undefined' || !AthleteState.counts ? undefined : AthleteState.counts,
    sessions: () => typeof sessions === 'undefined' ? undefined : sessions,
    exCustom: () => typeof exCustom === 'undefined' ? undefined : exCustom,
    tpls: () => typeof tpls === 'undefined' ? undefined : tpls,
    gymPlan: () => typeof gymPlan === 'undefined' ? undefined : gymPlan };
  const g = n => { try{ return GL[n] ? GL[n]() : undefined; }catch(e){ return undefined; } };
  const num = v => { const n = parseFloat(v); return isFinite(n) ? n : null; };
  const r1 = v => v === null || v === undefined ? null : Math.round(v * 10) / 10;
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const dayKey = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  // ---------- the small log ----------
  const blank = () => ({ v: 1, since: Date.now(), opens: {}, errors: [], forecasts: [], workouts: [] });
  const load = () => { const m = Store.load('profiler', null); return m && m.v === 1 ? m : blank(); };
  const save = m => { try{ Store.save('profiler', m); }catch(e){} };

  // which pages and windows are used (owner, 2 Jan 2027, to see what could be simpler): only names and counts, on this phone, never what is on them.
  // Saved in the same small log: pages = { page | 'w:<window>': { n times opened, d different days, s seconds on it (pages only), last day } }, pagesSince (ms).
  // Counted in memory and written when the app goes to the background, so it never costs the screen anything.
  const PG = { cur: null, at: 0, add: {} }, okName = k => typeof k === 'string' && /^[a-zA-Z][\w-]{0,30}$/.test(k);
  const bump = k => PG.add[k] || (PG.add[k] = { n: 0, s: 0 });
  function dwell(){ if(PG.cur && PG.at){ const s = (Date.now() - PG.at) / 1000; if(s > 0) bump(PG.cur).s += Math.min(s, 1800); } PG.at = 0; }   // over half an hour on one page = the phone was put down
  function page(k){ try{ if(!okName(k) || k === PG.cur) return; dwell(); PG.cur = k; PG.at = Date.now(); bump(k).n++; }catch(e){} }
  function win(id){ try{ if(okName(id)) bump('w:' + id.replace(/^ov(?=[A-Z])/, '')).n++; }catch(e){} }
  // into the log that is about to be saved; true = there was something to add
  function addPages(m){ const A = Object.entries(PG.add).filter(([, v]) => v.n || v.s >= 1); PG.add = {}; if(!A.length) return false; const P = m.pages && typeof m.pages === 'object' && !Array.isArray(m.pages) ? m.pages : (m.pages = {}), td = dayKey(Date.now()); if(!(m.pagesSince > 0)) m.pagesSince = Date.now();
    A.forEach(([k, v]) => { const o = P[k] && typeof P[k] === 'object' ? P[k] : (P[k] = { n: 0, d: 0, s: 0, last: '' }); o.n = (+o.n || 0) + v.n; if(v.n && o.last !== td){ o.d = (+o.d || 0) + 1; o.last = td; } o.s = Math.round((+o.s || 0) + v.s); });
    const K = Object.keys(P); if(K.length > KEEP_PAGES) K.sort((a, b) => String(P[a].last).localeCompare(String(P[b].last)) || P[a].n - P[b].n).slice(0, K.length - KEEP_PAGES).forEach(k => delete P[k]); return true; }
  function flushPages(){ try{ dwell(); const m = load(); if(addPages(m)) save(m); if(PG.cur && typeof document !== 'undefined' && document.visibilityState === 'visible') PG.at = Date.now(); }catch(e){} }
  // the app versions this phone has run, with the first day of each, so an error can be placed
  function noteVersion(m){ if(typeof VERSION === 'undefined') return; const V = Array.isArray(m.vers) ? m.vers : (m.vers = []); if(!V.length || V[V.length - 1][0] !== VERSION) V.push([VERSION, Date.now()]); m.vers = V.slice(-KEEP_VERSIONS); }

  // a compact copy of RECOVERY+ as it was issued at this moment (so the app can later be checked against what really happened)
  function forecastNow(why){
    try{
      if(typeof RecoveryPlus === 'undefined' || !RecoveryPlus.snapshot) return null;
      const s = RecoveryPlus.snapshot(); if(!s || s.v !== 1) return null;
      const groups = {}; Object.entries(s.groups || {}).forEach(([k, v]) => { groups[k] = { st: v.state, d: v.detail, h: v.hoursLeft === undefined ? null : r1(v.hoursLeft), c: v.conf || null }; });
      const heads = {}; Object.entries(s.muscleHeads || {}).forEach(([k, v]) => { if(v.state !== 'ready' && v.state !== 'unknown') heads[k] = { st: v.state, r: v.remainingHoursRange || null, c: v.confidence || null }; });
      return { at: Date.now(), why, eng: s.engineVersion || null, fresh: s.dataFreshness || null, groups, heads,
        ready: s.readiness ? { l: s.readiness.level, c: s.readiness.conf } : null, overall: s.overall ? { a: s.overall.assessment, c: s.overall.confidence } : null,
        next: s.nextWorkout ? { at: s.nextWorkout.scheduledAt, a: s.nextWorkout.assessment, lim: s.nextWorkout.limitingMuscles || [] } : null,
        sleep: s.support && s.support.sleep ? s.support.sleep.status || null : null, food: s.support && s.support.nutrition ? s.support.nutrition.status || null : null };
    }catch(e){ return null; }
  }

  function tick(why){   // app start / back to the app: count the open, and keep a forecast at most every 6 hours
    try{
      const m = load(), k = dayKey(Date.now());
      m.opens[k] = (m.opens[k] || 0) + 1; noteVersion(m); addPages(m);
      Object.keys(m.opens).sort().slice(0, -KEEP_DAYS).forEach(d => delete m.opens[d]);
      const last = m.forecasts[m.forecasts.length - 1];
      if(!last || Date.now() - last.at > 6 * 3600e3){ const f = forecastNow(why || 'open'); if(f) m.forecasts.push(f); }
      m.forecasts = m.forecasts.slice(-KEEP_FORECASTS); save(m);
    }catch(e){}
  }
  // the same, but only when the phone has nothing else to do (never competes with the screen)
  const tickIdle = why => { const f = () => tick(why); if(typeof requestIdleCallback === 'function') requestIdleCallback(f, { timeout: 15000 }); else setTimeout(f, 1000); };
  function afterWorkout(ses){   // right after a workout is finished: what RECOVERY+ says now, and what the workout was
    try{
      const m = load(), f = forecastNow('workout'); if(f) m.forecasts.push(f);
      m.forecasts = m.forecasts.slice(-KEEP_FORECASTS);
      m.workouts.push({ at: Date.now(), id: ses && ses.id, sets: ses ? (ses.exercises || []).reduce((a, x) => a + x.sets.length, 0) : 0, ...(ses && (ses.skips || []).length ? { skips: ses.skips.length } : {}) });   // 0.7.11 #3: how many exercises were skipped
      m.workouts = m.workouts.slice(-60); save(m);
    }catch(e){}
  }
  function logError(msg, src){ try{ const m = load(); m.errors.push({ at: Date.now(), v: typeof VERSION === 'undefined' ? null : VERSION, msg: String(msg).slice(0, 200), src: String(src || '').slice(0, 120), ...(PG.cur ? { pg: PG.cur } : {}) }); m.errors = m.errors.slice(-KEEP_ERRORS); save(m); }catch(e){} }
  if(typeof window !== 'undefined' && window.addEventListener){
    window.addEventListener('error', e => logError(e.message, (e.filename || '').split('/').pop() + ':' + e.lineno));
    window.addEventListener('unhandledrejection', e => logError('promise: ' + (e.reason && e.reason.message || e.reason), ''));
    document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible'){ if(PG.cur) PG.at = Date.now(); tickIdle('visible'); } else flushPages(); });
    window.addEventListener('pagehide', flushPages);
  }

  // ---------- the report ----------
  // one way to read a set, everywhere below: ok = done; mainSet = counts on its own (not a warm-up, not a drop stage, a Left / Right pair once);
  // kgOf = kg per dumbbell when a total was typed; bodyweight exercises have no kg and still count
  const exOf = id => { try{ return exById(id); }catch(e){ return null; } }, isBw = id => (exOf(id) || {}).e === 'bodyweight';
  const okSet = z => !!z && z.done !== false && !z.skip, mainSet = z => okSet(z) && z.type !== 'W' && !z.drop && z.side !== 'R';
  const kgOf = (x, z) => { try{ return typeof Lat !== 'undefined' ? Lat.unitW(x, z) : +z.w || 0; }catch(e){ return +z.w || 0; } };
  const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
  const att = (f, d) => { try{ const v = f(); return v === undefined ? d : v; }catch(e){ return d; } };
  // seconds from one ticked set to the next in the same exercise (the set itself included); a gap over 10 minutes is a pause, not a rest
  const setGaps = x => { const ts = (x.sets || []).filter(z => mainSet(z) && +z.at > 0).map(z => +z.at).sort((a, b) => a - b), out = []; for(let i = 1; i < ts.length; i++){ const s = (ts[i] - ts[i - 1]) / 1000; if(s >= 20 && s <= 600) out.push(Math.round(s)); } return out; };
  const SEX = { m: 'male', f: 'female' };
  function body(){
    const p = g('profile') || {}, w = g('weights') || {}, keys = Object.keys(w).sort(), vals = keys.map(k => num(w[k] && w[k].kg !== undefined ? w[k].kg : w[k])).filter(v => v !== null);
    const lastK = keys[keys.length - 1], d30 = keys.filter(k => k >= dayKey(Date.now() - 30 * 864e5)), v30 = d30.map(k => num(w[k] && w[k].kg !== undefined ? w[k].kg : w[k])).filter(v => v !== null);
    return { sex: SEX[p.sex] || p.sex || null, heightCm: num(p.height), age: num(p.age), birth: p.birth || p.birthYear || null, typedExperience: p.expSelf || null, trainAt: p.trainAt || null, hasLimits: !!(p.limits && String(p.limits).trim()), goalWeightKg: num((p.goalWeight || {}).kg), strengthGoals: Array.isArray(p.strengthGoals) ? p.strengthGoals.slice(0, 3) : [],
      weighInList: keys.slice(-30).map(k => [k, num(w[k] && w[k].kg !== undefined ? w[k].kg : w[k])]), daysSinceWeighIn: lastK ? Math.round((new Date(dayKey(Date.now()) + 'T12:00:00') - new Date(lastK + 'T12:00:00')) / 864e5) : null, weighIns: keys.length, firstWeighIn: keys[0] || null, lastWeighIn: lastK || null,
      weightKgNow: vals.length ? r1(vals[vals.length - 1]) : null, weightKgFirst: vals.length ? r1(vals[0]) : null, change30dKg: v30.length > 1 ? r1(v30[v30.length - 1] - v30[0]) : null,
      gymStyle: p.gymStyle || null, gymTime: p.gymTime || null, gymReps: p.gymReps || null, rankPick: p.rankPick || null, realStart: p.realStart || null, ormEntries: Array.isArray(p.orm) ? p.orm.length : (p.orm ? Object.keys(p.orm).length : 0) };
  }
  function goals(){
    const t = g('targets') || {}, pick = o => o ? { kcal: num(o.k ?? o.kcal), p: num(o.p), c: num(o.c), f: num(o.f) } : null;
    return { gym: pick(t.gym), rest: pick(t.rest), mode: t.mode || t.goal || null, raw: Object.keys(t).filter(k => !['gym', 'rest'].includes(k)).slice(0, 8).reduce((a, k) => (a[k] = typeof t[k] === 'object' ? '[object]' : t[k], a), {}) };
  }
  function settingsSummary(){
    const s = g('settings') || {}, u = g('ui') || {}, G = s.gx || {};
    return { language: u.lang || null, units: u.units || null, timeFormat: u.timeFmt || 'system', recoveryAdvanced: !!u.recAdv, tabsUse: u.use || null,
      exerciseSettingsMode: s.gxMode || 'unset', exerciseSettings: G, perExerciseOverrides: s.gxEx ? Object.keys(s.gxEx).length : 0, recoveryPlus: s.recoveryPlus || s.recovery || null, coach: s.coach ? { ...s.coach, memoryText: undefined } : null };
  }
  function food(){
    const log = g('dayLog') || {}, days = Object.keys(log).filter(d => (log[d] || []).length).sort(), n = days.length, tot = d => (log[d] || []).reduce((s, e) => ({ kcal: s.kcal + (+e.kcal || 0), p: s.p + (+e.p || 0), c: s.c + (+e.c || 0), f: s.f + (+e.f || 0) }), { kcal: 0, p: 0, c: 0, f: 0 });
    const within = k => days.filter(d => d >= dayKey(Date.now() - k * 864e5)), full = g('counts') || (() => true), last14 = within(14).filter(d => d < dayKey(Date.now()) && full(d)).map(tot).filter(t => t.kcal > 0);
    const entries = days.reduce((a, d) => a + log[d].length, 0);
    const first = days[0], span = first ? Math.max(1, Math.round((Date.now() - new Date(first + 'T12:00:00')) / 864e5) + 1) : 0;
    return { daysLogged: n, firstDay: first || null, lastDay: days[n - 1] || null, share: span ? r1(n / span) : null, last7: within(7).length, last30: within(30).length, last90: within(90).length, entriesPerLoggedDay: n ? r1(entries / n) : null,
      avgLast14: last14.length ? { days: last14.length, kcal: Math.round(avg(last14.map(t => t.kcal))), p: Math.round(avg(last14.map(t => t.p))), c: Math.round(avg(last14.map(t => t.c))), f: Math.round(avg(last14.map(t => t.f))) } : null,
      library: { foods: (g('foods') || []).length, meals: (g('meals') || []).length, fridge: (g('fridge') || []).length, supplements: (g('supps') || []).length },
      usesQuickLogAI: Object.keys(g('logPhr') || {}).length, foodFixes: Object.keys(g('foodFix') || {}).length };
  }
  function training(){
    const ses = (g('sessions') || []).slice().sort((a, b) => (a.start || '').localeCompare(b.start || '')), n = ses.length;
    const attMuOf = (x, e) => { try{ const sh = x.att && typeof attShift === 'function' ? attShift(x.exId, x.att) : null; return sh || e.mu; }catch(_){ return e.mu; } };   // a workout done with an attachment counts with that attachment's split (js/gym.js › attShift)
    const real = s => (s.exercises || []).filter(x => { const e = exOf(x.exId); return !(e && e.m === 'cardio'); });
    const wk = {}; ses.forEach(s => { const d = new Date((s.date || '') + 'T12:00:00'); if(isNaN(d)) return; const m = new Date(d); m.setDate(d.getDate() - ((d.getDay() + 6) % 7)); const k = dayKey(m.getTime()); wk[k] = (wk[k] || 0) + 1; });
    // every full week since the first workout, weeks with no workout as 0 (the running week is apart: it is not over)
    const mon = ms => { const d = new Date(ms); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }, cur = dayKey(mon(Date.now()).getTime()), allW = [], w0 = Object.keys(wk).sort()[0];
    if(w0) for(const d = new Date(w0 + 'T12:00:00'); dayKey(d.getTime()) < cur; d.setDate(d.getDate() + 7)) allW.push(wk[dayKey(d.getTime())] || 0);
    const weeks12 = allW.length ? allW.slice(-12) : w0 ? [wk[w0]] : [];
    const allSets = ses.flatMap(s => real(s).flatMap(x => x.sets.filter(z => okSet(z) && z.side !== 'R').map(z => ({ ...z, exId: x.exId, dt: s.date, uni: !!x.uni }))));
    const work = allSets.filter(z => z.type !== 'W'), hard = work.filter(z => !z.drop), pct = (a, b) => b ? Math.round(100 * a / b) : null;
    const byEx = {}; ses.forEach(s => real(s).forEach(x => { const o = byEx[x.exId] || (byEx[x.exId] = { sessions: 0, sets: 0, topKg: 0, topReps: 0, first: s.date, last: s.date }); o.sessions++; const ms = x.sets.filter(mainSet); o.sets += ms.length; o.last = s.date;
      const d = o._ || (o._ = { reps: [], per: [], gaps: [], fail: 0, e1: 0 }); d.per.push(ms.length); d.gaps.push(...setGaps(x)); d.att = x.att || d.att;
      ms.forEach(z => { const kg = kgOf(x, z), r = +z.r || 0; if(r) d.reps.push(r); if(z.type === 'F') d.fail++; d.e1 = Math.max(d.e1, e1(kg, r, x.exId) || 0); if(kg > o.topKg || (kg === o.topKg && r > o.topReps)){ o.topKg = kg; o.topReps = r; } });
      d.last = ms.map(z => setTxt(x, z)).join(', '); }));
    const top = Object.entries(byEx).sort((a, b) => b[1].sets - a[1].sets).slice(0, 40).map(([id, { _: d, ...o }]) => { const e = exOf(id); return { id, name: e ? e.en : id, ...o, ...(isBw(id) ? { bodyweight: true, note: 'topKg is weight added to body weight' } : {}), ...(d.att ? { attachment: d.att } : {}),
      bestE1rm: d.e1 ? r1(d.e1) : null, usualReps: median(d.reps), usualSets: median(d.per), toFailurePct: o.sets ? Math.round(100 * d.fail / o.sets) : null, setToSetSeconds: median(d.gaps), lastWorkout: d.last }; });
    const muscles = {}, since = dayKey(Date.now() - 28 * 864e5);
    ses.filter(s => s.date >= since).forEach(s => real(s).forEach(x => { const e = exOf(x.exId); if(!e || !e.mu) return; const n2 = x.sets.filter(mainSet).length; Object.entries(attMuOf(x, e)).forEach(([h, p]) => { muscles[h] = r1((muscles[h] || 0) + n2 * p / 100); }); }));
    const mins = ses.map(s => +s.mins).filter(v => v > 0);
    const rests = real({ exercises: ses.flatMap(s => s.exercises || []) }).map(x => +x.rest).filter(v => v > 0);
    const gaps = []; for(let i = 1; i < ses.length; i++){ const a = new Date(ses[i - 1].start), b = new Date(ses[i].start); if(!isNaN(a) && !isNaN(b)) gaps.push((b - a) / 36e5); }
    return { sessions: n, first: ses[0] ? ses[0].date : null, last: ses[n - 1] ? ses[n - 1].date : null, sessionsLast28d: ses.filter(s => s.date >= since).length, perWeekLast12: weeks12, avgPerWeek: r1(avg(weeks12)),
      avgMinutes: mins.length ? Math.round(avg(mins)) : null, avgWorkingSetsPerSession: n ? r1(hard.length / n) : null, hoursBetweenSessions: { avg: r1(avg(gaps)), min: gaps.length ? r1(Math.min(...gaps)) : null, under30h: gaps.filter(h => h < 30).length },
      annotationUse: { rirPct: pct(hard.filter(z => z.rir != null && z.rir !== '').length, hard.length), halfRepsPct: pct(hard.filter(z => +z.hr > 0).length, hard.length), negativesPct: pct(hard.filter(z => +z.ng > 0).length, hard.length),
        failurePct: pct(hard.filter(z => z.type === 'F').length, hard.length), dropPct: pct(work.filter(z => z.drop).length, work.length), warmUpSetsPct: pct(allSets.filter(z => z.type === 'W').length, allSets.length), leftRightPct: pct(hard.filter(z => z.side).length, hard.length) },
      setsByMuscleLast28d: muscles, topExercises: top, customExercises: (g('exCustom') || []).length, templates: (g('tpls') || []).length, plannedDays: Object.keys(g('gymPlan') || {}).length, typicalRestSeconds: rests.length ? Math.round(avg(rests)) : null, realSetToSetSeconds: median(ses.flatMap(s => real(s).flatMap(setGaps))),
      prs: ses.reduce((a, s) => a + ((s.prs || []).length), 0), volumeKgTotal: Math.round(ses.reduce((a, s) => a + (+s.vol || 0), 0)) };
  }
  // one set in a few letters: 70x7F · BWx12 · BW+10x6 · 9.1x8L · W warm-up · D drop set, d drop stage · hr half reps, ng negatives, rir reps in reserve
  function setTxt(x, z){ const kg = kgOf(x, z), a = isBw(x.exId) ? (kg > 0 ? 'BW+' + r1(kg) : 'BW') : r1(kg); return `${a}x${+z.r || 0}${z.type && z.type !== 'N' ? z.type : ''}${z.drop ? 'd' : ''}${z.side || ''}${+z.hr > 0 ? ` hr${+z.hr}` : ''}${+z.ng > 0 ? ` ng${+z.ng}` : ''}${z.rir != null && z.rir !== '' ? ` rir${+z.rir}` : ''}`; }
  // the last workouts, set by set, next to what the saved workout asked for that day (s.planned; older workouts did not save it)
  function workoutLog(){ const tp = Object.fromEntries((g('tpls') || []).map(x => [x.id, x.name])), RC = typeof RecoveryCore !== 'undefined' ? RecoveryCore : null, AC = typeof AdviceCheck !== 'undefined' ? AdviceCheck : null;
    return sesSorted().slice(-30).map(s => { const xs = s.exercises || [], did = new Set(xs.filter(x => (x.sets || []).some(okSet)).map(x => x.exId)), plan = Array.isArray(s.planned) ? s.planned : null, pl = id => { const p = plan && plan.find(q => q && q[0] === id); return p ? +p[1] : null; };
      const sug = Object.fromEntries((AC ? att(() => AC.rows({ sessions: [s] }), []) : []).map(r => [r.id, r]));
      return { date: s.date, start: new Date(s.start).toTimeString().slice(0, 5), minutes: s.mins || null, name: s.name || null, savedWorkout: s.tplId ? tp[s.tplId] || 'deleted' : null, effortStep: RC && RC.effortOf ? RC.effortOf(s) : null, volumeKg: s.vol || null, records: (s.prs || []).length,
        ...(s.autoEnded ? { endedByItself: true } : {}), ...((s.edits || []).length ? { editedLater: s.edits.length } : {}), ...((s.skips || []).length ? { skipped: s.skips } : {}), ...(plan ? { plannedNotDone: plan.map(q => q && q[0]).filter(id => id && !did.has(id)) } : {}),
        exercises: xs.map(x => ({ id: x.exId, plannedReps: x.reps ? String(x.reps).slice(0, 12) : null, ...(pl(x.exId) ? { plannedSets: pl(x.exId) } : {}), mainSets: (x.sets || []).filter(mainSet).length, sets: (x.sets || []).filter(okSet).map(z => setTxt(x, z)).join(', '), ...(x.att ? { attachment: x.att } : {}), ...(setGaps(x).length ? { setToSetSeconds: median(setGaps(x)) } : {}), ...(sug[x.exId] ? { suggested: `${sug[x.exId].kg}x${sug[x.exId].reps}`, suggestionKind: sug[x.exId].act, suggestionWas: sug[x.exId].v, repsPossibleAtIt: sug[x.exId].could } : {}) })) }; }); }
  // how complete the logging itself is: what is missing or odd, so a wrong conclusion can be traced to the record it came from
  function loggingQuality(){ const ss = sesSorted(), L = [], ids = new Set(); let dup = 0; ss.forEach(s => { if(ids.has(s.id)) dup++; ids.add(s.id); (s.exercises || []).forEach(x => { if(!isCardioEx(x.exId)) (x.sets || []).filter(okSet).forEach(z => L.push({ x, z, bw: att(() => gymBwDash(x.exId), isBw(x.exId)) })); }); });
    const c = f => L.filter(f).length, pc = v => L.length ? Math.round(100 * v / L.length) : null;
    return { sets: L.length, bodyweightSetsNoKg: c(o => o.bw && !(+o.z.w > 0)), weightedSetsNoKg: c(o => !o.bw && !(+o.z.w > 0)), setsNoReps: c(o => !(+o.z.r > 0)), setsOver20RepsNoStrengthEstimate: c(o => +o.z.r > 20), setsWithTimePct: pc(c(o => +o.z.at > 0)), unknownExercises: [...new Set(L.filter(o => !exOf(o.x.exId)).map(o => o.x.exId))],
      duplicateWorkoutIds: dup, workoutsFromSavedWorkoutPct: ss.length ? Math.round(100 * ss.filter(s => s.tplId).length / ss.length) : null, workoutsWithPlanSaved: ss.filter(s => Array.isArray(s.planned)).length, endedByThemselves: ss.filter(s => s.autoEnded).length, editedLater: ss.filter(s => (s.edits || []).length).length }; }
  // food day by day: totals against that day's target, first and last entry, and whether the app trusts the day as complete
  function foodDetail(){ const log = g('dayLog') || {}, td = dayKey(Date.now()), St = typeof AthleteState !== 'undefined' ? AthleteState : null, ds = Object.keys(log).filter(d => (log[d] || []).length && d >= dayKey(Date.now() - 30 * 864e5)).sort(), t = g('targets') || {};
    const tgt = d => t[(att(() => dayInfo(d), {}) || {}).type === 'gym' ? 'gym' : 'rest'] || null, names = {}, hours = { morning: 0, midday: 0, evening: 0, night: 0 }, sum = (d, k) => Math.round(log[d].reduce((a, e) => a + (+e[k] || 0), 0));
    ds.forEach(d => log[d].forEach(e => { const n = String(e.name || '?').slice(0, 60), o = names[n] || (names[n] = { times: 0, kcal: 0, p: 0 }); o.times++; o.kcal += +e.kcal || 0; o.p += +e.p || 0;
      const h = parseInt(e.time, 10); if(isFinite(h)) hours[h < 5 ? 'night' : h < 11 ? 'morning' : h < 16 ? 'midday' : h < 22 ? 'evening' : 'night'] += +e.kcal || 0; }));
    const all = Object.values(hours).reduce((a, b) => a + b, 0), E = ds.flatMap(d => log[d]);
    return { days: ds.map(d => { const T = tgt(d), tm = log[d].map(e => e.time).filter(Boolean).sort(); return { date: d, kcal: sum(d, 'kcal'), p: sum(d, 'p'), c: sum(d, 'c'), f: sum(d, 'f'), fibre: sum(d, 'fib'), entries: log[d].length, targetKcal: T ? num(T.k ?? T.kcal) : null, targetP: T ? num(T.p) : null, first: tm[0] || null, last: tm[tm.length - 1] || null,
        status: d === td ? 'today, not over' : St && St.dayStatus ? att(() => St.dayStatus(d), null) : null, countsAsComplete: d === td ? false : St && St.counts ? !!att(() => St.counts(d), false) : null }; }),
      kcalByTimeOfDayPct: all ? Object.fromEntries(Object.entries(hours).map(([k, v]) => [k, Math.round(100 * v / all)])) : null, entriesWithoutTime: E.filter(e => !e.time).length, entriesWithoutKcal: E.filter(e => !(+e.kcal > 0)).length,
      topFoods: Object.entries(names).sort((a, b) => b[1].times - a[1].times).slice(0, 25).map(([name, o]) => ({ name, times: o.times, kcalEach: Math.round(o.kcal / o.times), proteinEach: r1(o.p / o.times) })) }; }
  function supplements(){ const L = g('suppLog') || {}, d14 = Array.from({ length: 14 }, (_, i) => dayKey(Date.now() - (i + 1) * 864e5));
    return (g('supps') || []).slice(0, 30).map(s => ({ name: String(s.name || s.id).slice(0, 60), daysTakenOfLast14: d14.filter(d => (((L[d] || {}).takes || {})[s.id] || []).length).length })); }
  // everything the app has concluded about the person: each fact with its source and how sure, and the lines on the Athlete Profile page
  function learned(){ const St = typeof AthleteState !== 'undefined' ? AthleteState : null, CT = typeof CoachThinks !== 'undefined' ? CoachThinks : null, AP = typeof AthletePicture !== 'undefined' ? AthletePicture : null; if(!St) return null;
    const h = att(() => St.habits(), null);
    return { typedExperience: (g('profile') || {}).expSelf || null, experience: att(() => St.experience(), null), habits: h ? { skips: h.skips, swaps: h.swaps, setsVsPlan: h.sets, reps: h.reps, plannedDays: h.plan, realDays: h.real, recovery: h.recov, recoveryFrom: h.recovBasis || null } : null,
      lifts: att(() => St.lifts(), null), trainingStyle: att(() => AthleteStyle.train(), null), restingStyle: att(() => AthleteStyle.rest(), null), workoutRhythm: att(() => WorkoutFlow.read(), null), foodTiming: att(() => St.foodTiming(), null), missing: att(() => St.gaps(), null),
      facts: AP ? att(() => AP.facts().map(f => ({ key: f.key, value: f.value, from: f.src, sure: f.sure, ...(f.fixed ? { correctedByUser: true } : {}) })), []) : [], pageLines: CT ? att(() => CT.lines().map(l => ({ key: l.key, text: l.text, why: l.sub })), []) : [], hidden: CT ? att(() => CT.off(), []) : [] }; }
  // suggested against done (js/athlete/advice.js, the one judge, also used by tools/replay.js), with the newest rows
  function advice(){ const AC = typeof AdviceCheck !== 'undefined' ? AdviceCheck : null; if(!AC) return null; const s = AC.summary(); return { ...s, byExercise: s.byExercise.slice(0, 25), planReps: s.planReps.slice(0, 40), latest: AC.rows().slice(-40).map(({ ses, direct, ...r }) => r) }; }
  // how the coaches are used: counts only. Never a word of a chat, a note, or the name on a card (the ledger's short detail `x` is left out on purpose)
  function coaches(){ const d30 = dayKey(Date.now() - 30 * 864e5), rec = att(() => AthleteChats.records(), []) || [], led = att(() => AthleteMemory.ledger(null, 1000), []) || [], DAY = 864e5, NM = { gym: 'gym', chef: 'food' }, chats = {};
    ['gym', 'chef'].forEach(id => { const R = rec.filter(r => r.id === id).map(r => ({ day: String(r.day || ''), q: r.msgs.filter(x => x && x.who === 'me').length, a: r.msgs.filter(x => x && x.who !== 'me').length })).filter(r => r.q), sum = (L, k) => L.reduce((a, r) => a + r[k], 0), L30 = R.filter(r => r.day >= d30);
      chats[NM[id]] = { daysAsked: R.length, questions: sum(R, 'q'), answers: sum(R, 'a'), questionsLast30d: sum(L30, 'q'), daysLast30d: L30.length, questionsPerDayAsked: R.length ? r1(sum(R, 'q') / R.length) : null, lastDay: R.map(r => r.day).sort().pop() || null }; });
    const kinds = {}; led.forEach((x, i) => { if(!x || !['apply', 'undo', 'dismiss'].includes(x.act)) return; const k = (x.sp === 'chef' || x.sp === 'food' ? 'food' : 'gym') + ':' + (/^[a-zA-Z]{2,24}$/.test(x.k || '') ? x.k : 'other'), o = kinds[k] || (kinds[k] = { applied: 0, undone: 0, refused: 0, last: null });
      if(x.act === 'apply') o.applied++; else if(x.act === 'undo') o.undone++; else o.refused++; o.last = dayKey(x.at); });
    const L = Object.entries(kinds).map(([k, o]) => ({ coach: k.split(':')[0], kind: k.split(':')[1], ...o, keptPct: o.applied + o.refused ? Math.round(100 * Math.max(0, o.applied - o.undone) / (o.applied + o.refused)) : null })).sort((a, b) => b.applied + b.refused - a.applied - a.refused), S = k => L.reduce((a, o) => a + o[k], 0);
    return { chats, suggestions: { answered: S('applied') + S('refused'), applied: S('applied'), undone: S('undone'), refused: S('refused'), byKind: L, resting: att(() => AthleteMemory.restingAll(), []) }, note: 'Counts only. applied / refused = the buttons on the coach cards; a card nobody touched is not in here.' }; }
  // which pages and windows are opened, and which pages never were since the counting began
  function pagesUsed(m){ const P = m.pages && typeof m.pages === 'object' ? m.pages : {}, row = ([k, o]) => ({ name: k.replace(/^w:/, ''), opened: +o.n || 0, days: +o.d || 0, ...(k.startsWith('w:') ? {} : { minutes: r1((+o.s || 0) / 60) }), last: o.last || null }), E = Object.entries(P).filter(([, o]) => o && typeof o === 'object'), most = (a, b) => b.opened - a.opened || b.days - a.days;
    const all = ['today', 'food', 'foods', 'mymeals', 'meals', 'fridge', 'groc', 'supps', 'knows', 'gym', ...att(() => Object.keys(GSEC), []), 'profile', 'settings'].filter(k => att(() => libShown(k), true));
    return { since: m.pagesSince ? dayKey(m.pagesSince) : null, pages: E.filter(([k]) => !k.startsWith('w:')).map(row).sort(most), windows: E.filter(([k]) => k.startsWith('w:')).map(row).sort(most).slice(0, 60), neverOpened: m.pagesSince ? all.filter(k => !P[k]) : [], note: m.pagesSince ? 'Opened = times, minutes = time with that page in front. neverOpened = not once since the counting began: with few days of counting that says little.' : 'Counting has not started on this phone yet.' }; }
  // the same error many times is one line: how often, first and last time, and the app versions it was seen in
  function errorKinds(list){ const by = {}; (list || []).forEach(e => { const k = e.msg, o = by[k] || (by[k] = { msg: e.msg, places: [], times: 0, first: e.at, last: e.at, versions: [], withoutVersion: 0, pages: [] }); o.times++; o.first = Math.min(o.first, e.at); o.last = Math.max(o.last, e.at); if(e.src && !o.places.includes(e.src)) o.places.push(e.src); if(e.v){ if(!o.versions.includes(e.v)) o.versions.push(e.v); } else o.withoutVersion++; if(e.pg && !o.pages.includes(e.pg)) o.pages.push(e.pg); });
    const V = typeof VERSION === 'undefined' ? null : VERSION;   // withoutVersion: caught before 22 Dec 2026, when the app did not write its version down yet
    return Object.values(by).sort((a, b) => b.last - a.last).map(o => ({ ...o, inThisVersion: !!V && o.versions.includes(V), first: new Date(o.first).toISOString(), last: new Date(o.last).toISOString() })); }
  // each forecast RECOVERY+ issued vs when that muscle group was really trained next (and how many hours early/late against the forecast)
  function forecastCheck(m){
    const ses = (g('sessions') || []).filter(s => s.start).map(s => ({ t: new Date(s.start).getTime(), s })).filter(o => !isNaN(o.t)).sort((a, b) => a.t - b.t);
    const grp = id => { try{ const e = exById(id); return e && e.m; }catch(e){ return null; } };
    const rows = [];
    m.forecasts.forEach(f => Object.entries(f.groups || {}).forEach(([gname, v]) => {
      if(v.st !== 'recovering' || v.h === null || v.h === undefined) return;
      const ready = f.at + v.h * 3600e3, next = ses.find(o => o.t > f.at && o.s.exercises.some(x => grp(x.exId) === gname && x.sets.some(mainSet)));
      rows.push({ issued: new Date(f.at).toISOString(), group: gname, hoursLeft: v.h, conf: v.c, nextTrainedAt: next ? new Date(next.t).toISOString() : null,
        trainedHoursBeforeReady: next ? r1((ready - next.t) / 3600e3) : null, status: next ? (next.t < ready ? 'trained_before_ready' : 'trained_after_ready') : (Date.now() > ready ? 'ready_not_trained_yet' : 'still_recovering') });
    }));
    // one workout is one test: of all the forecasts opened before it, only the last one per muscle group counts (30 openings are not 30 tests)
    const uniq = new Map(); rows.sort((a, b) => a.issued.localeCompare(b.issued)).forEach(r => uniq.set(r.group + '|' + (r.nextTrainedAt || ''), r)); const one = [...uniq.values()];
    const tested = one.filter(r => r.trainedHoursBeforeReady !== null);
    return { issued: m.forecasts.length, groupRows: one.slice(-60), trainedBeforeReady: tested.filter(r => r.trainedHoursBeforeReady > 0).length, trainedAfterReady: tested.filter(r => r.trainedHoursBeforeReady <= 0).length,
      note: 'trained_before_ready means the person trained the muscle group again earlier than the app said it would be ready. Whether that session went well is NOT known from this table; compare with the feel notes and the set numbers.' };
  }
  function recovery(m){
    let now = null; try{ now = forecastNow('report'); }catch(e){}
    return { engine: now ? now.eng : null, snapshotNow: now, journalDays: [...new Set(m.forecasts.map(f => dayKey(f.at)))].length, check: forecastCheck(m),
      // the last saved readings, short: only the muscles that were not ready
      recent: m.forecasts.slice(-12).map(({ groups, heads, at, ...f }) => { const nr = Object.fromEntries(Object.entries(groups || {}).filter(([, v]) => v.st !== 'ready')); return { at: new Date(at).toISOString(), ...f, notReady: nr, readyGroups: Object.keys(groups || {}).length - Object.keys(nr).length }; }) };
  }

  // ---------- is the app helping? (outcomes over time; indicators, never proof) ----------
  const sesSorted = () => (g('sessions') || []).filter(s => s.start).slice().sort((a, b) => a.start.localeCompare(b.start));
  const e1 = (w, r, id) => { try{ const v = e1rm(+w, +r, id); return isFinite(v) && v > 0 ? v : null; }catch(e){ return null; } };
  const isCardioEx = id => { try{ return exById(id).m === 'cardio'; }catch(e){ return false; } };
  const trend = (a, b) => a && b ? r1(100 * (b - a) / a) : null;
  function liftSeries(){   // best estimated 1RM per workout for each frequently trained lift (warm-ups, drops and cardio left out)
    const by = {}; sesSorted().forEach(s => (s.exercises || []).forEach(x => { if(isCardioEx(x.exId)) return;
      const best = Math.max(0, ...x.sets.filter(mainSet).map(z => e1(kgOf(x, z), z.r, x.exId) || 0)); if(best > 0) (by[x.exId] || (by[x.exId] = [])).push({ d: s.date, v: best }); }));
    return Object.entries(by).filter(([, a]) => a.length >= 4).sort((a, b) => b[1].length - a[1].length).slice(0, 10).map(([id, a]) => {
      const first = avg(a.slice(0, 3).map(z => z.v)), last = avg(a.slice(-3).map(z => z.v)), best = Math.max(...a.map(z => z.v)), recent = a.slice(-4).map(z => z.v), plateau = a.length >= 6 && Math.max(...recent) < best * 1.005 && Math.max(...recent) <= avg(a.slice(-8, -4).map(z => z.v)) * 1.01;
      let name = id; try{ name = exById(id).en; }catch(e){}
      return { id, name, workouts: a.length, from: a[0].d, to: a[a.length - 1].d, e1rmFirst3Avg: r1(first), e1rmLast3Avg: r1(last), changePct: trend(first, last), bestE1rm: r1(best), plateau: !!plateau, series: a.slice(-12).map(z => [z.d, r1(z.v)]) }; });
  }
  function monthly(){
    const out = {}; sesSorted().forEach(s => { const k = (s.date || '').slice(0, 7); if(!k) return; const o = out[k] || (out[k] = { workouts: 0, workingSets: 0, volumeKg: 0, prs: 0, minutes: 0 });
      o.workouts++; o.workingSets += (s.exercises || []).reduce((a, x) => a + (isCardioEx(x.exId) ? 0 : x.sets.filter(mainSet).length), 0); o.volumeKg += +s.vol || 0; o.prs += (s.prs || []).length; o.minutes += +s.mins || 0; });
    return Object.keys(out).sort().slice(-8).map(k => ({ month: k, ...out[k], volumeKg: Math.round(out[k].volumeKg) }));
  }
  function consistency(){
    const ses = sesSorted(), wkOf = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return dayKey(x.getTime()); };
    const cur = wkOf(dayKey(Date.now())), weeks = new Set(ses.map(s => wkOf(s.date))), back = n => { const x = new Date(cur + 'T12:00:00'); x.setDate(x.getDate() - 7 * n); return dayKey(x.getTime()); };
    const count = (from, to) => { let c = 0; for(let i = from; i < to; i++) if(weeks.has(back(i))) c++; return c; };
    // Away Mode (js/away.js): a week without training that was mostly away (4+ days) is excused, never a sign of falling consistency
    const aw = (from, to) => { let c = 0; if(typeof Away !== 'undefined') for(let i = from; i < to; i++){ const w = back(i), e = new Date(w + 'T12:00:00'); e.setDate(e.getDate() + 6); if(!weeks.has(w) && Away.count(w, dayKey(e.getTime())) >= 4) c++; } return c; };
    const plan = Object.keys(g('gymPlan') || {}).filter(k => (g('gymPlan')[k] || {}).tpl && g('gymPlan')[k].tpl !== 'rest').length;
    return { weeksTrainedLast12: count(1, 13), weeksTrainedPrev12: count(13, 25), awayWeeksLast12: aw(1, 13), awayWeeksPrev12: aw(13, 25), plannedGymDaysPerWeek: plan || null, streak: (() => { try{ return typeof Streak !== 'undefined' && Streak.summary ? Streak.summary() : null; }catch(e){ return null; } })() };
  }
  function nutritionOutcome(){
    const log = g('dayLog') || {}, t = g('targets') || {}, days = Object.keys(log).filter(d => (log[d] || []).length && d < dayKey(Date.now()) && d >= dayKey(Date.now() - 30 * 864e5) && (g('counts') || (() => true))(d)).sort(); if(!days.length) return null;   // finished, complete days only (fix 14)
    const di = d => { try{ return dayInfo(d); }catch(e){ return {}; } }, tg = d => { try{ if(typeof targetFor === 'function') return targetFor(d) || null; }catch(e){} return (t[di(d).type === 'gym' ? 'gym' : 'rest']) || null; };   // the target of THAT day
    let kOk = 0, pOk = 0, n = 0; days.forEach(d => { const T = tg(d), TK = T ? +(T.k ?? T.kcal) : 0; if(!(TK > 0)) return; const tot = log[d].reduce((a, e) => ({ k: a.k + (+e.kcal || 0), p: a.p + (+e.p || 0) }), { k: 0, p: 0 }); n++; if(Math.abs(tot.k - TK) <= TK * .1) kOk++; if(T.p && tot.p >= T.p * .9) pOk++; });
    return n ? { daysChecked: n, kcalWithin10pctOfTarget: Math.round(100 * kOk / n), proteinAtLeast90pctOfTarget: Math.round(100 * pOk / n), note: 'Only complete food days; unlogged or half-logged days are unknown, not counted as misses.' } : null;
  }
  // did training a muscle group before RECOVERY+ said "ready" go worse than usual? compares the main lifts of that workout with the person's own recent norm
  function earlyRetestOutcomes(chk){
    const ses = sesSorted(), rows = [];
    (chk.groupRows || []).filter(r => r.status === 'trained_before_ready' && r.nextTrainedAt).forEach(r => {
      const s = ses.find(o => new Date(o.start).toISOString() === r.nextTrainedAt); if(!s) return; const before = ses.filter(o => o.start < s.start);
      (s.exercises || []).forEach(x => { let grp = null; try{ grp = exById(x.exId).m; }catch(e){} if(grp !== r.group) return;
        const now = Math.max(0, ...x.sets.filter(z => z.done !== false && z.type !== 'W' && !z.drop && z.side !== 'R').map(z => e1(z.w, z.r, x.exId) || 0));
        const prev = before.slice(-6).map(o => (o.exercises || []).find(y => y.exId === x.exId)).filter(Boolean).map(y => Math.max(0, ...y.sets.filter(z => z.done !== false && z.type !== 'W' && !z.drop && z.side !== 'R').map(z => e1(z.w, z.r, x.exId) || 0))).filter(v => v > 0);
        if(now > 0 && prev.length >= 3){ const norm = avg(prev); rows.push({ group: r.group, exercise: x.exId, hoursBeforeReady: r.trainedHoursBeforeReady, e1rmVsOwnRecentNormPct: r1(100 * (now - norm) / norm) }); } }); });
    const worse = rows.filter(z => z.e1rmVsOwnRecentNormPct < -5).length;
    return { tested: rows.length, clearlyWorse: worse, rows: rows.slice(-20), note: rows.length ? 'e1rmVsOwnRecentNormPct below about -5 on an early retest would suggest the forecast was right to warn; around 0 or above suggests it was too cautious. One session is weak evidence.' : 'No early retests with enough history yet.' };
  }
  function progress(m, chk){
    const lifts = liftSeries(), months = monthly(), cons = consistency(), nut = nutritionOutcome(), early = earlyRetestOutcomes(chk), b = body(), ind = [];
    const ch = lifts.map(l => l.changePct).filter(v => v !== null);
    if(ch.length >= 2){ const up = ch.filter(v => v > 2).length, down = ch.filter(v => v < -2).length; ind.push({ what: 'strength', value: `${up} of ${ch.length} main lifts up, ${down} down (est. 1RM, first 3 vs last 3 workouts)`, verdict: up > down ? 'improving' : down > up ? 'declining' : 'flat' }); }
    else ind.push({ what: 'strength', value: 'fewer than 2 lifts with 4+ workouts', verdict: 'not enough data' });
    if(cons.weeksTrainedLast12 + cons.weeksTrainedPrev12 >= 4) ind.push({ what: 'consistency', value: `${cons.weeksTrainedLast12} of the last 12 weeks trained vs ${cons.weeksTrainedPrev12} of the 12 before${cons.awayWeeksLast12 ? ` (${cons.awayWeeksLast12} away, excused)` : ''}`, verdict: cons.weeksTrainedLast12 > cons.weeksTrainedPrev12 ? 'improving' : cons.weeksTrainedLast12 + cons.awayWeeksLast12 < cons.weeksTrainedPrev12 + cons.awayWeeksPrev12 ? 'declining' : 'flat' });
    else ind.push({ what: 'consistency', value: 'under 24 weeks of history', verdict: 'not enough data' });
    if(nut) ind.push({ what: 'nutrition', value: `kcal within 10% of target on ${nut.kcalWithin10pctOfTarget}% of complete days, protein ≥90% on ${nut.proteinAtLeast90pctOfTarget}%`, verdict: nut.proteinAtLeast90pctOfTarget >= 70 ? 'improving' : 'flat' });
    if(early.tested >= 3) ind.push({ what: 'recovery advice', value: `${early.clearlyWorse} of ${early.tested} early retests were clearly worse than his own norm`, verdict: early.clearlyWorse / early.tested >= .5 ? 'warnings were useful' : early.clearlyWorse === 0 ? 'warnings looked too cautious' : 'mixed' });
    else ind.push({ what: 'recovery advice', value: `${early.tested} early retests with enough history`, verdict: 'not enough data' });
    return { sinceFirstWorkout: sesSorted()[0] ? sesSorted()[0].date : null, strengthByLift: lifts, monthly: months, consistency: cons, nutritionOutcome: nut, earlyRetests: early, weight: { now: b.weightKgNow, first: b.weightKgFirst, change30dKg: b.change30dKg }, indicators: ind,
      caution: 'Indicators show direction only. Strength can rise from learning the lift, weight from water, and a flat month may be a deload. They do not prove the app caused anything; compare with how he says he feels.' };
  }
  function who(r){   // an accurate plain description of the person from what he actually did (not what he said)
    const t = r.training, f = r.food, b = r.body, mus = Object.entries(t.setsByMuscleLast28d || {}).sort((a, c) => c[1] - a[1]), total = mus.reduce((a, z) => a + z[1], 0) || 1;
    const hrs = {}; sesSorted().forEach(s => { const h = new Date(s.start).getHours(); const k = h < 11 ? 'morning' : h < 16 ? 'midday' : h < 21 ? 'evening' : 'night'; hrs[k] = (hrs[k] || 0) + 1; });
    const when = Object.entries(hrs).sort((a, c) => c[1] - a[1])[0];
    return { sex: b.sex, heightCm: b.heightCm, weightKg: b.weightKgNow, trainingExperienceInApp: t.sessions ? `${t.sessions} workouts since ${t.first}` : 'none',
      typicalWeek: `${t.avgPerWeek ?? '?'} workouts, ${t.avgMinutes ?? '?'} min, ${t.avgWorkingSetsPerSession ?? '?'} working sets each`, usualTrainingTime: when ? when[0] : null,
      mostTrainedMuscles28d: mus.slice(0, 4).map(([h, v]) => `${h} ${Math.round(100 * v / total)}%`), leastTrainedMuscles28d: mus.slice(-3).map(([h, v]) => `${h} ${Math.round(100 * v / total)}%`),
      detailLevel: { food: f.daysLogged >= 21 && f.last30 >= 20 ? 'logs food most days' : f.daysLogged ? 'logs food sometimes' : 'does not log food', workouts: t.sessions >= 20 ? 'logs workouts regularly' : 'few workouts logged', effortAnnotations: (t.annotationUse.rirPct || 0) >= 50 ? 'records RIR' : 'rarely records RIR', effortSlider: r.effort && r.effort.ratedPct != null ? `rates ${r.effort.ratedPct}% of workouts` : 'not used' },
      featuresActuallyUsed: Object.entries(r.features).filter(([, v]) => v).map(([k]) => k) };
  }
  function observations(r){
    const o = [], f = r.food, t = r.training, b = r.body;
    if(!t.sessions) o.push('No workouts logged yet.'); else o.push(`${t.sessions} workouts logged, about ${t.avgPerWeek ?? '?'} per week over the last 12 weeks; last on ${t.last}.`);
    if(f.daysLogged < 7) o.push(`Food is barely logged (${f.daysLogged} day(s)): nutrition-based readiness will stay unknown.`); else o.push(`Food logged on ${f.last30} of the last 30 days (${f.daysLogged} days in total).`);
    const ef = r.effort || {};
    if(t.annotationUse.rirPct !== null && t.annotationUse.rirPct < 20) o.push(ef.ratedPct >= 50 ? `RIR is rarely recorded (${t.annotationUse.rirPct}% of working sets), but ${ef.ratedPct}% of recent workouts have an Effort rating, so RECOVERY+ still uses how hard they felt.` : `RIR is rarely recorded (${t.annotationUse.rirPct}% of working sets) and few workouts have an Effort rating: RECOVERY+ treats effort as neutral.`);
    if(ef.available && ef.workoutsLast12w){ o.push(`Effort slider: ${ef.ratedLast12w} of ${ef.workoutsLast12w} workouts rated in the last 12 weeks${ef.medianStep ? `, usually step ${ef.medianStep} of 10` : ''}.`);
      if(ef.load && ef.load.status !== 'unknown') o.push(`Workout load (Effort × minutes): this week ${ef.load.acute}, usual week ${ef.load.chronic} (${ef.load.ratio}×)${ef.load.status === 'spike' ? ': a sudden jump' : ef.load.status === 'low' ? ': much lighter than usual' : ''}.`);
      if(ef.trend && ef.trend.kind !== 'steady') o.push(`Effort trend: workouts of the same size feel ${ef.trend.kind} than they did (${ef.trend.diff > 0 ? '+' : ''}${ef.trend.diff} steps, ${ef.trend.n} rated).`);
      const hs = (ef.last || []).filter(x => x.felt === 'harder').length; if(hs >= 2) o.push(`${hs} of the last ${(ef.last || []).length} rated workouts felt harder than workouts of their size usually feel for this person.`); }
    if(t.hoursBetweenSessions.under30h) o.push(`${t.hoursBetweenSessions.under30h} gaps between workouts were under 30 hours, which makes early retests possible.`);
    const q = r.logging || {}; if(q.weightedSetsNoKg) o.push(`${q.weightedSetsNoKg} finished sets of weighted exercises have no kg: they count as sets but not for strength.`);
    if(q.setsNoReps) o.push(`${q.setsNoReps} finished sets have no reps.`); if(q.duplicateWorkoutIds) o.push(`${q.duplicateWorkoutIds} workout(s) are saved twice.`);
    if(b.daysSinceWeighIn > 21) o.push(`Last weigh-in was ${b.daysSinceWeighIn} days ago: bodyweight lifts, the training level and maintenance calories use that weight.`);
    if(!b.weighIns) o.push('No weigh-ins: bodyweight-based exercises and ranks use a default weight.'); else if(b.change30dKg !== null) o.push(`Bodyweight changed ${b.change30dKg} kg over the last 30 days.`);
    if(r.recovery.check.issued < 3) o.push('Too few RECOVERY+ forecasts saved yet to say anything about accuracy.');
    else o.push(`Of ${r.recovery.check.trainedBeforeReady + r.recovery.check.trainedAfterReady} muscle-group forecasts later tested by a workout (one per workout), ${r.recovery.check.trainedBeforeReady} were trained before the forecast ready time.`);
    (r.progress ? r.progress.indicators : []).forEach(i => o.push(`Is the app helping? ${i.what}: ${i.value} → ${i.verdict}.`));
    if(r.log.errors.length) o.push(`${r.log.errors.reduce((a, e) => a + e.times, 0)} app error(s) of ${r.log.errors.length} kind(s) were caught on this device; see log.errors.`);
    return o;
  }
  // the same kind of short notes, but only in the exported file: text() prints the observations on the User Profile page, and the owner does not want these on screen (2 Jan 2027)
  function fileNotes(r){ const o = [];
    const ad = r.advice; if(ad && ad.n >= 5) o.push(`Next-weight suggestions checked: ${ad.n}. Fitted ${ad.fitPct}%, too heavy ${ad.heavy}, too light ${ad.light}${ad.n < 30 ? ' (still few)' : ''}.`);
    const off = ad ? ad.planReps.filter(p => p.off) : []; if(off.length) o.push(`The plan asks for other reps than they do on ${off.length} exercise(s): ${off.slice(0, 6).map(p => `${p.id} ${p.plan} (really ${p.usual})`).join(', ')}. Suggested weights follow the plan's reps, so they miss there.`);
    if(ad && ad.rest.n >= 20 && ad.rest.longerPct >= 60) o.push(`Rests are longer than the timer ${ad.rest.longerPct}% of the time (timer ${ad.rest.askedSeconds} s, really about ${ad.rest.takenSeconds} s).`);
    const co = r.coaches; if(co && co.suggestions.answered) o.push(`Coach cards: ${co.suggestions.applied} applied, ${co.suggestions.undone} of them undone, ${co.suggestions.refused} refused.`);
    const now = r.log.errors.filter(e => e.inThisVersion).length; if(r.log.errors.length) o.push(now ? `${now} of the ${r.log.errors.length} error kind(s) also happened in the version they have now.` : 'None of the caught errors are in the version they have now.');
    return o;
  }
  // Effort slider (Dec 2026: 5 words on screen, a step 1-10 saved; old 6-level ratings read as their step). How often it is used, the spread, and what
  // the app makes of it: workout load (step × minutes, this week vs the usual week), felt harder / easier than expected, and the trend. Read-only.
  function effort(){ const RC = typeof RecoveryCore !== 'undefined' ? RecoveryCore : null, ss = sesSorted(); if(!RC || !RC.effortOf) return { available: false };
    const since = new Date(Date.now() - 84 * 864e5).toISOString().slice(0, 10), L = ss.filter(s => s.date >= since), R = L.filter(s => RC.effortOf(s));
    const words = ['Low', 'Medium', 'High', 'Very High', 'Max'], spread = {}; words.forEach(w => { spread[w] = 0; }); R.forEach(s => { spread[words[RC.effortWord(RC.effortOf(s)) - 1]]++; });
    const steps = R.map(s => RC.effortOf(s)).sort((a, b) => a - b), last = R.slice(-8).map(s => { const sp = RC.effortSurprise ? RC.effortSurprise(s, ss) : null;
      return { date: s.date, name: s.name || null, step: RC.effortOf(s), word: words[RC.effortWord(RC.effortOf(s)) - 1], minutes: s.mins || null, load: RC.sessionLoad ? RC.sessionLoad(s) : null, oldScale: !('effort10' in s), ...(sp ? { expected: sp.expected, felt: sp.kind } : {}) }; });
    return { available: true, ratedLast12w: R.length, workoutsLast12w: L.length, ratedPct: L.length ? Math.round(R.length / L.length * 100) : null, medianStep: steps.length ? steps[Math.floor(steps.length / 2)] : null,
      spread, oldScaleRatings: R.filter(s => !('effort10' in s)).length, load: RC.effortLoad ? RC.effortLoad(ss, Date.now()) : null, trend: RC.effortTrend ? RC.effortTrend(ss, Date.now()) : null, last }; }
  // o.brief: only what other parts of the app read (AthleteState.habits asks for the early retests); never the learned part, which asks habits back
  function report(o){
    if(!(o && o.brief)) flushPages(); const m = load(), r = { kind: 'food-tracker-beta-profile', schema: 3, generatedAt: new Date().toISOString(), app: { version: typeof VERSION === 'undefined' ? null : VERSION, language: (g('ui') || {}).lang || null,
        timezone: (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || null, screen: typeof screen === 'object' ? screen.width + 'x' + screen.height : null, standalone: !!(typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) },
      loggingSince: new Date(m.since).toISOString() };
    r.body = body(); r.goals = goals(); r.settings = settingsSummary(); r.food = food(); r.training = training();
    r.recovery = recovery(m); r.effort = effort();
    r.progress = progress(m, r.recovery.check);
    // Learning 1.0 batch 2: the silent scorecard (how right the app has been: recovery expected vs actual, next-weight suggestions reached)
    try{ r.scorecard = typeof AthleteScore !== 'undefined' ? AthleteScore.summary() : null; }catch(e){ r.scorecard = null; }
    r.advice = o && o.brief ? null : att(advice, null); r.coaches = o && o.brief ? null : att(coaches, null); r.pagesUsed = o && o.brief ? null : att(() => pagesUsed(m), null);   // 2 Jan 2027 (owner): suggested against done, how the coaches are used, which pages
    r.workouts = o && o.brief ? null : att(workoutLog, null); r.logging = att(loggingQuality, null); r.foodDetail = o && o.brief ? null : att(foodDetail, null); r.supplements = att(supplements, null);
    r.learned = o && o.brief ? null : att(learned, null);   // what the app concluded about the person and from what, so a wrong line can be traced from this file
    r.usage = att(() => typeof UsageProfile !== 'undefined' ? UsageProfile.profile() : null, null);   // how they record things (js/athlete/usage.js), read by Away Mode
    // the Athlete Tree: every branch's line as the coaches see it (not their chats and own words), and what was learned about which branches to open
    r.tree = o && o.brief ? null : att(() => typeof AthleteTree === 'undefined' ? null : { branches: AthleteTree.map({ skip: ['chats', 'notes', 'ideas', 'corrections'] }).split('\n').filter(Boolean), learnedToOpen: AthleteTree.lessons ? AthleteTree.lessons() : [] }, null);
    r.log = { opensPerDay: m.opens, errors: errorKinds(m.errors), versions: (Array.isArray(m.vers) ? m.vers : []).map(v => ({ version: v[0], from: dayKey(v[1]) })), workoutsFinishedSinceLogging: m.workouts.length };
    r.features = { usesTemplates: r.training.templates > 0, usesCustomExercises: r.training.customExercises > 0, logsFood: r.food.daysLogged > 0, logsWeight: r.body.weighIns > 0,
      usesRank: !!(r.body.rankPick || (g('profile') || {}).rankSeason), usesRIR: (r.training.annotationUse.rirPct || 0) > 0, usesDrops: (r.training.annotationUse.dropPct || 0) > 0, usesLeftRight: (r.training.annotationUse.leftRightPct || 0) > 0 };
    r.who = who(r);
    r.observations = observations(r); r.fileNotes = o && o.brief ? null : att(() => fileNotes(r), []);
    r.howToRead = 'Observations and fileNotes first, then the numbers. workouts = the last 30, set by set (BW = body weight, F = to failure, W = warm-up, D / d = drop, L / R = one side). A Left / Right pair counts as one set everywhere. foodDetail = the last 30 days. learned = what the app concluded and why. logging = what is missing in the records. advice = what the app suggested against what was done (plannedReps, suggested and suggestionWas are also next to each exercise in workouts). coaches and pagesUsed = counts only, no words. recovery.check compares each issued RECOVERY+ forecast with the next time that muscle group was trained. Missing data means unknown, not bad. Nothing here was changed by the profiler.';
    return r;
  }
  // a plain-text version for the screen in Settings (short)
  function text(r){ r = r || report(); const L = ['Observations'].concat(r.observations.map(s => '• ' + s));
    L.push('', `Workouts: ${r.training.sessions} · Food days: ${r.food.daysLogged} · Weigh-ins: ${r.body.weighIns} · RECOVERY+ forecasts saved: ${r.recovery.check.issued}`); return L.join('\n'); }
  async function exportFile(){
    const r = report(), blob = new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }), name = 'foodtracker-beta-profile-' + dayKey(Date.now()) + '.json';
    try{ return await Phone.shareFile(blob, name); }catch(e){ if(e && e.name === 'AbortError') return 'cancelled'; Phone.download(blob, name); return 'downloaded'; }
  }
  return { tick, tickIdle, afterWorkout, report, text, exportFile, forecastNow, logError, page, win, flushPages };
})();
