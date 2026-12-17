// Carb and Protein Timing (Dec 2026, owner; mock-up v10): the day as windows, one engine for every screen and both coaches.
// Food Track · Gym Buddy — plain browser script, after today.js. Reads only (days, dayLog, sessions, active, gymPlan, targets, weights, ui);
// the one thing it writes is ui.fuelSent (device only: which coach cards were already sent today, so each goes once).
//
// When is the workout? ("the exam", owner):
//   1. a workout started or finished that day → its real start (and real length once done): sure
//   2. the day's own time (a Gym Day set by hand) or the Advanced Week Planner's time for that weekday: sure
//   3. learned from the last 8 weeks of workouts (same weekday when there are 3+, else all days when there are 4+), scored out of 100:
//      count up to 30 (8+ workouts) · start-time steadiness up to 40 (within ~45 min; 2 h spread = 0) · length steadiness up to 20
//      (within ~20 min) · recency 10 (the last one within 14 days). 70+ passes: real times and real proportions.
//   Not sure → the workout sits in the middle of the bar with its windows around it, and no clock times are shown anywhere.
// Windows: gym day = Earlier in the Day · Pre-Workout (3 h, cardio 2 h) · Workout · Post-Workout (2 h) · Later in the Day;
//          rest day = Morning · Midday · Evening. Carbs, protein and water per window add up to the day's targets.
// Shown in: Full Breakdown › Carb and Protein Timing (slider), the Gym Coach chat (a card when a pre- or post-workout window opens),
// the coaches' facts (AthleteContext dayplan), the coach chart kind "fuel" and the Workout Done summary (post-workout carbs).

