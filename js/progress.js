// Gym → Progress (0.6.0; redesigned Dec 2026): strength by muscle (body + wheel + rings); the body weight chart and weigh-in code stay here, shown nowhere for now. (functions only)
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.
//
// Strength by Muscle (Refinements #7, refinement patch 11): one row per muscle with a trend line and a %.
// Owner (Q30, 2026-11-29): no per-muscle kg is ever shown (estimates are not reliable). A muscle's line only uses exercises where it is a
// PRIMARY mover (its row has the biggest share of the exercise, sbmPrimary(): biceps = curls, not pull-ups or rows; RECOVERY+ keeps
// partial credit for the helpers). Each exercise is compared with its own previous workout (best e1rm of its completed main sets: no
// warm-ups, drop sets, skipped sides or the other side of L/R) and the line moves by the share-weighted average of those changes; an
// exercise done for the first time only sets its own starting point. The line is a relative index (no kg): the old kg was the share-
// weighted whole-lift e1rm, so a chin-up with body weight read as "biceps 109 kg".
// The % resets to 0 at the start of each calendar period (settings.sbmPeriod: 1 / 3 / 6 / 12 months, 0 = all time; default All since the Progress redesign, Dec 2026, owner: "set as default the all time progress"):
// the start point is the last reading before the period, so the first workout in the period already shows the change.
// Colour: green = up this period, red = down, gray = within SBM_MIN_STEP or nothing to compare yet.
const SBM_MIN_STEP = 0.01, SBM_PERIODS = [1, 3, 6, 12, 0];
const SBM_PER_K = { 1: ['sbmPer1', 'sbmPerL1'], 3: ['sbmPer3', 'sbmPerL3'], 6: ['sbmPer6', 'sbmPerL6'], 12: ['sbmPer12', 'sbmPerL12'], 0: ['sbmPer0', 'sbmPerL0'] };   // chooser label, read-aloud name
const SBM = { key: null, wpart: null, cur: null, part: null, view: 'f', list: [], ex: [], lines: {} };   // key / wpart: open in the muscle window; cur / part: picked on the page
let SBM_AS = null;   // another period for one reading (a chat card; nothing saved): sbmAs(period, f)
const sbmPeriod = () => { if(SBM_AS !== null) return SBM_AS; const v = settings && settings.sbmPeriod; return SBM_PERIODS.includes(v) ? v : 0; };
// the start of the current period: a rolling window (owner, 20 Dec 2026: "1 month is 30 days"), local midnight that many days ago; null = all time
const SBM_DAYS = { 1: 30, 3: 90, 6: 180, 12: 365 };
const sbmAs = (p, f) => { const was = SBM_AS; SBM_AS = p; try{ return f(); } finally { SBM_AS = was; } };
const sbmNear = d => !(d > 0) ? 0 : +Object.entries(SBM_DAYS).sort((a, b) => Math.abs(a[1] - d) - Math.abs(b[1] - d))[0][0]; sbmNear.of = p => SBM_DAYS[p] || 0;   // days → the nearest period, and back
function sbmFrom(now){ const m = sbmPeriod(); if(!m) return null; const d = now || new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - SBM_DAYS[m]); }

// the rows: the app's muscle groups, with Arms and Core split into their own muscles (biceps, triceps, forearms, abs, obliques)
function sbmMuscles(){
  return Object.keys(GROUPS).filter(g => g !== 'cardio' && g !== 'other').flatMap(g => { const hs = Object.keys(HEADS).filter(h => HEADS[h][2] === g);
    return g === 'arms' || g === 'core' ? hs.map(h => ({ key: h, heads: [h] })) : [{ key: g, heads: hs }]; }).filter(m => m.heads.length);
}
// the row(s) an exercise mainly trains: the biggest summed share per row (a tie counts for both)
function sbmPrimary(id){ const mu = exById(id).mu || {}, by = {};
  Object.keys(mu).forEach(h => { const k = ghKey(h); if(k) by[k] = (by[k] || 0) + (+mu[h] || 0); });
  const top = Math.max(0, ...Object.values(by)); return top > 0 ? Object.keys(by).filter(k => by[k] === top) : []; }
// how much an exercise's change counts after k earlier workouts with it (k >= 1): .36 .52 .68 .84 1 …
const SBM_FAM = { base: .2, step: .16 };
const sbmFam = k => Math.min(1, SBM_FAM.base + SBM_FAM.step * Math.max(1, k || 0));
// Speed (Dec 2026): what the Progress page works out from the workouts is kept until the workouts change (added, edited, deleted, a recalibrated
// exercise, a new custom exercise, a weigh-in, the language), so a redraw, a period switch or opening a muscle does not re-read every workout again.
// Nothing is saved. exHistory() per exercise is shared by the strength line and the ring chart.
let SBM_C = { k: null }, SBM_V = 0;
if(typeof Store !== 'undefined' && Store.onChange) Store.onChange(n => { if(n === 'sessions' || n === 'profile' || n === 'exCustom' || n === 'weights') SBM_V++; });   // any save of these: work it out again
function sbmSig(){ const n = sessions.length, l = sessions[n - 1];
  return [SBM_V, n, l && l.id, l && l.start, sessions.reduce((a, s) => a + ((s.edits && s.edits.length) || 0) + (s.exercises ? s.exercises.length : 0), 0), JSON.stringify((typeof profile !== 'undefined' && profile && profile.exCalib) || {}),
    typeof exCustom !== 'undefined' && Array.isArray(exCustom) ? exCustom.length : 0, typeof weights !== 'undefined' && weights ? Object.keys(weights).length : 0, lang].join('|'); }
