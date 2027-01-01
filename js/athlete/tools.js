// Athlete OS 2.0 · data tools: read-only look-ups a coach can ask for before it answers. Plain code, no AI, never writes anything.
// Food Track · Gym Buddy — plain browser script, after chats.js. Used by Supervisor.ask (the "need" round).
//
// How a coach uses them (works with every AI provider: JSON only, no function-calling dependency):
//   1. the coach's answer may be { "need": [{ "tool": "diary", "args": { "from": "2026-11-20", "to": "2026-11-26" } }, …] } instead of an answer
//   2. the app runs each tool here (at most 4 per round) and asks once more with the results added as quoted data
//   3. at most 2 tool rounds per message; the third request must answer
// Each tool returns compact text (cut to LIMIT letters). Missing records say "unknown", never zero. The tool list in the prompt comes from list().
// Adding a tool: one entry in T (desc + run). Tools for RECOVERY+ (Step 2) and charts (Step 5) join the same table.

const AthleteTools = (() => {
  const LIMIT = 40000, DAY = 864e5;   // letters per tool answer: only a guard against a runaway one (owner, 1 Jan 2027: no limit on what the app tells)
  // the app's records, read where they live (classic-script globals; nothing is copied or kept here)
  const REF = {
    sessions: () => typeof sessions !== 'undefined' ? sessions : undefined,
    tpls: () => typeof tpls !== 'undefined' ? tpls : undefined,
    gymPlan: () => typeof gymPlan !== 'undefined' ? gymPlan : undefined,
    dayLog: () => typeof dayLog !== 'undefined' ? dayLog : undefined,
    targets: () => typeof targets !== 'undefined' ? targets : undefined,
    weights: () => typeof weights !== 'undefined' ? weights : undefined,
    supps: () => typeof supps !== 'undefined' ? supps : undefined,
    suppLog: () => typeof suppLog !== 'undefined' ? suppLog : undefined,
    fridge: () => typeof fridge !== 'undefined' ? fridge : undefined,
    groc: () => typeof groc !== 'undefined' ? groc : undefined,
    meals: () => typeof meals !== 'undefined' ? meals : undefined,
    foods: () => typeof foods !== 'undefined' ? foods : undefined,
    profile: () => typeof profile !== 'undefined' ? profile : undefined,
    settings: () => typeof settings !== 'undefined' ? settings : undefined,
    ui: () => typeof ui !== 'undefined' ? ui : undefined,
    injFlags: () => typeof injFlags !== 'undefined' ? injFlags : undefined,
    exById: () => typeof exById !== 'undefined' ? exById : undefined,
    todayKey: () => typeof todayKey !== 'undefined' ? todayKey : undefined,
    targetFor: () => typeof targetFor !== 'undefined' ? targetFor : undefined,
    Streak: () => typeof Streak !== 'undefined' ? Streak : undefined,
    AthleteMemory: () => typeof AthleteMemory !== 'undefined' ? AthleteMemory : undefined,
    AthleteChats: () => typeof AthleteChats !== 'undefined' ? AthleteChats : undefined,
    GymIntel: () => typeof GymIntel !== 'undefined' ? GymIntel : undefined,
    RecoveryPlus: () => typeof RecoveryPlus !== 'undefined' ? RecoveryPlus : undefined,
    exByName: () => typeof exByName !== 'undefined' ? exByName : undefined,
    AthleteRecHist: () => typeof AthleteRecHist !== 'undefined' ? AthleteRecHist : undefined,
    SuppAdvice: () => typeof SuppAdvice !== 'undefined' ? SuppAdvice : undefined,
    AthleteStyle: () => typeof AthleteStyle !== 'undefined' ? AthleteStyle : undefined,
  };
  const G = n => { try{ return REF[n] ? REF[n]() : undefined; }catch(e){ return undefined; } };
  const dk = d => { const x = d instanceof Date ? d : new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const today = () => { const f = G('todayKey'); return typeof f === 'function' ? f() : dk(new Date()); };
  const back = n => { const d = new Date(today() + 'T12:00:00'); d.setDate(d.getDate() - n); return dk(d); };
  const isDay = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
  const r0 = v => Math.round(+v || 0), r1 = v => Math.round((+v || 0) * 10) / 10;
  const nm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const exn = id => { const f = G('exById'); try{ const x = typeof f === 'function' ? f(id) : null; return (x && (x.en || x.name)) || String(id); }catch(e){ return String(id); } };
  const sess = () => (G('sessions') || []).filter(s => s && s.start).slice().sort((a, b) => String(b.start).localeCompare(String(a.start)));
  const dayOfS = s => s.date || String(s.start).slice(0, 10);
  const setsTxt = x => (x.sets || []).filter(st => st.done !== false && (st.r || st.reps || st.w)).map(st => `${st.w != null ? r1(st.w) : '-'}x${st.r != null ? st.r : st.reps != null ? st.reps : '?'}${st.rir != null ? '@' + st.rir + 'RIR' : ''}`).join(' ');
  const range = (a, defBack) => { let from = isDay(a && a.from) ? a.from : back(defBack), to = isDay(a && a.to) ? a.to : today(); if(from > to) [from, to] = [to, from];
    const span = (new Date(to) - new Date(from)) / DAY; if(span > 92) from = dk(new Date(new Date(to + 'T12:00:00') - 92 * DAY)); return { from, to }; };
  const recSnap = () => { const R = G('RecoveryPlus'); try{ const s = R && R.snapshot ? R.snapshot() : null; return s && s.v === 1 ? s : null; }catch(e){ return null; } };
  const cut = s => { s = String(s || ''); return s.length > LIMIT ? s.slice(0, LIMIT - 20).replace(/[^\n]*$/, '') + '… (cut)' : s; };

  const T = {
    workouts: { desc: 'finished workouts in a date range {from,to} or for one exercise {exercise}: date, name, each exercise with sets weight x reps', run(a){
      const q = a && a.exercise ? nm(a.exercise) : '', { from, to } = range(a, 28);
      const list = sess().filter(s => { const d = dayOfS(s); return d >= from && d <= to; }).filter(s => !q || (s.exercises || []).some(x => nm(exn(x.exId)).includes(q)));
      if(!list.length) return `No workouts recorded ${from}..${to}${q ? ' with ' + a.exercise : ''}.`;
      return list.map(s => `${dayOfS(s)} ${s.name || 'workout'}: ` + (s.exercises || []).filter(x => !q || nm(exn(x.exId)).includes(q)).map(x => `${exn(x.exId)} ${setsTxt(x) || 'no sets'}`).join('; ')).join('\n'); } },
    trainingStyle: { desc: 'how they train and how they rest between sets, in detail (volume, reps, failure, progression, equipment, rests against the timer, what short rests cost), where the workout time goes, how long each saved workout will take them, when they are strongest', run(){
      const Y = G('AthleteStyle'), F = G('WorkoutFlow'), l = [...(Y ? Y.ai(true) : []), ...(F ? F.ai(true) : [])]; return l.length ? l.join('\n') : 'Not enough workouts yet to tell.'; } },
    exerciseHistory: { desc: 'the last n sessions of one exercise {exercise, n}: date and sets', run(a){
      const q = nm(a && a.exercise); if(!q) return 'Say which exercise.'; const n = Math.max(1, Math.min(20, +(a && a.n) || 8)), out = [];
      for(const s of sess()){ for(const x of s.exercises || []){ if(nm(exn(x.exId)).includes(q) && setsTxt(x)){ out.push(`${dayOfS(s)} ${exn(x.exId)}: ${setsTxt(x)}`); break; } } if(out.length >= n) break; }
      return out.length ? out.join('\n') : `No sets recorded for ${a.exercise}.`; } },
    progress: { desc: 'how their strength is going: overall, by muscle and the main lifts, the same numbers as the progress cards {muscle?} (adds that muscle\'s exercises with sets, best set and change)', run(a){
      const C = typeof CoachCharts !== 'undefined' ? CoachCharts : null, GI = G('GymIntel'); const s = C && C.facts ? C.facts(a && a.muscle && GI && GI.muscles ? GI.muscles(a.muscle) : []) : ''; return s || 'Not enough workouts yet to tell.'; } },
    exerciseList: { desc: 'the exact English names of the exercises the user can do with their equipment {muscle?} (use these names in a workout)', run(a){
      const GI = G('GymIntel'); const all = GI && GI.names ? GI.names() : ''; const q = nm(a && a.muscle);
      if(!all) return 'Exercise list unknown.'; return q ? (all.split('; ').filter(x => nm(x).includes(q)).join('; ') || all) : all; } },
    weekPlan: { desc: 'the weekly gym plan (which saved workout or rest on each weekday)', run(){
      const p = G('gymPlan') || {}, tp = G('tpls') || [], W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const rows = [1, 2, 3, 4, 5, 6, 0].map(wd => { const x = p[wd]; const t_ = x && tp.find(y => y.id === x.tpl); return `${W[wd]}: ${!x || !x.tpl ? 'not set' : x.tpl === 'rest' ? 'rest' : t_ ? t_.name : 'gym'}`; });
      return rows.join('; ') + (typeof Away !== 'undefined' && Away.paused && Away.paused() ? '. PAUSED: they are away, so none of it applies until they are back.' : ''); } },
    savedWorkouts: { desc: 'the saved workouts (templates) with exercises, sets x reps', run(){
      const tp = G('tpls') || []; if(!tp.length) return 'No saved workouts.';
      return tp.map(x => `"${x.name}" (${x.type || '?'}): ` + (x.exercises || []).map(e => `${exn(e.exId)} ${e.sets}x${e.reps}`).join(', ')).join('\n'); } },
    // Coaches 3.0 B1: each day says whether it was complete (AthleteState.dayStatus)
    diary: { desc: 'the food diary for days {from,to} (max 14 days): each food with grams/amount and macros, plus day totals vs target', run(a){
      const { from, to } = range(a, 2), dl = G('dayLog') || {}, out = [], tf = G('targetFor'), st = d => typeof AthleteState !== 'undefined' && AthleteState.dayStatus ? AthleteState.dayStatus(d) : '';
      const DST = { low: ' — looks half-logged (not confirmed): unknown, not a low day', part: ' — they said this is not everything they ate: unknown', full: ' — confirmed complete' };
      for(let d = from, i = 0; d <= to && i < 14; i++){ const l = dl[d] || [];
        const tot = l.reduce((s, e) => ({ k: s.k + (+e.kcal || 0), p: s.p + (+e.p || 0), c: s.c + (+e.c || 0), f: s.f + (+e.f || 0) }), { k: 0, p: 0, c: 0, f: 0 });
        let tg = null; try{ tg = typeof tf === 'function' ? tf(d) : null; }catch(e){}
        out.push(l.length ? `${d}: ${l.map(e => `#${e.id} ${e.time || ''} ${e.name} ${r1(e.amt)}${e.unit || 'g'} ${r0(e.kcal)}kcal P${r0(e.p)} C${r0(e.c)} F${r0(e.f)}`.trim()).join('; ')} | total ${r0(tot.k)} kcal P${r0(tot.p)} C${r0(tot.c)} F${r0(tot.f)}${tg ? ` (target ${tg.k} kcal P${tg.p} C${tg.c} F${tg.f})` : ''}${DST[st(d)] || ''}` : `${d}: nothing logged (unknown, not zero eaten)`);
        const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + 1); d = dk(x); }
      return out.join('\n'); } },
    targets: { desc: 'calorie and macro targets (gym day / rest day) and the goal', run(){
      const tg = G('targets'); if(!tg) return 'No targets set.'; const f = x => x ? `${x.k} kcal, protein ${x.p} g, carbs ${x.c} g, fat ${x.f} g` : 'not set';
      return `Goal: ${tg.goal || 'not set'}${tg.bw ? `; body weight entered ${tg.bw} kg` : ''}. Gym day: ${f(tg.gym)}. Rest day: ${f(tg.rest)}.`; } },
    weightTrend: { desc: 'weigh-ins over the last {days} days (default 60) and the trend per week', run(a){
      const w = G('weights') || {}, n = Math.max(7, Math.min(365, +(a && a.days) || 60)), from = back(n);
      const ds = Object.keys(w).filter(d => isDay(d) && d >= from).sort(), v = d => +(w[d] && typeof w[d] === 'object' ? w[d].kg : w[d]) || 0;
      const pts = ds.filter(d => v(d) > 30); if(!pts.length) return `No weigh-ins in the last ${n} days (unknown).`;
      const tw = typeof AthleteState !== 'undefined' && AthleteState.trendWeight ? AthleteState.trendWeight(w, n) : null;   // Coaches 3.0 B1
      const first = pts[0], last = pts[pts.length - 1], wk = (new Date(last) - new Date(first)) / DAY / 7;
      return `${pts.length} weigh-ins: ` + pts.map(d => `${d} ${r1(v(d))}`).join(', ') + (wk >= 1 ? `. Change ${r1(v(last) - v(first))} kg over ${r1(wk)} weeks (${r1((v(last) - v(first)) / wk)} kg/week).` : '.')
        + (tw && tw.n >= 3 ? ` Trend weight (smoothed, use this for decisions; single weigh-ins swing with water): ${r1(tw.kg)} kg${tw.kgPerWeek != null ? `, ${tw.kgPerWeek > 0 ? '+' : ''}${tw.kgPerWeek} kg/week over ${tw.weeks} weeks` : ''}.` : ''); } },
    supplements: { desc: 'supplements and which were taken in a date range {from,to}', run(a){
      const sp = G('supps') || [], sl = G('suppLog') || {}, { from, to } = range(a, 7); if(!sp.length) return 'No supplements set up.';
      const days = Object.keys(sl).filter(d => d >= from && d <= to).sort();
      return `Supplements: ${sp.map(s => s.name + (s.dose ? ' ' + s.dose : '')).join(', ')}.` + (days.length ? '\n' + days.map(d => { const tk = (sl[d] && sl[d].takes) || {}; return `${d}: ${Object.keys(tk).filter(k => (tk[k] || []).length).map(k => `${(sp.find(s => s.id === k) || {}).name || k} at ${tk[k].join(', ')}`).join('; ') || (sl[d] && sl[d].ans === 'no' ? 'said none taken' : 'none ticked')}`; }).join('\n') : ' No ticks in that range.'); } },
    // owner 20 Dec 2026: the coaches recommend or advise against supplements from the user's own records (js/supp-advice.js; plain rules, never a guess)
    // the rules (label doses, ask a doctor, never diagnose) come with the answer, so the desc stays short (prompt size)
    supplementAdvice: { desc: 'supplement verdicts from their records + catalogue facts {name}', run(a){
      const A = G('SuppAdvice'); if(!A) return 'Supplement advice unknown.'; let out = A.text();
      const sp = G('supps') || [], ids = sp.map(s => (A.rowOf(s) || {}).id).filter(Boolean);
      if(a && a.name){ const r = A.rowOf({ name: a.name }); if(r) ids.unshift(r.id); else out += `\n${a.name}: not in the catalogue (unknown: say so, do not guess a dose).`; }
      const fx = [...new Set(ids)].map(id => A.facts(id)).filter(Boolean); if(fx.length) out += '\nCatalogue facts:\n- ' + fx.join('\n- ');
      return out; } },
    fridge: { desc: 'what is in the Inventory (fridge) list', run(){
      const s = G('settings') || {}, f = G('fridge') || []; if(G('ui') && G('ui').noKitchen) return 'Inventory is switched off (unknown).';
      return f.length ? f.map(x => x.name + (x.qty ? ` ${x.qty}${x.unit || ''}` : '')).join(', ') : 'Inventory list is empty or not kept (unknown).'; } },
    shopping: { desc: 'the shopping (Groceries) list', run(){ const g = G('groc') || []; return g.length ? g.map(x => x.name + (x.done ? ' (bought)' : '')).join(', ') : 'Shopping list is empty.'; } },
    savedMeals: { desc: 'the saved meals with their foods and macros', run(){ const m = G('meals') || []; if(!m.length) return 'No saved meals.';
      return m.map(x => `"${x.name}"${x.items ? ': ' + x.items.map(i => i.name || '').filter(Boolean).slice(0, 8).join(', ') : ''}${x.kcal ? ` (${r0(x.kcal)} kcal)` : ''}`).join('\n'); } },
    foodLibrary: { desc: 'search the user\'s own foods {query}: name, per 100 g kcal / protein / carbs / fat', run(a){
      const q = nm(a && a.query), f = G('foods') || []; const hit = f.filter(x => !q || nm(x.name + ' ' + (x.brand || '')).includes(q)).slice(0, 20);
      return hit.length ? hit.map(x => `${x.name}${x.brand ? ' (' + x.brand + ')' : ''}: per 100 ${x.unit === 'ml' ? 'ml' : 'g'} ${r0(x.kcal)} kcal P${r1(x.p)} C${r1(x.c)} F${r1(x.f)}`).join('\n') : `No saved food matches "${(a && a.query) || ''}".`; } },
    streak: { desc: 'the workout streak and this week\'s goal', run(){ const S = G('Streak'); try{ const s = S && S.summary ? S.summary() : null; if(!s) return 'Streak unknown.';
      return s.tracking ? `Streak ${s.streak} workouts (best ${s.best}); this week ${s.doneThisWeek}/${s.weeklyTarget}, ${s.stillNeeded} still needed, ${s.daysLeft} days left; ${s.saversHeld}/${s.freezeMax} Streak Freeze held.` : 'Streak off (only rest days planned).'; }catch(e){ return 'Streak unknown.'; } } },
    muscleFlags: { desc: 'muscle problem marks (red = injury risk, orange = cramp / strain) and days left', run(){
      const f = (G('injFlags') || (typeof Store !== 'undefined' ? Store.load('muscleFlags', []) : [])).filter(x => x && Date.now() < x.at + x.days * DAY);
      return f.length ? f.map(x => `${x.head || x.group}: ${x.level === 'red' ? 'red (injury risk)' : 'orange (cramp / strain)'}, marked ${dk(x.at)}, ~${Math.ceil((x.at + x.days * DAY - Date.now()) / DAY)} days left`).join('; ') : 'No muscle problem marks.'; } },
    achievements: { desc: 'achievements earned recently {n}', run(a){ const p = G('profile'), got = p && p.ach && p.ach.got ? p.ach.got : null; if(!got) return 'No achievements recorded.';
      return Object.entries(got).sort((x, y) => String(y[1].d).localeCompare(String(x[1].d))).slice(0, Math.min(20, +(a && a.n) || 8)).map(([id, v]) => `${v.d} "${typeof ACH_TEXT !== 'undefined' && ACH_TEXT[id] ? ACH_TEXT[id][0] : id}"`).join(', '); } },
    memories: { desc: 'everything the coaches remembered about the user {query}, with the date said (also healed injuries and old notes)', run(a){
      const M = G('AthleteMemory'); if(!M || !M.search) return 'No memories.'; const l = M.search(a && a.query, 15);
      return l.length ? l.map(x => `${x.day || dk(x.at)} [${x.kind}${x.kind === 'injury' ? (x.open === false ? ', healed ' + dk(x.closedAt || x.at) : ', open') : ''}] ${x.text}`).join('\n') : 'Nothing remembered about that.'; } },
    chatSearch: { desc: 'search earlier chats with both coaches {query, from, to}: date, who said it, the words', run(a){
      const C = G('AthleteChats'); if(!C) return 'No chat archive.'; const r = C.search(a && a.query, { from: isDay(a && a.from) ? a.from : null, to: isDay(a && a.to) ? a.to : null, n: 12 });
      return r.length ? r.map(x => `${x.day} ${x.coach === 'gym' ? 'Gym Coach chat' : 'Food Coach chat'} — ${x.who === 'me' ? 'User' : 'Coach'}: "${x.text.replace(/\s+/g, ' ').slice(0, 200)}"`).join('\n') : 'Nothing found in earlier chats.'; } },
    // Coaches 3.0 C6: the athlete timeline (one dated history read from the records that own it)
    timeline: { desc: 'the athlete\'s dated history {from, to, kind?: workout|pr|weight|targets|goal|goalWeight|injury|healed|note|flag}: one line per event, newest first (new bests, weight by week, target and goal changes, injuries and healing)', run(a){
      if(typeof AthleteTimeline === 'undefined') return 'unknown';
      const L = AthleteTimeline.list({ from: /^\d{4}-\d{2}-\d{2}$/.test(a.from || '') ? a.from : null, to: /^\d{4}-\d{2}-\d{2}$/.test(a.to || '') ? a.to : null, kinds: a.kind ? [String(a.kind)] : null, limit: 150 });
      return L.length ? L.map(e => `${e.d} ${e.kind}: ${e.text}`).join('\n') : 'Nothing in that range.'; } },
    weeklyDigest: { desc: 'week-by-week summary for the last {n} weeks (default 4): workouts, sets, average kcal / protein on complete days vs target, weight', run(a){
      const n = Math.max(1, Math.min(12, +(a && a.n) || 4)), dl = G('dayLog') || {}, w = G('weights') || {}, tf = G('targetFor'), out = [];
      for(let k = 0; k < n; k++){ const to = back(k * 7), from = back(k * 7 + 6);
        const ss = sess().filter(s => { const d = dayOfS(s); return d >= from && d <= to; }), sets = ss.reduce((s, x) => s + (x.exercises || []).reduce((a2, e) => a2 + (e.sets || []).filter(st => st.done !== false).length, 0), 0);
        const logged = Object.keys(dl).filter(d => d >= from && d <= to && (dl[d] || []).length), full = typeof AthleteState !== 'undefined' && AthleteState.counts ? AthleteState.counts : () => true, days = logged.filter(d => full(d)), avg = key => days.length ? r0(days.reduce((s, d) => s + dl[d].reduce((a2, e) => a2 + (+e[key] || 0), 0), 0) / days.length) : null;
        let tg = null; try{ tg = typeof tf === 'function' ? tf(to) : null; }catch(e){}
        const ws = Object.keys(w).filter(d => d >= from && d <= to).sort(), wv = ws.length ? +(typeof w[ws[ws.length - 1]] === 'object' ? w[ws[ws.length - 1]].kg : w[ws[ws.length - 1]]) : null;
        out.push(`${from}..${to}: ${ss.length} workouts, ${sets} sets; food logged ${logged.length}/7 days${days.length < logged.length ? ` (${days.length} complete)` : ''}${days.length ? `, avg ${avg('kcal')} kcal, protein ${avg('p')} g${tg ? ` (target ${tg.k} / ${tg.p})` : ''}` : ''}${wv ? `; weight ${r1(wv)} kg` : ''}`); }
      return out.join('\n'); } },
    outcomes: { desc: 'what the user did with this coach\'s earlier suggestions (applied / undone / dismissed)', run(a, ctx){
      const M = G('AthleteMemory'); if(!M || !M.ledger) return 'No history.'; const l = M.ledger(null, 40); if(!l.length) return 'No suggestions decided yet.';
      const by = {}; l.forEach(x => { const k = x.sp || '?'; by[k] = by[k] || { apply: 0, undo: 0, dismiss: 0, other: 0 }; by[k][x.act in by[k] ? x.act : 'other']++; });
      return Object.entries(by).map(([k, v]) => `${k}: applied ${v.apply}, undone ${v.undo}, dismissed ${v.dismiss}`).join('; '); } },
    // ---- Coaches 2.0 step 2: RECOVERY+ links (read-only; RECOVERY+ stays the one owner of recovery numbers: these only read and phrase them) ----
    recoveryFull: { desc: 'RECOVERY+ in full: all 21 muscle heads with state, hours-left range, confidence and reason codes; 10 groups; overall readiness; data freshness', run(){
      const s = recSnap(); if(!s) return 'RECOVERY+ unknown (no data).';
      const heads = Object.entries(s.muscleHeads || {}).map(([h, v]) => `${h} ${v.state}${v.remainingHoursRange ? ` ${v.remainingHoursRange[0]}-${v.remainingHoursRange[1]} h` : ''} (${v.confidence}${v.reasons && v.reasons.length ? '; ' + v.reasons.slice(0, 3).join(', ') : ''})`).join('\n');
      const groups = Object.entries(s.groups || {}).map(([g, v]) => `${g} ${v.detail || v.state}${v.hoursLeft ? ' ~' + Math.round(v.hoursLeft) + ' h' : ''}`).join('; ');
      return `RECOVERY+ (${s.engineVersion}, data ${s.dataFreshness}; estimates, never a ban on training):\nGroups: ${groups}\nOverall: ${s.overall ? s.overall.assessment + ' (' + s.overall.confidence + (s.overall.reasons.length ? '; ' + s.overall.reasons.join(', ') : '') + ')' : 'unknown'}\nHeads:\n${heads}`; } },
    recoveryForecast: { desc: 'when a muscle or group will be ready {muscle} (e.g. legs, quads, rear delts): ready time per head', run(a){
      const s = recSnap(); if(!s) return 'RECOVERY+ unknown (no data).'; const q = nm(a && (a.muscle || a.group)).replace(/\s+/g, '_');
      const ALIAS = { legs: ['quads', 'hamstrings', 'glutes', 'adductors', 'calves'], arms: ['arms'], delts: ['shoulders'], rear_delts: ['delt_rear'], side_delts: ['delt_side'], front_delts: ['delt_front'], chest: ['chest'], back: ['back'] };
      const want = ALIAS[q] || (q ? [q] : []), now = s.at || Date.now(), W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const when = h => { if(!(h > 0)) return 'ready now'; const d = new Date(now + h * 36e5), hr = d.getHours(); return `ready ~${W[d.getDay()]} ${hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening'} (${Math.round(h)} h)`; };
      const rows = Object.entries(s.muscleHeads || {}).filter(([h]) => { const g = (s.groups && Object.entries(s.groups).find(([, v]) => (v.heads || []).includes(h)) || [])[0]; return !want.length || want.some(w => h.includes(w) || g === w); })
        .map(([h, v]) => `${h}: ${v.state === 'unknown' ? 'unknown' : when(v.remainingHoursRange ? v.remainingHoursRange[1] : 0)}`);
      return rows.length ? rows.join('; ') : `No muscle matches "${(a && a.muscle) || ''}".`; } },
    recoveryWhatIf: { desc: 'check a workout against RECOVERY+ before suggesting it {exercises: [exact exercise names], when: "YYYY-MM-DDTHH:MM" or hours from now}', run(a){
      const R = G('RecoveryPlus'); if(!R || !R.whatIf) return 'RECOVERY+ unknown.'; const names = Array.isArray(a && a.exercises) ? a.exercises.slice(0, 12) : [];
      const ids = names.map(n => { const f = G('exByName'); try{ const x = typeof f === 'function' ? f(n) : null; return x ? x.id : null; }catch(e){ return null; } }).filter(Boolean);
      const at = typeof (a && a.when) === 'number' ? Date.now() + a.when * 36e5 : (a && a.when && !isNaN(Date.parse(a.when))) ? Date.parse(a.when) : Date.now();
      const r = R.whatIf(ids, at); if(!r) return 'RECOVERY+ unknown.';
      return `Assessment for ${new Date(at).toISOString().slice(0, 16)}: ${r.assessment}${r.limiting.length ? '; limiting: ' + r.limiting.join(', ') : ''}; advice: ${r.suggestionCodes.join(', ')}${names.length > ids.length ? `; not found in the library: ${names.length - ids.length}` : ''}. Advice only; the user decides.`; } },
    nextWorkoutCheck: { desc: 'RECOVERY+ check of the next planned workout: proceed or consider adjustment, limiting muscles', run(){
      const s = recSnap(); if(!s || !s.nextWorkout) return 'No planned workout (or RECOVERY+ unknown).'; const n = s.nextWorkout;
      return `Next planned workout ${n.scheduledAt.slice(0, 16)}: ${n.assessment}${n.limitingMuscles.length ? '; limiting: ' + n.limitingMuscles.join(', ') : ''}; advice: ${n.suggestionCodes.join(', ')}.`; } },
    liveFatigue: { desc: 'short-term fatigue per muscle inside the workout running now (normal within-session fatigue, not recovery)', run(){
      const s = recSnap(); if(!s || !s.activeSession) return 'No workout running (or no fatigue yet).';
      return Object.entries(s.activeSession.acuteFatigueByHead).sort((x, y) => (+y[1].fatigue || +y[1] || 0) - (+x[1].fatigue || +x[1] || 0)).slice(0, 10).map(([h, v]) => `${h} ${typeof v === 'object' ? JSON.stringify(v) : r1(v)}`).join('; '); } },
    recoverySupport: { desc: 'RECOVERY+ sleep and nutrition support: is food / sleep supporting recovery, goal assessment, reason codes', run(){
      const s = recSnap(); if(!s) return 'RECOVERY+ unknown.'; const n = s.support && s.support.nutrition, sl = s.support && s.support.sleep;
      return `Nutrition for recovery: ${n ? `${n.status} (${n.confidence}; goal ${n.goalContext || '?'}: ${typeof n.goalAssessment === 'string' ? n.goalAssessment : n.goalAssessment ? `energy ${String(n.goalAssessment.observedEnergyRelation || 'unknown').replace(/_/g, ' ')}, weight ${n.goalAssessment.estimatedWeightTrend || 'unknown'}` : 'unknown'}; ${n.reasons.join(', ') || 'no reasons'}; ${n.eligibleCompletedDays} finished days)` : 'not shared / unknown'}. Sleep: ${sl ? `${sl.status} (${sl.observedNights} nights; ${sl.reasons.join(', ')})` : 'no sleep data (unknown, not poor)'}.`; } },
    recoveryHistory: { desc: 'daily RECOVERY+ summaries for the last {days} days (default 21): readiness and which groups were still recovering', run(a){
      const C = G('AthleteRecHist'); if(!C) return 'No recovery history yet.'; const l = C.list(Math.max(3, Math.min(90, +(a && a.days) || 21)));
      return l.length ? l.map(x => `${x.day}: ${x.overall}; recovering ${x.rec.join(', ') || 'none'}${x.felt ? '; user said: ' + x.felt : ''}`).join('\n') : 'No recovery history yet.'; } },
  };

  // keys: only these (the Athlete Tree: "open" reads the branches, a few look-ups that need words or days stay); without keys: all but the tree's own
  const list = keys => (keys ? keys.filter(k => T[k]).map(k => [k, T[k]]) : Object.entries(T).filter(([, v]) => !v.tree)).map(([k, v]) => `${k}: ${v.desc}`).join('\n');
  async function run(name, args, ctx){
    const t_ = T[name]; if(!t_) return `Unknown tool "${String(name).slice(0, 30)}".`;
    try{ return cut(await t_.run(args && typeof args === 'object' ? args : {}, ctx || {})); }catch(e){ try{ console.warn('athlete tool', name, e); }catch(_){} return `Tool ${name} failed (unknown).`; }
  }
  // the "need" list from an answer → [{ tool, text }] (max 4, duplicates once)
  async function runAll(need, ctx){
    const seen = new Set(), out = [];
    for(const n of (Array.isArray(need) ? need : []).slice(0, 4)){ if(!n || typeof n !== 'object') continue; const name = String(n.tool || n.name || ''), args = n.args || {};
      const sig = name + JSON.stringify(args); if(seen.has(sig)) continue; seen.add(sig); out.push({ tool: name, args, text: await run(name, args, ctx) }); }
    return out;
  }
  const add = (name, spec) => { T[name] = spec; };
  // the same look-up at once, for the Athlete Tree (every tool here reads what is already on the phone)
  function read(name, a){ const t_ = T[name]; if(!t_) return ''; try{ const r = t_.run(a || {}, {}); return typeof r === 'string' ? r : ''; }catch(e){ console.warn('athlete tool', name, e); return ''; } }
  return { read, list, run, runAll, add, names: () => Object.keys(T), LIMIT };
})();
