// Athlete Profile (owner, 2026-12-08): ONE profile in two parts. Food Track · Gym Buddy — plain browser script, after state.js and guard.js.
//   visible()     what the USER typed into the app: age, sex, height, weight, goal, goal weight, experience, training days, where they train,
//                 injuries / limits, foods they are allergic to or avoid. Plain facts only: the app never asks intimate things (daily stress,
//                 mood): those come only from a watch or band, never from a question.
//   background()  what the APP worked out from all its systems (RECOVERY+, the diary, workouts, the coaches' memory, the watch when there
//                 is one): each fact with where it came from (src) and how sure it is (conf: low | medium | high). Never typed by the user,
//                 never shown as a form; the coaches and the engines use it to make educated suggestions, guesses and answers.
//   learned()     item 20: the one door to the background part for every reader (the coaches' `learned` part, the page's How Sure)
//   line()        the short "Profile they entered" line for the coaches' fact sheet (only what no other part already says)
// Owners stay where they are: the profile record (profile.*), targets, weights, gymPlan, foodPrefs, the memory. This module only READS and
// joins them; the visible page (js/athlete/profile-ui.js) saves through saveProfile() like every other profile field.
// New optional profile fields (part 5): trainAt 'gym' | 'home' | 'both', expSelf 'new' | 'some' | 'years', limits (text, ≤ 200).

