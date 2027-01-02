// Athlete OS 2.0 · actions: every change a coach proposes, as a card with Discard / Apply (owner decision D18). Plain code, no AI.
// Food Track · Gym Buddy — plain browser script, after rechist.js. Used by Supervisor (the answer's "actions" field) and coach.js (shows the cards).
//
// The AI never writes saved data. Its answer may carry  "actions": [{ "id": <action id>, "args": {…}, "why": "one short line" }].
// For each one, plain code here checks it (the item exists, numbers in range, the day exists, never removes an allergy) BEFORE a card is shown;
// an invalid proposal is never shown, and the coach says plainly it could not do it. Only the card's Apply writes, through the owning feature's
// own data and save function (Store only), and Apply always leaves Undo. Ignored or Discarded = nothing happens.
// Registry entry: { coach: 'food' | 'gym' | 'both', desc (for the prompt), check(args) → { title, sub, body?, apply() → undo() | null } | { error } }.
// Never available, even with a card: deleting whole histories, backups, unrelated settings, the API key, removing allergies.

const AthleteActions = (() => {
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const g = n => { try{ return REF[n] ? REF[n]() : undefined; }catch(e){ return undefined; } };
  const REF = {
    dayLog: () => typeof dayLog !== 'undefined' ? dayLog : undefined, saveLog: () => typeof saveLog !== 'undefined' ? saveLog : undefined,
    groc: () => typeof groc !== 'undefined' ? groc : undefined, saveGroc: () => typeof saveGroc !== 'undefined' ? saveGroc : undefined,
    profile: () => typeof profile !== 'undefined' ? profile : undefined, saveProfile: () => typeof saveProfile !== 'undefined' ? saveProfile : undefined,
    targets: () => typeof targets !== 'undefined' ? targets : undefined,
    supps: () => typeof supps !== 'undefined' ? supps : undefined, suppLog: () => typeof suppLog !== 'undefined' ? suppLog : undefined,
    gymPlan: () => typeof gymPlan !== 'undefined' ? gymPlan : undefined, tpls: () => typeof tpls !== 'undefined' ? tpls : undefined, saveG: () => typeof saveG !== 'undefined' ? saveG : undefined,
    injFlags: () => typeof injFlags !== 'undefined' ? injFlags : undefined, injSave: () => typeof injSave !== 'undefined' ? injSave : undefined,
    renderAll: () => typeof renderAll !== 'undefined' ? renderAll : undefined, todayKey: () => typeof todayKey !== 'undefined' ? todayKey : undefined,
    nowHM: () => typeof nowHM !== 'undefined' ? nowHM : undefined, uid: () => typeof uid !== 'undefined' ? uid : undefined,
    weights: () => typeof weights !== 'undefined' ? weights : undefined, sessions: () => typeof sessions !== 'undefined' ? sessions : undefined,
  };
  const T = (k, o) => typeof t === 'function' ? t(k, o) : k;
  const redraw = () => { const r = g('renderAll'); try{ if(typeof r === 'function') r(); }catch(e){} };
  const profRedraw = () => { redraw(); try{ if(typeof AthleteContext !== 'undefined' && AthleteContext._clear) AthleteContext._clear(); if(typeof RecoveryPlus !== 'undefined' && RecoveryPlus.invalidate) RecoveryPlus.invalidate(); if(typeof ProfileUI !== 'undefined') ProfileUI.render(); }catch(e){} };
  const nm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const clean = (s, n) => String(s || '').replace(/<[^>]*>/g, '').replace(/[<>`{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 60);
  const r1 = v => Math.round(v * 10) / 10;
  const entryOf = (day, id) => { const l = (g('dayLog') || {})[day]; return Array.isArray(l) ? l.find(e => e && e.id === id) || null : null; };
  const scale = (e, x) => ({ ...e, amt: r1(e.amt * x), kcal: Math.round((e.kcal || 0) * x), p: r1((e.p || 0) * x), c: r1((e.c || 0) * x), f: r1((e.f || 0) * x),
    fib: r1((e.fib || 0) * x), na: Math.round((e.na || 0) * x), k: Math.round((e.k || 0) * x) });
  const amt = e => `${r1(e.amt)} ${e.unit || 'g'} · ${Math.round(e.kcal || 0)} kcal`;
  const WD = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

  const A = {
    // ---------------- Food Coach ----------------
    changeFood: { coach: 'food', desc: 'change the amount of a food already logged on any day {day, entry: the #id from the diary tool, amount: new amount in its unit}', check(a){
      const e = DAY.test(a.day || '') && entryOf(a.day, a.entry); if(!e) return { error: 'entry' };
      const n = +a.amount; if(!(n > 0 && n <= 5000 && e.amt > 0) || Math.abs(n - e.amt) < 1e-6) return { error: 'amount' };
      const after = scale(e, n / e.amt);
      return { title: T('actChangeFood', { n: e.name }), sub: T('actFromTo', { a: amt(e), b: amt(after) }), apply(){ const l = g('dayLog')[a.day], i = l.indexOf(e); if(i < 0) return null;
        l[i] = after; if(g('saveLog')() === false){ l[i] = e; return null; } redraw();
        return () => { const L = g('dayLog')[a.day] || [], k = L.indexOf(after); if(k > -1){ L[k] = e; g('saveLog')(); redraw(); } }; } }; } },
    changeNutrition: { coach: 'food', desc: 'correct the nutrition of a food already logged on any day, when the user says its numbers are wrong {day, entry: the #id from the diary tool, then only the ones that change as NEW TOTALS for that whole entry: kcal, protein, carbs, fat (grams); give kcal too when the macros change the calories}', check(a){
      const e = DAY.test(a.day || '') && entryOf(a.day, a.entry); if(!e) return { error: 'entry' };
      const F = { kcal: ['kcal', 5000, 0], protein: ['p', 1000, 1], carbs: ['c', 1000, 1], fat: ['f', 1000, 1] }, after = { ...e }, bits = [];
      for(const k of Object.keys(F)){ if(a[k] == null || a[k] === '') continue; const n = +a[k], [f, max, dec] = F[k]; if(!isFinite(n) || n < 0 || n > max) return { error: 'amount' };
        const x = dec ? r1(n) : Math.round(n); if(x !== (e[f] || 0)){ bits.push(`${k === 'kcal' ? 'Kcal' : k.charAt(0).toUpperCase() + k.slice(1)} ${T('actFromTo', { a: r1(e[f] || 0), b: x })}${k === 'kcal' ? '' : ' g'}`); after[f] = x; } }
      if(!bits.length) return { error: 'amount' };
      return { title: T('actChangeNutri', { n: e.name }), sub: bits.join(' · '), apply(){ const l = g('dayLog')[a.day], i = l.indexOf(e); if(i < 0) return null;
        l[i] = after; if(g('saveLog')() === false){ l[i] = e; return null; } redraw();
        return () => { const L = g('dayLog')[a.day] || [], k = L.indexOf(after); if(k > -1){ L[k] = e; g('saveLog')(); redraw(); } }; } }; } },
    deleteFood: { coach: 'food', desc: 'delete a food already logged on any day {day, entry: #id from the diary tool}', check(a){
      const e = DAY.test(a.day || '') && entryOf(a.day, a.entry); if(!e) return { error: 'entry' };
      return { title: T('actDeleteFood', { n: e.name }), sub: `${a.day} · ${amt(e)}`, apply(){ const l = g('dayLog')[a.day], i = l.indexOf(e); if(i < 0) return null;
        l.splice(i, 1); if(g('saveLog')() === false){ l.splice(i, 0, e); return null; } redraw();
        return () => { const L = g('dayLog')[a.day] = g('dayLog')[a.day] || []; if(!L.includes(e)){ L.splice(Math.min(i, L.length), 0, e); g('saveLog')(); redraw(); } }; } }; } },
    moveFood: { coach: 'food', desc: 'move a logged food to another day {day, entry: #id, to: "YYYY-MM-DD"} (e.g. a late-night snack to yesterday)', check(a){
      const e = DAY.test(a.day || '') && entryOf(a.day, a.entry); if(!e) return { error: 'entry' };
      if(!DAY.test(a.to || '') || a.to === a.day || a.to > g('todayKey')()) return { error: 'day' };
      return { title: T('actMoveFood', { n: e.name }), sub: T('actFromTo', { a: a.day, b: a.to }), apply(){ const D = g('dayLog'), l = D[a.day], i = l ? l.indexOf(e) : -1; if(i < 0) return null;
        l.splice(i, 1); const L = D[a.to] = D[a.to] || []; L.push(e); if(g('saveLog')() === false){ L.splice(L.indexOf(e), 1); l.splice(i, 0, e); return null; } redraw();
        return () => { const L2 = D[a.to] || [], k = L2.indexOf(e); if(k > -1){ L2.splice(k, 1); (D[a.day] = D[a.day] || []).splice(Math.min(i, D[a.day].length), 0, e); g('saveLog')(); redraw(); } }; } }; } },
    addShopping: { coach: 'food', desc: 'add items to the shopping list {items: ["name", …]} (max 15)', check(a){
      const have = new Set((g('groc') || []).map(x => nm(x.name))), items = (Array.isArray(a.items) ? a.items : []).map(x => clean(x, 40)).filter(x => x && !have.has(nm(x)) && (have.add(nm(x)), true))
        .filter(x => typeof AthleteGuard === 'undefined' || !AthleteGuard.foodHits(x).length).slice(0, 15);   // part 2: nothing on the allergy / avoid list goes on the list
      if(!items.length || !g('groc')) return { error: 'items' };
      return { title: T('actShop', { n: items.length }), sub: items.join(', '), apply(){ const G = g('groc'), add = items.map(n => ({ id: g('uid')(), name: n })); G.push(...add);
        if(g('saveGroc')() === false){ add.forEach(x => G.splice(G.indexOf(x), 1)); return null; } redraw();
        return () => { add.forEach(x => { const k = G.indexOf(x); if(k > -1) G.splice(k, 1); }); g('saveGroc')(); redraw(); }; } }; } },
    addAllergy: { coach: 'food', desc: 'add an allergy or a food they avoid to the official food rules (Fill My Macros, Fridge AI and every coach follow it) {allergy: "name"} or {avoid: "name"}; never removes one', check(a){
      const al = clean(a.allergy, 40), av = clean(a.avoid, 40); if(!al && !av) return { error: 'items' }; const P = g('profile'); if(!P) return { error: 'items' };
      const fp = P.foodPrefs || { allergies: [], allergyText: '', avoid: [], avoidText: '' }, key = al ? 'allergyText' : 'avoidText', word = al || av;
      if(nm(fp[key] || '').split(/[,;\n]/).map(s => s.trim()).includes(nm(word))) return { error: 'have' };
      return { title: T(al ? 'actAllergy' : 'actAvoid', { n: word }), sub: T('actAllergySub'), apply(){ const P2 = g('profile'), was = P2.foodPrefs ? JSON.parse(JSON.stringify(P2.foodPrefs)) : undefined;
        const f = P2.foodPrefs = Object.assign({ allergies: [], allergyText: '', avoid: [], avoidText: '' }, P2.foodPrefs || {}); f[key] = [f[key], word].filter(Boolean).join(', ');
        if(g('saveProfile')() === false){ if(was) P2.foodPrefs = was; else delete P2.foodPrefs; return null; } redraw();
        return () => { if(was) P2.foodPrefs = was; else delete P2.foodPrefs; g('saveProfile')(); redraw(); }; } }; } },
    // Coaches 3.0 B6: the goal weight, only when the user says a number they want to reach (kept in the profile; the coaches use it for the goal timeline)
    setGoalWeight: { coach: 'both', desc: 'save the goal body weight the user says they want to reach {kg} (in kg, 30-300; only when they state a number; {kg: 0} removes it when they ask)', check(a){
      const P = g('profile'); if(!P) return { error: 'bad' }; const kg = Math.round(+a.kg * 10) / 10, off = +a.kg === 0;
      if(!off && !(kg >= 30 && kg <= 300)) return { error: 'amount' }; if(off && !P.goalWeight) return { error: 'have' }; if(!off && P.goalWeight && +P.goalWeight.kg === kg) return { error: 'have' };
      const W = x => typeof bwOut === 'function' && typeof bwU === 'function' ? `${bwOut(x)} ${bwU()}` : `${x} kg`;
      let sub = ''; if(!off) try{ sub = typeof CoachThinks !== 'undefined' && typeof AthleteState !== 'undefined' ? (CoachThinks.goalText(AthleteState.goalEta(kg)) || {}).text || '' : ''; }catch(e){}
      return { title: off ? T('actGoalWOff') : T('actGoalW', { n: W(kg) }), sub, apply(){ const P2 = g('profile'), was = P2.goalWeight ? JSON.parse(JSON.stringify(P2.goalWeight)) : undefined;
        if(off) delete P2.goalWeight; else P2.goalWeight = { kg, at: typeof todayKey === 'function' ? todayKey() : new Date().toLocaleDateString('en-CA') };
        if(g('saveProfile')() === false){ if(was) P2.goalWeight = was; else delete P2.goalWeight; return null; } redraw();
        return () => { if(was) P2.goalWeight = was; else delete P2.goalWeight; g('saveProfile')(); redraw(); }; } }; } },
    // Athlete Tree step 4: what they say in the chat that belongs in a log (weigh-in, last night's sleep, how hard a workout felt)
    logWeight: { coach: 'both', desc: 'save a weigh-in the user tells you {kg (convert lb to kg), day: "YYYY-MM-DD" (default today)}; only a weight they say they measured, never a guess or a goal', check(a){
      const W0 = g('weights'), td = g('todayKey')(), day = a.day == null || a.day === '' ? td : a.day, kg = r1(+a.kg); if(!W0) return { error: 'bad' }; if(!DAY.test(day) || day > td || day < back(366)) return { error: 'day' };
      if(!(kg > 30 && kg < 300)) return { error: 'amount' }; if(+W0[day] === kg) return { error: 'have' };
      const ds = Object.keys(W0).filter(d => DAY.test(d) && +W0[d] > 30 && d !== day).sort(), last = ds[ds.length - 1], put = v => { const X = g('weights'), tg = g('targets'); if(v == null) delete X[day]; else X[day] = v; Store.save('weights', X);
        const n = Object.keys(X).filter(d => DAY.test(d) && +X[d] > 30).sort().pop(); if(tg && n){ tg.bw = +X[n]; Store.save('targets', tg); } profRedraw(); };   // the same two places the weigh-in window writes
      return { title: T('actWeigh', { w: W(kg), d: day === td ? T('actToday') : dShow(day) }), sub: W0[day] != null ? T('actWas', { x: W(+W0[day]) }) : last ? T('whyWeight', { w: W(+W0[last]), d: dShow(last) }) : '', ref: `${kg} kg ${day}`,
        apply(){ const X = g('weights'), was = X[day] == null ? null : X[day], tg = g('targets'), bw = tg && tg.bw; put(kg); return () => { put(was); const t2 = g('targets'); if(t2 && bw !== undefined){ t2.bw = bw; Store.save('targets', t2); } }; } }; } },
    logSleep: { coach: 'both', desc: 'save the hours they slept, when they say it {hours, day: "YYYY-MM-DD" = the morning they woke up (default today)}', check(a){
      if(typeof sleepPut !== 'function') return { error: 'bad' }; const td = g('todayKey')(), day = a.day == null || a.day === '' ? td : a.day, h = Math.round(+a.hours * 2) / 2; if(!DAY.test(day) || day > td || day < back(60)) return { error: 'day' };
      if(!(h >= 2 && h <= 16)) return { error: 'amount' }; const was = sleepLog[day]; if(was != null && +was === h) return { error: 'have' };
      return { title: T('actSleep', { h, d: day === td ? T('actLastNight') : dShow(day) }), sub: was != null ? T('actWas', { x: T('actHours', { h: was }) }) : '', ref: `${h} h ${day}`, apply(){ const w = sleepPut(day, h); profRedraw(); return () => { sleepPut(day, w); profRedraw(); }; } }; } },
    logEffort: { coach: 'gym', desc: 'rate how hard a finished workout felt, when they say it {level: "low" | "medium" | "high" | "very high" | "max", date: "YYYY-MM-DD" (default their last workout)}', check(a){
      const S = g('sessions'); if(!Array.isArray(S) || typeof effortPut !== 'function') return { error: 'bad' }; const i = ['low', 'medium', 'high', 'very high', 'max'].indexOf(String(a.level || '').toLowerCase().replace(/[_-]/g, ' ').trim()); if(i < 0) return { error: 'amount' };
      const day = s => s.date || String(s.start || '').slice(0, 10), l = S.filter(s => s && (!DAY.test(a.date || '') || day(s) === a.date)).sort((x, y) => String(x.start || day(x)).localeCompare(String(y.start || day(y)))), s = l[l.length - 1]; if(!s) return { error: 'entry' };
      const was = RecoveryCore.effortOf(s), v = (i + 1) * 2; if(was && RecoveryCore.effortWord(was) === i + 1) return { error: 'have' };
      return { title: T('actEffort', { n: clean(s.name, 40) || T('tabGym'), l: T(EFFORT_KEYS[i]) }), sub: dShow(day(s)) + (was ? ' · ' + T('actWas', { x: T(efWordKey(was)) }) : ''), ref: `${a.level} ${day(s)}`, apply(){ const w = effortPut(s.id, v); if(!w) return null; profRedraw(); return () => { effortPut(s.id, w); profRedraw(); }; } }; } },
    // Away Mode (js/away.js): the user says they are travelling, on holiday or sick (or were, or are back)
    awayMode: { coach: 'both', desc: 'pause the normal routine when the user says they are travelling / on holiday / away from home (why: "travel") or sick (why: "sick") {why, from: "YYYY-MM-DD" (first day, today or earlier; ask or use today), to: "YYYY-MM-DD" (last day, only when it is already over)}; {back: true} when they say they are home / well again. Missed workouts, supplements and food in that time then never count against their profile', check(a){
      if(typeof Away === 'undefined') return { error: 'bad' }; const td = g('todayKey')(), cur = Away.now();
      if(a.back === true){ if(!cur) return { error: 'have' }; return { title: T('awBack'), sub: T('awOnQ', { d: Away.day(cur.from) }), apply: () => Away.stop() }; }
      const why = a.why === 'sick' ? 'sick' : a.why === 'travel' ? 'travel' : null, from = DAY.test(a.from || '') ? a.from : td, to = DAY.test(a.to || '') ? a.to : null; if(!why) return { error: 'bad' };
      if(from > td || (to && (to > td || to < from))) return { error: 'day' }; if(cur && !to && cur.why === why && from >= cur.from) return { error: 'have' };
      return { title: T('awTitle') + ' · ' + T('awWhy_' + why), sub: `${Away.day(from)}${to ? ' – ' + Away.day(to) : ' –'}`, body: `<p class="hint">${T('awSub')}</p>`, apply: () => Away.start(why, from, to) }; } },
    // Coaches 3.0 C13: a strength goal, only when the user states one in this chat ("100 kg bench by summer"); tracked with an honest timeline
    setStrengthGoal: { coach: 'gym', desc: 'save a strength goal the user states in this chat {exercise: exact library name, kg, reps (default 1), by: "YYYY-MM-DD" (only if they say when)}; only when they say one; {exercise, kg: 0} removes it when they ask', check(a){
      const P = g('profile'); if(!P || typeof exByName !== 'function') return { error: 'bad' }; const ex = exByName(String(a.exercise || '')); if(!ex) return { error: 'entry' };
      const L = Array.isArray(P.strengthGoals) ? P.strengthGoals : [], has = L.find(x => x && x.exId === ex.id), off = +a.kg === 0, kg = Math.round(+a.kg * 2) / 2, reps = Math.max(1, Math.min(12, Math.round(+a.reps || 1)));
      if(off && !has) return { error: 'have' }; if(!off && !(kg > 0 && kg <= 500)) return { error: 'amount' };
      const td = g('todayKey')(), by = DAY.test(a.by || '') && a.by > td && a.by <= String(+td.slice(0, 4) + 3) + td.slice(4) ? a.by : null;
      if(!off && has && +has.kg === kg && (+has.reps || 1) === reps && (has.by || null) === by) return { error: 'have' };
      const n = typeof exName === 'function' ? exName(ex.id) : ex.en, goal = { exId: ex.id, kg, reps, ...(by ? { by } : {}), at: td };
      let sub = ''; if(!off) try{ sub = typeof CoachThinks !== 'undefined' && CoachThinks.strengthText && typeof AthleteState !== 'undefined' ? CoachThinks.strengthText(AthleteState.strengthEta(goal)) || '' : ''; }catch(e){}
      return { title: off ? T('actSGoalOff', { n }) : T('actSGoal', { n, w: reps > 1 ? `${kg} kg × ${reps}` : `${kg} kg` }), sub, ref: n, apply(){ const P2 = g('profile'), was = P2.strengthGoals ? JSON.parse(JSON.stringify(P2.strengthGoals)) : undefined;
        const nx = (Array.isArray(P2.strengthGoals) ? P2.strengthGoals : []).filter(x => x && x.exId !== ex.id); if(!off) nx.push(goal); if(nx.length) P2.strengthGoals = nx.slice(-3); else delete P2.strengthGoals;
        if(g('saveProfile')() === false){ if(was) P2.strengthGoals = was; else delete P2.strengthGoals; return null; } redraw();
        return () => { if(was) P2.strengthGoals = was; else delete P2.strengthGoals; g('saveProfile')(); redraw(); }; } }; } },
    setTargets: { coach: 'food', desc: 'new daily targets {gym: {k, p, c, f}, rest: {k, p, c, f}} (kcal, protein, carbs, fat in g; only the day types you change)', check(a){
      const tg = g('targets'); if(!tg) return { error: 'targets' };
      const ok = x => x && [x.k, x.p, x.c, x.f].every(v => isFinite(+v)) && +x.k >= 1000 && +x.k <= 6000 && +x.p >= 30 && +x.p <= 400 && +x.c >= 0 && +x.c <= 900 && +x.f >= 20 && +x.f <= 300;
      const next = {}; ['gym', 'rest'].forEach(k => { if(a[k] != null){ if(!ok(a[k])) next.bad = true; else next[k] = { ...(tg[k] || {}), k: Math.round(+a[k].k), p: Math.round(+a[k].p), c: Math.round(+a[k].c), f: Math.round(+a[k].f) }; } });
      if(next.bad || (!next.gym && !next.rest)) return { error: 'amount' };
      const line = (w, x) => x ? `${T(w)} ${x.k} kcal · P ${x.p} · C ${x.c} · F ${x.f}` : '';
      return { title: T('actTargets'), sub: [line('actGymDay', next.gym), line('actRestDay', next.rest)].filter(Boolean).join(' / '), apply(){ const was = JSON.parse(JSON.stringify(g('targets'))), cur = g('targets');
        // Coaches 3.0 B2: through targetsStamp, like every other target change, so past days keep the targets they had (targetFor reads tg.hist)
        const nt = { ...cur, ...(next.gym ? { gym: next.gym } : {}), ...(next.rest ? { rest: next.rest } : {}) }, st = typeof targetsStamp === 'function' ? targetsStamp(was, nt) : nt;
        Object.keys(cur).forEach(k => delete cur[k]); Object.assign(cur, st); if(!Store.save('targets', cur)){ Object.keys(cur).forEach(k => delete cur[k]); Object.assign(cur, was); return null; } redraw();
        return () => { const c2 = g('targets'); Object.keys(c2).forEach(k => delete c2[k]); Object.assign(c2, was); Store.save('targets', c2); redraw(); }; } }; } },
    logSupplement: { coach: 'food', desc: 'tick a supplement as taken {name, day (default today)}', check(a){
      const s = (g('supps') || []).find(x => nm(x.name) === nm(a.name)) || (g('supps') || []).find(x => nm(x.name).includes(nm(a.name)) && nm(a.name).length > 2); if(!s) return { error: 'entry' };
      const day = DAY.test(a.day || '') ? a.day : g('todayKey')(); if(day > g('todayKey')()) return { error: 'day' };
      return { title: T('actSupp', { n: s.name }), sub: day, apply(){ const L = g('suppLog'), d = L[day] = L[day] || {}, was = JSON.stringify(d); d.takes = d.takes || {}; const nt = [...(d.takes[s.id] || []), g('nowHM')()].sort(); if(typeof MealLog !== 'undefined') MealLog.supp(d, day, s.id, d.takes[s.id], nt); d.takes[s.id] = nt; if(d.ans === 'no') delete d.ans;
        if(!Store.save('suppLog', L)){ L[day] = JSON.parse(was); return null; } redraw();
        return () => { L[day] = JSON.parse(was); Store.save('suppLog', L); redraw(); }; } }; } },
    // ---------------- Gym Coach ----------------
    setWeekPlan: { coach: 'gym', desc: 'set the weekly plan {days: {"Mon": "<saved workout name>" | "rest" | "none", …}} (only the days you change)', check(a){
      const P = g('gymPlan'), TP = g('tpls') || []; if(!P || !a.days || typeof a.days !== 'object') return { error: 'items' };
      const ch = []; for(const [k, v] of Object.entries(a.days).slice(0, 7)){ const wd = WD[nm(k).slice(0, 3)]; if(wd == null) return { error: 'day' };
        const val = nm(v); const tp = val === 'rest' || val === 'none' ? null : TP.find(x => nm(x.name) === val); if(!tp && val !== 'rest' && val !== 'none') return { error: 'entry' };
        ch.push({ wd, tpl: val === 'rest' ? 'rest' : val === 'none' ? null : tp.id, label: tp ? tp.name : T(val === 'rest' ? 'actRest' : 'actNone'), k }); }
      if(!ch.length) return { error: 'items' };
      return { title: T('actPlan'), sub: ch.map(c => `${c.k}: ${c.label}`).join(' · '), body: typeof gcPlanCheck === 'function' ? gcPlanCheck(ch) : '', apply(){   // item 16: injuries + recovery checked before Apply
        const was = JSON.parse(JSON.stringify(P));
        ch.forEach(c => { if(c.tpl) P[c.wd] = { ...(P[c.wd] || {}), tpl: c.tpl }; else delete P[c.wd]; }); if(g('saveG')('plan') === false){ Object.keys(P).forEach(k => delete P[k]); Object.assign(P, was); return null; } redraw();
        return () => { Object.keys(P).forEach(k => delete P[k]); Object.assign(P, was); g('saveG')('plan'); redraw(); }; } }; } },
    saveWorkout: { coach: 'gym', desc: 'save a workout to their saved workouts {name, type: push|pull|legs|upper|lower|full, exercises: [{name: exact library name, sets, reps: "8-12", rest: seconds}]} — use several (plus setWeekPlan) for a multi-week programme (for a deload week use lightWeek); a warm-up set is just an extra light set in the plan', check(a){
      if(typeof gcWorkout !== 'function') return { error: 'bad' }; const r = gcWorkout({ name: clean(a.name, 40), type: a.type, exercises: Array.isArray(a.exercises) ? a.exercises.slice(0, 10) : [] }); if(!r || !r.tpl) return { error: 'entry' };
      const tp = r.tpl, names = tp.exercises.map(e => `${typeof exName === 'function' ? exName(e.exId) : e.exId} ${e.sets}×${e.reps}`).join(', ');
      return { title: T('actSaveWk', { n: tp.name }), ref: tp.name, sub: names, body: typeof gcRecCheck === 'function' ? gcRecCheck(tp.exercises) : '', apply(){ const TP = g('tpls'); if(!TP) return null; const x = { ...JSON.parse(JSON.stringify(tp)), id: g('uid')() }; TP.push(x);
        if(g('saveG')('tpl') === false){ TP.splice(TP.indexOf(x), 1); return null; } redraw();
        return () => { const k = TP.indexOf(x); if(k > -1){ TP.splice(k, 1); g('saveG')('tpl'); redraw(); } }; } }; } },
    lightWeek: { coach: 'gym', desc: 'turn their Light Week on or off {on: true|false}: 7 days with about 60% of the sets and about 10% less weight in every workout they start, and nothing from it is judged. Offer it when they are worn down, come back from being ill, or ask for a deload; prefer it to saving lighter copies of workouts', check(a){
      if(typeof lightWk !== 'function' || typeof setLightWk !== 'function') return { error: 'bad' }; const on = a.on !== false && a.on !== 'false'; if(on === !!lightWk()) return { error: 'entry' };
      return { title: T(on ? 'actLwOn' : 'actLwOff'), sub: T(on ? 'lwOff' : 'actLwOffSub'), apply(){ const was = profile.lightWk; if(!setLightWk(on)) return null; redraw();
        return () => { if(was) profile.lightWk = was; else delete profile.lightWk; saveProfile(); redraw(); }; } }; } },
    // Recorder 1.0 step 4: the same swap in the last 3 workouts → put it in the saved workout. Only offered by the check-in `swapplan` (quiet: the AI does not list it)
    swapInPlan: { coach: 'gym', quiet: true, desc: 'swap one exercise in a saved workout {tpl, from, to}', check(a){
      const TP = g('tpls') || [], tp = TP.find(x => x.id === a.tpl), e = tp && tp.exercises.find(x => x.exId === a.from); if(!e || !a.to || tp.exercises.some(x => x.exId === a.to)) return { error: 'entry' };
      return { title: T('actSwapPlan', { n: tp.name }), ref: tp.name, sub: T('actSwapPlanSub', { a: exName(a.from), b: exName(a.to) }), body: typeof gcRecCheck === 'function' ? gcRecCheck([{ exId: a.to }]) : '', apply(){ const was = { ...e }; e.exId = a.to; if(e.uni && typeof isUni === 'function' && !isUni(a.to)) delete e.uni; ['att', 'cv'].forEach(k => delete e[k]);
        const back = () => { Object.keys(e).forEach(k => delete e[k]); Object.assign(e, was); }; if(g('saveG')('tpl') === false){ back(); return null; } redraw(); return () => { back(); g('saveG')('tpl'); redraw(); }; } }; } },
    // Meal Rhythm step 4: the hour they really take a supplement becomes its set time. Only offered by the check-in `supptime` (quiet: the AI does not list it)
    setSuppTime: { coach: 'food', quiet: true, desc: 'set the usual time of a supplement {id, time}', check(a){ const find = () => (g('supps') || []).find(x => x.id === a.id), s = find(), m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(a.time || ''); if(!s || !m || s.usualTime === a.time) return { error: 'entry' };
      const n = typeof suppName === 'function' ? suppName(s) : s.name, c = h => h ? (typeof fmtClock === 'function' ? fmtClock(h) : h) : '–';
      return { title: T('actSuppTime', { n }), ref: s.name, sub: T('actSuppTimeSub', { a: c(s.usualTime), b: c(a.time) }), apply(){ const z = find(); if(!z) return null; const was = { usualTime: z.usualTime, times: z.times }, x = +m[1] * 60 + +m[2], back = () => { Object.keys(was).forEach(k => { if(was[k] === undefined) delete z[k]; else z[k] = was[k]; }); };
        z.usualTime = a.time; if(!(z.times || []).some(k => k === 'pre' || k === 'post') && typeof grpOfTime === 'function') z.times = [{ morning: 'morning', midday: 'lunch', evening: 'dinner', bed: 'bed' }[grpOfTime(x / 60)] || 'any']; z.updatedAt = new Date().toISOString();
        if(saveSupps() === false){ back(); return null; } redraw(); return () => { back(); saveSupps(); redraw(); }; } }; } },
    // Meal Rhythm step 5: one small thing to try. Writes nothing but the coaches' own history of cards (the ledger); MealFlow.trial() checks the next workouts, the check-in `mealtry` asks how it went
    tryMeal: { coach: 'both', desc: 'when you suggest ONE small change in how they eat because of how they feel or perform, offer it as a trial the app then follows up {what: "before" (some carbs in the 3 hours before training) | "gap" (two hours or more between a real meal and training) | "earlier" (more of the day\'s food before 17:00) | "protein" (protein in three or more meals)}; never for eating less or skipping a meal, never after a red flag, and not when one is already running', check(a){ const w = String(a.what || ''); if(typeof MealFlow === 'undefined' || !MealFlow.TRY.includes(w)) return { error: 'entry' }; const x = MealFlow.trial(); if(x && x.what === w) return { error: 'entry' };
      return { title: T('actTry_' + w), ref: w, sub: T('actTrySub'), apply(){ return () => {}; } }; } },
    reportSoreness: { coach: 'both', desc: 'when the user says a muscle feels different from what RECOVERY+ shows (e.g. "legs still wrecked" while it says ready, or fresh while it says recovering), offer a soreness slider card {group: chest|shoulders|back|arms|core|quads|hamstrings|glutes|adductors|calves|legs}; their rating adjusts the RECOVERY+ estimate for 1-2 days (bounded)', check(a){
      const G = ['chest', 'shoulders', 'back', 'arms', 'core', 'quads', 'hamstrings', 'glutes', 'adductors', 'calves', 'legs'], grp = nm(a.group).replace(/\s+/g, '_'); if(!G.includes(grp)) return { error: 'entry' };
      if(typeof AthleteMemory === 'undefined') return { error: 'bad' };
      return soreSpec(grp); } },
    markHealed: { coach: 'gym', desc: 'clear a muscle problem mark because the user says it is better {muscle}', check(a){
      const F = g('injFlags') || [], q = nm(a.muscle).replace(/\s+/g, '_'), f = F.find(x => nm(x.head || '') === q || nm(x.group) === q || (q.length > 3 && nm((x.head || '') + ' ' + x.group).includes(q)));
      if(!f) return healedSaid(a);   // part 2 (one injury list): an injury they told a coach about, with no mark
      return { title: T('actHealed', { n: f.head || f.group }), sub: T('actHealedSub'), apply(){ const L = g('injFlags'), i = L.indexOf(f); if(i < 0) return null; L.splice(i, 1); g('injSave')(); redraw();
        return () => { const L2 = g('injFlags'); if(!L2.includes(f)){ L2.push(f); g('injSave')(); redraw(); } }; } }; } },
    // ---------------- Athlete Profile part 7 ----------------
    addMark: { coach: 'gym', desc: 'mark a muscle problem the user describes (pain, strain, cramp, possible injury) on the RECOVERY+ map so workouts avoid it {muscle: chest|shoulders|back|arms|core|quads|hamstrings|glutes|adductors|calves, level: "orange" (strain / cramp, 1-5 days) | "red" (likely injury: sudden sharp pain, a pop, swelling; 3-14 days), days} — only for a problem they have now, never for normal soreness (use reportSoreness)', check(a){
      const G = ['chest', 'shoulders', 'back', 'arms', 'core', 'quads', 'hamstrings', 'glutes', 'adductors', 'calves'], grp = nm(a.muscle).replace(/\s+/g, '_');
      if(!G.includes(grp) || typeof injMark !== 'function') return { error: 'entry' };
      const red = a.level === 'red', d = Math.round(+a.days), days = red ? (d >= 3 && d <= 14 ? d : 7) : (d >= 1 && d <= 5 ? d : 2), part = { group: grp };
      const name = typeof injName === 'function' ? injName(part) : grp, live = typeof active !== 'undefined' && !!active;
      return { title: T('injMarkQ', { m: name }), sub: T(red ? 'injRiskT' : 'injMinorT') + ' · ' + T('injMarkDays', { d: days }) + (live ? ' · ' + T('injAfter') : ''), ref: grp,
        apply(){ return injMark(part, red ? 'red' : 'orange', days); } }; } },
    saveToProfile: { coach: 'both', desc: 'save a plain fact the user stated about themselves to their Athlete Profile {field: "experience" (new = under a year|mid = about a year|some = 1-3 years|years = over 3 years) | "trainAt" (gym|home|both) | "limits" (an injury or limit in their words, max 100 letters) | "age" (13-100) | "height" (cm, 120-230), value} — only what they clearly said; never guess, never stress or mood', check(a){
      const P = g('profile'); if(!P || !g('saveProfile')) return { error: 'bad' }; const f = String(a.field || ''), v = a.value;
      const SET = { experience: ['expSelf', ['new', 'mid', 'some', 'years']], trainAt: ['trainAt', ['gym', 'home', 'both']] }; let key, val, show;
      if(SET[f]){ val = nm(v); if(!SET[f][1].includes(val)) return { error: 'entry' }; key = SET[f][0];
        show = T({ new: 'apExpNew', mid: 'apExpMid', some: 'apExpSome', years: 'apExpYears', gym: 'apAtGym', home: 'apAtHome', both: 'apAtBoth' }[val]); }
      else if(f === 'age'){ val = Math.round(+v); if(!(val >= 13 && val <= 100)) return { error: 'entry' }; key = 'age'; show = String(val); }
      else if(f === 'height'){ val = Math.round(+v); if(!(val >= 120 && val <= 230)) return { error: 'entry' }; key = 'height'; show = typeof hOut === 'function' ? String(hOut(val)) : val + ' cm'; }
      else if(f === 'limits'){ const add = clean(v, 100); if(add.length < 3) return { error: 'entry' }; const was = String(P.limits || '');
        if(nm(was).includes(nm(add))) return { error: 'have' }; key = 'limits'; val = (was ? was + '; ' : '') + add; if(val.length > 200) return { error: 'entry' }; show = add; }
      else return { error: 'entry' };
      if(P[key] === val) return { error: 'have' };
      const lbl = { expSelf: 'apExp', trainAt: 'apWhere', age: 'apAge', height: 'apHeight', limits: 'apLimits' }[key];
      return { title: T('actProf', { f: T(lbl) }), sub: show, ref: key, apply(){ const Q = g('profile'), had = Object.prototype.hasOwnProperty.call(Q, key), old = Q[key];
        Q[key] = val; if(g('saveProfile')() === false){ if(had) Q[key] = old; else delete Q[key]; return null; } profRedraw();
        return () => { const Z = g('profile'); if(had) Z[key] = old; else delete Z[key]; g('saveProfile')(); profRedraw(); }; } }; } },
    fixWorkout: { coach: 'gym', desc: 'correct a workout already logged, when the user says it was logged wrong: one set {date: "YYYY-MM-DD", exercise: exact library name, set: number (1 = first set of that exercise), kg, reps}, remove that set {date, exercise, set, remove: true}, or EVERY set of that exercise that day by the same kg {date, exercise, addKg: number, e.g. 10 when they left the 10 kg bar out of that day, -10 when they counted it twice}; one card per day; records, ranks and recovery are worked out again', check(a){
      const S = g('sessions'); if(!Array.isArray(S) || typeof heCommit !== 'function' || typeof heCheck !== 'function' || !DAY.test(a.date || '')) return { error: 'entry' };
      const ex = typeof exByName === 'function' ? exByName(clean(a.exercise, 60)) : null; if(!ex) return { error: 'entry' };
      const day = s => s && (s.date || String(s.start || '').slice(0, 10)), hits = S.filter(s => day(s) === a.date && (s.exercises || []).some(x => x.exId === ex.id));
      if(hits.length !== 1) return { error: 'entry' };   // none, or two workouts that day with it: never guess which
      const orig = hits[0], xi = orig.exercises.findIndex(x => x.exId === ex.id), x = orig.exercises[xi];
      // owner, 10 Dec 2026: the bar weight left out of a whole day ("I forgot the EZ bar on 1 Dec") is one card for every set, not one per set
      if(a.set == null && a.addKg != null){ const add = Math.round(+a.addKg * 4) / 4; if(!add || !isFinite(add) || Math.abs(add) > 50) return { error: 'entry' };
        const d = JSON.parse(JSON.stringify(orig)), ds = d.exercises[xi].sets, idx = ds.map((z, i) => i).filter(i => !ds[i].skip && ds[i].w !== '' && ds[i].w != null && isFinite(+ds[i].w));
        if(!idx.length || idx.some(i => +ds[i].w + add < 0)) return { error: 'entry' };
        const top = Math.max(...idx.map(i => +ds[i].w)); idx.forEach(i => { ds[i] = { ...ds[i], w: String(+ds[i].w + add) }; });
        d.exercises.forEach(y => y.sets.forEach(z => { z.done = true; }));
        if(heCheck(d, undefined)) return { error: 'entry' };
        const nameX = typeof exName === 'function' ? exName(ex.id) : ex.id, snap = JSON.stringify(orig.exercises);
        return { title: T('actFixWk', { n: nameX, d: dShow(a.date) }), sub: T('actFixAll', { n: idx.length, k: (add > 0 ? '+' : '') + add, a: top, b: top + add }), ref: nameX,
          apply(){ const cur = (g('sessions') || []).find(s => s.id === orig.id); if(!cur || JSON.stringify(cur.exercises) !== snap) return null;
            const r = heCommit(cur, d, '', undefined); return r && !r.same ? r.undo : null; } }; }
      const si = Math.round(+a.set) - 1, set = x && x.sets[si];
      if(!set || set.skip || set.side || set.drop) return { error: 'entry' };   // Left / Right pairs and drop stages: the Edit Workout window
      const d = JSON.parse(JSON.stringify(orig)), ds = d.exercises[xi].sets; let after;
      if(a.remove === true){ if(ds.length < 2 && d.exercises.filter(y => y.sets.length).length < 2) return { error: 'entry' }; ds.splice(si, 1); after = T('actFixDel'); }
      else { const kg = a.kg == null || a.kg === '' ? +set.w : +a.kg, reps = a.reps == null || a.reps === '' ? +set.r : Math.round(+a.reps);
        if(kg === +set.w && reps === +set.r) return { error: 'have' }; ds[si] = { ...ds[si], w: String(kg), r: String(reps) }; after = `${kg} kg × ${reps}`; }
      d.exercises.forEach(y => y.sets.forEach(z => { z.done = true; }));
      if(heCheck(d, undefined)) return { error: 'entry' };
      const nameX = typeof exName === 'function' ? exName(ex.id) : ex.id, snap = JSON.stringify(orig.exercises);
      return { title: T('actFixWk', { n: nameX, d: dShow(a.date) }), sub: T('actFixSet', { n: si + 1, a: `${+set.w} kg × ${+set.r}`, b: after }), ref: nameX,
        apply(){ const cur = (g('sessions') || []).find(s => s.id === orig.id); if(!cur || JSON.stringify(cur.exercises) !== snap) return null;   // changed since: stale
          const r = heCommit(cur, d, '', undefined); return r && !r.same ? r.undo : null; } }; } },
    // ---------------- both coaches: their own style (tone only, checked by Persona.checkStyle) ----------------
    setStyle: { coach: 'both', desc: 'change a coach\'s personality style because the user asked {coach: "food" | "gym", name: "short name", text: "how to talk, tone only, max 280 letters"} (no explicit content, swearing or insults; never changes rules)', check(a){
      if(typeof Persona === 'undefined') return { error: 'bad' }; const coach = a.coach === 'gym' ? 'gym' : a.coach === 'food' ? 'food' : null; if(!coach) return { error: 'bad' };
      const c = Persona.checkStyle(a.text, a.name); if(!c.ok) return { error: c.why };
      return { title: T('actStyle', { c: T(coach === 'gym' ? 'coachGym' : 'coachFood'), n: c.name }), sub: c.text, apply(){ const was = Persona.styles()[coach], id = Persona.addStyle(c.name, c.text, 'chat'); if(!id || !Persona.pick(coach, id)) return null;
        return () => { Persona.pick(coach, was); }; } }; } },
    resetStyle: { coach: 'both', desc: 'put a coach back to its default personality {coach: "food" | "gym"}', check(a){
      if(typeof Persona === 'undefined') return { error: 'bad' }; const coach = a.coach === 'gym' ? 'gym' : a.coach === 'food' ? 'food' : null; if(!coach || !Persona.styles()[coach]) return { error: 'have' };
      return { title: T('actStyleReset', { c: T(coach === 'gym' ? 'coachGym' : 'coachFood') }), sub: '', apply(){ const was = Persona.styles()[coach]; if(!Persona.pick(coach, null)) return null; return () => { Persona.pick(coach, was); }; } }; } },
  };

  // Coaches 3.0 C4: "Why?" on every proposed card — the records the advice rests on, read here from the app's own data (never numbers
  // from the AI), plus the records the coach looked up for this answer. Read only; nothing is saved.
  const back = i => { const d = new Date(); d.setDate(d.getDate() - i); return d.toLocaleDateString('en-CA'); };
  const dShow = d => { try{ return new Date(d + 'T12:00:00').toLocaleDateString(typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'short' }); }catch(e){ return d; } };
  const W = x => typeof bwOut === 'function' && typeof bwU === 'function' ? `${bwOut(x)} ${bwU()}` : `${r1(x)} kg`;
  const why = {
    diary(a){ const e = DAY.test(a.day || '') && entryOf(a.day, a.entry); return e ? [T('whyDiary', { d: dShow(a.day), n: e.name, a: amt(e) })] : []; },
    intake(){ const D = g('dayLog') || {}, td = g('todayKey') ? g('todayKey')() : back(0); let n = 0, k = 0, p = 0;
      for(let i = 1; i <= 14; i++){ const l = D[back(i)]; if(Array.isArray(l) && l.length && back(i) < td){ n++; l.forEach(e => { k += +e.kcal || 0; p += +e.p || 0; }); } }
      return n >= 3 ? [T('whyIntake', { n, k: Math.round(k / n), p: Math.round(p / n) })] : []; },
    weight(){ const w = g('weights') || {}, ds = Object.keys(w).filter(d => DAY.test(d) && +w[d] > 30).sort(); if(!ds.length) return [];
      const last = ds[ds.length - 1], out = [T('whyWeight', { w: W(+w[last]), d: dShow(last) })], old = ds.filter(d => d >= back(28) && d < last);
      if(old.length && last >= back(7)) out.push(T('whyTrend', { a: W(+w[old[0]]), b: W(+w[last]) })); return out; },
    workouts(){ const S = g('sessions'); if(!Array.isArray(S)) return []; const n = S.filter(s => s && (s.date || String(s.start || '').slice(0, 10)) >= back(28)).length; return [T('whyWk', { n })]; },
    targets(){ const tg = g('targets'); if(!tg) return []; const l = (w, x) => x && x.k ? `${T(w)} ${x.k} kcal · P ${x.p}` : '';
      const s = [l('actGymDay', tg.gym), l('actRestDay', tg.rest)].filter(Boolean).join(' / '); return s ? [T('whyTgNow', { x: s })] : []; },
    plan(){ const P = g('gymPlan') || {}, TP = g('tpls') || [], ref = new Date(2024, 0, 7);   // a Sunday: weekday names in the app language
      const s = [1, 2, 3, 4, 5, 6, 0].filter(d => P[d] && P[d].tpl).map(d => { const x = new Date(ref); x.setDate(7 + d);
        const n = P[d].tpl === 'rest' ? T('actRest') : (TP.find(t => t.id === P[d].tpl) || {}).name; return n ? `${x.toLocaleDateString(typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'short' })} ${n}` : ''; }).filter(Boolean);
      return [s.length ? T('whyPlanNow', { x: s.join(' · ') }) : T('whyPlanNone')]; },
    said: () => [T('whySaid')],
    // Athlete Profile part 7: the RECOVERY+ reading the card was checked against (the same snapshot the coach saw), named plainly
    recovery(){ let sn = null; try{ sn = typeof RecoveryPlus !== 'undefined' && RecoveryPlus.snapshot ? RecoveryPlus.snapshot() : null; }catch(e){ sn = null; } const G = sn && sn.groups; if(!G) return [];
      const ML_ = x => typeof ML === 'function' ? ML(x) : x, rec = Object.entries(G).filter(([, v]) => v && v.state === 'recovering').sort((a, b) => (+b[1].hoursLeft || 0) - (+a[1].hoursLeft || 0));
      if(!rec.length) return Object.values(G).some(v => v && v.state === 'ready') ? [T('whyRecAll')] : [];
      return [T('whyRec', { x: rec.slice(0, 3).map(([k, v]) => T('whyRecG', { m: ML_(k), h: Math.max(1, Math.round(+v.hoursLeft || 0)) })).join(', ') })]; },
  };
  const BASIS = {
    changeFood: a => why.diary(a), deleteFood: a => why.diary(a), moveFood: a => why.diary(a),
    addShopping: () => [T('whyShop', { n: (g('groc') || []).filter(x => !x.done).length })],
    addAllergy: () => { const f = (g('profile') || {}).foodPrefs || {}, s = [f.allergyText, f.avoidText].filter(Boolean).join(', '); return [...why.said(), s ? T('whyRules', { x: clean(s, 120) }) : T('whyRulesNone')]; },
    setGoalWeight: () => [...why.said(), ...why.weight()], logWeight: () => [...why.said(), ...why.weight()], logSleep: () => why.said(), logEffort: () => why.said(), awayMode: () => why.said(),
    setTargets: () => [...why.targets(), ...why.intake(), ...why.weight(), ...why.workouts()],
    logSupplement: a => { const day = DAY.test(a.day || '') ? a.day : (g('todayKey') ? g('todayKey')() : back(0)), sp = g('supps') || [], d = (g('suppLog') || {})[day] || {};
      return sp.length ? [T('whySupp', { d: dShow(day), n: sp.filter(s => d.takes && (d.takes[s.id] || []).length).length, m: sp.length })] : []; },
    setWeekPlan: () => [...why.plan(), ...why.workouts(), ...why.recovery()],
    saveWorkout: () => [T('whySaved', { n: (g('tpls') || []).length }), ...why.workouts(), ...why.recovery()],
    lightWeek: () => [...why.said(), ...why.workouts(), ...why.recovery()],
    reportSoreness: () => [...why.said(), ...why.recovery()],
    markHealed: a => { const F = g('injFlags') || [], q = nm(a.muscle).replace(/\s+/g, '_'), f = F.find(x => nm(x.head || '') === q || nm(x.group) === q || (q.length > 3 && nm((x.head || '') + ' ' + x.group).includes(q)));
      return [...why.said(), ...(f && f.at ? [T('whyFlag', { n: typeof injName === 'function' ? injName(f) : (f.head || f.group), d: dShow(new Date(f.at).toLocaleDateString('en-CA')) })] : [])]; },
    setStyle: () => why.said(), resetStyle: () => why.said(),
    addMark: () => [...why.said(), ...why.recovery()], saveToProfile: () => why.said(),
    fixWorkout: a => { const S = g('sessions') || [], n = S.filter(s => s && (s.date || String(s.start || '').slice(0, 10)) === a.date).length; return [...why.said(), T('whyFixWk', { d: DAY.test(a.date || '') ? dShow(a.date) : '', n })]; },
  };
  // the tools the coach looked up for this answer → plain names (unknown ones are left out)
  const TOOLW = { workouts: 'whyTWk', exerciseHistory: 'whyTEx', weekPlan: 'whyTPlan', savedWorkouts: 'whyTSaved', diary: 'whyTDiary', targets: 'whyTTg', weightTrend: 'whyTW', supplements: 'whyTSupp', supplementAdvice: 'whyTSupp',
    fridge: 'whyTFridge', shopping: 'whyTShop', savedMeals: 'whyTMeals', foodLibrary: 'whyTFoods', weeklyDigest: 'whyTWeeks', muscleFlags: 'whyTFlags', memories: 'whyTMem', chatSearch: 'whyTChats',
    recoveryFull: 'whyTRec', recoveryForecast: 'whyTRec', recoveryWhatIf: 'whyTRec', nextWorkoutCheck: 'whyTRec', recoveryHistory: 'whyTRec', recoverySupport: 'whyTRec', open: 'whyTOpen' };
  function basis(id, args, tools){ let out = []; try{ out = BASIS[id] ? BASIS[id](args || {}) : []; }catch(e){ out = []; }
    const tw = [...new Set((Array.isArray(tools) ? tools : []).map(x => TOOLW[x]).filter(Boolean))].map(k => T(k));
    out = out.filter(Boolean).slice(0, 5); if(tw.length) out.push(T('whyLooked', { x: tw.join(', ') })); return out; }
  function whyHtml(lines){ const e = s => typeof esc === 'function' ? esc(s) : clean(s, 200);
    return lines && lines.length ? `<details class="actwhy"><summary><span>${e(T('whyBtn'))}</span><i class="whychev" aria-hidden="true">${typeof svgIcon === 'function' ? svgIcon('chevD', 16, 2.4) : ''}</i></summary><ul>${lines.map(l => `<li>${e(l)}</li>`).join('')}</ul></details>` : ''; }

  // the soreness rating card's parts, shared by the coach's reportSoreness card and the soreness check-in (Learning 1.0 batch 2).
  // x (check-in only, never from an AI answer): how much bigger than usual yesterday's workout was for that group → kept with the rating
  // (RECOVERY+ learns the extra-work tolerance from it). save(v) → undo | null.
  function soreSpec(grp, x){
    const name = grp === 'legs' ? T('soreLegs') : (typeof ML === 'function' ? ML(grp) : grp), st = { v: null };
    const save = v => { if(v == null) return null;
      try{ if(typeof AthleteRecHist !== 'undefined' && AthleteRecHist.noteSore) AthleteRecHist.noteSore(grp, v, undefined, x); }catch(e){}   // part 4: RECOVERY+ may learn from it (bounded)
      const r = AthleteMemory.accept([{ kind: 'reported', topic: 'gym', key: 'feel:' + grp, text: T('soreText', { g: name, n: v }), days: 2, replace: true, score: v, group: grp }], 'gym', {});
      if(!r.added.length) return null; redraw();
      return () => { r.added.forEach(z => AthleteMemory.remove(z.id)); if(r.dropped.length) AthleteMemory.restore(r.dropped); try{ if(typeof AthleteRecHist !== 'undefined' && AthleteRecHist.dropSore) AthleteRecHist.dropSore(grp); }catch(e){} redraw(); }; };
    return { title: T('soreTitle', { g: name }), sub: T('soreSub'), sore: st, body: soreHtml(null), off: () => st.v == null, apply: () => save(st.v), save }; }
  // the soreness slider (0-10) inside a reportSoreness card; coach.js moves it with the shared drag helper and calls soreSet()
  function soreHtml(v){ return `<div class="sorebox"><div class="strack${v == null ? ' none' : ''}" style="--sv:${v == null ? 0 : v}" role="slider" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${v == null ? '' : v}" aria-label="${T('soreAria')}"><span class="sknob"></span>`
    + Array.from({ length: 11 }, (_, i) => `<button type="button" class="sn${v === i ? ' at' : ''}" data-sv="${i}">${i}</button>`).join('') + `</div><div class="sends"><small>${T('soreLo')}</small><small>${T('soreHi')}</small></div></div>`; }
  function soreSet(cd, v){ if(!cd || !cd.sore || cd.done) return false; cd.sore.v = Math.max(0, Math.min(10, Math.round(v))); cd.body = (cd._pre || '') + soreHtml(cd.sore.v) + (cd._why || ''); return true; }   // _pre: what sits above the slider (the check-in's graph)
  // part 2: markHealed for an open injury the user told a coach (memory kind 'injury'), found by its muscle; Undo opens it again
  function healedSaid(a){
    if(typeof AthleteMemory === 'undefined' || typeof AthleteGuard === 'undefined') return { error: 'entry' };
    const p = AthleteGuard.partOf(String(a.muscle || '').replace(/_/g, ' ')), namesOf = m => AthleteGuard.partsOf(String(m.key || '').replace(/^\w+:/, '') + ', ' + m.text), x = p && AthleteMemory.all().find(m => m.kind === 'injury' && m.key && m.open !== false && namesOf(m).some(q => q.group === p.group));
    if(!x) return { error: 'entry' };
    // Engines 1.0 fix 3: one note can name two muscles ("knee and shoulder"): healing one keeps the other open, as its own note
    const rest = namesOf(x).filter(q => q.group !== p.group).map(q => (q.head || q.group).replace(/_/g, ' ')), left = m => rest.map(w => ({ kind: 'injury', topic: m.topic || 'gym', key: 'injury:' + w, text: w + ' hurts' }));
    return { title: T('actHealed', { n: rest.length ? (p.head || p.group).replace(/_/g, ' ') : clean(x.text, 40) }), sub: T('actHealedSub'), apply(){ const y = AthleteMemory.all().find(m => m.id === x.id); if(!y || y.open === false) return null;
      const r = AthleteMemory.accept([{ kind: 'injury', topic: y.topic || 'gym', key: y.key, text: y.text, healed: true }], 'gym', {}); if(!r || !r.closed || !r.closed.length) return null; if(rest.length) AthleteMemory.accept(left(y), 'gym', {}); redraw();
      return () => { if(rest.length) AthleteMemory.accept(left(y).map(z => ({ ...z, healed: true })), 'gym', {}); AthleteMemory.accept([{ kind: 'injury', topic: y.topic || 'gym', key: y.key, text: y.text }], 'gym', {}); redraw(); }; } };
  }
  // a generic Discard / Apply card. spec: { title, sub, body, why, basis: [lines] (C4: the "Why?" fold), apply() → undo | null, onDone(result), off() (Apply disabled while true), sore }
  const FIXED = new Set(['changeFood', 'deleteFood', 'moveFood', 'changeNutrition', 'fixWorkout']);   // Corrections For Review (js/fixlog.js): a coach changed something already saved
  function card(spec){
    const why = (spec.why ? `<p class="gchow">${typeof esc === 'function' ? esc(spec.why) : clean(spec.why, 200)}</p>` : '') + whyHtml(spec.basis);
    return { cls: 'actcard', title: spec.title, sub: spec.sub || '', tag: T('actProposed'), body: (spec.body || '') + why, _why: why, ...(spec.sore ? { sore: spec.sore } : {}),
      actions: [
        { label: spec.noLabel || T('actDiscard'), pill: true, run(cd, ch){ if(cd.done) return; ch.update(cd, { done: spec.noDone || T('actDiscarded') }); if(spec.onDone) spec.onDone('discard'); } },
        { label: spec.yesLabel || T('actApply'), primary: true, pill: true, ...(spec.off ? { off: spec.off } : {}), run(cd, ch){ if(cd.done) return; let u = null; try{ u = spec.apply(); }catch(e){ console.warn('action', e); }
          if(!u){ ch.update(cd, { done: T('actStale') }); return; } ch.update(cd, { done: T('actDone'), undo: u }); if(spec.onDone) spec.onDone('apply');
          if(FIXED.has(spec.id) && typeof FixLog !== 'undefined') FixLog.note({ kind: 'action', why: `${spec.id}: ${spec.title}${spec.sub ? ' · ' + spec.sub : ''}`, reply: spec.why ? clean(spec.why, 300) : '' }, ch); } } ] };
  }
  // Learning 1.0 batch 1 (notes safety): a coach answer wanted to change or remove a note the user's own words did not mention → one small
  // Yes / Keep It card per note (AthleteMemory.accept's `ask`). Keep It = nothing changes. Yes = the change, with Undo. coach.js puts each tap in the decision ledger.
  function memAsk(q, sp){
    if(!q || !q.was || typeof AthleteMemory === 'undefined') return null; const was = q.was, it = q.item || {}, cut = s => clean(s, 80);
    const title = q.act === 'healed' ? T('memAskHeal') : q.act === 'forget' ? T('memAskForget') : T('memAskChange');
    const sub = q.act === 'replace' ? T('memAskFromTo', { a: cut(was.text), b: cut(it.text) }) : `“${cut(was.text)}”`;
    const c = card({ title, sub, noLabel: T('memKeep'), noDone: T('memKept'), yesLabel: T('memYes'),
      apply(){ const cur = AthleteMemory.all().find(x => x.id === was.id); if(!cur) return null;
        const op = q.act === 'forget' ? { key: cur.key, forget: true } : q.act === 'healed' ? { key: cur.key, healed: true } : { ...it, key: cur.key, replace: true };
        const r = AthleteMemory.accept([op], sp || 'coach', {}); if(!r.dropped.length && !r.closed.length && !r.added.length) return null; redraw();
        return () => { r.added.forEach(x => AthleteMemory.remove(x.id)); if(r.dropped.length) AthleteMemory.restore(r.dropped);
          if(r.closed.length){ r.closed.forEach(x => { x.open = true; delete x.closedAt; delete x.closedRef; }); AthleteMemory.restore([]); } redraw(); }; } });
    return { ...c, kind: 'memAsk', ref: clean(q.act + ' ' + (was.key || ''), 60) };   // coach.js records Yes / Keep It / Undo in the ledger
  }
  // the AI's proposals → cards (checked first). coach: 'food' | 'gym'. → { cards, refused: n }
  // src (C4): { tools } — the records the coach looked up for this answer (the "Why?" fold names them)
  function propose(list, coach, src){
    const cards = []; let refused = 0, rested = 0;
    (Array.isArray(list) ? list : []).slice(0, 4).forEach(p => { const a = p && A[String(p.id || '')];
      if(!a || hiddenAct(String(p.id)) || (a.coach !== 'both' && a.coach !== coach)){ refused++; return; }
      // Coaches 3.0 B3: a kind the user turned down 3 times rests a while: quietly not offered (no "could not" message)
      try{ if(typeof AthleteMemory !== 'undefined' && AthleteMemory.resting && AthleteMemory.resting(String(p.id))){ rested++; return; } }catch(e){}
      let c = null; try{ c = a.check(p.args && typeof p.args === 'object' ? p.args : {}); }catch(e){ c = { error: 'bad' }; }
      if(!c || c.error){ refused++; return; }
      cards.push({ ...card({ ...c, id: String(p.id), why: clean(p.why, 160), basis: basis(String(p.id), p.args, src && src.tools) }), kind: String(p.id), ...(c.ref ? { ref: String(c.ref).slice(0, 60) } : {}) }); });   // ref: a short detail for the ledger (B3)
    return { cards, refused, rested };
  }
  const hiddenAct = k => typeof libShown === 'function' && ((k === 'addShopping' && !libShown('groc')));   // no card that adds to a hidden list
  const list = coach => Object.entries(A).filter(([k, v]) => !hiddenAct(k) && !v.quiet && (v.coach === coach || v.coach === 'both')).map(([k, v]) => `${k}: ${v.desc}`).join('\n');
  return { card, propose, memAsk, soreSpec, soreHtml, list, soreSet, basis, ids: () => Object.keys(A), _A: A };
})();
