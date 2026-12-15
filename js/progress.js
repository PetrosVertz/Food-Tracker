// Gym → Progress (0.6.0): body weight chart, compact weigh-in, strength by muscle. (functions only)
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.
//
// Strength by Muscle (Refinements #7, refinement patch 11): one row per muscle with a trend line and a %.
// Owner (Q30, 2026-11-29): no per-muscle kg is ever shown (estimates are not reliable). A muscle's line only uses exercises where it is a
// PRIMARY mover (its row has the biggest share of the exercise, sbmPrimary(): biceps = curls, not pull-ups or rows; RECOVERY+ keeps
// partial credit for the helpers). Each exercise is compared with its own previous workout (best e1rm of its completed main sets: no
// warm-ups, drop sets, skipped sides or the other side of L/R) and the line moves by the share-weighted average of those changes; an
// exercise done for the first time only sets its own starting point. The line is a relative index (no kg): the old kg was the share-
// weighted whole-lift e1rm, so a chin-up with body weight read as "biceps 109 kg".
// The % resets to 0 at the start of each calendar period (settings.sbmPeriod: 1 / 3 / 6 / 12 months, 0 = all time; default 1):
// the start point is the last reading before the period, so the first workout in the period already shows the change.
// Colour: green = up this period, red = down, gray = within SBM_MIN_STEP or nothing to compare yet.
const SBM_MIN_STEP = 0.01, SBM_PERIODS = [1, 3, 6, 12, 0];
const SBM_PER_K = { 1: ['sbmPer1', 'sbmPerL1'], 3: ['sbmPer3', 'sbmPerL3'], 6: ['sbmPer6', 'sbmPerL6'], 12: ['sbmPer12', 'sbmPerL12'], 0: ['sbmPer0', 'sbmPerL0'] };   // chooser label, read-aloud name
const SBM_SPARK_W = 96, SBM_SPARK_H = 32;   // the row graph (its frame is css .sbmspark)
const SBM = { key: null };   // the muscle open in the bigger chart
const sbmPeriod = () => { const v = settings && settings.sbmPeriod; return SBM_PERIODS.includes(v) ? v : 1; };
// the start of the current period (local midnight on the 1st), null = all time
function sbmFrom(now){ const m = sbmPeriod(); if(!m) return null; const d = now || new Date(); return new Date(d.getFullYear(), Math.floor(d.getMonth() / m) * m, 1); }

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
function sbmSeries(m){
  const ids = [...new Set(sessions.flatMap(s => s.exercises.map(x => x.exId)))].filter(id => exById(id) && !isCardio(id) && sbmPrimary(id).includes(m.key));
  const ex = [], byT = {};
  ids.forEach(id => { const mu = exById(id).mu || {}, share = m.heads.reduce((a, h) => a + (+mu[h] || 0), 0);
    // part 07: a workout done with an attachment counts with that attachment's split (the research table); none chosen = the same share as before
    const shareAt = st => { const z = sessions.find(q => q.start === st), x = z && z.exercises.find(q => q.exId === id), sh = x && x.att && typeof attShift === 'function' ? attShift(id, x.att) : null;
      return sh ? m.heads.reduce((a, h) => a + (+sh[h] || 0), 0) : share; };
    let n = 0; exHistory(id).forEach(h => { const e1 = Math.max(0, ...h.sets.filter(isMainSet).map(st => e1rm(+st.w, +st.r, id))) * spotFactor(h.spot);   // 0.7.11 #16: lifted tired counts a little more
      if(e1 > 0){ n++; (byT[h.start] = byT[h.start] || []).push({ id, e1, share: shareAt(h.start) }); } });
    if(n) ex.push({ id, share }); });
  // 0.7.11 #12 (owner): an exercise counts by how well it is known. The first time only sets its start; after that its change counts
  // sbmFam(k) of the way (k = earlier workouts with it): about a third the 2nd time, full from the 6th. Early jumps on a new exercise are
  // mostly form and learning, not muscle; exercises done often carry the line. Its weight in the average stays its share, so a lone new
  // exercise moves the line only that part of its change.
  const prev = {}, seen = {}, pts = []; let idx = null;
  Object.keys(byT).sort().forEach(tk => { const row = byT[tk]; let ws = 0, ls = 0;
    row.forEach(r => { if(prev[r.id]){ ws += r.share; ls += r.share * sbmFam(seen[r.id]) * Math.log(r.e1 / prev[r.id]); } });
    if(idx === null){ idx = 1; pts.push({ t: tk, v: idx }); }
    else if(ws){ idx *= Math.exp(ls / ws); pts.push({ t: tk, v: idx }); }
    row.forEach(r => { prev[r.id] = r.e1; seen[r.id] = (seen[r.id] || 0) + 1; }); });
  return { pts, ex: ex.sort((a, b) => b.share - a.share) };
}
// the muscle over the chosen period: pts from the period start to today (a last point "now" carries the latest reading, not a workout)
function sbmStat(m){
  const s = sbmSeries(m); if(!s.ex.length || !s.pts.length) return null;
  const from = sbmFrom(), all = s.pts, out = { ...m, ex: s.ex, name: ML(m.key), from: from ? from.toISOString() : null };
  let p;
  if(!from){ if(all.length < 2) return out; p = all.slice(); }
  else { const before = all.filter(x => new Date(x.t) < from).pop(), inP = all.filter(x => new Date(x.t) >= from);
    if(before) p = [{ t: from.toISOString(), v: before.v }, ...inP]; else if(inP.length >= 2) p = inP; else return out; }
  const last = p[p.length - 1], nowIso = new Date().toISOString();
  if(last.t.slice(0, 10) < nowIso.slice(0, 10)) p.push({ t: nowIso, v: last.v, now: true });
  out.pts = p; out.pct = (last.v / p[0].v - 1) * 100;
  out.dir = out.pct >= SBM_MIN_STEP * 100 ? 'up' : out.pct <= -SBM_MIN_STEP * 100 ? 'down' : 'flat';
  return out;
}
// one decimal under 10 %, whole numbers from 10 %; always a sign
const sbmPct = p => { const a = Math.abs(p), v = a < 10 ? Math.round(a * 10) / 10 : Math.round(a); return `${p < 0 && v ? '−' : '+'}${fmt(v)}%`; };
// a smooth curve through the points (monotone cubic: no wiggles or overshoot between workouts), plus the area under it for the fill
function sbmPath(p, W, H, pad, padX){
  if(padX === undefined) padX = pad;   // Patch 11: 0 = the line runs from the frame's left side to its right side (no gap)
  const t0 = new Date(p[0].t).getTime(), t1 = new Date(p[p.length - 1].t).getTime(), ks = p.map(x => x.v);
  let lo = Math.min(...ks), hi = Math.max(...ks); if(hi - lo < 1e-6){ lo -= .01; hi += .01; }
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
const sbmFill = id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>`;
const sbmArrow = dir => gymIco(dir === 'down' ? 'arrDown' : 'arrUp', 14, 2.4);
function sbmRow(st){
  if(st.pct === undefined) return `<div class="sbmrow nodata"><span class="sbmn">${esc(st.name)}</span><span class="sbmnd">${t('sbmNoData')}</span></div>`;
  const pa = sbmPath(st.pts, SBM_SPARK_W, SBM_SPARK_H, 5, 0);
  return `<button class="sbmrow ${st.dir}" type="button" data-sbm="${st.key}"><span class="sbmn">${esc(st.name)}</span>
    <svg class="sbmspark" viewBox="0 0 ${SBM_SPARK_W} ${SBM_SPARK_H}" preserveAspectRatio="none" aria-hidden="true">${sbmFill('sbmg-' + st.key)}<path d="${pa.area}" fill="url(#sbmg-${st.key})"/><path d="${pa.d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <b class="sbmp">${st.pct < 0 ? sbmArrow('down') : sbmArrow('up')}${sbmPct(st.pct)}</b></button>`;
}
// 0.7.11 #17 (owner): the muscle's best single set and total volume over the period, and the same per exercise. Real lifted numbers only
// (a set as typed, per implement; volume the app's own kg × reps × sides, exVolBasis), never an estimated per-muscle kg.
function sbmExtra(st){ const from = st.from ? new Date(st.from) : null, m = sbmPeriod(), prevFrom = from && new Date(from.getFullYear(), from.getMonth() - m, 1);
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
// the bigger chart for one muscle (the sheet ovSbm): the same line edge to edge inside its frame (% labels sit on the grid lines), the dates, and the exercises that feed it
function openSbm(key){
  const m = sbmMuscles().find(x => x.key === key), st = m && sbmStat(m); if(!st || st.pct === undefined) return; SBM.key = key;
  const W = 340, H = 190, B = 24, T = 18, pa = sbmPath(st.pts, W, H - B - T, 6, 0), loc = lang === 'el' ? 'el-GR' : 'en-GB';
  const yv = v => T + 6 + (H - B - T - 12) * (1 - (v - pa.lo) / (pa.hi - pa.lo));
  const ticks = [pa.hi, (pa.hi + pa.lo) / 2, pa.lo].map(v => `<text x="8" y="${(yv(v) - 4).toFixed(1)}" text-anchor="start">${sbmPct((v - 1) * 100)}</text><line x1="0" x2="${W}" y1="${yv(v).toFixed(1)}" y2="${yv(v).toFixed(1)}" stroke="var(--line)" stroke-width="1"/>`).join('');
  const P = pa.P, xi = [...new Set([0, Math.round((P.length - 1) / 2), P.length - 1])];
  const xl = xi.map(i => `<text x="${(i === 0 ? 8 : i === P.length - 1 ? W - 8 : P[i][0]).toFixed(1)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === P.length - 1 ? 'end' : 'middle'}">${esc(new Date(st.pts[i].t).toLocaleDateString(loc, { day: 'numeric', month: 'short' }))}</text>`).join('');
  $('sbmT').textContent = st.name;
  $('sbmBody').innerHTML = `<div class="sbmbig ${st.dir}"><div class="sbmhead"><span><b class="sbmp">${st.pct < 0 ? sbmArrow('down') : sbmArrow('up')}${sbmPct(st.pct)}</b><small>${st.from ? t('sbmFrom', { d: esc(new Date(st.from).toLocaleDateString(loc, { day: 'numeric', month: 'short', year: sbmPeriod() === 12 ? 'numeric' : undefined })) }) : t('sbmSince')}</small></span></div>
    <svg class="wtchart sbmchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(st.name)}">${sbmFill('sbmg-big')}${ticks}<g transform="translate(0 ${T})"><path d="${pa.area}" fill="url(#sbmg-big)"/><path d="${pa.d}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></g>${xl}</svg></div>
    ${(() => { const xs = sbmExtra(st), loc2 = lang === 'el' ? 'el-GR' : 'en-GB', vp = xs.pvol ? (xs.vol / xs.pvol - 1) * 100 : null;
      return `<div class="sbmstats"><div class="sbmstat"><small>${t('sbmBest')}</small>${xs.best ? `<b>${esc(sbmSet(xs.best))}</b><span>${esc(exName(xs.best.id))} · ${esc(new Date(xs.best.t).toLocaleDateString(loc2, { day: 'numeric', month: 'short' }))}</span>` : '<b>–</b>'}</div>
        <div class="sbmstat"><small>${t('sbmVol')}</small><b>${esc(sbmKg(xs.vol))}</b><span class="${vp == null ? '' : vp >= 1 ? 'up' : vp <= -1 ? 'down' : ''}">${vp == null ? (st.from ? t('sbmVolNew') : '') : esc(t('sbmVolVs', { p: sbmPct(vp) }))}</span></div></div>
      <h3 class="sect">${t('sbmFeeds')}</h3><div class="sbmex">${st.ex.map(x => { const q = xs.per[x.id] || {};
        return `<div class="sbmexr"><span>${esc(exName(x.id))}${q.best ? `<em>${esc(t('sbmExLine', { s: sbmSet(q.best), v: sbmKg(q.vol) }))}</em>` : ''}</span><small>${Math.round(x.share)}%</small></div>`; }).join('')}</div>`; })()}
    <p class="hint">${t('sbmHow')}</p>`;
  open('ovSbm');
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
  const rows = sbmMuscles().map(sbmStat).filter(Boolean);   // never trained: not listed; trained once: "Not Enough Data Yet"
  const per = sbmPeriod(), segB = SBM_PERIODS.map(v => `<button type="button" data-sbmp="${v}" data-v="${v}" class="${v === per ? 'on' : ''}" aria-label="${esc(t(SBM_PER_K[v][1]))}" aria-pressed="${v === per}">${t(SBM_PER_K[v][0])}</button>`).join('');
  el.innerHTML = `<h3 class="sect" style="margin-bottom:0"><span>${t('pgStrength')}</span></h3><div class="seg sbmper" role="group" aria-label="${esc(t('sbmPerT'))}">${segB}</div>` +
    (rows.length ? `<div class="sbmlist">${rows.map(sbmRow).join('')}</div>` : `<p class="hint">${t('pgNone')}</p>`);
}

// ---------- body weight chart: zooms out on its own (Refinements) ----------
// From the first weigh-in to the latest: up to BW_DAILY_DAYS = a point per day; up to BW_WEEKLY_DAYS = a point per week
// (the average of that week's weigh-ins, weeks start Monday); longer = a point per month (that month's average).
// A week or month with no weigh-ins simply has no point. The level follows the time span only, never the number of weigh-ins.
const BW_DAILY_DAYS = 28, BW_WEEKLY_DAYS = 183;
function weightPoints(){
  const pts = Object.entries(weights).filter(([, w]) => +w > 0).map(([d, w]) => ({ d, w: +w })).sort((a, b) => a.d.localeCompare(b.d));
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
function weightChart(){
  const wp = weightPoints(), mode = wp.level, s = wp.pts.map(p => ({ ...p, w: bwOut(p.w) })), all = Object.entries(weights).filter(([, w]) => +w > 0).sort((a, b) => a[0].localeCompare(b[0])).map(([d, w]) => [d, bwOut(w)]);
  const seg = s.length >= 2 ? `<small class="wtlvl">${t({ day: 'wtLvl_day', week: 'wtLvl_week', month: 'wtLvl_month' }[mode])}</small>` : '';
  const last = all.length ? +all[all.length - 1][1] : null, firstW = all.length ? +all[0][1] : null;
  const head = `<div class="wthead"><span><b>${last !== null ? fmt(last) + ' ' + bwU() : '–'}</b>${all.length > 1 ? `<small class="${last - firstW > 0 ? 'up' : last - firstW < 0 ? 'down' : ''}">${last - firstW > 0 ? '+' : ''}${fmt(Math.round((last - firstW) * 10) / 10)} ${bwU()} ${t('wtSince', { d: fmtDate(all[0][0] + 'T12:00:00') })}</small>` : ''}</span>${seg}</div>`;
  if(s.length < 2) return head + `<div class="wtempty">${t('wtNeed')}</div>`;
  const W = 340, H = 150, L = 34, R = 8, T = 10, B = 22, ws = s.map(p => p.w);
  let lo = Math.min(...ws), hi = Math.max(...ws); if(hi - lo < 1){ const m = (hi + lo) / 2; lo = m - .5; hi = m + .5; } const pad = (hi - lo) * .12; lo -= pad; hi += pad;
  const x = i => L + (W - L - R) * (s.length === 1 ? .5 : i / (s.length - 1)), y = w => T + (H - T - B) * (1 - (w - lo) / (hi - lo));
  const line = s.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.w).toFixed(1)}`).join('');
  let avg = '';
  if(mode === 'day' && s.length >= 5){   // faint 7-day average: daily weight jumps with water and food, this shows the real trend
    const a = s.map((p, i) => { const win = s.slice(Math.max(0, i - 6), i + 1); return win.reduce((q, z) => q + z.w, 0) / win.length; });
    avg = `<path d="${a.map((w, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(w).toFixed(1)}`).join('')}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="4 4" opacity=".55"/>`;
  }
  const ticks = [hi - pad, (hi + lo) / 2, lo + pad].map(v => `<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${fmt(Math.round(v * 10) / 10)}</text><line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/>`).join('');
  const xi = [...new Set([0, Math.round((s.length - 1) / 2), s.length - 1])];
  const xl = xi.map(i => `<text x="${x(i)}" y="${H - 5}" text-anchor="${i === 0 ? 'start' : i === s.length - 1 ? 'end' : 'middle'}">${esc(s[i].lbl)}</text>`).join('');
  const dots = s.length <= 40 ? s.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.w).toFixed(1)}" r="3" fill="var(--accent)"/>`).join('') : '';
  return head + `<svg class="wtchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('wtChart')}">${ticks}${avg}<path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}${xl}</svg>`;
}

// compact weigh-in under the chart
function drawWeigh(){
  const tk = todayKey(); $('wiU').textContent = bwU(); $('wiIn').value = weights[tk] ? bwOut(weights[tk]) : ''; $('wiIn').placeholder = bwOut((targets && targets.bw) || 75);
  const ch = $('gWChart'); if(ch) ch.innerHTML = weightChart();
  $('wiOut').innerHTML = '';   // 0.7.2: the weigh-in is just the title, the kg box and Save (no trend text or advice under it)
}
