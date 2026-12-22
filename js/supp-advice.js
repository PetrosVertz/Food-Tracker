// Supplement advice for the coaches (owner 20 Dec 2026: "the coaches need to be able to recommend or discourage certain supplements
// through the user's history and usage of the app"). Plain code, no AI, never writes anything. Food Track · Gym Buddy — plain browser
// script, after js/data/supplements.js and js/supplements.js; also loads in Node for tools/supp-advice-test.js.
//
// review(ctx) reads the user's own records and the catalogue (SUPP_DATA) and returns facts with a reason, never a diagnosis:
//   mine:  each supplement on the list with its catalogue row (or none), days taken in the last 7 of the days it was due
//   flags: { level, code, id?, ids?, txt }   level = 'discourage' (on the list, probably not worth it or doubled up)
//                                             'caution'    (on the list, mind how / when / ask a doctor)
//                                             'consider'   (not on the list, the records point to it; well-proven ones only)
//                                             'good'       (on the list and taken steadily)
// Rules (each needs the records it names; missing records = the rule stays quiet, never a guess):
//   doubled up      two from the same overlap group (creatine + creatine HCl, two omega-3 kinds, two magnesium kinds, zinc + ZMA, multivitamin + a single
//                   vitamin it already holds); two or more caffeine products
//   keep apart      two that the catalogue keeps apart, taken at the same usual time
//   stimulant late  a 'late' supplement while most workouts start at 18:00 or later, or sleep is a possible concern (RECOVERY+)
//   ask a doctor    the catalogue tip says to ask a doctor first (medicine, thyroid, pregnancy, blood thinners)
//   no training     a pre / during / post workout supplement and no workout in the last 14 days (while workouts were logged before)
//   protein covered a protein powder while food alone reached the protein target on most complete days (at least 5 complete days)
//   not steady      a supplement that builds up over weeks (creatine, beta-alanine, ashwagandha …) taken on 3 or fewer of its last 7 due days
//   steady          taken on 6 or 7 of its last 7 due days
//   consider        creatine (3+ workouts a week for 4 weeks, no creatine), protein powder (protein under 80 % of target on most complete days),
//                   electrolytes (workouts average 90 minutes or more), vitamin D (November to March, none on the list and no multivitamin)
// The app reminds, it does not prescribe: doses stay the catalogue's label doses; anything with a health warning says to ask a doctor.