function sbmCache(){ const k = sbmSig(); if(SBM_C.k !== k) SBM_C = { k, ser: {}, brk: {}, hist: {}, ids: null, byStart: new Map(sessions.map(s => [s.start, s])) }; return SBM_C; }
const sbmHist = id => { const C = sbmCache(); return C.hist[id] || (C.hist[id] = exHistory(id)); };
const sbmIds = () => { const C = sbmCache(); return C.ids || (C.ids = [...new Set(sessions.flatMap(s => s.exercises.map(x => x.exId)))].filter(id => exById(id) && !isCardio(id))); };
function sbmSeries(m){ const C = sbmCache(), ck = m.key + '|' + m.heads.join(); if(C.ser[ck]) return C.ser[ck]; const r = sbmSeries0(m); C.ser[ck] = r; return r; }
function sbmSeries0(m){
  const ids = sbmIds().filter(id => sbmPrimary(id).includes(m.key)), byStart = sbmCache().byStart;
  const ex = [], byT = {};
  ids.forEach(id => { const mu = exById(id).mu || {}, share = m.heads.reduce((a, h) => a + (+mu[h] || 0), 0); if(!(share > 0)) return;   // a part (one head) only counts the exercises that work it
    // part 07: a workout done with an attachment counts with that attachment's split (the research table); none chosen = the same share as before
    const shareAt = st => { const z = byStart.get(st), x = z && z.exercises.find(q => q.exId === id), sh = x && x.att && typeof attShift === 'function' ? attShift(id, x.att) : null;
      return sh ? m.heads.reduce((a, h) => a + (+sh[h] || 0), 0) : share; };
    let n = 0, sets = 0; sbmHist(id).forEach(h => { const ms = h.sets.filter(isMainSet), e1 = Math.max(0, ...ms.map(st => e1rm(+st.w, +st.r, id))) * tiredFactor(h.tired);   // 0.7.11 #16: lifted tired counts a little more
      if(e1 > 0){ n++; sets += ms.length; (byT[h.start] = byT[h.start] || []).push({ id, e1, share: shareAt(h.start), sets }); } });
    if(n) ex.push({ id, share }); });
  // 0.7.11 #12 (owner): an exercise counts by how well it is known. The first time only sets its start; after that its change counts
  // sbmFam(k) of the way (k = earlier workouts with it): about a third the 2nd time, full from the 6th. Early jumps on a new exercise are
  // mostly form and learning, not muscle; exercises done often carry the line. A lone new exercise moves the line only that part of its change.
  // Progress redesign (owner, Dec 2026: "if the user has done 3 exercises in a muscle then the exercise with the most sets logged gives a better
  // representation of the strength gain so it has to weigh more"): an exercise's weight in the average = its share of the muscle × the main sets
  // logged with it so far (up to that workout). Two exercises with the same number of sets weigh by share alone, as before.
  const prev = {}, seen = {}, pts = []; let idx = null;
  Object.keys(byT).sort().forEach(tk => { const row = byT[tk]; let ws = 0, ls = 0;
    row.forEach(r => { if(prev[r.id]){ const w = r.share * r.sets; ws += w; ls += w * sbmFam(seen[r.id]) * Math.log(r.e1 / prev[r.id]); } });
    if(idx === null){ idx = 1; pts.push({ t: tk, v: idx }); }
    else if(ws){ idx *= Math.exp(ls / ws); pts.push({ t: tk, v: idx }); }
    row.forEach(r => { prev[r.id] = r.e1; seen[r.id] = (seen[r.id] || 0) + 1; }); });
  return { pts, ex: ex.sort((a, b) => b.share - a.share) };
}
// the muscle over the chosen period: pts from the first to the last workout inside it, then today (a last point "now" carries the latest reading,
// not a workout). Owner (20 Dec 2026): fewer than 2 workouts inside the period = nothing to compare: no line, no % (pick a longer period).
function sbmStat(m){
  const s = sbmSeries(m); if(!s.ex.length || !s.pts.length) return null;
  const from = sbmFrom(), all = s.pts, out = { ...m, ex: s.ex, name: ML(m.key), from: from ? from.toISOString() : null };
  let p;
  if(!from){ if(all.length < 2) return out; p = all.slice(); }
  else { const inP = all.filter(x => new Date(x.t) >= from); if(inP.length < 2) return out; p = inP; }
  const last = p[p.length - 1], nowIso = new Date().toISOString();
  if(last.t.slice(0, 10) < nowIso.slice(0, 10)) p.push({ t: nowIso, v: last.v, now: true });
  out.pts = p; out.pct = (last.v / p[0].v - 1) * 100;
  out.dir = out.pct >= SBM_MIN_STEP * 100 ? 'up' : out.pct <= -SBM_MIN_STEP * 100 ? 'down' : 'flat';
  return out;
}
// one decimal under 10 %, whole numbers from 10 %; always a sign
const sbmPct = p => { const a = Math.abs(p), v = a < 10 ? Math.round(a * 10) / 10 : Math.round(a); return `${p < 0 && v ? '−' : '+'}${fmt(v)}%`; };
// a smooth curve through the points (monotone cubic: no wiggles or overshoot between workouts), plus the area under it for the fill
function sbmPath(p, W, H, pad, padX, rng){   // rng: a fixed { lo, hi } (the body weight chart)
  if(padX === undefined) padX = pad;   // Patch 11: 0 = the line runs from the frame's left side to its right side (no gap)
  const t0 = new Date(p[0].t).getTime(), t1 = new Date(p[p.length - 1].t).getTime(), ks = p.map(x => x.v);
  let lo = Math.min(...ks), hi = Math.max(...ks); if(hi - lo < 1e-6){ lo -= .01; hi += .01; } if(rng){ lo = rng.lo; hi = rng.hi; }
  const P = p.map(x => [padX + (W - 2 * padX) * (t1 > t0 ? (new Date(x.t).getTime() - t0) / (t1 - t0) : .5), pad + (H - 2 * pad) * (1 - (x.v - lo) / (hi - lo))]);
  const n = P.length, dl = [], m = [];
  for(let i = 0; i < n - 1; i++){ const dx = P[i + 1][0] - P[i][0]; dl.push(dx > 0 ? (P[i + 1][1] - P[i][1]) / dx : 0); }
  for(let i = 0; i < n; i++) m.push(i === 0 ? dl[0] || 0 : i === n - 1 ? dl[n - 2] || 0 : dl[i - 1] * dl[i] <= 0 ? 0 : (dl[i - 1] + dl[i]) / 2);
  for(let i = 0; i < n - 1; i++){ if(!dl[i]){ m[i] = m[i + 1] = 0; continue; } const a = m[i] / dl[i], b = m[i + 1] / dl[i], h = a * a + b * b;
    if(h > 9){ const k = 3 / Math.sqrt(h); m[i] = k * a * dl[i]; m[i + 1] = k * b * dl[i]; } }
  const f = v => v.toFixed(1);
  let d = `M${f(P[0][0])},${f(P[0][1])}`;
  if(n === 1) d += `L${f(P[0][0] + .1)},${f(P[0][1])}`;
  for(let i = 0; i < n - 1; i++){ const dx = (P[i + 1][0] - P[i][0]) / 3;
    d += `C${f(P[i][0] + dx)},${f(P[i][1] + m[i] * dx)} ${f(P[i + 1][0] - dx)},${f(P[i + 1][1] - m[i + 1] * dx)} ${f(P[i + 1][0])},${f(P[i + 1][1])}`; }
  const area = `${d}L${f(P[n - 1][0])},${H}L${f(P[0][0])},${H}Z`;
  return { d, area, lo, hi, P };
}
// the faint colour fill under a line (follows the row's green / red / gray through currentColor)
const sbmFill = id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".3"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>`;
const sbmArrow = dir => gymIco(dir === 'down' ? 'arrDown' : 'arrUp', 14, 2.4);
// 0.7.11 #17 (owner): the muscle's best single set and total volume over the period, and the same per exercise. Real lifted numbers only
// (a set as typed, per implement; volume the app's own kg × reps × sides, exVolBasis), never an estimated per-muscle kg.
function sbmExtra(st){ const from = st.from ? new Date(st.from) : null, m = sbmPeriod(), prevFrom = from && new Date(from.getFullYear(), from.getMonth(), from.getDate() - (SBM_DAYS[m] || 0));
  const prevTo = from && new Date(Math.min(+from, +prevFrom + (Date.now() - from)));   // the same number of days into the period before (half a month vs half a month)
  const inP = t => !from || new Date(t) >= from, inPrev = t => from && new Date(t) >= prevFrom && new Date(t) < prevTo;
  let best = null, vol = 0, pvol = 0; const per = {};
  st.ex.forEach(({ id }) => { const p = per[id] = { best: null, vol: 0 };
    sessions.forEach(ses => (ses.exercises || []).forEach(x => { if(x.exId !== id) return; const t = ses.start || ses.date; if(!t || !(inP(t) || inPrev(t))) return;
      const v = typeof exVolBasis === 'function' ? exVolBasis(id, x.sets || [], x.cv) : 0; if(inPrev(t)){ pvol += v; return; } p.vol += v; vol += v; }));
    exHistory(id).forEach(h => { if(!inP(h.start)) return; h.sets.filter(isMainSet).forEach(s => { const e = e1rm(+s.w, +s.r, id); if(!(e > 0)) return;
      if(!p.best || e > p.best.e) p.best = { e, w: s.w, r: s.r }; if(!best || e > best.e) best = { e, w: s.w, r: s.r, id, t: h.start }; }); }); });
  return { best, vol, pvol: from ? pvol : null, per }; }
const sbmSet = b => t('sbmSetWR', { w: fmt(+b.w), r: b.r });
const sbmKg = v => t('sbmVolKg', { v: Math.round(v).toLocaleString(lang === 'el' ? 'el-GR' : 'en-GB') });
// ---------- Strength by Muscle page (Progress redesign, Dec 2026; approved mock-up mockups/progress-new.html) ----------
// The body (left) and a wheel of muscles (right) pick a muscle; chips under them pick one part of it (a head: Upper Chest, Side Delts …).
// Under them, one ring per part, filled with the top exercises that work that part: a piece = how much the exercise works the part × the main
// sets logged in the period, its badge = those sets. The middle of the rings opens the muscle window (openSbm), a piece or an exercise button
// the exercise window (openSbmEx). Body Weight is no longer on this page (owner). Real lifted kg only in the exercise window; the muscle stays %.
const SBM_COLS = 5, SBM_TOP = 5, SBM_ROW = 44;   // colours per muscle, exercises in the rings, wheel row height (css .sbmwl li)
const SBM_BACK = new Set(['lats', 'upper_back', 'traps', 'lower_back', 'delt_rear', 'triceps', 'hamstrings', 'glutes']);   // seen from behind
const SBM_SLIDE = { out: 360, in: 420, gap: .7 };   // front ↔ back: the RECOVERY+ slide-and-fade (ghSlide), quicker (owner)
const sbmSetsLbl = n => n >= 1000 ? (n >= 100000 ? Math.round(n / 1000) : Math.round(n / 100) / 10).toString().replace(/\.0$/, '') + 'k' : String(n);   // 1000 → 1k, 1500 → 1.5k
const sbmHead = h => exTitle(HEADS[h][lang === 'el' ? 1 : 0]);
const sbmMu = () => SBM.list.find(x => x.m.key === SBM.cur);
const sbmPartM = (m, h) => h ? { key: m.key, heads: [h] } : m;
const sbmArr = (p, z) => gymIco(p < 0 ? 'arrDown' : 'arrUp', z || 10, 3);
const sbmPc = p => p === undefined ? '<small class="sbmpc flat">–</small>' : `<small class="sbmpc ${p >= SBM_MIN_STEP * 100 ? 'up' : p <= -SBM_MIN_STEP * 100 ? 'down' : 'flat'}">${sbmArr(p)}${sbmPct(p)}</small>`;
const sbmSince = from => from ? t('sbmFrom', { d: esc(new Date(from).toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'short', year: sbmPeriod() === 12 ? 'numeric' : undefined })) }) : t('sbmSince');
const sbmSetTxt = s => +s.w > 0 ? `${fmt(bwOut(+s.w))} ${bwU()} × ${s.r}` : t('sbmBwSet', { r: s.r });
const sbmDay = d => new Date(d).toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'short' });

// the exercises that feed a muscle (primary movers, as sbmSeries), with what the rings and the exercise window need, for the chosen period:
// hs = share per head of this muscle, sets = main sets in the period, pts = best e1rm per workout (from the last reading before the period), pct
function sbmBreak(m){ const C = sbmCache(), f0 = sbmFrom(), ck = m.key + '|' + m.heads.join() + '|' + (f0 ? f0.toISOString() : 'all'); if(C.brk[ck]) return C.brk[ck]; const r = sbmBreak0(m); C.brk[ck] = r; return r; }
function sbmBreak0(m){
  const from = sbmFrom(), inP = t => !from || new Date(t) >= from;
  const ids = sbmIds().filter(id => sbmPrimary(id).includes(m.key));
  const ex = ids.map(id => { const mu = exById(id).mu || {}, hs = {}; m.heads.forEach(h => { if(+mu[h] > 0) hs[h] = +mu[h]; });
    const share = Object.values(hs).reduce((a, v) => a + v, 0); if(!share) return null;
    let sets = 0, best = null; const pts = [];
    sbmHist(id).forEach(h => { const ms = h.sets.filter(isMainSet); let top = null;
      ms.forEach(s => { const e = e1rm(+s.w, +s.r, id); if(e > 0 && (!top || e > top.e)) top = { e, w: s.w, r: s.r }; });
      if(!top || !inP(h.start)) return;
      sets += ms.length; pts.push({ t: h.start, v: top.e, w: top.w, r: top.r }); if(!best || top.e > best.e) best = { ...top, t: h.start }; });
    if(!sets) return null;
    // owner (20 Dec 2026): only workouts inside the period are compared; one workout = no line, no %
    const base = pts.length > 1 ? pts[0].v : null;
    return { id, hs, share, sets, n: pts.length, pts, best, pct: base ? (pts[pts.length - 1].v / base - 1) * 100 : undefined, w: share * sets, chart: pts };
  }).filter(Boolean).sort((a, b) => b.w - a.w);
  ex.forEach((x, i) => { x.c = i % SBM_COLS + 1; });
  return ex;
}
// one ring per part (head) of the muscle, filled with its top exercises; a piece = the exercise's weight on that head
function sbmRings(m, ex, part){
  const pool = part ? ex.filter(x => x.hs[part]) : ex, top = pool.slice(0, SBM_TOP), hs = part ? [part] : m.heads;
  return { top, rings: hs.map(h => { const segs = top.filter(x => x.hs[h]).map(x => ({ x, v: x.w * x.hs[h] / x.share, sets: Math.max(1, Math.round(x.sets * x.hs[h] / x.share)) })).sort((a, b) => b.v - a.v);
    return { h, name: m.heads.length > 1 ? sbmHead(h) : ML(m.key), segs, tot: segs.reduce((a, s) => a + s.v, 0) }; }).filter(r => r.tot > 0).sort((a, b) => b.tot - a.tot) };
}
// the body figures (RECOVERY+ drawing): every head its own colour so each piece is drawn (css paints them), the calf fade left out
function sbmFigs(){
  const sx = typeof recSex === 'function' ? recSex() : 'm'; if(SBM.figs && SBM.figSex === sx) return SBM.figs;
  const col = {}; Object.keys(HEADS).forEach((h, i) => { col[h] = '#' + (0x100000 + i * 4099).toString(16).slice(-6); });
  const f = v => recoveryAnatomySVG({ sex: sx, view: v, colorsByHead: col, idPrefix: 'sbm' + v[0], maxWidth: 200, label: t('sbmBodyA') }).replace(/<rect[^>]*gft\)"\/>/g, '');
  SBM.figSex = sx; return (SBM.figs = { f: f('front'), b: f('back') });
}

function renderProgress(){
  const el = $('gProgV');
  if(!sessions.length){
    el.innerHTML = `<div class="empty" style="margin-top:10px">${t('progNone')}</div><label for="gLast" style="margin-top:14px">${t('lastTrained')}</label><input id="gLast" type="date" value="${profile.gymLast || ''}" max="${todayKey()}">`;
    return;
  }
  // 0.6.9: strength by muscle unlocks after 10 workouts — before that the numbers are just noise
  const PG_MIN = 10, n = sessions.length;
  if(n < PG_MIN){ el.innerHTML = `<h3 class="sect" style="margin-bottom:0"><span>${t('pgStrength')}</span></h3><div class="pglock">${t('pgLocked', { n: PG_MIN, k: PG_MIN - n })}</div>`; return; }
  const list = sbmMuscles().map(m => ({ m, st: sbmStat(m) })).filter(x => x.st);   // never trained: not on the wheel; trained once: "–"
  const per = sbmPeriod(), segB = SBM_PERIODS.map(v => `<button type="button" data-sbmp="${v}" data-v="${v}" class="${v === per ? 'on' : ''}" aria-label="${esc(t(SBM_PER_K[v][1]))}" aria-pressed="${v === per}">${t(SBM_PER_K[v][0])}</button>`).join('');
  const head = `<div class="sbmsect"><h3 class="sect"><span>${t('pgStrength')}</span></h3><div class="seg sbmper" role="group" aria-label="${esc(t('sbmPerT'))}">${segB}</div></div>`;
  SBM.list = list;
  if(!list.length){ el.innerHTML = head + `<p class="hint">${t('pgNone')}</p>`; return; }
  if(!list.some(x => x.m.key === SBM.cur)){ SBM.cur = list[0].m.key; SBM.part = null; }
  const F = sbmFigs();
  el.innerHTML = head + `<div class="sbmpick"><div class="sbmbody">${['f', 'b'].map(v => `<div class="sbmfig${SBM.view === v ? '' : ' off'}" data-v="${v}">${F[v]}</div>`).join('')}</div>
    <div class="sbmwheel"><div class="sbmlens"></div><ul class="sbmwl" role="listbox" aria-label="${esc(t('sbmPickM'))}">${list.map(x => `<li role="option" data-sbmm="${x.m.key}"><b>${esc(x.st.name)}</b>${sbmPc(x.st.pct)}</li>`).join('')}</ul></div></div>
    <div class="sbmsubs" id="sbmSubs" role="group"></div>
    <div class="sbmcard pre" id="sbmCard"><h4 id="sbmRT"></h4><p class="sub" id="sbmRS"></p><div class="sbmrings" id="sbmRings"></div></div>`;
  sbmPick(SBM.cur, 'init', SBM.part);
}
// the wheel: the row in the lens is the picked muscle; rows shrink and fade away from it
function sbmWheelMark(){ const ul = document.querySelector('#gProgV .sbmwl'); if(!ul) return; const c = ul.scrollTop / SBM_ROW;
  [...ul.children].forEach((li, i) => { const d = Math.min(Math.abs(i - c), 3); li.style.transform = `scale(${1 - d * .07})`; li.style.opacity = 1 - d * .22;
    const on = li.dataset.sbmm === SBM.cur; li.classList.toggle('on', on); li.setAttribute('aria-selected', on); }); }
// the glide is driven here with snapping paused: iPhone Safari ignores (or snaps back) a smooth scrollTo on a snapping list (owner video 21 Dec)
function sbmWheelTo(key, how){ const ul = document.querySelector('#gProgV .sbmwl'); if(!ul) return; const i = SBM.list.findIndex(x => x.m.key === key), to = i * SBM_ROW;
  cancelAnimationFrame(SBM.ga); clearTimeout(SBM.qt); SBM.quiet = true;
  const done = () => { ul.style.scrollSnapType = ''; ul.scrollTop = to; SBM.qt = setTimeout(() => { SBM.quiet = false; sbmWheelMark(); }, 60); sbmWheelMark(); };
  const from = ul.scrollTop; if(how !== 'smooth' || reducedMotion() || Math.abs(to - from) < 1){ done(); return; }
  ul.style.scrollSnapType = 'none'; const ms = Math.min(420, 220 + Math.abs(to - from) * .8), t0 = performance.now();
  const stop = () => { cancelAnimationFrame(SBM.ga); ul.style.scrollSnapType = ''; SBM.quiet = false; };   // a finger on the wheel takes over
  ul.addEventListener('touchstart', stop, { once: true, passive: true });
  const step = n => { const k = Math.min(1, (n - t0) / ms), e = 1 - (1 - k) ** 3; ul.scrollTop = from + (to - from) * e; sbmWheelMark();
    if(k < 1) SBM.ga = requestAnimationFrame(step); else { ul.removeEventListener('touchstart', stop); done(); } };
  SBM.ga = requestAnimationFrame(step); }
// called on scroll (wire/04): when the wheel settles, the muscle in the lens is picked
function sbmWheelScroll(){ if(SBM.quiet) return; sbmWheelMark(); clearTimeout(SBM.wt);
  SBM.wt = setTimeout(() => { const ul = document.querySelector('#gProgV .sbmwl'); if(!ul) return; const i = Math.max(0, Math.min(SBM.list.length - 1, Math.round(ul.scrollTop / SBM_ROW)));
    const k = SBM.list[i].m.key; if(k !== SBM.cur){ Phone.haptic(); sbmPick(k, 'wheel'); } }, 120); }
// the page became visible (the wheel cannot scroll while hidden)
function sbmSync(){ if(SBM.list.length) sbmWheelTo(SBM.cur); }
function sbmPick(key, from, part){
  SBM.cur = key; SBM.part = part || null; const mu = sbmMu(); if(!mu) return;
  SBM.ex = sbmBreak(mu.m);
  if(from !== 'wheel') sbmWheelTo(key, from === 'init' ? 'auto' : 'smooth'); else sbmWheelMark();
  if(from === 'init') requestAnimationFrame(() => sbmWheelTo(key));
  sbmSetView(sbmViewOf(), from === 'init'); sbmSubs(); sbmPaint(); sbmDrawRings(from === 'init');
}
function sbmSetPart(h){ SBM.part = h && h !== SBM.part ? h : null; sbmSubs(true); sbmPaint(); sbmSetView(sbmViewOf()); sbmDrawRings(); }
function sbmViewOf(){ const mu = sbmMu(), hs = SBM.part ? [SBM.part] : mu.m.heads, b = hs.filter(h => SBM_BACK.has(h)).length; return b && b * 2 >= hs.length ? 'b' : 'f'; }
function sbmSetView(v, now){
  if(v === SBM.view && !now) return; SBM.view = v;
  const figs = document.querySelectorAll('#gProgV .sbmfig'); if(figs.length < 2) return;
  const to = [...figs].find(f => f.dataset.v === v), from = [...figs].find(f => f !== to), dir = v === 'b' ? 1 : -1;
  figs.forEach(f => f.getAnimations().forEach(a => a.cancel()));
  if(now || reducedMotion() || from.classList.contains('off')){ from.classList.add('off'); to.classList.remove('off'); return; }
  const { out: OUT, in: IN } = SBM_SLIDE;
  from.animate([{ transform: 'translate3d(0,0,0)', opacity: 1 }, { transform: `translate3d(${-dir * 60}%,0,0)`, opacity: 0 }], { duration: OUT, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' })
    .onfinish = () => { from.classList.add('off'); from.getAnimations().forEach(a => a.cancel()); };
  to.style.opacity = '0'; to.classList.remove('off');
  to.animate([{ transform: `translate3d(${dir * 60}%,0,0)`, opacity: 0 }, { transform: 'translate3d(0,0,0)', opacity: 1 }], { duration: IN, delay: OUT * SBM_SLIDE.gap, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' })
    .onfinish = () => { to.style.opacity = ''; to.getAnimations().forEach(a => a.cancel()); };
}
// the body: the picked muscle (or part) lights up, the rest of that muscle stays a soft tint
function sbmPaint(){
  const mu = sbmMu(), hs = new Set(mu.m.heads), ps = document.querySelectorAll('#gProgV .sbmfig path[data-h]');
  ps.forEach(p => p.classList.remove('on')); void document.body.offsetWidth;   // restart the light-up
  ps.forEach(p => { const h = p.dataset.h, mine = hs.has(h); p.classList.toggle('on', mine && (!SBM.part || SBM.part === h)); p.classList.toggle('dim', mine && !!SBM.part && SBM.part !== h); });
}
// a tap on the body: another muscle picks it; the picked muscle picks (or lets go of) that part
function sbmBodyTap(h){ const k = ghKey(h); if(!k) return; const mu = SBM.list.find(x => x.m.key === k); if(!mu) return; Phone.haptic();
  if(k !== SBM.cur) return sbmPick(k);
  if(mu.m.heads.length > 1 && SBM.ex.some(x => x.hs[h])) sbmSetPart(h); }
// chips: All <muscle> + one per part that has exercises; a pill slides to the picked one
function sbmSubs(keep){
  const el = $('sbmSubs'), mu = sbmMu(); if(!el) return;
  const hs = mu.m.heads.length > 1 ? mu.m.heads.filter(h => SBM.ex.some(x => x.hs[h])) : [];
  if(!keep) el.innerHTML = hs.length < 2 ? '' : '<b class="sbmind" aria-hidden="true"></b>' + [`<button type="button" class="sbmchip" data-sbmpart="">${esc(t('sbmAllOf', { m: mu.st.name }))}${sbmPc(mu.st.pct)}</button>`]
    .concat(hs.map(h => { const s = sbmStat(sbmPartM(mu.m, h)); return `<button type="button" class="sbmchip" data-sbmpart="${h}">${esc(sbmHead(h))}${sbmPc(s && s.pct)}</button>`; })).join('');
  el.querySelectorAll('.sbmchip').forEach(x => { const on = (x.dataset.sbmpart || null) === SBM.part; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  const on = el.querySelector('.sbmchip.on'), ind = el.querySelector('.sbmind'); if(!on || !ind) return;
  if(!keep) ind.style.transition = 'none'; ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`;
  if(!keep){ void ind.offsetWidth; ind.style.transition = ''; }
  if(keep) on.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
}
function sbmCount(el, to, f, ms, flow){   // flow: counts together with the graph under it (ui.js graphFlow)
  if(!el) return; if(reducedMotion() || to === undefined){ el.textContent = to === undefined ? '–' : f(to); return; }
  const t0 = performance.now() + (flow ? GF_WAIT : 0), step = n => { const k = Math.max(0, Math.min(1, (n - t0) / ms)), e = flow ? gfEase(k) : 1 - (1 - k) ** 3; el.textContent = f(to * e); if(k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
// the ring chart: rings start at 3 o'clock and run counter-clockwise up to 3/4 of a turn (the biggest ring); each piece at least MIN long so
// its sets badge fits; the part's name runs along its ring in the free corner; the middle shows the muscle's (or part's) % and opens its window
function sbmDrawRings(now){
  const rg = $('sbmRings'), card = $('sbmCard'); if(!rg) return;
  if(!now && rg.firstChild && !reducedMotion()){ rg.classList.add('out'); clearTimeout(SBM.rt); SBM.rt = setTimeout(() => { rg.classList.remove('out'); sbmDrawRings(true); }, 200); return; }
  const mu = sbmMu(), { top, rings: RS } = sbmRings(mu.m, SBM.ex, SBM.part), nm = SBM.part ? sbmHead(SBM.part) : mu.st.name;
  $('sbmRT').textContent = t('sbmTopEx', { m: nm });
  $('sbmRS').textContent = `${t(SBM_PER_K[sbmPeriod()][1])} · ${t('sbmSetsN', { n: top.reduce((a, x) => a + x.sets, 0) })}`;
  if(!RS.length){ rg.innerHTML = `<p class="hint">${t('sbmNoneP')}</p>`; card.classList.remove('pre'); return; }
  // owner 21 Dec: the sets badge sits on the end of its piece and fully hides it (taller than the ring is wide, bigger when there is one ring)
  const n = RS.length, g = 8, pitch = n >= 3 ? 26 : n === 2 ? 30 : 36, w = pitch - g, KR = Math.max(10.5, w / 2 + 2), r0 = [0, 70, 60, 50, 44][n] || 44, Ro = r0 + n * pitch - g, cx = Ro + 16 + KR - 10.5, cy = Ro + 14 + KR - 10.5, GAP = 0, MIN = Math.max(30, 2 * KR + 8), max = RS[0].tot, kf = 9 * KR / 10.5;
  const tf = `transform="translate(${2 * cx} 0) scale(-1 1) rotate(180 ${cx} ${cy})"`;
  let defs = `<radialGradient id="sbmHubG" cx=".35" cy=".3" r=".9"><stop offset="0" style="stop-color:var(--sbm-hub-hi)"/><stop offset="1" style="stop-color:var(--sbm-hub-lo)"/></radialGradient>`, s = '', knobs = '', d = 0;
  top.forEach(x => { const cv = `var(--sbm-c${x.c})`; defs += `<linearGradient id="sbmEg${x.c}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" style="stop-color:color-mix(in srgb,${cv} 60%,var(--t-bg))"/><stop offset=".55" style="stop-color:${cv}"/><stop offset="1" style="stop-color:color-mix(in srgb,${cv} 72%,#fff)"/></linearGradient>`; });
  RS.forEach((R, k) => { const r = r0 + k * (w + g) + w / 2, C = 2 * Math.PI * r, full = C * (R.tot / max) * .72, ri = r - w * .24;
    s += `<circle class="trk" cx="${cx}" cy="${cy}" r="${r}" stroke-width="${w}" style="animation-delay:${k * 120}ms"/><!--sh${k}-->`;
    const raw = R.segs.map(x => full * x.v / R.tot), tot0 = Math.max(full, R.segs.length * (MIN + GAP)), small = raw.filter(v => v < MIN + GAP).length, bigSum = raw.filter(v => v >= MIN + GAP).reduce((a, v) => a + v, 0), rest = tot0 - small * (MIN + GAP);
    const lens = raw.map(v => v < MIN + GAP ? MIN : Math.max(MIN, v * rest / (bigSum || 1) - GAP)), fullR = lens.reduce((a, v) => a + v + GAP, 0);
    // the pieces of a ring join into one band (owner 21 Dec): square joins, no gaps; only the start is round: the first piece has round
    // ends and starts half a width in (so it begins at 3 o'clock); its far round end hides under the next piece or its own sets badge
    let at = w / 2, sh = '', gl = '';
    R.segs.forEach((x, j) => { const len = lens[j]; d += 90; const id = esc(x.x.id), pl = len, po = -at, q = ri / r, cp = j ? '' : ' cap';
      sh += `<circle class="seg sh${cp}" cx="${cx}" cy="${cy + 1.8}" r="${r}" stroke-width="${w}" stroke-dasharray="0 ${C}" data-to="${pl} ${C}" stroke-dashoffset="${po}" ${tf} style="transition-delay:${d}ms"/>`;
      gl += `<circle class="seg gl" cx="${cx}" cy="${cy}" r="${ri}" stroke-width="1.4" stroke-dasharray="0 ${C}" data-to="${pl * q} ${C}" stroke-dashoffset="${po * q}" ${tf} style="transition-delay:${d}ms"/>`;
      s += `<circle class="segg${cp}" cx="${cx}" cy="${cy}" r="${r}" stroke-width="${w}" stroke-dasharray="0 ${C}" data-to="${pl} ${C}" stroke-dashoffset="${po}" ${tf} style="transition-delay:${d}ms"/>`;
      s += `<circle class="seg${cp}" data-sbmx="${id}" cx="${cx}" cy="${cy}" r="${r}" stroke="url(#sbmEg${x.x.c})" stroke-width="${w}" style="--wh:${w + 4}px;transition-delay:${d}ms" stroke-dasharray="0 ${C}" data-to="${pl} ${C}" stroke-dashoffset="${po}" ${tf}/>`;
      const lbl = sbmSetsLbl(x.sets), bw = Math.max(2 * KR, lbl.length * kf * .58 + 8), ang = -2 * Math.PI * (at + len) / C, x0 = cx + r * Math.cos(ang), y0 = cy + r * Math.sin(ang);
      knobs += `<g class="knob" data-sbmx="${id}" style="transition-delay:${d + 650}ms"><rect x="${x0 - bw / 2}" y="${y0 - KR}" width="${bw}" height="${2 * KR}" rx="${KR}" style="fill:var(--sbm-knob)"/><rect class="kb" x="${x0 - bw / 2}" y="${y0 - KR}" width="${bw}" height="${2 * KR}" rx="${KR}" fill="none" style="stroke:var(--sbm-c${x.x.c})" stroke-width="1.8"/><text x="${x0}" y="${y0 + kf * .345}" font-size="${kf}" text-anchor="middle">${lbl}</text></g>`;
      at += len + GAP; });
    s = s.replace(`<!--sh${k}-->`, sh) + gl;
    if(n > 1){ const a0 = 7 * Math.PI / 180, a1 = 86 * Math.PI / 180, P = a => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`, fs = Math.min(10, w * .5);
      defs += `<path id="sbmHp${k}" d="M${P(a0)} A${r} ${r} 0 0 1 ${P(a1)}"/>`;
      s += `<text class="hname" data-sbmpart="${R.h}" font-size="${fs}" dy="${fs * .36}"><textPath href="#sbmHp${k}">${esc(R.name.toLocaleUpperCase(lang === 'el' ? 'el-GR' : 'en-GB'))}</textPath></text>`; } });
  const st = SBM.part ? sbmStat(sbmPartM(mu.m, SBM.part)) : mu.st, p = st && st.pct, hr = r0 - Math.max(4, KR - w / 2 + 8), pc = p === undefined || Math.abs(p) < SBM_MIN_STEP * 100 ? 'var(--t-muted)' : p < 0 ? 'var(--sbm-down)' : 'var(--sbm-up)', fs = Math.min(24, 10 + hr * .2);
  const lab = (p === undefined ? '–' : sbmPct(p)), ay = cy + fs * .2;
  s += knobs + `<g class="hub" data-sbmhub="1" role="button" tabindex="0" aria-label="${esc(t('sbmOpenM', { m: nm }))}"><circle class="ripple" cx="${cx}" cy="${cy}" r="${hr}" fill="none" style="stroke:${pc}"/><circle cx="${cx}" cy="${cy}" r="${hr}" fill="url(#sbmHubG)"/><circle cx="${cx}" cy="${cy}" r="${hr}" fill="none" style="stroke:${pc}" stroke-opacity=".5" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="${hr - 4}" fill="none" stroke="#fff" stroke-opacity=".07"/>
    <text class="hubn" x="${cx + (p === undefined ? 0 : fs * .32)}" y="${ay}" font-size="${fs}" font-weight="800" text-anchor="middle" style="fill:${pc}">${lab}</text>${p === undefined ? '' : `<g transform="translate(${cx + fs * .32 - lab.length * fs * .3 - fs * .9} ${ay - fs * .78}) scale(${fs / 34})" style="color:${pc}"><path d="${p < 0 ? 'M12 5v14M6 13l6 6 6-6' : 'M12 19V5M6 11l6-6 6 6'}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`}
    <text x="${cx}" y="${ay + 13}" font-size="8.5" font-weight="700" letter-spacing=".6" text-anchor="middle" style="fill:var(--t-muted)">${esc(mu.st.name.toLocaleUpperCase(lang === 'el' ? 'el-GR' : 'en-GB'))}</text><path d="M${cx - 3} ${ay + 22} l3 3 3-3" fill="none" style="stroke:var(--t-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-90 ${cx} ${ay + 23.5})"/></g>`;
  const btn = top.map((x, k) => `<button type="button" class="lbl" data-sbmx="${esc(x.id)}" style="--c:var(--sbm-c${x.c});transition-delay:${400 + k * 90}ms"><span class="lt"><b>${esc(exName(x.id))}</b><small>${esc(t('sbmSetsN', { n: sbmSetsLbl(x.sets) }))}${x.pct === undefined ? '' : `<i class="sbmpc ${x.pct < 0 ? 'down' : 'up'}">${sbmArr(x.pct)}${sbmPct(x.pct)}</i>`}</small></span>${svgIcon('chevR', 14, 2.6).replace('<svg ', '<svg class="chev" ')}</button>`).join('');
  rg.innerHTML = `<svg class="rsvg" width="${2 * cx}" height="${2 * cy}" viewBox="0 0 ${2 * cx} ${2 * cy}"><defs>${defs}</defs>${s}</svg><div class="lbls">${btn}</div>`;
  const hn = rg.querySelector('.hubn'); if(p !== undefined && hn){ hn.setAttribute('text-anchor', 'start'); hn.setAttribute('x', cx + fs * .32 - lab.length * fs * .3); sbmCount(hn, p, sbmPct, 1000); }
  card.classList.add('pre'); requestAnimationFrame(() => requestAnimationFrame(() => { card.classList.remove('pre'); rg.querySelectorAll('.seg,.segg').forEach(a => { if(a.dataset.to) a.setAttribute('stroke-dasharray', a.dataset.to); }); }));
}
// a finger (or mouse) on a piece or a button: the others fade to grey, that exercise lifts
function sbmFocus(id){ const rg = $('sbmRings'); if(!rg) return; rg.classList.toggle('focus', id != null);
  rg.querySelectorAll('.seg[data-sbmx],.lbl,.knob').forEach(a => { a.classList.toggle('fade', id != null && a.dataset.sbmx !== id); a.classList.toggle('hot', id != null && a.dataset.sbmx === id); }); }

// the whole body in one line (owner, 1 Jan 2027: a general "how am I progressing?" needs an overall answer, not one exercise). The same muscle lines
// and the same period as the Progress page: the overall % is their average, each muscle counting by the main sets logged for it in the period.
// recent = the last 4 weeks of TRAINING (the 28 days up to the last workout), so a trip or a break never reads as standing still.
// → { from, last, pct, recent, pts, rows: [{ key, name, pct, recent, sets }] } (best change first) | null; read by the coach's progress cards and facts
function sbmOverview(){ let last = '';
  const L = sbmMuscles().map(m => { const st = sbmStat(m); if(!st || st.pct === undefined) return null; const all = sbmSeries(m).pts, e = all[all.length - 1]; if(e.t > last) last = e.t;
    return { m, st, all, sets: sbmBreak(m).reduce((a, x) => a + x.sets, 0) }; }).filter(x => x && x.sets > 0);
  if(!L.length) return null; const cut = new Date(new Date(last) - 28 * 864e5).toISOString(), at = (a, tk) => { let v = a[0].v; for(const q of a){ if(q.t > tk) break; v = q.v; } return v; };
  const avg = f => { let w = 0, s = 0; L.forEach(x => { const v = f(x); if(v > 0){ w += x.sets; s += x.sets * Math.log(v); } }); return w ? Math.exp(s / w) : 1; };
  const real = x => x.st.pts.filter(q => !q.now), ts = [...new Set(L.flatMap(x => real(x).map(q => q.t)))].sort();
  const rows = L.map(x => { const e = x.all[x.all.length - 1]; return { key: x.m.key, name: x.st.name, sets: x.sets, pct: x.st.pct, recent: e.t > cut && x.all[0].t <= cut ? (e.v / at(x.all, cut) - 1) * 100 : undefined }; }).sort((a, b) => b.pct - a.pct);
  const rc = L.filter(x => x.all[0].t <= cut), tail = x => x.all[x.all.length - 1].v;
  return { from: L[0].st.from, last, rows, pts: ts.map(tk => ({ t: tk, v: avg(x => at(x.st.pts, tk) / x.st.pts[0].v) })), pct: (avg(x => x.st.pct / 100 + 1) - 1) * 100,
    recent: rc.length ? (() => { let w = 0, s = 0; rc.forEach(x => { w += x.sets; s += x.sets * Math.log(tail(x) / at(x.all, cut)); }); return (Math.exp(s / w) - 1) * 100; })() : undefined }; }

// ---------- the windows: the line in the shared graph window (css .gwin; look B, owner 22 Dec 2026), a finger-drag readout, blocks that rise in ----------
function sbmLine(pts, o){
  const W = 340, H = 190, L = 16, R = o.noY ? 16 : 54, T = 28, B = 30, PW = W - L - R, Hc = H - T - B, pa = sbmPath(pts, PW, Hc, 0, 0), id = 'sbmg-' + o.id, P = pa.P, f = v => v.toFixed(1), yv = v => T + Hc * (1 - (v - pa.lo) / (pa.hi - pa.lo));
  let s = `<svg class="wtchart sbmchart sbmlc gwin" data-gf viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label)}" data-sbml="${o.id}" style="color:${o.col}">${sbmFill(id)}`;
  [pa.hi, (pa.hi + pa.lo) / 2, pa.lo].forEach((v, i) => { s += `<line class="gwl${i === 2 ? ' b' : ''}" x1="${L}" x2="${W - R}" y1="${f(yv(v))}" y2="${f(yv(v))}"/>${o.noY ? '' : `<text class="yl" x="${W - 12}" y="${f(yv(v) + 4)}" text-anchor="end">${esc(o.fmt(v))}</text>`}`; });
  const E = P[P.length - 1];
  s += `<g transform="translate(${L} ${T})"><g class="gf-s"><path class="gf-a" d="${pa.area}" fill="url(#${id})"/><g class="gf-r" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="${pa.d}" stroke-width="7" stroke-opacity=".13"/><path class="gf-l" d="${pa.d}" stroke-width="2.5"/></g>`;
  if(o.dots && P.length <= 40) P.slice(0, -1).forEach(q => { s += `<circle class="gf-pt" cx="${f(q[0])}" cy="${f(q[1])}" r="2.6" fill="currentColor"/>`; });
  if(o.best && P.length > 1){ const bi = pts.reduce((b, q, i) => q.v > pts[b].v ? i : b, 0), bp = P[bi], end = bp[0] > PW - 60, st = bp[0] < 60;
    s += `<g class="gf-late">${bi < P.length - 1 ? `<circle cx="${f(bp[0])}" cy="${f(bp[1])}" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/>` : ''}<text class="bestt" x="${f(end ? PW : st ? 0 : bp[0])}" y="${f(bp[1] - 11)}" text-anchor="${end ? 'end' : st ? 'start' : 'middle'}">${esc(t('sbmBestM'))} ${esc(o.lbl ? o.lbl(pts[bi]) : o.fmt(pts[bi].v))}</text></g>`; }
  s += `<circle class="gf-tip gwd" cx="${f(E[0])}" cy="${f(E[1])}" r="4.6"/></g>`;
  s += `<g class="scrub" style="opacity:0"><line class="sl" y1="-8" y2="${Hc}"/><circle class="sd gwd" r="5"/></g></g>`;
  const xi = [...new Set([0, Math.round((P.length - 1) / 2), P.length - 1])];
  s += xi.filter(i => i === 0 || i === P.length - 1 || (P[i][0] > 70 && P[i][0] < PW - 70)).map(i => `<text x="${f(L + P[i][0])}" y="${H - 11}" text-anchor="${i === 0 ? 'start' : i === P.length - 1 ? 'end' : 'middle'}">${esc(sbmDay(pts[i].t))}</text>`).join('');
  SBM.lines[o.id] = { P, pts, fmt: o.lbl ? q => q : o.fmt, lbl: o.lbl, W, H, T, L };
  return `<div class="sbmchartw">${s}</svg><div class="sbmtip" aria-hidden="true"></div></div>`;
}
// the readout under the finger (wire/04 sends pointer moves on a chart here)
function sbmScrub(svg, ev){ const D = SBM.lines[svg.dataset.sbml]; if(!D) return; if(svg._gfEnd) svg._gfEnd(); const r = svg.getBoundingClientRect(), xv = (ev.clientX - r.left) / r.width * D.W - D.L;
  let i = 0; D.P.forEach((q, k) => { if(Math.abs(q[0] - xv) < Math.abs(D.P[i][0] - xv)) i = k; });
  const q = D.P[i], g = svg.querySelector('.scrub'), tip = svg.parentNode.querySelector('.sbmtip');
  g.style.opacity = 1; const l = g.querySelector('.sl'); l.setAttribute('x1', q[0]); l.setAttribute('x2', q[0]); const c = g.querySelector('.sd'); c.setAttribute('cx', q[0]); c.setAttribute('cy', q[1]);
  tip.innerHTML = `<b>${esc(D.lbl ? D.lbl(D.pts[i]) : D.fmt(D.pts[i].v))}</b><span>${esc(sbmDay(D.pts[i].t))}</span>`; tip.style.opacity = 1;
  const px = (q[0] + D.L) / D.W * r.width; tip.style.transform = `translate(${Math.max(4, Math.min(r.width - tip.offsetWidth - 4, px - tip.offsetWidth / 2))}px,${Math.max(0, (q[1] + D.T) / D.H * r.height - 50)}px)`; }
function sbmUnscrub(svg){ const g = svg.querySelector('.scrub'), tip = svg.parentNode.querySelector('.sbmtip'); if(g) g.style.opacity = 0; if(tip) tip.style.opacity = 0; }
const sbmPerSeg = () => `<div class="seg sbmper" role="group" aria-label="${esc(t('sbmPerT'))}">${SBM_PERIODS.map(v => `<button type="button" data-sbmp="${v}" class="${v === sbmPeriod() ? 'on' : ''}" aria-label="${esc(t(SBM_PER_K[v][1]))}" aria-pressed="${v === sbmPeriod()}">${t(SBM_PER_K[v][0])}</button>`).join('')}</div>`;
const sbmKick = (p, from) => `<div class="sbmkick"><div><b class="sbmp sbmbigp ${p === undefined ? 'flat' : p >= SBM_MIN_STEP * 100 ? 'up' : p <= -SBM_MIN_STEP * 100 ? 'down' : 'flat'}">${p === undefined ? '' : sbmArr(p, 20)}<span class="sbmcu">${p === undefined ? '–' : sbmPct(p)}</span></b><small>${sbmSince(from)}</small></div>${sbmPerSeg()}</div>`;

// the muscle (or part) window ovSbm: its % line, the real best set + volume (0.7.11 #17), and the top exercises (each opens its own window)
function openSbm(key, part, again){
  const mu = SBM.list.find(x => x.m.key === key) || (() => { const m = sbmMuscles().find(x => x.key === key); return m && { m, st: sbmStat(m) }; })(); if(!mu) return;
  const st = sbmStat(sbmPartM(mu.m, part)); if(!st || st.pct === undefined) return; SBM.key = key; SBM.wpart = part || null;
  const nm = part ? sbmHead(part) : st.name, ex = (key === SBM.cur ? SBM.ex : sbmBreak(mu.m)).filter(x => !part || x.hs[part]).slice(0, SBM_TOP);
  const tot = ex.reduce((a, x) => a + x.w * (part ? x.hs[part] / x.share : 1), 0) || 1, xs = sbmExtra(st), vp = xs.pvol ? (xs.vol / xs.pvol - 1) * 100 : null;
  $('sbmT').textContent = nm;
  $('sbmBody').innerHTML = `<div class="sbmbig ${st.dir}">${sbmKick(st.pct, st.from)}${sbmLine(st.pts, { id: 'big', label: nm, col: 'currentColor', fmt: v => sbmPct((v - 1) * 100) })}</div>
    <div class="sbmstats"><div class="sbmstat"><small>${t('sbmBest')}</small>${xs.best ? `<b>${esc(sbmSet(xs.best))}</b><span>${esc(exName(xs.best.id))} · ${esc(sbmDay(xs.best.t))}</span>` : '<b>–</b>'}</div>
      <div class="sbmstat"><small>${t('sbmVol')}</small><b>${esc(sbmKg(xs.vol))}</b><span class="${vp == null ? '' : vp >= 1 ? 'up' : vp <= -1 ? 'down' : ''}">${vp == null ? (st.from ? t('sbmVolNew') : '') : esc(t('sbmVolVs', { p: sbmPct(vp) }))}</span></div></div>
    ${ex.length ? `<h3 class="sect">${t('sbmTopT')}</h3><div class="sbmmix" aria-hidden="true">${ex.map((x, j) => `<i style="flex:${(x.w * (part ? x.hs[part] / x.share : 1) / tot).toFixed(3)};--c:var(--sbm-c${x.c});--j:${j}"></i>`).join('')}</div>
    <div class="sbmex">${ex.map(x => `<button type="button" class="sbmexr" data-sbmx="${esc(x.id)}" style="--c:var(--sbm-c${x.c})"><i class="dot"></i><span>${esc(exName(x.id))}<em>${esc(t('sbmSetsN', { n: sbmSetsLbl(x.sets) }))}</em></span>${x.pct === undefined ? '' : `<b class="sbmpc ${x.pct < 0 ? 'down' : 'up'}">${sbmArr(x.pct, 12)}${sbmPct(x.pct)}</b>`}${svgIcon('chevR', 14, 2.4)}</button>`).join('')}</div>` : ''}`;
  sbmRise('sbmBody'); graphFlow($('sbmBody')); sbmCount($('sbmBody').querySelector('.sbmcu'), st.pct, sbmPct, GF_MS * GF_LINE, true);
  if(!again) open('ovSbm');
}
// the exercise window ovSbmEx: real lifted numbers (best set per workout as an estimated max, the best set, sets logged, the last workouts)
function openSbmEx(id, again){
  // opened from anywhere (a coach's card, Exercise Info): the muscle picked on the page first, else the exercise's own main muscle. false = nothing logged in this period
  const mu = sbmMu(), own = mu ? SBM.ex.find(q => q.id === id) || sbmBreak(mu.m).find(q => q.id === id) : null, k = own ? null : sbmPrimary(id)[0], m = k && sbmMuscles().find(q => q.key === k);
  let x = own || (m && sbmBreak(m).find(q => q.id === id)); if(!x) return false; SBM.exId = id;
  const from = sbmFrom(), kg = v => `${fmt(Math.round(bwOut(v)))} ${bwU()}`;   // (the line's height = the set's estimated max, so a rep more counts; its words = the real set)
  $('sbmExT').textContent = exName(id);
  $('sbmExBody').innerHTML = `<div class="sbmbig">${sbmKick(x.pct, from ? from.toISOString() : x.pts[0].t)}${x.chart.length < 2 ? `<div class="sbmchartw sbmnone gwin"><p>${esc(t('sbmNeed2'))}</p></div>` : sbmLine(x.chart, { id: 'ex', label: exName(id), col: `var(--sbm-c${x.c})`, fmt: kg, lbl: sbmSetTxt, noY: true, dots: true, best: true })}</div>
    <div class="sbmstats"><div class="sbmstat"><small>${t('sbmBest')}</small><b>${esc(sbmSetTxt(x.best))}</b><span>${esc(sbmDay(x.best.t))}</span></div>
      <div class="sbmstat"><small>${t('sbmSetsLog')}</small><b class="sbmcn">${x.sets}</b><span>${esc(x.n === 1 ? t('sbmWk1') : t('sbmWk', { n: x.n }))}</span></div></div>
    <h3 class="sect">${t('sbmLastW')}</h3><div class="sbmsets">${x.pts.slice(-3).reverse().map(q => `<div class="sbms"><span>${esc(sbmSetTxt(q))}</span><small>${esc(sbmDay(q.t))}</small></div>`).join('')}</div>`;
  sbmRise('sbmExBody'); graphFlow($('sbmExBody')); sbmCount($('sbmExBody').querySelector('.sbmcu'), x.pct, sbmPct, GF_MS * GF_LINE, true); sbmCount($('sbmExBody').querySelector('.sbmcn'), x.sets, v => String(Math.round(v)), 900);
  if(!again) open('ovSbmEx');
  return true;
}
// the blocks of a window rise in one after another (css .sbmw > *, off with Reduce Motion)
function sbmRise(id){ const b = $(id); [...b.children].forEach((c, i) => c.style.setProperty('--i', i)); b.classList.remove('sbmw'); void b.offsetWidth; b.classList.add('sbmw'); }
// a period picked in a window: the page and the open windows follow
function sbmSetPeriod(v){ Phone.haptic(); settings.sbmPeriod = v; Store.save('settings', settings); renderProgress();
  if($('ovSbm').classList.contains('open') && SBM.key) openSbm(SBM.key, SBM.wpart, true);
  if($('ovSbmEx').classList.contains('open') && SBM.exId) openSbmEx(SBM.exId, true); }

// ---------- body weight chart: zooms out on its own (Refinements) ----------
// From the first weigh-in to the latest: up to BW_DAILY_DAYS = a point per day; up to BW_WEEKLY_DAYS = a point per week
// (the average of that week's weigh-ins, weeks start Monday); longer = a point per month (that month's average).
// A week or month with no weigh-ins simply has no point. The level follows the time span only, never the number of weigh-ins.
const BW_DAILY_DAYS = 28, BW_WEEKLY_DAYS = 183;
function weightPoints(days){   // days: only the last that many (0 = all)
  const fr = days > 0 ? addDays(todayKey(), -days) : '', pts = Object.entries(weights).filter(([d, w]) => +w > 0 && d >= fr).map(([d, w]) => ({ d, w: +w })).sort((a, b) => a.d.localeCompare(b.d));
  const span = pts.length ? (new Date(pts[pts.length - 1].d + 'T12:00:00') - new Date(pts[0].d + 'T12:00:00')) / 864e5 : 0;
  const level = span <= BW_DAILY_DAYS ? 'day' : span <= BW_WEEKLY_DAYS ? 'week' : 'month', loc = lang === 'el' ? 'el-GR' : 'en-GB';
  const dayLbl = d => new Date(d + 'T12:00:00').toLocaleDateString(loc, { day: 'numeric', month: 'short' });
  if(level === 'day') return { level, pts: pts.map(p => ({ k: p.d, w: p.w, lbl: dayLbl(p.d) })) };
  const key = d => { if(level === 'month') return d.slice(0, 7);
    const m = new Date(d + 'T12:00:00'); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m.toLocaleDateString('en-CA'); };   // week starts Monday
  const g = {}; pts.forEach(p => { const k = key(p.d); (g[k] = g[k] || []).push(p.w); });
  return { level, pts: Object.keys(g).sort().map(k => ({ k, w: g[k].reduce((a, b) => a + b, 0) / g[k].length,
    lbl: level === 'month' ? new Date(k + '-15T12:00:00').toLocaleDateString(loc, { month: 'short', year: '2-digit' }) : dayLbl(k) })) };
}
function weightChart(gid, days){   // gid: the fill's id, one per place it is drawn (Settings, a chat card); days: the period (0 = all)
  const fr = days > 0 ? addDays(todayKey(), -days) : '', wp = weightPoints(days), mode = wp.level, s = wp.pts.map(p => ({ ...p, w: bwOut(p.w) })), all = Object.entries(weights).filter(([d, w]) => +w > 0 && d >= fr).sort((a, b) => a[0].localeCompare(b[0])).map(([d, w]) => [d, bwOut(w)]);
  const seg = s.length >= 2 ? `<small class="wtlvl">${t({ day: 'wtLvl_day', week: 'wtLvl_week', month: 'wtLvl_month' }[mode])}</small>` : '';
  const last = all.length ? +all[all.length - 1][1] : null, firstW = all.length ? +all[0][1] : null;
  const head = `<div class="wthead"><span><b>${last !== null ? fmt(last) + ' ' + bwU() : '–'}</b>${all.length > 1 ? `<small class="${last - firstW > 0 ? 'up' : last - firstW < 0 ? 'down' : ''}">${last - firstW > 0 ? '+' : ''}${fmt(Math.round((last - firstW) * 10) / 10)} ${bwU()} ${t('wtSince', { d: fmtDate(all[0][0] + 'T12:00:00') })}</small>` : ''}</span>${seg}</div>`;
  if(s.length < 2) return head + `<div class="wtempty">${t('wtNeed')}</div>`;
  const W = 340, H = 172, L = 16, R = 52, T = 18, B = 30, PW = W - L - R, Hc = H - T - B, ws = s.map(p => p.w), id = 'wtg-' + (gid || 's'), f = v => v.toFixed(1);
  let lo = Math.min(...ws), hi = Math.max(...ws); if(hi - lo < 1){ const m = (hi + lo) / 2; lo = m - .5; hi = m + .5; }
  const at = a => a.map((v, i) => ({ t: i, v })), pa = sbmPath(at(ws), PW, Hc, 0, 0, { lo, hi }), P = pa.P, y = w => T + Hc * (1 - (w - lo) / (hi - lo));
  let avg = '';
  if(mode === 'day' && s.length >= 5){   // faint 7-day average: daily weight jumps with water and food, this shows the real trend
    const a = s.map((p, i) => { const win = s.slice(Math.max(0, i - 6), i + 1); return win.reduce((q, z) => q + z.w, 0) / win.length; });
    avg = `<path class="wavg" d="${sbmPath(at(a), PW, Hc, 0, 0, { lo, hi }).d}" stroke-width="2" stroke-dasharray="4 5"/>`;
  }
  const ticks = [hi, (hi + lo) / 2, lo].map((v, i) => `<line class="gwl${i === 2 ? ' b' : ''}" x1="${L}" x2="${W - R}" y1="${f(y(v))}" y2="${f(y(v))}"/><text x="${W - 12}" y="${f(y(v) + 4)}" text-anchor="end">${fmt(Math.round(v * 10) / 10)}</text>`).join('');
  const xi = [...new Set([0, Math.round((s.length - 1) / 2), s.length - 1])];
  const xl = xi.map(i => `<text x="${f(L + P[i][0])}" y="${H - 11}" text-anchor="${i === 0 ? 'start' : i === s.length - 1 ? 'end' : 'middle'}">${esc(s[i].lbl)}</text>`).join('');
  const dots = s.length <= 40 ? P.slice(0, -1).map(q => `<circle class="gf-pt" cx="${f(q[0])}" cy="${f(q[1])}" r="2.4" fill="currentColor"/>`).join('') : '', E = P[P.length - 1];
  const ix = P.map((q, i) => [+f(L + q[0]), +f(T + q[1]), fmt(Math.round(s[i].w * 10) / 10) + ' ' + bwU(), s[i].lbl, mode === 'day' ? s[i].k : '']);   // the points, to touch (ui.js chartTouch)
  return head + `<div class="sbmchartw gwix"><svg class="wtchart gwin" data-gf data-ix="${esc(JSON.stringify(ix))}" style="color:var(--accent)" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('wtChart')}">${sbmFill(id)}${ticks}<g transform="translate(${L} ${T})"><g class="gf-s"><path class="gf-a" d="${pa.area}" fill="url(#${id})"/><g class="gf-r" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${avg}<path d="${pa.d}" stroke-width="7" stroke-opacity=".13"/><path class="gf-l" d="${pa.d}" stroke-width="2.5"/></g>${dots}<circle class="gf-tip gwd" cx="${f(E[0])}" cy="${f(E[1])}" r="4.6"/></g></g>${xl}<g class="scrub" style="opacity:0"><line class="sl" y1="${T - 8}" y2="${H - B}"/><circle class="sd gwd" r="5"/></g></svg><div class="sbmtip" aria-hidden="true"></div></div>`;
}

// owner 17 Dec: the Body Weight chart draws itself in when Your Body opens or a weigh-in is saved (ui.js graphFlow, the motion every graph shares)
// compact weigh-in under the chart
function drawWeigh(intro){
  const tk = todayKey(); $('wiU').textContent = bwU(); $('wiIn').value = weights[tk] ? bwOut(weights[tk]) : ''; $('wiIn').placeholder = bwOut((targets && targets.bw) || 75);
  const ch = $('gWChart'); if(ch){ setHTML(ch, weightChart()); if(intro) graphFlow(ch); }   // setHTML: the redraw right after opening (fillSettings) keeps the drawing in
  $('wiOut').innerHTML = '';   // 0.7.2: the weigh-in is just the title, the kg box and Save (no trend text or advice under it)
}
