// Athlete OS 2.0 · recovery history: one small RECOVERY+ summary per day, so the coaches can see trends ("under-recovered 3 weeks → deload?").
// Food Track · Gym Buddy — plain browser script, after tools.js. Saved through Store.big as 'rechist:<day>' = { day, overall, conf, rec: [groups
// still recovering], next?, felt? }. RECOVERY+ stays the one owner of recovery numbers: this only copies its daily verdict, never recomputes it.
// felt = what the user REPORTED that day (memory kind 'reported', e.g. "legs still wrecked"): context next to the estimate, never a replacement.
// Recorded when the snapshot is read (note(); one record per day, the latest read wins); kept 400 days (~40 KB). Not in backups: it is a copy of
// RECOVERY+ verdicts, not the user's data; the user's own reports live in athleteMem, which is in backups.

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
  return { note, list, trend };
})();
