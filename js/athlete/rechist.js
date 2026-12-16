// Athlete OS 2.0 · recovery history: one small RECOVERY+ summary per day, so the coaches can see trends ("under-recovered 3 weeks → deload?").
// Food Track · Gym Buddy — plain browser script, after tools.js. Saved through Store.big as 'rechist:<day>' = { day, overall, conf, rec: [groups
// still recovering], next?, felt? }. RECOVERY+ stays the one owner of recovery numbers: this only copies its daily verdict, never recomputes it.
// felt = what the user REPORTED that day (memory kind 'reported', e.g. "legs still wrecked"): context next to the estimate, never a replacement.
// Recorded when the snapshot is read (note(); one record per day, the latest read wins); days the app was not opened are rebuilt from the
// workouts (backfill(), rebuilt: true, training only); kept 400 days (~40 KB). In backups since Athlete Profile
// part 2 (a new phone keeps the trends); an import only adds the days this phone lacks (importAll). The user's own reports live in athleteMem.

const AthleteRecHist = (() => {
  const KEEP = 400;
  const big = () => (typeof Store !== 'undefined' && Store.big) ? Store.big : null;
  const dayOf = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // note(snapshot): keep today's verdict (the latest read of the day wins, so the evening state is what stays)
  function note(s, now){
    const b = big(); if(!b || !s || s.v !== 1) return null; now = now || Date.now();
    const day = dayOf(now), rec = Object.entries(s.groups || {}).filter(([, v]) => v.state === 'recovering').map(([g]) => g);
    let felt = ''; try{ felt = typeof AthleteMemory !== 'undefined' ? AthleteMemory.all().filter(x => x.kind === 'reported' && x.day === day).map(x => x.text).join('; ').slice(0, 160) : ''; }catch(e){}
    const r = { day, at: now, overall: s.overall ? s.overall.assessment : 'unknown', conf: s.overall ? s.overall.confidence : 'low', rec, ...(s.nextWorkout ? { next: s.nextWorkout.assessment } : {}), ...(felt ? { felt } : {}) };
    const was = b.get('rechist:' + day); if(was && Array.isArray(was.sore)) r.sore = was.sore;   // part 4: the day's soreness ratings stay
    if(was && JSON.stringify({ ...was, at: 0 }) === JSON.stringify({ ...r, at: 0 })) return was;
    b.put('rechist:' + day, r).catch(() => {});
    const ks = b.list('rechist:'); if(ks.length > KEEP) ks.slice(0, ks.length - KEEP).forEach(k => b.del(k).catch(() => {}));
    return r;
  }
  // the last n days, oldest first
  function list(n){ const b = big(); if(!b) return []; const from = dayOf(Date.now() - (n || 21) * 864e5);
    return b.list('rechist:').map(k => b.get(k)).filter(r => r && r.day >= from).sort((a, c) => a.day.localeCompare(c.day)); }
  // a one-line trend for the shared sheet: how many of the last 21 recorded days had muscles still recovering / a caution verdict
  function trend(){ const l = list(21); if(l.length < 5) return '';
    const caution = l.filter(r => r.overall === 'caution').length, busy = l.filter(r => r.rec.length >= 3).length;
    const rb = l.filter(r => r.rebuilt).length;
    return `Recovery history (${l.length} recorded days of the last 21${rb ? `, ${rb} of them rebuilt from workouts (training only)` : ''}): ${caution} with a caution verdict, ${busy} with 3+ muscle groups still recovering.`; }
  // Athlete Profile part 4 (owner: soreness reports may teach RECOVERY+): a rating from the coach's slider card is kept with what RECOVERY+ said
  // about that group at that moment: { g, s: 0-10, st: 'ready' | 'recovering' | 'needs_rest' | 'unknown' }, newest per group per day.
  // RecoveryPlus.calibrate() reads them back (bounded, like a telling pair of workouts). Call BEFORE the rating itself is saved.
  // Learning 1.0 batch 2: x (optional) = how much bigger than usual the workout was for that group (sets ÷ usual), from the soreness check-in;
  // kept with the rating so RECOVERY+ can learn how much extra work this person handles (volumeTolerance).
  function noteSore(group, score, now, x){ const b = big(); if(!b) return null; now = now || Date.now(); const xr = +x > 0 && +x < 20 ? Math.round(+x * 100) / 100 : null;
    const gs = group === 'legs' ? ['quads', 'hamstrings', 'glutes'] : [group], sc = Math.max(0, Math.min(10, Math.round(+score)));
    if(!gs.every(g => /^[a-z_]{2,20}$/.test(g)) || !isFinite(sc)) return null;
    let snap = null; try{ snap = typeof RecoveryPlus !== 'undefined' ? RecoveryPlus.snapshot() : null; }catch(e){}
    const day = dayOf(now), was = b.get('rechist:' + day) || { day, at: now, overall: snap && snap.overall ? snap.overall.assessment : 'unknown', conf: 'low', rec: [] };
    const sore = (Array.isArray(was.sore) ? was.sore : []).filter(x => !gs.includes(x.g));
    gs.forEach(g => { const v = snap && snap.groups && snap.groups[g]; sore.push({ g, s: sc, st: v ? (v.detail || v.state) : 'unknown', ...(xr ? { x: xr } : {}) }); });
    const r = { ...was, sore: sore.slice(-10) }; b.put('rechist:' + day, r).catch(() => {});
    try{ if(typeof RecoveryPlus !== 'undefined' && RecoveryPlus.invalidate) RecoveryPlus.invalidate(); }catch(e){}
    return r; }
  // Undo of a rating: today's entries for those groups go again
  function dropSore(group, now){ const b = big(); if(!b) return; const day = dayOf(now || Date.now()), was = b.get('rechist:' + day); if(!was || !Array.isArray(was.sore)) return;
    const gs = group === 'legs' ? ['quads', 'hamstrings', 'glutes'] : [group]; b.put('rechist:' + day, { ...was, sore: was.sore.filter(x => !gs.includes(x.g)) }).catch(() => {});
    try{ if(typeof RecoveryPlus !== 'undefined' && RecoveryPlus.invalidate) RecoveryPlus.invalidate(); }catch(e){} }
  // a backup's history: only days this phone has no record for, only well-formed records; the newest 400 days are kept as usual
  function importAll(rows){ const b = big(); if(!b || !Array.isArray(rows)) return 0; let n = 0;
    rows.forEach(r => { if(!r || typeof r !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(r.day || '') || b.get('rechist:' + r.day)) return;
      const x = { day: r.day, at: isFinite(+r.at) ? +r.at : Date.parse(r.day), overall: ['ready', 'caution', 'rest', 'unknown', 'proceed'].includes(r.overall) ? r.overall : 'unknown',
        conf: typeof r.conf === 'string' ? r.conf.slice(0, 12) : 'low', rec: Array.isArray(r.rec) ? r.rec.filter(g => typeof g === 'string' && /^[a-z_]{2,20}$/.test(g)).slice(0, 10) : [],
        ...(typeof r.next === 'string' ? { next: r.next.slice(0, 20) } : {}), ...(typeof r.felt === 'string' ? { felt: r.felt.slice(0, 160) } : {}), ...(r.rebuilt === true ? { rebuilt: true } : {}),
        ...(Array.isArray(r.sore) ? { sore: r.sore.filter(x => x && /^[a-z_]{2,20}$/.test(x.g || '') && isFinite(+x.s) && ['ready', 'recovering', 'needs_rest', 'unknown'].includes(x.st)).map(x => ({ g: x.g, s: Math.max(0, Math.min(10, Math.round(+x.s))), st: x.st, ...(+x.x > 0 && +x.x < 20 ? { x: Math.round(+x.x * 100) / 100 } : {}) })).slice(0, 10) } : {}) };
      b.put('rechist:' + r.day, x).catch(() => {}); n++; });
    const ks = b.list('rechist:'); if(ks.length > KEEP) ks.slice(0, ks.length - KEEP).forEach(k => b.del(k).catch(() => {}));
    return n; }
  // Athlete Profile part 3: a day the user opens the app but asks no coach anything is still recorded (once, a few seconds after start, when idle),
  // so the trend and the lighter-week check-in see every day the app was used
  function daily(){ const b = big(); if(!b) return false; try{ backfill(); }catch(e){ console.warn('rechist backfill', e); }
    if(b.get('rechist:' + dayOf(Date.now()))) return false;
    try{ if(typeof RecoveryPlus !== 'undefined' && RecoveryPlus.snapshot){ RecoveryPlus.snapshot(); return true; } }catch(e){} return false; }
  // item 7: days the app was not opened are filled in from the workouts (RecoveryPlus.recoveringAt, the same engine, at 20:00 that day):
  // which groups were still recovering. Marked rebuilt: true; the overall verdict stays 'unknown' (past sleep and food are not rebuilt), so a
  // rebuilt day never counts as a caution day. Only the last 30 days, only after the first workout, never today (today is read live), never
  // over a real record. A real reading later that day (not possible for a past day) would replace it. → number of days filled
  function backfill(now){ const b = big(); if(!b || typeof RecoveryPlus === 'undefined' || !RecoveryPlus.recoveringAt) return 0; now = now || Date.now();
    let n = 0; for(let i = 30; i >= 1; i--){ const d = new Date(now - i * 864e5); d.setHours(20, 0, 0, 0); const day = dayOf(d.getTime());
      if(b.get('rechist:' + day)) continue; const rec = RecoveryPlus.recoveringAt(d.getTime()); if(!rec) continue;
      b.put('rechist:' + day, { day, at: d.getTime(), overall: 'unknown', conf: 'low', rec, rebuilt: true }).catch(() => {}); n++; }
    return n; }
  if(typeof setTimeout === 'function') setTimeout(() => { try{ daily(); }catch(e){} }, 6000);
  return { note, noteSore, dropSore, list, trend, importAll, daily, backfill };
})();
