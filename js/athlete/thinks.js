// Coaches 3.0 B4 · "What Your Coach Thinks Of You": a quiet page in the Food Library (pill "About You", #knows). The user opens it; it is
// never pushed. Each line is a conclusion the app drew from the user's own records (nothing from the AI), with "Not Right" to forget it,
// plus the "How Well I Know You" meter. Self-contained (its own view #knowsView, its own clicks) so it can move to the future "your
// database" tab when Fridge / Shopping go (owner, message 9).
// Food Track · Gym Buddy — plain browser script, after supervisor.js. Reads AthleteState (maintenance, trend weight, day status),
// sessions, gymPlan, dayLog, targetFor, AthleteMemory, AthleteChats. Writes only profile.thinksOff (through saveProfile).
// profile.thinksOff = { <line key>: 'YYYY-MM-DD' }: lines the user said are not right; hidden and kept from the coaches for 60 days, then
// worked out again. Old profiles have none. Item 10: profile.thinksFix = { <key>: { v, at } }: the user's correction (see fix()).

const CoachThinks = (() => {
  const DAY = 864e5, OFF_DAYS = 60, KEYS = ['maint', 'pace', 'days', 'when', 'time', 'hard', 'protein', 'skip', 'swap', 'sets', 'reps', 'recov', 'effort', 'goal', 'exp', 'equip', 'greek', 'cook', 'sgoal', 'rest', 'fail', 'eat', 'tstyle', 'flow', 'mrShape', 'mrCarb', 'mrProt', 'mrGym', 'mrDays', 'mrSupp', 'gapWeigh', 'gapSex', 'gapKg', 'gapFood'];
  const isGap = k => /^gap/.test(k), clock = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const T_ = (k, o) => typeof t === 'function' ? t(k, o) : k;
  const E = s => typeof esc === 'function' ? esc(String(s)) : String(s).replace(/[&<>"]/g, '');
  const F = v => typeof fmt === 'function' ? fmt(v) : String(v);
  const P = () => (typeof profile !== 'undefined' && profile) ? profile : null;
  const today = () => typeof todayKey === 'function' ? todayKey() : new Date().toLocaleDateString('en-CA');
  const addD = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
  const S = () => typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions.filter(s => s && s.date) : [];
  const loc = () => typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB';
  const wdName = (wd, many) => { const d = new Date(2026, 10, 1 + ((wd - 0 + 7) % 7)); /* 1 Nov 2026 is a Sunday */ const n = d.toLocaleDateString(loc(), { weekday: 'long' }); return many && loc() === 'en-GB' ? n + 's' : n; };
  // Away Mode (js/away.js): away days are no evidence about habits; reach(n) = how far back n days at home go
  const wOf = d => typeof Away !== 'undefined' && Away.weight ? Away.weight(d) : 1;   // away but recorded = a quarter
  const offDay = d => typeof Away !== 'undefined' && Away.isOff(d), reach = n => typeof Away !== 'undefined' ? Away.reach(n) : n;
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + T_('thkAnd') + ' ' + a[a.length - 1];

  // the keys the user said are not right (last 60 days); damaged entries are ignored
  function off(){ const m = (P() || {}).thinksOff; if(!m || typeof m !== 'object') return [];
    const from = addD(today(), -OFF_DAYS), fx = fixes(); return Object.keys(m).filter(k => KEYS.includes(k) && typeof m[k] === 'string' && (m[k] > from || fx[k])); }   // a corrected line stays hidden (no 60-day limit)
  function forget(k){ const p = P(); if(!p || !KEYS.includes(k)) return false; p.thinksOff = p.thinksOff && typeof p.thinksOff === 'object' ? p.thinksOff : {}; p.thinksOff[k] = today(); save(); return true; }
  function restore(k){ const p = P(); if(!p || !p.thinksOff) return; delete p.thinksOff[k]; if(!Object.keys(p.thinksOff).length) delete p.thinksOff; save(); }
  const save = () => { try{ if(typeof saveProfile === 'function') saveProfile(); }catch(e){} };
  // item 10: correct a conclusion, not only hide it. profile.thinksFix = { <key>: { v, at: 'YYYY-MM-DD' } } (no expiry: the user's own answer).
  // A correction hides the learned line (like Not Right) and puts the user's answer in its place, for the page AND the coaches; where the app has a
  // real field for it, that field is set too, so every engine uses the answer: exp → profile.expSelf (AthleteProfile.experienceLevel then skips
  // the history), time → profile.gymTime (the planned training time), equip → profile.trainAt. Undo removes the correction (and those fields).
  const FIX = { exp: ['beginner', 'improving', 'intermediate', 'advanced'], days: ['1', '2', '3', '4', '5', '6', '7'], recov: ['faster', 'normal', 'slower'], cook: ['own', 'quick'],
    equip: ['gym', 'home', 'both'], time: 'time', maint: 'kcal', tstyle: ['low', 'mid', 'high'] };
  const FIELD = { exp: ['expSelf', v => ({ beginner: 'new', improving: 'mid', intermediate: 'some', advanced: 'years' }[v])], time: ['gymTime', v => v], equip: ['trainAt', v => v] };
  function fixOk(k, v){ const o = FIX[k]; if(!o) return null; v = String(v == null ? '' : v).trim();
    if(Array.isArray(o)) return o.includes(v) ? v : null;
    if(o === 'time') return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : null;
    const n = Math.round(+v); return n >= 1000 && n <= 6000 ? String(n) : null; }
  function fixes(){ const m = (P() || {}).thinksFix; if(!m || typeof m !== 'object') return {}; const out = {};
    Object.entries(m).forEach(([k, x]) => { const v = x && fixOk(k, x.v); if(v != null) out[k] = { v, at: x.at }; }); return out; }
  // the training style has a real setting already, the Gym Coach's Intensity (profile.gymStyle): Correct It sets that one, nothing in thinksFix; the card stays
  function fixStyle(p, v){ const was = [p.gymStyle, p.gymPrefAt]; p.gymStyle = v; p.gymPrefAt = Date.now(); changed();
    return () => { ['gymStyle', 'gymPrefAt'].forEach((f, i) => { if(was[i] === undefined) delete p[f]; else p[f] = was[i]; }); changed(); }; }
  function fix(k, val){ const p = P(), v = fixOk(k, val); if(!p || v == null) return null; if(k === 'tstyle') return fixStyle(p, v);
    const was = { fix: p.thinksFix && p.thinksFix[k] ? { ...p.thinksFix[k] } : null, off: p.thinksOff && p.thinksOff[k], field: FIELD[k] ? p[FIELD[k][0]] : undefined };
    p.thinksFix = p.thinksFix && typeof p.thinksFix === 'object' ? p.thinksFix : {}; p.thinksFix[k] = { v, at: today() };
    p.thinksOff = p.thinksOff && typeof p.thinksOff === 'object' ? p.thinksOff : {}; p.thinksOff[k] = today();
    if(FIELD[k]) p[FIELD[k][0]] = FIELD[k][1](v);
    changed(); return () => { if(was.fix) p.thinksFix[k] = was.fix; else { delete p.thinksFix[k]; if(!Object.keys(p.thinksFix).length) delete p.thinksFix; }
      if(was.off) p.thinksOff[k] = was.off; else if(p.thinksOff){ delete p.thinksOff[k]; if(!Object.keys(p.thinksOff).length) delete p.thinksOff; }
      if(FIELD[k]){ if(was.field === undefined) delete p[FIELD[k][0]]; else p[FIELD[k][0]] = was.field; } changed(); }; }
  function unfix(k){ const p = P(); if(!p || !p.thinksFix || !p.thinksFix[k]) return; delete p.thinksFix[k]; if(!Object.keys(p.thinksFix).length) delete p.thinksFix;
    if(p.thinksOff){ delete p.thinksOff[k]; if(!Object.keys(p.thinksOff).length) delete p.thinksOff; }
    if(FIELD[k]) delete p[FIELD[k][0]]; changed(); }
  const changed = () => { save(); try{ if(typeof AthleteContext !== 'undefined' && AthleteContext._clear) AthleteContext._clear(); if(typeof RecoveryPlus !== 'undefined' && RecoveryPlus.invalidate) RecoveryPlus.invalidate(); }catch(e){} };
  // the user's answer in words, for the page
  const FIXW = { exp: v => T_({ beginner: 'thkFixBeg', improving: 'thkFixImp', intermediate: 'thkFixInt', advanced: 'thkFixAdv' }[v]), days: v => T_('thkFixDaysV', { n: v }), recov: v => T_({ faster: 'thkFixFast', normal: 'thkFixNorm', slower: 'thkFixSlow' }[v]),
    cook: v => T_(v === 'own' ? 'thkFixOwn' : 'thkFixQuick'), equip: v => T_({ gym: 'apAtGym', home: 'apAtHome', both: 'apAtBoth' }[v]), time: v => v, maint: v => T_('thkFixKcal', { n: F(+v) }), tstyle: v => T_('styT_' + v) };
  const FIXG = { exp: 'gym', days: 'gym', recov: 'gym', equip: 'gym', time: 'gym', cook: 'food', maint: 'food' };

  // ---- the lines: { key, group: 'food' | 'body' | 'gym', text, sub } — only what the records support; missing data = no line ----
  // a lift that stands still (GymIntel.flat) while 80%+ of its sets go to failure, the most-done first → { id, pct, weeks } | null (About You, the coaches, the check-in)
  function failFlat(){ try{ const L = AthleteState.lifts(); for(const [id, v] of Object.entries(L).filter(([, v]) => v.failPct >= 80).sort((a, b) => b[1].n - a[1].n)){ const f = GymIntel.flat(id); if(f) return { id, pct: v.failPct, weeks: f.weeks }; } }catch(e){} return null; }
  function lines(){ const out = [], St = typeof AthleteState !== 'undefined' ? AthleteState : null;
    let mt = null; try{ mt = St && St.maintenance ? St.maintenance() : null; }catch(e){}
    if(mt) out.push({ key: 'maint', group: 'food', text: T_('thkMaint', { m: F(mt.kcal) }), sub: T_('thkMaintSub', { n: mt.days }) });
    if(typeof dayLog !== 'undefined' && typeof targetFor === 'function' && St && St.counts){ let n = 0, hit = 0;
      for(let i = 1, R = reach(14); i <= R; i++){ const d = addD(today(), -i); const w = St.dayWeight ? St.dayWeight(d) : St.counts(d) ? 1 : 0; if(!w) continue; let tg = null; try{ tg = targetFor(d); }catch(e){} if(!tg || !tg.p) continue; n += w;
        if((dayLog[d] || []).reduce((a, e) => a + (+e.p || 0), 0) >= tg.p * .9) hit += w; }
      if(n >= 5) out.push({ key: 'protein', group: 'food', text: T_('thkProtein', { a: Math.round(hit), b: Math.round(n) }), sub: T_('thkProteinSub') }); }
    let tw = null; try{ tw = St && St.trendWeight && typeof weights !== 'undefined' ? St.trendWeight(weights) : null; }catch(e){}
    if(tw && tw.kgPerWeek != null && tw.weeks >= 2){ const r = Math.round(Math.abs(tw.kgPerWeek) * 10) / 10;
      out.push({ key: 'pace', group: 'body', text: r < .1 ? T_('thkSteady') : T_(tw.kgPerWeek > 0 ? 'thkUp' : 'thkDown', { x: F(r) }), sub: T_('thkPaceSub', { kg: F(tw.kg) }) }); }
    let ge = null; try{ ge = St && St.goalEta ? St.goalEta() : null; }catch(e){} const gt = goalText(ge); if(gt) out.push({ key: 'goal', group: 'body', text: gt.text, sub: T_('thkGoalSub') });   // Coaches 3.0 B6
    // Coaches 3.0 C13: the strength goals they stated, with the honest timeline (one line each)
    let sg = []; try{ sg = St && St.strengthGoals ? St.strengthGoals() : []; }catch(e){}
    sg.forEach(x => { let e = null; try{ e = St.strengthEta(x); }catch(err){} const s = strengthText(e); if(s) out.push({ key: 'sgoal', group: 'gym', text: s, sub: T_('thkSGoalSub') }); });
    // 24 Dec 2026: the training style in one line; the page shows it as a card with the details (js/athlete/style.js), like the resting style (key 'rest')
    let ts = null; try{ ts = typeof AthleteStyle !== 'undefined' ? AthleteStyle.trainLine() : null; }catch(e){} if(ts) out.push({ key: 'tstyle', group: 'gym', ...ts });
    const s8 = S().filter(s => s.date >= addD(today(), -reach(56)) && s.date < today()), ss = s8.filter(s => !offDay(s.date)), first = ss.map(s => s.date).sort()[0];
    if(ss.length >= 4 && first){ const wks = Math.max(1, Math.min(8, Math.round(((new Date(today() + 'T12:00:00') - new Date(first + 'T12:00:00')) / DAY - (typeof Away !== 'undefined' ? Away.count(first, addD(today(), -1)) : 0)) / 7) || 1)), aw = [...new Set(s8.map(s => s.date))].filter(d => d >= first && offDay(d)), q = aw.reduce((a, d) => a + wOf(d), 0), days = (new Set(ss.map(s => s.date)).size + q) * wks / (wks + q / 7);
      const plan = typeof gymPlan !== 'undefined' && gymPlan ? [0, 1, 2, 3, 4, 5, 6].filter(d => gymPlan[d] && gymPlan[d].tpl && gymPlan[d].tpl !== 'rest').length : 0;
      out.push({ key: 'days', group: 'gym', text: T_('thkDays', { n: F(Math.round(days / wks * 10) / 10) }), sub: plan ? T_('thkDaysPlan', { p: plan }) : T_('thkDaysSub', { w: wks }) });
      const by = [0, 0, 0, 0, 0, 0, 0]; [...new Set(ss.map(s => s.date))].forEach(d => { by[new Date(d + 'T12:00:00').getDay()]++; }); aw.forEach(d => { by[new Date(d + 'T12:00:00').getDay()] += wOf(d); });
      const usual = [1, 2, 3, 4, 5, 6, 0].filter(wd => by[wd] >= Math.max(2, wks * .5));
      if(usual.length && usual.length <= 5) out.push({ key: 'when', group: 'gym', text: T_('thkWhen', { d: list(usual.map(wd => wdName(wd, true))) }), sub: T_('thkWhenSub') });
      const hrs = ss.map(s => { const x = new Date(s.start || ''); return isNaN(x) ? null : x.getHours() + x.getMinutes() / 60; }).filter(v => v != null).sort((a, b) => a - b);
      if(hrs.length >= 4){ const m = hrs[Math.floor(hrs.length / 2)], near = hrs.filter(h => Math.abs(h - m) <= 1.5).length; if(near >= hrs.length * .6){ const hh = Math.round(m * 2) / 2;
        out.push({ key: 'time', group: 'gym', text: T_('thkTime', { t: String(Math.floor(hh)).padStart(2, '0') + ':' + (hh % 1 ? '30' : '00') }), sub: T_('thkTimeSub') }); } }
      const main = st => st && st.done && (typeof isMainSet !== 'function' || isMainSet(st)), per = {}; ss.forEach(s => { const wd = new Date(s.date + 'T12:00:00').getDay(), n = (s.exercises || []).reduce((a, x) => a + (x.sets || []).filter(main).length, 0); (per[wd] = per[wd] || []).push(n); });
      const avg = Object.entries(per).filter(([, v]) => v.length >= 2).map(([wd, v]) => [+wd, v.reduce((a, b) => a + b, 0) / v.length]).sort((a, b) => b[1] - a[1]);
      if(avg.length >= 2 && avg[0][1] >= avg[1][1] * 1.2) out.push({ key: 'hard', group: 'gym', text: T_('thkHard', { d: wdName(avg[0][0], true) }), sub: T_('thkHardSub', { n: Math.round(avg[0][1]) }) }); }
    // Coaches 3.0 C12: food preferences from the diary (Greek dishes, how they cook)
    let fp = null; try{ fp = St && St.foodPrefs ? St.foodPrefs() : null; }catch(e){}
    if(fp && fp.greek.length) out.push({ key: 'greek', group: 'food', text: T_('thkGreek', { x: list(fp.greek) }), sub: T_('thkGreekSub') });
    if(fp && fp.cook) out.push({ key: 'cook', group: 'food', text: T_(fp.cook === 'own' ? 'thkCookOwn' : 'thkCookQuick'), sub: T_('thkCookSub') });
    // Coaches 3.0 B5: training habits (AthleteState.habits: saved workouts, rep ranges, recovery label)
    let h = null; try{ h = St && St.habits ? St.habits() : null; }catch(e){}
    if(h){ const xn = id => typeof exName === 'function' ? exName(id) : id;
      if(h.skips.length) out.push({ key: 'skip', group: 'gym', text: T_('thkSkip', { x: list(h.skips.slice(0, 3).map(x => xn(x.id))) }), sub: T_('thkSkipSub') });
      if(h.swaps.length) out.push({ key: 'swap', group: 'gym', text: T_('thkSwap', { a: xn(h.swaps[0].from), b: xn(h.swaps[0].to) }), sub: T_('thkSkipSub') });
      if(h.sets && h.sets.length) out.push({ key: 'sets', group: 'gym', text: T_('thkSets', { x: xn(h.sets[0].id), a: h.sets[0].did, b: h.sets[0].planned }), sub: T_('thkSetsSub', { a: h.sets[0].n, b: h.sets[0].of }) });
      if(h.reps.length) out.push({ key: 'reps', group: 'gym', text: T_('thkReps', { l: h.reps.slice(0, 3).map(x => `${xn(x.id)} ${x.range.replace('-', '–')}`).join(' · ') }), sub: T_('thkRepsSub') });
      if(h.recov && h.recov !== 'normal') out.push({ key: 'recov', group: 'gym', text: T_(h.recov === 'faster' ? 'thkRecFast' : 'thkRecSlow'), sub: T_('thkRecSub') });
      // the Effort slider: the one most telling line (harder lately > getting fitter > room to push > time of day > the usual rating)
      const e = h.effort; if(e){ const EK = ['efLow', 'efMed', 'efHigh', 'efVHigh', 'efMax'];
        out.push({ key: 'effort', group: 'gym', text: e.harder || e.trend === 'harder' ? T_('thkEffHarder') : e.trend === 'easier' ? T_('thkEffFitter') : e.room ? T_('thkEffRoom') : e.tod ? T_(e.tod === 'morning' ? 'thkEffAm' : 'thkEffPm') : T_('thkEffUsual', { e: T_(EK[e.usualWord - 1]) }), sub: T_('thkEffSub', { n: e.n }) }); } }
    // the Usage Profiler's details (22 Dec 2026): rests, sets to failure on a lift that stands still, when they eat, what is missing in the records
    const xn = id => typeof exName === 'function' ? exName(id) : id; let lf = {}; try{ lf = St && St.lifts ? St.lifts() : {}; }catch(e){}
    const LE = Object.entries(lf).sort((a, b) => b[1].n - a[1].n), rc = LE.filter(([, v]) => v.restCost).sort((a, b) => b[1].restCost.reps - a[1].restCost.reps)[0], rs = LE.filter(([, v]) => v.rest).slice(0, 3);
    if(rc){ const c = rc[1].restCost; out.push({ key: 'rest', group: 'gym', text: T_(c.reps === 1 ? 'thkRestCost1' : 'thkRestCost', { x: xn(rc[0]), n: c.reps }), sub: T_('thkRestCostSub', { a: clock(c.short), b: clock(c.long) }) }); }
    else if(rs.length) out.push({ key: 'rest', group: 'gym', text: T_('thkRest', { l: rs.map(([id, v]) => `${xn(id)} ${clock(v.rest)}`).join(' · ') }), sub: T_('thkRestSub') });
    const ff = failFlat(); if(ff) out.push({ key: 'fail', group: 'gym', text: T_('thkFail', { x: xn(ff.id) }), sub: T_('thkFailSub', { p: ff.pct, w: ff.weeks }) });
    let ft = null; try{ ft = St && St.foodTiming ? St.foodTiming() : null; }catch(e){}
    if(ft && ft.most) out.push({ key: 'eat', group: 'food', text: T_('thkEat_' + ft.most, { p: ft[ft.most] }), sub: T_('thkEatSub', { a: ft.first, b: ft.last, n: ft.days }) });
    try{ if(typeof MealFlow !== 'undefined') MealFlow.lines().forEach(l => out.push({ ...l, group: 'food' })); }catch(e){ console.warn('meal rhythm lines', e); }   // Meal Rhythm (js/athlete/mealflow.js): at most three
    let gp = []; try{ gp = St && St.gaps ? St.gaps() : []; }catch(e){}
    gp.forEach(x => out.push(x.k === 'weigh' ? { key: 'gapWeigh', group: 'gap', text: x.days == null ? T_('thkGapW0') : T_('thkGapW', { n: x.days }), sub: x.bw ? T_('thkGapWBw', { x: xn(x.bw) }) : T_('thkGapWFood') }
      : x.k === 'sex' ? { key: 'gapSex', group: 'gap', text: T_('thkGapSex'), sub: T_('thkGapSexSub') }
      : x.k === 'kg' ? { key: 'gapKg', group: 'gap', text: T_('thkGapKg', { x: xn(x.id), n: x.n }), sub: T_('thkGapKgSub') }
      : { key: 'gapFood', group: 'gap', text: T_('thkGapFood', { a: x.full, b: x.need }), sub: T_('thkGapFoodSub') }));
    // Coaches 3.0 C10: the experience level (Not Right → the weight suggestions and the coaches stop using it)
    let xp = null; try{ xp = St && St.experience ? St.experience() : null; }catch(e){}
    // Coaches 3.0 C11: the equipment they use, learned from what they log (Not Right → no equipment filter for suggestions)
    let eqU = null; try{ eqU = typeof GymIntel !== 'undefined' && GymIntel.equipment && (typeof sessions !== 'undefined' ? sessions : []).length >= 5 ? GymIntel.equipment() : null; }catch(e){}
    if(eqU && eqU.types.length) out.push({ key: 'equip', group: 'gym', text: T_('thkEquip', { x: list(eqU.types.map(e => typeof EL === 'function' ? EL(e) : e)) }), sub: eqU.machines.length ? T_('thkEquipSubM', { n: eqU.machines.length }) : T_('thkEquipSub') });
    if(xp && xp.level !== 'unknown') out.push({ key: 'exp', group: 'gym', text: T_({ beginner: 'thkExpB', improving: 'thkExpN', intermediate: 'thkExpI', advanced: 'thkExpA' }[xp.level]), sub: T_({ strength: 'thkExpSubS', typed: 'thkExpSubT' }[xp.basis] || 'thkExpSubH') });
    const o = off(); return out.filter(x => !o.includes(x.key)); }

  // Coaches 3.0 B6: the goal timeline in words ({ text }) from AthleteState.goalEta(); dates as "around 14 March" (8 weeks or less) or "around March 2027"
  function goalText(e){ if(!e) return null; const W = typeof bwOut === 'function' && typeof bwU === 'function' ? `${bwOut(e.kg)} ${bwU()}` : `${e.kg} kg`;
    const d = e.date ? new Date(e.date + 'T12:00:00').toLocaleDateString(loc(), e.weeks <= 8 ? { day: 'numeric', month: 'long' } : { month: 'long', year: 'numeric' }) : '';
    const k = { reached: 'thkGoalReached', on: 'thkGoal', fast: 'thkGoalFast', slow: 'thkGoalSlow', away: 'thkGoalAway', flat: 'thkGoalFlat', unknown: 'thkGoalWait' }[e.status];
    return k ? { text: T_(k, { kg: W, d }) } : null; }

  function strengthText(e){ if(!e) return ''; const n = typeof exName === 'function' ? exName(e.exId) : e.exId, w = e.reps > 1 ? `${e.kg} kg × ${e.reps}` : `${e.kg} kg`;
    const d = e.eta ? new Date(e.eta + 'T12:00:00').toLocaleDateString(loc(), e.weeks <= 8 ? { day: 'numeric', month: 'long' } : { month: 'long', year: 'numeric' }) : '';
    const k = { reached: 'thkSGoalDone', on: 'thkSGoal', behind: 'thkSGoalLate', far: 'thkSGoalFar', flat: 'thkSGoalFlat', unknown: 'thkSGoalWait' }[e.status];
    return k ? T_(k, { n, w, d }) : ''; }

  // ---- how well the app knows you, 0-100: the basics, weigh-ins, complete food days, workouts, what you told the coaches, chats ----
  function meter(){ const p = P() || {}, St = typeof AthleteState !== 'undefined' ? AthleteState : null; let s = 0;
    s += (p.sex ? 4 : 0) + (+p.height > 0 ? 4 : 0) + (+p.age > 0 ? 4 : 0) + (typeof targets !== 'undefined' && targets && targets.goal ? 3 : 0);   // 15
    const w = typeof weights !== 'undefined' && weights ? Object.keys(weights).filter(d => d >= addD(today(), -reach(28)) && +weights[d] > 30).length : 0; s += Math.min(15, w * 15 / 6);   // 15: 6 weigh-ins in 4 weeks
    let cd = 0; if(St && St.counts) for(let i = 1, R = reach(28); i <= R; i++) if(St.counts(addD(today(), -i))) cd++; s += Math.min(25, cd * 25 / 18);   // 25: 18 complete days in 4 weeks
    s += Math.min(25, S().filter(x => x.date >= addD(today(), -reach(56))).length * 25 / 12);   // 25: 12 workouts in 8 weeks
    let mem = 0; try{ mem = typeof AthleteMemory !== 'undefined' ? AthleteMemory.list().length : 0; }catch(e){} s += Math.min(10, mem * 10 / 4);   // 10: 4 things told
    let ch = 0; try{ ch = typeof AthleteChats !== 'undefined' && AthleteChats.days ? ['chef', 'gym'].reduce((a, c) => a + ((AthleteChats.days(c) || []).length), 0) : 0; }catch(e){} s += Math.min(10, ch * 10 / 6);   // 10: 6 days of chats
    const pct = Math.round(Math.max(0, Math.min(100, s)));
    return { pct, word: T_(pct < 30 ? 'thkM1' : pct < 60 ? 'thkM2' : pct < 85 ? 'thkM3' : 'thkM4') }; }

  // ---- the page ----
  const ICON = { food: 'bowl', body: 'scale', gym: 'gym', gap: 'info' };
  function render(){ const el = typeof document !== 'undefined' && document.getElementById && (document.getElementById('knowsThinks') || document.getElementById('knowsView')); if(!el) return;   // part 6: under Your Info on the Athlete Profile page
    let sty = { html: '', keys: [] }; try{ if(typeof AthleteStyle !== 'undefined') sty = AthleteStyle.cards(); }catch(e){ console.warn('style cards', e); }
    try{ if(typeof WorkoutFlow !== 'undefined') sty = { ...sty, html: sty.html + WorkoutFlow.card() }; }catch(e){ console.warn('flow card', e); }   // Workout Rhythm (js/athlete/flow.js)
    const ls = lines().filter(l => !sty.keys.includes(l.key)), m = meter(), R = 30, C = 2 * Math.PI * R, ic = k => typeof svgIcon === 'function' ? svgIcon(ICON[k] || 'info', 18, 2) : '';
    // item 20: how sure the app is of each line, from the learned half of the Athlete Profile (AthleteProfile.learned(): source + confidence)
    let bg = []; try{ bg = typeof AthleteProfile !== 'undefined' && AthleteProfile.learned ? AthleteProfile.learned() : []; }catch(e){}
    const BGK = { exp: 'experience', days: 'trainsPerWeek', recov: 'recoverySpeed', maint: 'maintenanceKcal', pace: 'weightTrendKgWeek', cook: 'cooking', greek: 'eatsGreekDishes' };
    const sure = k => { const f = bg.find(x => x.key === BGK[k]); return f && ['high', 'medium', 'low'].includes(f.conf) ? ' · ' + T_('thkSure', { c: T_('thkConf_' + f.conf) }) : ''; };
    const grp = g => { const l = ls.filter(x => x.group === g); return l.length ? `<h3 class="sect">${E(T_('thkG_' + g))}</h3><ul class="thklist">${l.map(x => `<li><span class="thkic" aria-hidden="true">${ic(g)}</span><div><b>${E(x.text)}</b><small>${E(x.sub + sure(x.key))}</small></div>`
      + `<div class="thkbtns">${FIX[x.key] ? `<button type="button" class="thkoff" data-thkfix="${E(x.key)}">${E(T_('thkFix'))}</button>` : ''}<button type="button" class="thkoff" data-thkoff="${E(x.key)}">${E(T_(isGap(x.key) ? 'thkHide' : 'thkForget'))}</button></div></li>`).join('')}</ul>` : ''; };
    const fx = fixes(), fl = Object.keys(fx).filter(k => FIXW[k]);
    const fixed = fl.length ? `<h3 class="sect">${E(T_('thkFixedH'))}</h3><ul class="thklist">${fl.map(k => `<li><span class="thkic" aria-hidden="true">${ic(FIXG[k])}</span><div><b>${E(T_('thkFixedT', { x: FIXW[k](fx[k].v) }))}</b><small>${E(T_('thkFixedSub_' + k))}</small></div>`
      + `<div class="thkbtns"><button type="button" class="thkoff" data-thkfix="${E(k)}">${E(T_('thkFixChange'))}</button><button type="button" class="thkoff" data-thkunfix="${E(k)}">${E(T_('thkFixUndo'))}</button></div></li>`).join('')}</ul>` : '';
    el.innerHTML = `<h2 class="thkh">${E(T_('thkTitle'))}</h2><div class="card thkmeter"><svg viewBox="0 0 72 72" role="img" aria-label="${E(T_('thkMeterA', { n: m.pct }))}"><circle cx="36" cy="36" r="${R}" fill="none" stroke="var(--t-line)" stroke-width="7"/>`
      + `<circle cx="36" cy="36" r="${R}" fill="none" stroke="var(--t-accent)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * m.pct / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 36 36)"/>`
      + `<text x="36" y="41" text-anchor="middle">${m.pct}%</text></svg><div><h2>${E(T_('thkMeterT'))}</h2><p>${E(m.word)}</p></div></div>`
      + `<p class="hint thkintro">${E(T_('thkIntro'))}</p>`
      + (sty.html ? `<h3 class="sect">${E(T_('styH'))}</h3>${sty.html}` : '')
      + (ls.length ? ['gap', 'food', 'body', 'gym'].map(grp).join('') : fl.length || sty.html ? '' : `<p class="hint thkempty">${E(T_('thkNone'))}</p>`) + fixed
      + (off().filter(k => !fx[k] && !isGap(k)).length ? `<p class="hint thkoffn">${E(T_('thkOffN', { n: off().filter(k => !fx[k] && !isGap(k)).length }))}</p>` : ''); }
  // the inline editor under a line: one button per answer, or a time / calorie box with Save
  function editor(k){ const o = FIX[k], cur = k === 'tstyle' ? (P() || {}).gymStyle : (fixes()[k] || {}).v;
    if(Array.isArray(o)) return `<div class="thkfixbox" data-fixfor="${E(k)}"><p class="hint">${E(T_('thkFixQ_' + k))}</p><div class="tchips thkchips">${o.map(v => `<button type="button" class="${cur === v ? 'on' : ''}" data-fixv="${E(v)}">${E(k === 'days' ? v : FIXW[k](v))}</button>`).join('')}</div></div>`;
    return `<div class="thkfixbox" data-fixfor="${E(k)}"><label for="thkFixIn">${E(T_('thkFixQ_' + k))}</label><input id="thkFixIn" ${o === 'time' ? 'type="time"' : 'type="number" inputmode="numeric" min="1000" max="6000" step="10"'} value="${E(cur || '')}">`
      + `<button type="button" class="btn small primary" data-fixsave="1">${E(T_('save'))}</button></div>`; }
  function wire(){ const el = typeof document !== 'undefined' && document.getElementById && document.getElementById('knowsView'); if(!el || el.dataset.w) return; el.dataset.w = '1';
    el.addEventListener('click', e => {
      const fb = e.target.closest('[data-thkfix]'); if(fb){ const k = fb.dataset.thkfix, li = fb.closest('li, .styft'); if(typeof Phone !== 'undefined') Phone.haptic();
        const open = el.querySelector(`.thkfixbox[data-fixfor="${k}"]`); if(open){ open.remove(); return; } el.querySelectorAll('.thkfixbox').forEach(x => x.remove());
        li.insertAdjacentHTML('afterend', li.matches('li') ? `<li class="thkfixli">${editor(k)}</li>` : editor(k)); const inp = el.querySelector('#thkFixIn'); if(inp) inp.focus(); return; }
      const vb = e.target.closest('[data-fixv], [data-fixsave]'); if(vb){ const box = vb.closest('.thkfixbox'), k = box.dataset.fixfor, v = vb.dataset.fixv != null ? vb.dataset.fixv : (el.querySelector('#thkFixIn') || {}).value;
        const u = fix(k, v); if(!u){ const inp = el.querySelector('#thkFixIn'); if(inp) inp.setAttribute('aria-invalid', 'true'); return; }
        if(typeof Phone !== 'undefined') Phone.haptic(); render(); if(typeof toast === 'function') toast(T_('thkFixDone'), T_('undo'), () => { u(); render(); }, 'saved'); return; }
      const ub = e.target.closest('[data-thkunfix]'); if(ub){ if(typeof Phone !== 'undefined') Phone.haptic(); unfix(ub.dataset.thkunfix); render(); return; }
      const b = e.target.closest('[data-thkoff]'); if(!b) return; const k = b.dataset.thkoff; if(typeof Phone !== 'undefined') Phone.haptic();
      if(!forget(k)) return; render(); if(typeof toast === 'function') toast(T_(isGap(k) ? 'thkHidden' : 'thkForgot'), T_('undo'), () => { restore(k); render(); }, 'info'); }); }
  if(typeof document !== 'undefined') wire();
  // the coaches: conclusions the user said are not right, in plain English (they must not rely on them)
  const NAMES = { tstyle: 'how the app reads their training style (sets, reps, effort, habits)', rest: 'how long they rest between sets and what it costs', fail: 'that sets to failure hold a lift back', eat: 'when they eat most of their calories', sgoal: 'their strength goal timeline', greek: 'that they often eat Greek dishes', cook: 'how they usually cook', equip: 'the equipment they use', exp: 'their experience level', maint: 'the real maintenance estimate', pace: 'the weight trend pace', days: 'how many days a week they train', when: 'their usual training days', time: 'their usual training time', hard: 'their hardest training day', protein: 'how often they reach protein', skip: 'the exercises they usually leave out', swap: 'the exercises they usually swap', sets: 'how many of the planned sets they usually do', reps: 'their best rep ranges', recov: 'their recovery speed label', goal: 'the goal weight timeline', flow: 'how the time of their workouts goes (Workout Rhythm)',
    mrShape: 'how they split their food over the day (one big meal or several)', mrCarb: 'when most of their carbs come', mrProt: 'when most of their protein comes', mrGym: 'what they usually eat before and after training', mrDays: 'how gym days and weekends differ in food', mrSupp: 'when they take or forget their supplements' };
  const FIXAI = { exp: v => `their experience level is ${v}`, days: v => `they train about ${v} days a week`, recov: v => v === 'normal' ? 'they recover at a normal speed (not faster or slower)' : `they recover ${v} than most`,
    cook: v => v === 'own' ? 'they often cook their own meals' : 'they mostly eat quick, ready foods (little cooking)', equip: v => ({ gym: 'they train in a gym', home: 'they train at home', both: 'they train both in a gym and at home' }[v]),
    time: v => `they usually train around ${v}`, maint: v => `their maintenance is about ${v} kcal a day` };
  const aiOff = () => { const fx = fixes(), o = off().filter(k => !fx[k] && !isGap(k)), c = Object.entries(fx).filter(([k]) => FIXAI[k]);
    return [o.length ? `The user said these conclusions about them are not right (do not rely on them or mention them): ${o.map(k => NAMES[k]).join(', ')}.` : '',
      c.length ? `The user corrected what the app worked out (their answer wins over the records): ${c.map(([k, x]) => FIXAI[k](x.v)).join('; ')}.` : ''].filter(Boolean).join(' '); };
  // Learning 1.0 batch 5: better answers with no AI (offline, no key, limit reached) — a question about something the app has learned is
  // answered with its own conclusions (the same lines as About You, minus the ones the user said are not right, with their corrections).
  // coach: 'food' (food + body lines) | 'gym' (gym + body lines). → text (head + up to 3 lines) | '' when the question is about none of them.
  const ASK = [
    ['maint', /maintenance|how many calories|calories (do|should) i|calorie needs?|συντηρησ|ποσεσ θερμιδεσ/],
    ['pace', /body ?weight|\b(losing|gaining|lose weight|gain weight|weight trend|scale)\b|ζυγαρια|χανω κιλα|παιρνω κιλα|βαροσ μου/], ['goal', /\bgoal\b|target weight|στοχο/],
    ['protein', /protein|πρωτειν/], ['days', /how often|how many (days|times|workouts)|ποσεσ φορεσ|ποσεσ μερεσ/], ['when', /which days|what days|ποιεσ μερεσ/],
    ['time', /what time|when do i (train|lift|work ?out)|τι ωρα/], ['exp', /\b(my level|beginner|improving|intermediate|advanced)\b|επιπεδο/], ['sgoal', /strength goal|\b1 ?rm\b|στοχο δυναμ/],
    ['recov', /recover|αποκατασ/], ['effort', /\beffort\b|how hard|ποσο δυσκολ/], ['skip', /skip|leave out|παραλειπ/], ['tstyle', /training style|how do i (usually )?train\b|high volume|low volume|στυλ προπονησ|πωσ προπονουμαι/], ['rest', /rest(ing)? (between|time|style)|στυλ διαλειμμ|(long|much) .*\brest\b|διαλειμμα/], ['fail', /to failure|εξαντληση|αποτυχια/], ['eat', /when do i eat|what time .*\beat|eat(ing)? late|τι ωρα τρωω|τρωω αργα/], ['cook', /\bcook|μαγειρ/]];
  function answer(text, coach){ const s = String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ'); if(!s.trim()) return '';
    const want = ASK.filter(([, re]) => re.test(s)).map(([k]) => k); if(!want.length) return '';
    const groups = coach === 'gym' ? ['gym', 'body'] : ['food', 'body'];
    let L = []; try{ L = lines().filter(l => want.includes(l.key) && groups.includes(l.group) && !off().includes(l.key)); }catch(e){ L = []; }
    const fx = fixes(); want.forEach(k => { if(fx[k] && FIXW[k] && groups.includes(FIXG[k] || 'gym') && !L.some(l => l.key === k)) L.push({ key: k, text: FIXW[k](fx[k].v) }); });
    return L.length ? T_('offLearned') + '\n' + L.slice(0, 3).map(l => '• ' + l.text).join('\n') : ''; }

  return { lines, meter, render, wire, off, forget, restore, aiOff, failFlat, goalText, strengthText, fix, unfix, fixes, answer, keys: () => KEYS.slice() };
})();
