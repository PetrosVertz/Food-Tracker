// Athlete OS 2.0 · recovery history: one small RECOVERY+ summary per day, so the coaches can see trends ("under-recovered 3 weeks → deload?").
// Food Track · Gym Buddy — plain browser script, after tools.js. Saved through Store.big as 'rechist:<day>' = { day, overall, conf, rec: [groups
// still recovering], next?, felt? }. RECOVERY+ stays the one owner of recovery numbers: this only copies its daily verdict, never recomputes it.
// felt = what the user REPORTED that day (memory kind 'reported', e.g. "legs still wrecked"): context next to the estimate, never a replacement.
// Recorded when the snapshot is read (note(); one record per day, the latest read wins); kept 400 days (~40 KB). In backups since Athlete Profile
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
    const was = b.get('rechist:' + day); if(was && JSON.stringify({ ...was, at: 0 }) === JSON.stringify({ ...r, at: 0 })) return was;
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
    return `Recovery history (${l.length} recorded days of the last 21): ${caution} with a caution verdict, ${busy} with 3+ muscle groups still recovering.`; }
  // a backup's history: only days this phone has no record for, only well-formed records; the newest 400 days are kept as usual
  function importAll(rows){ const b = big(); if(!b || !Array.isArray(rows)) return 0; let n = 0;
    rows.forEach(r => { if(!r || typeof r !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(r.day || '') || b.get('rechist:' + r.day)) return;
      const x = { day: r.day, at: isFinite(+r.at) ? +r.at : Date.parse(r.day), overall: ['ready', 'caution', 'rest', 'unknown', 'proceed'].includes(r.overall) ? r.overall : 'unknown',
        conf: typeof r.conf === 'string' ? r.conf.slice(0, 12) : 'low', rec: Array.isArray(r.rec) ? r.rec.filter(g => typeof g === 'string' && /^[a-z_]{2,20}$/.test(g)).slice(0, 10) : [],
        ...(typeof r.next === 'string' ? { next: r.next.slice(0, 20) } : {}), ...(typeof r.felt === 'string' ? { felt: r.felt.slice(0, 160) } : {}) };
      b.put('rechist:' + r.day, x).catch(() => {}); n++; });
    const ks = b.list('rechist:'); if(ks.length > KEEP) ks.slice(0, ks.length - KEEP).forEach(k => b.del(k).catch(() => {}));
    return n; }
  // Athlete Profile part 3: a day the user opens the app but asks no coach anything is still recorded (once, a few seconds after start, when idle),
  // so the trend and the lighter-week check-in see every day the app was used
  function daily(){ const b = big(); if(!b || b.get('rechist:' + dayOf(Date.now()))) return false;
    try{ if(typeof RecoveryPlus !== 'undefined' && RecoveryPlus.snapshot){ RecoveryPlus.snapshot(); return true; } }catch(e){} return false; }
  if(typeof setTimeout === 'function') setTimeout(() => { try{ daily(); }catch(e){} }, 6000);
  return { note, list, trend, importAll, daily };
})();
