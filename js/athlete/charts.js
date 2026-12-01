// Coaches 2.0 step 5 · charts in the chat: the coach picks WHICH chart (its answer's "chart" field); the app draws it from its own records.
// Food Track · Gym Buddy — plain browser script, after lateday.js. The AI never draws or sends numbers for a chart: every value here is read
// from the app (weights, diary, targets, workouts, RECOVERY+). Missing data → no chart (the coach's words still come).
// Kinds: weight (the Progress weight chart, progress.js weightChart()), kcal / protein (last N days vs target), macros (today vs target),
//        strength (one exercise's estimated 1RM over time, or a muscle's strength index from progress.js sbmStat), sets (hard sets per muscle
//        group this week), recovery (hours left per muscle group, RECOVERY+).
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
      const q = a && (a.exercise || a.muscle);
      if(a && a.exercise && typeof exHistory === 'function' && typeof e1rm === 'function'){ const x = exOf(a.exercise); if(!x) return null;
        const pts = exHistory(x.id).slice().sort((p, q2) => String(p.start).localeCompare(String(q2.start))).map(h => ({ lbl: short(String(h.start).slice(0, 10)), v: Math.max(0, ...h.sets.filter(s => typeof isMainSet !== 'function' || isMainSet(s)).map(s => e1rm(+s.w, +s.r, x.id))) })).filter(p => p.v > 0).slice(-30);
        if(pts.length < 2) return null; const n = typeof exName === 'function' ? exName(x.id) : x.en; return { title: T_('chStrength', { n }), html: line(pts.map(p => ({ ...p, v: Math.round(p.v * 10) / 10 })), T_('chStrength', { n })) }; }
      if(q && typeof sbmMuscles === 'function' && typeof sbmStat === 'function'){ const m = sbmMuscles().find(z => nm(z.key) === nm(q).replace(/\s+/g, '_') || nm(typeof ML === 'function' ? ML(z.key) : z.key) === nm(q)); if(!m) return null;
        const st = sbmStat(m); if(!st || !st.pts || st.pts.length < 2) return null;
        return { title: T_('chStrength', { n: st.name }), html: line(st.pts.map(p => ({ lbl: short(String(p.t).slice(0, 10)), v: Math.round((p.v - 1) * 1000) / 10 })), T_('chStrength', { n: st.name })) }; }
      return null; },
    sets(){ let hs = null; try{ hs = AthleteState.get('training').hardSets7; }catch(e){} if(!hs || !hs.byGroup) return null;
      const items = Object.entries(hs.byGroup).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g, v]) => ({ lbl: typeof ML === 'function' ? ML(g) : g, v }));
      return items.length ? { title: T_('chSets'), html: bars(items, T_('chSets'), '') } : null; },
    recovery(){ let s = null; try{ s = typeof RecoveryPlus !== 'undefined' ? RecoveryPlus.snapshot() : null; }catch(e){} if(!s || !s.groups) return null;
      const items = Object.entries(s.groups).filter(([, v]) => v.state === 'recovering' && v.hoursLeft > 0).sort((a, b) => b[1].hoursLeft - a[1].hoursLeft).map(([g, v]) => ({ lbl: typeof ML === 'function' ? ML(g) : g, v: v.hoursLeft }));
      return items.length ? { title: T_('chRecovery'), html: bars(items, T_('chRecovery'), ' h') } : { title: T_('chRecovery'), html: `<p class="hint">${E(T_('chAllReady'))}</p>` }; },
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
