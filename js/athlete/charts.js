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
//        side), steps (the coach's own words as numbered steps); sets shows a faint 10-20 "good range" band.
// render(spec) → { title, html } | null. Theme vars only; Light mode contrast comes from the theme tokens.

const CoachCharts = (() => {
  const W = 340, H = 150, L = 34, R = 8, T = 12, B = 22;
  const T_ = (k, o) => typeof t === 'function' ? t(k, o) : k;
  const E = s => typeof esc === 'function' ? esc(String(s)) : String(s).replace(/[&<>"]/g, '');
  const F = v => typeof fmt === 'function' ? fmt(v) : String(v);
  const nm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const dk = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const back = n => { const d = new Date((typeof todayKey === 'function' ? todayKey() : dk(new Date())) + 'T12:00:00'); d.setDate(d.getDate() - n); return dk(d); };
  const short = d => new Date(d + 'T12:00:00').toLocaleDateString(typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'short' });

  // a line through points [{ lbl, v }] (optional target line)
  function line(pts, label, target){
    if(pts.length < 2) return '';
    const vs = pts.map(p => p.v).concat(target != null ? [target] : []); let lo = Math.min(...vs), hi = Math.max(...vs); if(hi - lo < 1e-6){ lo -= 1; hi += 1; } const pad = (hi - lo) * .12; lo -= pad; hi += pad;
    const x = i => L + (W - L - R) * (i / (pts.length - 1)), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
    const ticks = [hi - pad, lo + pad].map(v => `<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${F(Math.round(v * 10) / 10)}</text><line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/>`).join('');
    const tl = target != null ? `<line x1="${L}" x2="${W - R}" y1="${y(target)}" y2="${y(target)}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 4"/>` : '';
    const xi = [...new Set([0, pts.length - 1])], xl = xi.map(i => `<text x="${x(i)}" y="${H - 5}" text-anchor="${i === 0 ? 'start' : 'end'}">${E(pts[i].lbl)}</text>`).join('');
    const dots = pts.length <= 40 ? pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3" fill="var(--accent)"/>`).join('') : '';
    return `<svg class="wtchart ccchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(label)}">${ticks}${tl}<path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}${xl}</svg>`;
  }
  // Coaches 3.0 A9: two series on one time axis (dates), each in its own colour, with a legend
  function line2(ser, names, label){
    const all = ser.flat(), ds = [...new Set(all.map(p => p.d))].sort(), vs = all.map(p => p.v); let lo = Math.min(...vs), hi = Math.max(...vs); if(hi - lo < 1e-6){ lo -= 1; hi += 1; } const pad = (hi - lo) * .12; lo -= pad; hi += pad;
    const x = d => L + (W - L - R) * (ds.length > 1 ? ds.indexOf(d) / (ds.length - 1) : .5), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), COL = ['var(--accent)', 'var(--t-p)'];
    const ticks = [hi - pad, lo + pad].map(v => `<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${F(Math.round(v))}</text><line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/>`).join('');
    const paths = ser.map((s, k) => `<path d="${s.map((p, i) => `${i ? 'L' : 'M'}${x(p.d).toFixed(1)},${y(p.v).toFixed(1)}`).join('')}" fill="none" stroke="${COL[k]}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`
      + s.map(p => `<circle cx="${x(p.d).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3" fill="${COL[k]}"/>`).join('')).join('');
    const xl = [ds[0], ds[ds.length - 1]].map((d, i) => `<text x="${x(d)}" y="${H - 5}" text-anchor="${i ? 'end' : 'start'}">${E(short(d))}</text>`).join('');
    return `<svg class="wtchart ccchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(label)}">${ticks}${paths}${xl}</svg><ul class="ccleg row">${names.map((n, k) => `<li><i style="background:${COL[k]}" aria-hidden="true"></i><span>${E(n)}</span></li>`).join('')}</ul>`;
  }
  // horizontal bars [{ lbl, v, target? }]: value text at the end; a target shows as a thin mark
  // band (Coaches 3.0 A9): [lo, hi] drawn behind every row as a faint "good range"
  function bars(items, label, unit, band){
    if(!items.length) return '';
    const rowH = 22, h = items.length * rowH + 6, max = Math.max(1, band ? band[1] * 1.1 : 0, ...items.map(i => Math.max(i.v, i.target || 0))), lw = 92, bw = W - lw - 56;
    const rows = items.map((it, k) => { const y = 4 + k * rowH, w = Math.max(2, bw * it.v / max), tx = it.target ? lw + bw * it.target / max : null;
      return `<text x="${lw - 6}" y="${y + 14}" text-anchor="end">${E(it.lbl)}</text>`
        + (band ? `<rect class="ccband" x="${(lw + bw * band[0] / max).toFixed(1)}" y="${y + 1}" width="${(bw * (band[1] - band[0]) / max).toFixed(1)}" height="18" rx="4"/>` : '') + `<rect x="${lw}" y="${y + 3}" width="${w.toFixed(1)}" height="14" rx="7" fill="var(--accent)"/>`
        + (tx != null ? `<line x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${y}" y2="${y + 20}" stroke="var(--t-text)" stroke-width="2"/>` : '')
        + `<text x="${lw + bw + 6}" y="${y + 14}">${E(F(Math.round(it.v)) + (unit || ''))}${it.target ? E(' / ' + F(Math.round(it.target))) : ''}</text>`; }).join('');
    return `<svg class="wtchart ccchart" viewBox="0 0 ${W} ${h}" role="img" aria-label="${E(label)}">${rows}</svg>`;
  }
  // a donut: [{ lbl, v, col }] → svg + legend (value text and share); the centre shows a total
  function donut(items, label, mid, sub2){
    const tot = items.reduce((a, x) => a + x.v, 0); if(!(tot > 0)) return '';
    const R = 46, C = 2 * Math.PI * R, gap = items.filter(x => x.v > 0).length > 1 ? 4 : 0; let off = 0;
    const arcs = items.filter(x => x.v > 0).map(x => { const len = C * x.v / tot, d = Math.max(.5, len - gap);
      const a = `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${x.col}" stroke-width="16" stroke-linecap="butt" stroke-dasharray="${d.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off - gap / 2).toFixed(1)}"/>`; off += len; return a; }).join('');
    const leg = items.filter(x => x.v > 0).map(x => `<li><i style="background:${x.col}" aria-hidden="true"></i><span>${E(x.lbl)}</span><b>${E(x.txt || F(Math.round(x.v)))}</b><small>${Math.round(x.v / tot * 100)}%</small></li>`).join('');
    return `<div class="ccpie"><svg viewBox="0 0 120 120" role="img" aria-label="${E(label)}"><circle cx="60" cy="60" r="${R}" fill="none" stroke="var(--t-line)" stroke-width="16"/><g transform="rotate(-90 60 60)">${arcs}</g>`
      + `<text x="60" y="58" text-anchor="middle" class="pmid">${E(mid || '')}</text><text x="60" y="76" text-anchor="middle" class="psub">${E(sub2 || '')}</text></svg><ul class="ccleg">${leg}</ul></div>`;
  }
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
  const exOf = q => { try{ if(typeof exByName === 'function'){ const x = exByName(q); if(x) return x; } }catch(e){} return null; };

  // a common weekly range of hard sets per muscle group for growth (about 10-20); shown as a faint band, never as a rule
  const SET_BAND = [10, 20];
  const K = {
    weight(){ if(typeof weightChart !== 'function' || typeof weights === 'undefined' || Object.keys(weights).filter(d => +weights[d] > 0).length < 2) return null; return { title: T_('chWeight'), html: weightChart() }; },
    kcal(a){ return dayBars(a, 'kcal', 'k', T_('chKcal'), ' kcal'); },
    protein(a){ return dayBars(a, 'p', 'p', T_('chProtein'), ' g'); },
    macros(){ if(typeof dayTotals !== 'function' || typeof todayKey !== 'function') return null; const d = todayKey(), x = dayTotals(d), tg = typeof targetFor === 'function' ? targetFor(d) : null;
      if(!x.kcal) return null; return { title: T_('chMacros'), html: bars([{ lbl: T_('chP'), v: x.p, target: tg && tg.p }, { lbl: T_('chC'), v: x.c, target: tg && tg.c }, { lbl: T_('chF'), v: x.f, target: tg && tg.f }], T_('chMacros'), ' g') }; },
    strength(a){
      // no exercise named: the lift you have trained most often (strength progression card, Coach chat spec)
      if(!(a && a.exercise) && typeof sessions !== 'undefined' && typeof exById === 'function'){ const n = {}; sessions.forEach(s => (s.exercises || []).forEach(e => { if((e.sets || []).some(st => st.done && +st.w > 0)) n[e.exId] = (n[e.exId] || 0) + 1; }));
        const top = Object.entries(n).sort((p, q2) => q2[1] - p[1])[0]; if(!top || top[1] < 2) return null; const xx = exById(top[0]); a = { ...(a || {}), exercise: (xx && xx.en) || top[0] }; }
      if(a && a.exercise && typeof exHistory === 'function' && typeof e1rm === 'function'){ const x = exOf(a.exercise); if(!x) return null;
        const pts = exHistory(x.id).slice().sort((p, q2) => String(p.start).localeCompare(String(q2.start))).map(h => ({ lbl: short(String(h.start).slice(0, 10)), v: Math.max(0, ...h.sets.filter(s => typeof isMainSet !== 'function' || isMainSet(s)).map(s => e1rm(+s.w, +s.r, x.id))) })).filter(p => p.v > 0).slice(-30);
        if(pts.length < 2) return null; const n = typeof exName === 'function' ? exName(x.id) : x.en; return { title: T_('chStrength', { n }), html: line(pts.map(p => ({ ...p, v: Math.round(p.v * 10) / 10 })), T_('chStrength', { n })) }; }
      return null; },
    sets(){ let hs = null; try{ hs = AthleteState.get('training').hardSets7; }catch(e){} if(!hs || !hs.byGroup) return null;
      const items = Object.entries(hs.byGroup).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g, v]) => ({ lbl: typeof ML === 'function' ? ML(g) : g, v }));
      return items.length ? { title: T_('chSets'), html: bars(items, T_('chSets'), '', SET_BAND) + `<p class="hint">${E(T_('chSetsBand', { a: SET_BAND[0], b: SET_BAND[1] }))}</p>` } : null; },
    recovery(){ let s = null; try{ s = typeof RecoveryPlus !== 'undefined' ? RecoveryPlus.snapshot() : null; }catch(e){} if(!s || !s.groups) return null;
      // RECOVERY+ owns the state; this only names it: ready → Fresh, recovering → Recovering, needs_rest → Fatigued (unknown groups are left out)
      const ST = { ready: ['fresh', 'recFresh'], recovering: ['recovering', 'recRecovering'], needs_rest: ['fatigued', 'recFatigued'] }, ORD = { fatigued: 0, recovering: 1, fresh: 2 };
      const rows = Object.entries(s.groups).map(([g, v]) => { const st = ST[v.detail] || (v.state === 'ready' ? ST.ready : v.state === 'recovering' ? ST.recovering : null); return st ? { g, k: st[0], l: T_(st[1]) } : null; })
        .filter(Boolean).sort((a, b) => ORD[a.k] - ORD[b.k]);
      if(!rows.length) return null;
      return { title: T_('chRecovery'), html: `<ul class="ccrec" aria-label="${E(T_('chRecovery'))}">${rows.map(r => `<li><span>${E(typeof ML === 'function' ? ML(r.g) : r.g)}</span><b class="rs-${r.k}">${E(r.l)}</b></li>`).join('')}</ul>` }; },
    // the last finished workout, only from the saved session (nothing made up)
    workout(){ if(typeof sessions === 'undefined' || !Array.isArray(sessions)) return null;
      const ses = sessions.filter(x => x && x.date && Array.isArray(x.exercises)).slice().sort((a, b) => String(b.start || b.date).localeCompare(String(a.start || a.date)))[0]; if(!ses) return null;
      const main = st => st.done && (typeof isMainSet !== 'function' || isMainSet(st)), sets = ses.exercises.reduce((a, x) => a + (x.sets || []).filter(main).length, 0);
      if(!sets) return null;
      const ex = ses.exercises.filter(x => (x.sets || []).some(main)).map(x => { const n = (x.sets || []).filter(main).length; return `<li><span>${E(typeof exName === 'function' ? exName(x.exId) : x.exId)}</span><b>${n} ${E(T_('smSets'))}</b></li>`; }).join('');
      const nm = ses.name || T_('gymAny'), when = short(ses.date);
      return { title: T_('chWorkout', { n: nm }), html: `<p class="hint">${E(when)}</p><div class="statgrid"><div><b>${E(F(ses.mins || 0))}</b><small>${E(T_('smDur'))}</small></div><div><b>${E((ses.vol || 0).toLocaleString())}</b><small>${E(T_('smVol'))}</small></div><div><b>${sets}</b><small>${E(T_('smSets'))}</small></div></div><ul class="ccrec">${ex}</ul>` }; },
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
      if(!cues.length && !errs.length) return null;
      return { title: T_('chForm', { n }), html: (cues.length ? `<p class="cch">${E(T_('howTo'))}</p><ul class="ccul">${cues.slice(0, 5).map(c => `<li>${E(c)}</li>`).join('')}</ul>` : '')
        + (errs.length ? `<p class="cch warn">${E(T_('mistakesT'))}</p><ul class="ccul">${errs.slice(0, 4).map(c => `<li>${E(c)}</li>`).join('')}</ul>` : '') + btns(x.id) }; },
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
      return { title, html: donut([{ lbl: T_('chP'), v: p * 4, col: 'var(--t-p)', txt: g(p) }, { lbl: T_('chC'), v: c * 4, col: 'var(--t-c)', txt: g(c) }, { lbl: T_('chF'), v: f * 9, col: 'var(--t-f)', txt: g(f) }], title, F(Math.round(kc / n)), 'kcal') }; },
    // where the calories came from, by food (the 5 biggest + the rest)
    foodpie(a){ const ds = foodDays(a); if(!ds.length) return null; const by = {};
      ds.forEach(d => (dayLog[d] || []).forEach(e => { const k = String(e.name || '?').trim(); by[k] = (by[k] || 0) + (+e.kcal || 0); }));
      const all = Object.entries(by).filter(([, v]) => v > 0).sort((p, q2) => q2[1] - p[1]); if(!all.length) return null;
      const PAL = ['var(--t-accent)', 'var(--t-p)', 'var(--t-c)', 'var(--t-f)', 'var(--kw-sci)', 'var(--t-muted)'], top = all.slice(0, 5), rest = all.slice(5).reduce((s2, [, v]) => s2 + v, 0);
      const items = top.map(([l, v], k) => ({ lbl: l, v, col: PAL[k], txt: F(Math.round(v)) + ' kcal' })).concat(rest > 0 ? [{ lbl: T_('chOther'), v: rest, col: PAL[5], txt: F(Math.round(rest)) + ' kcal' }] : []);
      const title = ds.length > 1 ? T_('chFoodPieN', { n: ds.length }) : T_('chFoodPie'), tot = all.reduce((s2, [, v]) => s2 + v, 0);
      return { title, html: donut(items, title, F(Math.round(tot)), 'kcal') }; },    // ---- Coaches 3.0 A9: more pieces (owner, message 6). The AI picks the piece and what to show; every number below is read from the app ----
    // compare: two lifts' estimated 1RM over time on one chart (exercise + exercise2), each with its change since its first session
    compare(a){ if(!(a && a.exercise && a.exercise2) || typeof exHistory !== 'function') return null; const xs = [exOf(a.exercise), exOf(a.exercise2)];
      if(!xs[0] || !xs[1] || xs[0].id === xs[1].id) return null;
      const ser = xs.map(x => exHistory(x.id).map(h => ({ d: String(h.start || h.date).slice(0, 10), v: Math.round((+h.e1 || 0) * 10) / 10 })).filter(p => p.v > 0).slice(-20));
      if(ser.some(s => s.length < 2)) return null; const nmx = x => typeof exName === 'function' ? exName(x.id) : x.en;
      return { title: T_('chCompare'), html: line2(ser, xs.map(nmx), T_('chCompare')) + `<ul class="ccrec">${ser.map((s, k) => { const ch = s[s.length - 1].v - s[0].v;
        return `<li><span>${E(nmx(xs[k]))}</span><b>${E(F(s[s.length - 1].v) + ' kg')} <small class="${ch > 0 ? 'rs-fresh' : ch < 0 ? 'rs-fatigued' : ''}">${E((ch > 0 ? '+' : '') + F(Math.round(ch * 10) / 10))}</small></b></li>`; }).join('')}</ul>` }; },
    // weeks: the last 7 days next to the 7 before (daily average kcal and protein on logged days, workouts, main sets)
    weeks(){ const wk = o => { const ds = []; for(let i = o; i < o + 7; i++) ds.push(back(i));
        const ok = typeof AthleteState !== 'undefined' && AthleteState.counts ? AthleteState.counts : () => true, fd = typeof dayLog === 'undefined' ? [] : ds.filter(d => (dayLog[d] || []).length && (d === back(0) || ok(d))), sum = k => fd.reduce((s, d) => s + dayLog[d].reduce((a, e) => a + (+e[k] || 0), 0), 0);
        const ss = typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions.filter(s => s && ds.includes(s.date)) : [], main = st => st.done && (typeof isMainSet !== 'function' || isMainSet(st));
        return { n: fd.length, k: fd.length ? sum('kcal') / fd.length : null, p: fd.length ? sum('p') / fd.length : null, w: ss.length, s: ss.reduce((a, s) => a + (s.exercises || []).reduce((b, x) => b + (x.sets || []).filter(main).length, 0), 0) }; };
      const A = wk(0), B = wk(7); if(!A.n && !B.n && !A.w && !B.w) return null;
      const row = (lbl, a, b, u) => `<tr><th scope="row">${E(lbl)}</th><td>${a == null ? '–' : E(F(Math.round(a)) + u)}</td><td>${b == null ? '–' : E(F(Math.round(b)) + u)}</td></tr>`;
      return { title: T_('chWeeks'), html: `<table class="cctab"><thead><tr><th></th><th scope="col">${E(T_('chThisWk'))}</th><th scope="col">${E(T_('chLastWk'))}</th></tr></thead><tbody>`
        + row(T_('chKcalAvg'), A.k, B.k, '') + row(T_('chProtAvg'), A.p, B.p, ' g') + row(T_('chWorkouts'), A.w, B.w, '') + row(T_('chMainSets'), A.s, B.s, '')
        + `</tbody></table>` + (A.n < 7 || B.n < 7 ? `<p class="hint">${E(T_('chLoggedDays', { a: A.n, b: B.n }))}</p>` : '') }; },
    // goals: progress bars toward today's targets and this week's planned workouts
    goals(){ const rows = [];
      if(typeof dayTotals === 'function' && typeof todayKey === 'function'){ const d = todayKey(), x = dayTotals(d); let tg = null; try{ tg = typeof targetFor === 'function' ? targetFor(d) : null; }catch(e){}
        if(tg && tg.k) rows.push({ lbl: T_('chKcal1'), v: x.kcal || 0, of: tg.k, u: ' kcal' }); if(tg && tg.p) rows.push({ lbl: T_('chP'), v: x.p || 0, of: tg.p, u: ' g' }); }
      if(typeof gymPlan !== 'undefined' && gymPlan){ const pl = [0, 1, 2, 3, 4, 5, 6].filter(d => gymPlan[d] && gymPlan[d].tpl && gymPlan[d].tpl !== 'rest').length;
        if(pl && typeof sessions !== 'undefined' && Array.isArray(sessions)){ const t0 = new Date((typeof todayKey === 'function' ? todayKey() : dk(new Date())) + 'T12:00:00'), wd = (t0.getDay() + 6) % 7, ds = new Set(); for(let i = 0; i <= wd; i++) ds.add(back(i));
          rows.push({ lbl: T_('chWorkouts'), v: new Set(sessions.filter(s => s && ds.has(s.date)).map(s => s.date)).size, of: pl, u: '' }); } }
      if(!rows.some(r => r.v > 0)) return null;
      return { title: T_('chGoals'), html: `<ul class="ccgoal">${rows.map(r => { const pc = Math.max(0, Math.min(100, Math.round(r.v / r.of * 100)));
        return `<li><span>${E(r.lbl)}</span><b>${E(F(Math.round(r.v)) + ' / ' + F(Math.round(r.of)) + r.u)}</b><i class="ccbar" role="progressbar" aria-label="${E(r.lbl)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}"><i style="width:${pc}%"></i></i></li>`; }).join('')}</ul>` }; },
    // history: an exercise's last sessions as a small table (date, best set, estimated 1RM)
    history(a){ const x = a && a.exercise ? exOf(a.exercise) : null; if(!x || typeof exHistory !== 'function') return null;
      const hs = exHistory(x.id).slice(-5).reverse(); if(!hs.length) return null; const n = typeof exName === 'function' ? exName(x.id) : x.en;
      return { title: T_('chHistory', { n }), html: `<table class="cctab"><thead><tr><th scope="col">${E(T_('chDate'))}</th><th scope="col">${E(T_('chBest'))}</th><th scope="col">${E(T_('chE1'))}</th></tr></thead><tbody>`
        + hs.map(h => `<tr><td>${E(short(String(h.start || h.date).slice(0, 10)))}</td><td>${E(F(+h.top.w) + ' kg × ' + F(+h.top.r))}</td><td>${E(F(Math.round((+h.e1 || 0) * 10) / 10) + ' kg')}</td></tr>`).join('') + `</tbody></table>` }; },
    // exercises: up to three exercises side by side (picture, main muscle, Watch Form) — to compare options
    exercises(a){ const xs = [...new Map(String(a && a.list || '').split(/[|;]/).map(s => exPick({ exercise: s.trim() })).filter(Boolean).map(x => [x.id, x])).values()].slice(0, 3);
      if(xs.length < 2 || typeof raExerciseSVG !== 'function') return null; const uq = Date.now().toString(36);
      return { title: T_('chExercises'), html: `<div class="gcmgrid">${xs.map(x => { const n = typeof exName === 'function' ? exName(x.id) : x.en, top = Object.entries(x.mu).sort((p, q2) => q2[1] - p[1])[0];
        return `<div class="gcmt"><div class="gcmf">${raExerciseSVG(x.mu, { sex: typeof recSex === 'function' ? recSex() : 'm', colours: typeof HEAD_COL !== 'undefined' ? HEAD_COL : null, idPrefix: 'cx' + String(x.id).replace(/\W/g, '') + uq, maxWidth: 150 })}</div><b>${E(n)}</b>`
          + (top ? `<small>${E(typeof ML === 'function' ? ML(top[0]) : top[0])}</small>` : '') + `<div class="ccacts"><button type="button" class="ccbtn pill pri" data-cxdemo="${E(x.id)}">${E(T_('coachWatchForm'))}</button></div></div>`; }).join('')}</div>` }; },
    // steps: the coach's own words as numbered steps (form cues, a meal plan day); only words, never numbers from the records
    steps(a){ const st = (Array.isArray(a && a.steps) ? a.steps : []).map(s => String(s || '').trim()).filter(Boolean).slice(0, 8); if(st.length < 2) return null;
      return { title: String(a.title || '').trim().slice(0, 60) || T_('chSteps'), html: `<ol class="ccsteps">${st.map(s => `<li>${E(s.slice(0, 160))}</li>`).join('')}</ol>` }; },
  };
  function dayBars(a, key, tkey, title, unit){
    if(typeof dayLog === 'undefined') return null; const n = Math.max(3, Math.min(28, +(a && a.days) || 7)), items = [];
    for(let i = n - 1; i >= 0; i--){ const d = back(i), l = dayLog[d] || []; if(!l.length) continue;
      let tg = null; try{ tg = typeof targetFor === 'function' ? targetFor(d) : null; }catch(e){}
      items.push({ lbl: short(d), v: l.reduce((s, e) => s + (+e[key] || 0), 0), target: tg ? tg[tkey] : null }); }
    if(items.length < 2) return null; return { title, html: bars(items.slice(-10), title, unit) };
  }
  function render(spec){ const k = spec && K[String(spec.kind || '')]; if(!k) return null; try{ return k(spec) || null; }catch(e){ try{ console.warn('coach chart', e); }catch(_){} return null; } }
  const kinds = () => Object.keys(K);
  return { render, kinds };
})();
