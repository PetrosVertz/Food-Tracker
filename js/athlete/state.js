// Athlete OS · state: one read-only view of the athlete, built from the app's OWN records. It stores nothing.
// Food Track · Gym Buddy — plain browser script. The records stay where they are (dayLog, sessions, targets, weights, days, gymPlan,
// profile, foodFix, aiKnow …) and their owners stay the only writers. This file reads them through the owners' functions
// (dayTotals, targetFor, dayInfo, recMapNow …) so no rule is written twice.
//
// get(slice) → plain object, cached until an event says one of its sources changed (AthleteEvents), the day changes, or its ttl ends.
// Every fact says what kind of fact it is, so a coach never mistakes an estimate for a measurement:
//   measured   recorded by the user as it happened (a finished workout, a weigh-in, a logged food)
//   reported   set or said by the user (targets, plan, profile, goal)
//   calculated worked out by the app from records (totals, recovery hours, trends)
//   inferred   a guess by the app (a schedule guessed from last week)
// Missing data stays missing: a field is null / absent, never a default (bodyW() falls back to 75 kg for the UI; this file does not).

const AthleteState = (() => {
  const DAY = 864e5, ver = {}, cache = {}, stats = { builds: 0, hits: 0 };
  // the app's globals, looked up by name at call time (top-level let/const of other scripts are shared but not on window); undefined when absent
  const G = {
    profile: () => typeof profile !== 'undefined' ? profile : undefined,
    lang: () => typeof lang !== 'undefined' ? lang : undefined,
    todayKey: () => typeof todayKey !== 'undefined' ? todayKey : undefined,
    weights: () => typeof weights !== 'undefined' ? weights : undefined,
    targets: () => typeof targets !== 'undefined' ? targets : undefined,
    dayLog: () => typeof dayLog !== 'undefined' ? dayLog : undefined,
    dayTotals: () => typeof dayTotals !== 'undefined' ? dayTotals : undefined,
    targetFor: () => typeof targetFor !== 'undefined' ? targetFor : undefined,
    dayInfo: () => typeof dayInfo !== 'undefined' ? dayInfo : undefined,
    sessions: () => typeof sessions !== 'undefined' ? sessions : undefined,
    active: () => typeof active !== 'undefined' ? active : undefined,
    RANK04: () => typeof RANK04 !== 'undefined' ? RANK04 : undefined,
    gymBwDash: () => typeof gymBwDash !== 'undefined' ? gymBwDash : undefined,
    isCardio: () => typeof isCardio !== 'undefined' ? isCardio : undefined,
    isMainSet: () => typeof isMainSet !== 'undefined' ? isMainSet : undefined,
    setsOf: () => typeof setsOf !== 'undefined' ? setsOf : undefined,
    HEADS: () => typeof HEADS !== 'undefined' ? HEADS : undefined,
    RecoveryPlus: () => typeof RecoveryPlus !== 'undefined' ? RecoveryPlus : undefined,
    RecoveryCore: () => typeof RecoveryCore !== 'undefined' ? RecoveryCore : undefined,
    recMapNow: () => typeof recMapNow !== 'undefined' ? recMapNow : undefined,
    recMap: () => typeof recMap !== 'undefined' ? recMap : undefined,
    logFix: () => typeof logFix !== 'undefined' ? logFix : undefined,
    kitchenOn: () => typeof kitchenOn !== 'undefined' ? kitchenOn : undefined,
    liveItems: () => typeof liveItems !== 'undefined' ? liveItems : undefined,
    Streak: () => typeof Streak !== 'undefined' ? Streak : undefined,
    exById: () => typeof exById !== 'undefined' ? exById : undefined,
    e1rm: () => typeof e1rm !== 'undefined' ? e1rm : undefined,
    tpls: () => typeof tpls !== 'undefined' ? tpls : undefined,
    Profiler: () => typeof Profiler !== 'undefined' ? Profiler : undefined,
    settings: () => typeof settings !== 'undefined' ? settings : undefined,
    athleteStressRecords: () => typeof athleteStressRecords !== 'undefined' ? athleteStressRecords : undefined,
    gymPlan: () => typeof gymPlan !== 'undefined' ? gymPlan : undefined,
    rankStrength: () => typeof rankStrength !== 'undefined' ? rankStrength : undefined,
    latestWeight: () => typeof latestWeight !== 'undefined' ? latestWeight : undefined,
  };
  const g = n => G[n] ? G[n]() : undefined;
  const num = v => v === '' || v === null || v === undefined || !isFinite(+v) ? null : +v;
  const r0 = v => v == null ? null : Math.round(v), r1_ = v => v == null ? null : Math.round(v * 10) / 10;
  const today = () => (g('todayKey') || (() => new Date().toLocaleDateString('en-CA')))();
  const addD = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
  const ago = d => Math.round((new Date(today() + 'T12:00:00') - new Date(d + 'T12:00:00')) / DAY);

  // ---- Coaches 3.0 B1: a day's food log is complete, half-logged or unknown — never "ate nothing" ----
  // 'none' nothing logged (unknown) · 'open' today (still going) · 'full' / 'part' the user said it was / was not everything
  // (profile.dayFull, written by AthleteCheckins.markDay) · 'low' unconfirmed and well under the day's target (looks half-logged) · 'ok' looks complete
  // Learning 1.0 batch 4: read quietly against the person's OWN usual complete day too, so the app only asks when it cannot tell:
  //   way under (< 35 % of the target, or < 700 kcal with none) → 'low', no question · under the line but nothing logged after a time 4+ h
  //   before their usual last entry (a meal missing) → 'low', no question · under the line but close to what they usually eat on a full
  //   day (85 %+) → 'ok' (the target is just high for them) · above the line but the evening is missing AND well under their usual (< 75 %)
  //   → 'low', no question · else as before. dayDoubt(d): a 'low' day the app cannot tell (the only one the "Was that everything?" asks).
  const LOW = .55, LOW_NO_TARGET = 1000, SURE_LOW = .35, SURE_NO_TARGET = 700, EARLY_MIN = 240;
  const kcalOf = l => l.reduce((a, e) => a + (+e.kcal || 0), 0);
  const lastMin = l => { let m = null; l.forEach(e => { const x = /^(\d{1,2}):(\d{2})/.exec(String(e && e.time || '')); if(x && +x[1] < 24){ const v = +x[1] * 60 + +x[2]; if(m == null || v > m) m = v; } }); return m; };
  const tgOf = d => { try{ return g('targetFor') ? g('targetFor')(d) : null; }catch(e){ return null; } };
  const med = a => { if(!a.length) return null; const s = a.slice().sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
  // the usual complete day (last 28 days, before today): days they confirmed, or at / above the line; 7+ needed → { kcal, last (minutes) | null, n }
  // Away Mode (js/away.js): days away never count for averages; look-backs reach further so a trip does not empty them
  const AWM = () => typeof Away !== 'undefined' ? Away : null, offDay = d => { const A = AWM(); return !!A && A.isOff(d); }, reach = n => { const A = AWM(); return A ? A.reach(n) : n; };
  // what was recorded away counts a quarter (Away.weight), what is missing there counts nothing (owner, 31 Dec 2026)
  const wOf = d => { const A = AWM(); return A && A.weight ? A.weight(d) : 1; };
  const wmed = a => { if(!a.length) return null; if(a.every(x => x[1] === 1)) return med(a.map(x => x[0])); const s = a.slice().sort((x, y) => x[0] - y[0]), T = s.reduce((n, x) => n + x[1], 0) / 2; let c = 0; for(const x of s){ c += x[1]; if(c >= T) return x[0]; } return s[s.length - 1][0]; };
  let usualC = null;
  function usualDay(){ const dl = g('dayLog') || {}, said = (g('profile') || {}).dayFull || {}, t = today(); let sig = t;
    const ds = []; for(let i = 1, R = reach(28); i <= R; i++){ const d = addD(t, -i), l = dl[d] || []; if(!l.length) continue; const k = kcalOf(l); sig += '|' + (offDay(d) ? 'a' : '') + l.length + ':' + Math.round(k) + ':' + (said[d] == null ? '' : said[d]); ds.push([d, l, k]); }
    if(usualC && usualC.sig === sig) return usualC.v;
    const ok = ds.filter(([d, l, k]) => { if(said[d] === 1) return true; if(said[d] === 0) return false; const tg = tgOf(d); return k >= (tg && tg.k > 0 ? tg.k * LOW : LOW_NO_TARGET); });
    const n = ok.reduce((a, x) => a + wOf(x[0]), 0), ls = ok.map(([d, l]) => [lastMin(l), wOf(d)]).filter(v => v[0] != null);
    const v = n >= 7 ? { kcal: Math.round(wmed(ok.map(x => [x[2], wOf(x[0])]))), last: ls.reduce((a, x) => a + x[1], 0) >= 5 ? wmed(ls) : null, n: Math.round(n) } : null;
    usualC = { sig, v }; return v; }
  function readDay(d){ const l = ((g('dayLog') || {})[d]) || []; if(!l.length) return { st: 'none' }; if(d >= today()) return { st: 'open' };
    const said = ((g('profile') || {}).dayFull || {})[d]; if(said === 1) return { st: 'full' }; if(said === 0) return { st: 'part' };
    const k = kcalOf(l), tg = tgOf(d), has = tg && tg.k > 0, line = has ? tg.k * LOW : LOW_NO_TARGET;
    const U = usualDay(), lm = lastMin(l), early = !!(U && U.last != null && lm != null && U.last - lm >= EARLY_MIN);
    if(k < (has ? tg.k * SURE_LOW : SURE_NO_TARGET)) return { st: 'low', why: 'very' };
    if(k < line){ if(early) return { st: 'low', why: 'early' }; if(U && k >= U.kcal * .85) return { st: 'ok', why: 'usual' }; return { st: 'low', doubt: true }; }
    if(early && U && k < U.kcal * .75) return { st: 'low', why: 'early' };
    return { st: 'ok' }; }
  function dayStatus(d){ return readDay(d).st; }
  const dayDoubt = d => !!readDay(d).doubt;
  const counts = d => { if(offDay(d)) return false; const s = dayStatus(d); return s === 'full' || s === 'ok'; };   // the days averages and maintenance may use
  const dayWeight = d => { const s = dayStatus(d); return s === 'full' || s === 'ok' ? wOf(d) : 0; };   // the same days for the profile's habits: a complete day away counts a quarter
  // the trend weight: a daily moving average (each day 10% of the new weigh-in, gaps filled in a straight line) over the last 90 days.
  // kg = the trend at the last weigh-in; kgPerWeek = the fitted rate over the last 28 days (see below); swing = last weigh-in − trend.
  function trendWeight(w, n){ w = w || {}; const v = d => { const x = w[d]; return num(x && typeof x === 'object' ? x.kg : x); };
    const ds = Object.keys(w).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && v(d) > 30 && ago(d) <= (n || 90) && ago(d) >= 0).sort(); if(!ds.length) return null;
    const pts = []; let tr = v(ds[0]);
    for(let i = 0; i < ds.length; i++){ const a = ds[i], b = ds[i + 1], va = v(a); if(i) tr += .1 * (va - tr); pts.push({ d: a, kg: Math.round(tr * 100) / 100 });
      if(!b) break; const gap = Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / DAY), vb = v(b);
      for(let k = 1; k < gap; k++){ tr += .1 * (va + (vb - va) * k / gap - tr); pts.push({ d: addD(a, k), kg: Math.round(tr * 100) / 100 }); } }
    // the rate: a straight line fitted through the weigh-ins of the last 28 days (no lag, one odd weigh-in moves it little); 3+ weigh-ins over 7+ days
    const end = pts[pts.length - 1], rw = ds.filter(d => ago(d) - ago(end.d) <= 28), span = rw.length ? ago(rw[0]) - ago(end.d) : 0;
    let rate = null, rateSe = null; if(rw.length >= 3 && span >= 7){ const xs = rw.map(d => -ago(d)), ys = rw.map(v), mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
      const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0); if(den > 0){ const b = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / den; rate = Math.round(b * 7 * 100) / 100;
        // Learning 1.0 batch 3: how uncertain the rate is (standard error of the slope, kg / week); with 3 points it is taken as at least 0.15
        const sse = xs.reduce((a, x, i) => a + (ys[i] - my - b * (x - mx)) ** 2, 0); rateSe = Math.round(Math.max(rw.length > 3 ? 0 : .15, Math.sqrt(sse / Math.max(1, rw.length - 2) / den) * 7) * 100) / 100; } }
    return { kg: r1_(end.kg), raw: v(ds[ds.length - 1]), swing: r1_(v(ds[ds.length - 1]) - end.kg), n: ds.length, pts,
      kgPerWeek: rate, weeks: rate != null ? Math.round(span / 7) : null, ...(rateSe != null ? { rateSe } : {}) }; }

  // ---- Coaches 3.0 B2: real maintenance = the average of the complete days in the last 28 + what the trend weight did meanwhile
  // (7,700 kcal per kg). Needs 10 complete days and a trend over at least 2 weeks; otherwise unknown (null). Rounded to 50 kcal.
  // → { kcal, lo, hi, sure, intake, kgPerWeek, days, weeks, kind }
  // Away Mode: a trip of 3+ days is never mixed in (its food is unknown but its weight change is not): the days since it when there are enough,
  // else the estimate as it stood the day before the trip.
  function maintenance(){ const A = AWM(), tr = A && A.lastTrip(28); if(!tr) return maint_(null, today());
    return (tr.to && maint_(addD(tr.to, 1), today())) || maint_(null, addD(tr.from, -1)) || null; }
  function maint_(from, end){ const past = ago(end), ds = []; if(past > 60) return null;
    for(let i = past ? 0 : 1; i <= (past ? 27 : 28); i++){ const d = addD(end, -i); if(from && d < from) break; if(counts(d)) ds.push(d); } if(ds.length < 10) return null;
    let W = g('weights'); if(from || past){ const all = W || {}; W = {}; Object.keys(all).forEach(d => { if((!from || d >= from) && d <= end) W[d] = all[d]; }); }
    const tw = trendWeight(W, 35 + past); if(!tw || tw.kgPerWeek == null || tw.weeks < 2) return null;
    const kd = ds.map(d => ((g('dayLog') || {})[d] || []).reduce((s, e) => s + (+e.kcal || 0), 0)), intake = kd.reduce((a, v) => a + v, 0) / ds.length;
    // Learning 1.0 batch 3: a range, not one number — the uncertainty of the average intake (day-to-day spread ÷ √days) and of the weight
    // trend (its slope's standard error × 1,100 kcal per kg a week), together; at least ±100. sure: ±150 or less 'sure', ±300 'fair', else 'learning'.
    const sd = Math.sqrt(kd.reduce((a, v) => a + (v - intake) ** 2, 0) / Math.max(1, kd.length - 1)), seI = sd / Math.sqrt(kd.length), seT = (tw.rateSe || 0) * 1100;
    const kcal = Math.round((intake - tw.kgPerWeek * 1100) / 50) * 50, half = Math.max(100, Math.round(Math.sqrt(seI * seI + seT * seT) / 50) * 50);
    return { kcal, lo: kcal - half, hi: kcal + half, sure: half <= 150 ? 'sure' : half <= 300 ? 'fair' : 'learning',
      intake: Math.round(intake), kgPerWeek: tw.kgPerWeek, days: ds.length, weeks: tw.weeks, kind: 'calculated' }; }

  // ---- Coaches 3.0 B6: the goal timeline — the goal weight the user told a coach (profile.goalWeight { kg, at }, saved from an Apply card)
  // and when the trend weight reaches it at the current pace. status: 'reached' (within 0.5 kg) | 'on' (a date) | 'fast' (a date, but faster
  // than is easy to keep: over 1% of body weight a week when losing, 0.5% when gaining) | 'slow' (over 2 years) | 'away' | 'flat' | 'unknown'
  // (no trend yet: 2 weeks of weigh-ins). kg: a goal to try (the Apply card's preview), else the saved one. A damaged one is ignored.
  // Coaches 3.0 C10, Engines 1.0 fix 9: the training level → how fast weights go up (GymIntel.progression), how long "stuck" takes, the weekly set
  // band (setBand) and how the coaches talk. Three things together, the measured one first:
  //   lifts   how strong each ranked lift of the last 90 days is for their sex and size (rankStrength in js/rank-v04.js: the rank's own maths on one
  //           fixed scale, so a new season or an easier ladder never changes anybody's coaching); 2+ lifts, each done in 2+ workouts.
  //           Gold-ish (LVL) = improving, Platinum = intermediate, Diamond = advanced: at least half of the lifts there (owner, 22 Dec 2026: the ladder
  //           asks a lot of pull-ups and dips next to barbell lifts, so a tie never makes a beginner; for advanced a tie counts down), or the best big
  //           lift (BIG) of at least half of the kinds (push, pull, legs), so curls or legs they rarely train do not pull anybody down (owner, Dec 2026:
  //           "I am not a beginner"). One lift at intermediate among light ones = improving. (Until 22 Dec 2026: 1RM ÷ body weight, which called
  //           strong heavier people beginners.)
  //   months  12+ calendar months with 4+ workouts in the app = at least intermediate
  //   typed   the Athlete Profile's experience: "over 3 years" = at least intermediate; "1-3 years" with lifts from Gold, or one from Platinum = intermediate, else improving; "about a year" = at least improving; with no
  //           measured lift their own answer is the level (AthleteProfile.experienceLevel). It never makes anybody advanced against their lifts
  // unknown: nothing measured and nothing typed (a lifter new to the app is never called a beginner without numbers). basis: strength | typed | history.
  // Not Right on About You (key 'exp') turns it off everywhere. Kept until workouts, profile or weigh-ins change (an edit on the same day counts).
  // improving (owner, 22 Dec 2026: "1 extra experience level"): the step between beginner and intermediate. Every lift gets its own step first, from
  // LVL.load; pull-ups and dips have their own steps (LVL.bw: the ladder asks a lot of them next to barbell lifts; the rank badges are not touched).
  const LVL = { load: [4, 9, 12], bw: [3, 6, 10], gold: 6, days: 90, months: 12 }, LNAME = ['beginner', 'improving', 'intermediate', 'advanced'];
  const stepOf = (id, n) => { const v = ((g('RANK04') || {}).bwVar || {})[id], c = v && (v[0] === 'pullup' || v[0] === 'dips') ? LVL.bw : LVL.load; return c.filter(x => n >= x).length; };
  const BIG = Object.fromEntries([['push', 'bench incline_bench decline_bench db_bench incline_db decline_db floor_press dips ohp db_shoulder push_press'],
    ['pull', 'pullup chinup wide_pullup neutral_pullup bb_row pendlay_row tbar_row db_row chest_supported_row seal_row'],
    ['legs', 'squat front_squat box_squat deadlift sumo_deadlift trap_bar_dl rdl hip_thrust bulgarian lunges']].flatMap(([k, l]) => l.split(' ').map(id => [id, k])));
  let EXP = null;
  function experience(){ const k = [today(), (g('sessions') || []).length, ver.sessions || 0, ver.profile || 0, ver.weights || 0, (g('profile') || {}).sex || '', (g('profile') || {}).expSelf || '', g('latestWeight') ? g('latestWeight')() : ''].join('|');
    if(EXP && EXP.k === k) return EXP.v; let v = null; try{ v = experience_(); }catch(e){ v = { level: 'unknown' }; } EXP = { k, v }; return v; }
  function experience_(){ const S = (g('sessions') || []).filter(s => s && s.date), mon = {}; S.forEach(s => { const m = s.date.slice(0, 7); mon[m] = (mon[m] || 0) + 1; });
    const months = Object.values(mon).filter(n => n >= 4).length, P = g('profile') || {}, typed = ['new', 'mid', 'some', 'years'].includes(P.expSelf) ? P.expSelf : null, rs = g('rankStrength'), from = addD(today(), -LVL.days), cnt = {}, ns = [], st = [], kinds = {}; let big = 0;
    if(rs){ S.filter(s => s.date >= from).forEach(s => new Set((s.exercises || []).map(x => x && x.exId).filter(Boolean)).forEach(id => { cnt[id] = (cnt[id] || 0) + 1; }));
      Object.keys(cnt).filter(id => cnt[id] >= 2).forEach(id => { const n = rs(id, from), q = BIG[id]; if(n != null){ const z = stepOf(id, n); ns.push(n); st.push(z); if(q){ big++; kinds[q] = Math.max(z, kinds[q] ?? -1); } } }); }
    const up = (a, b) => a - b, ks = Object.values(kinds).sort(up), kd = big >= 2 && ks.length >= 2 ? ks : null, two = ns.sort(up).length >= 2; st.sort(up);
    const med = two ? ns[Math.floor((ns.length - 1) / 2)] : null, at = f => two ? Math.max(st[Math.floor(f(st.length))], kd ? kd[Math.floor(f(kd.length))] : 0) : 0, low = at(n => (n - 1) / 2), half = at(n => n / 2), top = st[st.length - 1], out = (level, basis) => ({ level, months, lifts: ns.length, strength: med, basis });
    if(med != null){ if(low >= 3) return out('advanced', 'strength'); if(half >= 2) return out('intermediate', 'strength');
      if(months >= LVL.months) return out('intermediate', 'history'); if(typed === 'years' || (typed === 'some' && (med >= LVL.gold || top >= 2))) return out('intermediate', 'typed');
      if(half >= 1 || top >= 2) return out('improving', 'strength'); return typed === 'some' || typed === 'mid' ? out('improving', 'typed') : out(LNAME[0], 'strength'); }
    return months >= LVL.months && typed !== 'years' ? out('intermediate', 'history') : out('unknown', 'none'); }
  // how many hard sets a week a muscle needs to grow, by level (the coaches' band): [enough for most, plenty]. Beginners grow on less
  const SETBAND = { beginner: [6, 12], improving: [8, 16], intermediate: [10, 20], advanced: [12, 20], unknown: [10, 20] };
  const setBand = lvl => SETBAND[lvl] || SETBAND.unknown;
  // Coaches 3.0 C12: food preferences from the diary (last 60 days, 10+ logged days): Greek dishes (a word list, Latin + Greek letters,
  // accents ignored; 3+ days and 10%+ of logged days) and how they cook (their saved meals on 30%+ of days = cooks their own; mostly
  // single ready foods = quick). The foods they eat most and the suggestions they skip already come from Know.food(); likes / dislikes /
  // cooking time said in a chat are coach notes. Not Right on About You (keys greek, cook) leaves a line out.
  const GREEK = ['souvlak', 'gyro', 'mousak', 'pastits', 'gemist', 'yemist', 'fasolad', 'fakes', 'spanakopit', 'tiropit', 'horiatik', 'greek salad', 'tzatzik', 'keftede', 'soutzoukak',
    'stifad', 'kleftik', 'briam', 'giouvets', 'dolmad', 'avgolemon', 'revithi', 'gigantes', 'bougats', 'koulour', 'horta', 'fava', 'taramosalat', 'kokkinist', 'kritharot', 'hilopit', 'fasolakia', 'bamies',
    'σουβλακ', 'γυρο', 'μουσακ', 'παστιτσ', 'γεμιστ', 'φασολαδ', 'φακες', 'σπανακοπιτ', 'τυροπιτ', 'χωριατικ', 'τζατζικ', 'κεφτεδ', 'σουτζουκακ', 'στιφαδ', 'κλεφτικ', 'μπριαμ',
    'γιουβετσ', 'ντολμαδ', 'αυγολεμον', 'ρεβιθ', 'γιγαντες', 'μπουγατσ', 'κουλουρ', 'χορτα', 'φαβα', 'ταραμοσαλατ', 'κοκκινιστ', 'κριθαροτ', 'χυλοπιτ', 'φασολακια', 'μπαμιες'];
  const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ');
  const GK = GREEK.map(fold);
  let FP = null;
  function foodPrefs(){ const D = g('dayLog') || {}, k = [today(), Object.keys(D).length, JSON.stringify(Object.values(D).slice(-3).map(l => (l || []).length))].join('|'); if(FP && FP.k === k) return FP.v;
    let v = null; try{ v = foodPrefs_(D); }catch(e){} FP = { k, v }; return v; }
  function foodPrefs_(D){ const from = addD(today(), -60), ds = Object.keys(D).filter(d => d >= from && d < today() && (D[d] || []).length); if(ds.length < 10) return null;
    const gr = {}, grDays = new Set(); let mealDays = 0, items = 0, singles = 0;
    ds.forEach(d => { let meal = false; D[d].forEach(e => { if(!e) return; items++; if(e.kind === 'meal') meal = true; else singles++;
      const n = fold(e.name); const hit = GK.findIndex(w => n.includes(w)); if(hit > -1){ grDays.add(d); const nm_ = String(e.name).trim(); gr[nm_] = (gr[nm_] || 0) + 1; } }); if(meal) mealDays++; });
    const greek = grDays.size >= 3 && grDays.size >= ds.length * .1 ? Object.entries(gr).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n) : [];
    const cook = mealDays >= ds.length * .3 ? 'own' : items && singles / items >= .9 && mealDays === 0 ? 'quick' : null;
    return { days: ds.length, greek, greekDays: grDays.size, cook }; }
  // Coaches 3.0 C13: strength goals, only the ones the user stated in a coach chat (saved by the setStrengthGoal Apply card in
  // profile.strengthGoals: [{ exId, kg, reps, by?, at }], at most 3). strengthEta(goal): an honest timeline from their own sessions —
  // best estimated 1RM per session of the last 12 weeks (3+ sessions over 2+ weeks), the pace = the least-squares slope per week, now =
  // the best of the last 3 weeks (else the last session). reached · on (by the date) · behind · far (> 2 years) · flat (no gain) ·
  // unknown (not enough sessions). Damaged entries are ignored.
  function strengthGoals(){ const L = (g('profile') || {}).strengthGoals; return Array.isArray(L) ? L.filter(x => x && typeof x === 'object' && typeof x.exId === 'string' && +x.kg > 0 && +x.kg <= 500).slice(0, 3) : []; }
  function strengthEta(goal, now){ const e1 = g('e1rm'); if(!goal || !e1) return null; const td = today(), D = 864e5, main = g('isMainSet') || (z => z.type !== 'W');
    const target = Math.round(e1(+goal.kg, Math.max(1, +goal.reps || 1), goal.exId) * 10) / 10, from = addD(td, -84), pts = [];
    (g('sessions') || []).filter(s => s && s.date && s.date >= from && s.date <= td).forEach(s => { let b = 0;
      (s.exercises || []).forEach(x => { if(x && x.exId === goal.exId) (x.sets || []).forEach(z => { if(z && z.done && main(z) && +z.r >= 1 && +z.r <= 12) b = Math.max(b, e1(+z.w || 0, +z.r, x.exId)); }); });
      if(b > 0) pts.push({ t: (new Date(s.date + 'T12:00:00') - new Date(td + 'T12:00:00')) / D, b }); });
    const base = { exId: goal.exId, kg: +goal.kg, reps: +goal.reps || 1, by: goal.by || null, target };
    if(pts.length < 3 || pts[pts.length - 1].t - pts[0].t < 14) return { ...base, status: 'unknown', cur: pts.length ? Math.round(Math.max(...pts.map(p => p.b)) * 10) / 10 : null };
    pts.sort((a, b) => a.t - b.t); const rec = pts.filter(p => p.t >= -21), cur = Math.round((rec.length ? Math.max(...rec.map(p => p.b)) : pts[pts.length - 1].b) * 10) / 10;
    const mt = pts.reduce((a, p) => a + p.t, 0) / pts.length, mb = pts.reduce((a, p) => a + p.b, 0) / pts.length;
    const slope = pts.reduce((a, p) => a + (p.t - mt) * (p.b - mb), 0) / (pts.reduce((a, p) => a + (p.t - mt) ** 2, 0) || 1) * 7, perWeek = Math.round(slope * 10) / 10;
    if(cur >= target) return { ...base, status: 'reached', cur, perWeek };
    if(slope < .1) return { ...base, status: 'flat', cur, perWeek };
    const weeks = Math.ceil((target - cur) / slope), eta = addD(td, weeks * 7);
    return { ...base, status: weeks > 104 ? 'far' : goal.by ? (eta <= goal.by ? 'on' : 'behind') : 'on', cur, perWeek, weeks, eta }; }
  function goalWeight(){ const gw = (g('profile') || {}).goalWeight, kg = gw && typeof gw === 'object' ? num(gw.kg) : null;
    return kg != null && kg >= 30 && kg <= 300 ? { kg: Math.round(kg * 10) / 10, at: typeof gw.at === 'string' ? gw.at.slice(0, 10) : null } : null; }
  function goalEta(kg){ const gw = kg != null ? (num(kg) >= 30 && num(kg) <= 300 ? { kg: Math.round(num(kg) * 10) / 10, at: null } : null) : goalWeight(); if(!gw) return null;
    let tw = null; try{ tw = trendWeight(g('weights'), 35); }catch(e){}
    const out = { kg: gw.kg, at: gw.at, status: 'unknown', date: null, weeks: null, nowKg: tw ? tw.kg : null, kgPerWeek: tw ? tw.kgPerWeek : null };
    if(!tw || !(tw.kg > 0)) return out; const diff = gw.kg - tw.kg;
    if(Math.abs(diff) < .5) return { ...out, status: 'reached' };
    if(tw.kgPerWeek == null || tw.weeks < 2) return out;
    const r = tw.kgPerWeek; if(Math.abs(r) < .05) return { ...out, status: 'flat' }; if(Math.sign(r) !== Math.sign(diff)) return { ...out, status: 'away' };
    const wk = diff / r; if(wk > 104) return { ...out, status: 'slow', weeks: Math.round(wk) };
    const fast = r < 0 ? -r > tw.kg * .01 : r > tw.kg * .005;
    return { ...out, status: fast ? 'fast' : 'on', weeks: Math.round(wk * 10) / 10, date: addD(today(), Math.round(wk * 7)) }; }

  // ---- Coaches 3.0 B8: background stress, ready for the watch. The slot: a global athleteStressRecords() (a future Health / watch adapter,
  // like athleteSleepRecords for sleep, decision D14) returning [{ at: ms or ISO time, level: 0-100 (the watch's own stress score), source }].
  // Never shown, never a number to the user or the AI: only 'raised' (2 of the last 3 days with data at least 15 above the person's own usual
  // and 50+), 'usual', or 'unknown' (no source, under 10 days to learn the usual, nothing in the last 3 days, or switched off:
  // settings.recNoStress, device only). It changes only the coaches' tone and how hard they push; RECOVERY+, targets and the workout schedule never change.
  function stressWatch(now){ now = now || Date.now(); const off = !!((g('settings') || {}).recNoStress), f = g('athleteStressRecords');
    if(off) return { status: 'unknown', reason: 'opted_out' }; let recs = []; try{ recs = typeof f === 'function' ? (f() || []) : []; }catch(e){ recs = []; }
    const by = {}; recs.forEach(r => { const t = typeof r.at === 'number' ? r.at : Date.parse(r.at), v = num(r.level); if(!isFinite(t) || v == null || v < 0 || v > 100 || t > now + 36e5 || now - t > 28 * DAY) return;
      const d = new Date(t).toLocaleDateString('en-CA'); (by[d] = by[d] || []).push(v); });
    const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }, days = Object.keys(by).sort(), td = new Date(now).toLocaleDateString('en-CA');
    const recent = days.filter(d => d >= addD(td, -2)), older = days.filter(d => d < addD(td, -2));
    if(!recent.length) return { status: 'unknown', reason: days.length ? 'stale' : 'no_data' };
    if(older.length < 10) return { status: 'unknown', reason: 'learning', days: days.length };
    const base = med(older.map(d => med(by[d]))), hi = recent.filter(d => { const v = med(by[d]); return v >= base + 15 && v >= 50; }).length;
    return { status: hi >= 2 ? 'raised' : 'usual', days: days.length, basis: 'personal_baseline' }; }
  // Coaches 3.0 C3: the watch first; when it does not say raised, a coach heard them sound tired / stressed in the last day (a 1-day note)
  function stress(now){ const w = stressWatch(now); if(w.status === 'raised' || w.reason === 'opted_out') return w;
    let said = false; try{ said = typeof AthleteMemory !== 'undefined' && AthleteMemory.list(null, now).some(x => x.key === 'mood:low'); }catch(e){}
    return said ? { status: 'raised', basis: 'said' } : w; }

  // ---- Coaches 3.0 B3: what happened after the cards the user applied (last 60 days, not undone), read from the records → short English lines.
  // setTargets (the latest, 10+ days ago): how close they ate to the new target on complete days + the weight trend since; saveWorkout
  // (3+ days ago): how often that workout was done since; setWeekPlan (14+ days ago): planned vs done workouts a week.
  function outcomes(){ const AM = typeof AthleteMemory !== 'undefined' ? AthleteMemory : null; if(!AM || !AM.ledger) return [];
    const L = AM.ledger(null, 200), now = Date.now(), out = [], day = at => new Date(at).toLocaleDateString('en-CA');
    const undone = x => L.some(y => y.act === 'undo' && y.k === x.k && (y.x || '') === (x.x || '') && y.at >= x.at && y.at - x.at < 3 * DAY);
    const ap = L.filter(x => x.act === 'apply' && x.k && now - x.at <= 60 * DAY && !undone(x)), since = x => Math.round((now - x.at) / DAY);
    const st = ap.filter(x => x.k === 'setTargets' && since(x) >= 10).pop();
    if(st){ const D = day(st.at), ds = []; for(let i = 1; i < since(st); i++){ const d = addD(today(), -i); if(d > D && counts(d)) ds.push(d); }
      let ate = 0, tgt = 0; ds.forEach(d => { ate += ((g('dayLog') || {})[d] || []).reduce((a, e) => a + (+e.kcal || 0), 0); let t = null; try{ t = g('targetFor') ? g('targetFor')(d) : null; }catch(e){} tgt += t && t.k ? +t.k : 0; });
      const w = g('weights') || {}, wm = {}; Object.keys(w).filter(d => d > D).forEach(d => { wm[d] = w[d]; }); const tw = trendWeight(wm, 70), gl = (g('targets') || {}).goal;
      const bits = [ds.length >= 5 && tgt > 0 ? `they ate ${Math.round(ate / tgt * 100)}% of the new target on ${ds.length} complete days` : '', tw && tw.kgPerWeek != null ? `weight trend ${tw.kgPerWeek > 0 ? '+' : ''}${r1_(tw.kgPerWeek)} kg/week` : ''].filter(Boolean);
      if(bits.length) out.push(`Target change on ${D} (from a coach card): since then ${bits.join('; ')}${gl ? ` (goal: ${gl})` : ''}.`); }
    const seen = new Set();
    ap.filter(x => x.k === 'saveWorkout' && x.x && since(x) >= 3).reverse().forEach(x => { if(seen.has(x.x)) return; seen.add(x.x); const D = day(x.at);
      const n = (g('sessions') || []).filter(s => s && s.date > D && String(s.name || '').trim().toLowerCase() === x.x.toLowerCase()).length;
      out.push(`Workout "${x.x.replace(/"/g, "'")}" (saved from a coach card on ${D}): ${n ? `done ${n} time${n > 1 ? 's' : ''} since` : 'not done since'}.`); });
    const wp = ap.filter(x => x.k === 'setWeekPlan' && since(x) >= 14).pop();
    if(wp){ const D = day(wp.at), plan = g('gymPlan') || {}, pl = [0, 1, 2, 3, 4, 5, 6].filter(d => plan[d] && plan[d].tpl && plan[d].tpl !== 'rest').length;
      const done = new Set((g('sessions') || []).filter(s => s && s.date > D).map(s => s.date)).size;
      if(pl) out.push(`Week plan from a coach card on ${D}: ${pl} workouts a week planned, ${r1_(done / (since(wp) / 7))} a week done since.`); }
    try{ const t = typeof MealFlow !== 'undefined' ? MealFlow.aiTrial() : ''; if(t) out.unshift(t); }catch(e){}   // Meal Rhythm step 5: the small change they are trying
    return out.slice(0, 5); }

  // ---- the Usage Profiler's details, for the app systems (owner, 22 Dec 2026). Read-only, from the records; too little data → that part is absent.
  // lifts(): { exId: { n, sets, reps, rest, restCost, restOk, failPct } } over the last 12 weeks, Light Weeks left out:
  //   sets / reps  what they really do: the middle number of main sets (only when 60%+ of the last 8 workouts agree) and of the best set's reps; 4+ workouts
  //   rest         seconds from one ticked set to the next (the set itself included; 20-600 s, the rest is a pause), 6+ gaps from 3+ workouts, no supersets
  //   restCost     { reps, short, long, n }: how many MORE reps the next set at the same weight loses after their shorter rests than after their longer
  //                ones. Each drop is first compared with the usual drop at that place in the workout, 6+ pairs each side, the longer rests 45 s+ longer,
  //                a rep or more apart and clearly over the noise (2 standard errors); a link in their own records
  //   restOk       { short, long, n }: the opposite, just as strict: with the same two groups, a loss of a whole rep is ruled out (difference + 2 standard errors under 1)
  //   failPct      share of main sets marked Failure in the last 6 weeks (12+ sets)
  let LFT = null;
  const midOf = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
  function lifts(){ const k = [today(), (g('sessions') || []).length, ver.sessions || 0].join('|'); if(LFT && LFT.k === k) return LFT.v; let v = {}; try{ v = lifts_(); }catch(e){} LFT = { k, v }; return v; }
  function lifts_(){ const out = {}, by = {}, cardio = g('isCardio') || (() => false), from = addD(today(), -84), f6 = addD(today(), -42);
    (g('sessions') || []).filter(s => s && s.date >= from && !s.light && Array.isArray(s.exercises)).sort((a, b) => String(a.start || a.date).localeCompare(String(b.start || b.date))).forEach(s => s.exercises.forEach(x => { if(!x || !x.exId || cardio(x.exId)) return;
      const z = (x.sets || []).filter(q => q && q.done && !q.skip && q.type !== 'W' && !q.drop && q.side !== 'R' && +q.r > 0); if(z.length) (by[x.exId] = by[x.exId] || []).push({ d: s.date, ss: !!x.ss, z }); }));
    Object.entries(by).forEach(([id, L]) => { const o = { n: L.length }, last = L.slice(-8);
      if(last.length >= 4){ const c = midOf(last.map(w => w.z.length)); if(last.filter(w => w.z.length === c).length >= last.length * .6) o.sets = c; o.reps = midOf(last.map(w => Math.max(...w.z.map(q => +q.r)))); }
      const gaps = [], from3 = new Set(), pr = []; L.forEach((w, wi) => { if(w.ss) return; for(let i = 1; i < w.z.length; i++){ const a = w.z[i - 1], b = w.z[i], s = (+b.at - +a.at) / 1000; if(!(+a.at > 0) || !(s >= 20 && s <= 600)) continue; gaps.push(s); from3.add(wi);
        if((+a.w || 0) === (+b.w || 0)) pr.push({ i, s, lost: +a.r - +b.r }); } });
      if(gaps.length >= 6 && from3.size >= 3) o.rest = Math.round(midOf(gaps) / 5) * 5;
      if(pr.length >= 12){ const at = {}; pr.forEach(p => (at[p.i] = at[p.i] || []).push(p)); const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
        Object.values(at).forEach(l => { const m = avg(l.map(p => p.lost)), cut = midOf(l.map(p => p.s)); l.forEach(p => { p.x = p.lost - m; p.short = p.s < cut; }); });
        const A = pr.filter(p => p.short), B = pr.filter(p => !p.short); if(A.length >= 6 && B.length >= 6){ const ma = avg(A.map(p => p.x)), mb = avg(B.map(p => p.x)), vr = (l, m) => l.reduce((q, p) => q + (p.x - m) ** 2, 0) / (l.length - 1) / l.length;
          const sh = midOf(A.map(p => p.s)), lo = midOf(B.map(p => p.s)), df = ma - mb, se = 2 * Math.sqrt(vr(A, ma) + vr(B, mb)), sl = { short: Math.round(sh / 5) * 5, long: Math.round(lo / 5) * 5, n: pr.length }; if(lo - sh >= 45){ if(df >= 1 && df >= se) o.restCost = { reps: Math.round(df), ...sl }; else if(df + se < 1) o.restOk = sl; } } }
      const f = L.filter(w => w.d >= f6).flatMap(w => w.z); if(f.length >= 12) o.failPct = Math.round(100 * f.filter(q => q.type === 'F').length / f.length);
      out[id] = o; });
    return out; }
  // foodTiming(): when they eat, from the times in the diary: complete days of the last 4 weeks (away days out), only days logged as they went (3+ different
  // times over 4+ hours: a day written down in one go says nothing); 10+ such days. → { days, morning, midday, evening (% of the calories before 12:00,
  // 12-17, after 17:00), first, last ('HH:MM', the middle day), most: the part with half or more | null } | null
  let FTM = null;
  function foodTiming(){ const D = g('dayLog') || {}, k = [today(), ver.dayLog || 0, Object.keys(D).length].join('|'); if(FTM && FTM.k === k) return FTM.v; let v = null; try{ v = foodTiming_(D); }catch(e){} FTM = { k, v }; return v; }
  function foodTiming_(D){ const R = [], hm = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; };
    for(let i = 1, n = reach(28); i <= n; i++){ const d = addD(today(), -i); if(!counts(d)) continue; const l = (D[d] || []).map(e => ({ m: hm(e && e.time), k: +(e && e.kcal) || 0 })).filter(e => e.m != null && e.k > 0), tm = [...new Set(l.map(e => e.m))].sort((a, b) => a - b);
      if(tm.length < 3 || tm[tm.length - 1] - tm[0] < 240) continue; const all = l.reduce((a, e) => a + e.k, 0), sh = f => l.filter(f).reduce((a, e) => a + e.k, 0) / all;
      R.push({ a: sh(e => e.m >= 240 && e.m < 720), b: sh(e => e.m >= 720 && e.m < 1020), c: sh(e => e.m >= 1020 || e.m < 240), f: tm[0], l: tm[tm.length - 1] }); }
    if(R.length < 10) return null; const pc = k => Math.round(100 * R.reduce((a, r) => a + r[k], 0) / R.length), cl = k => { const m = Math.round(midOf(R.map(r => r[k])) / 15) * 15; return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
    const o = { days: R.length, morning: pc('a'), midday: pc('b'), evening: pc('c'), first: cl('f'), last: cl('l') }; o.most = ['morning', 'midday', 'evening'].find(k => o[k] >= 50) || null; return o; }
  // gaps(): what is missing in the records and which numbers it makes weaker. → [{ k: 'weigh' | 'food' | 'kg' | 'sex', … }], most useful first; nothing for
  // somebody who does not use that part (no workouts, no food log); away days are not counted as days without a weigh-in
  function gaps(){ const out = [], td = today(), ss = (g('sessions') || []).filter(s => s && s.date >= addD(td, -28)), bwEx = g('gymBwDash'), P = g('profile') || {}, D = g('dayLog') || {};
    const done = ss.flatMap(s => (s.exercises || []).map(x => ({ id: x && x.exId, z: ((x && x.sets) || []).filter(q => q && q.done && !q.skip && q.type !== 'W' && +q.r > 0) })).filter(x => x.z.length));
    const bw = bwEx ? done.find(x => { try{ return bwEx(x.id); }catch(e){ return false; } }) : null; let fd = 0, full = 0; for(let i = 1, n = reach(28); i <= n; i++){ const d = addD(td, -i); if((D[d] || []).length) fd++; if(counts(d)) full++; }
    const W = g('weights') || {}, lw = Object.keys(W).filter(d => +W[d] > 30 && d <= td).sort().pop(), age = lw ? ago(lw) - (AWM() ? AWM().count(lw, td) : 0) : null;
    if((bw || fd >= 5) && (age == null || age >= 14)) out.push({ k: 'weigh', days: age, bw: bw ? bw.id : null });
    if(!P.sex && done.length) out.push({ k: 'sex' });
    const no = {}; if(bwEx) done.forEach(x => { let b = true; try{ b = bwEx(x.id) || (g('isCardio') && g('isCardio')(x.id)); }catch(e){} if(!b) x.z.forEach(q => { if(q.w === '' || q.w == null) no[x.id] = (no[x.id] || 0) + 1; }); });
    const nk = Object.entries(no).sort((a, b) => b[1] - a[1])[0]; if(nk && nk[1] >= 3) out.push({ k: 'kg', id: nk[0], n: nk[1] });
    if(fd >= 5 && full < 10) out.push({ k: 'food', full, need: 10 });
    return out; }

  // ---- Coaches 3.0 B5: training habits from the workouts (last 12 weeks) — what the user skips or swaps in their saved workouts, the rep
  // range they progress best in, real vs planned training days, and a recovery-speed label (bounded: RECOVERY+'s numbers never change;
  // the label only says whether lifting a bit before RECOVERY+'s "ready" usually went fine). Missing data → that part is absent.
  let HAB = null;   // cached per day and per change of workouts / saved workouts / plan
  function habits(){ const hk = [today(), (g('sessions') || []).length, (g('sessions') || []).reduce((a, s) => a + (s && (+s.effort || 0) + (+s.effort10 || 0) * 11), 0), JSON.stringify((g('tpls') || []).map(x => [x.id, (x.exercises || []).map(y => y.exId)])), JSON.stringify(g('gymPlan') || {}), JSON.stringify((g('profile') || {}).away || 0)].join('|'); if(HAB && HAB.k === hk) return HAB.v;
    const v = habits_(); HAB = { k: hk, v }; return v; }
  function habits_(){ const ss = (g('sessions') || []).filter(s => s && s.date && s.date >= addD(today(), -84)).sort((a, b) => String(a.start || a.date).localeCompare(String(b.start || b.date)));
    const ex = id => { try{ return g('exById') ? g('exById')(id) : null; }catch(e){ return null; } }, nm = id => { const x = ex(id); return (x && x.en) || id; };
    const work = x => (x.sets || []).filter(st => st && st.done && !st.skip && st.type !== 'W' && +st.r > 0);
    // done at all: any ticked set counts, also with no kg (bodyweight, bands, holds) and also one set less than planned (owner, Dec 2026)
    const did = (s, id) => (s.exercises || []).some(y => y && y.exId === id && (y.sets || []).some(z => z && z.done && !z.skip));
    const lately = id => ss.filter(s => s.date >= addD(today(), -28) && did(s, id)).length >= 2;   // still done elsewhere → not something they leave out
    const E1 = (w, r, id) => { try{ return g('e1rm') ? g('e1rm')(+w, +r, id) : +w * (1 + +r / 30); }catch(e){ return 0; } };
    const out = { skips: [], swaps: [], sets: [], reps: [], plan: null, real: null, recov: null, effort: null };
    // skipped / swapped: per saved workout still there, each of its exercises vs the sessions started from it (3+ sessions)
    (g('tpls') || []).forEach(tp => { const from = ss.filter(s => s.tplId === tp.id); if(from.length < 3) return;
      (tp.exercises || []).forEach(te => { if(lately(te.exId)) return;
        const i0 = from.findIndex(s => did(s, te.exId)), asked = s => !Array.isArray(s.planned) || s.planned.some(p => p && p[0] === te.exId);
        const seen = (i0 > 0 ? from.slice(i0) : from).filter(asked);   // added to the saved workout later: only the workouts since then count (s.planned says it exactly on newer workouts)
        const miss = seen.filter(s => !did(s, te.exId)); if(miss.length < 3 || miss.length < seen.length * .66) return;
        const grp = (ex(te.exId) || {}).m, inst = {}; miss.forEach(s => (s.exercises || []).forEach(y => { if(!(tp.exercises || []).some(z => z.exId === y.exId) && did(s, y.exId) && grp && (ex(y.exId) || {}).m === grp) inst[y.exId] = (inst[y.exId] || 0) + 1; }));
        const best = Object.entries(inst).sort((a, b) => b[1] - a[1])[0];
        if(best && best[1] >= 2) out.swaps.push({ from: te.exId, to: best[0], name: nm(te.exId), toName: nm(best[0]), n: miss.length, tpl: tp.name || '' }); else out.skips.push({ id: te.exId, name: nm(te.exId), n: miss.length, of: seen.length, tpl: tp.name || '' }); }); });
    // 0.7.11 #3: skips the user chose (Skip Exercise, s.skips) in any workout: 3+ in 12 weeks and at least half the times it was planned
    { const cnt = {}; ss.forEach(s => (s.skips || []).forEach(id => { (cnt[id] = cnt[id] || { n: 0 }).n++; }));
      Object.keys(cnt).forEach(id => { const of = ss.filter(s => (s.skips || []).includes(id) || did(s, id)).length;
        if(cnt[id].n >= 3 && cnt[id].n >= of * .5 && !out.skips.some(z => z.id === id) && !out.swaps.some(z => z.from === id)) out.skips.push({ id, name: nm(id), n: cnt[id].n, of, tpl: '', chosen: true }); }); }
    // sets done vs sets planned (workouts that saved their plan, s.planned): 4+ times, and at least three quarters of them the same way (one less, one more)
    { const by = {}; ss.forEach(s => { if(!Array.isArray(s.planned)) return; s.planned.forEach(p => { if(!Array.isArray(p) || !(+p[1] > 0) || !did(s, p[0])) return;
        const n = (s.exercises || []).filter(x => x && x.exId === p[0]).reduce((a, x) => a + (x.sets || []).filter(z => z && z.done && !z.skip && !z.drop && z.side !== 'R').length, 0); (by[p[0]] = by[p[0]] || []).push([+p[1], n]); }); });
      Object.entries(by).forEach(([id, l]) => { if(l.length < 4) return; const less = l.filter(([p, n]) => n < p), more = l.filter(([p, n]) => n > p), k = less.length >= more.length ? less : more; if(k.length < l.length * .75) return;
        const d = k.map(x => x[1]).sort((a, b) => a - b); out.sets.push({ id, name: nm(id), planned: l[l.length - 1][0], did: d[Math.floor(d.length / 2)], n: k.length, of: l.length }); });
      out.sets = out.sets.filter(x => x.did !== x.planned).sort((a, b) => b.n - a.n); }
    // best rep range: for the most-done exercises (6+ sessions), the bracket of the sessions that raised the estimated 1RM most on average
    // (3+ workouts in it and 2+ in another one to compare with: one or two good days are luck)
    const BR = [[1, 5, '3-5'], [6, 8, '6-8'], [9, 12, '8-12'], [13, 30, '12-20']], byEx = {};
    ss.forEach(s => (s.exercises || []).forEach(x => { const w = work(x); if(!w.length) return; const reps = w.map(st => +st.r).sort((a, b) => a - b), med = reps[Math.floor(reps.length / 2)];
      const row = { e: Math.max(...w.map(st => E1(+st.w || 0, st.r, x.exId))), b: (BR.find(b => med >= b[0] && med <= b[1]) || BR[3])[2] }; if(row.e > 0) (byEx[x.exId] = byEx[x.exId] || []).push(row); }));
    Object.entries(byEx).filter(([, l]) => l.length >= 6).sort((a, b) => b[1].length - a[1].length).slice(0, 5).forEach(([id, l]) => { const gain = {};
      for(let i = 1; i < l.length; i++){ const k = l[i].b, gn = (l[i].e - Math.max(...l.slice(Math.max(0, i - 3), i).map(z => z.e))) / Math.max(1, l[i - 1].e); (gain[k] = gain[k] || []).push(gn); }
      const rk = Object.entries(gain).filter(([, v]) => v.length >= 2).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length, v.length]).sort((a, b) => b[1] - a[1]), best = rk[0];
      if(best && best[1] > 0 && best[2] >= 3 && rk.length >= 2) out.reps.push({ id, name: nm(id), range: best[0] }); });
    // real vs planned training days (last 8 weeks, at least 4 workouts)
    const s8 = ss.filter(s => s.date >= addD(today(), -reach(56)) && s.date < today()), hm8 = s8.filter(s => !offDay(s.date)), first = hm8.map(s => s.date).sort()[0], plan = g('gymPlan') || {};
    const pl = [0, 1, 2, 3, 4, 5, 6].filter(d => plan[d] && plan[d].tpl && plan[d].tpl !== 'rest').length; if(pl) out.plan = pl;
    if(hm8.length >= 4 && first){ const wks = Math.max(1, Math.min(8, Math.round((ago(first) - (AWM() ? AWM().count(first, addD(today(), -1)) : 0)) / 7) || 1)); const D8 = [...new Set(s8.map(s => s.date))].filter(d => d >= first), aw = D8.filter(d => offDay(d)).length * .25; out.real = r1_((D8.reduce((a, d) => a + wOf(d), 0)) / (wks + aw / 7)); }
    // Athlete Profile part 4 (one recovery-speed answer): RECOVERY+'s own personal speed (learned per muscle group from their workouts and ratings) when it
    // has learned 3+ groups; the profiler's early retests below only when RECOVERY+ has not learned enough yet
    try{ const R = g('RecoveryPlus'), pg = R && R.snapshot ? ((R.snapshot() || {}).personal || {}).groups || {} : {}, fs = Object.values(pg).filter(x => x && x.basis !== 'start').map(x => +x.f).filter(isFinite);
      if(fs.length >= 3){ const avg = fs.reduce((a, b) => a + b, 0) / fs.length; out.recov = avg <= .97 ? 'faster' : avg >= 1.03 ? 'slower' : 'normal'; out.recovBasis = 'recovery+';
        // the groups listed are only the ones that differ, so ask the checks too: under a quarter of 8+ checks that way = normal for them
        const sc = R.score ? R.score() : null, off = out.recov === 'faster' ? 'fast' : 'slow'; if(out.recov !== 'normal' && sc && sc.n >= 8 && (+sc[off] || 0) < sc.n * .25) out.recov = 'normal'; } }catch(e){}
    // recovery speed: early retests from the profiler's RECOVERY+ forecasts (when it runs): 4+ of them, lifted at or above their own norm → 'faster'; mostly clearly worse → 'slower'
    // Effort slider (a step 1-10 behind 5 words, read through RecoveryCore.effortOf; old 6-level ratings read as their step; not rated = left out,
    // never guessed). 5+ rated workouts: usual (median step; usualWord 1 Low .. 5 Max), hardRun (latest in a row at step 7+, Very High / Max),
    // room (mostly step 3 or less: can be pushed a bit harder), harder (the last 4 felt 2+ steps, one word, harder than before for the same or less
    // volume: tiredness building up; 8+ rated), tod (morning vs evening, 3+ each, 2+ steps apart: the time of day that feels easier)
    try{ const RC = g('RecoveryCore'), eo = RC && RC.effortOf, r = eo ? ss.filter(s => eo(s)) : []; if(r.length >= 5){
      const v = r.map(eo), av = l => l.reduce((a, s) => a + eo(s), 0) / l.length, vol = l => l.reduce((a, s) => a + (+s.vol || 0), 0) / l.length;
      const e = { n: r.length, usual: v.slice().sort((a, b) => a - b)[Math.floor(v.length / 2)], hardRun: 0 }; e.usualWord = Math.ceil(e.usual / 2);
      for(let i = r.length - 1; i >= 0 && eo(r[i]) >= 7; i--) e.hardRun++;
      if(e.usual <= 3 && v.filter(x => x <= 3).length >= v.length * .6) e.room = true;
      if(r.length >= 8){ const a = r.slice(-4), b = r.slice(0, -4); if(av(a) - av(b) >= 2 && vol(b) > 0 && vol(a) <= vol(b) * 1.05) e.harder = true; }
      const hr = s => { const d = new Date(s.start); return isFinite(d) ? d.getHours() : null; }, am = r.filter(s => hr(s) != null && hr(s) < 12), pm = r.filter(s => hr(s) != null && hr(s) >= 16);
      if(am.length >= 3 && pm.length >= 3 && Math.abs(av(am) - av(pm)) >= 2) e.tod = av(am) < av(pm) ? 'morning' : 'evening';
      // Dec 2026, Effort as information (RecoveryCore): trend (workouts of the same size feel easier = getting fitter, or harder; 10+ rated in 12 weeks),
      // last (the latest rated workout against how workouts of its size usually feel for them: harder / easier / as_expected), load (this week's
      // Effort × minutes against their usual week: spike / low / ok; only when the ratings cover the 4 weeks well)
      if(RC.effortTrend){ const tr = RC.effortTrend(ss, Date.now()); if(tr && tr.kind !== 'steady') e.trend = tr.kind; }
      if(RC.effortSurprise){ const sp = RC.effortSurprise(r[r.length - 1], ss); if(sp) e.last = { kind: sp.kind, diff: sp.diff }; }
      if(RC.effortLoad){ const L = RC.effortLoad(ss, Date.now()); if(L && L.status !== 'unknown') e.load = { status: L.status, ratio: L.ratio }; }
      out.effort = e; } }catch(e){}
    if(!out.recov) try{ const P = g('Profiler'), r = P && P.report ? P.report({ brief: true }) : null, er = r && r.progress && r.progress.earlyRetests; const rows = er && Array.isArray(er.rows) ? er.rows : [];
      if(rows.length >= 4){ const v = rows.map(x => +x.e1rmVsOwnRecentNormPct).filter(isFinite).sort((a, b) => a - b), med = v[Math.floor(v.length / 2)], worse = v.filter(x => x < -5).length;
        out.recov = med >= -2 && worse <= v.length * .25 ? 'faster' : worse >= v.length * .6 ? 'slower' : 'normal'; } }catch(e){}
    return out; }

  // ---- the slices: deps = Store names that change it; day = rebuilt when the date changes; ttl = ms (time-dependent values) ----
  const SLICES = {
    identity: { deps: ['profile'], fn(){ const p = g('profile') || {};
      return { sex: p.sex === 'm' || p.sex === 'f' ? p.sex : null, heightCm: num(p.height) > 0 ? num(p.height) : null, age: num(p.age) > 0 ? num(p.age) : null,
        lang: g('lang') || null, kind: 'reported', src: 'profile' }; } },

    body: { deps: ['weights', 'targets'], fn(){
      const w = g('weights') || {}, ds = Object.keys(w).filter(d => num(w[d]) > 30).sort();
      if(!ds.length){ const tb = num((g('targets') || {}).bw); return { weightKg: null, targetBodyKg: tb, kind: 'reported', src: 'targets' }; }
      const last = ds[ds.length - 1], from = ds.filter(d => ago(d) <= 56), out = { weightKg: num(w[last]), weighedOn: last, ageDays: ago(last), kind: 'measured', src: 'weights' };
      if(from.length >= 2){ const a = from[0], b = from[from.length - 1], wk = Math.max(1, (ago(a) - ago(b)) / 7);
        if(ago(a) - ago(b) >= 7) out.trend = { kgPerWeek: r1_((num(w[b]) - num(w[a])) / wk), weeks: Math.round(wk), kind: 'calculated' }; }
      // Coaches 3.0 B1: the smoothed trend weight is what decisions use (day-to-day weigh-ins swing with water and food)
      const tw = trendWeight(w); if(tw){ out.trendKg = tw.kg; out.swingKg = tw.swing; if(tw.kgPerWeek != null) out.trend = { kgPerWeek: tw.kgPerWeek, weeks: tw.weeks, kind: 'calculated', smoothed: true }; }
      return out; } },

    goals: { deps: ['targets'], fn(){ const tg = g('targets');
      if(!tg) return { goal: null };
      const pick = x => x ? { kcal: r0(num(x.k)), protein: r0(num(x.p)), carbs: r0(num(x.c)), fat: r0(num(x.f)) } : null;
      return { goal: tg.goal || null, gymDay: pick(tg.gym), restDay: pick(tg.rest), kind: 'reported', src: 'targets' }; } },

    // today's eating: totals are calculated from the diary; the target is the user's for today's day type
    nutrition: { deps: ['dayLog', 'targets', 'days', 'gymPlan', 'sessions', 'profile'], day: true, fn(){
      const d = today(), log = (g('dayLog') || {})[d] || [], tot = g('dayTotals') ? g('dayTotals')(d) : null, tg = g('targetFor') ? g('targetFor')(d) : null;
      const y = addD(d, -1), ylog = (g('dayLog') || {})[y] || [], ytot = ylog.length && g('dayTotals') ? g('dayTotals')(y) : null, ytg = g('targetFor') ? g('targetFor')(y) : null;
      const times = log.map(e => e.time).filter(Boolean).sort();
      return { date: d, entries: log.length, lastAt: times.length ? times[times.length - 1] : null,
        eaten: tot && log.length ? { kcal: r0(tot.kcal), protein: r0(tot.p), carbs: r0(tot.c), fat: r0(tot.f), kind: 'calculated', src: 'dayLog' } : null,
        target: tg ? { kcal: r0(tg.k), protein: r0(tg.p), carbs: r0(tg.c), fat: r0(tg.f), kind: 'reported', src: 'targets' } : null,
        left: tg && tot ? { kcal: r0(tg.k - tot.kcal), protein: r0(tg.p - tot.p), kind: 'calculated' } : null,
        yesterday: ytot ? { kcal: r0(ytot.kcal), protein: r0(ytot.p), targetKcal: ytg ? r0(ytg.k) : null, targetProtein: ytg ? r0(ytg.p) : null, status: dayStatus(y), kind: 'calculated' } : null }; } },

    // the schedule, with conflicts settled by priority: a finished workout today (measured) wins over the plan (reported), which wins
    // over a guess from last week (inferred). A workout running now wins over both.
    schedule: { deps: ['days', 'gymPlan', 'tpls', 'sessions', 'active'], day: true, fn(){
      const d = today(), di = g('dayInfo') ? g('dayInfo')(d) : null, tm = g('dayInfo') ? g('dayInfo')(addD(d, 1)) : null;
      const done = (g('sessions') || []).filter(s => s && s.date === d).sort((a, b) => String(a.start).localeCompare(String(b.start))), act = g('active');
      // Coaches 3.0 C5: what kind of session (legs / upper / full …) and the saved workout's name, for the shared day plan
      const wk = x => x && x.type === 'gym' ? { work: x.work || null, name: (x.tpl && ((g('tpls') || []).find(t => t && t.id === x.tpl) || {}).name) || null } : {};
      const plan = di ? { type: di.type || 'rest', kind: di.guessed ? 'inferred' : 'reported', src: di.guessed ? 'gymPlan' : 'days', ...wk(di) } : null;
      let status = plan ? (plan.type === 'gym' ? 'planned_gym' : 'rest') : 'unknown', note = null;
      if(done.length){ if(plan && plan.type !== 'gym') note = 'plan_said_rest'; status = 'trained'; }
      if(act && act.exercises){ status = 'training_now'; }
      return { date: d, status, note, plan,
        trained: done.map(s => ({ id: s.id, name: s.name || s.type || null, type: s.type || null, mins: num(s.mins), endedAt: s.end || null, kind: 'measured', src: 'sessions' })),
        live: act && act.exercises ? { name: act.name || act.type || null, exercises: act.exercises.length, startedAt: act.start || null, kind: 'measured', src: 'active' } : null,
        tomorrow: tm ? { type: tm.type || 'rest', kind: tm.guessed ? 'inferred' : 'reported', ...wk(tm) } : null }; } },

    training: { deps: ['sessions', 'active', 'gymPlan', 'streak'], day: true, fn(){
      const list = (g('sessions') || []).filter(s => s && s.date).slice().sort((a, b) => String(b.start || b.date).localeCompare(String(a.start || a.date)));
      const main = g('isMainSet') || (s => s.type !== 'W'), sets = s => (s.exercises || []).reduce((n, x) => n + (x.sets || []).filter(z => z.done && main(z)).length, 0);
      const last = list.slice(0, 3).map(s => ({ date: s.date, name: s.name || s.type || null, sets: sets(s), mins: num(s.mins) }));
      const out = { workouts7: list.filter(s => ago(s.date) <= 6).length, workouts28: list.filter(s => ago(s.date) <= 27).length,
        daysSinceLast: list.length ? ago(list[0].date) : null, last, kind: 'measured', src: 'sessions' };
      if(g('setsOf')){ const c = g('setsOf')(list.filter(s => ago(s.date) <= 6)); out.hardSets7 = { byGroup: c.groups, total: c.n, kind: 'calculated' }; }   // Engines 1.0 fix 5: the one counter; helpers count half
      // Change #13: the weekly streak summary from its one owner (js/streak.js): numbers only, never the history; null when unavailable
      try{ out.streak = g('Streak') ? g('Streak').summary() : null; }catch(e){ out.streak = null; }
      return out; } },

    // recovery: the existing engine (gym.js recMap through its 30 s cache); hours change with time, so a short ttl
    // RECOVERY+ is the one source (its snapshot: summaries and reason codes only, no food diary); the old map is only a fallback
    // deps = the engine's own inputs (custom exercise mappings, food / sleep switches, finished-day marks, weights, profile too); the slice is kept
    // only until the snapshot's validUntil (the next time a muscle changes state with time alone, at most 10 min)
    recovery: { deps: ['sessions', 'exCustom', 'gymPlan', 'tpls', 'days', 'dayLog', 'targets', 'weights', 'sleepLog', 'profile', 'settings'], day: true, fn(){
      const R = g('RecoveryPlus');
      if(R && R.snapshot){ try{ const s = R.snapshot();
        if(s && s.v === 1 && s.groups){ const known = Object.values(s.groups).some(v => v.state !== 'unknown');
          const groups = Object.entries(s.groups).filter(([, v]) => v.state === 'recovering').map(([gr, v]) => ({ group: gr, hoursLeft: v.hoursLeft, heads: v.heads || [], conf: v.conf })).sort((a, b) => b.hoursLeft - a.hoursLeft);
          const sp = s.support || {};
          const unknown = Object.entries(s.groups).filter(([, v]) => v.state === 'unknown').map(([gr]) => gr), stale = !(s.at > 0) || Date.now() - s.at > 6 * 36e5;   // item 19: the Gym Coach's own recovery line merged here
          return { known, recovering: groups, unknown, stale, kind: 'calculated', src: 'recovery+', snapshotId: s.snapshotId || null, version: s.version || null, at: s.at, _exp: s.validUntil || Date.now() + 10 * 60e3, readiness: s.overall, next: s.nextWorkout || null,
            weeks: s.weeksLoad || null,   // Coaches 3.0 C8: fatigue over weeks (RECOVERY+)
            tiring: Array.isArray(s.exerciseFatigue) ? s.exerciseFatigue : [],   // C9: the exercises that tire them more than usual
            sleep: sp.sleep ? { status: sp.sleep.status, conf: sp.sleep.confidence } : null, food: sp.nutrition ? { status: sp.nutrition.status, reasons: sp.nutrition.reasons, goal: sp.nutrition.goalContext } : null }; } }catch(e){ console.warn('recovery+ snapshot', e); } }   // never silent: a broken snapshot once hid behind this fallback
      // legacy fallback (RECOVERY+ not loaded): the old map, re-read every 10 min
      const f = g('recMapNow') || g('recMap'); if(!f) return { known: false, _exp: Date.now() + 10 * 60e3 };
      const m = f(), groups = Object.entries(m || {}).filter(([, v]) => v && (v.st === 'mid' || v.st === 'low')).map(([gr, v]) => ({ group: gr, hoursLeft: v.h })).sort((a, b) => b.hoursLeft - a.hoursLeft);
      return { known: Object.values(m || {}).some(v => v && v.st !== 'unk'), recovering: groups, kind: 'calculated', src: 'sessions', _exp: Date.now() + 10 * 60e3 }; } },

    // the user's portion corrections (owned by today.js as 'foodFix'): learned memory, read here, never copied
    corrections: { deps: ['foodFix'], fn(){ const f = g('logFix') || {}, all = Object.values(f).filter(x => x && x.g > 0).sort((a, b) => (b.at || 0) - (a.at || 0));
      return { count: all.length, recent: all.slice(0, 5).map(x => ({ name: x.name, grams: x.g, aiGrams: x.aiG || null, times: x.n || 1 })), kind: 'measured', src: 'foodFix' }; } },

    kitchen: { deps: ['fridge'], fn(){ const on = g('kitchenOn') ? g('kitchenOn')() : true, items = on && g('liveItems') ? g('liveItems')() : [];
      return { on, items: items.length, kind: 'measured', src: 'fridge' }; } },

    // how much the user actually keeps each record (persona V3 § feature usage): per source the days with records in the last 28,
    // the last day, a level (frequent / occasional / rare / lapsed / never) and how far the records can be trusted:
    // verified (kept often and recently) · partial (kept now and then) · stale (nothing recent) · unknown (never kept / list off).
    // Says how complete the records are, never what the user did: a day without a log is unknown, not a day without food or training.
    usage: { deps: ['dayLog', 'sessions', 'weights', 'fridge', 'profile'], day: true, fn(){
      const src = (dates, often, some, fresh) => { const ds = [...new Set(dates.filter(d => typeof d === 'string' && ago(d) >= 0))].sort();
        if(!ds.length) return { level: 'never', n28: 0, last: null, age: null, rel: 'unknown', kind: 'calculated' };
        const last = ds[ds.length - 1], age = ago(last), awN = AWM() ? AWM().count(last, today()) : 0, R28 = reach(27), n28 = ds.filter(d => ago(d) <= R28).length;   // away days are not a lapse
        const level = !n28 ? 'lapsed' : n28 >= often ? 'frequent' : n28 >= some ? 'occasional' : 'rare';
        return { level, n28, last, age, rel: age - awN > fresh ? 'stale' : level === 'frequent' ? 'verified' : 'partial', kind: 'calculated' }; };
      const log = g('dayLog') || {}, w = g('weights') || {};
      const out = { food: src(Object.keys(log).filter(d => (log[d] || []).length), 16, 6, 7),
        training: src((g('sessions') || []).map(s => s && s.date), 8, 3, 21),
        weight: src(Object.keys(w).filter(d => num(w[d]) > 30), 8, 2, 21) };
      const on = g('kitchenOn') ? g('kitchenOn')() : true, items = on && g('liveItems') ? g('liveItems')().length : 0;
      const m = Store.meta ? Store.meta() : null, at = m && m.upd && m.upd.fridge ? Math.max(0, ...Object.values(m.upd.fridge)) : 0, fa = at ? Math.floor((Date.now() - at) / DAY) : null;
      out.kitchen = !on || !items ? { on, items, rel: 'unknown', kind: 'measured' } : { on, items, age: fa, rel: fa === null || fa > 30 ? 'stale' : fa <= 7 ? 'verified' : 'partial', kind: 'measured' };
      return out; } },

    // the daily summary of habits (know.js); stale when it was built before the last few days
    patterns: { deps: ['aiKnow'], day: true, fn(){ const k = Store.load('aiKnow', null) || {};
      const age = k.day ? ago(k.day) : null;
      return { day: k.day || null, stale: age === null || age > 2, body: k.body || '', food: k.food || '', foodShort: k.foodShort || '', gym: k.gym || '', gymShort: k.gymShort || '', kind: 'calculated', src: 'aiKnow' }; } },
  };

  const keyFor = (name, s, now) => s.deps.map(n => n + ':' + (ver[n] || 0)).join(',') + (s.day ? '|' + today() : '') + (s.ttl ? '|' + Math.floor(now / s.ttl) : '');
  // get(slice) → the slice (cached). Never throws: a failing reader gives { error: true } so a coach request still goes out.
  function get(name, now){
    const s = SLICES[name]; if(!s) return null; now = now || Date.now();
    const k = keyFor(name, s, now), c = cache[name];
    if(c && c.k === k && !(c.exp && now >= c.exp)){ stats.hits++; return c.v; }
    let v; try{ v = s.fn(); }catch(e){ console.warn('athlete state', name, e); v = { error: true }; }
    const exp = v && v._exp > 0 ? v._exp : 0; if(v && '_exp' in v) delete v._exp;   // a slice may say when it goes out of date (recovery: validUntil)
    stats.builds++; cache[name] = { k, v, exp }; return v;
  }
  // a permission-filtered copy: only the slices a specialist may read (Supervisor passes its scopes)
  function snapshot(scopes){ const out = {}; (scopes || Object.keys(SLICES)).forEach(n => { if(SLICES[n]) out[n] = get(n); }); return out; }
  const bump = n => { if(n) ver[n] = (ver[n] || 0) + 1; };

  // events → drop what changed. A goal change inside a targets save becomes its own event (athlete.goal_updated).
  let lastGoal;
  if(typeof AthleteEvents !== 'undefined'){
    AthleteEvents.on('*', ev => {
      if(ev.type === 'data.imported'){ bump(ev.name); return; }
      bump(ev.name);
      if(ev.type === 'nutrition.targets_changed'){ const gl = ((g('targets') || {}).goal) || null;
        if(lastGoal !== undefined && gl !== lastGoal) AthleteEvents.emit('athlete.goal_updated', { name: 'targets', from: lastGoal, to: gl }, { id: `athlete.goal_updated|${ev.id}` });
        lastGoal = gl; }
      if(/^workout\.(completed|edited|deleted)$/.test(ev.type)) AthleteEvents.emit('recovery.state_updated', { name: 'recovery', because: ev.type }, { id: `recovery.state_updated|${ev.id}` });
    });
    setTimeout(() => { if(lastGoal === undefined) lastGoal = ((g('targets') || {}).goal) || null; }, 0);   // the goal as the app started
  }
  return { get, snapshot, SLICES, dayStatus, dayWeight, dayDoubt, usualDay, counts, trendWeight, maintenance, outcomes, habits, lifts, foodTiming, gaps, experience, setBand, foodPrefs, strengthGoals, strengthEta, goalWeight, goalEta, stress, stats: () => ({ ...stats }), versions: () => ({ ...ver }), _clear(){ Object.keys(cache).forEach(k => delete cache[k]); stats.builds = stats.hits = 0; } };
})();
