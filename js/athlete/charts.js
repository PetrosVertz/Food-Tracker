// Coaches 2.0 step 5 · charts in the chat: the coach picks WHICH chart (its answer's "chart" field); the app draws it from its own records.
// Food Track · Gym Buddy — plain browser script, after lateday.js. The AI never draws or sends numbers for a chart: every value here is read
// from the app (weights, diary, targets, workouts, RECOVERY+). Missing data → no chart (the coach's words still come).
// Kinds: weight (the Progress weight chart, progress.js weightChart()), kcal / protein (last N days vs target), macros (today vs target),
//        strength (one exercise's estimated 1RM over time; the per-muscle Strength index stays on the Progress screen only), sets (hard sets per muscle
//        group this week), recovery (each trained muscle group as Fresh / Recovering / Fatigued from RECOVERY+'s state, which follows when it was
//        last trained; no hour countdowns, Coach chat spec 1 Dec 2026), workout (the last finished workout: time, volume, sets, exercises).
//        Owner follow-up (1 Dec 2026): pictures the app already draws, so Coach can use them mid-workout or after —
//        body (the RECOVERY+ figure, coloured by recovery and your soreness ratings), muscles (which muscles an exercise works, the exercise picture,
//        with Watch Form / Exercise Info buttons), form (how-to cues and common mistakes + Watch Form), attachment (the attachment with its spinning
//        model and the muscles it shifts to), macropie (protein / carbs / fat split of the day's or the last days' calories), foodpie (where the
//        day's calories came from, by food). Buttons inside cards open the app's own windows (coach.js data-cxdemo / data-cxinfo).
// Coaches 3.0 A9: compare (two lifts on one chart), weeks (this week next to last week, a small table), goals (progress bars toward today's
//        targets and the week's planned workouts), history (an exercise's last sessions as a table), exercises (two or three exercises side by
//        side), steps (the coach's own words as numbered steps); sets shows a faint "good range" band by training level.
// Owner, 1 Jan 2027 (a general "how am I progressing?" showed chest dips): progress (the whole body: overall line, each muscle's change, the Progress page's
//        own numbers, progress.js sbmOverview()), muscleprogress (one muscle's line and its exercises, or a few muscles side by side). Rows open the app's
//        windows (data-cxprog an exercise's progress, data-cxmus a muscle, data-cxgo a page; js/coach.js). facts(heads) gives the coach the same numbers in
//        words, fit(specs, { text, reply }) keeps the cards to what was asked.
// render(spec) → { title, html } | null. Theme vars only; Light mode contrast comes from the theme tokens.

