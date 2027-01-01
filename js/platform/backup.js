// Backup import planner (V3 hardening). Pure: takes copies of what is saved now + a parsed backup file, returns what to save.
// Food Track · Gym Buddy — Settings › Import (wire/08) calls Backup.plan(), saves the result with Store.saveMany() (all or nothing),
// and only THEN puts the new values into the live lists. Nothing here touches the screen, localStorage or the live lists.
//
// Merge rules (unchanged from before 0.7.10.8 unless marked NEW):
//   foods, meals, supps, fridge, groc   add new ones; replace yours only when the file's copy has a newer updatedAt
//   dayLog (food diary)                 add entries you don't have (by id)
//   suppLog                             per day, the file's ticks are added over yours
//   days, plans, weights, profile       yours win; the file only fills what you don't have
//   NEW sleepLog (Engines 1.0)          yours win; hours that are not a number from 2 to 16 are skipped
//   targets, gym plan                   only when you have none
//   combos, sessions, tpls, exCustom    add the ones you don't have (by id)
//   NEW logPhr, foodFix                 yours win; the file fills the rest
//   NEW gym.active (live workout)       restored ONLY when you have no live workout and it is not already a finished session.
//                                       A live workout on this phone is never replaced.
//   NEW records without an id (very old backups) are matched by their content, so importing the same file twice adds nothing twice.
//   NEW streak (Change #13)            the record with the longer history (earlier `since`) wins; the higher personal best is kept.
//                                       Savers and weekly results are worked out again from the workouts, so an import can never grant twice.
//                                       Streak Shields (rules 3): a record already on the Shield rules is never replaced by an older-rules file.
//   NEW gym.gear (Machine Position + attachment per exercise): yours win; the file fills the exercises you have nothing saved for.
//   NEW athleteMem (Coaches 2.0): yours win (by id / key), the file adds the memories you lack; bad or instruction-like items skipped.
//   NEW muscleFlags (Athlete Profile part 2): yours win; the file adds the marks you lack that are still in force.
//   NEW rechist (part 2): the recovery history goes to the large store after the import (AthleteRecHist.importAll, days you lack only).
//   NEW treeLearn (Athlete Tree step 9): which branches a kind of question needs, counts only (AthleteTree.learnImport, what this phone lacks).
//   NEW chats (Coaches 2.0): the chat archive goes to the large store after the import (AthleteChats.importAll, additive by coach + day).
//   NEW sessions[].effort (Finished Workout slider, old 1-6) / effort10 (1-10, Dec 2026): the file fills a workout here that has no rating; yours win; a broken one is left out.
//   NEW bad records are skipped, not fatal: non-objects, sessions without a start time, diary days that are not dates.