const AthleteProfile = (() => {
  const G = n => { try{ return (0, eval)(n); }catch(e){ return undefined; } };
  const num = v => v === '' || v == null || !isFinite(+v) ? null : +v;
  const P = () => G('profile') || {};
  const TRAIN_AT = ['gym', 'home', 'both'], EXP = ['new', 'some', 'years'];

  // ---- the visible part: what they told the app ----
  function visible(){
    const p = P(), tg = G('targets') || null, fp = p.foodPrefs || {}, plan = G('gymPlan') || {};
    let w = null; try{ const lw = G('latestWeight'); w = typeof lw === 'function' ? num(lw()) : null; }catch(e){}
    let gw = null; try{ const S = G('AthleteState'); gw = S && S.goalWeight ? S.goalWeight() : null; }catch(e){}
    const days = [0, 1, 2, 3, 4, 5, 6].filter(d => plan[d] && plan[d].tpl && plan[d].tpl !== 'rest').length;
    return {
      age: num(p.age) >= 13 && num(p.age) <= 100 ? num(p.age) : null, sex: p.sex === 'm' || p.sex === 'f' ? p.sex : null, heightCm: num(p.height) > 0 ? num(p.height) : null,
      weightKg: w > 30 ? w : null, goal: tg && ['cut', 'bulk', 'recomp'].includes(tg.goal) ? tg.goal : null, goalWeightKg: gw && gw.kg ? gw.kg : null,
      experience: EXP.includes(p.expSelf) ? p.expSelf : null, trainDays: days || null, trainAt: TRAIN_AT.includes(p.trainAt) ? p.trainAt : null,
      limits: typeof p.limits === 'string' && p.limits.trim() ? p.limits.trim().slice(0, 200) : '',
      allergies: [...(fp.allergies || []), ...String(fp.allergyText || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean)],
      avoid: [...(fp.avoid || []), ...String(fp.avoidText || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean)],
    };
  }
  // how complete it is: the fields that matter for advice (for the page's "x of y filled")
  function filled(){ const v = visible(), keys = ['age', 'sex', 'heightCm', 'weightKg', 'goal', 'experience', 'trainDays', 'trainAt'];
    return { n: keys.filter(k => v[k] != null).length, of: keys.length, missing: keys.filter(k => v[k] == null) }; }

  // ---- the background part: what the app worked out ----
  function background(){
    const out = [], add = (key, value, src, conf) => { if(value != null && value !== '' && !(Array.isArray(value) && !value.length)) out.push({ key, value, src, conf }); };
    const S = G('AthleteState'), v = visible();
    try{ const x = S && S.experience ? S.experience() : null; if(x && x.level !== 'unknown') add('experience', x.level, { strength: 'workouts (strength vs body weight)', told: 'what they told the app + workouts' }[x.basis] || 'workouts (months trained)', x.basis === 'strength' && x.level !== 'beginner' && Object.keys(x.kinds || {}).length >= 2 ? 'high' : 'medium'); }catch(e){}
    try{ const h = S && S.habits ? S.habits() : null; if(h){ if(h.real != null) add('trainsPerWeek', h.real, 'workouts (last 8 weeks)', 'high');
      if(h.effort) add('usualEffort', ['low', 'medium', 'high', 'very_high', 'max'][h.effort.usualWord - 1], 'Effort ratings after workouts (last 12 weeks)', h.effort.n >= 10 ? 'high' : 'medium');
      if(h.recov) add('recoverySpeed', h.recov, h.recovBasis === 'recovery+' ? 'RECOVERY+ (learned from workouts)' : 'profiler', h.recovBasis === 'recovery+' ? 'medium' : 'low'); } }catch(e){}
    try{ const R = G('RecoveryPlus'), pg = R && R.snapshot ? ((R.snapshot() || {}).personal || {}).groups || {} : {}; const L = Object.entries(pg).filter(([, x]) => x.basis !== 'start');
      if(L.length) add('recoveryByMuscle', Object.fromEntries(L.map(([g, x]) => [g, x.f])), 'RECOVERY+', 'medium'); }catch(e){}
    try{ const AG = G('AthleteGuard'); const I = AG ? AG.injuries() : []; if(I.length) add('injuries', I.map(i => ({ group: i.group, level: i.level, src: i.src })), 'marks + what they told a coach + profile', 'high'); }catch(e){}
    try{ const b = S && S.get ? S.get('body') : null; if(b && b.trend) add('weightTrendKgWeek', b.trend.kgPerWeek, 'weigh-ins (smoothed)', b.trend.weeks >= 4 ? 'high' : 'medium'); }catch(e){}
    try{ const m = S && S.maintenance ? S.maintenance() : null; if(m && m.kcal) add('maintenanceKcal', m.kcal, 'diary + weigh-ins', m.days >= 20 && m.weeks >= 4 ? 'high' : 'medium'); }catch(e){}
    try{ const f = S && S.foodPrefs ? S.foodPrefs() : null; if(f){ if(f.greek && f.greek.length) add('eatsGreekDishes', f.greek.slice(0, 5), 'diary', 'medium'); if(f.cook) add('cooking', f.cook, 'diary + saved meals', 'medium'); } }catch(e){}
    try{ const st = S && S.stress ? S.stress() : null; if(st && st.status === 'raised') add('stress', 'raised', st.basis === 'said' ? 'a chat' : 'watch', 'low'); }catch(e){}
    try{ const u = S && S.get ? S.get('usage') : null; if(u && !u.error){ add('logsFood', u.food && u.food.level, 'diary', 'high'); add('logsWorkouts', u.gym && u.gym.level, 'workouts', 'high'); } }catch(e){}
    // where the two parts disagree, the coaches should know (e.g. typed "new" but lifts like an intermediate): the measured one wins for numbers
    const bx = out.find(x => x.key === 'experience'); if(bx && v.experience){ const want = { new: 'beginner', some: 'intermediate', years: 'advanced' }[v.experience]; if(want !== bx.value) add('experienceDiffers', `typed ${v.experience}, history says ${bx.value}`, 'profile vs workouts', 'medium'); }
    return out;
  }
  // item 20: the learned half as ONE door for everything that reads what the app worked out about the person. learned() = background();
  // { forCoaches: true } = only the facts no other fact-sheet part already states (experience, training days, recovery-speed label), and
  // never a fact the user corrected or said is not right (CoachThinks keys exp, days, recov).
  const COACH_KEYS = { experience: 'exp', trainsPerWeek: 'days', recoverySpeed: 'recov' };
  // Learning 1.0 batch 6: how sure each fact is comes from ONE place, the Athlete Picture (AthletePicture), so the About You page, the coaches
  // and the Monday review never disagree; the picture's own facts (recovery per muscle, the scorecard) are added after. Same shape as before.
  const CONF = { learning: 'low', fair: 'medium', sure: 'high' };
  function learned(o){ let all = background();
    try{ const AP = G('AthletePicture'); if(AP && AP.facts){ const F = AP.facts().filter(f => !f.fixed), m = new Map(F.map(f => [f.key, f]));
      all = all.map(x => { const f = m.get(x.key); return f ? { ...x, conf: CONF[f.sure] || x.conf, sure: f.sure } : x; });
      const have = new Set(all.map(x => x.key)); F.forEach(f => { if(!have.has(f.key)) all.push({ key: f.key, value: f.value, src: f.src, conf: CONF[f.sure] || 'low', sure: f.sure }); }); } }catch(e){}
    if(!(o && o.forCoaches)) return all;
    let off = []; try{ const CT = G('CoachThinks'); off = CT ? CT.off() : []; }catch(e){}
    return all.filter(x => COACH_KEYS[x.key] && !off.includes(COACH_KEYS[x.key]) && !(x.key === 'recoverySpeed' && x.value === 'normal')); }
  // the experience the engines should use: the history when it can tell, else what the user typed (part 5: the visible profile feeds the systems)
  function experienceLevel(){ let x = null; try{ const S = G('AthleteState'), CT = G('CoachThinks'); x = S && S.experience && !(CT && CT.off().includes('exp')) ? S.experience() : null; }catch(e){}   // item 10: corrected or Not Right → their own answer
    if(x && x.level && x.level !== 'unknown') return { level: x.level, src: x.basis === 'told' ? 'profile' : 'history' };
    const e = visible().experience; return e ? { level: { new: 'beginner', some: 'intermediate', years: 'advanced' }[e], src: 'profile' } : { level: 'unknown', src: 'none' }; }

  // the fact-sheet line: only what no other part already carries (age, sex, height, weight, goal and food rules are said elsewhere)
  function line(){ const v = visible(), bits = [];
    if(v.experience) bits.push(`experience they gave: ${{ new: 'new to training (under a year)', some: '1-3 years', years: 'over 3 years' }[v.experience]}`);
    if(v.trainAt) bits.push(`trains ${{ gym: 'in a gym (full equipment)', home: 'at home (suggest exercises that need little equipment; ask what they have if it matters)', both: 'both in a gym and at home' }[v.trainAt]}`);
    if(v.trainDays) bits.push(`plans ${v.trainDays} training days a week`);
    if(v.limits) bits.push(`limits they wrote (respect them in every workout): "${v.limits.replace(/["\n]/g, ' ')}"`);
    const d = background().find(x => x.key === 'experienceDiffers'); if(d) bits.push(`note: ${d.value} (use the history for weights)`);
    return bits.length ? 'Athlete Profile (typed by them): ' + bits.join('; ') + '.' : ''; }

  return { visible, background, learned, filled, experienceLevel, line, TRAIN_AT, EXP };
})();