const CoachCharts = (() => {
  const W = 340, H = 150, L = 34, R = 8, T = 12, B = 22;
  const T_ = (k, o) => typeof t === 'function' ? t(k, o) : k;
  const E = s => typeof esc === 'function' ? esc(String(s)) : String(s).replace(/[&<>"]/g, '');
  const F = v => typeof fmt === 'function' ? fmt(v) : String(v);
  const nm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const dk = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // a lift with something to measure: kg typed, or your own body weight (dips and pull-ups with no kg)
  const lifted = e => { let bw = false; try{ bw = typeof exById === 'function' && (exById(e.exId) || {}).e === 'bodyweight'; }catch(_){} return (e.sets || []).some(st => st.done && !st.skip && (+st.w > 0 || (bw && +st.r > 0))); };
  const back = n => { const d = new Date((typeof todayKey === 'function' ? todayKey() : dk(new Date())) + 'T12:00:00'); d.setDate(d.getDate() - n); return dk(d); };
  const short = d => new Date(d + 'T12:00:00').toLocaleDateString(typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'short' });

  // ---- owner, 9 Dec 2026 ("make the graphs look premium"): one look for every card. A short headline (the number that matters, in big type)
  // with small chips under it, then the picture. Colours are theme variables only (Light mode too); values never cut off at the edge.
  let UQ = 0; const uq = () => 'cc' + (++UQ).toString(36) + Date.now().toString(36).slice(-3);
  const chip = (txt, kind, dir) => `<span class="ccchip${kind ? ' ' + kind : ''}">${dir ? `<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="${dir > 0 ? 'M5 8V2M2 5l3-3 3 3' : 'M5 2v6M2 5l3 3 3-3'}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ''}${E(txt)}</span>`;
  // the headline: big number + its unit / words, chips (already html) under it
  const grp = v => /^\d{4,}$/.test(String(v)) ? Number(v).toLocaleString(typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB') : v;   // 1092 → 1,092 in the headline
  const hdr = (big, unit, chips) => `<div class="cchd"><div class="ccbig"><b>${E(grp(big))}</b>${unit ? `<span>${E(unit)}</span>` : ''}</div>${chips ? `<div class="ccchips">${chips}</div>` : ''}</div>`;
  const legend = items => `<ul class="ccleg row">${items.map(([cls, n]) => `<li><i class="${cls}" aria-hidden="true"></i><span>${E(n)}</span></li>`).join('')}</ul>`;
  const R1 = v => Math.round(v * 10) / 10, dlt = v => (v > 0 ? '+' : v < 0 ? '−' : '') + F(Math.abs(R1(v)));
  // ---- graphs you can touch (Athlete Tree step 6): every drawn graph carries its points, [x, y, value, when, day?, the value in full words?] in the svg's own units (data-ix);
  // chartTouch() in ui.js shows the one under the finger. Periods, Open Page and Ask About This: render() below; taps: js/coach.js
  const ixA = P => ` data-ix="${E(JSON.stringify(P))}"`, ixL = (y1, y2) => `<g class="scrub" style="opacity:0"><line class="sl" y1="${y1}" y2="${y2}"/><circle class="sd gwd" r="5"/></g>`;
  const ixBox = svg => `<div class="sbmchartw gwix">${svg}<div class="sbmtip" aria-hidden="true"></div></div>`, r1s = v => +v.toFixed(1);
  const thin = (a, n, keep) => { const N = Math.max(1, Math.ceil(a.length / n)); return a.filter((x, i) => i % N === 0 || i === a.length - 1 || (keep && keep(x))); };
  // columns, one per day, in the graph window (css .gwin): the target is a dashed level across each bar's place (targets differ on gym and rest
  // days; equal ones join into one line); today's column is solid, the rest calmer
  // more than 8 columns: thin ones, only the last number and three dates are written (touch one for the rest). unit: words after the touched value
  function cols(items, label, txt, unit){
    const many = items.length > 8, f1 = v => txt ? txt(v) : F(Math.round(v)), n = items.length, VW = 320, H = 158, base = 126, top = 28, sd = 10, slot = (VW - 2 * sd) / n, bw = Math.min(22, slot * (many ? .66 : .5)), at = many ? new Set([0, Math.round((n - 1) / 2), n - 1]) : null, max = Math.max(1, ...items.map(i => Math.max(i.v, i.target || 0)));
    const y = v => base - (base - top) * Math.min(v, max) / max, X = k => sd + slot * k, B = items.map((it, k) => ({ it, cx: X(k) + slot / 2, vy: Math.min(base - 2, y(it.v)) }));
    const P = B.map(({ it, cx, vy }) => [r1s(cx), r1s(vy), f1(it.v) + (unit ? ' ' + unit : '') + (it.target ? ' ' + T_('chOfN', { n: f1(it.target) }) : ''), it.lbl, it.d || '']);
    return ixBox(`<svg class="ccv gwin" data-gf viewBox="0 0 ${VW} ${H}" role="img" aria-label="${E(label)}"${ixA(P)}>`
      + B.map(({ it, cx, vy }) => `<rect class="bar gf-bar${it.today ? ' on' : ''}" x="${(cx - bw / 2).toFixed(1)}" y="${vy.toFixed(1)}" width="${bw.toFixed(1)}" height="${(base - vy).toFixed(1)}" rx="${Math.min(6, bw / 2)}"/>`).join('')
      + items.map((it, k) => it.target ? `<line class="tgt" x1="${X(k).toFixed(1)}" x2="${X(k + 1).toFixed(1)}" y1="${y(it.target).toFixed(1)}" y2="${y(it.target).toFixed(1)}"/>` : '').join('')
      + B.map(({ it, cx, vy }, k) => `<text class="vt gf-n${it.today ? ' on' : ''}" x="${cx.toFixed(1)}" y="${(vy - 7).toFixed(1)}" text-anchor="${many && k === n - 1 ? 'end' : 'middle'}">${many && k < n - 1 ? '' : E(f1(it.v))}</text>${at && !at.has(k) ? '' : `<text class="xl${it.today ? ' on' : ''}" x="${(at ? (k === 0 ? sd : k === n - 1 ? VW - sd : cx) : cx).toFixed(1)}" y="${H - 12}" text-anchor="${at && k === 0 ? 'start' : at && k === n - 1 ? 'end' : 'middle'}">${E(it.lbl)}</text>`}`).join('') + ixL(14, base) + `</svg>`);
  }
  // a smooth line with its colour under it in the graph window; the last point is an open dot (no glow, owner 22 Dec), an optional best point a ring
  function area(pts, label, o){   // o.f(v) = a touched point's value in words
    o = o || {}; const fv = o.f || (v => F(R1(v))); if(pts.length < 2) return '';
    const VW = 320, H = o.h || 158, L = 16, R = o.r == null ? 56 : 16, T = o.noX ? 14 : 18, B = o.noX ? 14 : 30, vs = pts.map(p => p.v).concat(o.target != null ? [o.target] : []); let lo = Math.min(...vs), hi = Math.max(...vs); if(hi - lo < 1e-6){ lo -= 1; hi += 1; }
    const x = i => L + (VW - L - R) * i / (pts.length - 1), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), P = pts.map((p, i) => [x(i), y(p.v)]), id = uq();
    let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`; for(let i = 1; i < P.length; i++){ const [x0, y0] = P[i - 1], [x1, y1] = P[i], m = (x1 - x0) / 2; d += ` C${(x0 + m).toFixed(1)},${y0.toFixed(1)} ${(x1 - m).toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`; }
    const last = P[P.length - 1], ticks = R > 20 ? [hi, lo].map((v, i) => `<line class="gwl${i ? ' b' : ''}" x1="${L}" x2="${VW - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="xl" x="${VW - 10}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${E(F(Math.round(v * 10) / 10))}</text>`).join('') : '';
    const best = o.best != null && P[o.best] && o.best !== P.length - 1 ? `<circle class="ring gf-late" cx="${P[o.best][0].toFixed(1)}" cy="${P[o.best][1].toFixed(1)}" r="4"/>` : '';
    const xl = o.noX ? '' : [0, pts.length - 1].map(i => `<text class="xl" x="${x(i).toFixed(1)}" y="${H - 11}" text-anchor="${i ? 'end' : 'start'}">${E(pts[i].lbl)}</text>`).join('');
    return ixBox(`<svg class="ccv gwin" data-gf viewBox="0 0 ${VW} ${H}" role="img" aria-label="${E(label)}"${ixA(pts.map((p, i) => [r1s(P[i][0]), r1s(P[i][1]), fv(p.v), p.lbl || '', p.d || '']))}><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="g0"/><stop offset="1" class="g1"/></linearGradient></defs>${ticks}${o.target != null ? `<line class="tg" x1="${L}" x2="${VW - R}" y1="${y(o.target).toFixed(1)}" y2="${y(o.target).toFixed(1)}"/>` : ''}`
      + `<g class="gf-s"><path class="gf-a" d="${d} L${last[0].toFixed(1)},${H - B} L${P[0][0].toFixed(1)},${H - B} Z" fill="url(#${id})"/><g class="gf-r"><path class="ln soft" d="${d}"/><path class="ln gf-l" d="${d}"/></g><circle class="gwd gf-tip" cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="4.6"/></g>${best}${xl}${ixL(T - 6, H - B)}</svg>`);
  }
  // two series on one time axis (dates); each line carries its own name at its end, so there is no legend to match up
  function line2(ser, names, label){
    const all = ser.flat(), ds = [...new Set(all.map(p => p.d))].sort(), vs = all.map(p => p.v); let lo = Math.min(...vs), hi = Math.max(...vs); if(hi - lo < 1e-6){ lo -= 1; hi += 1; } const pad = (hi - lo) * .12; lo -= pad; hi += pad;
    const VW = 320, H = 166, L = 16, R = 98, T = 18, B = 30, x = d => L + (VW - L - R) * (ds.length > 1 ? ds.indexOf(d) / (ds.length - 1) : .5), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), CL = ['s0', 's1'];
    // the whole name, on as many lines as it needs (never cut), its value under it; the two blocks never touch or leave the picture
    const LN = names.map(n => String(n).split(/\s+/).reduce((a, w) => { const l = a[a.length - 1]; if(l && (l + ' ' + w).length <= 13) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, [])), bh = LN.map(l => l.length * 13 + 13), tops = ser.map((s, k) => y(s[s.length - 1].v) - bh[k] / 2);
    { const a = tops[0] + bh[0] / 2 <= tops[1] + bh[1] / 2 ? 0 : 1, b = 1 - a, over = tops[a] + bh[a] + 6 - tops[b]; if(over > 0){ tops[a] -= over / 2; tops[b] += over / 2; }
      tops[a] = Math.max(6, tops[a]); tops[b] = Math.min(H - 8 - bh[b], Math.max(tops[b], tops[a] + bh[a] + 6)); tops[a] = Math.max(6, Math.min(tops[a], tops[b] - 6 - bh[a])); }
    const paths = ser.map((s, k) => `<g class="gf-s"><g class="gf-r"><path class="ln gf-l ${CL[k]}" d="${s.map((p, i) => `${i ? 'L' : 'M'}${x(p.d).toFixed(1)},${y(p.v).toFixed(1)}`).join('')}"/></g><circle class="gwd gf-tip ${CL[k]}" cx="${x(s[s.length - 1].d).toFixed(1)}" cy="${y(s[s.length - 1].v).toFixed(1)}" r="4.6"/></g>`
      + `<text class="nm ${CL[k]}">${LN[k].map((l, i) => `<tspan x="${VW - R + 10}" y="${(tops[k] + 11 + 13 * i).toFixed(1)}">${E(l)} </tspan>`).join('')}</text><text class="xl" x="${VW - R + 10}" y="${(tops[k] + 11 + 13 * LN[k].length).toFixed(1)}">${E(F(s[s.length - 1].v))} kg</text>`).join('');
    const xl = [ds[0], ds[ds.length - 1]].map((d, i) => `<text class="xl" x="${x(d).toFixed(1)}" y="${H - 11}" text-anchor="${i ? 'end' : 'start'}">${E(short(d))}</text>`).join('');
    const near = (s, d) => { let v = null; s.forEach(p => { if(p.d <= d) v = p; }); return v; }, P = ds.map(d => { const a = ser.map(s => near(s, d)), one = a[0] && a[0].d === d ? a[0] : a[1];
      return [r1s(x(d)), r1s(y(one.v)), a.map(p => p ? F(p.v) : '–').join(' · ') + ' kg', short(d), d, a.map((p, k) => p ? `${names[k]} ${F(p.v)} kg` : '').filter(Boolean).join(', ')]; });
    return ixBox(`<svg class="ccv gwin" data-gf viewBox="0 0 ${VW} ${H}" role="img" aria-label="${E(label)}"${ixA(P)}>${[hi - pad, (lo + hi) / 2, lo + pad].map((v, i) => `<line class="gwl${i === 2 ? ' b' : ''}" x1="${L}" x2="${VW - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`).join('')}${paths}${xl}${ixL(T - 6, H - B)}</svg>`);
  }
  // a progress row: name, value / of, a thin track; tone = the fill colour class (p / c / f / acc / pos)
  const prow = (lbl, v, of, unit, tone, note) => { const pc = of > 0 ? Math.max(0, Math.min(100, Math.round(v / of * 100))) : 0;
    return `<li><div class="ccpr"><span><i class="${tone}" aria-hidden="true"></i>${E(lbl)}</span><b>${E(F(Math.round(v)))}<small> / ${E(F(Math.round(of)) + unit)}</small></b></div><i class="ccbar ${tone.replace('t-', 'b-')}" role="progressbar" aria-label="${E(lbl)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}"><i style="width:${pc}%"></i></i>${note ? `<small class="ccnote">${E(note)}</small>` : ''}</li>`; };
  // a ring with the percent in the middle and the real numbers under it
  function ring(pc, tone, lbl, val){ const R = 30, C = 2 * Math.PI * R, d = C * Math.max(0, Math.min(1, pc / 100));
    return `<div class="ccring"><svg viewBox="0 0 76 76" width="76" height="76" role="img" aria-label="${E(lbl)} ${pc}%"><circle class="trk" cx="38" cy="38" r="${R}"/><circle class="arc ${tone}" cx="38" cy="38" r="${R}" stroke-dasharray="${Math.max(.1, d).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 38 38)"/><text x="38" y="43" text-anchor="middle">${pc}%</text></svg><b>${E(lbl)}</b><small>${E(val)}</small></div>`; }
  // horizontal bars [{ lbl, v }] on one scale; band [lo, hi] (a good range) drawn ON the same track, with a small scale under it
  function hbars(items, label, band){
    const max = Math.max(1, band ? band[1] * 1.2 : 0, ...items.map(i => i.v)), pc = v => (v / max * 100).toFixed(1);
    const bandEl = band ? `<i class="ccband" style="left:${pc(band[0])}%;width:${(band[1] - band[0]) / max * 100}%" aria-hidden="true"></i>` : '';
    return `<ul class="cchb" aria-label="${E(label)}">${items.map(it => `<li${band && it.v >= band[0] && it.v <= band[1] ? ' class="in"' : ''}><span>${E(it.lbl)}</span><i class="cctr">${bandEl}<i style="width:${pc(it.v)}%"></i></i><b>${E(F(Math.round(it.v)))}</b></li>`).join('')}`
      + (band ? `<li class="ccax" aria-hidden="true"><span></span><i class="cctr"><small style="left:0">0</small><small style="left:${pc(band[0])}%">${band[0]}</small><small style="left:${pc(band[1])}%">${band[1]}</small></i><b></b></li>` : '') + `</ul>`;
  }
  // a donut with rounded ends and gaps; the legend has a small bar per row, so the split reads without the ring
  function donut(items, label, mid, sub2){
    const tot = items.reduce((a, x) => a + x.v, 0); if(!(tot > 0)) return ''; const on = items.filter(x => x.v > 0);
    const R = 48, C = 2 * Math.PI * R, gap = on.length > 1 ? 13 : 0; let off = 0;
    const arcs = on.map(x => { const len = C * x.v / tot, d = Math.max(.5, len - gap);
      const a = `<circle class="arc ${x.tone}" cx="60" cy="60" r="${R}" stroke-dasharray="${d.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off - gap / 2).toFixed(1)}"/>`; off += len; return a; }).join('');
    const leg = on.map(x => { const p = Math.round(x.v / tot * 100); return `<li><div class="ccpr"><span><i class="${x.tone}" aria-hidden="true"></i>${E(x.lbl)}</span><b>${E(x.txt || F(Math.round(x.v)))}<small> ${p}%</small></b></div><i class="ccbar thin ${x.tone.replace('t-', 'b-')}" aria-hidden="true"><i style="width:${p}%"></i></i></li>`; }).join('');
    return `<div class="ccpie"><svg viewBox="0 0 120 120" role="img" aria-label="${E(label)}"><g transform="rotate(-90 60 60)"><circle class="trk" cx="60" cy="60" r="${R}"/>${arcs}</g>`
      + `<text x="60" y="61" text-anchor="middle" class="pmid">${E(mid || '')}</text><text x="60" y="78" text-anchor="middle" class="psub">${E(sub2 || '')}</text></svg><ul class="ccgoal">${leg}</ul></div>`;
  }
  // one long split bar + a ranked list (easier to read than a ring with many slices)
  function split(items, label){ const tot = items.reduce((a, x) => a + x.v, 0); if(!(tot > 0)) return '';
    return `<div class="ccsplit" role="img" aria-label="${E(label)}">${items.map(x => `<i class="${x.tone}" style="flex:${x.v.toFixed(1)}"></i>`).join('')}</div><ul class="ccrank">${items.map(x => `<li><i class="${x.tone}" aria-hidden="true"></i><span>${E(x.lbl)}</span><b>${E(x.txt)}</b><small>${Math.round(x.v / tot * 100)}%</small></li>`).join('')}</ul>`; }
  // a small table row: name, this, that, a change chip
  const trow = (lbl, a, b, chipHtml) => `<tr><th scope="row">${E(lbl)}</th><td class="on">${a}</td><td>${b}</td><td>${chipHtml || ''}</td></tr>`;
  const dots = n => `<span class="ccdots" aria-hidden="true">${Array.from({ length: Math.min(n, 8) }, () => '<i></i>').join('')}</span>`;
  // the day(s) the food pies read: days=1 (default) today, else the last N days that have a log
  function foodDays(a){ if(typeof dayLog === 'undefined') return []; const n = Math.max(1, Math.min(28, +(a && a.days) || 1)), out = [];
    for(let i = 0; i < 60 && out.length < n; i++){ const d = back(i); if((dayLog[d] || []).length) out.push(d); else if(n === 1) break; } return out; }
  // what Coach calls a muscle group → the RECOVERY+ groups (chest, shoulders, back, arms, core, quads, hamstrings, glutes, adductors, calves)
  const GW = { legs: ['quads', 'hamstrings', 'glutes', 'calves'], leg: ['quads', 'hamstrings', 'glutes', 'calves'], lower: ['quads', 'hamstrings', 'glutes', 'calves'], upper: ['chest', 'shoulders', 'back', 'arms'],
    pecs: ['chest'], delts: ['shoulders'], lats: ['back'], traps: ['back'], biceps: ['arms'], triceps: ['arms'], forearms: ['arms'], abs: ['core'], obliques: ['core'], butt: ['glutes'], hams: ['hamstrings'], quad: ['quads'], calf: ['calves'], adductor: ['adductors'],
    'ποδια': ['quads', 'hamstrings', 'glutes', 'calves'], 'στηθος': ['chest'], 'ωμοι': ['shoulders'], 'πλατη': ['back'], 'χερια': ['arms'], 'κοιλιακοι': ['core'], 'γλουτοι': ['glutes'], 'γαμπες': ['calves'] };
  const G10 = ['chest', 'shoulders', 'back', 'arms', 'core', 'quads', 'hamstrings', 'glutes', 'adductors', 'calves'];
  const groupsOf = q => [...new Set(String(q || '').split(/[,;/&+]|\band\b|\bκαι\b/).map(nm).filter(Boolean).flatMap(w => G10.includes(w) ? [w] : G10.includes(w + 's') ? [w + 's'] : GW[w] || GW[w.replace(/s$/, '')] || []))];
  const exPick = a => { const x = a && a.exercise ? exOf(a.exercise) : null; return x && x.mu ? x : null; };
  const btns = id => `<div class="ccacts ccx"><button type="button" class="ccbtn pill" data-cxinfo="${E(id)}">${E(T_('coachExInfo'))}</button><button type="button" class="ccbtn pill pri" data-cxdemo="${E(id)}">${E(T_('coachWatchForm'))}</button></div>`;
  // info + progress, the two windows of one exercise (owner, 1 Jan 2027)
  const btnsP = id => `<div class="ccacts ccx"><button type="button" class="ccbtn pill" data-cxinfo="${E(id)}">${E(T_('coachExInfo'))}</button><button type="button" class="ccbtn pill pri" data-cxprog="${E(id)}">${E(T_('coachExProg'))}</button></div>`;
  // rows that open something: [{ lbl, sub, v (text on the right), dir, w (0-100: a thin bar) , attr }]
  const chev = typeof svgIcon === 'function' ? () => svgIcon('chevR', 14, 2.4) : () => '';
  const links = rows => `<ul class="ccrec ccrows cclinks">${rows.map(r => `<li><button type="button" class="cclink" ${r.attr}><span><em>${E(r.lbl)}</em>${r.sub ? `<small>${E(r.sub)}</small>` : ''}</span>${r.w != null ? `<i class="ccbar thin ${r.dir < 0 ? 'b-warn' : 'b-pos'}" aria-hidden="true"><i style="width:${Math.max(3, r.w).toFixed(0)}%"></i></i>` : ''}<b>${r.html || E(r.v || '')}</b>${chev()}</button></li>`).join('')}</ul>`;
  const pct = p => typeof sbmPct === 'function' ? sbmPct(p) : dlt(p) + '%', dir = p => p >= 1 ? 1 : p <= -1 ? -1 : 0, pchip = p => chip(pct(p), dir(p) > 0 ? 'pos' : dir(p) < 0 ? 'warn' : 'mute', dir(p));
  const since = from => from ? T_('sbmFrom', { d: short(dk(new Date(from))) }) : T_('chSinceAll'), lblAt = iso => short(dk(new Date(iso)));
  const over = () => { try{ return typeof sbmOverview === 'function' ? sbmOverview() : null; }catch(e){ return null; } };
  const musRows = L => { const mx = Math.max(1, ...L.map(r => Math.abs(r.pct))); return links(L.map(r => ({ lbl: r.name, w: Math.abs(r.pct) / mx * 100, dir: r.pct, html: pchip(r.pct), attr: `data-cxmus="${E(r.key)}"` }))); };
  // the muscle rows of the Progress page a word means ("biceps", "legs", "πλάτη") → ['biceps'] …
  function musKeys(q, heads){ let hs = heads || []; try{ if(!heads) hs = GymIntel.muscles(q); }catch(e){}
    const w = nm(q), ks = hs.map(h => typeof ghKey === 'function' ? ghKey(h) : null).filter(Boolean); if(!ks.length && typeof sbmMuscles === 'function') sbmMuscles().forEach(m => { if(m.key === w || m.key === w + 's') ks.push(m.key); });
    if(!ks.length) w.split(/[^\p{L}]+/u).forEach(x => { if(/^(arms?|χερια)$/.test(x)) ks.push('biceps', 'triceps', 'forearms'); else if(/^(legs?|lower|ποδια)$/.test(x)) ks.push('quads', 'hamstrings', 'glutes', 'calves'); });   // whole areas, not in GymIntel.muscles()
    return [...new Set(ks)]; }
  // each main lift's estimated max now against 4 weeks of training earlier (the 28 days up to the last workout), most trained first
  function liftRows(all){ if(typeof exHistory !== 'function' || typeof sessions === 'undefined') return []; const n = {}; let last = ''; sessions.forEach(s => { const d = s && (s.date || String(s.start || '').slice(0, 10)); if(d > last) last = d; (s.exercises || []).forEach(e => { if(lifted(e)) n[e.exId] = (n[e.exId] || 0) + 1; }); });
    if(!last) return []; const f = new Date(last + 'T12:00:00'); f.setDate(f.getDate() - 28); const from = dk(f);
    return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, all ? undefined : 8).map(([id]) => { const h = exHistory(id).filter(x => +x.e1 > 0); if(h.length < 2) return null;
      const old = h.filter(x => String(x.start || x.date).slice(0, 10) <= from).pop() || h[0], now = h[h.length - 1]; return old === now ? null : { id, n: typeof exName === 'function' ? exName(id) : id, v: R1(+now.e1), ch: R1(+now.e1 - +old.e1) }; }).filter(Boolean).slice(0, all ? undefined : 5); }
  const topLifts = n => { const c = {}; (typeof sessions !== 'undefined' ? sessions : []).filter(s => s && s.date >= back(120)).forEach(s => (s.exercises || []).forEach(e => { if(lifted(e)) c[e.exId] = (c[e.exId] || 0) + 1; })); return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => id); };
  // the main lifts that have a rank (this season's, else last season's while it waits for the first set of the new one)
  function rankRows(all){ if(typeof tierFor !== 'function') return []; return topLifts(all ? undefined : 14).map(id => { let tf = null; try{ tf = tierFor(id, undefined, true); }catch(e){} return tf && (tf.label || (tf.rerank && tf.lastLabel)) ? { id, n: typeof exName === 'function' ? exName(id) : id, tf } : null; }).filter(Boolean).slice(0, all ? undefined : 6); }
  // the last n nights with hours, oldest first: [{ d, h }] (the one source RECOVERY+ reads; two pieces of one night are added up)
  function nights(n, all){ let R = []; try{ R = typeof athleteSleepRecords === 'function' ? athleteSleepRecords() || [] : []; }catch(e){} const by = {}; R.forEach(r => { if(!r || (r.kind && r.kind !== 'asleep')) return; const d = r.day || dk(new Date(r.end)); by[d] = (by[d] || 0) + (r.end - r.start) / 36e5; });
    return Object.keys(by).filter(d => d > back(all ? n : 21) && by[d] >= 2 && by[d] <= 16).sort().slice(-n).map(d => ({ d, h: R1(by[d]) })); }
  // the last break of 12+ days between two workouts (in the last 4 months), and each lift's estimated max before it and since → { gap, n, back, rows } | null
  function backFrom(all){ if(typeof exHistory !== 'function' || typeof sessions === 'undefined') return null; const ds = [...new Set(sessions.map(s => s && s.date).filter(Boolean))].sort(); let i = ds.length - 1;
    const gap = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); while(i > 0 && gap(ds[i - 1], ds[i]) < 12) i--; if(i < 1 || ds[i] < back(120)) return null;
    const from = ds[i], day = h => String(h.start || h.date).slice(0, 10), lo = new Date(ds[i - 1] + 'T12:00:00'); lo.setDate(lo.getDate() - 42); const old = dk(lo);
    const rows = [...new Set(sessions.filter(s => s && s.date >= from).flatMap(s => (s.exercises || []).filter(lifted).map(e => e.exId)))].map(id => { const H = exHistory(id).filter(h => +h.e1 > 0), A = H.filter(h => day(h) < from && day(h) >= old), B = H.filter(h => day(h) >= from); if(!A.length || !B.length) return null;
      const was = R1(Math.max(...A.map(h => +h.e1))), now = R1(Math.max(...B.map(h => +h.e1))); return { id, n: typeof exName === 'function' ? exName(id) : id, was, now, p: Math.round(now / was * 100), c: A.length }; }).filter(Boolean).sort((a, b) => b.c - a.c).slice(0, all ? undefined : 6);
    return rows.length ? { gap: gap(ds[i - 1], ds[i]), n: ds.length - i, back: from, rows } : null; }
  // a period in days (0 / nothing = all of it): the points in it, or all when fewer than 2 are
  const within = (pts, a) => { const d = a && a.days != null ? +a.days : pts.length > 30 ? 180 : 0; if(!d) return pts; const fr = back(d), l = pts.filter(p => p.d >= fr); return l.length < 2 ? pts : l; };
  const weeksOf = a => Math.max(6, Math.min(26, Math.round((+(a && a.days) || 42) / 7)));
  // the same numbers for another period than the Progress page's own (nothing is saved)
  const inPer = (a, f) => a && a.days != null && typeof sbmAs === 'function' ? sbmAs(sbmNear(+a.days), f) : f();
  // days → one column a week (their average), oldest first
  function byWeek(items){ const g = []; items.forEach(x => { const k = Math.floor((new Date(back(0) + 'T12:00:00') - new Date(x.d + 'T12:00:00')) / 864e5 / 7 + .01), l = g[g.length - 1]; if(l && l.k === k) l.xs.push(x); else g.push({ k, xs: [x] }); });
    const m = (xs, f) => { const l = xs.map(x => x[f]).filter(v => v != null); return l.length ? l.reduce((s, v) => s + v, 0) / l.length : null; }; return g.map(w => ({ lbl: w.k ? T_('chWkOf', { d: short(back(w.k * 7 + 6)) }) : T_('chNowWk'), v: m(w.xs, 'v'), target: m(w.xs, 'target') })); }
  const exOf = q => { try{ if(typeof exByName === 'function'){ const x = exByName(q); if(x) return x; } }catch(e){} return null; };

  // a common weekly range of hard sets per muscle group for growth, by training level (AthleteState.setBand: beginners grow on less); shown as a
  // faint band, never as a rule
  const setBandNow = () => { try{ return AthleteState.setBand(AthleteProfile.experienceLevel().level); }catch(e){ return [10, 20]; } };
  const K = {
    weight(a){ if(typeof weightChart !== 'function' || typeof weights === 'undefined' || Object.keys(weights).filter(d => +weights[d] > 0).length < 2) return null; return { title: T_('chWeight'), html: weightChart(uq(), +(a && a.days) || 0) }; },
    kcal(a){ return dayBars(a, 'kcal', 'k', T_('chKcal'), ' kcal'); },
    protein(a){ return dayBars(a, 'p', 'p', T_('chProtein'), ' g'); },
macros(){ if(typeof dayTotals !== 'function' || typeof todayKey !== 'function') return null; const d = todayKey(), x = dayTotals(d), tg = typeof targetFor === 'function' ? targetFor(d) : null;
      if(!x.kcal) return null; const row = (l, v, of, tone) => of ? prow(l, v, of, ' g', tone, of - v >= 0 ? T_('chToGo', { n: F(Math.round(of - v)) + ' g' }) : T_('chOverBy', { n: F(Math.round(v - of)) + ' g' })) : '';
      return { title: T_('chMacros'), html: hdr(F(Math.round(x.kcal)), 'kcal', tg && tg.k ? chip(T_('chOfN', { n: F(Math.round(tg.k)) + ' kcal' }), 'mute') : '') + `<ul class="ccgoal">${row(T_('chP'), x.p, tg && tg.p, 't-p') + row(T_('chC'), x.c, tg && tg.c, 't-c') + row(T_('chF'), x.f, tg && tg.f, 't-f')}</ul>` }; },
strength(a){
      // no exercise named: a general question, so the whole body (owner, 1 Jan 2027), then the main lifts, and only then the lift trained most often
      if(!(a && a.exercise)){ const o = K.progress() || K.lifts(); if(o) return o; }
      if(!(a && a.exercise) && typeof sessions !== 'undefined' && typeof exById === 'function'){ const n = {}; sessions.forEach(s => (s.exercises || []).forEach(e => { if(lifted(e)) n[e.exId] = (n[e.exId] || 0) + 1; }));
        const top = Object.entries(n).sort((p, q2) => q2[1] - p[1])[0]; if(!top || top[1] < 2) return null; const xx = exById(top[0]); a = { ...(a || {}), exercise: (xx && xx.en) || top[0] }; }
      if(a && a.exercise && typeof exHistory === 'function' && typeof e1rm === 'function'){ const x = exOf(a.exercise); if(!x) return null;
        const all = exHistory(x.id).slice().sort((p, q2) => String(p.start).localeCompare(String(q2.start))).map(h => ({ d: String(h.start).slice(0, 10), lbl: short(String(h.start).slice(0, 10)), v: Math.max(0, ...h.sets.filter(s => typeof isMainSet !== 'function' || isMainSet(s)).map(s => e1rm(+s.w, +s.r, x.id))) })).filter(p => p.v > 0).map(p => ({ ...p, v: R1(p.v) })), pts = within(all, a);
        if(pts.length < 2) return null; const n = typeof exName === 'function' ? exName(x.id) : x.en, last = pts[pts.length - 1].v, ch = last - pts[0].v, bi = pts.reduce((b, p, i) => p.v > pts[b].v ? i : b, 0);
        return { title: T_('chStrength', { n }), html: hdr(F(last), T_('chKgMax'), (ch ? chip(T_('chSince', { n: dlt(ch) + ' kg', d: pts[0].lbl }), ch > 0 ? 'pos' : 'warn', ch > 0 ? 1 : -1) : '') + (bi === pts.length - 1 && ch > 0 ? chip(T_('chNewBest'), 'acc') : ''))
          + area(thin(pts, 60, p => p === pts[bi]), T_('chStrength', { n }), { best: thin(pts, 60, p => p === pts[bi]).indexOf(pts[bi]), f: v => F(v) + ' kg' }) + btnsP(x.id) }; }
      return null; },
    // progress: the whole body. Overall change, the line, then each muscle (best first, each opens its window)
    progress(a){ const o = inPer(a, over); if(!o) return null; const up = o.rows.filter(r => r.pct >= 1).length, top = o.rows.slice().sort((a, b) => b.sets - a.sets).slice(0, 7).sort((a, b) => b.pct - a.pct), N = Math.max(1, Math.ceil(o.pts.length / 40));
      const pts = o.pts.filter((p, i) => i % N === 0 || i === o.pts.length - 1).map(p => ({ d: dk(new Date(p.t)), lbl: lblAt(p.t), v: R1((p.v - 1) * 100) }));
      return { title: T_('chProgress'), html: hdr(pct(o.pct), T_('chProgressU'), chip(since(o.from), 'mute') + chip(T_('chUpOf', { a: up, b: o.rows.length }), up ? 'pos' : 'mute') + (o.recent != null ? chip(T_('chLast4', { n: pct(o.recent) }), dir(o.recent) > 0 ? 'pos' : dir(o.recent) < 0 ? 'warn' : 'mute', dir(o.recent)) : ''))
        + area(pts, T_('chProgress'), { f: pct }) + musRows(top) + `<div class="ccacts ccx"><button type="button" class="ccbtn pill pri" data-cxgo="gym-prog">${E(T_('coachOpenProg'))}</button></div>` }; },
    // muscleprogress: one muscle's strength and the exercises behind it ({muscle}); several muscles ("legs", "arms") = one row each
    muscleprogress(a){ return inPer(a, () => K.musprog(a)); },
    musprog(a){ const ks = musKeys(a && a.muscle); if(!ks.length || typeof sbmStat !== 'function') return null;
      const L = ks.map(k => { const m = sbmMuscles().find(x => x.key === k), st = m && sbmStat(m); return st ? { m, st, key: k, name: st.name, pct: st.pct } : null; }).filter(Boolean), ok = L.filter(x => x.pct !== undefined);
      if(ok.length > 1) return { title: T_('chMusProgN'), html: musRows(ok.sort((x, y) => y.pct - x.pct)) };
      const one = ok[0] || L[0]; if(!one) return null; const ex = sbmBreak(one.m).slice(0, 4); if(!ex.length) return null;
      const list = links(ex.map(x => ({ lbl: typeof exName === 'function' ? exName(x.id) : x.id, sub: (typeof sbmSetTxt === 'function' ? T_('chBestN', { n: sbmSetTxt(x.best) }) : '') + ' · ' + T_('sbmSetsN', { n: x.sets }), html: x.pct === undefined ? '' : pchip(x.pct), attr: `data-cxprog="${E(x.id)}"` })));
      if(one.pct === undefined) return { title: T_('chMusProg', { m: one.name }), html: list };
      const re = one.st.pts.filter(p => !p.now), N = Math.max(1, Math.ceil(re.length / 40)), pts = re.filter((p, i) => i % N === 0 || i === re.length - 1).map(p => ({ d: dk(new Date(p.t)), lbl: lblAt(p.t), v: R1((p.v / re[0].v - 1) * 100) }));
      return { title: T_('chMusProg', { m: one.name }), html: hdr(pct(one.pct), T_('chProgressU1'), chip(since(one.st.from), 'mute')) + area(pts, T_('chMusProg', { m: one.name }), { f: pct }) + list
        + `<div class="ccacts ccx"><button type="button" class="ccbtn pill pri" data-cxmus="${E(one.key)}">${E(T_('coachExProg'))}</button></div>` }; },
sets(){ let hs = null; try{ hs = AthleteState.get('training').hardSets7; }catch(e){} if(!hs || !hs.byGroup) return null; const SET_BAND = setBandNow();
      const items = Object.entries(hs.byGroup).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g, v]) => ({ lbl: typeof ML === 'function' ? ML(g) : g, v }));
      if(!items.length) return null; const tot = hs.total != null ? hs.total : items.reduce((s2, x) => s2 + x.v, 0), inR = items.filter(x => x.v >= SET_BAND[0] && x.v <= SET_BAND[1]).length;
      return { title: T_('chSets'), html: hdr(F(Math.round(tot)), T_('chSetsU'), chip(T_('chInRange', { a: inR, b: items.length }), inR === items.length ? 'pos' : 'mute')) + hbars(items, T_('chSets'), SET_BAND)
        + legend([['t-acc', T_('chYourSets')], ['t-band', T_('chBandN', { a: SET_BAND[0], b: SET_BAND[1] })]]) + `<p class="cchalf">${E(T_('chHalf'))}</p>` }; },
recovery(){ let s = null; try{ s = typeof RecoveryPlus !== 'undefined' ? RecoveryPlus.snapshot() : null; }catch(e){} if(!s || !s.groups) return null;
      // RECOVERY+ owns the state; this only names it: ready → Fresh, recovering → Recovering, needs_rest → Fatigued (unknown groups are left out)
      const ST = { ready: ['fresh', 'recFresh'], recovering: ['recovering', 'recRecovering'], needs_rest: ['fatigued', 'recFatigued'] }, ORD = ['fatigued', 'recovering', 'fresh'], TONE = { fatigued: 't-warn', recovering: 't-rec', fresh: 't-pos' };
      const rows = Object.entries(s.groups).map(([g, v]) => { const st = ST[v.detail] || (v.state === 'ready' ? ST.ready : v.state === 'recovering' ? ST.recovering : null); return st ? { g, k: st[0], l: T_(st[1]) } : null; }).filter(Boolean);
      if(!rows.length) return null; const by = k => rows.filter(r => r.k === k);
      return { title: T_('chRecovery'), html: `<div class="ccsplit" aria-hidden="true">${ORD.filter(k => by(k).length).map(k => `<i class="${TONE[k]}" style="flex:${by(k).length}"></i>`).join('')}</div>`
        + `<div class="ccrecg" aria-label="${E(T_('chRecovery'))}">${ORD.filter(k => by(k).length).map(k => `<div><p class="rs-${k}">${E(by(k)[0].l)} · ${by(k).length}</p><ul class="ccpills">${by(k).map(r => `<li><i class="${TONE[k]}" aria-hidden="true"></i>${E(typeof ML === 'function' ? ML(r.g) : r.g)}</li>`).join('')}</ul></div>`).join('')}</div>` }; },
    // the last finished workout, only from the saved session (nothing made up)
workout(){ if(typeof sessions === 'undefined' || !Array.isArray(sessions)) return null;
      const ses = sessions.filter(x => x && x.date && Array.isArray(x.exercises)).slice().sort((a, b) => String(b.start || b.date).localeCompare(String(a.start || a.date)))[0]; if(!ses) return null;
      const main = st => st.done && (typeof isMainSet !== 'function' || isMainSet(st)), sets = ses.exercises.reduce((a, x) => a + (x.sets || []).filter(main).length, 0);
      if(!sets) return null;
      const ex = ses.exercises.filter(x => (x.sets || []).some(main)).map(x => { const n = (x.sets || []).filter(main).length; return `<li><span>${E(typeof exName === 'function' ? exName(x.exId) : x.exId)}</span><b>${dots(n)}${n} ${E(T_('smSets'))}</b></li>`; }).join('');
      const nm = ses.name || T_('gymAny'), when = short(ses.date);
      return { title: T_('chWorkout', { n: nm }), html: `<div class="ccchips">${chip(when, 'mute')}</div><div class="statgrid"><div><b>${E(F(ses.mins || 0))}</b><small>${E(T_('smDur'))}</small></div><div><b>${E((ses.vol || 0).toLocaleString())}</b><small>${E(T_('smVol'))}</small></div><div><b>${sets}</b><small>${E(T_('smSets'))}</small></div></div><ul class="ccrec ccrows">${ex}</ul>` }; },
    // RECOVERY+ in pieces (owner: never the whole map): only the muscle groups Coach is talking about ("muscle": "legs" / "chest, shoulders" …),
    // each cut from the same artwork in its own state colour (your soreness ratings already count). None named: the groups that are not fresh.
    body(a){ if(typeof RecoveryPlus === 'undefined' || typeof recoveryAnatomySVG !== 'function' || typeof raCropFor !== 'function') return null; let r = null; try{ r = RecoveryPlus.compute(); }catch(e){ return null; }
      if(!r || !r.tr || !r.tr.groups) return null; const G = r.tr.groups, ST = { ready: ['fresh', 'recFresh'], recovering: ['recovering', 'recRecovering'], needs_rest: ['fatigued', 'recFatigued'] };
      let gs = groupsOf(a && a.muscle).filter(g => G[g] && G[g].state !== 'unknown');
      if(!gs.length) gs = Object.keys(G).filter(g => G[g].state === 'recovering' || G[g].state === 'needs_rest').sort((p, q2) => (G[q2].hours || 0) - (G[p].hours || 0));
      if(!gs.length) return Object.values(G).some(v => v.state !== 'unknown') ? { title: T_('chRecovery'), html: `<p class="hint">${E(T_('chAllReady'))}</p>` } : null;
      const sex = typeof recSex === 'function' ? recSex() : 'm', uq = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      const tile = g => { const v = G[g], hs = v.heads.length ? v.heads : v.all, c = raCropFor(sex, hs); if(!c) return '';
        const cols = {}; hs.forEach(h => { const x = r.tr.heads[h]; if(x && x.state !== 'unknown') cols[h] = typeof recDim === 'function' ? recDim(recColor(x.hours), x.hours) : recColor(x.hours); });
        const st = ST[v.state] || ST.recovering;
        return `<div class="ccbt"><div class="ccbtf">${recoveryAnatomySVG({ sex, view: c.fig === 'f' ? 'front' : 'back', colorsByHead: cols, only: hs, crop: c.box, idPrefix: 'cb' + g + uq })}</div><b>${E(typeof ML === 'function' ? ML(g) : g)}</b><small class="rs-${st[0]}">${E(T_(st[1]))}</small></div>`; };
      const html = gs.slice(0, 6).map(tile).join(''); if(!html) return null;
      return { title: T_('chBody'), html: `<div class="ccbody${gs.length === 1 ? ' one' : ''}">${html}</div>` }; },
    // which muscles an exercise works: the exercise picture + the main ones
    muscles(a){ const x = exPick(a); if(!x || typeof raExerciseSVG !== 'function') return null; const n = typeof exName === 'function' ? exName(x.id) : x.en;
      const top = Object.entries(x.mu).filter(([h]) => typeof HEADS === 'undefined' || HEADS[h]).sort((p, q2) => q2[1] - p[1]).slice(0, 4);
      return { title: T_('chMuscles', { n }), html: `<div class="ccfig">${raExerciseSVG(x.mu, { sex: typeof recSex === 'function' ? recSex() : 'm', colours: typeof HEAD_COL !== 'undefined' ? HEAD_COL : null, idPrefix: 'cm' + String(x.id).replace(/\W/g, '') + Date.now().toString(36), maxWidth: 300 })}</div>`
        + `<ul class="ccrec">${top.map(([h, v], k) => `<li><span>${E(typeof ML === 'function' ? ML(h) : h)}</span><b>${E(k ? T_('chAlso') : T_('chMain'))}</b></li>`).join('')}</ul>${btns(x.id)}` }; },
    // how to do it: the app's own cues and common mistakes for the exercise
form(a){ const x = exPick(a); if(!x) return null; const L = typeof lang !== 'undefined' && lang === 'el' ? 1 : 0, n = typeof exName === 'function' ? exName(x.id) : x.en;
      const cues = (typeof CUES !== 'undefined' && CUES[x.p] || []).map(c => c[L]).concat(typeof SPECIFIC !== 'undefined' && SPECIFIC[x.id] ? [SPECIFIC[x.id][L]] : []), errs = (typeof MISTAKES !== 'undefined' && MISTAKES[x.p] || []).map(c => c[L]);
      if(!cues.length && !errs.length) return null; const ic = k => typeof svgIcon === 'function' ? svgIcon(k, 16, 2.2) : '';
      return { title: T_('chForm', { n }), html: (cues.length ? `<p class="cch pos">${E(T_('howTo'))}</p><ul class="ccic pos">${cues.slice(0, 5).map(c => `<li>${ic('check')}<span>${E(c)}</span></li>`).join('')}</ul>` : '')
        + (errs.length ? `<p class="cch warn">${E(T_('mistakesT'))}</p><ul class="ccic warn">${errs.slice(0, 4).map(c => `<li>${ic('x')}<span>${E(c)}</span></li>`).join('')}</ul>` : '') + btns(x.id) }; },
    // an attachment for a cable exercise, as a tile: the spinning model, then Main Muscle / Also Works as lists, colour-coded by muscle group
    // (the research table; never guessed)
    attachment(a){ const x = exPick(a); if(!x || typeof ATT_EX === 'undefined' || typeof attLabels !== 'function' || !ATT_EX[x.id]) return null;
      const keys = typeof ATTACH_KEYS !== 'undefined' ? ATTACH_KEYS : [], k = a.attachment && keys.includes(a.attachment) ? a.attachment : ATT_EX[x.id][0]; if(!k || k === 'none') return null;
      const L = attLabels(x.id, k), nm = typeof attName === 'function' ? attName(k) : k, n = typeof exName === 'function' ? exName(x.id) : x.en;
      const model = typeof ATT_MODELS !== 'undefined' && ATT_MODELS.includes(k) ? `<video class="attvid" src="attach/${k}.webm" poster="attach/${k}.png" autoplay loop muted playsinline aria-hidden="true"></video>` : `<span class="attspin">${attIcon(k, 72)}</span>`;
      const col = h => { const g = typeof HEADS !== 'undefined' && HEADS[h] ? HEADS[h][2] : null, c = g && typeof GROUPS !== 'undefined' && GROUPS[g] ? GROUPS[g][3] : null; return c ? (typeof gymInk === 'function' ? gymInk(c) : c) : 'var(--t-muted)'; };
      const li = h => `<li style="--mc:${col(h)}"><i aria-hidden="true"></i><span>${E(typeof ML === 'function' ? ML(h) : h)}</span></li>`;
      const fits = String(ATT_EX[x.id][1] || '').split(/\s+/).filter(Boolean).filter(z => z !== k && z !== 'none').slice(0, 4);
      return { title: T_('chAttach', { a: nm, n }), html: `<div class="ccatt"><div class="ccattm">${model}</div><div class="ccattl">`
        + (L.main ? `<p class="ccmh">${E(T_('attMain'))}</p><ul class="ccmus">${li(L.main)}</ul>` : '')
        + (L.also.length ? `<p class="ccmh">${E(T_('attAlso'))}</p><ul class="ccmus">${L.also.slice(0, 4).map(li).join('')}</ul>` : '') + `</div></div>`
        + (fits.length ? `<p class="hint">${E(T_('chAttFits', { x: fits.map(z => attName(z)).join(', ') }))}</p>` : '') }; },
    // the macro split of the calories (protein and carbs 4 kcal / g, fat 9), today or the last N logged days
macropie(a){ const ds = foodDays(a); if(!ds.length) return null; let p = 0, c = 0, f = 0; ds.forEach(d => (dayLog[d] || []).forEach(e => { p += +e.p || 0; c += +e.c || 0; f += +e.f || 0; }));
      const n = ds.length, kc = p * 4 + c * 4 + f * 9; if(!(kc > 0)) return null; const g = v => F(Math.round(v / n)) + ' g';
      const title = n > 1 ? T_('chMacroPieN', { n }) : T_('chMacroPie');
      return { title, html: donut([{ lbl: T_('chP'), v: p * 4, tone: 't-p', txt: g(p) }, { lbl: T_('chC'), v: c * 4, tone: 't-c', txt: g(c) }, { lbl: T_('chF'), v: f * 9, tone: 't-f', txt: g(f) }], title, F(Math.round(kc / n)), n > 1 ? T_('chKcalDay') : 'kcal') }; },
    // where the calories came from, by food (the 5 biggest + the rest)
foodpie(a){ const ds = foodDays(a); if(!ds.length) return null; const by = {};
      ds.forEach(d => (dayLog[d] || []).forEach(e => { const k = String(e.name || '?').trim(); by[k] = (by[k] || 0) + (+e.kcal || 0); }));
      const all = Object.entries(by).filter(([, v]) => v > 0).sort((p, q2) => q2[1] - p[1]); if(!all.length) return null;
      const PAL = ['t-acc', 't-p', 't-f', 't-pos', 't-x5', 't-mute'], top = all.slice(0, 5), rest = all.slice(5).reduce((s2, [, v]) => s2 + v, 0);
      const items = top.map(([l, v], k) => ({ lbl: l, v, tone: PAL[k], txt: F(Math.round(v)) + ' kcal' })).concat(rest > 0 ? [{ lbl: T_('chOther'), v: rest, tone: PAL[5], txt: F(Math.round(rest)) + ' kcal' }] : []);
      const title = ds.length > 1 ? T_('chFoodPieN', { n: ds.length }) : T_('chFoodPie'), tot = all.reduce((s2, [, v]) => s2 + v, 0);
      return { title, html: hdr(F(Math.round(tot)), 'kcal', '') + split(items, title) }; },    // ---- Coaches 3.0 A9: more pieces (owner, message 6). The AI picks the piece and what to show; every number below is read from the app ----
    // compare: two lifts' estimated 1RM over time on one chart (exercise + exercise2), each with its change since its first session
compare(a){ if(!(a && a.exercise && a.exercise2) || typeof exHistory !== 'function') return null; const xs = [exOf(a.exercise), exOf(a.exercise2)];
      if(!xs[0] || !xs[1] || xs[0].id === xs[1].id) return null;
      const ser = xs.map(x => exHistory(x.id).map(h => ({ d: String(h.start || h.date).slice(0, 10), v: Math.round((+h.e1 || 0) * 10) / 10 })).filter(p => p.v > 0)).map(s => within(s, a));
      if(ser.some(s => s.length < 2)) return null; const nmx = x => typeof exName === 'function' ? exName(x.id) : x.en;
      return { title: T_('chCompare'), html: line2(ser, xs.map(nmx), T_('chCompare')) + `<div class="cctiles">${ser.map((s, k) => { const ch = R1(s[s.length - 1].v - s[0].v);
        return `<div class="s${k}"><small>${E(nmx(xs[k]))}</small><b>${E(F(s[s.length - 1].v) + ' kg')}</b>${ch ? chip(dlt(ch) + ' kg', ch > 0 ? 'pos' : 'warn', ch > 0 ? 1 : -1) : ''}</div>`; }).join('')}</div>` }; },
    // weeks: the last 7 days next to the 7 before (daily average kcal and protein on logged days, workouts, main sets)
weeks(){ const wk = o => { const ds = []; for(let i = o; i < o + 7; i++) ds.push(back(i));
        const ok = typeof AthleteState !== 'undefined' && AthleteState.counts ? AthleteState.counts : () => true, fd = typeof dayLog === 'undefined' ? [] : ds.filter(d => (dayLog[d] || []).length && (d === back(0) || ok(d))), sum = k => fd.reduce((s, d) => s + dayLog[d].reduce((a, e) => a + (+e[k] || 0), 0), 0);
        const ss = typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions.filter(s => s && ds.includes(s.date)) : [], main = st => st.done && (typeof isMainSet !== 'function' || isMainSet(st));
        return { n: fd.length, k: fd.length ? sum('kcal') / fd.length : null, p: fd.length ? sum('p') / fd.length : null, w: ss.length, s: ss.reduce((a, s) => a + (s.exercises || []).reduce((b, x) => b + (x.sets || []).filter(main).length, 0), 0) }; };
      const A = wk(0), B = wk(7); if(!A.n && !B.n && !A.w && !B.w) return null;
      const v = (x, u) => x == null ? '–' : E(F(Math.round(x)) + u);
      const ch = (a, b, neutral) => { if(a == null || b == null || !b) return ''; const pc = Math.round((a - b) / b * 100); if(!pc) return `<small class="ccsame">${E(T_('chSame'))}</small>`;
        return chip(Math.abs(pc) + '%', neutral ? 'mute' : pc > 0 ? 'pos' : 'warn', pc > 0 ? 1 : -1); };
      return { title: T_('chWeeks'), html: `<table class="cctab"><thead><tr><th></th><th scope="col">${E(T_('chThisWk'))}</th><th scope="col">${E(T_('chLastWk'))}</th><th></th></tr></thead><tbody>`
        + trow(T_('chKcalAvg'), v(A.k, ''), v(B.k, ''), ch(A.k, B.k, true)) + trow(T_('chProtAvg'), v(A.p, ' g'), v(B.p, ' g'), ch(A.p, B.p)) + trow(T_('chWorkouts'), v(A.w, ''), v(B.w, ''), ch(A.w, B.w)) + trow(T_('chMainSets'), v(A.s, ''), v(B.s, ''), ch(A.s, B.s))
        + `</tbody></table>` + (A.n < 7 || B.n < 7 ? `<p class="hint">${E(T_('chLoggedDays', { a: A.n, b: B.n }))}</p>` : '') }; },
    // goals: progress bars toward today's targets and this week's planned workouts
goals(){ const rows = [];
      if(typeof dayTotals === 'function' && typeof todayKey === 'function'){ const d = todayKey(), x = dayTotals(d); let tg = null; try{ tg = typeof targetFor === 'function' ? targetFor(d) : null; }catch(e){}
        if(tg && tg.k) rows.push({ lbl: T_('chKcal1'), v: x.kcal || 0, of: tg.k, u: '', tone: 't-acc' }); if(tg && tg.p) rows.push({ lbl: T_('chP'), v: x.p || 0, of: tg.p, u: ' g', tone: 't-p' }); }
      if(typeof gymPlan !== 'undefined' && gymPlan){ const pl = [0, 1, 2, 3, 4, 5, 6].filter(d => gymPlan[d] && gymPlan[d].tpl && gymPlan[d].tpl !== 'rest').length;
        if(pl && typeof sessions !== 'undefined' && Array.isArray(sessions)){ const t0 = new Date((typeof todayKey === 'function' ? todayKey() : dk(new Date())) + 'T12:00:00'), wd = (t0.getDay() + 6) % 7, ds = new Set(); for(let i = 0; i <= wd; i++) ds.add(back(i));
          rows.push({ lbl: T_('chWorkouts'), v: new Set(sessions.filter(s => s && ds.has(s.date)).map(s => s.date)).size, of: pl, u: '', tone: 't-pos' }); } }
      if(!rows.some(r => r.v > 0)) return null;
      return { title: T_('chGoals'), html: `<div class="ccrings">${rows.map(r => ring(Math.max(0, Math.round(r.v / r.of * 100)), r.tone, r.lbl, F(Math.round(r.v)) + ' / ' + F(Math.round(r.of)) + r.u)).join('')}</div>` }; },
    // history: an exercise's last sessions as a small table (date, best set, estimated 1RM)
history(a){ const x = a && a.exercise ? exOf(a.exercise) : null; if(!x || typeof exHistory !== 'function') return null;
      const hs = exHistory(x.id).slice(-5).reverse(); if(!hs.length) return null; const n = typeof exName === 'function' ? exName(x.id) : x.en, pts = hs.slice().reverse().map(h => ({ d: String(h.start || h.date).slice(0, 10), lbl: short(String(h.start || h.date).slice(0, 10)), v: R1(+h.e1 || 0) })).filter(p => p.v > 0);
      return { title: T_('chHistory', { n }), html: (hs[0].e1 ? hdr(F(R1(+hs[0].e1)), T_('chKgMax'), '') : '') + (pts.length > 1 ? area(pts, T_('chHistory', { n }), { h: 64, r: 10, noX: true, f: v => F(v) + ' kg' }) : '') + `<table class="cctab"><thead><tr><th scope="col">${E(T_('chDate'))}</th><th scope="col">${E(T_('chBest'))}</th><th scope="col">${E(T_('chE1'))}</th></tr></thead><tbody>`
        + hs.map((h, i) => `<tr${i ? '' : ' class="on"'}><td>${E(short(String(h.start || h.date).slice(0, 10)))}</td><td>${E(F(+h.top.w) + ' kg × ' + F(+h.top.r))}</td><td>${E(F(Math.round((+h.e1 || 0) * 10) / 10) + ' kg')}</td></tr>`).join('') + `</tbody></table>` + btnsP(x.id) }; },
    // exercises: up to three exercises side by side (picture, main muscle, Watch Form) — to compare options
    exercises(a){ const xs = [...new Map(String(a && a.list || '').split(/[|;]/).map(s => exPick({ exercise: s.trim() })).filter(Boolean).map(x => [x.id, x])).values()].slice(0, 3);
      if(xs.length < 2 || typeof raExerciseSVG !== 'function') return null; const uq = Date.now().toString(36);
      return { title: T_('chExercises'), html: `<div class="gcmgrid">${xs.map(x => { const n = typeof exName === 'function' ? exName(x.id) : x.en, top = Object.entries(x.mu).sort((p, q2) => q2[1] - p[1])[0];
        return `<div class="gcmt"><div class="gcmf">${raExerciseSVG(x.mu, { sex: typeof recSex === 'function' ? recSex() : 'm', colours: typeof HEAD_COL !== 'undefined' ? HEAD_COL : null, idPrefix: 'cx' + String(x.id).replace(/\W/g, '') + uq, maxWidth: 150 })}</div><b>${E(n)}</b>`
          + (top ? `<small>${E(typeof ML === 'function' ? ML(top[0]) : top[0])}</small>` : '') + `<div class="ccacts"><button type="button" class="ccbtn pill pri" data-cxdemo="${E(x.id)}">${E(T_('coachWatchForm'))}</button></div></div>`; }).join('')}</div>` }; },
    // steps: the coach's own words as numbered steps (form cues, a meal plan day); only words, never numbers from the records
steps(a){ const st = (Array.isArray(a && a.steps) ? a.steps : []).map(s => String(s || '').trim()).filter(Boolean).slice(0, 8); if(st.length < 2) return null;
      return { title: String(a.title || '').trim().slice(0, 60) || T_('chSteps'), html: `<ol class="ccsteps">${st.map((s, i) => `<li><b aria-hidden="true">${i + 1}</b><span>${E(s.slice(0, 160))}</span></li>`).join('')}</ol>` }; },
    // ---- owner, 9 Dec 2026: more charts from Athlete OS, RECOVERY+ and the Athlete Profile. Same rule: every number is read from the app ----
    // food: fibre per day against the fibre target
    fibre(a){ return typeof fibTarget === 'function' ? dayBars(a, 'fib', tg => fibTarget(tg), T_('chFibre'), ' g') : null; },
    // food: today's protein by meal (time of day), each against about 0.4 g per kg body weight per meal
    proteinmeals(){ if(typeof dayLog === 'undefined') return null; const l = dayLog[back(0)] || []; if(!l.length) return null;
      const SL = [[0, 11, 'chMBreak'], [11, 15, 'chMLunch'], [15, 18, 'chMSnack'], [18, 22, 'chMDinner'], [22, 24, 'chMLate']], hr = e => { const m = String(e.time || '').match(/^(\d{1,2})/); return m ? +m[1] : 12; };
      const bw = typeof targets !== 'undefined' && targets && +targets.bw > 30 ? +targets.bw : 0, per = bw ? Math.round(bw * .4) : 30;
      const items = SL.map(([a2, b2, k]) => ({ lbl: T_(k), v: l.filter(e => hr(e) >= a2 && hr(e) < b2).reduce((s, e) => s + (+e.p || 0), 0), target: per })).filter(x => x.v > 0);
      if(!items.length) return null; const hit = items.filter(x => x.v >= per * .9).length;
      return { title: T_('chProtMeals'), html: hdr(String(hit), T_('chMealsHit', { n: items.length, g: per }), chip(T_('chPerMeal', { g: per }), 'mute')) + cols(items, T_('chProtMeals'), null, 'g') + legend([['t-acc', T_('chEaten')], ['t-tgt', T_('chPerMealT')]]) }; },
    // food: the last 28 days as a calendar: protein target reached, logged but short, nothing logged
    consistency(){ if(typeof dayLog === 'undefined' || typeof targetFor !== 'function') return null; const ds = []; for(let i = 27; i >= 0; i--) ds.push(back(i));
      const st = d => { const l = dayLog[d] || []; if(!l.length) return 'none'; let tg = null; try{ tg = targetFor(d); }catch(e){} const p = l.reduce((s, e) => s + (+e.p || 0), 0); return tg && tg.p && p >= tg.p * .9 ? 'hit' : 'low'; };
      const S = ds.map(st); if(S.filter(x => x !== 'none').length < 3) return null; const hit = S.filter(x => x === 'hit').length, TONE = { hit: 't-pos', low: 't-acc', none: 't-trk' };
      return { title: T_('chConsist'), html: hdr(String(hit), T_('chConsistU'), chip(T_('chLoggedN', { n: S.filter(x => x !== 'none').length }), 'mute'))
        + `<div class="cccal" role="img" aria-label="${E(T_('chConsist'))}">${ds.map((d, i) => `<i class="${TONE[S[i]]}${i === 27 ? ' on' : ''}" title="${E(short(d))}"></i>`).join('')}</div>`
        + legend([['t-pos', T_('chHit')], ['t-acc', T_('chShort')], ['t-trk', T_('chNoLog')]]) }; },
    // Dec 2026: Carb and Protein Timing — the card of the window they are in now (or spec.window: pre / workout / post), the same card as Full Breakdown
    fuel(spec){ if(typeof Fuel === 'undefined') return null; const f = Fuel.plan(); if(!f.tg || !f.segs.length) return null;
      const w = String(spec && spec.window || '').toLowerCase(), k = { pre: 'pre', before: 'pre', workout: 'gym', during: 'gym', post: 'post', after: 'post' }[w];
      let i = k ? f.segs.findIndex(s => s.ic === k) : -1; if(i < 0){ const n = new Date(); i = Fuel.segAt(f, n.getHours() * 60 + n.getMinutes()); }
      return { title: T_('carbTimingT'), html: Fuel.cardHtml(f, i) }; },
    // food: sodium (keep under the guideline) and potassium (aim for it) today
    electrolytes(){ if(typeof dayTotals !== 'function' || typeof todayKey !== 'function') return null; const x = dayTotals(todayKey()); if(!x || !(x.na > 0 || x.k > 0)) return null;
      return { title: T_('chElectro'), html: `<ul class="ccgoal">${prow(T_('chSodium'), x.na || 0, 2300, ' mg', x.na > 2300 ? 't-warn' : 't-pos', x.na > 2300 ? T_('chOverLimit') : T_('chUnderLimit'))}${prow(T_('chPotassium'), x.k || 0, 3400, ' mg', 't-p', x.k >= 3400 ? T_('chAimMet') : T_('chToGo', { n: F(Math.round(3400 - x.k)) + ' mg' }))}</ul><p class="hint">${E(T_('chElectroHint'))}</p>` }; },
    // recovery: the last 21 days RECOVERY+ recorded, one square per day (ready, caution, rest)
    readiness(){ if(typeof AthleteRecHist === 'undefined') return null; const L = AthleteRecHist.list(21); if(L.length < 3) return null; const by = {}; L.forEach(r => { by[r.day] = r; });
      const ds = []; for(let i = 20; i >= 0; i--) ds.push(back(i)); const K2 = o => o === 'ready' || o === 'proceed' ? 'ok' : o === 'caution' ? 'mid' : o === 'rest' ? 'bad' : 'unk', TONE = { ok: 't-pos', mid: 't-rec', bad: 't-warn', unk: 't-trk' };
      const ks = ds.map(d => by[d] ? K2(by[d].overall) : 'unk'), ok = ks.filter(k => k === 'ok').length, known = ks.filter(k => k !== 'unk').length; if(!known) return null;
      return { title: T_('chReady'), html: hdr(String(ok), T_('chReadyU', { n: known }), '') + `<div class="cccal w21" role="img" aria-label="${E(T_('chReady'))}">${ds.map((d, i) => `<i class="${TONE[ks[i]]}${i === 20 ? ' on' : ''}" title="${E(short(d))}"></i>`).join('')}</div>`
        + legend([['t-pos', T_('recFresh')], ['t-rec', T_('chCaution')], ['t-warn', T_('chRestDay')]]) }; },
    // recovery: when each muscle group that is still recovering will be ready (a day and a part of the day, never hours)
    forecast(){ let s = null; try{ s = typeof RecoveryPlus !== 'undefined' ? RecoveryPlus.snapshot() : null; }catch(e){} if(!s || !s.groups) return null; const now = s.at || Date.now();
      const rows = Object.entries(s.groups).filter(([, v]) => v.state !== 'unknown' && +v.hoursLeft > 0).map(([g, v]) => ({ g, h: +v.hoursLeft })).sort((a, b) => b.h - a.h).slice(0, 8); if(!rows.length) return null;
      const L2 = typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB', when = h => { const d = new Date(now + h * 36e5), hr = d.getHours(), dd = Math.round((new Date(d.toDateString()) - new Date(new Date(now).toDateString())) / 864e5);
        const part = T_(hr < 12 ? 'chMorning' : hr < 17 ? 'chAfternoon' : 'chEvening'); return (dd === 0 ? T_('chToday') : dd === 1 ? T_('chTomorrow') : d.toLocaleDateString(L2, { weekday: 'long' })) + ' ' + part; };
      const max = Math.max(...rows.map(r => r.h));
      return { title: T_('chForecast'), html: `<ul class="ccfc">${rows.map(r => `<li><span>${E(typeof ML === 'function' ? ML(r.g) : r.g)}</span><i class="cctr" aria-hidden="true"><i style="width:${Math.max(6, r.h / max * 100).toFixed(1)}%"></i></i><b>${E(when(r.h))}</b></li>`).join('')}</ul>` }; },
    // strength: new bests from the workouts of the last 60 days, newest first
    prs(){ if(typeof sessions === 'undefined' || !Array.isArray(sessions)) return null; const from = back(60), out = [];
      sessions.forEach(s => { const d = s && (s.date || String(s.start || '').slice(0, 10)); if(!d || d < from) return; (Array.isArray(s.prs) ? s.prs : []).forEach(p => { if(p && p.kind === 'w' && +p.w > 0) out.push({ d, id: p.exId, ex: typeof exName === 'function' ? exName(p.exId) : p.exId, w: +p.w, r: +p.r || 1 }); }); });
      if(!out.length) return null; out.sort((a, b) => b.d.localeCompare(a.d)); const m30 = out.filter(x => x.d >= back(30)).length;
      return { title: T_('chPrs'), html: hdr(String(m30), T_('chPrsU'), '') + links(out.slice(0, 6).map((x, i) => ({ lbl: x.ex, sub: short(x.d), attr: `data-cxprog="${E(x.id)}"`, html: (i ? '' : chip(T_('chLatest'), 'acc') + ' ') + E(F(x.w) + ' kg × ' + x.r) }))) }; },
    // strength: main sets per week, the last 8 weeks
    volume(a){ const NW = weeksOf(a); if(typeof sessions === 'undefined' || !Array.isArray(sessions)) return null; const main = st => st.done && (typeof isMainSet !== 'function' || isMainSet(st)), wk = [];
      for(let k = NW - 1; k >= 0; k--){ const to = back(k * 7), fr = back(k * 7 + 6); wk.push({ d: fr, lbl: k ? short(fr) : T_('chNowWk'), v: sessions.filter(s => s && s.date >= fr && s.date <= to).reduce((a, s) => a + (s.exercises || []).reduce((b, x) => b + (x.sets || []).filter(main).length, 0), 0), today: !k }); }
      if(wk.filter(x => x.v > 0).length < 2) return null; const L = wk[NW - 1], pw = wk.slice(0, -1).filter(x => x.v > 0), avg = pw.length >= 2 ? pw.reduce((s, x) => s + x.v, 0) / pw.length : 0, ch = avg ? Math.round((L.v - avg) / avg * 100) : 0;
      return { title: T_('chVolume'), html: hdr(String(L.v), T_('chSetsWk'), avg ? chip(T_('chVsAvg', { n: (ch > 0 ? '+' : '') + ch + '%' }), ch >= 0 ? 'pos' : 'mute', ch ? (ch > 0 ? 1 : -1) : 0) : '') + cols(wk, T_('chVolume'), null, T_('chSetsU')) }; },
    // Learning 1.0 batch 2: one muscle group's working sets per workout over the last 8 weeks (the soreness check-in's graph); the latest
    // workout is highlighted, the usual (middle) number shown. {muscle: chest|shoulders|back|arms|core|quads|hamstrings|glutes|adductors|calves}
    musclesets(a){ const C = typeof RecoveryCore !== 'undefined' ? RecoveryCore : null, g = String(a && a.muscle || '').toLowerCase().trim();
      if(!C || !C.groupSetsOf || !C.GROUPS10.includes(g) || typeof sessions === 'undefined' || !Array.isArray(sessions) || typeof exById !== 'function') return null;
      const from = back(+(a && a.days) > 56 ? Math.min(365, +a.days) : 56), exf = id => { try{ return exById(id); }catch(e){ return null; } };
      const pts = sessions.filter(s => s && s.date >= from).sort((x, y) => String(x.start || x.date).localeCompare(String(y.start || y.date))).map(s => ({ d: s.date, v: C.groupSetsOf(s, exf, typeof attShift === 'function' ? attShift : null)[g] || 0 })).filter(p => p.v > 0);
      if(pts.length < 2) return null; const items = pts.slice(a && +a.days > 56 ? -60 : -12).map((p, i, l) => ({ d: p.d, lbl: short(p.d), v: p.v, today: i === l.length - 1 }));
      const prev = items.slice(0, -1).map(x => x.v).sort((x, y) => x - y), u = prev.length % 2 ? prev[(prev.length - 1) / 2] : (prev[prev.length / 2 - 1] + prev[prev.length / 2]) / 2, nm = typeof ML === 'function' ? ML(g) : g;
      return { title: T_('chMuscleSets', { g: nm }), html: hdr(String(items[items.length - 1].v), T_('chSetsU'), chip(T_('chUsualN', { n: F(Math.round(u * 10) / 10) }), 'mute')) + cols(items, T_('chMuscleSets', { g: nm }), v => F(R1(v)), T_('chSetsU')) + `<p class="cchalf">${E(T_('chHalf'))}</p>` }; },
    // strength: each main lift's estimated max now against 4 weeks ago (most trained first)
    lifts(){ const rows = liftRows(); if(!rows.length) return null; const up = rows.filter(r => r.ch > 0).length;
      return { title: T_('chLifts'), html: hdr(String(up), T_('chLiftsU', { n: rows.length }), '') + links(rows.map(r => ({ lbl: r.n, attr: `data-cxprog="${E(r.id)}"`, html: E(F(r.v) + ' kg') + ' ' + (r.ch ? chip(dlt(r.ch) + ' kg', r.ch > 0 ? 'pos' : 'warn', r.ch > 0 ? 1 : -1) : `<small class="ccsame">${E(T_('chSame'))}</small>`) }))) }; },
    // progress: body weight against the goal weight from the Athlete Profile (last 90 days)
    weightgoal(a){ const p = typeof profile !== 'undefined' ? profile : null, gw = p && p.goalWeight && +p.goalWeight.kg > 0 ? +p.goalWeight.kg : null; if(!gw || typeof weights === 'undefined') return null;
      const kg = v => +(v && typeof v === 'object' ? v.kg : v), from = a && a.days != null ? (+a.days ? back(Math.min(3650, +a.days)) : '') : back(90), ds = Object.keys(weights).filter(d => d >= from && kg(weights[d]) > 30).sort(); if(ds.length < 2) return null;
      const pts = thin(ds.map(d => ({ d, lbl: short(d), v: R1(kg(weights[d])) })), 60), now = pts[pts.length - 1].v, start = pts[0].v, left = R1(gw - now);
      return { title: T_('chWGoal'), html: hdr(F(now), 'kg', chip(Math.abs(left) < .3 ? T_('chGoalMet') : T_('chToGo', { n: F(Math.abs(left)) + ' kg' }), Math.abs(left) < .3 ? 'pos' : 'acc') + chip(T_('chGoalN', { n: F(gw) + ' kg' }), 'mute'))
        + area(pts, T_('chWGoal'), { target: gw, f: v => F(v) + ' kg' }) + legend([['t-acc', T_('chWeightL')], ['t-pos', T_('chGoalL')]]) }; },
    // progress: workouts each week against the week plan, the last 8 weeks
    workouts(a){ const NW = weeksOf(a); if(typeof sessions === 'undefined' || !Array.isArray(sessions)) return null; const pl = typeof gymPlan !== 'undefined' && gymPlan ? [0, 1, 2, 3, 4, 5, 6].filter(d => gymPlan[d] && gymPlan[d].tpl && gymPlan[d].tpl !== 'rest').length : 0, wk = [];
      for(let k = NW - 1; k >= 0; k--){ const to = back(k * 7), fr = back(k * 7 + 6); wk.push({ d: fr, lbl: k ? short(fr) : T_('chNowWk'), v: new Set(sessions.filter(s => s && s.date >= fr && s.date <= to).map(s => s.date)).size, target: pl || null, today: !k }); }
      if(wk.filter(x => x.v > 0).length < 2) return null; const met = pl ? wk.slice(0, -1).filter(x => x.v >= pl).length : null;
      return { title: T_('chWorkoutsWk'), html: hdr(String(wk[NW - 1].v), pl ? T_('chOfPlan', { n: pl }) : T_('chThisWk1'), met != null ? chip(T_('chWeeksMet', { n: met, m: NW - 1 }), met >= (NW - 1) * .8 ? 'pos' : 'mute') : '') + cols(wk, T_('chWorkoutsWk'), null, T_('chWoU')) + (pl ? legend([['t-acc', T_('chDone')], ['t-tgt', T_('chPlanned')]]) : '') }; },
    // ---- owner, 1 Jan 2027 ("take all the points from the review"): effort, rest, rank, sleep, supplements, comeback ----
    // effort: how hard the last rated workouts felt (the Effort slider, steps 1-10 behind 5 words)
    effort(a){ const RC = typeof RecoveryCore !== 'undefined' ? RecoveryCore : null; if(!RC || !RC.effortOf || typeof sessions === 'undefined') return null;
      const r = sessions.filter(s => s && s.date && RC.effortOf(s)).sort((a, b) => String(a.start || a.date).localeCompare(String(b.start || b.date))).filter(s => !(a && a.days) || s.date > back(+a.days)).slice(a && a.days ? -60 : -7).map(s => ({ d: s.date, v: RC.effortOf(s) })); if(r.length < 3) return null;
      const w = v => T_(['efLow', 'efMed', 'efHigh', 'efVHigh', 'efMax'][RC.effortWord(v) - 1]), avg = r.reduce((a, x) => a + x.v, 0) / r.length;
      return { title: T_('chEffort'), html: hdr(w(r[r.length - 1].v), T_('chEffortU'), chip(T_('chEffortAvg', { n: r.length, w: w(Math.max(1, Math.round(avg))) }), 'mute')) + cols(r.map((x, i) => ({ d: x.d, lbl: short(x.d), v: x.v, today: i === r.length - 1 })), T_('chEffort'), v => r.length > 8 ? w(v) : F(Math.round(v))) + `<p class="cchalf">${E(T_('chEffortH'))}</p>` }; },
    // rest: the time from set to set on the main lifts, and where shorter rests cost reps (AthleteState.lifts())
    rest(){ let lf = {}, y = null; try{ lf = AthleteState.lifts(); y = typeof AthleteStyle !== 'undefined' ? AthleteStyle.rest() : null; }catch(e){} const mm = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
      const L = Object.entries(lf).filter(([, v]) => v.rest).sort((a, b) => b[1].n - a[1].n).slice(0, 6); if(!L.length) return null; const mx = Math.max(...L.map(([, v]) => v.rest));
      return { title: T_('chRest'), html: (y && y.s ? hdr(mm(y.s), T_('chRestU'), '') : '') + `<p class="cch">${E(T_('chRestSet'))}</p>` + links(L.map(([id, v]) => ({ lbl: typeof exName === 'function' ? exName(id) : id, sub: v.restCost ? T_('chRestCost', { n: v.restCost.reps, t: mm(v.restCost.short) }) : '', w: v.rest / mx * 100, dir: v.restCost ? -1 : 1, v: mm(v.rest), attr: `data-cxprog="${E(id)}"` }))) }; },
    // rank: this season's rank of the main lifts and how far the next step is; a lift not done yet this season says last season's
    rank(){ const L = rankRows(); if(!L.length) return null; const on = L.filter(x => x.tf.label), top = on.slice().sort((a, b) => b.tf.n - a.tf.n)[0];
      return { title: T_('chRank'), html: (top ? hdr(top.tf.label, top.n, '') : `<p class="ccnote">${E(T_('chRankNew'))}</p>`) + links(L.map(x => ({ lbl: x.n, sub: x.tf.label ? (x.tf.next ? T_('chRankNext', { r: x.tf.next.label }) : '') : T_('chRankLast'), w: x.tf.label ? Math.round((+x.tf.frac || 0) * 100) : null, dir: 1, v: x.tf.label || x.tf.lastLabel, attr: `data-cxinfo="${E(x.id)}"` }))) }; },
    // sleep: the hours they tapped on the Recovery page (or a watch, later), the last nights; 7 hours is the usual advice for adults
    sleep(a){ const D = +(a && a.days) > 7 ? Math.min(90, +a.days) : 7, L = nights(D, D > 7); if(L.length < 2) return null; const avg = L.reduce((a, x) => a + x.h, 0) / L.length, h1 = v => F(R1(v));
      if(D > 7){ const B = D > 31 ? byWeek(L.map(x => ({ d: x.d, v: x.h }))) : L.map(x => ({ d: x.d, lbl: short(x.d), v: x.h }));
        return { title: T_('chSleep'), html: hdr(h1(avg), T_('chSleepA'), chip(T_('chNightsN', { n: L.length }), 'mute') + chip(T_('chSleepOk', { n: L.filter(x => x.h >= 7).length }), avg >= 7 ? 'pos' : 'mute')) + cols(B.map((x, i) => ({ ...x, target: 7, today: i === B.length - 1 })), T_('chSleep'), h1, T_('chHrs')) + legend([['t-acc', T_('chSlept')], ['t-tgt', T_('chSleep7')]]) }; }
      return { title: T_('chSleep'), html: hdr(h1(L[L.length - 1].h), T_('chSleepU'), chip(T_('chAvgN', { n: L.length, v: h1(avg) + ' ' + T_('chHrs') }), avg >= 7 ? 'pos' : avg < 6 ? 'warn' : 'mute')) + cols(L.map((x, i) => ({ d: x.d, lbl: short(x.d), v: x.h, target: 7, today: i === L.length - 1 })), T_('chSleep'), h1, T_('chHrs')) + legend([['t-acc', T_('chSlept')], ['t-tgt', T_('chSleep7')]]) }; },
    // supplements: on how many of its days each one was taken, the last 4 weeks (days away left out); all of them = gold, as everywhere in the app
    supplements(){ if(typeof supps === 'undefined' || typeof suppKept !== 'function') return null; const L = supps.map(s => ({ n: s.name, k: suppKept(s, 28) })).filter(x => x.k.due > 0); if(!L.length) return null;
      const T = L.reduce((a, x) => a + x.k.taken, 0), D = L.reduce((a, x) => a + x.k.due, 0), pc = Math.round(T / D * 100), on = L.filter(x => x.k.now).length;
      return { title: T_('chSupps'), html: hdr(pc + '%', T_('chSuppsU'), chip(T_('chSuppsNow', { a: on, b: L.length }), on === L.length ? 'pos' : 'mute')) + `<ul class="ccgoal">${L.sort((a, b) => b.k.taken / b.k.due - a.k.taken / a.k.due).slice(0, 8).map(x => prow(x.n, x.k.taken, x.k.due, ' ' + T_('chDaysU'), x.k.taken === x.k.due ? 't-gold' : 't-supp')).join('')}</ul>` }; },
    // comeback: after the last break of 12 days or more, how much of each lift from before it is back
    comeback(){ const c = backFrom(); if(!c) return null; const avg = c.rows.reduce((a, r) => a + Math.min(100, r.p), 0) / c.rows.length;
      return { title: T_('chBack'), html: hdr(Math.round(avg) + '%', T_('chBackU'), chip(T_('chBackGap', { n: c.gap }), 'mute') + chip(T_('chBackN', { n: c.n }), 'mute')) + links(c.rows.map(r => ({ lbl: r.n, sub: T_('chBackWas', { n: F(r.was) + ' kg' }), w: Math.min(100, r.p), dir: r.p >= 90 ? 1 : -1, v: F(r.now) + ' kg', attr: `data-cxprog="${E(r.id)}"` }))) }; },
    // injury: the muscles marked now (risk of injury or a strain), each with how far it is to safe training
    injuries(){ if(typeof injShown !== 'function') return null; const l = injShown(); if(!l.length) return null;
      return { title: T_('chInjuries'), html: `<ul class="ccgoal">${l.map(f => { const left = typeof injLeft === 'function' ? injLeft(f) : 0, done = Math.max(0, f.days - left);
        return prow((typeof injName === 'function' ? injName(f) : f.group) + ' · ' + T_(f.level === 'red' ? 'injRiskT' : 'injMinorT'), done, f.days, ' ' + T_('chDaysU'), f.level === 'red' ? 't-warn' : 't-rec', typeof injSafeTxt === 'function' ? injSafeTxt(f) : ''); }).join('')}</ul>` }; },
    // injury: what happened over the last 6 months (said, marked, healed), newest first
    injuryhistory(){ if(typeof AthleteTimeline === 'undefined') return null; const L = AthleteTimeline.list({ from: back(182), kinds: ['injury', 'healed', 'flag'], limit: 12 }); if(!L.length) return null;
      const TONE = { injury: 't-warn', flag: 't-rec', healed: 't-pos' }, txt = e => { const t2 = String(e.text || '').replace(/^(said|healed|problem mark):\s*/i, ''), m = e.kind === 'flag' && t2.match(/^(.+?)(?:\s*\((red|orange)\))?$/); if(!m) return t2;
        const k = m[1].trim().replace(/ /g, '_'), L1 = typeof lang !== 'undefined' && lang === 'el' ? 1 : 0, nm = typeof HEADS !== 'undefined' && HEADS[k] ? HEADS[k][L1] : typeof MUSCLES !== 'undefined' && MUSCLES[k] && typeof ML === 'function' ? ML(k) : m[1];
        return m[2] ? nm + ' · ' + T_(m[2] === 'red' ? 'injRiskT' : 'injMinorT') : nm; };
      return { title: T_('chInjHist'), html: `<ol class="cctl">${L.map(e => `<li><i class="${TONE[e.kind]}" aria-hidden="true"></i><small>${E(short(e.d))} · ${E(T_(e.kind === 'healed' ? 'chHealed' : e.kind === 'flag' ? 'chMarked' : 'chSaid'))}</small><span>${E(txt(e).slice(0, 120))}</span></li>`).join('')}</ol>` }; },
  };
  // kcal / protein: the last logged days as columns (7 at most), today's number as the headline
  function dayBars(a, key, tkey, title, unit){
    if(typeof dayLog === 'undefined') return null; const n = Math.max(3, Math.min(90, +(a && a.days) || 7)), items = [], tod = back(0), u = unit.trim();
    for(let i = n - 1; i >= 0; i--){ const d = back(i), l = dayLog[d] || []; if(!l.length) continue;
      let tg = null; try{ tg = typeof targetFor === 'function' ? targetFor(d) : null; }catch(e){}
      items.push({ d, lbl: d === tod ? T_('chToday') : short(d), v: l.reduce((s, e) => s + (+e[key] || 0), 0), target: tg ? (typeof tkey === 'function' ? tkey(tg) : tg[tkey]) : null, today: d === tod }); }
    if(items.length < 2) return null;
    if(n > 8 && items.length > 7){ const full = items.length > 2 && items[items.length - 1].today ? items.slice(0, -1) : items, av = k => full.reduce((s, x) => s + (+x[k] || 0), 0) / full.length, tg = av('target'), hit = full.filter(x => x.target && x.v >= x.target * .9 && (key === 'p' || key === 'fib' || x.v <= x.target * 1.1)).length, B = n > 31 ? byWeek(items) : items;   // today is not over yet: not in the average
      return { title, html: hdr(F(Math.round(av('v'))), T_('chADay', { u }), (tg ? chip(T_('chTargetN', { n: F(Math.round(tg)) + ' ' + u }), 'mute') + chip(T_('chDaysHit', { n: hit, m: full.length }), hit >= full.length * .7 ? 'pos' : 'mute') : ''))
        + cols(B.map((x, i) => ({ ...x, today: i === B.length - 1 })), title, null, u) + legend([['t-acc', T_(n > 31 ? 'chEatenWk' : 'chEaten')], ['t-tgt', T_('chTarget')]]) }; }
    const show = items.slice(-7), last = show[show.length - 1], left = last.target ? last.target - last.v : null, avg = show.reduce((s, x) => s + x.v, 0) / show.length;
    const of = last.target ? T_(last.today ? 'chOfToday' : 'chOfOn', { t: F(Math.round(last.target)) + ' ' + u, d: last.lbl }) : u;
    const chips = (left == null ? '' : left >= 0 ? chip(T_('chToGo', { n: F(Math.round(left)) + ' ' + u }), 'acc') : chip(T_('chOverBy', { n: F(Math.round(-left)) + ' ' + u }), key === 'p' || key === 'fib' ? 'pos' : 'warn'))
      + chip(T_('chAvgN', { n: show.length, v: F(Math.round(avg)) + ' ' + u }), 'mute');
    return { title, html: hdr(F(Math.round(last.v)), of, chips) + cols(show, title, null, u) + legend([['t-acc', T_('chEaten')], ['t-tgt', T_('chTarget')]]) };
  }
  // say (owner, 9 Dec 2026): the coach's one-line takeaway for this chart ("You're 96 g short. One big protein dinner fixes it.") as the card's
  // headline. Words only: plain text, one line, no markup; every number in the picture still comes from the app's records.
  const sayOf = v => { const s2 = String(v || '').replace(/<[^>]*>/g, '').replace(/[<>{}\[\]`*_#]/g, '').replace(/\s+/g, ' ').trim(); if(s2.length < 6) return ''; if(s2.length <= 140) return s2;
    const e = s2.slice(0, 140).match(/^.{30,}[.!?;](?=\s)/); if(e) return e[0]; return s2.slice(0, 138).replace(/\s+\S*$/, '').replace(/[,;:\u2013-]$/, '') + '…'; };   // never cut in the middle of a word: a whole sentence, else whole words
  // o.plain: the picture alone, without periods and buttons (a check-in card has its own)
  function render(spec, o){ const k0 = spec && String(spec.kind || ''), k = spec && k0 !== 'musprog' && K[k0]; if(!k) return null; let g = null; try{ g = k(spec) || null; }catch(e){ try{ console.warn('coach chart', e); }catch(_){} return null; }
    if(g && !(o && o.plain)) g = { ...g, html: extras(k0, spec, g.html) };
    const say = g && sayOf(spec.say); return g && say ? { ...g, html: `<p class="ccsay">${E(say)}</p>` + g.html } : g; }
  // ---- what every card in the chat can do (Athlete Tree step 6): change the period (redrawn on the phone, no AI), open its page, Ask About This ----
  const D3 = [7, 28, 90], W3 = [42, 91, 182], M5 = [30, 90, 180, 365, 0], PER = { kcal: D3, protein: D3, fibre: D3, sleep: D3, volume: W3, workouts: W3, musclesets: [56, 91, 182], effort: [30, 90, 180], strength: M5, compare: M5, weight: M5, weightgoal: M5, progress: M5, muscleprogress: M5 };
  const PERL = { 7: 'chPer1w', 28: 'chPer4w', 42: 'chPer6w', 56: 'chPer8w', 30: 'sbmPer1', 90: 'sbmPer3', 91: 'sbmPer3', 180: 'sbmPer6', 182: 'sbmPer6', 365: 'sbmPer12', 0: 'sbmPer0' };
  const GO = { today: ['kcal', 'protein', 'fibre', 'macros', 'macropie', 'foodpie', 'proteinmeals', 'electrolytes', 'consistency', 'fuel', 'goals'], 'gym-rec': ['recovery', 'body', 'readiness', 'forecast', 'sleep', 'injuries', 'injuryhistory', 'sets', 'musclesets'],
    'gym-prog': ['volume', 'workouts', 'workout', 'weeks', 'prs', 'lifts', 'effort', 'rest', 'rank', 'comeback', 'compare'], supps: ['supplements'], body: ['weight', 'weightgoal'] };
  const GOL = { today: 'coachOpenLog', 'gym-rec': 'coachOpenRec', 'gym-prog': 'coachOpenProg', supps: 'coachOpenSupps', body: 'coachOpenBody' };
  // how many days back the records of a kind go
  function reach(k, spec){ let d = ''; const min = l => l.filter(Boolean).sort()[0] || ''; try{
      if(D3 === PER[k] && k !== 'sleep') d = min(Object.keys(dayLog).filter(x => (dayLog[x] || []).length)); else if(k === 'sleep') d = min(nights(90, true).map(x => x.d)); else if(k === 'weight' || k === 'weightgoal') d = min(Object.keys(weights).filter(x => +weights[x] > 0));
      else if(k === 'strength' && exOf(spec.exercise)) d = min(exHistory(exOf(spec.exercise).id).map(h => String(h.start).slice(0, 10))); else d = min(sessions.map(s => s && s.date)); }catch(e){} return d ? Math.round((new Date(back(0) + 'T12:00:00') - new Date(d + 'T12:00:00')) / 864e5) : 0; }
  function perOf(k, spec){ if(k === 'strength' && !spec.exercise) k = 'progress'; const P = PER[k]; if(!P) return null; const r = reach(k, spec), ok = P.filter((p, i) => p === 0 ? r > P[i - 1] : i === 0 || r > P[i - 1]); if(ok.length < 2) return null;
    let now = spec.days != null ? +spec.days : k === 'weightgoal' ? 90 : P === M5 ? (k === 'progress' || k === 'muscleprogress' ? sbmNear.of(sbmPeriod()) : (k === 'strength' || k === 'compare') && exOf(spec.exercise) && exHistory(exOf(spec.exercise).id).length > 30 ? 180 : 0) : P[0];
    if(P === M5 && now && now > 0 && !P.includes(now)) now = P.slice(0, 4).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0]; if(k === 'effort' && spec.days == null) now = -1;
    if((now === 0 || P.includes(now)) && !ok.includes(now)) now = ok[ok.length - 1]; return { ok, now }; }
  function extras(k, spec, html){ if(k === 'steps') return html; const p = perOf(k, spec);
    if(p){ const seg = `<div class="seg ccper" role="group" aria-label="${E(T_('chPeriod'))}">${p.ok.map(v => `<button type="button" data-cxper="${v}" class="${v === p.now ? 'on' : ''}" aria-pressed="${v === p.now}">${E(T_(PERL[v]))}</button>`).join('')}</div>`, i = html.indexOf('<div class="sbmchartw'); html = i > -1 ? html.slice(0, i) + seg + html.slice(i) : seg + html; }
    const go = Object.keys(GO).find(x => GO[x].includes(k));
    return go && !html.includes('<div class="ccacts ccx">') ? html + `<div class="ccacts ccx"><button type="button" class="ccbtn pill pri" data-cxgo="${go}">${E(T_(GOL[go]))}</button></div>` : html; }
  const kinds = () => Object.keys(K).filter(k => k !== 'musprog');
  // the same numbers as the progress cards, in plain English for the coach (owner, 1 Jan 2027: his words said bench +6%, the card under them "same").
  // heads: muscles they asked about (GymIntel.muscles) → their exercises too. '' when nothing can be said
  // only: true = just the muscles asked about (the rest is already in the shared fact sheet)
  function facts(heads, only){ const o = only ? null : over(), P = p => `${p > 0 ? '+' : p < 0 ? '-' : ''}${Math.abs(p) < 10 ? R1(Math.abs(p)) : Math.round(Math.abs(p))}%`, g = (o2, k) => { try{ return (o2[k] || [])[0]; }catch(e){ return ''; } };
    const en = k => g(typeof HEADS !== 'undefined' ? HEADS : {}, k) || g(typeof GROUPS !== 'undefined' ? GROUPS : {}, k) || k, exn = id => { const x = typeof exById === 'function' ? exById(id) : null; return (x && x.en) || id; }, out = [];
    if(o) out.push(`Strength progress, the one answer to "how am I progressing" (the app's Progress page; the "progress" card shows exactly these numbers, so use only these and never work out others): overall ${P(o.pct)} ${o.from ? 'since ' + dk(new Date(o.from)) : 'since their first workout'}${o.recent != null ? `, ${P(o.recent)} in their last 4 weeks of training (up to ${String(o.last).slice(0, 10)})` : ''}. By muscle: ${o.rows.map(r => `${en(r.key)} ${P(r.pct)}${r.recent !== undefined ? ` (last 4 weeks ${P(r.recent)})` : ''}`).join(', ')}.`);
    const L = only ? [] : liftRows(true); if(L.length) out.push(`Main lifts, estimated max now and the change over the last 4 weeks of training (the "lifts" card): ${L.map(r => `${exn(r.id)} ${r.v} kg (${r.ch > 0 ? '+' : ''}${r.ch} kg)`).join(', ')}.`);
    musKeys('', heads || []).forEach(k => { const m = typeof sbmMuscles === 'function' && sbmMuscles().find(x => x.key === k), ex = m ? sbmBreak(m) : []; if(!ex.length) return;
      out.push(`${en(k)}, what trains it in this period (the "muscleprogress" card): ${ex.map(x => `${exn(x.id)} ${x.sets} sets, best ${+x.best.w > 0 ? +x.best.w + ' kg x ' : ''}${x.best.r}${x.pct === undefined ? '' : `, ${P(x.pct)}`}`).join('; ')}.`); });
    return out.join('\n'); }
  // fit(specs, { text, reply }) → the cards that answer what was asked. A general progress question gets the whole-body card first; a card about ONE exercise
  // stays only when that exercise was named (in the question or the answer); a question about one muscle's progress gets that muscle's card.
  const ASKS = /\b(progress(ing|ion|ed)?|stronger|plateau\w*|stall\w*)\b|\b(am i|is my|are my|how('s| is| are)) [^?]{0,40}\b(strength|gains|improving|growing)\b|πρόοδ|προοδ|προχωρ|δυνάμωσ|δυναμωσ|πιο δυνατ|πώς πάω|πως παω/i, ABOUT = /\b(what|how) about\b|^\s*and (my|the) |\bhow('s| is| are) my\b|^\s*(και|κι) |τι γίνεται|τι γινεται/i;
  const REC = /\b(recover\w*|sore\w*|fresh|fatigue\w*|rest|tired)\b|αποκατ|πιασμέν|πιασμεν|ξεκούρ|ξεκουρ|κουρασμ/i, ONE = new Set(['strength', 'history']);
  function fit(specs, q){ q = q || {}; const GI = typeof GymIntel !== 'undefined' ? GymIntel : null, L = (specs || []).filter(Boolean), said = String(q.text || ''), rep = String(q.reply || ''); if(!GI || !GI.muscles) return L;
    const ids = new Set(GI.mentioned ? GI.mentioned(said) : []), mus = musKeys(said), ask = ASKS.test(said), named = new Set((GI.spots ? GI.spots(said + '\n' + rep) : []).map(x => x.id).concat([...ids]));
    const gen = ask && !ids.size && !mus.length;
    let out = L.filter(x => { if(!ONE.has(x.kind) || !x.exercise) return true; if(gen) return false; const e = exOf(x.exercise); return !e || named.has(e.id) || (!ids.size && nm(rep).includes(nm(x.exercise))); });
    out = out.map(x => x.kind === 'strength' && !x.exercise ? { ...x, kind: mus.length ? 'muscleprogress' : 'progress', ...(mus.length ? { muscle: said } : {}) } : x);
    if(gen && !out.some(x => x.kind === 'progress')) out.unshift({ kind: 'progress' });
    else if(mus.length && !ids.size && !REC.test(said) && (ask || (ABOUT.test(said) && !REC.test(rep) && !out.length)) && !out.some(x => x.kind === 'muscleprogress')) out.unshift({ kind: 'muscleprogress', muscle: said });
    return out.filter((x, i, a) => x.kind !== 'progress' || a.findIndex(y => y.kind === 'progress') === i); }
  // rank and comeback in words for the same sheet
  function more(){ const en = id => { const x = typeof exById === 'function' ? exById(id) : null; return (x && x.en) || id; }, out = [], R = rankRows(true), on = R.filter(x => x.tf.label), old = R.filter(x => !x.tf.label), b = backFrom(true);
    if(on.length) out.push(`Ranks this season (the "rank" card): ${on.map(x => `${en(x.id)} ${x.tf.label}`).join(', ')}.`); if(old.length) out.push(`Ranks from last season (a new season started; the first good set of each lift ranks it again): ${old.map(x => `${en(x.id)} ${x.tf.lastLabel}`).join(', ')}.`);
    if(b) out.push(`Back from a break: ${b.gap} days without a workout before ${b.back}, ${b.n} workout day${b.n > 1 ? 's' : ''} since; of the strength before it (the "comeback" card): ${b.rows.map(r => `${en(r.id)} ${r.p}%`).join(', ')}.`); return out.join(' '); }
  // the one muscle a card's lifts mainly train ('' = a card about no lift, or about lifts of different muscles): Open Progress opens its window
  function muscleOf(spec){ const ids = ['exercise', 'exercise2'].map(k => spec && spec[k] && exOf(spec[k])).filter(Boolean).map(x => x.id); if(!ids.length || typeof sbmPrimary !== 'function') return '';
    return ids.map(sbmPrimary).reduce((a, b) => a.filter(k => b.includes(k)))[0] || ''; }
  return { render, kinds, muscleOf, facts, more, nights, fit };
})();