const Fuel = (() => {
  const DEF = 75, CARDIO = 45, MINW = 14, U = [0, 29, 43, 57, 71, 100];
  const T_ = (k, o) => typeof t === 'function' ? t(k, o) : k;
  const EN = k => (typeof S !== 'undefined' && S[k] && S[k][0]) || k;
  const E = s => typeof esc === 'function' ? esc(String(s)) : String(s).replace(/[&<>"]/g, '');
  const mOf = iso => { const x = new Date(iso || ''); return isNaN(x) ? null : x.getHours() * 60 + x.getMinutes(); };
  const SS = () => typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions : [];
  const sday = s => (s && (s.date || String(s.start || '').slice(0, 10))) || '';
  const med = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
  const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const r5 = v => Math.round(v / 5) * 5, r50 = v => Math.round(v / 50) * 50;
  const back = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - n); return x.toLocaleDateString('en-CA'); };
  const today = () => typeof todayKey === 'function' ? todayKey() : new Date().toLocaleDateString('en-CA');
  const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
  const kindOf = s => s && s.type && typeof workKind === 'function' ? workKind(s.type) : null;

  // ---- sunrise (owner 17 Dec 2026: the bar starts at the real sunrise of that day, not at midnight) ----
  // Where the phone is comes from its time zone (no location permission): a city per common zone, else the zone's own offset (15° a hour)
  // at 40° N (40° S in the south). Sunrise from the NOAA formula for that date (within ~1 min of published times for Athens / London / New York).
  // Kept between 4:00 and 10:00; no sunrise (far north in winter) → 7:00. Times are the phone's local time on that day (summer time included).
  const TZ = { 'Europe/Athens': [37.98, 23.73], 'Asia/Nicosia': [35.17, 33.36], 'Europe/Nicosia': [35.17, 33.36], 'Europe/London': [51.51, -.13], 'Europe/Dublin': [53.35, -6.26],
    'Europe/Berlin': [52.52, 13.4], 'Europe/Paris': [48.86, 2.35], 'Europe/Madrid': [40.42, -3.7], 'Europe/Rome': [41.9, 12.5], 'Europe/Amsterdam': [52.37, 4.9], 'Europe/Brussels': [50.85, 4.35],
    'Europe/Vienna': [48.21, 16.37], 'Europe/Zurich': [47.38, 8.54], 'Europe/Stockholm': [59.33, 18.07], 'Europe/Oslo': [59.91, 10.75], 'Europe/Copenhagen': [55.68, 12.57], 'Europe/Helsinki': [60.17, 24.94],
    'Europe/Warsaw': [52.23, 21.01], 'Europe/Prague': [50.08, 14.44], 'Europe/Budapest': [47.5, 19.04], 'Europe/Bucharest': [44.43, 26.1], 'Europe/Sofia': [42.7, 23.32], 'Europe/Belgrade': [44.79, 20.45],
    'Europe/Istanbul': [41.01, 28.98], 'Europe/Lisbon': [38.72, -9.14], 'Europe/Moscow': [55.76, 37.62], 'Asia/Dubai': [25.2, 55.27], 'Asia/Tokyo': [35.68, 139.69], 'Asia/Singapore': [1.35, 103.82],
    'Asia/Kolkata': [28.61, 77.21], 'Asia/Shanghai': [31.23, 121.47], 'America/New_York': [40.71, -74.01], 'America/Chicago': [41.88, -87.63], 'America/Denver': [39.74, -104.99],
    'America/Los_Angeles': [34.05, -118.24], 'America/Toronto': [43.65, -79.38], 'America/Sao_Paulo': [-23.55, -46.63], 'Australia/Sydney': [-33.87, 151.21], 'Australia/Melbourne': [-37.81, 144.96],
    'Australia/Perth': [-31.95, 115.86], 'Pacific/Auckland': [-36.85, 174.76], 'Africa/Johannesburg': [-26.2, 28.05], 'Africa/Cairo': [30.04, 31.24] };
  const tzName = () => { try{ return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; }catch(e){ return ''; } };
  function where(d){ const z = tzName(); if(TZ[z]) return TZ[z]; const off = -new Date(d + 'T12:00:00').getTimezoneOffset() / 60;
    return [/^(Australia|Pacific\/Auckland|America\/(Sao_Paulo|Argentina|Santiago)|Africa\/Johannesburg)/.test(z) ? -40 : 40, off * 15]; }
  const SUN = {};
  function sunrise(d){ if(SUN[d] != null) return SUN[d]; const [lat, lon] = where(d), x = new Date(d + 'T12:00:00Z'), N = Math.round((x - Date.UTC(x.getUTCFullYear(), 0, 1)) / 864e5) + 1;
    const g = 2 * Math.PI / 365 * (N - 1), R = Math.PI / 180, tz = -new Date(d + 'T12:00:00').getTimezoneOffset();
    const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
    const de = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
    const c = Math.cos(90.833 * R) / (Math.cos(lat * R) * Math.cos(de)) - Math.tan(lat * R) * Math.tan(de);
    const m = c > 1 || c < -1 ? 420 : cl(Math.round(720 - 4 * (lon + Math.acos(c) / R) - eq + tz), 240, 600);
    return (SUN[d] = m); }

  // ---- the exam: how sure the app is of this person's usual training time, from their own workouts ----
  function exam(d){
    const wd = new Date(d + 'T12:00:00').getDay(), from = back(d, 56);
    const all = SS().filter(s => { const k = sday(s); return k >= from && k < d && mOf(s.start) != null; });
    const same = all.filter(s => new Date(sday(s) + 'T12:00:00').getDay() === wd);
    const L = same.length >= 3 ? same : all.length >= 4 ? all : null;
    if(!L) return { pass: false, score: 0, n: all.length, parts: null };
    const st = L.map(s => mOf(s.start)), ms = med(st), sd = med(st.map(v => Math.abs(v - ms)));
    const ln = L.map(s => +s.mins).filter(v => v > 0), ml = ln.length ? med(ln) : null, ld = ln.length >= 2 ? med(ln.map(v => Math.abs(v - ml))) : null;
    const last = L.map(sday).sort().pop(), ago = (Date.parse(d + 'T12:00:00') - Date.parse(last + 'T12:00:00')) / 864e5;
    const parts = { count: Math.round(Math.min(30, L.length / 8 * 30)), start: Math.round(sd <= 45 ? 40 : sd >= 120 ? 0 : 40 * (120 - sd) / 75),
      length: ld == null ? 0 : Math.round(ld <= 20 ? 20 : ld >= 60 ? 0 : 20 * (60 - ld) / 40), recent: ago <= 14 ? 10 : 0 };
    const score = parts.count + parts.start + parts.length + parts.recent;
    return { pass: score >= 70, score, parts, n: L.length, sameDay: L === same, start: r5(ms), len: ml ? r5(ml) : null };
  }
  // the usual workout length (the middle of the last 8 weeks, 2+ workouts), else null
  function usualLen(d){ const from = back(d, 56), ln = SS().filter(s => { const k = sday(s); return k >= from && k <= d && +s.mins > 0; }).map(s => +s.mins); return ln.length >= 2 ? r5(med(ln)) : null; }

  // ---- when the workout is on day d: { gym, sure, src, start, len, work, score } ----
  function when(d){
    const di = typeof dayInfo === 'function' ? dayInfo(d) : { type: 'rest' }, dflt = (di.work === 'cardio' ? CARDIO : DEF), uL = usualLen(d) || dflt;
    // 1. real: a workout running now, or one finished that day
    const a = typeof active !== 'undefined' ? active : null;
    if(a && sday(a) === d && mOf(a.start) != null){ const st = mOf(a.start), run = d === today() ? nowMin() - st : 0;
      return { gym: true, sure: true, src: 'live', start: st, len: Math.max(uL, run + 10), work: kindOf(a) || di.work || 'upper' }; }
    const done = SS().filter(s => sday(s) === d && mOf(s.start) != null);
    if(done.length){ const s = done[done.length - 1]; return { gym: true, sure: true, src: 'done', start: mOf(s.start), len: Math.max(10, +s.mins || uL), work: kindOf(s) || di.work || 'upper' }; }
    const st = typeof dayStatus === 'function' ? dayStatus(d) : { type: di.type };
    if(st.type !== 'gym') return { gym: false, sure: true, src: 'rest' };
    const work = di.work || 'upper', toM = typeof toMin === 'function' ? toMin : () => null;
    // 2. the day's own time, or the Advanced Week Planner's
    const own = typeof days !== 'undefined' && days[d] && days[d].type === 'gym' ? toM(days[d].time) : null;
    if(own != null) return { gym: true, sure: true, src: 'day', start: own, len: uL, work };
    const wp = typeof gymPlan !== 'undefined' && gymPlan ? gymPlan[new Date(d + 'T12:00:00').getDay()] : null;
    if(typeof ui !== 'undefined' && ui && ui.wpAdv && wp && wp.tpl && wp.tpl !== 'rest' && toM(wp.time) != null) return { gym: true, sure: true, src: 'plan', start: toM(wp.time), len: uL, work };
    // 3. learned
    const ex = exam(d);
    if(ex.pass) return { gym: true, sure: true, src: 'learned', start: ex.start, len: ex.len || uL, work, score: ex.score };
    const prof = typeof profile !== 'undefined' && profile ? toM(profile.gymTime) : null;
    return { gym: true, sure: false, src: 'unsure', start: toM(di.time) ?? prof ?? 1080, len: uL, work, score: ex.score };
  }

  // ---- the windows of day d, with the amounts for each (they add up to the day's targets) ----
  function plan(d){
    d = d || today(); const w = when(d); let tg = null; try{ tg = typeof targetFor === 'function' ? targetFor(d) : null; }catch(e){}
    const C = tg ? +tg.c || 0 : 0, P = tg ? +tg.p || 0 : 0, bw = (tg && +tg.bw) || (typeof latestWeight === 'function' && latestWeight()) || 75, daily = r50(35 * bw + (typeof suppWaterFor === 'function' ? suppWaterFor(d) : 0));   // owner 17 Dec (#2): + the water the day's supplements ask for (creatine, electrolytes …)
    let segs;
    if(!w.gym){
      const rise = sunrise(d); segs = [['ftMorning', rise, 720, 'ftElMorning'], ['ftMidday', 720, 1020, 'ftElDay'], ['ftEvening', 1020, 1440, 'ftElDay']].map(([k, a, b, el]) => ({ k, a, b, c: C / 3, p: P / 3, ml: r50(daily / 3), el }));
    } else {
      const T = cl(Math.round(w.start), 0, 1439), cardio = w.work === 'cardio', big = w.work === 'legs' || w.work === 'full';
      const split = { legs: [.35, .35], full: [.3, .3], upper: [.25, .25], cardio: [.15, .2] }[w.work] || [.25, .25];
      // late workouts (Dec 2026 fix): the workout and its post-workout window may run past midnight (times read 12:45 AM), so the post-workout
      // window is never cut short or lost; the bar then spans a little more than the day (geom() scales to the last window's end).
      const preA = Math.max(0, T - (cardio ? 120 : 180)), wB = T + Math.max(10, Math.round(w.len)), postB = wB + 120;
      const pP = Math.min(cl(r5(.3 * bw), 15, 40), P * .25), qP = Math.min(cl(r5(.45 * bw), 25, 50), P * .35), oP = Math.max(0, P - pP - qP), oC = C * (1 - split[0] - split[1]);
      const wPre = r50(6 * bw), wDur = r50(8 * bw * (wB - T) / 60), wPost = r50(8 * bw), wOth = Math.max(0, daily - wPre - wDur - wPost);
      const rise = sunrise(d), dayA = Math.min(rise, preA), eL = preA - dayA, lL = Math.max(0, 1440 - postB), len = Math.max(1, eL + lL), part = n => n / len;
      segs = [];
      if(eL > 0) segs.push({ k: 'ftEarly', a: dayA, b: preA, c: oC * part(eL), p: oP * part(eL), ml: r50(wOth * part(eL)), el: 'ftElMorning' });
      if(T > preA) segs.push({ k: 'ftPre', a: preA, b: T, c: C * split[0], p: pP, ml: wPre, el: 'ftElPre', ic: 'pre' });
      segs.push({ k: 'ftWorkout', a: T, b: wB, c: 0, p: 0, ml: wDur, el: 'ftElDuring', ic: 'gym', big });
      if(postB > wB) segs.push({ k: 'ftPost', a: wB, b: postB, c: C * split[1], p: qP, ml: wPost, el: 'ftElPost', ic: 'post' });
      if(lL > 0) segs.push({ k: 'ftLate', a: postB, b: 1440, c: oC * part(lL), p: oP * part(lL), ml: r50(wOth * part(lL)), el: 'ftElDay' });
      // a share with no window of its own (a workout at midnight has no pre-workout window; a late one has no Earlier / Later part) goes to the
      // rest of the day (else the post-workout window), so the windows always add up to the day's targets
      const sum = k => segs.reduce((a, x) => a + x[k], 0), home = segs.find(x => x.k === 'ftLate') || segs.find(x => x.k === 'ftEarly') || segs.find(x => x.ic === 'post') || segs.find(x => x.ic === 'pre');
      if(home){ const dc = C - sum('c'), dp = P - sum('p'), dm = daily - sum('ml'); if(dc > .01) home.c += dc; if(dp > .01) home.p += dp; if(dm >= 50) home.ml += r50(dm); }
    }
    // eaten so far in each window (the diary's times)
    const L = typeof dayLog !== 'undefined' && dayLog ? dayLog[d] || [] : [], toM = typeof toMin === 'function' ? toMin : () => null;
    const L2 = segs.some(s => s.b > 1440) && typeof dayLog !== 'undefined' && dayLog ? dayLog[back(d, -1)] || [] : [];   // past midnight: the next day's first entries
    segs.forEach((s, j) => { s.ce = 0; s.pe = 0; const lo = j ? s.a : 0, eat = (e, m) => { if(m != null && m >= lo && m < s.b){   // before sunrise: counted in the first window
      s.ce += +e.c || 0; s.pe += +e.p || 0; } };
      L.forEach(e => eat(e, toM(e && e.time))); L2.forEach(e => { const m = toM(e && e.time); eat(e, m == null ? null : m + 1440); }); });
    return { d, ...w, tg: !!tg, segs, geo: geom(w, segs) };
  }
  // where each window sits on the bar (left %, right %): sure = its real share of the 24 hours, but pre-workout, workout and post-workout get
  // at least 14 % each so they are easy to land on (the rest of the day gives up the room; times stay real, mapped piecewise).
  // Not sure = 29 · 14 · 14 · 14 · 29 % with the workout in the middle.
  function geom(w, segs){
    if(w.gym && !w.sure){ if(segs.length === 5) return segs.map((s, i) => [U[i], U[i + 1]]); const n = segs.length; return segs.map((s, i) => [i * 100 / n, (i + 1) * 100 / n]); }
    const a0 = segs.length ? segs[0].a : 0, span = Math.max(1440, segs.length ? segs[segs.length - 1].b : 1440) - a0, sw = segs.map(s => (s.b - s.a) / span * 100);   // from sunrise (or the first window) to the end
    if(!segs.some(s => s.ic)){ let x = 0; return sw.map(v => [x, x += v]); }
    const wd = sw.map((v, i) => segs[i].ic ? Math.max(v, MINW) : v), extra = wd.reduce((a, v) => a + v, 0) - 100, rest = sw.reduce((a, v, i) => a + (segs[i].ic ? 0 : v), 0);
    const w2 = wd.map((v, i) => segs[i].ic || !rest ? v : Math.max(0, v - extra * v / rest)), tot = w2.reduce((a, v) => a + v, 0) || 100; let x = 0;
    return w2.map(v => [x, x += v * 100 / tot]);
  }
  const segAt = (f, m) => { const i = f.segs.findIndex(s => m >= s.a && m < s.b); return i < 0 ? (m < (f.segs[0] || {}).a ? 0 : f.segs.length - 1) : i; };
  const pctOf = (f, m) => { const i = segAt(f, m), s = f.segs[i], g = f.geo[i]; return g[0] + (g[1] - g[0]) * cl((m - s.a) / ((s.b - s.a) || 1), 0, 1); };
  const timeOf = (f, p) => { let i = f.geo.findIndex(g => p >= g[0] && p < g[1]); if(i < 0) i = p <= 0 ? 0 : f.geo.length - 1; const s = f.segs[i], g = f.geo[i]; return cl(s.a + (s.b - s.a) * (p - g[0]) / ((g[1] - g[0]) || 1), s.a, s.b - .01); };
  const mid = s => (s.a + s.b) / 2;
  // where the window icons sit above the bar: over their window, but never on each other (an early or late workout puts its windows at an
  // end of the bar). EDGE = kept inside the bar's ends, GAP = the least distance between two icons (in % of the bar).
  const EDGE = 3, GAP = 9;
  function iconSpots(f){ const out = f.segs.map((x, j) => x.ic ? [j, (f.geo[j][0] + f.geo[j][1]) / 2] : null).filter(Boolean), n = out.length; if(!n) return out;
    for(let k = 0; k < n; k++) out[k][1] = Math.max(out[k][1], EDGE + k * GAP, k ? out[k - 1][1] + GAP : 0);
    for(let k = n - 1; k >= 0; k--) out[k][1] = Math.min(out[k][1], 100 - EDGE - (n - 1 - k) * GAP, k < n - 1 ? out[k + 1][1] - GAP : 100);
    return out; }

  // ---- times as you read them (Settings › Time Format): one clock, or a compact range "7:15–9:15 PM" when both share AM / PM ----
  const hm = m => { m = Math.round(m); if(m >= 1440) m -= 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const clock = m => typeof fmtClock === 'function' ? fmtClock(hm(m)) : hm(m);
  function range(s){ const a = clock(s.a), b = clock(s.b), ra = /^(.*\d)\s*(\D+)$/.exec(a), rb = /^(.*\d)\s*(\D+)$/.exec(b);
    return ra && rb && ra[2].trim() === rb[2].trim() ? `${ra[1]}–${b}` : `${a}–${b}`; }

  // ---- the card: carbs and protein (eaten / suggested), water (a suggestion: no tracker), an electrolyte food tip ----
  const BOTTLE = '<svg class="ftbottle" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2.5h5M10 2.5v3.2c0 .6-.3 1.1-.7 1.5C8 8.3 7 9.6 7 11.6v7.4A2.5 2.5 0 0 0 9.5 21.5h5A2.5 2.5 0 0 0 17 19v-7.4c0-2-1-3.3-2.3-4.4-.4-.4-.7-.9-.7-1.5V2.5"/><path class="w" d="M7.6 13.5h8.8V19a1.6 1.6 0 0 1-1.6 1.6H9.2A1.6 1.6 0 0 1 7.6 19z" stroke="none"/></svg>';
  const ICN = { pre: 'fuelup', gym: 'workouts', post: 'refill' };
  function bodyHtml(s, anim){
    const amt = (e, g) => g >= .5 ? `<b>${Math.round(e)}</b> / ${Math.round(g)} g` : E(T_('ftNone'));
    const bar = (e, g) => `<div class="ftb2"><i style="width:${anim ? 0 : g >= .5 ? Math.min(100, e / g * 100).toFixed(1) : 0}%" data-w="${g >= .5 ? Math.min(100, e / g * 100).toFixed(1) : 0}"></i></div>`;
    const ml = Math.round(s.ml || 0).toLocaleString(typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB');
    return `<div class="ftstats"><div class="fts c"><small>${E(T_('ftCarbs'))}</small><span>${amt(s.ce, s.c)}</span>${bar(s.ce, s.c)}</div>`
      + `<div class="fts p"><small>${E(T_('ftProtein'))}</small><span>${amt(s.pe, s.p)}</span>${bar(s.pe, s.p)}</div>`
      + `<div class="fts w"><small>${BOTTLE}${E(T_('ftWater'))}</small><span class="big"><b>${ml}</b> ml</span></div></div>`
      + `<div class="ftrow el">${typeof svgIcon === 'function' ? svgIcon('bolt', 18, 2) : ''}<div><small>${E(T_('ftElec'))}</small><span>${E(T_(s.el))}</span></div></div>`;
  }
  const pillHtml = txt => `<span class="ftpill"${txt ? '' : ' hidden'}>${typeof svgIcon === 'function' ? svgIcon('clock', 13, 2.2) : ''}<span>${E(txt || '')}</span></span>`;
  // the whole card for one window (chat cards, chart kind "fuel"): window icon + name, the time pill (when sure), the body
  function cardHtml(f, i){ const s = f.segs[i]; if(!s) return '';
    return `<div class="ftcard ftcc"><div class="fth"><b>${s.ic && typeof svgIcon === 'function' ? svgIcon(ICN[s.ic], 18, 2) : ''}<span>${E(T_(s.k))}</span></b>${f.sure ? pillHtml(range(s)) : ''}</div>${bodyHtml(s)}</div>`; }

  // ---- Full Breakdown › Carb and Protein Timing: the day slider ----
  // FT: the dot's minute (m), whether it follows the clock, a drag in progress. Nothing here is saved.
  const FT = { d: null, m: null, follow: true, drag: false, i: -1, f: null };
  function html(d){
    const box = typeof document !== 'undefined' && document.getElementById('dTiming');
    if(FT.drag && box && box.firstChild) return box.innerHTML;   // a redraw never pulls the dot out from under the finger
    const f = plan(d); FT.f = f;
    if(FT.d !== d || FT.m == null){ FT.d = d; FT.m = null; FT.follow = true; }
    const isToday = d === today();
    if(FT.m == null || (FT.follow && f.sure && isToday)) FT.m = f.sure && isToday ? nowMin() : mid(f.segs.find(s => s.k === 'ftPre') || f.segs[0]);
    FT.m = cl(FT.m, f.segs.length ? f.segs[0].a : 0, (f.segs.length ? f.segs[f.segs.length - 1].b : 1440) - .01); const i = FT.i = segAt(f, FT.m), s = f.segs[i];
    const early = !s.ic && (f.segs.some(x => x.ic) ? i < f.segs.findIndex(x => x.ic) : s.a < 720);
    const ic = (k, on) => `<i class="ftico${on ? ' on' : ''}"><b>${k === 'moon' ? svgIcon(k, 21, 1.7) : svgIcon(k, 18, 2)}</b></i>`;   // the moon's shape fills ~15 % less of its box than the sunrise: drawn bigger, same line weight
    // owner 17 Dec 2026: the sunrise and moon sit at the two ends of the bar (in their own colours); the window icons stay above their windows
    return `<div class="ftl"><div class="fticons">`
      + iconSpots(f).map(([j, at]) => `<span class="ftwic" data-j="${j}" style="left:${at.toFixed(2)}%">${ic(ICN[f.segs[j].ic], j === i)}</span>`).join('')
      + `</div><div class="ftline"><span class="ftend l">${ic('sunrise', !s.ic && early)}</span>`
      + `<div class="ftrack" role="slider" tabindex="0" aria-label="${E(T_('ftSliderA'))}" aria-valuemin="0" aria-valuemax="1440" aria-valuenow="${Math.round(FT.m)}" aria-valuetext="${E(T_(s.k) + (f.sure ? ', ' + range(s) : ''))}">`
      + `<div class="ftbar">${f.segs.map((x, j) => `<i class="ftseg ${x.ic === 'gym' ? 'gym' : x.ic ? 'near' : 'day'}" style="left:${f.geo[j][0].toFixed(2)}%;width:${(f.geo[j][1] - f.geo[j][0]).toFixed(2)}%"></i>`).join('')}</div>`
      + `<span class="ftpos" style="transform:translate3d(${pctOf(f, FT.m).toFixed(3)}%,0,0)"><span class="ftthumb"></span></span></div><span class="ftend r">${ic('moon', !s.ic && !early)}</span></div></div>`
      + `<div class="ftcard" id="ftCard"><div class="fth"><b class="ftname">${E(T_(s.k))}</b>${pillHtml(f.sure ? range(s) : '')}</div><div class="ftbody"><div class="in">${bodyHtml(s)}</div></div></div>`;
  }
  // the dot reached another window: icons, title, pill and body follow (writes only, on a change, never every frame)
  function show(i, dir){ const box = document.getElementById('dTiming'), f = FT.f; if(!box || !f || i === FT.i) return; FT.i = i; const s = f.segs[i]; if(!s) return;
    box.querySelectorAll('.ftwic').forEach(x => x.firstChild.classList.toggle('on', +x.dataset.j === i));
    const firstIc = f.segs.findIndex(x => x.ic), early = !s.ic && (firstIc >= 0 ? i < firstIc : s.a < 720);
    const l = box.querySelector('.ftend.l .ftico'), r = box.querySelector('.ftend.r .ftico'); if(l) l.classList.toggle('on', !s.ic && early); if(r) r.classList.toggle('on', !s.ic && !early);
    const nm = box.querySelector('.ftname'); nm.textContent = T_(s.k); nm.classList.remove('swap'); void nm.offsetWidth; nm.classList.add('swap');
    const body = box.querySelector('.ftbody'); body.classList.toggle('left', dir < 0); body.innerHTML = `<div class="in">${bodyHtml(s, true)}</div>`;
    requestAnimationFrame(() => body.querySelectorAll('.ftb2 i').forEach(b => { b.style.width = b.dataset.w + '%'; }));
    if(!FT.drag) pillTo(f.sure ? range(s) : '');
    const tr = box.querySelector('.ftrack'); if(tr) tr.setAttribute('aria-valuetext', T_(s.k) + (f.sure ? ', ' + range(s) : ''));
    if(typeof Phone !== 'undefined' && Phone.haptic) Phone.haptic(); }
  // the time pill: its width glides to fit the new words (read once, when the dot is not moving); mini = the exact time while dragging
  function pillTo(txt, mini){ const box = document.getElementById('dTiming'), p = box && box.querySelector('.ftpill'); if(!p) return;
    p.hidden = !txt; p.classList.toggle('mini', !!mini); if(!txt) return; const sp = p.lastElementChild;
    const was = p.offsetWidth; p.style.width = 'auto'; sp.textContent = txt; const w = p.offsetWidth; p.style.width = was + 'px'; void p.offsetWidth; p.style.width = w + 'px'; }
  // glide the dot to minute m with the spring (from x0 px at the finger's speed v px per ms)
  function goTo(m, W, x0, v){ const box = document.getElementById('dTiming'), pos = box && box.querySelector('.ftpos'), f = FT.f; if(!pos || !f) return;
    const i = segAt(f, m), dir = Math.sign(i - FT.i); FT.m = m; show(i, dir); const p = pctOf(f, m);
    pos.style.transition = 'none'; pos.getAnimations().forEach(a => a.cancel());
    if(W && typeof springTo === 'function') springTo(pos, { x: x0 }, { x: p / 100 * W }, { x: v || 0 }, { damp: .62 });
    pos.style.transform = `translate3d(${p.toFixed(3)}%,0,0)`;
    const tr = box.querySelector('.ftrack'); if(tr) tr.setAttribute('aria-valuenow', Math.round(m)); }
  function wire(){ const box = document.getElementById('dTiming'); if(!box || box.dataset.ftw) return; box.dataset.ftw = '1'; let W = 1, x0 = 0, pos = null, mw = 0;
    dragger(box, { axis: 'x', slop: 4, item: e => e.target.closest('.ftrack'),
      start: st => { const r = st.it.getBoundingClientRect(); W = r.width || 1; x0 = cl(st.x0 - r.left, 0, W); pos = st.it.querySelector('.ftpos');
        pos.getAnimations().forEach(a => a.cancel()); pos.style.transition = 'none'; FT.drag = true; FT.follow = false; st.it.classList.add('drag');
        const f = FT.f, p = box.querySelector('.ftpill'); if(f && f.sure && p){ pillTo(clock(720), true); mw = p.offsetWidth; } },   // the small pill's width is read once, here
      move: st => { const f = FT.f; if(!f || !pos) return; const x = cl(x0 + st.dx, 0, W); pos.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
        const m = timeOf(f, x / W * 100), i = segAt(f, m); FT.m = m; if(i !== FT.i) show(i, Math.sign(i - FT.i));
        if(f.sure){ const sp = box.querySelector('.ftpill>span:last-child'); if(sp) sp.textContent = clock(m); } },
      end: st => { const f = FT.f; FT.drag = false; if(st.it) st.it.classList.remove('drag'); if(!f || !pos) return; const x = cl(x0 + st.dx, 0, W), s = f.segs[segAt(f, timeOf(f, x / W * 100))];
        goTo(mid(s), W, x, st.vx); pillTo(f.sure ? range(s) : ''); } });
    box.addEventListener('click', e => { const tr = e.target.closest('.ftrack'), f = FT.f; if(!tr || !f) return; const r = tr.getBoundingClientRect(), p = cl((e.clientX - r.left) / r.width * 100, 0, 99.99);
      FT.follow = false; goTo(mid(f.segs[segAt(f, timeOf(f, p))]), r.width, pctOf(f, FT.m) / 100 * r.width, 0); });
    box.addEventListener('keydown', e => { const tr = e.target.closest('.ftrack'), f = FT.f; if(!tr || !f) return; const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if(!k) return; e.preventDefault();
      FT.follow = false; const w = tr.getBoundingClientRect().width, j = cl(segAt(f, FT.m) + k, 0, f.segs.length - 1); goTo(mid(f.segs[j]), w, pctOf(f, FT.m) / 100 * w, 0); });
    // the dot follows the real time while the window is open (when the app is sure of the times and you have not moved it)
    setInterval(() => { const ov = document.getElementById('ovAdv'), f = FT.f; if(!ov || !ov.classList.contains('open') || !f || !f.sure || !FT.follow || FT.drag || FT.d !== today()) return;
      const m = nowMin(); if(Math.floor(m) === Math.floor(FT.m)) return; const p = box.querySelector('.ftpos'); if(!p) return;
      const i = segAt(f, m); FT.m = m; if(i !== FT.i) show(i, 1); p.style.transition = 'transform .8s linear'; p.style.transform = `translate3d(${pctOf(f, m).toFixed(3)}%,0,0)`; }, 20000); }
  // Full Breakdown opened (or a coach card's Open Full Breakdown): the dot starts at the time now, or on the window asked for
  function focus(k){ FT.follow = !k; FT.m = null; if(k){ const f = plan(today()), s = f.segs.find(x => x.ic === k); if(s){ FT.d = today(); FT.m = mid(s); } } }

  // ---- the Gym Coach: a card in its chat when a pre-workout or post-workout window opens (today, only when the app is sure of the times) ----
  function due(at){ const d = today(), f = plan(d); if(!f.gym || !f.sure || !f.tg) return null; const m = at != null ? at : nowMin(), s = f.segs[segAt(f, m)];
    if(!s || (s.ic !== 'pre' && s.ic !== 'post') || m < s.a || m >= s.b) return null;
    if(s.ic === 'pre' && (f.src === 'live' || f.src === 'done')) return null;   // already training / trained: no "get ready" card
    if(s.ic === 'post' && f.src !== 'done') return null;   // post-workout comes once the workout is really finished
    const sent = typeof ui !== 'undefined' && ui && ui.fuelSent && ui.fuelSent.d === d ? ui.fuelSent : null; if(sent && sent[s.ic]) return null;
    return { d, w: s.ic }; }
  function nameOf(d){ try{ const di = dayInfo(d), tp = di && di.tpl && typeof tpls !== 'undefined' && Array.isArray(tpls) ? tpls.find(x => x.id === di.tpl) : null; return tp && tp.name ? tp.name : ''; }catch(e){ return ''; } }
  // the message (text + card), rebuilt the same way after a restart (GymIntel.chatLoad → Fuel.chatMsg)
  function chatMsg(fu){ const f = plan(fu.d), i = f.segs.findIndex(s => s.ic === fu.w); if(i < 0) return null; const done = fu.done || '';
    return { who: 'bot', fuel: { d: fu.d, w: fu.w }, cards: [{ cid: Math.random().toString(36).slice(2), cls: 'ftchat', body: cardHtml(f, i), ...(done ? { done } : {}), actions: [
      { label: T_('ciDismiss'), pill: true, run(cd, ch){ if(cd.done) return; ch.update(cd, { done: T_('ciDismissed') }); } },
      { label: T_('ftOpenFull'), primary: true, pill: true, run(){ openFull(fu.w); } } ] }] }; }
  function openFull(w){ try{ if(typeof Coach !== 'undefined' && Coach.minimize) Coach.minimize(); }catch(e){}
    document.querySelectorAll('.overlay.open').forEach(o => { if(o.id !== 'ovCoach') close(o.id); });
    try{ if(typeof curDay !== 'undefined' && curDay !== today()) curDay = today(); }catch(e){}
    if(location.hash !== '#today') location.hash = '#today';
    focus(w); setTimeout(() => { if(typeof renderToday === 'function') renderToday(); open('ovAdv'); }, 380); }   // after the chat has gone down
  function tick(){ if(typeof Coach === 'undefined' || !Coach.post || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return false;
    const c = due(); if(!c) return false; const f = plan(c.d), s = f.segs.find(x => x.ic === c.w), nm = nameOf(c.d);
    const text = c.w === 'pre' ? T_(nm ? 'ftCiPreN' : 'ftCiPre', { n: nm, t: clock(f.start) }) : T_('ftCiPost');
    const m = chatMsg(c); if(!m || !s) return false;
    ui.fuelSent = { ...(ui.fuelSent && ui.fuelSent.d === c.d ? ui.fuelSent : { d: c.d }), [c.w]: 1 }; if(typeof saveUI === 'function') saveUI();
    Coach.post('gym', text, m.cards, { fuel: m.fuel });
    if(!(Coach.isOpen && Coach.isOpen())) ['cp-gym', 'cb-gym'].forEach(id => { const e = document.getElementById(id); if(e) e.classList.add('new'); });   // a dot on the coach bubble
    return true; }
  function init(){ wire(); setInterval(tick, 60e3); document.addEventListener('visibilitychange', () => setTimeout(tick, 800)); setTimeout(tick, 4000);
    if(typeof AthleteEvents !== 'undefined') AthleteEvents.on('*', ev => { if(ev && (ev.type === 'workout.completed' || ev.type === 'workout.started')) setTimeout(tick, 2500); }); }

  // ---- for the coaches: today's windows as one line of facts (English, numbers from the app) ----
  function coachLine(d){ d = d || today(); const f = plan(d); if(!f.tg) return '';
    const g = n => Math.round(n), part = s => `${EN(s.k)}${f.sure ? ` ${hm(s.a)}-${hm(s.b)}` : ''}: carbs ${g(s.ce)}/${g(s.c)} g, protein ${g(s.pe)}/${g(s.p)} g, water about ${g(s.ml)} ml`;
    const now = d === today() ? f.segs[segAt(f, nowMin())] : null;
    return ` Carb and protein timing today (the app's Full Breakdown card; ${f.gym ? f.sure ? `workout at ${hm(f.start)}, ${f.src === 'learned' ? 'learned from their usual training time' : f.src === 'plan' ? 'from their week plan' : f.src === 'live' ? 'training now' : f.src === 'done' ? 'already trained' : 'set for today'}` : 'workout time not known yet, so give no clock times' : 'rest day'}; use these numbers when they ask what or when to eat; the app can show it with chart "fuel"): `
      + f.segs.map(part).join('; ') + (now && f.sure ? `. Now in: ${EN(now.k)}.` : '.'); }

  return { sunrise, iconSpots, exam, when, plan, range, cardHtml, html, show, wire, focus, due, tick, chatMsg, openFull, coachLine, init, segAt, pctOf, timeOf, _ft: FT };
})();
