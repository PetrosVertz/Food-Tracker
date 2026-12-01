// Coaches 2.0 step 5 · charts in the chat: the coach picks WHICH chart (its answer's "chart" field); the app draws it from its own records.
// Food Track · Gym Buddy — plain browser script, after lateday.js. The AI never draws or sends numbers for a chart: every value here is read
// from the app (weights, diary, targets, workouts, RECOVERY+). Missing data → no chart (the coach's words still come).
// Kinds: weight (the Progress weight chart, progress.js weightChart()), kcal / protein (last N days vs target), macros (today vs target),
//        strength (one exercise's estimated 1RM over time; the per-muscle Strength index stays on the Progress screen only), sets (hard sets per muscle
//        group this week), recovery (each trained muscle group as Fresh / Recovering / Fatigued from RECOVERY+'s state, which follows when it was
//        last trained; no hour countdowns, Coach chat spec 1 Dec 2026), workout (the last finished workout: time, volume, sets, exercises).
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
  // horizontal bars [{ lbl, v, target? }]: value text at the end; a target shows as a thin mark
  function bars(items, label, unit){
    if(!items.length) return '';
    const rowH = 22, h = items.length * rowH + 6, max = Math.max(1, ...items.map(i => Math.max(i.v, i.target || 0))), lw = 92, bw = W - lw - 56;
    const rows = items.map((it, k) => { const y = 4 + k * rowH, w = Math.max(2, bw * it.v / max), tx = it.target ? lw + bw * it.target / max : null;
      return `<text x="${lw - 6}" y="${y + 14}" text-anchor="end">${E(it.lbl)}</text><rect x="${lw}" y="${y + 3}" width="${w.toFixed(1)}" height="14" rx="7" fill="var(--accent)"/>`
        + (tx != null ? `<line x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${y}" y2="${y + 20}" stroke="var(--t-text)" stroke-width="2"/>` : '')
        + `<text x="${lw + bw + 6}" y="${y + 14}">${E(F(Math.round(it.v)) + (unit || ''))}${it.target ? E(' / ' + F(Math.round(it.target))) : ''}</text>`; }).join('');
    return `<svg class="wtchart ccchart" viewBox="0 0 ${W} ${h}" role="img" aria-label="${E(label)}">${rows}</svg>`;
  }
  const exOf = q => { try{ if(typeof exByName === 'function'){ const x = exByName(q); if(x) return x; } }catch(e){} return null; };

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
      return items.length ? { title: T_('chSets'), html: bars(items, T_('chSets'), '') } : null; },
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