const SuppAdvice = (() => {
  const OVERLAP = [
    ['creatine', 'creahcl'], ['omega3', 'krill', 'algae'], ['magnesium', 'magglycinate', 'zma'], ['zinc', 'zma'],
    ['whey', 'clearwhey', 'plantprot', 'eggprot'],
  ];
  const IN_MULTI = ['vitd', 'vitc', 'vite', 'b6', 'b12', 'bcomplex', 'folate', 'biotin', 'selenium', 'iodine', 'zinc'];
  const CAFFEINE = ['caffeine', 'prewo', 'greentea'];
  const BUILDS = ['creatine', 'creahcl', 'betaala', 'ashwa', 'hmb', 'betaine', 'saffron', 'rhodiola', 'phosphatidylserine', 'maca', 'glucosamine', 'chondroitin', 'collagen', 'omega3', 'krill', 'algae'];
  const PROTEIN = ['whey', 'casein', 'clearwhey', 'plantprot', 'eggprot', 'gainer'];
  const nm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const dk = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addD = (day, n) => { const x = new Date(day + 'T12:00:00'); x.setDate(x.getDate() + n); return dk(x); };
  let ROWS = null;
  const rows = () => ROWS || (ROWS = (typeof SUPP_DATA !== 'undefined' ? SUPP_DATA : []).map(r => ({ id: r[0], en: r[1], el: r[2], dose: r[3], unit: r[4], times: r[5], need: r[7] || {} })));
  const byId = id => rows().find(r => r.id === id) || null;
  // the catalogue row of a saved supplement: by its catalogue id, else by its name (English or Greek)
  const rowOf = s => { if(!s) return null; if(s.qid){ const r = byId(s.qid); if(r) return r; } const n = nm(s.name); return n ? rows().find(r => nm(r.en) === n || nm(r.el) === n) || null : null; };
  const nameOf = id => (byId(id) || {}).en || id;

  // everything review() reads, from the app's globals (each one optional)
  function read(){ const g = n => { try{ return typeof globalThis[n] !== 'undefined' ? globalThis[n] : undefined; }catch(e){ return undefined; } };
    const G = n => { try{ switch(n){ case 'supps': return typeof supps !== 'undefined' ? supps : undefined; case 'suppLog': return typeof suppLog !== 'undefined' ? suppLog : undefined;
      case 'sessions': return typeof sessions !== 'undefined' ? sessions : undefined; case 'dayLog': return typeof dayLog !== 'undefined' ? dayLog : undefined;
      case 'targetFor': return typeof targetFor !== 'undefined' ? targetFor : undefined; case 'todayKey': return typeof todayKey !== 'undefined' ? todayKey : undefined;
      case 'dayInfo': return typeof dayInfo !== 'undefined' ? dayInfo : undefined; default: return g(n); } }catch(e){ return undefined; } };
    let sleep = null; try{ const s = typeof RecoveryPlus !== 'undefined' && RecoveryPlus.snapshot ? RecoveryPlus.snapshot() : null; sleep = s && s.support && s.support.sleep ? s.support.sleep.status || null : null; }catch(e){}
    const dayStatus = d => { try{ return typeof AthleteState !== 'undefined' && AthleteState.dayStatus ? AthleteState.dayStatus(d) : ''; }catch(e){ return ''; } };
    const tk = G('todayKey');
    return { supps: G('supps') || [], suppLog: G('suppLog') || {}, sessions: G('sessions') || [], dayLog: G('dayLog') || {}, targetFor: G('targetFor'), dayInfo: G('dayInfo'),
      dayStatus, sleep, away: d => typeof Away !== 'undefined' && Away.isOff(d), today: typeof tk === 'function' ? tk() : dk(new Date()) }; }

  function review(ctx){ ctx = ctx || read();
    const isAway = d => !!(ctx.away && ctx.away(d)), today = ctx.today, sl = ctx.suppLog || {}, list = (ctx.supps || []).filter(s => s && s.id), flags = [];
    const add = (level, code, txt, x) => flags.push(Object.assign({ level, code, txt }, x || {}));
    // ---- workouts: last 28 days and the 28 before ----
    const ses = (ctx.sessions || []).filter(s => s && s.start).map(s => ({ d: s.date || String(s.start).slice(0, 10), h: new Date(s.start).getHours(), mins: +s.mins || 0 }));
    const last28 = ses.filter(s => s.d > addD(today, -28) && s.d <= today), last14 = ses.filter(s => s.d > addD(today, -14) && s.d <= today);
    const perWeek = last28.length / 4, lateShare = last28.length >= 4 ? last28.filter(s => s.h >= 18).length / last28.length : 0;
    const withMins = last28.filter(s => s.mins > 0), avgMins = withMins.length >= 4 ? withMins.reduce((a, s) => a + s.mins, 0) / withMins.length : 0;
    const gymDay = d => { try{ return typeof ctx.dayInfo === 'function' ? ctx.dayInfo(d).type === 'gym' : ses.some(s => s.d === d); }catch(e){ return false; } };
    // ---- protein: complete days in the last 14 (half-logged days never count) ----
    let pDays = 0, pMet = 0, pLow = 0;
    for(let i = 1; i <= 14; i++){ const d = addD(today, -i), l = (ctx.dayLog || {})[d] || []; if(!l.length) continue; const st = ctx.dayStatus ? ctx.dayStatus(d) : ''; if(isAway(d) || st === 'low' || st === 'part') continue;
      let tg = null; try{ tg = typeof ctx.targetFor === 'function' ? ctx.targetFor(d) : null; }catch(e){} if(!tg || !(+tg.p > 0)) continue;
      const p = l.reduce((a, e) => a + (+e.p || 0), 0); pDays++; if(p >= +tg.p * .95) pMet++; else if(p < +tg.p * .8) pLow++; }
    // ---- the list ----
    const mine = list.map(s => { const r = rowOf(s), due = [];
      if(s.often !== 'needed' && s.often !== 'asneeded') for(let i = 1, n = 0; n < 6 && i < 90; i++){ const d = addD(today, -i); if(isAway(d)) continue; n++; if(s.often === 'training' && !gymDay(d)) continue; due.push(d); }   // Away Mode: days away are skipped, the 6 days at home before count
      const taken = due.filter(d => (((sl[d] || {}).takes || {})[s.id] || []).length).length;
      return { s, r, id: r ? r.id : null, name: s.name || (r && r.en) || '?', due: due.length, taken, time: s.usualTime || '' }; });
    const ids = new Set(mine.map(m => m.id).filter(Boolean)), has = id => ids.has(id), nameIn = id => (mine.find(m => m.id === id) || {}).name || nameOf(id);
    // doubled up
    for(const grp of OVERLAP){ const on = grp.filter(has); if(on.length >= 2) add('discourage', 'double', `${on.map(nameIn).join(' and ')} do the same job: one is enough.`, { ids: on }); }
    if(has('multi')){ const dup = IN_MULTI.filter(has); if(dup.length) add('caution', 'in_multi', `A multivitamin usually already has ${dup.map(nameIn).join(', ')}: check the label before taking both.`, { ids: ['multi', ...dup] }); }
    const caf = CAFFEINE.filter(has); if(caf.length >= 2) add('caution', 'caffeine_stack', `${caf.map(nameIn).join(', ')} all have caffeine: together with coffee, keep the whole day under about 400 mg.`, { ids: caf });
    // keep apart, same usual time
    for(const m of mine){ const ap = m.r && m.r.need.apart; if(!ap) continue; for(const o of mine){ if(o === m || !o.id || !ap.includes(o.id) || m.id > o.id) continue;
      const same = m.time && o.time ? m.time === o.time : (m.r.times || []).some(x => x !== 'any' && (o.r && o.r.times || []).includes(x));
      if(same) add('caution', 'apart', `${m.name} and ${o.name} should be a few hours apart, but they are set for the same time.`, { ids: [m.id, o.id] }); } }
    // per supplement
    for(const m of mine){ const r = m.r, n = r ? r.need : {}; if(!r) continue; const tip = (n.tip || [''])[0];
      if(n.late && (lateShare >= .5 || ctx.sleep === 'possible_concern')) add('caution', 'late', `${m.name} is a stimulant (not within about 6 hours of bed)` + (lateShare >= .5 ? `, and most workouts start at 18:00 or later.` : `, and sleep looks short lately (RECOVERY+).`), { id: r.id });
      const doc = tip.match(/[^.]*\bdoctor[^.]*\./i); if(doc) add('caution', 'doctor', `${m.name}: ${doc[0].trim()}`, { id: r.id });
      if(['pre', 'during', 'post'].includes(n.kind) && ses.length && !last14.length && !Array.from({ length: 14 }, (_, i) => addD(today, -i)).some(isAway)) add('discourage', 'no_training', `${m.name} is a workout supplement and there has been no workout in the last 14 days.`, { id: r.id });
      if(PROTEIN.includes(r.id) && r.id !== 'gainer' && pDays >= 5 && pMet / pDays >= .7) add('discourage', 'protein_covered', `Food alone reached the protein target on ${pMet} of ${pDays} complete days: ${m.name} may not be needed every day.`, { id: r.id });
      if(BUILDS.includes(r.id) && m.due >= 4 && m.taken <= 3) add('caution', 'not_steady', `${m.name} works with daily use, but it was ticked on ${m.taken} of its last ${m.due} days.`, { id: r.id });
      else if(m.due >= 4 && m.taken >= m.due - 1) add('good', 'steady', `${m.name}: taken on ${m.taken} of its last ${m.due} days.`, { id: r.id }); }
    // consider (not on the list; well-proven ones only, and only when the records point to them)
    if(!has('creatine') && !has('creahcl') && last28.length >= 12) add('consider', 'creatine', `About ${Math.round(perWeek)} workouts a week for 4 weeks and no creatine: it is the best-proven strength supplement (5 g a day, any time).`, { id: 'creatine' });
    if(!PROTEIN.some(has) && pDays >= 5 && pLow / pDays >= .6) add('consider', 'protein', `Protein was under 80 % of the target on ${pLow} of ${pDays} complete days: a protein shake is an easy way to close the gap (log it as a food).`, { id: 'whey' });
    if(!has('electrolytes') && !has('salt') && avgMins >= 90) add('consider', 'electrolytes', `Workouts average about ${Math.round(avgMins)} minutes: electrolytes help on long or hot sessions.`, { id: 'electrolytes' });
    const mo = +today.slice(5, 7); if((mo >= 11 || mo <= 3) && !has('vitd') && !has('multi') && list.length) add('consider', 'vitd', 'It is winter and there is no vitamin D on the list: many people run low now. A blood test tells for sure.', { id: 'vitd' });
    return { mine: mine.map(m => ({ name: m.name, id: m.id, taken: m.taken, due: m.due, time: m.time })), flags,
      facts: { workouts28: last28.length, perWeek: Math.round(perWeek * 10) / 10, lateShare: Math.round(lateShare * 100), avgMins: Math.round(avgMins), proteinDays: pDays, proteinMet: pMet, proteinLow: pLow, sleep: ctx.sleep || 'unknown' } }; }

  // the catalogue facts for a supplement on the list or asked about: what the coach may repeat
  function facts(id){ const r = byId(id); if(!r) return null; const n = r.need;
    const with_ = { meal: 'with a meal', carbs: 'with a meal that has carbs and protein', fat: 'with a meal that has some fat', empty: 'on an empty stomach', water: 'with a big glass of water' }[n.with];
    return [`${r.en}: label dose ${r.dose} ${r.unit}`, n.wo && n.wo !== 'any' ? `${n.wo === 'pre' ? 'before' : n.wo === 'post' ? 'after' : 'during'} the workout` : null, with_ || null,
      n.water ? `+${n.water} ml water a day` : null, n.apart ? `keep apart from ${n.apart.map(nameOf).join(', ')}` : null, n.late ? 'not within 6 hours of bed' : null,
      n.tip ? `tip: ${n.tip[0]}` : null].filter(Boolean).join('; '); }

  // compact text for the coaches (tools.js › supplementAdvice)
  function text(rv){ rv = rv || review(); const L = [], f = rv.facts, by = lv => rv.flags.filter(x => x.level === lv);
    L.push(rv.mine.length ? `On the list: ${rv.mine.map(m => `${m.name}${m.due ? ` (taken ${m.taken}/${m.due} due days)` : ''}${m.id ? '' : ' (not in the catalogue: unknown, say so)'}`).join(', ')}.` : 'No supplements on the list.');
    L.push(`Records used: ${f.workouts28} workouts in 28 days (${f.perWeek}/week, ${f.lateShare} % at 18:00 or later${f.avgMins ? `, about ${f.avgMins} min each` : ''}); protein: ${f.proteinDays} complete days (target met ${f.proteinMet}, under 80 % ${f.proteinLow}); sleep ${f.sleep}.`);
    for(const [lv, h] of [['discourage', 'Probably not worth it / doubled up'], ['caution', 'Mind this'], ['consider', 'Could help (not on the list)'], ['good', 'Going well']]){ const x = by(lv); if(x.length) L.push(`${h}:\n- ` + x.map(y => y.txt).join('\n- ')); }
    if(!rv.flags.length) L.push('Nothing to flag from the records.');
    L.push('Rules: you may recommend one or advise against one, always with the reason above; label doses only; health warnings (medicine, thyroid, pregnancy, blood thinners, diabetes) = ask a doctor first; never diagnose or promise a cure; a supplement not in the catalogue = say what you do not know; the user decides.');
    return L.join('\n'); }

  return { review, text, facts, rowOf, read, OVERLAP };
})();
if(typeof module !== 'undefined') module.exports = SuppAdvice;