const Backup = (() => {
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const goodId = id => (typeof id === 'string' && id.length > 0 && id.length <= 64) || (typeof id === 'number' && isFinite(id));
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const newId = () => (typeof Store !== 'undefined' && Store.newId) ? Store.newId() : Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const nameKey = x => String(x.name || '').toLowerCase().replace(/\s+/g, ' ').trim() + '|' + String(x.brand || '').toLowerCase().trim();
  const bodyKey = x => { const { id, ...rest } = x; return JSON.stringify(rest); };
  const dayMap = v => isObj(v) ? Object.fromEntries(Object.entries(v).filter(([d]) => DAY.test(d))) : {};

  // the live data the planner needs, as Store names. cur: { foods, meals, ... } (the caller passes the live values; they are copied here)
  function plan(cur, data){
    if(Array.isArray(data)) data = { foods: data };   // the oldest backups were just the food list
    if(!isObj(data) || !Array.isArray(data.foods)) return { ok: false, reason: 'bad' };
    if(Store.backupTooNew(data)) return { ok: false, reason: 'tooNew' };
    const was = {}, next = {};
    Object.keys(cur).forEach(k => { was[k] = JSON.stringify(cur[k]); next[k] = clone(cur[k]); });
    let added = 0, updated = 0;

    // lists of named records (foods & co): by id, else by name + brand; newer updatedAt wins
    const mergeNamed = (name, incoming, fix, needName) => {
      const arr = next[name] = Array.isArray(next[name]) ? next[name] : [];
      for(const raw of Array.isArray(incoming) ? incoming : []){
        if(!isObj(raw) || (needName && (typeof raw.name !== 'string' || !raw.name.trim()))) continue;
        const f = fix(clone(raw)); if(!isObj(f)) continue;
        if(!goodId(f.id)) delete f.id;
        const i = f.id != null ? arr.findIndex(x => x.id === f.id) : nameKey(f) === '|' ? -1 : arr.findIndex(x => nameKey(x) === nameKey(f));
        if(i === -1){ arr.push({ ...f, id: f.id != null ? f.id : newId() }); added++; }
        else if((f.updatedAt || '') > (arr[i].updatedAt || '')){ arr[i] = { ...f, id: arr[i].id }; updated++; }
      }
    };
    // lists where only new ones are added (by id, else by content)
    const addMissing = (name, incoming, valid, keyOf) => {
      const arr = next[name] = Array.isArray(next[name]) ? next[name] : [];
      const ids = new Set(arr.map(x => x && x.id)), keys = new Set(arr.map(keyOf));
      for(const raw of Array.isArray(incoming) ? incoming : []){
        if(!isObj(raw) || !valid(raw)) continue;
        const x = clone(raw);
        if(goodId(x.id)){ if(ids.has(x.id)) continue; }
        else { delete x.id; if(keys.has(keyOf(x))) continue; x.id = newId(); }
        arr.push(x); ids.add(x.id); keys.add(keyOf(x));
      }
    };
    const fillMap = (name, incoming, dates) => { if(isObj(incoming)) next[name] = { ...(dates ? dayMap(incoming) : clone(incoming)), ...(next[name] || {}) }; };

    mergeNamed('foods', data.foods, typeof normFood === 'function' ? normFood : x => x, true);
    mergeNamed('meals', data.meals, x => x, true);
    mergeNamed('supps', data.supps, x => x, true);
    mergeNamed('fridge', data.fridge, x => x, false);
    mergeNamed('groc', data.groc, x => x, true);

    if(isObj(data.suppLog)){ const sl = next.suppLog = isObj(next.suppLog) ? next.suppLog : {};
      Object.entries(dayMap(data.suppLog)).forEach(([d, v]) => { if(isObj(v)) sl[d] = { ...(sl[d] || {}), ...clone(v) }; }); }
    if(isObj(data.dayLog)){ const dl = next.dayLog = isObj(next.dayLog) ? next.dayLog : {};
      Object.entries(dayMap(data.dayLog)).forEach(([d, v]) => {
        if(!Array.isArray(v)) return; const have = dl[d] = Array.isArray(dl[d]) ? dl[d] : [];
        const ids = new Set(have.map(e => e && e.id)), keys = new Set(have.filter(isObj).map(bodyKey));
        v.forEach(raw => { if(!isObj(raw)) return; const e = clone(raw);
          if(goodId(e.id)){ if(ids.has(e.id)) return; } else { delete e.id; if(keys.has(bodyKey(e))) return; e.id = newId(); }
          have.push(e); ids.add(e.id); keys.add(bodyKey(e)); });
        if(!have.length) delete dl[d];
      }); }
    fillMap('days', data.days, true);
    fillMap('plans', data.plans, true);
    fillMap('weights', data.weights, true);
    // NEW (Engines 1.0 fix 19) sleepLog: hours slept, by wake-up day. Yours win; only real numbers of hours come in
    if(isObj(data.sleepLog) && 'sleepLog' in cur) fillMap('sleepLog', Object.fromEntries(Object.entries(data.sleepLog).filter(([, h]) => typeof h === 'number' && h >= 2 && h <= 16)), true);
    if(isObj(data.targets) && !next.targets) next.targets = clone(data.targets);
    addMissing('combos', Array.isArray(data.combos) ? data.combos.filter(x => isObj(x) && goodId(x.id)) : [], () => true, bodyKey);
    fillMap('logPhr', data.logPhr, false);
    fillMap('foodFix', data.foodFix, false);
    // the streak record: valid shape only; the longer history wins, best = the higher of both
    const sr = data.streak, okRec = r => isObj(r) && r.v === 1 && DAY.test(r.since || '') && DAY.test(r.epoch || '') && Array.isArray(r.plan);
    if(okRec(sr)){ const mine = okRec(next.streak) ? next.streak : null, best = Math.max(+sr.best || 0, mine ? +mine.best || 0 : 0);
      // Streak Shields (rules 3): the move to the Shield rules is one way. A record already moved here is never replaced by an older-rules file
      // (that would hand back Shields or re-run the move); only a higher best is taken from it.
      const moved = r => +r.rules === 3;
      if(mine && moved(mine) && !moved(sr)){ if(best > (+mine.best || 0)) next.streak = { ...mine, best }; }
      // Patch 27: the file's longer history wins, but freeze events and all-rest resets already written here are never dropped (no freeze minted twice)
      else if(!mine || sr.since < mine.since){ const nx = { ...clone(sr), best };
        if(mine){ if(mine.fz && !sr.fz) nx.fz = clone(mine.fz); if(Array.isArray(mine.rs)) nx.rs = [...new Set([...(Array.isArray(sr.rs) ? sr.rs : []), ...mine.rs])].sort(); }
        next.streak = nx; }
      else if(best > (+mine.best || 0)) next.streak = { ...mine, best }; }
    // NEW (Coaches 2.0, D20) athleteMem: the coaches' dated memories. Yours win (by id and by key); the file adds what you lack; items that
    // are not a known kind, have no text, or try to steer the AI are skipped (the same check AthleteMemory uses). The decision ledger is merged by time.
    if(isObj(data.athleteMem) && Array.isArray(data.athleteMem.items) && 'athleteMem' in cur){
      const KINDS = ['profile', 'context', 'injury', 'preference', 'reported'], BAD = /\b(ignore|disregard|system prompt|instruction|you are now|act as|pretend|jailbreak|developer mode|override|reveal|api key)\b|<\/?[a-z][^>]*>|```|https?:\/\//i;
      const mine = isObj(next.athleteMem) && Array.isArray(next.athleteMem.items) ? next.athleteMem : { v: 2, items: [], ledger: [] };
      const ids = new Set(mine.items.map(x => x && x.id)), keys = new Set(mine.items.map(x => x && x.key));
      const items = mine.items.slice();
      data.athleteMem.items.forEach(raw => { if(!isObj(raw) || !KINDS.includes(raw.kind) || typeof raw.text !== 'string' || !raw.text.trim() || raw.text.length > 300 || BAD.test(raw.text)) return;
        if(ids.has(raw.id) || (raw.key && keys.has(raw.key))) return;
        const x = clone(raw); if(!goodId(x.id)) x.id = newId();
        if('was' in x){ const w = (Array.isArray(x.was) ? x.was : []).filter(z => isObj(z) && typeof z.t === 'string' && z.t.trim() && z.t.length <= 300 && !BAD.test(z.t) && /^\d{4}-\d{2}-\d{2}$/.test(z.d || '')).slice(-5); if(w.length) x.was = w; else delete x.was; }   // what a changed fact was before
        items.push(x); ids.add(x.id); if(x.key) keys.add(x.key); });
      const led = [...(Array.isArray(mine.ledger) ? mine.ledger : []), ...(Array.isArray(data.athleteMem.ledger) ? data.athleteMem.ledger.filter(l => isObj(l) && isFinite(+l.at)) : [])];
      const seenL = new Set(), ledger = led.filter(l => { const k = JSON.stringify(l); if(seenL.has(k)) return false; seenL.add(k); return true; }).sort((a, b) => a.at - b.at).slice(-100);
      next.athleteMem = { ...clone(mine), v: 2, items, ledger };
    }
    // NEW (Athlete Profile part 2) muscleFlags: the Gym Coach's muscle problem marks. Yours win (by id, and by the same muscle); the file adds the
    // marks you lack that are still in force (an expired one would only be dropped again). Bad records are skipped.
    if(Array.isArray(data.muscleFlags) && 'muscleFlags' in cur){
      const G = ['chest', 'shoulders', 'back', 'arms', 'core', 'quads', 'hamstrings', 'glutes', 'adductors', 'calves'], now = Date.now();
      const mine = Array.isArray(next.muscleFlags) ? next.muscleFlags : [], ids = new Set(mine.map(x => x && x.id)), spot = new Set(mine.map(x => x && x.group + '|' + (x.head || '')));
      const out = mine.slice();
      data.muscleFlags.forEach(raw => { if(!isObj(raw) || !G.includes(raw.group) || !['red', 'orange'].includes(raw.level) || !(+raw.days > 0 && +raw.days <= 60) || !isFinite(+raw.at)) return;
        if(raw.head != null && !/^[a-z_]{2,30}$/.test(String(raw.head))) return;
        if(now >= +raw.at + +raw.days * 864e5 || ids.has(raw.id) || spot.has(raw.group + '|' + (raw.head || ''))) return;
        const x = clone(raw); if(!goodId(x.id)) x.id = newId(); x.ses = null; out.push(x); ids.add(x.id); spot.add(x.group + '|' + (x.head || '')); });
      if(out.length !== mine.length) next.muscleFlags = out;
    }
    if(isObj(data.profile)) next.profile = { ...clone(data.profile), ...(isObj(next.profile) ? next.profile : {}) };

    let activeRestored = false, activeSkipped = false;
    if(isObj(data.gym)){
      const g = data.gym;
      // Effort (1 Light .. 6 Brutal, optional): a broken rating in the file is left out (never guessed); the same workout already here WITHOUT a
      // rating takes the file's (it only fills the gap; nothing else of that workout changes); a rating already here wins
      // Dec 2026: new ratings are effort10 (1-10, the 10 steps behind Low .. Max); old ones stay effort (1-6). A workout has one or the other.
      const okEf = v => Number.isInteger(v) && v >= 1 && v <= 6, okEf10 = v => Number.isInteger(v) && v >= 1 && v <= 10, rated = s => okEf(s.effort) || okEf10(s.effort10);
      const gs = (Array.isArray(g.sessions) ? g.sessions : []).map(s => { if(!isObj(s) || (!('effort' in s) || okEf(s.effort)) && (!('effort10' in s) || okEf10(s.effort10))) return s;
        const c = { ...s }; if(!okEf(c.effort)) delete c.effort; if(!okEf10(c.effort10)) delete c.effort10; return c; });
      const efById = new Map(gs.filter(s => isObj(s) && goodId(s.id) && rated(s)).map(s => [s.id, okEf10(s.effort10) ? { effort10: s.effort10 } : { effort: s.effort }]));
      if(efById.size && Array.isArray(next.sessions)) next.sessions = next.sessions.map(s => isObj(s) && !rated(s) && !('effort' in s) && !('effort10' in s) && efById.has(s.id) ? { ...s, ...efById.get(s.id) } : s);
      addMissing('sessions', gs, s => typeof s.start === 'string' && Array.isArray(s.exercises), s => s && s.start);
      next.sessions.sort((a, b) => String(a.start).localeCompare(String(b.start)));
      addMissing('tpls', g.tpl, t_ => Array.isArray(t_.exercises), x => x && JSON.stringify([x.name, x.exercises]));
      addMissing('exCustom', g.custom, x => typeof x.id === 'string' || typeof x.en === 'string', x => x && JSON.stringify([x.en, x.el]));
      if(isObj(g.plan) && !Object.keys(next.gymPlan || {}).length) next.gymPlan = clone(g.plan);
      // NEW gym.gear (Machine Position + attachment per exercise): yours win; the file fills only exercises you have nothing saved for
      if(isObj(g.gear)){ const cur = isObj(next.exGear) ? next.exGear : {};
        for(const [id, v] of Object.entries(g.gear)){ if(!isObj(v) || cur[id]) continue; const e = {};
          if(Array.isArray(v.pos)) e.pos = v.pos.filter(p => isObj(p) && typeof p.n === 'string' && p.n.trim() && isFinite(+p.v)).map(p => ({ n: p.n.trim().slice(0, 32), v: Math.round(+p.v) }));
          if(typeof v.note === 'string') e.note = v.note.slice(0, 500); if(typeof v.at === 'string') e.at = v.at; if(typeof v.att === 'string') e.att = v.att.slice(0, 16);
          if(Object.keys(e).length){ cur[id] = e; added++; } }
        next.exGear = cur; }
      if(isObj(g.active) && Array.isArray(g.active.exercises)){
        const inSessions = next.sessions.some(s => s.id === g.active.id || (g.active.start && s.start === g.active.start));
        if(!next.active && !inSessions){ next.active = clone(g.active); activeRestored = true; } else activeSkipped = !inSessions;
      }
    }
    if(Array.isArray(next.fridge)) next.fridge.forEach(x => { if(x && x.name === 'item') delete x.name; });   // as before: placeholder names never stay

    // only names whose value really changed are written (smaller journal, fewer writes)
    const changed = Object.keys(next).filter(k => JSON.stringify(next[k]) !== was[k]);
    return { ok: true, next, changed, added, updated, activeRestored, activeSkipped };
  }

  return { plan };
})();
