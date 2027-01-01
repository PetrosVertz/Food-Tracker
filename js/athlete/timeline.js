// Coaches 3.0 C6 · the athlete timeline: ONE dated history of what matters — workouts and new bests, weight, target and goal changes,
// the goal weight, injuries said and healed, lasting facts told to the coaches, muscle problem marks. Plain code, no AI, read only.
// Food Track · Gym Buddy — plain browser script, after state.js. Used by the context (part "timeline"), the coaches' "timeline" tool and
// anything else that needs the athlete's story (phases, About You).
//
// Not a second owner: nothing here is saved. Every event is read on demand from the record that owns it (sessions, weights, targets.hist,
// profile.goalWeight, AthleteMemory, injFlags) and cached until one of them changes (AthleteState.versions(), the memory version, the day).
// Event: { d: 'YYYY-MM-DD', kind, text (English, for the coaches), src } — kinds: workout · pr · weight · targets · goal · goalWeight ·
// injury · healed · note · flag.

const AthleteTimeline = (() => {
  const g = n => { try{ return REF[n] ? REF[n]() : undefined; }catch(e){ return undefined; } };
  const REF = {
    sessions: () => typeof sessions !== 'undefined' ? sessions : undefined, weights: () => typeof weights !== 'undefined' ? weights : undefined,
    targets: () => typeof targets !== 'undefined' ? targets : undefined, profile: () => typeof profile !== 'undefined' ? profile : undefined,
    injFlags: () => typeof injFlags !== 'undefined' ? injFlags : undefined, todayKey: () => typeof todayKey !== 'undefined' ? todayKey : undefined,
    exName: () => typeof exName !== 'undefined' ? exName : undefined, isMainSet: () => typeof isMainSet !== 'undefined' ? isMainSet : undefined,
  };
  const DAY = /^\d{4}-\d{2}-\d{2}$/, KINDS = ['workout', 'pr', 'weight', 'targets', 'goal', 'goalWeight', 'strengthGoal', 'injury', 'healed', 'note', 'flag'];
  const day = ms => new Date(ms).toLocaleDateString('en-CA'), r1 = v => Math.round(v * 10) / 10;
  const today = () => { const f = g('todayKey'); return typeof f === 'function' ? f() : day(Date.now()); };
  const exn = id => { const f = g('exName'); try{ return typeof f === 'function' ? f(id) || id : id; }catch(e){ return id; } };
  const sday = s => s.date || String(s.start || '').slice(0, 10);
  const wkOf = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return day(x); };   // the Monday

  function build(){ const out = [], add = (d, kind, text, src) => { if(DAY.test(d || '') && text) out.push({ d, kind, text: String(text).slice(0, 200), src }); };
    // workouts and the new bests in them (sessions)
    const main = g('isMainSet') || (z => z.type !== 'W');
    (g('sessions') || []).forEach(s => { if(!s) return; const d = sday(s), sets = (s.exercises || []).reduce((n, x) => n + (x.sets || []).filter(z => z && z.done && main(z)).length, 0);
      add(d, 'workout', `${s.name || s.type || 'workout'}${sets ? `, ${sets} sets` : ''}${+s.mins ? `, ${Math.round(+s.mins)} min` : ''}`, 'sessions');
      (Array.isArray(s.prs) ? s.prs : []).forEach(p => { if(!p) return; if(p.kind === 'w' && +p.w > 0) add(d, 'pr', `new best: ${exn(p.exId)} ${r1(+p.w)} kg × ${+p.r || 1}`, 'sessions');
        else if(p.kind === 'v') add(d, 'pr', `most volume yet: ${exn(p.exId)}`, 'sessions');
        else if((p.kind === 't' || p.kind === 'd') && +p.v > 0) add(d, 'pr', `${p.kind === 't' ? 'longest time' : 'farthest distance'} yet: ${exn(p.exId)}`, 'sessions'); }); });
    // weight: the last weigh-in of each week (a full list stays in the weights record / the weightTrend tool)
    const w = g('weights') || {}, wk = {}; Object.keys(w).filter(d => DAY.test(d) && +w[d] > 30).sort().forEach(d => { wk[wkOf(d)] = d; });
    Object.values(wk).forEach(d => add(d, 'weight', `weight ${r1(+w[d])} kg`, 'weights'));
    // target and goal changes: targets.hist holds the targets in force BEFORE each change day (targetsStamp in today.js)
    const tg = g('targets'), H = tg && Array.isArray(tg.hist) ? tg.hist.filter(x => x && DAY.test(x.before || '')).sort((a, b) => a.before.localeCompare(b.before)) : [];
    const kc = x => x && +x.k ? Math.round(+x.k) : null;
    H.forEach((h, i) => { const nx = H[i + 1] || tg, parts = [];
      ['gym', 'rest'].forEach(k => { const a = kc(h[k]), b = kc(nx[k]); if(a && b && a !== b) parts.push(`${k} day ${a} → ${b} kcal`); });
      ['gym', 'rest'].forEach(k => { const a = h[k] && +h[k].p, b = nx[k] && +nx[k].p; if(a && b && Math.round(a) !== Math.round(b) && !parts.length) parts.push(`${k} day protein ${Math.round(a)} → ${Math.round(b)} g`); });
      if(parts.length) add(h.before, 'targets', `targets changed: ${parts.join(', ')}`, 'targets');
      if(h.goal && nx.goal && h.goal !== nx.goal) add(h.before, 'goal', `goal changed: ${h.goal} → ${nx.goal}`, 'targets'); });
    // strength goals they stated (C13)
    const sg = g('profile') && Array.isArray(g('profile').strengthGoals) ? g('profile').strengthGoals : [];
    sg.forEach(x => { if(x && x.exId && +x.kg > 0) add(x.at, 'strengthGoal', `strength goal set: ${exn(x.exId)} ${+x.kg} kg${+x.reps > 1 ? ` × ${+x.reps}` : ''}${x.by ? ` by ${x.by}` : ''}`, 'profile'); });
    // the goal weight (B6)
    const p = g('profile'), gw = p && p.goalWeight; if(gw && +gw.kg > 0) add(gw.at, 'goalWeight', `goal weight set: ${r1(+gw.kg)} kg`, 'profile');
    // what they told the coaches: injuries (said, healed) and lasting facts (kind profile); temporary notes are not history
    let M = []; try{ M = typeof AthleteMemory !== 'undefined' ? AthleteMemory.all() : []; }catch(e){}
    M.forEach(x => { if(!x || !x.at) return;
      if(x.kind === 'injury'){ add(day(x.at), 'injury', `said: ${x.text}`, 'memory'); if(x.open === false && x.closedAt) add(day(x.closedAt), 'healed', `healed: ${x.text}`, 'memory'); }
      else if(x.kind === 'profile') add(day(x.at), 'note', `told the coaches: ${x.text}`, 'memory'); });
    // muscle problem marks (they expire; only the ones still kept)
    (g('injFlags') || []).forEach(f => { if(f && f.at) add(day(f.at), 'flag', `problem mark: ${String(f.head || f.group || '').replace(/_/g, ' ')}${f.level ? ` (${f.level})` : ''}`, 'muscleFlags'); });
    const ord = k => KINDS.indexOf(k);
    return out.sort((a, b) => b.d.localeCompare(a.d) || ord(a.kind) - ord(b.kind)); }

  let cache = null, ckey = '';
  function all(){ let v = ''; try{ v = JSON.stringify(typeof AthleteState !== 'undefined' ? AthleteState.versions() : {}) + '|' + (typeof AthleteMemory !== 'undefined' ? AthleteMemory.version() : 0); }catch(e){}
    const k = v + '|' + today() + '|' + ((g('sessions') || []).length) + '|' + Object.keys(g('weights') || {}).length;
    if(!cache || k !== ckey){ cache = build(); ckey = k; } return cache; }

  // list({ from, to, kinds, limit }) → events, newest first
  function list(o){ o = o || {}; const ks = Array.isArray(o.kinds) && o.kinds.length ? new Set(o.kinds) : null;
    return all().filter(e => (!o.from || e.d >= o.from) && (!o.to || e.d <= o.to) && (!ks || ks.has(e.kind))).slice(0, Math.max(1, Math.min(+o.limit || 200, 1000))); }

  // month by month, newest first: workouts, new bests (2 named), weight first → last, target / goal changes, injuries, goal weight, notes.
  // For the context part (the AI reads it for "since when / how far have I come"; it never recites it).
  // noNotes: without what they told the coaches (the notes part already has every one of those lines)
  function summary(months, noNotes){ months = Math.max(1, +months || 6); const by = {};
    all().forEach(e => { const m = e.d.slice(0, 7); (by[m] = by[m] || []).push(e); });
    return Object.keys(by).sort().reverse().slice(0, months).map(m => { const E = by[m], n = k => E.filter(e => e.kind === k), bits = [];
      if(n('workout').length) bits.push(`${n('workout').length} workouts`);
      const pr = n('pr'); if(pr.length) bits.push(`${pr.length} new best${pr.length > 1 ? 's' : ''} (${pr.filter(e => /^new best/.test(e.text)).slice(0, 2).map(e => e.text.replace(/^new best: /, '')).join(', ') || 'volume'})`);
      const wt = n('weight').slice().reverse(); if(wt.length) bits.push(wt.length > 1 ? `weight ${wt[0].text.replace('weight ', '')} → ${wt[wt.length - 1].text.replace('weight ', '')}` : wt[0].text);
      ['goal', 'targets', 'goalWeight', 'injury', 'healed', ...(noNotes ? [] : ['note'])].forEach(k => n(k).forEach(e => bits.push(`${e.text} (${e.d.slice(8)})`)));
      return bits.length ? `${m}: ${bits.join('; ')}` : ''; }).filter(Boolean); }

  // Coaches 3.0 C7: phases (bulk / cut / recomp) with dates, from the goal in targets.hist (the goal in force before each change day) and
  // the goal now. → [{ goal, from, to (null = now), weeks, known }], newest first. known: false = it started before the first recorded
  // change, so `from` is the first day the app has any record ("at least since").
  function phases(){ const tg = g('targets'); if(!tg || !tg.goal) return [];
    const H = Array.isArray(tg.hist) ? tg.hist.filter(x => x && DAY.test(x.before || '')).sort((a, b) => a.before.localeCompare(b.before)) : [], segs = [];
    let from = null; H.forEach(h => { if(h.goal){ const L = segs[segs.length - 1]; if(L && L.goal === h.goal) L.to = h.before; else segs.push({ goal: h.goal, from, to: h.before }); } from = h.before; });
    const L = segs[segs.length - 1]; if(L && L.goal === tg.goal){ segs.pop(); segs.push({ goal: tg.goal, from: L.from, to: null }); } else segs.push({ goal: tg.goal, from, to: null });
    const first = () => { const ds = [...Object.keys(g('weights') || {}), ...(g('sessions') || []).map(s => s && sday(s)), ...Object.keys(typeof dayLog !== 'undefined' && dayLog ? dayLog : {}).filter(d => (dayLog[d] || []).length)].filter(d => DAY.test(d || '')).sort(); return ds[0] || null; };
    const td = today(), wks = (a, b) => Math.max(0, Math.floor((new Date((b || td) + 'T12:00:00') - new Date(a + 'T12:00:00')) / (7 * 864e5)));
    return segs.map(s => { const known = !!s.from, f = s.from || first(); return f ? { goal: s.goal, from: f, to: s.to, weeks: wks(f, s.to), known } : null; }).filter(Boolean).reverse(); }

  return { list, summary, phases, KINDS, _clear(){ cache = null; ckey = ''; } };
})();
