// Today's food: daily log, targets, macros, plan my day, quick add, weigh-in. (functions only)
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

function infoOfEntry(e){
  if(e.kind === 'meal'){ const m = meals.find(x => x.id === e.refId); return m ? { name: m.name, icon: mealIcon(m), unit: 'g', per: m, meal: m, piece: null } : null; }
  const f = foods.find(x => x.id === e.refId); return f ? fInfo_(f) : null;
}

function dayInfo(d){
  if(days[d]) return days[d];
  const pl = planFor(d); if(pl) return { ...pl, guessed: true };   // your weekly gym plan comes first
  const wk = days[addDays(d, -7)];   // same weekday last week is a good guess for a gym schedule
  return wk ? { type: wk.type, work: wk.work, time: wk.time, guessed: true } : { type: 'rest' };
}

// V3: the Gym Day / Rest Day label, one answer for every screen. Order: the day's stored status (a manual choice, or what a started workout set) →
// a workout already done that day → the plan (or last week's guess) → Rest Day. It only READS days / sessions / gymPlan; nothing is written,
// so a manual override never touches workout history, planner targets or the streak. The time is the real stored one: never made up.
function dayStatus(d){
  const o = days[d]; if(o && o.type) return { type: o.type === 'gym' ? 'gym' : 'rest', time: o.type === 'gym' ? o.time || '' : '' };
  if((typeof sessions !== 'undefined' ? sessions : []).some(s => s && s.date === d)) return { type: 'gym', time: '' };
  const di = dayInfo(d); if(di.type !== 'gym') return { type: 'rest', time: '' };
  if(planFor(d)){ const rp = gymPlan[new Date(d + 'T12:00:00').getDay()]; return { type: 'gym', time: (rp && rp.time) || '' }; }   // planFor() fills a default time; show only one that was set
  return { type: 'gym', time: di.time || '' };
}
// Dec 2026 (owner): the Rest Day pill left the hero card (the gym-day line above already says it); the Daily Targets knob sits in that corner.
// A line icon (svgIcon 'knob', like the other icons) that opens the Daily Targets pop-up (openTargets).
function tgKnobHtml(){ return `<button class="tgknob" type="button" data-targets aria-label="${esc(t('targetsPopT'))}">${svgIcon('knob', 26, 1.9)}</button>`; }

// Targets keep their history: `targets.hist` = [{ before: 'YYYY-MM-DD', goal, gym, rest, fib }], each step = the numbers that were in force for days BEFORE that date.
// So switching Recomp → Cut changes today and later only; older days keep what they had. No new saved key (it lives inside `targets`, so backups carry it).
function targetsOn(d){ if(!targets) return null; const h = (targets.hist || []).filter(x => x && x.before > d).sort((a, b) => (a.before < b.before ? -1 : 1))[0]; return h || targets; }
// call with the old and the new targets object right before saving the new one: returns the new one with the old numbers added as a history step
function targetsStamp(oldT, newT){
  const snap = x => JSON.stringify([x.goal || '', x.gym || null, x.rest || null, x.fib || null]);
  const hist = Array.isArray(oldT && oldT.hist) ? oldT.hist.filter(x => x && x.before) : [], today = todayKey();
  if(oldT && oldT.gym && oldT.rest && snap(oldT) !== snap(newT) && !hist.some(x => x.before === today)) hist.push({ before: today, goal: oldT.goal, gym: oldT.gym, rest: oldT.rest, fib: oldT.fib || null });
  if(hist.length) newT.hist = hist.slice(-60); else delete newT.hist;
  return newT;
}
function targetFor(d){ const tg = targetsOn(d); if(!tg) return null; const di = dayInfo(d); return tg[di.type === 'gym' ? 'gym' : 'rest'] || null; }

// carb windows around the workout (minutes since midnight)
// carbWindows() left in Dec 2026: the windows of the day are Fuel.plan(d) (js/fuel.js), one engine for every screen and both coaches

// the Log Food window follows the visible screen, so the search bar sits right above the keyboard
// (by id, not $(): the phone can resize while the app is still loading, before $ exists)
function lwFit(){ const ov = document.getElementById('ovLog'), vv = window.visualViewport; if(!vv || !ov || !ov.classList.contains('open')) return;
  ov.style.setProperty('--lwvh', vv.height + 'px'); ov.style.setProperty('--lwvt', vv.offsetTop + 'px'); ov.classList.add('kbfit'); }
if(window.visualViewport){ visualViewport.addEventListener('resize', lwFit); visualViewport.addEventListener('scroll', lwFit); }
// pulled down = Back (drafts are dropped with the same note)
function openLogSearch(){ $('lSearch').value = ''; LW = { rows: {}, open: null, added: [], cat: null }; $('lAdded').innerHTML = ''; $('lWhenBox').innerHTML = ''; $('lEdit').innerHTML = ''; $('lEdit').classList.remove('open'); $('ovLog').classList.remove('hasadded'); drawLog(); popPull($('ovLog').querySelector('.sheet'), () => $('ovLog').querySelector('.lwback').click()); open('ovLog'); lwFit(); setTimeout(() => $('lSearch').focus(), 120); }

// ---------- targets ----------
// ---------- Fill My Macros (0.7.4.3): its 2–3 suggestions wait greyed at the top of Eaten, looking exactly like Eaten cards, each with Add ----------
// Food Coach's "what should I eat?" gives the same cards in the chat (logQSuggest); adding in either place adds it in both.
function renderPlan(){
  const p = plans[curDay], el = $('planShow');
  // one card per food (Banana, then Chicken…), each with its own Add; added or swiped-away foods leave the list
  el.innerHTML = p ? (p.meals || []).map((m, i) => m.logged ? '' : (m.items || []).map((it, j) => it.logged || !(Number(it.grams) > 0) ? '' : planItemCardHtml(m, i, j, it)).join('')).join('') : '';
}
const planName = m => m.title || (m.items || []).map(it => it.name).join(', ');
const planAmt = m => (m.items || []).map(it => `${it.name} ${r1(it.grams || 0)} g`).join(' · ');
function planRowHtml(m){
  return `<div class="et"><span class="name"><span class="nmt">${esc(planName(m))}</span></span><small class="esub"><b class="p">P ${fmt(m.protein || 0)}</b> · <b class="c">C ${fmt(m.carbs || 0)}</b> · <b class="f">F ${fmt(m.fat || 0)}</b> · <span class="eamt">${esc(planAmt(m))}</span></small></div><span class="ekc">${Math.round(m.kcal || 0)}<small>kcal</small></span>`;
}
// what one suggested food is (looked up without saving anything) and its numbers for the grams shown
function planItemInfo(it, save){
  const meal = meals.find(x => norm(x.name) === norm(it.name));
  if(meal) return { name: meal.name, icon: mealIcon(meal), unit: 'g', per: meal, meal };
  const ref = matchIng([it.name, it.name_en]); let f = null, g = null;
  if(ref && ref.type === 'my') f = foods.find(x => x.id === ref.id);
  else if(ref && ref.type === 'gen'){ g = GENBY[ref.id]; if(g && save) f = saveGeneric(g); }
  if(f) return { name: foodName(f), icon: iconOf(f) || '', unit: f.unit, per: f, food: f };
  return g ? { name: it.name, icon: '', unit: g.unit, per: g, gen: g } : null;
}
function planItemCardHtml(m, i, j, it){
  const info = planItemInfo(it, false), x = info ? macrosFor(info.per, Number(it.grams)) : null;
  const sub = x ? `<b class="p">P ${fmt(x.p)}</b> · <b class="c">C ${fmt(x.c)}</b> · <b class="f">F ${fmt(x.f)}</b> · ` : '';
  return `<div class="card eatrow sugg" data-pi="${i}" data-pj="${j}"><div class="et"><span class="name"><span class="nmt">${esc(it.name)}</span></span><small class="esub">${sub}<span class="eamt">${r1(it.grams || 0)} g</span></small></div>${x ? `<span class="ekc">${x.kcal}<small>kcal</small></span>` : ''}<button class="sgadd" type="button" data-plog="${i}" data-pj="${j}">${t('add')}</button></div>`;
}
// ask (owner, 9 Dec 2026): the user's own words when the Food Coach asked for ideas ("what can I eat tonight for 95 g protein?"): the ideas answer THAT
function planPrompt(ask){
  const tg = targetFor(curDay), di = dayInfo(curDay), tot = dayTotals(curDay), isToday = daysUntil(curDay) === 0;
  const fr = liveItems().map(x => `${x.info.name}: ${fmtSize(x.it.qty, x.info.unit)}`).join('; ');
  const fl = foods.slice(0, 70).map(f => `${foodName(f)} (${f.kcal}kcal P${f.protein} C${f.carbs} F${f.fat} per 100${f.unit}${f.state === 'uncooked' ? ', weighed raw' : ''})`).join('; ');
  const ml = meals.map(m => `${m.name} (per 100 g cooked: ${m.kcal}kcal P${m.protein} C${m.carbs} F${m.fat})`).join('; ');
  const eaten = (dayLog[curDay] || []).map(e => `${e.time} ${e.name} ${e.amt}${e.unit}`).join('; ');
  // Coaches 2.0 step 5: Fill My Macros IS the Food Coach (owner): same voice, same shared facts and memories (AI.knows as 'chef'), and what was said in today's Food Coach chat
  const said = typeof AthleteChats !== 'undefined' ? AthleteChats.today('chef', 6) : '';
  return `${AI.voice('chef')}Here you are the Food Coach answering the Fill My Macros button: you plan the rest of the day's eating for someone who lifts weights. Write all text in ${lang === 'el' ? 'Greek' : 'English'}.${said ? `\nWhat they told you in today's chat (respect it): ${said}` : ''}
Day: ${di.type === 'gym' ? `GYM DAY, ${di.work || 'upper'} workout at ${di.time || '18:00'}` : 'REST DAY'}. Goal: ${targets.goal}.
Targets for the whole day: ${tg.k} kcal, protein ${tg.p} g, carbs ${tg.c} g, fat ${tg.f} g, fibre ${fibTarget(tg)} g.
Electrolytes so far: sodium ${Math.round(tot.na || 0)} mg (guideline ~2300), potassium ${Math.round(tot.k || 0)} mg (aim ~3400): include potassium-rich foods${di.type === 'gym' ? ', and a potassium-rich carb such as a banana 30-60 min before training' : ''}.
Already eaten today: ${eaten || 'nothing'} (totals ${Math.round(tot.kcal)} kcal, P ${Math.round(tot.p)}, C ${Math.round(tot.c)}, F ${Math.round(tot.f)}).
${isToday ? `Time now: ${nowHM()}. Only plan meals from now on.` : 'Plan the whole day.'}
${kitchenOn() ? `In the fridge/cupboard (use these FIRST): ${fr || 'nothing logged'}.\n` : ''}Their saved foods: ${fl || 'none'}.
Their home-cooked meals: ${ml || 'none'}.
Carb timing: ${di.type !== 'gym' ? 'spread carbs evenly; protein every 3-4 h.' : di.work === 'legs' || di.work === 'full' ? 'put most carbs in the meals 2-3 h before and within 2 h after the workout.' : di.work === 'cardio' ? 'light carb snack 1-2 h before, normal carbs after; remind to hydrate.' : 'moderate carbs before and after, rest spread out.'}
${ask ? '' : planRhythm()}REMAINING for the rest of today (plan exactly this, NEVER more): ${Math.max(0, Math.round(tg.k - tot.kcal))} kcal, protein ${Math.max(0, Math.round(tg.p - tot.p))} g, carbs ${Math.max(0, Math.round(tg.c - tot.c))} g, fat ${Math.max(0, Math.round(tg.f - tot.f))} g.
${ask ? `They asked: """${String(ask).slice(0, 300)}""" Answer exactly that request. When it is about ONE meal or snack (tonight, dinner, lunch, now, a snack) or names an amount (e.g. 95 g protein): give 1-3 ALTERNATIVE options for that one meal, each one ALONE meeting what they asked (that amount of protein in one meal, or as close as a normal meal can), and set "pick": true. Otherwise plan the rest of the day and set "pick": false.\n` : ''}Rules: land a little under the REMAINING numbers, never over (with "pick": true, each option alone). Use the exact food and meal names from the lists above. Grams are as weighed (raw for foods marked weighed raw, cooked weight for home-cooked meals). 1–3 meals or snacks: easy food combos or one simple plate each. Keep it realistic and simple.
Return ONLY JSON: {"pick":boolean,"meals":[{"time":"HH:MM","title":string,"items":[{"name":string,"name_en":string,"grams":number,"from":"fridge"|"foods"|"meal"}],"kcal":number,"protein":number,"carbs":number,"fat":number,"why":string}],"tip":string}${AI.dietRules()}${AI.knows('food', 'chef')}`;
}
// Meal Rhythm step 4: the plan goes into the meals this person really has, at their hours and in their usual sizes ('' = not known yet: the plan is as before)
function planRhythm(){ const l = typeof MealFlow !== 'undefined' ? MealFlow.left(curDay) : null; if(!l) return ''; const k = l.slice().sort((a, b) => b.pct - a.pct).slice(0, 3).sort((a, b) => l.indexOf(a) - l.indexOf(b));
  return `Their usual meals still to come today (share of what is left): ${k.map(s => `${s.at} about ${s.pct}%`).join(', ')}. Plan THESE meals: this many, at about these hours, in about these sizes. One big meal stays one big meal; do not split it, add snacks or call it a problem.\n`; }
// a new plan: never over what's left, saved for the day, shown on Today
// pick (owner, 9 Dec 2026): the ideas are alternatives for one meal ("tonight, 95 g protein"), not parts of a plan: each one alone fits what is
// left, and they stay in the chat only (never the day's Fill My Macros cards, whose grey "would land here" part would count all of them)
// Engines 1.0 fix 2: the ideas are checked against the allergy / avoided foods here, the one door every idea comes through (Fill My Macros and the
// Food Coach). An idea with an allergen is left out; say(note) tells the user. All of them left out = an error with .guard (nothing is saved).
function planKeep(r, say){
  if(!r || !Array.isArray(r.meals) || !r.meals.length) throw new Error('empty plan');
  if(typeof AthleteGuard !== 'undefined'){ const g = AthleteGuard.ideas(r.meals); if(g.none) throw Object.assign(new Error(g.note), { guard: true }); r.meals = g.keep; if(g.note && say) say(g.note); }
  const tg = targetFor(curDay), tot = dayTotals(curDay); r.meals = r.meals.slice(0, 3);
  const rem = tg ? { k: tg.k - tot.kcal, p: tg.p - tot.p, c: tg.c - tot.c, f: tg.f - tot.f } : null;
  if(r.pick === true){ if(rem) r.meals.forEach(m => planFit({ meals: [m] }, rem)); return r; }
  if(rem) planFit(r, rem);   // 0.6.5: never over what's left
  plans[curDay] = r; Store.save('plans', plans); renderToday(); return r;   // the grey "would land here" part of the bars follows the cards
}
// Add: the given foods of a suggestion go into Eaten (with Undo); returns the undo, or null when nothing could be added.
// all = the whole suggestion (Food Coach's card): foods that can't be matched are still marked as handled, as before.
function planLogItems(day, m, its, all){
  if(!m || m.logged) return null;
  const added = [], marked = []; let miss = 0; mlVia('f', { set: false });   // at the plan's hour, not at theirs
  its.forEach(it => {
    if(it.logged) return;
    const g = Number(it.grams); if(!(g > 0)) return;
    const info = planItemInfo(it, true);
    if(!info){ miss++; if(all) marked.push(it); return; }
    logEntry(day, info, g, m.time && toMin(m.time) !== null ? m.time : nowHM()); const l = dayLog[day]; added.push(l[l.length - 1]); marked.push(it);
    if(it.from === 'fridge' && kitchenOn()){ const key = info.meal ? { mealId: info.meal.id } : { foodId: info.food.id }; try{ takeFromFridge(key, g); }catch(e){} }
  });
  if(!added.length){ toast(t('planUnmatched', { n: miss }), undefined, undefined, 'missing'); return null; }
  marked.forEach(it => { it.logged = true; });
  m.logged = (m.items || []).every(it => it.logged || !(Number(it.grams) > 0));
  Store.save('plans', plans); planRollover(); renderAll();
  let undone = false;
  const undo = () => { if(undone) return; undone = true; const ids = new Set(added.map(e => e.id));
    dayLog[day] = (dayLog[day] || []).filter(e => !ids.has(e.id)); saveLog(); marked.forEach(it => { it.logged = false; }); m.logged = false; Store.save('plans', plans); renderAll(); planChatSync(); };
  PUNDO.set(m, undo);
  return { undo, n: added.length, miss };
}
const planLogMeal = (day, m) => planLogItems(day, m, (m && m.items) || [], true);
const PUNDO = new WeakMap(), PLANCH = [];   // a suggestion's Undo; the suggestion cards shown in Food Coach ({ m, card, ch })
function planAddMeal(day, m){
  const r = planLogMeal(day, m); if(!r) return; Phone.haptic(); planChatSync();
  toast(t(r.n === 1 ? 'planLoggedOne' : 'planLogged', { n: r.n }) + (r.miss ? ' · ' + t('planUnmatched', { n: r.miss }) : ''), t('undo'), r.undo, r.miss ? 'missing' : 'meal');
}
function planAddItem(i, j){
  const p = plans[curDay], m = p && p.meals[i], it = m && (m.items || [])[j]; if(!it) return;
  const r = planLogItems(curDay, m, [it]); if(!r) return; Phone.haptic(); planChatSync();
  toast(t(r.n === 1 ? 'planLoggedOne' : 'planLogged', { n: r.n }) + (r.miss ? ' · ' + t('planUnmatched', { n: r.miss }) : ''), t('undo'), r.undo, r.miss ? 'missing' : 'meal');
}
// Patch 26 (#63): what the Fill My Macros cards still waiting for Add would bring if eaten (the same cards renderPlan shows).
// Only for the grey "would land here" part of the bars: never counted as eaten, never in totals, history, Athlete OS or RECOVERY+.
function planPending(d){
  const s = { kcal: 0, p: 0, c: 0, f: 0, fib: 0 }, p = plans[d];
  ((p && p.meals) || []).forEach(m => { if(m.logged) return; (m.items || []).forEach(it => { if(it.logged || !(Number(it.grams) > 0)) return;
    const info = planItemInfo(it, false); if(!info) return; const x = macrosFor(info.per, Number(it.grams));
    s.kcal += x.kcal; s.p += x.p; s.c += x.c; s.f += x.f; s.fib += x.fib; }); });
  return s;
}
// Patch 26 (#63): after a real food log (something actually added to the diary), the cards still waiting for Add from EARLIER days are deleted.
// Added ones stay (they are in the diary). Today's and later days' cards stay. Runs again harmlessly: nothing left to delete = no write.
// The names of the left-out foods are kept per day (skip) so "suggested before but never eaten" (know.js) still learns from them.
function planRollover(){
  const today = todayKey(); let ch = false;
  Object.keys(plans).forEach(d => { if(!(d < today)) return; const p = plans[d]; if(!p || !Array.isArray(p.meals)) return;
    const skip = Array.isArray(p.skip) ? p.skip.slice() : [], meals = []; let dc = false;
    p.meals.forEach(m => { if(!m) return; const its = m.items || [], kept = its.filter(it => it.logged === true);
      if(kept.length !== its.length){ dc = true;
        if(!m.logged) its.forEach(it => { if(it.logged !== true){ const n = String(it.name || '').trim(); if(n) skip.push(n); } });
        m.items = kept; m.logged = true; }   // in place: an open Undo or Food Coach card keeps pointing at the same meal
      if(kept.length || !its.length) meals.push(m); });
    if(!dc) return; ch = true;
    if(!meals.length && !skip.length) delete plans[d];
    else { p.meals = meals; if(skip.length) p.skip = skip; } });
  if(!ch) return false;
  Store.save('plans', plans); renderPlan(); planChatSync(); return true;
}
// swipe one suggested food away (Undo in the toast)
function planDropItem(i, j){ const p = plans[curDay], m = p && p.meals[i], it = m && (m.items || [])[j]; if(!it) return; it.logged = 'dropped';
  const done = () => (m.items || []).every(x => x.logged || !(Number(x.grams) > 0)); if(done()) m.logged = m.items.every(x => x.logged === 'dropped' || !(Number(x.grams) > 0)) ? 'dropped' : true;
  Store.save('plans', plans); renderToday(); planChatSync();   // owner 9 Dec 2026: a removed suggestion leaves the grey part of the bars at once
  toast(t('planDropped'), t('undo'), () => { it.logged = false; m.logged = false; Store.save('plans', plans); renderToday(); planChatSync(); }, 'remove'); }
// the chat's suggestion cards follow what happened on Today (and the other way round)
function planChatSync(){
  PLANCH.forEach(x => { const on = !!x.m.logged;
    if(on && !x.card.done) x.ch.update(x.card, { done: x.m.logged === 'dropped' ? t('planDropped') : t('planAddedOne'), dim: false, undo: x.m.logged === 'dropped' ? null : PUNDO.get(x.m) || null });
    else if(!on && x.card.done) x.ch.update(x.card, { done: '', dim: true, undo: null }); });
}

function gapDays(){ const d = lastSessionDate(); return d ? -daysUntil(d) : null; }

   // 1 g salt ≈ 400 mg sodium
function macrosFor(per, amt){ const x = amt / 100; return { kcal: Math.round((per.kcal || 0) * x), p: r1((per.protein || 0) * x), c: r1((per.carbs || 0) * x), f: r1((per.fat || 0) * x),
  fib: r1((per.fiber || 0) * x), na: Math.round(naOf(per) * x), k: Math.round((per.potassium || 0) * x) }; }

function mkEntry(info, amt, time){
  const m = macrosFor(info.per, amt);
  return { id: uid(), time: time || nowHM(), kind: info.meal ? 'meal' : 'food', refId: info.meal ? info.meal.id : info.food.id,
    name: info.name, icon: info.icon, amt: r1(amt), unit: info.unit, kcal: m.kcal, p: m.p, c: m.c, f: m.f, fib: m.fib, na: m.na, k: m.k };
}
// the recorder (js/meal-log.js) is told how the foods saved next are added
const mlVia = (h, o) => { if(typeof MealLog !== 'undefined') MealLog.via(h, o); };
function logEntry(date, info, amt, time){
  const e = mkEntry(info, amt, time); (dayLog[date] = dayLog[date] || []).push(e);
  saveLog(); return e;
}

function dayTotals(d){ return (dayLog[d] || []).reduce((s, e) => ({ kcal: s.kcal + e.kcal, p: s.p + e.p, c: s.c + e.c, f: s.f + e.f, fib: s.fib + (e.fib || 0), na: s.na + (e.na || 0), k: s.k + (e.k || 0) }), { kcal: 0, p: 0, c: 0, f: 0, fib: 0, na: 0, k: 0 }); }

function mealTotals(rows){
  const tot = { kcal:0, protein:0, carbs:0, fat:0, fib:0, na:0, k:0, raw:0 };
  rows.forEach(r => { if(!r.ref || !(r.grams > 0)) return; const m = r.grams / 100, p = r.ref.per;
    tot.kcal += (p.kcal || 0) * m; tot.protein += (p.protein || 0) * m; tot.carbs += (p.carbs || 0) * m; tot.fat += (p.fat || 0) * m;
    tot.fib += (p.fiber || 0) * m; tot.na += naOf(p) * m; tot.k += (p.potassium || 0) * m; tot.raw += r.grams; });
  return tot;
}

function elecHtml(tot){
  const row = (lbl, v, tgt, col) => { const pct = Math.round(v / tgt * 100), hi = lbl === t('sodium') && pct > 100, hit = lbl === t('potassium') && pct >= 100;
    return `<div class="mrow" style="--bar:${hi ? 'var(--orange)' : hit ? 'var(--ok)' : col}"><small>${lbl}</small><span class="mbar"><i style="width:${Math.min(100, pct)}%;background:var(--bar)"></i></span><span><b>${ui.elecMg ? Math.round(v).toLocaleString() + ' mg' : pct + '%'}</b>${hi ? `<small> ${t('elecHigh')}</small>` : ''}</span></div>`; };
  return `<div class="elec" data-elec><div class="row"><small class="rmeta"><span class="advico el">${svgIcon('bolt', 16, 2.2)}</span>${t('electrolytes')} <button class="ibtn" type="button" data-tip="tipElec" aria-label="${t('logAInfo')}">${svgIcon('info', 18, 2)}</button></small></div>${row(t('sodium'), tot.na, NA_T, 'var(--na)')}${row(t('potassium'), tot.k, K_T, 'var(--kk)')}</div>`;
}

function remainingToday(){ const tg = targetFor(todayKey()); if(!tg) return null; const tot = dayTotals(todayKey());
  return { k: Math.max(0, Math.round(tg.k - tot.kcal)), p: Math.max(0, Math.round(tg.p - tot.p)), c: Math.max(0, Math.round(tg.c - tot.c)), f: Math.max(0, Math.round(tg.f - tot.f)) }; }

function lastEntryOf(refId){ const ds = Object.keys(dayLog).sort().reverse(); for(const d of ds){ const l = dayLog[d] || []; for(let i = l.length - 1; i >= 0; i--) if(l[i].refId === refId) return l[i]; } return null; }

// Meal Rhythm step 4: what one tap logs of a saved meal: when the last three times ended at the same amount and it is not the full one (they always corrected it), their amount; else `full`.
// A meal changed since then starts from its full amount again. Foods already start from the last amount.
function ownAmt(m, full){ const L = [], ds = Object.keys(dayLog).sort().reverse(); for(const d of ds){ (dayLog[d] || []).slice().reverse().forEach(e => { if(e && e.refId === m.id && +e.amt > 0 && L.length < 3) L.push([d, +e.amt]); }); if(L.length >= 3) break; }
  if(L.length < 3 || String(m.updatedAt || m.cookedAt || m.createdAt || '').slice(0, 10) > L[2][0]) return full; const a = L[0][1]; return L.every(x => Math.abs(x[1] - a) <= a * .05) && Math.abs(a - full) > full * .05 ? a : full; }

// Coaches 3.0 D6: the time this food or meal is usually eaten (the middle time of its last 10 entries, 2+ needed), for adding it to a PAST
// day (today keeps the time now); else the fallback (13:00 as before). Read from the diary only: no new saved data.
function usualTimeOf(refId, fb){ const ts = []; if(refId){ const ds = Object.keys(dayLog).sort().reverse();
    for(const d of ds){ (dayLog[d] || []).forEach(e => { if(e && e.refId === refId){ const v = toMin(e.time); if(v != null) ts.push(v); } }); if(ts.length >= 10) break; } }
  if(ts.length < 2) return fb === undefined ? '13:00' : fb; ts.sort((a, b) => a - b); const v = ts[Math.floor(ts.length / 2)];
  return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); }
const logTimeFor = (d, refId) => daysUntil(d) === 0 ? nowHM() : usualTimeOf(refId);

function usuals(){
  const now = Date.now(), m = {};
  Object.keys(dayLog).sort().slice(-60).forEach(d => { const age = (now - new Date(d + 'T12:00:00')) / 864e5; (dayLog[d] || []).forEach(e => { if(!e.refId || e.kind === 'quick') return;
    const k = e.kind + e.refId; const x = m[k] || (m[k] = { e, n: 0, sc: 0 }); x.n++; x.sc += 1 + Math.max(0, 14 - age) / 7; x.e = e; }); });
  const nowM = new Date().getHours() * 60 + new Date().getMinutes(), near = tm => { const d = Math.abs(toMin(tm) - nowM); return Math.min(d, 1440 - d) <= 75; };
  Object.keys(dayLog).sort().slice(-60).forEach(d => (dayLog[d] || []).forEach(e => { const x = m[e.kind + e.refId]; if(x && e.time && near(e.time)) x.hr = (x.hr || 0) + 1; }));
  const all = Object.values(m).filter(x => infoOfEntry(x.e)), hour = all.filter(x => (x.hr || 0) >= 2).sort((a, b) => b.hr - a.hr || b.sc - a.sc).slice(0, 5);
  const rest = all.filter(x => !hour.includes(x)).sort((a, b) => b.sc - a.sc).slice(0, 12 - hour.length);
  LS.hourN = hour.length; return [...hour, ...rest].map(x => x.e);   // 0.6.2: what you usually eat around this time comes first
}

// ---------- Log Food window (canvas Phones.dc.html screen 4 + logging mockup v1 + Petros's six v2 changes) ----------
// One window: search on top, rows with ＋ (log the usual amount in one tap, Undo in the toast) and an inline panel on tap
// (amount + one unit from a custom list, the cooking slider where it matters, live kcal/P/C/F, Add). The window stays open;
// what you added shows as green chips at the top. Editing a row only updates that row, never the whole list.
let LW = { rows: {}, open: null, added: [] };
// Household measures belong to a specific food and preparation.
function foodMeasures(info){
  const f = info.food || info.gen || info.online;
  if(!f) return [];
  const catalogue = f.gid && GENBY[f.gid];
  const measures = f.unit === 'g' && catalogue?.measures || {};
  const keys = { cup: 'foodCup', tbsp: 'foodTbsp', tsp: 'foodTsp' };
  const units = Object.entries(measures).map(([k, size]) => ({ k, size, l: t(keys[k] || k) }));
  if(f.piece > 0 && f.pieces && f.pieces !== 'none'){
    const typicalBar = f.sub === 'bar' && f.gid && !catalogue?.labelUrl && f.pieces === 'piece';
    units.unshift({ k: 'pc', size: f.piece, l: typicalBar ? '≈ ' + W('bar') : W(f.pieces) });
  } else if(info.piece > 0 && info.pw && info.pw !== 'none' && f.source !== 'openfoodfacts'){
    units.unshift({ k: 'pc', size: info.piece, l: W(info.pw) });
  }
  if(f.serving > 0 && !units.some(x => x.size === f.serving && x.k === 'pc')){
    units.push({ k: 'serving', size: f.serving, l: t('foodServing') });
  }
  return units;
}
function defaultLabelUnit(info, units){
  const f = info.food || info.gen || info.online;
  if(!f) return null;
  if(f.pieces === 'bar' && f.piece > 0) return units.find(x => x.k === 'pc');
  if(f.source === 'openfoodfacts' && f.serving > 0) return units.find(x => x.k === 'serving');
  return null;
}
// the cooking slider (v1 + v2 #1/#3): three ways of cooking with their own values per 100 g; Title Case labels, no text above
const LW_COOK = [
  ['scrambled_egg', 1, [['With Butter / Oil', 'Με βούτυρο / λάδι', 212, 13.8, 2, 16.5], ['Little Oil', 'Λίγο λάδι', 170, 13, 1.5, 12], ['No Fat', 'Χωρίς λιπαρά', 140, 12.6, 1.1, 9.5]]],
  ['fries', 2, [['Deep Fried', 'Τηγανητές', 312, 3.4, 41, 15], ['Pan / Oven', 'Τηγάνι / φούρνος', 200, 3.2, 33, 6.5], ['Air Fried', 'Air fryer', 150, 3, 30, 2.5]]],
  ['chicken_grilled', 2, [['Fried', 'Τηγανητό', 222, 30, 2, 10], ['Pan, Little Oil', 'Τηγάνι, λίγο λάδι', 187, 31, 0, 6.5], ['Grilled / No Oil', 'Ψητό / χωρίς λάδι', 165, 31, 0, 3.6]]] ];
const lwL = a => lang === 'el' ? a[1] : a[0];
function lwInfo(k, i){
  const mInfo = m => ({ name: m.name, icon: mealIcon(m), unit: 'g', per: m, meal: m, piece: null });
  if(k === 'rc') return infoOfEntry(LS.recent[i]);
  if(k === 'ml') return mInfo(LS.meals[i]);
  if(k === 'm') return fInfo_(LS.mine[i]);
  if(k === 's'){ const g = LS.std[i]; return { ...fInfo_({ ...g, unit: g.unit }), name: L(g), icon: subOf(g.cat, g.sub).icon, food: null, gen: g }; }
  if(k === 'o'){ const d = LOGON.res[i]; return { ...fInfo_(d), name: d.name, food: null, online: d }; }
  return null;
}
function lwRef(info){ return info.meal ? 'm:' + info.meal.id : info.food ? 'f:' + info.food.id : info.gen ? 'g:' + info.gen.gid : info.online ? 'o:' + (info.online.barcode || info.name) : 'n:' + info.name; }
function mealPortion(m){
  if(!m || !(m.cookedWeight > 0)) return null;
  const servings = +m.recipe?.servings;
  const estimated = m.cookedEstimated ? '≈ ' : '';
  if(servings > 1) return {k: 'serving', size: m.cookedWeight / servings, l: estimated + t('foodServing')};
  if(m.quick || servings === 1) return {k: 'plate', size: m.cookedWeight, l: estimated + t('logUPlate')};
  return null;
}
function lwUnits(info){
  const f = info.food || info.gen || info.online, u = foodMeasures(info);
  if(f && f.usualPack && f.usualPack <= 1000 && f.usualPack !== info.piece) u.push({ k: 'pack', l: t('logUPack'), size: f.usualPack });
  const dish = mealPortion(info.meal); if(dish) u.push(dish);
  u.push(info.unit !== 'ml' && UN().f === 'oz' ? { k: 'g', l: t('logUOz'), size: OZ } : { k: 'g', l: info.unit === 'ml' ? t('logUMl') : t('logUG'), size: 1 });
  return u;
}
function lwState(k, i){
  const key = k + i; if(LW.rows[key]) return LW.rows[key];
  const info = lwInfo(k, i); if(!info) return null;
  const ref = lwRef(info), units = lwUnits(info), cook = LW_COOK.find(([gid]) => gid === (info.food || info.gen)?.gid);
  const pick = (ui.logUnit || {})[ref], last = info.meal || info.food ? lastEntryOf((info.meal || info.food).id) : (k === 'rc' ? LS.recent[i] : null);
  // v2 #5: grams by default, always grams once you've logged this food in grams; otherwise it opens on your last pick ("2 Medium Eggs")
  let u = units.length - 1, n = r1((last ? last.amt : 100) / units[units.length - 1].size);
  if(pick && pick !== 'g'){ const j = units.findIndex(x => x.k === pick); if(j > -1){ u = j; n = last ? Math.max(.5, Math.round(last.amt / units[j].size * 2) / 2) : 1; } }
  const preferred = defaultLabelUnit(info, units);
  if(!last && !pick && preferred){ u = units.indexOf(preferred); n = 1; }
  if(!last && units.length > 1 && !pick && units[0].k !== 'g' && info.meal) { u = 0; n = 1; }
  const ck = cook ? ((ui.logCook || {})[ref] ?? null) : null;
  return (LW.rows[key] = { k, i, info, ref, units, u, n, cook: cook ? cook[2] : null, ck });
}
function lwPer(st){ if(!st.cook || !st.cook[st.ck]) return st.info.per; const c = st.cook[st.ck]; return { ...st.info.per, kcal: c[2], protein: c[3], carbs: c[4], fat: c[5] }; }
function lwCalc(st){ const g = (+st.n || 0) * st.units[st.u].size; return { g, ...macrosFor(lwPer(st), g) }; }
function lwAmtLbl(st){ const r = lwCalc(st), un = st.units[st.u], n = +st.n || 0;
  return un.k === 'g' ? fmtSize(r.g, st.info.unit) : `${fmt(n)} ${n === 1 || lang === 'el' || /sp$/.test(un.l) ? un.l : un.l + 's'} · ${fmtSize(r.g, st.info.unit)}`; }
function lwSub(st){ return `${lwAmtLbl(st)} · ${lwCalc(st).kcal} kcal`; }
// Log Food pop-up (Dec 2026): a closed row reads "amount · P C F" (colour coded) with its calories on the right
const lwSubH = st => `${esc(lwAmtLbl(st))} · ${lwMacros(lwCalc(st))}`;
// Refinement Patch 24 (#51): a food is "selected" when a draft with the same identity is in the basket (LW.added) — never a cosmetic flag
// a food saved from an AI estimate (Food Coach or a quick estimate) says so: a small Estimate tag with the AI badge after it
const lwEstTag = info => { const f = info && info.food; return f && (f.source === 'estimate' || f.via === 'coach') ? `<span class="sttag est">${t('lwEstTag')}</span>` : ''; };
const lwDraftOf = ref => LW.added.find(e => { const m = (LW.meta || {})[e.id]; return m && (m.ref === ref || m.rowRef === ref); });
// an open row is drawn with its macros line too (as lwHead() sets it on a tap), so a list redrawn while it is open (late search results) keeps it
function lwRow(k, i){ const st = lwState(k, i); if(!st) return ''; const open = LW.open === k + i, sel = !!lwDraftOf(st.ref);
  return `<div class="lrow ${open ? 'open' : ''} ${sel ? 'sel' : ''}" data-k="${k}" data-i="${i}"><div class="lrh"><button class="lrn" type="button" data-lopen><span class="nm">${mqHtml(esc(foodTitle(st.info.name)), 'mqfade')}${nameTag(st.info.name, (st.info.food || st.info.gen || {}).state)}${lwEstTag(st.info)}</span><small class="ls">${open ? '' : lwSubH(st)}</small></button>
    <span class="lkh">${lwKcalHead(st)}</span><button class="lplus ${sel ? 'on' : ''}" type="button" data-lplus aria-label="${t(sel ? 'lwSelected' : 'lwUsual')}"${sel ? ' aria-pressed="true"' : ''}>${svgIcon(sel ? 'check' : 'plus', 22, 2.2)}</button></div>${open ? lwPanel(st) : ''}</div>`; }
// Refinement Patch 23 (#50): an opened row swaps the faint "amount · kcal" line for the macros, and its kcal take the quick-add circle's place
const lwMacros = r => `<b class="p">P ${fmt(r.p)}</b> · <b class="c">C ${fmt(r.c)}</b> · <b class="f">F ${fmt(r.f)}</b>`;
// the four boxes of an opened row: calories, then protein / carbs / fat in their colours
const lwTiles = r => `<div class="lmt"><span class="k"><b>${r.kcal}</b><small>kcal</small><i>${t('lwKcalT')}</i></span><span class="p"><b>${fmt(r.p)}</b><small>g</small><i>${t('lwProt')}</i></span><span class="c"><b>${fmt(r.c)}</b><small>g</small><i>${t('lwCarb')}</i></span><span class="f"><b>${fmt(r.f)}</b><small>g</small><i>${t('lwFat')}</i></span></div>`;
const lwKcalHead = st => `${lwCalc(st).kcal}<small>kcal</small>`;
function lwHead(row, st){
  const open = row.classList.contains('open'), ls = row.querySelector('.lrh .ls'), kh = row.querySelector('.lkh');
  if(ls){ if(open) ls.innerHTML = row.closest('#lResults') ? '' : lwMacros(lwCalc(st)); else ls.innerHTML = lwSubH(st); }
  if(kh) kh.innerHTML = lwKcalHead(st);
  const mt = row.querySelector('.lmt'); if(mt) mt.outerHTML = lwTiles(lwCalc(st)); }
// Refinement Patch 23 (#49): one step per unit — 10 g / ml, 0.5 oz, 1 piece, 0.5 of a serving, spoon, cup, pack or plate
function lwStep(st){ const u = st.units[st.u]; if(u.k === 'g') return u.size === 1 ? 10 : .5; return u.k === 'pc' ? 1 : .5; }
function lwStepBy(st, dir){
  const step = lwStep(st), size = st.units[st.u].size, n = Math.max(0, Math.round(((+st.n || 0) + dir * step) * 100) / 100);
  if(dir > 0 && n * size > 50000) return false;   // upper limit (50 kg / l)
  st.n = n; return true; }
function lwAmtHtml(st){
  return `<div class="lamt lst"><div class="lapill"><button class="lstep" type="button" data-lstep="-1" aria-label="${t('lwLess')}">${svgIcon('minus', 18, 2.6)}</button>
    <input class="lan" type="number" inputmode="decimal" step="any" min="0" value="${fmt(+st.n || 0)}" aria-label="${t('lwAmount')}">
    <button class="lstep" type="button" data-lstep="1" aria-label="${t('lwMore')}">${svgIcon('plus', 18, 2.6)}</button></div>
    <div class="ldd"><button class="ldb" type="button" data-ldd aria-haspopup="listbox"><span class="ldl">${esc(lwUnitLbl(st, st.u))}</span>${svgIcon('down', 14, 2.4)}</button><div class="ldm hide" role="listbox">${lwMenu(st)}</div></div></div>`; }
function lwPanel(st){
  return `<div class="lpn">${lwAmtHtml(st)}${lwTiles(lwCalc(st))}
    ${st.cook ? `<div class="seg lck">${st.cook.map((c, j) => `<button type="button" data-v="${j}" data-lck="${j}" class="${j === st.ck ? 'on' : ''}">${esc(lwL(c))}</button>`).join('')}</div>` : ''}
    <button class="lgo" type="button" data-ladd>${t('add')}</button></div>`; }
function lwUnitLbl(st, j){ const u = st.units[j]; return u.k === 'g' ? u.l : `${u.l} (${fmtSize(u.size, st.info.unit)})`; }
// v2 #6: a custom list — the portion and its weight on the left, its calories on the right (they follow the cooking slider)
function lwMenu(st){ const per = lwPer(st);
  return st.units.map((u, j) => `<button type="button" class="ldo ${j === st.u ? 'on' : ''}" data-lu="${j}" role="option" aria-selected="${j === st.u}"><span>${esc(lwUnitLbl(st, j))}</span><span>${macrosFor(per, u.k === 'g' && u.size === 1 ? 100 : u.size).kcal} kcal${u.k === 'g' ? (u.size === 1 ? ' / 100 ' + (st.info.unit || 'g') : ' / oz') : ''}</span></button>`).join(''); }
// v2 #2: only the numbers, the line under the name, the slider and the list change
function lwUpdate(row, st){ const r = lwCalc(st);
  if(row.classList.contains('lrow')) lwHead(row, st); else row.querySelector('.ls').textContent = lwSub(st);
  const k = row.querySelector('.lk'); if(k) k.textContent = r.kcal + ' kcal';
  const m = row.querySelector('.lm'); if(m) m.innerHTML = lwMacros(r);
  const l = row.querySelector('.ldl'); if(l) l.textContent = lwUnitLbl(st, st.u);
  const mn = row.querySelector('.ldm'); if(mn) mn.innerHTML = lwMenu(st);
  row.querySelectorAll('[data-lck]').forEach(b => b.classList.toggle('on', +b.dataset.lck === st.ck)); }
// Refinement Patch 22 (Q22): a food added in Log Food is only a DRAFT. Nothing reaches the diary, totals, fridge or
// unit memory until Done (lwDone). Back discards the drafts.
function lwAdd(st){
  const r = lwCalc(st); if(!(r.g > 0)){ toast(t('needAmount'), undefined, undefined, 'amount'); return; }
  let info = st.info;
  if(info.gen) info = fInfo_(saveGeneric(info.gen)); else if(info.online) info = fInfo_(saveOnlineFood(info.online));
  info = { ...info, per: lwPer(st) };
  const ref = lwRef(info), un = st.units[st.u].k;
  LW.meta = LW.meta || {};
  const same = LW.added.find(e => { const m = LW.meta[e.id]; return m && m.ref === ref && (m.hasCook ? m.ck : null) === (st.cook ? st.ck : null); });
  if(same){   // Q23: the same food and preparation twice in one session = one draft with the amounts added up (every unit converts to grams, so units are always compatible)
    const m = LW.meta[same.id], g = m.g + r.g, snap = m.st, ne = mkEntry({ ...snap.info, per: lwPer(snap) }, g, same.time);
    Object.assign(same, ne, { id: same.id, time: same.time }); m.g = g; snap.n = r1(g / snap.units[snap.u].size);
  } else {
    const added = mkEntry(info, r.g, logTimeFor(curDay, (info.meal || info.food || {}).id));   // D6: a past day gets the usual time
    LW.meta[added.id] = { ref, rowRef: st.ref, un, ck: st.cook ? st.ck : undefined, hasCook: !!st.cook, g: r.g,
      key: info.meal ? { mealId: info.meal.id } : info.food ? { foodId: info.food.id } : null,
      st: { ...st, info, n: st.n, u: st.u, ck: st.ck } };   // a copy the bubble editor works on
    LW.added.push(added);
  }
  LW.open = null; if($('lSearch').value){ $('lSearch').value = ''; clearTimeout(LOGON.timer); }   // the pick is in the basket, so the search starts fresh
  lwChips(); drawLog();
  Phone.haptic();
}
function lwDone(){
  const day = curDay, list = LW.added.slice(), meta = LW.meta || {};
  if(list.length){
    let toList = false;
    list.forEach(e => { const m = meta[e.id]; if(!m) return;
      if(m.un === 'g') ui.logGrams = { ...(ui.logGrams || {}), [m.ref]: true };   // once in grams, always grams
      ui.logUnit = { ...(ui.logUnit || {}), [m.ref]: (ui.logGrams || {})[m.ref] ? 'g' : m.un };
      if(m.hasCook) ui.logCook = { ...(ui.logCook || {}), [m.ref]: m.ck };
      const key = m.key, stock = key ? (key.foodId ? stockOf(key.foodId) : mealStock(key.mealId)) : 0;
      if(key && stock > 0){ const x = takeFromFridge(key, m.g); if(x && x.added) toList = true; } });
    saveUI();
    if(LW.time) list.forEach(e => { e.time = LW.time; });   // the time picked in the basket (lwChips)
    mlVia('s', { set: LW.time ? true : day === todayKey() ? undefined : false }); dayLog[day] = (dayLog[day] || []).concat(list); saveLog();   // one write for the whole basket
    planRollover(); renderAll();
    const ids = new Set(list.map(z => z.id));
    toast(t('loggedN', { n: list.length, k: Math.round(list.reduce((a, e) => a + e.kcal, 0)) }) + (toList ? ' ' + t('toList') : ''), t('undo'),
      () => { dayLog[day] = (dayLog[day] || []).filter(z => !ids.has(z.id)); saveLog(); renderAll(); }, toList ? 'basket' : 'meal');
  }
  LW = { rows: {}, open: null, added: [] }; $('lWhenBox').innerHTML = ''; $('lEdit').innerHTML = ''; $('lEdit').classList.remove('open'); $('ovLog').classList.remove('hasadded'); close('ovLog');
}
// Refinement Patch 24 (#52): the basket floats above the search bar as bubbles. Tap a bubble = edit that food (its own small editor, even if the
// search shows something else); X = remove only that one. Everything stays a draft until Done. Combo items have no editor state: X only.
function lwAmtText(e){ const m = (LW.meta || {})[e.id]; if(!m || !m.st) return fmtSize(e.amt, e.unit);
  const st = m.st, un = st.units[st.u], n = +st.n || 0;
  return un.k === 'g' ? fmtSize(e.amt, e.unit) : `${fmt(n)} ${n === 1 || lang === 'el' || /sp$/.test(un.l) ? un.l : un.l + 's'}`; }
function lwChips(){ const x = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  // Food times (Dec 2026): the time these foods were eaten (Now by default; a past day starts at the food's usual time). Carb and Protein Timing
  // reads the diary's times, so a breakfast logged at 2 PM can be put back at breakfast. Picked once for the whole basket; applied on Done.
  const tmw = LW.time || (daysUntil(curDay) === 0 ? nowHM() : (LW.added[0] || {}).time || nowHM());
  // (in the title bar's right side, not among the bubbles: on a small phone the bubble row would wrap and the food editor cover the list)
  $('lWhenBox').innerHTML = LW.added.length ? `<label class="lwwhen" title="${esc(t('ateAt'))}">${svgIcon('clock', 11, 2.2)}<span>${esc(fmtClock(tmw))}</span><input id="lWhen" type="time" value="${tmw}" aria-label="${esc(t('ateAt'))}"></label>` : '';
  $('lAdded').innerHTML = LW.added.map(e => { const ed = (LW.meta || {})[e.id] && LW.meta[e.id].st;
    return `<span class="lchip ${LW.edit === e.id ? 'editing' : ''}">${ed ? `<button class="lchipn" type="button" data-chipedit="${e.id}" aria-expanded="${LW.edit === e.id}">` : '<span class="lchipn">'}<b>${esc(foodTitle(e.name))}</b><i>· ${esc(lwAmtText(e))}</i>${ed ? '</button>' : '</span>'}<button class="lchipx" type="button" data-chiprm="${e.id}" aria-label="${t('logChipRm')}">${x}</button></span>`; }).join('') +
  (LW.added.length >= 2 ? (LW.naming ? `<span class="lcombo"><input id="lComboName" placeholder="${t('comboPh')}" autocomplete="off"><button type="button" class="lwdone" id="lComboSave">${t('save')}</button></span>` : `<button type="button" class="lsave" id="lComboBtn">${svgIcon('plus', 14, 2.4)}${t('comboSave')}</button>`) : '');
  $('ovLog').classList.toggle('hasadded', LW.added.length > 0); const n0 = LW._n || 0; LW._n = LW.added.length; lwTotals();
  if(LW.added.length > n0 && !reducedMotion()){ const ch = $('lAdded').querySelectorAll('.lchip'), last = ch[ch.length - 1], tot = $('lTot');
    if(last) last.animate([{ opacity: 0, transform: 'translate3d(0,8px,0) scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' });
    if(!n0 && tot) tot.animate([{ opacity: 0, transform: 'translate3d(0,-6px,0)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' }); } }
// Log Food pop-up (Dec 2026): what the drafts add up to, above the chips — calories big, protein / carbs / fat in their colours
function lwTotals(){ const el = $('lTot'); if(!el) return;
  if(!LW.added.length){ el.innerHTML = ''; return; }
  const s = LW.added.reduce((a, e) => ({ k: a.k + (+e.kcal || 0), p: a.p + (+e.p || 0), c: a.c + (+e.c || 0), f: a.f + (+e.f || 0) }), { k: 0, p: 0, c: 0, f: 0 });
  el.innerHTML = `<span class="lwtk"><small>${t('lwAdding')}</small><b>${Math.round(s.k)}</b><i>kcal</i></span><span class="p"><b>${fmt(Math.round(s.p))}</b><i>g</i><small>${t('lwProt')}</small></span><span class="c"><b>${fmt(Math.round(s.c))}</b><i>g</i><small>${t('lwCarb')}</small></span><span class="f"><b>${fmt(Math.round(s.f))}</b><i>g</i><small>${t('lwFat')}</small></span>`; }
function lwEditBox(){ const id = LW.edit, m = id && (LW.meta || {})[id], e = id && LW.added.find(z => z.id === id), box = $('lEdit');
  if(!m || !m.st || !e){ LW.edit = null; LW.draft = null; box.innerHTML = ''; box.classList.remove('open'); return; }
  const st = LW.draft;
  const top = $('ovLog').querySelector('.lwtop'); if(top) $('ovLog').querySelector('.sheet').style.setProperty('--lwtopH', top.offsetHeight + 'px');   // the editor stays under the title, totals and bubbles
  box.classList.add('open');
  box.innerHTML = `<div class="lrow open ledit"><div class="lrh"><div class="lrn"><span class="nm">${esc(foodTitle(e.name))}${nameTag(e.name)}</span><small class="ls">${lwMacros(lwCalc(st))}</small></div><span class="lkh">${lwKcalHead(st)}</span></div>
    <div class="lpn">${lwAmtHtml(st)}${st.cook ? `<div class="seg lck">${st.cook.map((c, j) => `<button type="button" data-v="${j}" data-lck="${j}" class="${j === st.ck ? 'on' : ''}">${esc(lwL(c))}</button>`).join('')}</div>` : ''}
    <button class="lgo" type="button" data-leditsave>${t('save')}</button></div></div>`; }
function lwEditOpen(id){
  if(LW.edit === id){ lwEditClose(); return; }
  const m = (LW.meta || {})[id]; if(!m || !m.st) return;
  LW.edit = id; LW.draft = { ...m.st }; lwEditBox(); lwChips(); Phone.haptic(); }
function lwEditClose(){ LW.edit = null; LW.draft = null; lwEditBox(); lwChips(); }
function lwEditSave(){
  const id = LW.edit, m = (LW.meta || {})[id], e = LW.added.find(z => z.id === id), st = LW.draft; if(!m || !e || !st) return lwEditClose();
  const r = lwCalc(st); if(!(r.g > 0)){ toast(t('needAmount'), undefined, undefined, 'amount'); return; }
  const info = { ...st.info, per: lwPer(st) };
  Object.assign(e, mkEntry(info, r.g, e.time), { id: e.id, time: e.time });
  m.g = r.g; m.un = st.units[st.u].k; m.ck = st.cook ? st.ck : undefined; m.st = { ...st, info };
  LW.edit = null; LW.draft = null; lwEditBox(); lwChips(); drawLog(); Phone.haptic(); }

// ---------- combos (0.6.9.3): the same few foods you often eat together, logged in one tap ("My breakfast") ----------
let combos = Store.load('combos', []);
const saveCombos = () => Store.save('combos', combos);
function comboKcal(c){ return Math.round(c.items.reduce((a, e) => a + (+e.kcal || 0), 0)); }
function comboFromEntries(name, list){
  const c = { id: uid(), name: name.trim(), items: list.map(e => Object.fromEntries(Object.entries(e).filter(([k]) => k !== 'id' && k !== 'time' && k !== 'rec'))), at: new Date().toISOString() };
  combos.unshift(c); saveCombos(); return c; }
function logCombo(c){ const tm = logTimeFor(curDay, (c.items[0] || {}).refId), added = c.items.map(e => ({ ...e, id: uid(), time: tm }));
  LW.added.push(...added); lwChips(); drawLog(); Phone.haptic(); }   // a draft like any other pick: Done commits it
const comboIcons = c => c.items.slice(0, 3).map(e => { const f = e.kind === 'food' && foods.find(x => x.id === e.refId), ic = f ? foodIcon(f, 16) : ''; return ic ? `<i class="lcico">${ic}</i>` : ''; }).join('');
const comboRow = (c, i) => `<div class="lrow combo" data-combo="${i}"><div class="lrh"><button class="lrn" type="button" data-copen><span class="nm">${comboIcons(c) ? `<span class="lcics">${comboIcons(c)}</span>` : ''}${esc(c.name)}</span><small class="ls">${t('comboSub', { n: c.items.length, k: comboKcal(c) })}</small></button><span class="lkh">${comboKcal(c)}<small>kcal</small></span><button class="lplus" type="button" data-cplus aria-label="${t('lwUsual')}">${svgIcon('plus', 22, 2.2)}</button></div>
  ${LW.copen === i ? `<div class="lpn"><div class="cmlist">${c.items.map(e => `<div><span>${esc(foodTitle(e.name))}</span><small>${fmtSize(e.amt, e.unit)} · ${Math.round(e.kcal)} kcal</small></div>`).join('')}</div><button type="button" class="linkbtn danger" data-cdel>${t('comboDel')}</button></div>` : ''}</div>`;
const LW_GLOBE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/></svg>';
// Food Picker 30: one category's foods listed straight away (the live built-ins by exact id + your own foods), paged; typing searches inside it
const LW_CATPAGE = 60;
function lwCatHtml(k, q){
  const c = FOOD30_KEY[k]; let mine, std;
  if(q){ const r = searchLocal(q, false, { log: true, meals: false, mineMax: 100000, stdMax: 100000 }); mine = r.mine.filter(f => foodCat30(f) === k); std = r.std.filter(g => foodCat30(g) === k); }
  else { const have = new Set(foods.map(f => f.gid).filter(Boolean)), nm = x => norm(L(x) || x.name || '');
    mine = foods.filter(f => foodCat30(f) === k).sort((a, b) => nm({ name: foodName(a) }).localeCompare(nm({ name: foodName(b) })));
    std = GEN.filter(g => foodCat30(g) === k && !have.has(g.gid)).sort((a, b) => nm(a).localeCompare(nm(b))); }
  const n = LW.catN || LW_CATPAGE, shown = std.slice(0, n); LS.meals = []; LS.mine = mine; LS.std = shown;
  const left = std.length - shown.length;
  let h = `<div class="lwcathd"><button class="lwcatback" id="lCatBack" type="button">${svgIcon('back', 20, 2.4)}<span>${t('allCats')}</span></button><b>${food30Icon(k, 24)}<span>${esc(L(c))}</span></b><small>${mine.length + std.length}</small></div>`;
  if(!mine.length && !std.length) return h + `<div class="lwnone">${svgIcon('search', 30, 1.8)}<b>${t(q ? 'catEmpty' : 'lwNothing')}</b></div>`;
  h += mine.map((f, i) => lwRow('m', i)).join('') + shown.map((g, i) => lwRow('s', i)).join('');
  if(left > 0) h += `<button class="lmore" id="lCatMore" type="button">${t('catMore')} · ${t('catLeft', { n: left })}</button>`;
  return h;
}
function lwCatOpen(k){ const box = $('lResults'); LW.catBack = box.scrollTop; LW.cat = k; LW.catN = LW_CATPAGE; LW.rows = {}; LW.open = null; LW.q = null; box.scrollTop = 0; drawLog(); box.scrollTop = 0; }
function lwCatClose(){ const box = $('lResults'); LW.cat = null; LW.catN = 0; LW.rows = {}; LW.open = null; LW.q = null; drawLog(); box.scrollTop = LW.catBack || 0; }
function drawLog(){
  const q = $('lSearch').value.trim();
  if(LW.q !== q){ LW.rows = {}; LW.open = null; LW.q = q; }
  let h = '';
  if(LW.cat && FOOD30_KEY[LW.cat]){ h = lwCatHtml(LW.cat, q); }
  else if(!q){
    LS.recent = usuals(); const ids = LS.recent.map((e, i) => i);
    if(combos.length) h += `<div class="lgrp">${t('comboT')}</div>` + combos.map(comboRow).join('');
    if(LS.recent.length && LS.hourN) h += `<div class="lgrp">${t('lwHourT')}</div>` + ids.slice(0, LS.hourN).map(i => lwRow('rc', i)).join('') + (LS.recent.length > LS.hourN ? `<div class="lgrp">${t('lwUsualsT')}</div>` + ids.slice(LS.hourN).map(i => lwRow('rc', i)).join('') : '');
    else if(LS.recent.length) h += `<div class="lgrp">${t('lwUsualsT')}</div>` + ids.map(i => lwRow('rc', i)).join('');
    h += `<div class="lgrp">${t('catBrowse')}</div><div class="pgrid pgrid30 lwcats">${FOOD30.map(c => `<button type="button" class="pitem pitem30" data-fcat30="${c.k}">${food30Icon(c.k, 32)}<span>${esc(L(c))}</span></button>`).join('')}</div>`;
  } else {
    const s = searchLocal(q, false, { log: true, meals: true }); LS.meals = s.meals; LS.mine = s.mine; LS.std = s.std;
    const local = LS.meals.length + LS.mine.length + LS.std.length, onl = LOGON.q === q && LOGON.res.length;
    if(local) h += `<div class="lgrp">${t('lwResults')}</div>` + LS.meals.map((m, i) => lwRow('ml', i)).join('') + LS.mine.map((f, i) => lwRow('m', i)).join('') + LS.std.map((g, i) => lwRow('s', i)).join('');
    if(onl) h += `<div class="lgrp">${t('grpOnline2')}</div>` + LOGON.res.map((d, i) => lwRow('o', i)).join('');
    else if(LOGON.busy) h += `<div class="lgrp">${t('grpOnline2')}</div>` + `<div class="lrow lsk" role="status" aria-label="${t('onlineSearching')}"><i></i><i></i></div>`.repeat(3);
    else if(q.length >= 2 && LOGON.q !== q) h += `<button class="lmore lwonl" id="lOnline" type="button">${LW_GLOBE}${t('lwOnlineBtn')}</button>`;
    // never a dead end: a spelling fix when little matched, and Quick Log for anything
    const dym = Search.related(q, LS.std[0], 3);   // #323: up to 3 suggestions; #319: the approved Nothing Matches screen, Ask Coach with no sub line
    if(!local && !LOGON.busy && !onl) h = `<div class="lwnone">${svgIcon('search', 30, 1.8)}<b>${t('lwNothing')}</b></div>` + h;
    if(dym.length) h = `<div class="dymrow"><span class="dymL">${t('didYouMean')}?</span>${dym.map(x => `<button class="dym" type="button" data-dym="${esc(x)}">${esc(x)}</button>`).join('')}</div>` + h;
    h += `<button class="lmore" id="lTakeaway" type="button" data-ai><span class="aifln">${AI.face('chef')}<span>${t('logQOpen', { q: esc(q) })}</span></span></button>`;
  }
  const box = $('lResults'), seen = new Set([...box.querySelectorAll('.lrow .nm,.lgrp,.lmore')].map(e => e.textContent)), wasSel = new Set([...box.querySelectorAll('.lrow.sel .nm')].map(e => e.textContent));
  box.innerHTML = h;
  if(!$('ovLog').classList.contains('open')) return;
  const fresh = [...box.children].filter(e => !seen.has((e.querySelector('.nm') || e).textContent));
  if(fresh.length) popRowsIn($('ovLog').querySelector('.sheet'), fresh);
  if(!reducedMotion()) box.querySelectorAll('.lrow.sel').forEach(r => { if(seen.has(r.querySelector('.nm').textContent) && !wasSel.has(r.querySelector('.nm').textContent)){ const i = r.querySelector('.lplus svg'); if(i) i.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)' }); } });   // a food just picked: its tick pops in
}

// Dec 2026 (Android report): a new search cancels the one still loading, and a search you already typed past never shows an error.
// When the servers are busy (too many searches in a minute) the as-you-type search rests for a minute; the Search Online button still works.
let LOGON_CTL = null, LOGON_REST = 0;
async function runLogOnline(q, auto){
  if(auto && Date.now() < LOGON_REST && !Search.cached(q)) return;   // a search already in memory costs the servers nothing
  if(LOGON_CTL) LOGON_CTL.abort(); const ctl = LOGON_CTL = new AbortController();
  LOGON = { q, res: [], busy: true, timer: null }; drawLog();
  try{ const res = await searchOnlineAll(q, ctl.signal); if(ctl !== LOGON_CTL || $('lSearch').value.trim() !== q) return; LOGON = { q, res, busy: false }; }
  catch(e){ if(ctl !== LOGON_CTL || ctl.signal.aborted || $('lSearch').value.trim() !== q) return;
    LOGON = { q, res: [], busy: false }; const off = e && e.message === 'offline';
    if(!off) LOGON_REST = Date.now() + 60000;
    if(!auto || off) toast(t(off ? 'onlineNoNet' : 'onlineBusy'), undefined, undefined, off ? 'offline' : 'warning'); else LOGON.q = '';   // as-you-type: no pop-up, the Search Online button comes back
  }
  if(ctl === LOGON_CTL) LOGON_CTL = null;
  drawLog();
}

// amount sheet: remember last amount, fridge comes off by itself, fridge "use" is take-out only
function openAmt(o){
  AM = o;
  const info = o.mode === 'use' ? itemInfo(o.item) : o.mode === 'editlog' ? (infoOfEntry(o.entry) || { name: o.entry.name, icon: o.entry.icon, unit: o.entry.unit, per: { kcal: o.entry.kcal / o.entry.amt * 100, protein: o.entry.p / o.entry.amt * 100, carbs: o.entry.c / o.entry.amt * 100, fat: o.entry.f / o.entry.amt * 100 } }) : o.info;
  if(!info) return; AM.info = info;
  $('amTitle').textContent = o.mode === 'use' ? t('useT', { n: foodTitle(info.name) }) : foodTitle(info.name);
  $('amSub').textContent = o.mode === 'use' ? t('useSub') + ' · ' + t('left', { a: fmtAmt(o.item.qty, info) }) : (o.mode === 'editlog' ? t('edit') : t('logFood'));
  const chips = [];
  if(info.piece && info.pw) [1, 2, 3].forEach(n => chips.push([n * info.piece, `${n} ${n === 1 ? W(info.pw) : WS(info.pw)}`]));
  if(info.food && info.food.usualPack && info.food.usualPack <= 1000) chips.push([info.food.usualPack, `1 ${t('perPackLabel').replace(/^(per|ανά)\s*/, '')} · ${fmtSize(info.food.usualPack, info.unit)}`]);
  const dish = mealPortion(info.meal);
  if(dish?.k === 'serving') chips.push([dish.size, `1 ${dish.l} · ${fmtSize(dish.size, 'g')}`]);
  if(!info.meal && !(info.piece && info.pw)) (info.unit === 'ml' ? [100, 200, 250, 500] : [50, 100, 150, 200]).forEach(g => chips.push([g, fmtSize(g, info.unit)]));
  if(o.mode === 'use') chips.push([o.item.qty, `${t('logAll')} · ${fmtSize(o.item.qty, info.unit)}`]);
  $('amQuick').innerHTML = chips.map(([v, l]) => `<button data-v="${r1(v)}">${esc(l)}</button>`).join('');
  $('amAmt').value = o.mode === 'editlog' ? o.entry.amt : '';
  $('amTime').value = o.mode === 'editlog' ? o.entry.time : (o.time || nowHM()); o.time0 = $('amTime').value; syncClocks();
  $('amLogWrap').classList.toggle('hide', o.mode !== 'use'); $('amLog').checked = true;
  const key = info.meal ? { mealId: info.meal.id } : info.food ? { foodId: info.food.id } : null;
  const stock = key ? (key.foodId ? stockOf(key.foodId) : mealStock(key.mealId)) : 0;
  $('amFridgeWrap').classList.toggle('hide', !(o.mode === 'log' && stock > 0)); $('amFridge').checked = true;
  $('amFridgeTxt').textContent = t('takeFromFridge', { s: fmtAmt(stock, info) });
  $('amTimeRow').classList.toggle('hide', o.mode === 'use' && !$('amLog').checked);
  $('amFinish').classList.toggle('hide', o.mode === 'log'); $('amFinish').textContent = o.mode === 'use' ? t('finishedIt') : t('delete');
  $('amFinish').classList.toggle('danger', o.mode === 'editlog');
  amUnits(o); amRes();
  { const ac = document.querySelector('#ovAmt .actions'), sh = document.querySelector('#ovAmt .sheet'); if(ac.parentNode !== sh) sh.appendChild(ac); }   // Discard / Save go back to the sheet bottom for the other sheets
  $('amTimeRow').parentNode !== $('amNew').parentNode && $('amNew').parentNode.insertBefore($('amTimeRow'), $('amLogWrap'));   // the time row goes back to its place for the other sheets
  $('ovAmt').classList.toggle('amnew', o.mode === 'editlog'); $('amNew').innerHTML = '';
  document.querySelector('#ovAmt .actions [data-close]').textContent = t(o.mode === 'editlog' ? 'discardBtn' : 'cancel');
  if(o.mode === 'editlog') amNewOpen();   // a logged food opens the same editor as Log Food (pill amount, unit list, macros on top)
  open('ovAmt'); if(o.mode !== 'editlog') setTimeout(() => $('amN').focus(), 120);
  
  if(o.mode === 'log'){
    const ref = info.meal ? info.meal.id : info.food ? info.food.id : null, last = ref && lastEntryOf(ref);
    if(!$('amAmt').value){
      const preferred = defaultLabelUnit(info, AM.units);
      if(last || preferred){
        $('amAmt').value = last ? last.amt : preferred.size;
        amUnits(o);
        if(!last && preferred){ AM.u = AM.units.findIndex(x => x.k === preferred.k); $('amU').selectedIndex = AM.u; syncSel($('amU')); amDD(); }
        amRes();
      }
    }   // your usual amount, in the unit it fits
    const stock = info.meal ? mealStock(info.meal.id) : info.food ? stockOf(info.food.id) : 0;
    $('amFridgeTxt').textContent = t('fromFridge', { s: fmtAmt(stock, info) }); $('amFridge').checked = true;
    $('amTitle').innerHTML = `${esc(foodTitle(info.name))} ${stTag((info.food || {}).state)}`;
  }
  if(o.mode === 'use'){ $('amLog').checked = false; $('amLogWrap').classList.add('hide'); $('amTimeRow').classList.add('hide');
    $('amTitle').textContent = t('takeOutT', { n: info.name }); $('amSub').textContent = t('takeOutSub') + ' · ' + t('left', { a: fmtAmt(o.item.qty, info) }); }
  // one-plate recipes: log the whole plate in one tap
  const m = info.meal;
  if(m && (m.quick || (m.recipe && m.recipe.servings === 1)) && m.cookedWeight){ const cw = Math.round(m.cookedWeight);
    $('amQuick').insertAdjacentHTML('afterbegin', `<button data-v="${cw}">1 ${t('plate')} · ${cw} g</button>`);
    if(o.mode === 'log' && !lastEntryOf(m.id)){ $('amAmt').value = cw; amUnits(o); amRes(); } }
}

// amount picker: a number + a unit (g/ml, slices or pieces, packs, plates); the grams behind it are what gets saved
// Logged-food editor = the Log Food bubble editor (lwAmtHtml / lwUpdate). The hidden amAmt field still carries the grams, so Save, Delete and a meal's parts work as before.
function amNewOpen(){
  const info = AM.info, units = lwUnits(info), g = units.length - 1;
  AM.st = { info, units, u: g, n: r1(AM.entry.amt / units[g].size), cook: null, ck: null };
  $('amNew').innerHTML = `<div class="lrow open ledit"><div class="lrh"><button class="sback amback" type="button" aria-label="${t('back')}">${svgIcon('back', 24, 2.4)}</button><div class="lrn"><span class="nm">${mqHtml(esc(foodTitle(info.name)))}</span><small class="ls">${lwMacros(lwCalc(AM.st))}</small></div><span class="lkh">${lwKcalHead(AM.st)}</span></div><div class="lpn">${lwAmtHtml(AM.st)}</div></div>`;
  $('amNew').querySelector('.lrow').appendChild(document.querySelector('#ovAmt .actions'));
  $('amNew').querySelector('.lpn').appendChild($('amTimeRow')); $('amTimeRow').classList.remove('hide'); syncClocks(); }
function amNewSync(row){ const st = AM.st; lwUpdate(row, st); $('amAmt').value = r1(lwCalc(st).g); amRes(); }
function amUnits(o){
  const info = AM.info, f = info.food, u = [{ k: 'g', size: 1, l: info.unit }];
  u.push(...foodMeasures(info));
  if(f && f.usualPack && f.usualPack !== info.piece) u.push({ k: 'pack', size: f.usualPack, l: t('logUPack') });
  const dish = mealPortion(info.meal); if(dish) u.push(dish);
  if(o.mode === 'use' && o.item && o.item.packSize && !u.some(x => x.k === 'pack')) u.push({ k: 'pack', size: o.item.packSize, l: t('uPacks') });
  AM.units = u; const g = num('amAmt');
  // start in the unit the amount fits best: whole slices / packs / plates, else grams
  let i = 0; if(g > 0) u.forEach((x, j) => { if(j && i === 0){ const n = g / x.size; if(n >= .5 && Math.abs(n - Math.round(n * 2) / 2) < .03) i = j; } });
  else if(u.length > 1 && u[1].k === 'pc') i = 1;
  AM.u = i; $('amU').innerHTML = u.map(x => `<option value="${x.k}">${esc(x.l)}</option>`).join(''); $('amU').selectedIndex = i; syncSel($('amU')); amDD();
}
// 0.6.9.3: the same custom unit list as Log Food — portion + weight on the left, its calories on the right
function amDD(){ if(!AM || !AM.units) return; const per = AM.info.per, lbl = x => x.k === 'g' ? x.l : `${x.l} (${fmtSize(x.size, AM.info.unit)})`;
  $('amDDL').textContent = lbl(AM.units[AM.u] || AM.units[0]);
  $('amDDM').innerHTML = AM.units.map((x, j) => `<button type="button" class="ldo ${j === AM.u ? 'on' : ''}" data-amu="${j}" role="option"><span>${esc(lbl(x))}</span><span>${macrosFor(per, x.k === 'g' ? 100 : x.size).kcal} kcal${x.k === 'g' ? ' / 100 ' + (AM.info.unit || 'g') : ''}</span></button>`).join(''); }
function amFromN(){ const u = AM.units[AM.u] || { size: 1 }, n = num('amN'); $('amAmt').value = n > 0 ? r1(n * u.size) : ''; AM.typing = true; amRes(); AM.typing = false; }

// 0.5.9 Quick add: one box. Built-in foods / dishes with a normal portion first, then the AI for mixed dishes.
let QAbusy = null;
function openQuick(entry){
  QA = entry || null; $('qaName').value = entry && entry.name !== t('qaDef') ? entry.name : ''; $('qaOut').textContent = '';
  setSeg('#qaSize', String(entry && entry.size || 1)); $('qaDel').classList.toggle('hide', !entry);
  open('ovQuick'); setTimeout(() => $('qaName').focus(), 120);
}
function qaPortion(g){   // grams in a normal plate / serving of a built-in food
  if(g.pieces === 'slice' && g.piece) return { amt: g.piece * 3, n: 3, w: 'slice' };
  if(g.pieces && g.pieces !== 'none' && g.piece) return { amt: g.piece, n: 1, w: g.pieces };
  if(g.unit === 'ml') return { amt: 250 };
  const by = { meat: 150, fish: 150, eggs: 100, rice: 200, pasta: 250, veg: 150, legumes: 250, fruit: 150, dairy: 200, bread: 60, nuts: 30, oils: 15, snacks: 40, supps: 30 };
  if(g.cat === 'ready') return { amt: g.gid === 'tzatziki' ? 60 : g.gid === 'horiatiki' ? 300 : 350 };
  if(g.cat === 'dairy' && g.sub === 'cheese') return { amt: 50 };
  return { amt: by[g.cat] || 150 };
}
const QA_ALIAS = { pasta: ['spaghetti', 'μακαροναδ'], spaghetti: ['pasta', 'μακαροναδ'], makaronada: ['μακαροναδ', 'spaghetti'], bolognese: ['κιμα'], gyro: ['gyros', 'γυρο'], gyros: ['γυρο'], souvlaki: ['σουβλακ'], pita: ['πιτα'], pitta: ['pita', 'πιτα'], burger: ['χαμπουργκερ'], toast: ['τοστ'] };
function qaLocal(q){
  const s = searchLocal(q, false, { log: true }), toks = norm(q).split(' ').filter(w => w.length >= 3);
  const hay = f => norm([foodName(f), f.name, f.brand, f.gid && GENBY[f.gid] ? GENBY[f.gid].en + ' ' + GENBY[f.gid].el + ' ' + (GENBY[f.gid].hay || '') : ''].join(' '));
  const ghay = g => norm([g.en, g.el, g.hay || ''].join(' '));
  const al = tk => [tk, tk.slice(0, -1), ...(QA_ALIAS[tk] || [])];
  const covers = h => toks.length && toks.every(tk => al(tk).some(a => a.length >= 3 && h.includes(a)));
  const m = meals.find(x => covers(norm(x.name)));
  if(m) return { kind: 'meal', m };
  // a whole dish beats an ingredient ("souvlaki pita" = the wrap, not the bread)
  const rd = GEN.filter(g => g.cat === 'ready'), dish = rd.find(g => covers(norm(g.en + ' ' + g.el))) || rd.find(g => covers(ghay(g))); if(dish && toks.length > 1) return { kind: 'gen', g: dish };
  const f = s.mine.find(x => covers(hay(x))); if(f) return { kind: 'food', f };
  const g = s.std.find(x => covers(ghay(x))) || dish; if(g) return { kind: 'gen', g };
  return null;
}
async function saveQuick(){
  const q = $('qaName').value.trim(), size = +(document.querySelector('#qaSize .on') || {}).dataset?.v || 1;
  if(!q){ toast(t('qaNeedTxt'), undefined, undefined, 'edit'); $('qaName').focus(); return; }
  if(QAbusy) return; const day = curDay;   // the day it was typed for: the AI answer or Undo can come after you moved to another day
  const time = QA ? QA.time : daysUntil(curDay) === 0 ? nowHM() : '13:00';
  const dropOld = () => { if(QA){ const l = dayLog[day] || [], i = l.indexOf(QA); if(i > -1) l.splice(i, 1); } };
  const done = (entry, label) => { const l = dayLog[day] = dayLog[day] || []; mlVia('q', { of: QA ? QA.id : null }); l.push(entry); saveLog(); planRollover(); close('ovQuick'); renderAll();
    toast(t('qaLogged', { n: label, k: entry.kcal }), t('undo'), () => { dayLog[day] = (dayLog[day] || []).filter(x => x.id !== entry.id); saveLog(); renderAll(); }, 'meal'); };
  const loc = qaLocal(q);
  if(loc){
    let info, por;
    if(loc.kind === 'meal'){ info = { name: loc.m.name, icon: mealIcon(loc.m), unit: 'g', per: loc.m, meal: loc.m }; por = { amt: loc.m.cookedWeight && loc.m.cookedWeight <= 900 && !(loc.m.ingredients || []).length ? loc.m.cookedWeight : 350 }; }
    else if(loc.kind === 'gen' && loc.g.cat === 'ready'){ const pg = qaPortion(loc.g).amt, x = pg / 100, g = loc.g;
      const m = dishMeal({ name: L(g), grams: pg, kcal: g.kcal * x, p: g.protein * x, c: g.carbs * x, f: g.fat * x, fib: (g.fiber || 0) * x, na: naOf(g) * x, k: (g.potassium || 0) * x });
      info = { name: m.name, icon: mealIcon(m), unit: 'g', per: m, meal: m }; por = { amt: pg }; }
    else { const f = loc.kind === 'gen' ? saveGeneric(loc.g) : loc.f; info = { name: foodName(f), icon: iconOf(f) || '', unit: f.unit, per: f, food: f }; por = qaPortion(loc.kind === 'gen' ? loc.g : { ...f, gid: f.gid, cat: f.cat, sub: f.sub }); }
    const amt = Math.round(por.amt * size); dropOld();
    const m = macrosFor(info.per, amt);
    done({ id: uid(), time, kind: info.meal ? 'meal' : 'food', refId: info.meal ? info.meal.id : info.food.id, name: info.name, icon: info.icon, amt, unit: info.unit, ...m }, `${info.name} · ${fmtSize(amt, info.unit)}`);
    return;
  }
  if(!AI.hasKey()){ $('qaOut').textContent = t('qaNoKey'); return; }
  const btn = $('qaSave'); QAbusy = new AbortController(); btn.textContent = t('qaThinking'); $('qaOut').textContent = '';
  try{
    const r = await gemini(`Estimate the nutrition of ONE ${size < 1 ? 'small' : size > 1 ? 'large' : 'normal, typical restaurant/home'} portion of this food or dish, as eaten in Greece: "${q}".
Return ONLY JSON: {"name":string (short name in ${lang === 'el' ? 'Greek' : 'English'}),"grams":number,"kcal":number,"protein":number,"carbs":number,"fat":number,"fiber":number,"sodium_mg":number,"potassium_mg":number}`, null, null, QAbusy.signal);
    if(!r || !(+r.kcal > 0)) throw new Error('no estimate');
    dropOld();
    const gr = Math.max(50, Math.round(+r.grams || 350)), base = { kcal: +r.kcal, p: +r.protein || 0, c: +r.carbs || 0, f: +r.fat || 0, fib: +r.fiber || 0, na: +r.sodium_mg || 0, k: +r.potassium_mg || 0 };
    const nm = q.charAt(0).toUpperCase() + q.slice(1), ml = dishMeal({ name: nm, grams: gr / size, ...Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v / size])) });   // saved as one normal plate
    const m = macrosFor(ml, gr);
    done({ id: uid(), time, kind: 'meal', refId: ml.id, name: ml.name, icon: mealIcon(ml), amt: gr, unit: 'g', ...m, ai: true }, nm);
  }catch(err){ if(!err.cancelled) $('qaOut').textContent = t('qaFail'); }
  finally{ QAbusy = null; btn.textContent = t('qaLog'); }
}

function delQuick(){ if(!QA) return; const l = dayLog[curDay] || [], i = l.indexOf(QA); if(i > -1){ l.splice(i, 1); saveLog(); } close('ovQuick'); renderAll(); }

// ---------- Today: just gym or rest; a small reminder instead of time + type fields ----------
// 0.8 (24 Nov): the top of My Food Log (gym-day line + hero card) stays put and only the Eaten list scrolls. When the top takes too much of
// the screen (small phone, Advanced open, larger text) the whole page scrolls as before. One layout read per change (ResizeObserver), never while moving.
function todayFit(){ const pg = $('pgToday'), w = $('dEatenWrap'); if(!pg || !w || pg.classList.contains('hide')) return; gdFit();
  const room = pg.clientHeight - w.offsetTop; pg.classList.toggle('pinned', room >= 240);
  // the title row's real height: measured with its height released, and with offsetHeight (scrollHeight counted the blur band under it and its own
  // old height, so every re-check made the row taller and left a gap above and below "Logged Foods")
  const sm = document.querySelector('#dEatenFold>summary'); if(sm && pg.classList.contains('pinned')){ sm.style.height = 'auto'; const h = Math.ceil(sm.offsetHeight); sm.style.height = ''; pg.style.setProperty('--sumh', (h + 2) + 'px'); } }
// owner 17 Dec (#1): the calorie number, P / C / F, Advanced and fibre / electrolyte bars; each bar slides from where it was to its new length (ui.js barsRedraw).
// Foods still waiting to land (LAND.wait) are left out until they land, so the bars count up with each one
// a window other than Log Food (closing as foods are added) or Full Breakdown (has the bars) covers My Food Log: nothing moves, nobody would see it
const todayCovered = () => [...document.querySelectorAll('.overlay.open')].some(o => o.id !== 'ovLog' && o.id !== 'ovAdv');
function todayBars(d, tg){
  const tot = landTotals(d), redraw = todayCovered() ? (el, draw) => draw() : barsRedraw;
  // hero bars (0.6.8.2): slim, fully round; "112 / 160 g" sits inside at the right end; where the fill reaches the letters they flip colour (two text layers, one clipped to the fill)
  // Patch 26 (#63): pa = what the waiting Fill My Macros cards would add: a grey part from the end of the fill to where it would land (numbers stay eaten-only)
  const pend = planPending(d);
  const mrow = (cls, label, a, b, u, st, pa) => { const w = b ? Math.min(100, a / b * 100) : 0, txt = `<b>${Math.round(a)}</b> / ${b ? Math.round(b) : '–'}${u.trim()}`;
    const pw = b && pa >= 0.5 ? Math.min(100, (a + pa) / b * 100) : 0, proj = pw > w ? `<span class="hproj" style="width:${pw}%"></span>` : '';
    return `<div class="mrow hero ${cls} ${st || ''}${proj ? ' hasproj' : ''}"><small>${label}</small><span class="hbar">${proj}<i style="width:${w}%"></i><em>${txt}</em><em class="inv" style="clip-path:inset(0 ${100 - w}% 0 0)">${txt}</em>${proj ? `<span class="sr">${t('planProj', { n: Math.round(a + pa) + u.trim() })}</span>` : ''}</span></div>`; };
  const usedUp = !!tg && Math.round(tot.kcal) >= tg.k, ms = k => tg ? macroState(k, { p: tot.p, c: tot.c, f: tot.f }[k], tg[k], usedUp) : '';
  const macros = mrow('p', t('protein'), tot.p, tg && tg.p, ' g', ms('p'), pend.p) + mrow('c', t('carbs'), tot.c, tg && tg.c, ' g', ms('c'), pend.c) + mrow('f', t('fat'), tot.f, tg && tg.f, ' g', ms('f'), pend.f);
  redraw($('dTotals'), () => $('dTotals').innerHTML = `<div class="kchead"><span class="kcnum" style="color:${kcalColor(tot.kcal, tg && tg.k)}">${Math.round(tot.kcal).toLocaleString(lang === 'el' ? 'el-GR' : 'en-GB')}<small>${tg ? '/ ' + tg.k.toLocaleString(lang === 'el' ? 'el-GR' : 'en-GB') + ' kcal' : 'kcal'}</small></span>${tgKnobHtml()}</div>` + macros);
  // Advanced pop-up (#ovAdv, Dec 2026): calories, every macro and fibre on the same bars, then electrolytes and carb timing
  const fT = fibTarget(tg), kHit = tg && Math.round(tot.kcal) >= tg.k ? (Math.round(tot.kcal) > tg.k + 100 ? 'red' : 'hit') : '';
  redraw($('advKcal'), () => $('advKcal').innerHTML = `<div class="advsec"><span class="advico mc">${svgIcon('chart', 16, 2.4)}</span>${t('advMacrosH')}</div>` + mrow('k', t('advCalories'), tot.kcal, tg && tg.k, '', kHit, 0) + macros);
  redraw($('dExtrasBody'), () => $('dExtrasBody').innerHTML = mrow('fi', t('fibre'), tot.fib || 0, fT, ' g', Math.round(tot.fib || 0) >= fT ? 'hit' : '', pend.fib) + elecHtml(tot));
}
// owner 17 Dec (#3): foods just logged land one by one: each flies in from the right with the delete glow in green, its calories count up and
// the bars count along (they finish a little after it lands); the next one comes LAND.gap later (the last one has landed 2.5 s after Done, however many; at most 0.8 s apart).
// Only on the day already shown with My Food Log on screen and no window over it (any way of adding: Log Food, Quick Add, Copy Yesterday, coach cards…); Reduce Motion: they are just there
const LAND = { day: null, seen: null, wait: [], tm: 0, gap: 830 };
function landSeen(d, entries){ const ids = entries.map(e => e.id), shown = !$('pgToday').classList.contains('hide') && !reducedMotion() && !todayCovered();
  if(LAND.day === d && LAND.seen && shown) ids.forEach(id => { if(!LAND.seen.has(id) && !LAND.wait.includes(id)) LAND.wait.push(id); });
  else { LAND.wait = []; clearTimeout(LAND.tm); LAND.tm = 0; }
  LAND.wait = LAND.wait.filter(id => ids.includes(id)); LAND.day = d; LAND.seen = new Set(ids); }
function landTotals(d){ const tot = dayTotals(d); if(!LAND.wait.length || LAND.day !== d) return tot;
  (dayLog[d] || []).forEach(e => { if(LAND.wait.includes(e.id)) Object.keys(tot).forEach(k => { tot[k] -= +e[k] || 0; }); }); return tot; }
const landCard = id => [...$('dLog').children].find(c => c.dataset.eid === String(id));
function landHold(){ const w = new Set(LAND.wait.map(String)); [...$('dLog').children].forEach(c => c.classList.toggle('lhold', w.has(c.dataset.eid)));   // both ways: a called-off landing shows its foods again
  if(LAND.wait.length && !LAND.tm){ LAND.gap = LAND.wait.length > 1 ? Math.min(800, 1600 / (LAND.wait.length - 1)) : 800; LAND.tm = setTimeout(landNext, 300); } }   // 300 ms: the Log Food window is closing
function landNext(){ LAND.tm = 0;
  if(todayCovered()){   // a window covers My Food Log (e.g. added from the coach chat): no one would see it, so they are simply there
    LAND.wait = []; $('dLog').querySelectorAll('.lhold').forEach(c => c.classList.remove('lhold')); if(typeof SB !== 'undefined' && SB.pop){ SB.pop = 0; const sb = document.querySelector('#suppShow .spbox'); if(sb) sb.classList.remove('shold'); } todayBars(curDay, targetFor(curDay)); return; }
  if(typeof suppPop === 'function') suppPop();   // owner: the Supplements box comes in with the first food, in sync
  const id = LAND.wait.shift(); if(id == null) return; const c = landCard(id);
  if(c){ const sib = []; for(let n = c.nextElementSibling; n; n = n.nextElementSibling) if(!n.classList.contains('lhold')) sib.push([n, n.getBoundingClientRect().top]);
    c.classList.remove('lhold');
    sib.forEach(([n, y]) => { const dy = y - n.getBoundingClientRect().top; if(Math.abs(dy) > .5) n.animate([{ transform: `translate3d(0,${dy}px,0)` }, { transform: 'translate3d(0,0,0)' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' }); });
    c.animate([{ opacity: 0, transform: 'translate3d(110%,0,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 600, easing: 'cubic-bezier(.2,.9,.3,1.05)' });
    c.classList.add('lglow'); setTimeout(() => c.classList.remove('lglow'), 1150);
    const ic = c.querySelector('.eic'); if(ic && !matchMedia('(prefers-reduced-motion: reduce)').matches)   // the category picture settles with a small damped sway once the card has stopped
      ic.animate([0, 14, -9, 5.5, -2.5, 0].map((a, i, z) => ({ transform: `rotate(${a}deg)`, offset: i / (z.length - 1), easing: 'ease-in-out' })), { duration: 1300, delay: 450, fill: 'backwards' });
    countUp(c.querySelector('.ekc'), 0, BAR_MS, 150); }
  todayBars(curDay, targetFor(curDay));
  if(LAND.wait.length) LAND.tm = setTimeout(landNext, LAND.gap); }
// The full date must fit whatever font the phone has: css sets the size, this only makes it smaller when the text is still too wide.
function fitDay(){ const l = $('dLabel'); l.style.fontSize = '';
  for(let i = 0; i < 3 && l.clientWidth && l.scrollWidth > l.clientWidth; i++) l.style.fontSize = Math.floor(parseFloat(getComputedStyle(l).fontSize) * l.clientWidth / l.scrollWidth * 10) / 10 + 'px'; }
function renderToday(){
  const d = curDay, di = dayInfo(d), tg = targetFor(d), entries = (dayLog[d] || []).slice().sort((a, b) => a.time.localeCompare(b.time));
  const diff = daysUntil(d);
  $('dLabel').textContent =   // just the date, day and month in full (owner 31 Dec 2026)
    new Date(d + 'T12:00:00').toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  fitDay();
  setSeg('#dType', di.type); $('gymBox').classList.toggle('hide', di.type !== 'gym'); setSeg('#dWork', di.work || ''); $('dTime').value = di.time || ''; syncClocks();
  landSeen(d, entries);   // owner 17 Dec (#3): which foods are new and wait to land
  todayBars(d, tg);
  // Carb and Protein Timing (Dec 2026, owner): the day slider and the card of the window under the dot (js/fuel.js)
  $('dTiming').innerHTML = tg ? Fuel.html(d) : '';
  // owner 17 Dec (#2): which supplement changes what (water added to the day, carbs / protein to have with it); supplements never count in macros
  $('dSuppNeed').innerHTML = suppNeedBoxHtml(d);
  // log
  // Eaten rows (0.6.9): name + Cooked / Raw / Ready tag; under it P · C · F then the grams; calories bold italic on the right.
  // The time shows only when you tap the row (the edit sheet).
  const catOf = e => { if(e.kind !== 'food') return null; const f = foods.find(x => x.id === e.refId); return f || null; };
  const aiOf = e => !!e.ai || (e.kind === 'food' ? isAIFood(foods.find(x => x.id === e.refId)) : e.kind === 'meal' && isAIFood(meals.find(x => x.id === e.refId)));
  const stOf = e => { if(e.kind !== 'food') return ''; const f = foods.find(x => x.id === e.refId); return f ? f.state : ''; };
  setHTML($('dLog'), entries.length ? entries.map(e => `<div class="card eatrow" data-eid="${e.id}">${eatIco(catOf(e), aiOf(e))}<div class="et"><span class="name"><span class="nmt">${mqHtml(esc(foodTitle(e.name)))}</span>${stTag(stOf(e))}</span><small class="esub"><b class="p">P ${fmt(e.p)}</b> · <b class="c">C ${fmt(e.c)}</b> · <b class="f">F ${fmt(e.f)}</b> · <span class="eamt">${fmtSize(e.amt, e.unit)}</span></small></div><span class="ekc">${Math.round(e.kcal)}<small>kcal</small>${estUnder(aiOf(e))}</span></div>`).join('')
    : `<div class="empty nologbox"><b>${t('noLoggedFoods')}</b>${t('noLogHint')}</div>`);   // owner 17 Dec: the old dotted box is back, its title smaller
  landHold();   // owner 17 Dec (#3): new foods wait hidden, then land one by one
  const hasY = !entries.length && !!(dayLog[addDays(d, -1)] || []).length;   // owner 17 Dec: nothing logged + yesterday has foods → "Yesterday's Log" + reuse button on the left
  $('copyYesterday').classList.toggle('hide', !hasY); $('dEatenFold').classList.toggle('hasy', hasY);
  renderPlan();
  renderSuppBox(d, entries.length);   // owner 17 Dec (design C): the shown day's Supplements box (today or a past day), only once that day has a food (not in any macro)
  try{ renderTodayRec(); }catch(e){}
  (dayLog[curDay] || []).filter(e => e.kind === 'quick').forEach(e => { const c = document.querySelector(`#dLog [data-eid="${e.id}"] .eamt`); if(c) c.textContent = t('qaTag'); });
  const n = (dayLog[curDay] || []).length; $('dEatenN').textContent = n ? ` · ${n}` : ''; $('dEatenFold').classList.toggle('nolog', !n);
}

function weightTrend(){
  const pts = Object.entries(weights).map(([d, w]) => [new Date(d + 'T12:00:00').getTime() / 864e5, +w]).filter(p => p[1] > 0).sort((a, b) => a[0] - b[0]);
  const now = Date.now() / 864e5, rec = pts.filter(p => now - p[0] <= 28); if(rec.length < 3) return null;
  const span = rec[rec.length - 1][0] - rec[0][0]; if(span < 6) return null;
  const n = rec.length, mx = rec.reduce((a, p) => a + p[0], 0) / n, my = rec.reduce((a, p) => a + p[1], 0) / n;
  const slope = rec.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / rec.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  return { perWeek: slope * 7, days: Math.round(span), last: rec[rec.length - 1][1], pts: rec.map(p => p[1]) };
}

// Refinements 20B: the Daily Targets live open on Settings › Body and Goals. fillTargets() fills them (fillSettings calls it);
// openTargets() (Today's Food shortcuts) opens that page on top of the current one, scrolled to the targets
// Dec 2026 (owner): from Today the knob opens the same box in its own pop-up (#ovTargets, pop frame); there is still one #tgBox, moved there and back
function openTargets(){ fillSettings(); tgPlace(true); open('ovTargets'); }
function tgPlace(pop){ const b = $('tgBox'), to = pop ? $('tgPopBd') : $('tgHome'); if(!b || !to) return; b.classList.toggle('inpop', !!pop);
  if(pop){ if(b.parentNode !== to) to.appendChild(b); } else if(to.nextElementSibling !== b) to.after(b); }
function fillTargets(){
  if(!$('ovTargets').classList.contains('open')) tgPlace(false);   // Settings › Body and Goals always shows the box in its own place (openTargets moves it into the pop-up after this)
  const tg = targets || { goal: 'bulk', bw: '', gym: {}, rest: {} };
  setSeg('#tgGoal', tg.goal || 'bulk'); TG.goal = tg.goal || 'bulk'; $('tgBw').value = latestWeight() || tg.bw || ''; $('tgFib').value = '';
  $('tgCalcHint').textContent = $('tgBw').value ? t('calcFrom', { w: fmt(+$('tgBw').value) }) : t('calcNeedW');
  [['G', tg.gym || {}], ['R', tg.rest || {}]].forEach(([p, o]) => ['k', 'p', 'c', 'f'].forEach(x => $('tg' + p + x).value = o[x] ?? ''));
  tgCheck();
  initMacroSliders();
  const lk = (targets && targets.lock) || {};   // padlocks are remembered
  ['G', 'R'].forEach(P => { MXL[P] = lk[P] || null; MXLG[P] = MXL[P] ? +$('tg' + P + MXL[P]).value || 0 : 0; }); drawLocks();
}
function latestWeight(){ const d = Object.keys(weights).filter(k => +weights[k] > 0).sort().pop(); return d ? +weights[d] : null; }
// Calories stay fixed; protein / carbs / fat are % of them and always add up to 100.
const MX = { G: null, R: null }, MXK = { p: 4, c: 4, f: 9 };
function mxFromGrams(P){ const k = +$('tg' + P + 'k').value || 0, g = x => +$('tg' + P + x).value || 0;
  const cal = { p: g('p') * 4, c: g('c') * 4, f: g('f') * 9 }, sum = cal.p + cal.c + cal.f;
  if(!sum) return { p: 30, c: 45, f: 25 };
  return { p: cal.p / sum * 100, c: cal.c / sum * 100, f: cal.f / sum * 100 }; }
function initMacroSliders(){
  [['G', 'gymDayTargets'], ['R', 'restDayTargets']].forEach(([P]) => {
    if(!$('mx' + P)){ const grid = $('tg' + P + 'k').closest('.grid4'), d = document.createElement('div'); d.className = 'mxs'; d.id = 'mx' + P;
      d.innerHTML = ['p', 'c', 'f'].map(k => `<div class="mxrow"><span class="mxl mx-${k}"><button class="mxlock" type="button" data-lock="${k}" data-p="${P}" data-ta="logALock" aria-label="${t('logALock')}">${svgIcon('unlock', 16, 2)}</button>${t({ p: 'protein', c: 'carbs', f: 'fat' }[k])}</span><input type="range" class="mxr mx-${k}" min="0" max="100" step="any" data-p="${P}" data-k="${k}" aria-label="${k}"><b data-o="${k}"></b></div>`).join('') +
        `<div class="mxbar"><i class="mx-p"></i><i class="mx-c"></i><i class="mx-f"></i></div>`;
      grid.after(d); }
    MX[P] = mxFromGrams(P); drawMx(P, false); });
}
function drawMx(P, writeGrams){
  const m = MX[P], k = +$('tg' + P + 'k').value || 0, box = $('mx' + P); if(!box) return;
  ['p', 'c', 'f'].forEach(x => { const gr = Math.round(k * m[x] / 100 / MXK[x]);
    if(writeGrams) $('tg' + P + x).value = k ? gr : '';
    { const r = box.querySelector(`[data-k="${x}"]`); r.value = m[x]; r.style.setProperty('--v', m[x] + '%'); } box.querySelector(`[data-o="${x}"]`).textContent = `${Math.round(m[x])}%${k ? ' · ' + gr + ' g' : ''}`;
    box.querySelector(`.mxbar .mx-${x}`).style.width = m[x] + '%'; });
  if(writeGrams && typeof tgCheck === 'function') tgCheck();
}
function moveMx(P, key, v){
  const m = MX[P], L = MXL[P];
  if(L && L !== key){   // a locked macro never moves: the change comes out of the third one
    const third = ['p', 'c', 'f'].find(x => x !== key && x !== L); v = Math.max(5, Math.min(100 - m[L] - 5, v)); m[key] = v; m[third] = 100 - m[L] - v; drawMx(P, true); return; }
  const others = ['p', 'c', 'f'].filter(x => x !== key); v = Math.max(5, Math.min(90, v));
  const rem = 100 - v, a = m[others[0]], b = m[others[1]];
  let na = a + b > 0 ? rem * a / (a + b) : rem / 2, nb = rem - na;
  if(na < 5){ na = 5; nb = rem - 5; } if(nb < 5){ nb = 5; na = rem - 5; }
  m[key] = v; m[others[0]] = na; m[others[1]] = nb; drawMx(P, true);
  if(L){ const k = +$('tg' + P + 'k').value || 0; MXLG[P] = k ? Math.round(k * m[L] / 100 / MXK[L]) : 0; }   // dragging the locked one: it keeps its new grams
}

// padlock: lock one macro's grams any time; the locked slider can still be dragged, but moving the others never moves it
const MXL = { G: null, R: null }, MXLG = { G: 0, R: 0 };
function mxKeepLock(P){ const L = MXL[P], k = +$('tg' + P + 'k').value || 0; if(!L || !k || !MXLG[P]) return; const m = MX[P];
  const pct = Math.max(5, Math.min(90, MXLG[P] * MXK[L] / k * 100)), others = ['p', 'c', 'f'].filter(x => x !== L), sum = m[others[0]] + m[others[1]] || 1, rem = 100 - pct;
  m[L] = pct; m[others[0]] = Math.max(5, rem * m[others[0]] / sum); m[others[1]] = 100 - pct - m[others[0]]; }
function drawLocks(){ ['G', 'R'].forEach(P => { const box = $('mx' + P); if(!box) return; box.querySelectorAll('[data-lock]').forEach(b => { const on = MXL[P] === b.dataset.lock; b.innerHTML = svgIcon(on ? 'lock' : 'unlock', 16, 2); b.classList.toggle('on', on); }); }); }
function fibSuggest(){ const goal = TG.goal || 'bulk', k = +$('tgRk').value || +$('tgGk').value || 2500;
  return goal === 'cut' ? Math.max(32, Math.round(k / 1000 * 16)) : Math.round(k / 1000 * 14); }
function drawFibSug(){}   // 0.5.9: fibre is automatic, no box

// ---------- 0.5.9 colours ----------
const rnd50 = v => Math.round(v / 50) * 50;
// eaten calories: white to 75 %, one step greener every 5 % up to fully green on target, then one step towards red every 50 kcal over (fully red at +500)
function kcalColor(e, T){
  if(!T) return 'var(--text)';
  e = Math.round(e); const pct = e / T * 100;
  if(pct < 75) return 'var(--text)';
  // 0.7.4.0.5: blends between theme colours, so it stays readable in Light too
  if(e <= T){ const f = e >= T ? 1 : (Math.floor((pct - 75) / 5) + 1) / 6;
    return `color-mix(in srgb, var(--t-done) ${Math.round(f * 100)}%, var(--t-text))`; }
  const f = Math.min(10, Math.ceil((e - T) / 50)) / 10;
  return `color-mix(in srgb, var(--t-danger) ${Math.round(f * 100)}%, var(--t-warm))`;
}
// macro bars: green when the goal is hit; over it while calories are still under target = light green; red only once calories are used up and past the margin
const MACRO_MARGIN = { p: .25, c: .1, f: .1 };   // protein gets the biggest margin
function macroState(k, a, b, usedUp){
  if(!b || Math.round(a) < Math.round(b)) return '';
  if(a <= b * 1.03) return 'hit';
  if(!usedUp) return 'soft';
  return a > b * (1 + MACRO_MARGIN[k]) ? 'red' : 'hit';
}
// ⓘ bubbles
function showTip(key, btn){
  hideTip(); const p = document.createElement('div'); p.className = 'tippop'; p.id = 'tipPop'; p.setAttribute('role', 'tooltip'); if(btn.dataset.tip1){ p.textContent = btn.dataset.tip1; const sm = document.createElement('small'); sm.className = 'tipsub'; sm.textContent = btn.dataset.tip2 || ''; p.appendChild(sm); } else p.textContent = t(key); document.body.appendChild(p);
  const r = btn.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  const top = topClear(), x = Math.max(16, Math.min(innerWidth - w - 16, r.left + r.width / 2 - w / 2));
  let y = r.bottom + 8;   // 0.7.4.0.5: below the button; flipped above only if that stays clear of the page title blur
  if(y + h > innerHeight - 16){ const up = r.top - h - 8; y = up >= top ? up : Math.max(top, innerHeight - 16 - h); }
  p.style.left = x + 'px'; p.style.top = Math.max(y, top) + 'px';
}
// the first y that isn't under the page title blur (no blur while a window is open)
function topClear(){
  if(document.body.classList.contains('ovopen') || document.querySelector('.overlay.open')) return 16;
  const hd = [...document.querySelectorAll('section.page>header')].find(h => h.offsetParent !== null && h.getBoundingClientRect().height);
  return hd ? Math.max(16, hd.getBoundingClientRect().bottom + 18) : 16;
}
// Log Food / Quick Log unit menu: opens downward, or upward when there's no room below in its window
function lddToggle(row, dd){ const mn = row.querySelector('.ldm'); mn.classList.toggle('hide'); const on = !mn.classList.contains('hide'); dd.setAttribute('aria-expanded', on); mn.classList.remove('up');
  if(!on) return; const box = dd.closest('.sheet') || document.documentElement, b = box.getBoundingClientRect(), r = dd.getBoundingClientRect(), h = mn.offsetHeight;
  const lim = Math.min(innerHeight, b.bottom) - 8, ceil = Math.max(topClear(), b.top) + 8;
  if(r.bottom + 4 + h > lim && r.top - 4 - h >= ceil) mn.classList.add('up'); }
function hideTip(){ const p = $('tipPop'); if(p) p.remove(); }

// 0.6.3.1: dishes (souvlaki, moussaka…) from Quick Add are saved as Home-cooked meals, not store-bought foods
function dishMeal(d){
  const ex = meals.find(x => norm(x.name) === norm(d.name)); if(ex) return ex;
  const per = 100 / d.grams, now = new Date().toISOString();
  const m = { id: uid(), createdAt: now, cookedAt: now, timesCooked: 1, name: d.name, ingredients: [], rawWeight: Math.round(d.grams), cookedWeight: Math.round(d.grams), cookedEstimated: true, quick: true,
    kcal: Math.round(d.kcal * per), protein: r1(d.p * per), carbs: r1(d.c * per), fat: r1(d.f * per), fiber: r1(d.fib * per), salt: Math.round(d.na * per / 400 * 100) / 100, potassium: Math.round(d.k * per),
    total: { kcal: Math.round(d.kcal), protein: r1(d.p), carbs: r1(d.c), fat: r1(d.f) }, recipe: null, updatedAt: now };
  meals.push(m); saveMeals(); return m;
}

// Eaten: swipe a food right-to-left to delete it (Undo in the toast)
function delEntry(id){ const day = curDay, l = dayLog[day] || [], i = l.findIndex(x => x.id === id); if(i < 0) return; const [gone] = l.splice(i, 1); saveLog(); renderAll();
  toast(t('entryDel', { n: gone.name }), t('undo'), () => { (dayLog[day] = dayLog[day] || []).splice(i, 0, gone); saveLog(); renderAll(); }, 'delete'); }

// Fill My Food: shrink portions if the plan would go over what's left
function planFit(r, rem){ const tot = r.meals.reduce((a, m) => a + (+m.kcal || 0), 0), k = Math.max(0, rem.k);
  if(!(tot > 0) || tot <= k * 1.03) return; const f = Math.max(.3, k / tot);
  r.meals.forEach(m => { (m.items || []).forEach(it => { it.grams = Math.round((+it.grams || 0) * f / 5) * 5; }); ['kcal', 'protein', 'carbs', 'fat'].forEach(q => { m[q] = Math.round((+m[q] || 0) * f); }); }); }

// ---------- Food Coach (0.7.4.3; was Quick Log, 0.7.1): tell the chef robot what you ate ----------
// The AI only splits it into items + amounts (one AI use per message; the same answer carries a per-100 g estimate, used only
// when the web can't find a food). 0.7.5: no database matching; each item goes to the AI with web search (see logQWeb below).
// Rows reuse the Log Food row: units, your egg size and the cooking slider follow your Log Food settings.
let logPhr = Store.load('logPhr', {});   // 'm:<whole message>' → the AI's split
const logQSavePhr = () => Store.save('logPhr', logPhr);
function logQEstTag(e){ if(e.kind !== 'food') return ''; const f = foods.find(x => x.id === e.refId); return f && f.source === 'estimate' ? `<span class="sttag est">${t('logQEst')}</span>` : ''; }

// the typed words for one food, without amounts: "Fage yogurt 200g" → "fage yogurt"
const logQDrop = new Set('g gr gram grams kg ml l lt cup cups tbsp tsp piece pieces pc pcs slice slices serving servings portion portions plate plates one two three four five six half a an of x γρ γραμμαρια τεμ τεμαχια φετα φετεσ μεριδα μεριδεσ ενα ενασ μια δυο τρια τρεισ τεσσερα τεσσερισ μιση μισο'.split(' '));
function logQKey(s){ return norm(s).replace(/(\d)([^\d\s.,])/gu, '$1 $2').split(/[^\p{L}\p{N}]+/u).filter(w => w && !/^\d/.test(w) && !logQDrop.has(w)).join(' '); }

const logQMealInfo = m => ({ name: m.name, icon: mealIcon(m), unit: 'g', per: m, meal: m, piece: null });
const logQGenInfo = g => ({ ...fInfo_({ ...g, unit: g.unit }), name: L(g), icon: subOf(g.cat, g.sub).icon, food: null, gen: g });

// Food Coach 2.0: ONE AI call per message. It decides what the message is and, for food, splits it into items with a per-100 g estimate.
// The app does the rest without AI: your remembered foods, My Foods, the built-in list, deterministic checks (FoodCoach.check), the maths.
// The prompt is short on purpose: the context is one line (FoodCoach.context), the chat is the last 4 lines, the library only what shares a word.
function logQPrompt(txt, ch, fix, ed){
  const ln = lang === 'el' ? 'Greek' : 'English', conv = logQConv(ch);
  return `${AI.voice('chef')}Here you are Food Coach, the chef robot in the food tracker, for someone who lifts weights. Good company at the table, not a calorie police officer. No lectures, no talk about how you calculate. If something is unknown, say so.
Context: ${FoodCoach.context(txt, ch)}
${conv ? `Recent chat:\n${conv}\n` : ''}User: """${txt}"""
Only the logged foods in Context count as eaten: never treat foods you suggested or listed in this chat as eaten until they appear there. You can see every logged food with its macros and the user's usual day, so use them to explain totals (e.g. why fat is high today). Talk like a normal conversation. If they repeat or re-ask something already in the chat or on the list on screen, answer it again in full: you may say you had it before ("like I said, …"), then give the whole answer and the full list again. Never refuse, never point them back to an earlier message. Stay on food, nutrition, supplements, drinks, cooking and how eating affects their training and body goals; for anything else say in one friendly line that you are the food coach and leave it.
intent: "log" = they say what they ate or drank (even if they also ask something), or correct the list; "suggest" = they ask what to eat to fit their targets; "answer" = a question in your area (food, nutrition, macros, eating for recovery, sleep, supplements, hydration) or about recovery; "chat" = anything else.${ed ? logEditAsk(ed) : ''}
reply: ${ln}, usually short (about ${AI.words(60)} words), longer when they ask for detail, a plan or an explanation (bullets only when listing, as the formatting rules say). For "log": a short natural reaction to the food itself, like a friend would (not "logged" or "noted"; not a verdict on it), plus a real answer if they also asked something (e.g. whether it suits their training day, using the context). Don't repeat the card's numbers. Nothing is logged until they tap Add: never say you added, logged or saved anything.
items (only for "log"; one per food; never merge or drop a food): text = their words for it without the amount; name = short food name in ${ln} (with how it was cooked if said), no brand; name_en = English name; brand = brand or restaurant, "" if none; qty + unit = the amount as written (unit g, ml, piece, slice, cup, tbsp, tsp or serving; null when not written); grams = the whole amount eaten (when not written, a real serving: restaurant and takeaway food is bigger and richer; count oil, sauce, cheese); ml = true for drinks; kcal, protein, carbs, fat = per 100 g (100 ml) as eaten, ALWAYS numbers: your best estimate for any real food, also an unusual or foreign one, never null and never left out; stated = nutrients the user stated for the whole item, e.g. "a bar with 20g protein" gives {"protein":20} (that is NOT its weight), else null.
complex: true only when the whole message is ONE composed dish (a gyro pita, a burger menu, pasta with mince).
meals (only for "suggest", else []): answer exactly what they asked. When it is about ONE meal or snack (tonight, dinner, now, a snack) or names an amount (e.g. "95 g protein"): 1-3 ALTERNATIVE options for that meal, each one ALONE meeting what they asked, and pick = true. Otherwise 1-3 simple meals or snacks that together fit what is left of the day's targets in Context (never over it), and pick = false. From common foods or their saved foods; per meal: time "HH:MM", title, items [{name, name_en, grams}], kcal, protein, carbs, fat (for the whole meal), why (one short line).${logQLib(txt)}${FoodCoach.brandHint(txt)}${logQPersonal(txt)}${logQFixHint(txt + ' ' + (fix ? fix.items.map(it => it.text || it.name).join(' ') : ''))}${fix ? logQFixAsk(fix, !!ed) : ''}
Return ONLY JSON: {"intent":"log"|"suggest"|"answer"|"chat"${ed ? '|"edit","edits":[{"n":number,"op":"delete"|"scale"|"set"|"nutrition","factor":number|null,"amount":number|null,"kcal":number|null,"protein":number|null,"carbs":number|null,"fat":number|null}]' : ''},"pick":boolean,"reply":string,"complex":boolean,"meals":[{"time":string,"title":string,"items":[{"name":string,"name_en":string,"grams":number}],"kcal":number,"protein":number,"carbs":number,"fat":number,"why":string}],"items":[{"text":string,"name":string,"name_en":string,"brand":string,"qty":number|null,"unit":string|null,"grams":number,"ml":boolean,"kcal":number,"protein":number,"carbs":number,"fat":number,"stated":object|null}]}`;
}
// the recent chat for the prompt: 4 lines, short; the list on screen as one line (cards have no text of their own)
function logQConv(ch){
  const tn = !!(ch && ch.turns && ch.turns());   // Coaches 4.0: the chat already goes to the AI as real turns: only the list on screen here
  const h = !tn && ch && ch.history ? ch.history().filter(x => x.text).slice(-20) : [], out = (!tn && ch && ch.earlier ? [ch.earlier().trim()].filter(Boolean) : []).concat(h).map(x => typeof x === 'string' ? x : `${x.at ? '[' + new Date(x.at).toTimeString().slice(0, 5) + '] ' : ''}${x.who === 'me' ? 'User' : 'Coach'}: ${String(x.text).slice(0, 300)}`);   // Coaches 2.0: today's chat in fuller form (was 10 × 160)
  const p = logQPrev && FC[logQPrev.id] ? logQPrev : null;
  if(p && p.items.length) out.push(`List on screen (${p.state === 'logged' ? 'added' : 'not added yet'}): ` + p.items.map(it => { const r = it.st ? lwCalc(it.st) : null; return `${it.st ? it.st.info.name : it.name}${r ? ` ${Math.round(r.g)} g ${r.kcal} kcal` : ' (not found)'}`; }).join('; '));
  return out.join('\n');
}
// the correction case: the list being corrected, so the AI changes only what the user corrected
function logQFixAsk(prev, canEdit){
  const rows = prev.items.map(it => { const r = it.st ? lwCalc(it.st) : null; return `- ${it.st ? it.st.info.name : it.name}: ${r ? `${Math.round(r.g)} g, ${Math.round(r.kcal)} kcal` : 'not found'}`; });
  return `\nThe user is correcting the list you gave last:\n${rows.join('\n')}\nAnswer "log" with the WHOLE corrected list: change what they corrected, keep the rest as it was, and make the corrected values realistic.${canEdit && prev.state === 'logged' ? `\nThis list was already ADDED to the diary (the numbered Logged list is the diary). When they say the nutrition of a food already added is wrong (e.g. its protein is too low), answer intent "edit" with op "nutrition" for that food: the app shows a Discard / Apply card that changes the diary entry. Answer "log" with the whole list only when what was eaten or the amounts change.` : ''}`;
}
// the user's own library that shares a word with the message: saved foods (name, brand, kcal per 100) and saved meals (the user's own
// name, the name the AI found, what is in it). One source among several: the AI still makes its own estimate and the web lookup still
// runs for every food (logQWeb gets the same lines to compare with). mode 'web' words the lines for the web lookup.
function logQLib(txt, mode){
  const ws = new Set(logQKey(txt).split(' ').filter(w => w.length > 2)); if(!ws.size) return '';
  const hits = s => logQKey(s).split(' ').filter(w => ws.has(w)).length;
  const seen = new Set(), hit = foods.filter(f => f && f.name && isFinite(+f.kcal) && +f.kcal >= 0)
    .map(f => ({ f, n: hits(f.name + ' ' + (f.brand || '')) + (f.source === 'estimate' ? 0 : .5) }))
    .filter(x => x.n >= 1).sort((a, b) => b.n - a.n)
    .filter(({ f }) => { const k = norm(f.name) + '|' + norm(f.brand || ''); if(seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
  const ml = mode === 'web' ? [] : meals.filter(m => m && m.name).map(m => ({ m, n: hits(m.name) * 2 + hits(m.aiName || '') + hits((m.ingredients || []).map(x => x.ref && x.ref.name).join(' ')) }))
    .filter(x => x.n >= 1).sort((a, b) => b.n - a.n).slice(0, 4);
  let out = '';
  if(hit.length) out += (mode === 'web'
    ? `\nThe user's own saved values for foods with similar names (name | brand | kcal per 100; "estimate" = an earlier AI estimate). One more source: compare them with what you find; when one is clearly the same product and its values agree with a reliable source, keep them.\n`
    : `\nThe user's own saved foods that may be the same (name | brand | kcal per 100; "estimate" = an earlier AI estimate). One source among several: compare them with your own estimate; when one is clearly the same food and its values are realistic, use its name and values.\n`)
    + hit.map(({ f }) => `- ${String(f.name).slice(0, 50)}${f.brand ? ' | ' + String(f.brand).slice(0, 30) : ''} | ${Math.round(+f.kcal)} kcal/100 ${f.unit === 'ml' ? 'ml' : 'g'}${f.source === 'estimate' ? ' | estimate' : ''}`).join('\n');
  if(ml.length) out += `\nThe user's saved meals that may be meant (when the message names one of these, list its foods with these amounts):\n`
    + ml.map(({ m }) => `- "${String(m.name).slice(0, 60)}"${m.aiName && norm(m.aiName) !== norm(m.name) ? ` (the user's own name for what you found as "${String(m.aiName).slice(0, 60)}")` : ''}: ${(m.ingredients || []).filter(x => x.ref).map(x => `${x.ref.name} ${Math.round(x.grams)} g`).join(', ') || `${Math.round(m.cookedWeight || 0)} g`}; ${Math.round((m.total && m.total.kcal) || 0)} kcal`).join('\n');
  return out;
}
// the reply as shown: plain text, and never a claim that something was logged (only the Add button logs)
// Coaches 4.0: the reply keeps its paragraphs, "- " bullets and **bold** (the chat draws them) and is no longer cut to 400 letters
function logQReply(s){
  s = String(s || '').replace(/`+|^#+\s*/gm, '').replace(/(^|[^*])\*(?!\*)|(^|\s)_+|_+(?=\s|$)/g, '$1$2').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  const claim = /\b(I(?:'ve| have| will|'ll)?|I just)\s+(?:also\s+)?(?:updated|added|logged|saved|recorded|tracked|entered|add|log|update|save|record)\b[^.!?]*\b(?:log|diary|tracker|journal|today|day|entry|entries|record)\b|(?:πρόσθεσα|προστέθηκε|καταχώρησα|καταχωρήθηκε|ενημέρωσα|κατέγραψα|θα (?:το |τα )?(?:προσθέσω|καταχωρήσω|καταγράψω))/i;
  const kept = s.split('\n').map(line => (line.match(/[^.!?;]+[.!?;]*/g) || []).filter(x => !claim.test(x)).join('').replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return kept.slice(0, 3000);
}
// the AI's items, cleaned: numbers that are missing stay null (unknown), never 0; then each is made consistent (FoodCoach.check)
function logQClean(a){
  if(!Array.isArray(a)) return null;
  const n = v => (v === null || v === undefined || v === '' || isNaN(+v)) ? null : +v, nn = v => n(v) !== null && n(v) >= 0 ? n(v) : null;
  const st = s => { if(!s || typeof s !== 'object') return null; const o = {}; ['protein', 'kcal', 'carbs', 'fat'].forEach(k => { if(n(s[k]) > 0) o[k] = n(s[k]); }); return Object.keys(o).length ? o : null; };
  return a.filter(x => x && (x.name || x.text)).slice(0, 25).map(x => {
    const c = FoodCoach.check({ text: String(x.text || x.name).slice(0, 80), name: String(x.name || x.text).slice(0, 60), name_en: String(x.name_en || x.name || '').slice(0, 60),
      brand: String(x.brand || '').slice(0, 40), qty: n(x.qty) > 0 ? n(x.qty) : null, unit: x.unit ? String(x.unit) : null, grams: n(x.grams) > 0 ? n(x.grams) : null, ml: !!x.ml,
      kcal: nn(x.kcal), protein: nn(x.protein), carbs: nn(x.carbs), fat: nn(x.fat), total: n(x.total_kcal) > 0 ? n(x.total_kcal) : null, stated: st(x.stated) });
    return c.doubt ? { ...c.item, doubt: true, ...(c.doubt === 'protein raised' ? { assumed: t('logQProtRaised'), pfix: `protein per 100 g was ${nn(x.protein)}, raised to ${c.item.protein}` } : {}) } : c.item; });
}
// ---- Athlete OS step 3: Food Coach remembers your corrections (on this phone, through Store; the Brain takes this over later) ----
// Learned only from what you do: changing an amount the AI guessed, swapping a food, or correcting the list in the chat. Each food word
// key keeps your latest portion; the matching ones go into the next request as a hint. Reset What AI Knows clears it (js/know.js).
let logFix = Store.load('foodFix', {});   // logQKey(food words) → { name, g, kcal, aiG, aiKcal, to, n, at }
const LOGQ_FIX_MAX = 150;
function logQFixSave(){
  const ks = Object.keys(logFix); if(ks.length > LOGQ_FIX_MAX) ks.sort((a, b) => (logFix[a].at || 0) - (logFix[b].at || 0)).slice(0, ks.length - LOGQ_FIX_MAX).forEach(k => { delete logFix[k]; });
  Store.save('foodFix', logFix);
}
function logQFixNote(it, d){
  const k = logQKey(it.text || it.name || ''); if(!k) return;
  const was = logFix[k] || {};
  logFix[k] = { name: String(it.name || it.text).slice(0, 60), g: Math.round(d.g), kcal: Math.round(d.kcal), aiG: d.aiG ? Math.round(d.aiG) : null, aiKcal: d.aiKcal ? Math.round(d.aiKcal) : null,
    to: d.to ? String(d.to).slice(0, 60) : null, n: (was.n || 0) + 1, at: Date.now() };
}
// the remembered corrections that share a word with these words, as a prompt line; '' when none
function logQFixHint(words){
  const ws = new Set(logQKey(words).split(' ').filter(w => w.length > 2)); if(!ws.size) return '';
  const hit = Object.entries(logFix).map(([k, v]) => ({ v, n: k.split(' ').filter(w => ws.has(w)).length })).filter(x => x.n && x.v && x.v.g > 0)
    .sort((a, b) => b.n - a.n || (b.v.at || 0) - (a.v.at || 0)).slice(0, 6);
  if(!hit.length) return '';
  return `\nThis user's own past corrections (learned from their edits; for the same food use their portion and values unless the message says otherwise):\n`
    + hit.map(({ v }) => `- "${v.name}": ${v.to ? `they chose "${v.to}" instead; ` : ''}they log about ${v.g} g (${v.kcal} kcal)${v.aiG ? `, where the first guess was ${v.aiG} g${v.aiKcal ? ` (${v.aiKcal} kcal)` : ''}` : ''}`).join('\n');
}
// does the message correct the last list? ("no, it was bigger", "that's too low", "λάθος, ήταν 300 γρ") — only counted when a list is there to correct
function logQIsFix(txt){
  const s = norm(txt);
  return /\b(wrong|incorrect|too (low|high|little|much|small|big|few|many)|more like|closer to|not (that|so|enough)|actually|it was (more|less|bigger|smaller|about|around)|that'?s (not|too|off|way)|should be|bigger|smaller|larger|underestimat\w*|overestimat\w*|correct(ion)?|fix|change it|make it)\b/.test(s) || /(?:^|\s)(?:not|was|it ?s|it is|ηταν|δεν ηταν) \d/.test(s)
    || /(λαθοσ|λαθοσ|πολυ (λιγ|πολλ)|περισσοτερ|λιγοτερ|μεγαλυτερ|μικροτερ|στην πραγματικοτητα|διορθ|δεν ηταν|ηταν (πιο|γυρω|περιπου|πανω|κατω)|αλλαξε|κανε το)/.test(s);
}
let logQPrev = null;   // the last list Food Coach showed, so a correction can refer to it
// one item → a Log Food row state (amount + unit + cooking), from what was typed
function logQState(info, it){
  const ref = lwRef(info), units = lwUnits(info), cook = LW_COOK.find(([gid]) => gid === (info.food || info.gen)?.gid);
  const gi = units.length - 1, qty = +it.qty || 0, un = norm(it.unit || ''), pick = (ui.logUnit || {})[ref];
  const mk = (u, n) => ({ k: 'q', i: 0, info, ref, units, u, n, cook: cook ? cook[2] : null, ck: cook ? ((ui.logCook || {})[ref] ?? null) : null });
  let g = 0;
  if(qty && /^(g|gr|gram|kg|ml|l$|lt|lit|oz|γρ)/.test(un)) g = qty * (/^(kg|l$|lt|lit)/.test(un) ? 1000 : /^oz/.test(un) ? OZ : 1);
  else if(qty){
    const want = /cup|φλιτζ/.test(un) ? 'cup' : /tbsp|tablesp|σουπ/.test(un) ? 'tbsp' : /tsp|teasp|γλυκ/.test(un) ? 'tsp' : null;
    let j = -1;
    if(want) j = units.findIndex(x => x.k === want);
    else if(/serv|portion|plate|μεριδ|πιατ/.test(un)) j = units.findIndex(x => x.k === 'serving' || x.k === 'plate');
    else if(/slice|φετ/.test(un)) j = info.pw === 'slice' ? units.findIndex(x => x.k === 'pc') : -1;
    else {   // a count: "4 eggs", "a yogurt"; the unit you last picked in Log Food (your egg size) wins
      j = info.pw === 'bar' ? units.findIndex(x => x.k === 'pc') : units.findIndex(x => x.k === pick && x.k !== 'g');
      if(j < 0) j = units.findIndex(x => x.k === 'pc' || x.k === 'plate' || x.k === 'pack'); }
    if(j > -1) return mk(j, qty);
    g = +it.grams || 0;
    if(!g && /serv|portion|plate|μεριδ|πιατ/.test(un)) g = qty * (it.rest ? 330 : 250);   // 0.8: a plate / serving with no size on file; a takeaway portion is bigger
  } else { const last = info.meal || info.food ? lastEntryOf((info.meal || info.food).id) : null; g = last ? last.amt : +it.grams || 0; }
  if(!(g > 0)) g = 100;
  return mk(gi, r1(g / units[gi].size));
}

// ---- Food Coach 2.0: where each food's values come from, best first, all on the phone (no AI call) ----
// 1. what you added before for the same words (logPhr 'i:<words>' → that food; your last amount of it comes with it)
// 2. your own saved meals and foods, then the built-in list (a branded food never takes a generic built-in value as if it were that product)
// 3. the AI's estimate from the same answer (tag AI ESTIMATE). It is saved to My Foods only when you tap Add, never before.
// 4. not found: tap the row to pick a food, or remove it. Add stays off until every row has a food and an amount.
// Branded foods that ended up as an estimate are looked up on the web in the BACKGROUND (one call for the card); Add never waits for it.
function logQSet(it, info, src){ it.src = src; it.st = logQState(info, it); if(it.g0 == null) it.g0 = lwCalc(it.st).g; }   // g0: the amount first offered, to notice your corrections
const logQTmpInfo = d => ({ name: d.name, icon: '', unit: d.unit || 'g', per: d, food: null, tmp: d, piece: null });
function logQInfoOf(ref){
  if(!ref) return null; const k = ref.slice(0, 2), id = ref.slice(2);
  if(k === 'f:'){ const f = foods.find(x => x.id === id); return f ? fInfo_(f) : null; }
  if(k === 'm:'){ const m = meals.find(x => x.id === id); return m ? logQMealInfo(m) : null; }
  if(k === 'g:'){ const g = GENBY[id]; return g ? logQGenInfo(g) : null; }
  return null;
}
const logQMemKey = it => { const k = logQKey([it.brand, it.text || it.name].filter(Boolean).join(' ')); return k ? 'i:' + k : ''; };
function logQMem(it){ const v = logPhr[logQMemKey(it)]; if(!v || !v.ref) return null; const info = logQInfoOf(v.ref); return info ? { info, g: v.g } : null; }
// Coaches 3.0 D3: their own words for a food ("my usual shake", "the big salad"), learned when they add a food after saying it (logPhr
// 'i:<words>' → that food + their amount; logQMem finds it next time without a guess). The ones in this message that are not just the food's
// own name go to the AI, so it keeps each as ONE item with exactly that text (longest first; never more than 4).
function logQPersonal(txt){
  const m = ' ' + logQKey(txt) + ' ', out = [], used = [];
  Object.keys(logPhr).filter(k => k.startsWith('i:')).map(k => k.slice(2)).filter(w => w && m.includes(' ' + w + ' ')).sort((a, b) => b.split(' ').length - a.split(' ').length || b.length - a.length)
    .forEach(w => { if(out.length >= 4 || used.some(u => (' ' + u + ' ').includes(' ' + w + ' '))) return; const v = logPhr['i:' + w], info = v && v.ref ? logQInfoOf(v.ref) : null; if(!info) return;
      const nw = new Set(logQKey(info.name).split(' ')); if(w.split(' ').every(x => nw.has(x))) return;   // just the food's own name: nothing personal
      used.push(w); out.push(`"${w}" = ${String(info.name).slice(0, 40)}${v.g > 0 ? ` (usually ${Math.round(v.g)} ${info.unit === 'ml' ? 'ml' : 'g'})` : ''}`); });
  return out.length ? `\nTheir own words in this message (each means ONE food they added before: keep it as one item whose text is exactly those words): ${out.join('; ')}.` : '';
}
const LOGQ_SAME = [[/^(boiled|steamed|βραστ\p{L}*|μαγειρεμεν\p{L}*)$/u, 'cooked'], [/^(fresh|homemade|plain|organic|natural|σπιτικ\p{L}*|φρεσκ\p{L}*)$/u, '']];
function logQLocal(it){
  const tidy = s => norm(s || '').split(' ').map(w => { const r = LOGQ_SAME.find(([re]) => re.test(w)); return r ? r[1] : w; }).filter(Boolean).join(' ');
  const b = it.brand ? it.brand + ' ' : '', qs = [b + (it.name_en || ''), b + (it.name || ''), b + (it.text || '')].map(x => x.trim()); qs.push(...qs.map(tidy));
  for(const q of [...new Set(qs.filter(Boolean))]){
    if(!logQKey(q)) continue;
    const loc = qaLocal(q); if(!loc) continue;
    if(loc.kind === 'meal') return { info: logQMealInfo(loc.m), src: 'meal' };
    if(loc.kind === 'gen'){   // the first built-in food that is really what you said (not just one that contains your words)
      const g = logQTight(q, loc.g) ? loc.g : searchLocal(q, false, { log: true }).std.slice(0, 12).find(x => logQTight(q, x) && logQCovers(q, x));
      if(g) return { info: logQGenInfo(g), src: 'std' }; continue; }
    if(loc.f.via !== 'coach' && loc.f.source !== 'estimate') return { info: fInfo_(loc.f), src: 'mine' };
  }
  return null;
}
// a built-in food only counts when its main name says no more than you did ("tomato sauce" is not "Beef in tomato sauce"; cooking words are fine)
const LOGQ_DESCW = /^(cooked|raw|boiled|grilled|baked|fried|roasted|steamed|fresh|plain|white|whole|lean|skinless|boneless|homemade|ready|μαγειρεμεν\p{L}*|ωμ\p{L}*|βραστ\p{L}*|ψητ\p{L}*|τηγανητ\p{L}*|φρεσκ\p{L}*|σπιτικ\p{L}*|λευκ\p{L}*)$/u;
// the same word, allowing only plural / Greek endings ("egg" = "eggs", "αυγό" = "αυγά"; "bread" is not "breast")
const LOGQ_END = /^(|s|es|ies|a|o|ος|οσ|ου|οι|α|ο|η|ι|ες|εσ|ια|ιο|ης|ησ|ων|ακι|ακια)$/;
function logQSame(a, b){ if(a === b) return true; let i = 0; while(i < a.length && a[i] === b[i]) i++; return i >= 3 && LOGQ_END.test(a.slice(i)) && LOGQ_END.test(b.slice(i)); }
const logQWords = s => norm(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 3 && !/^\d/.test(w) && !(logQDrop.has(w) && w !== 'φετα'));   // φέτα is also feta
function logQTight(q, g){
  const qs = logQWords(q);
  const fits = nm => { const ws = logQWords(String(nm || '').split(/[,(]/)[0]); return ws.length > 0 && ws.filter(w => !LOGQ_DESCW.test(w) && !qs.some(x => logQSame(x, w))).length === 0; };
  return fits(g.en) || fits(g.el);
}
// every word you said is in the food's names (same word rules)
function logQCovers(q, g){ const hw = logQWords([g.en, g.el, g.hay || ''].join(' ')); return logQWords(q).filter(w => !LOGQ_DESCW.test(w)).every(w => hw.some(x => logQSame(w, x))); }
const logQEstData = it => { const nm = String(it.name || it.text); return { name: nm.charAt(0).toUpperCase() + nm.slice(1), brand: (it.brand || '').trim(), hint: it.name_en || '', unit: it.ml ? 'ml' : 'g',
  kcal: Math.round(it.kcal), protein: r1(it.protein), carbs: r1(it.carbs), fat: r1(it.fat), state: 'ready', source: 'estimate' }; };
// Coaches 4.0 (owner 16 Dec 2026: "it's still the same"): a saved food that is only an earlier AI guess never beats a newer AI answer that is clearly
// different (a correction such as "the protein is too low"). The new answer is shown as the estimate it is; a plain repeat (same numbers) still uses the saved food.
function logQStale(it, info){
  const f = info && info.food; if(!f || f.source !== 'estimate' || !FoodCoach.usable(it)) return false;
  const far = (a, b) => a != null && isFinite(+b) && Math.abs(a - b) > Math.max(2, Math.abs(+b) * .15);
  return far(it.kcal, f.kcal) || far(it.protein, f.protein) || far(it.fat, f.fat);
}
function logQResolve(m){
  m.items.forEach(it => {
    if(it.st || it.busy) return;
    const mem = logQMem(it); if(mem && !logQStale(it, mem.info)){ logQSet(it, mem.info, 'mem'); return logQStated(it); }
    if(mem){ const f = mem.info.food; it.staleOf = `saved AI guess "${f.name}" (${Math.round(+f.kcal)} kcal, ${r1(+f.protein)} g protein per 100 g) replaced by the newer answer`; }
    const loc = logQLocal(it);
    if(loc && !(it.brand && loc.src === 'std')){ logQSet(it, loc.info, loc.src); return logQStated(it); }
    if(FoodCoach.usable(it)){ logQSet(it, logQTmpInfo(logQEstData(it)), 'est'); return logQStated(it); }
    if(loc){ logQSet(it, loc.info, loc.src); it.assumed = t('logQClose'); return; }   // a brand with only a general match: shown, and said so
    it.st = null; it.src = 'none';
  });
}
// "with 20g protein": when the food found disagrees clearly with what you said, the row says so (you know your bar better than we do)
function logQStated(it){
  const s = it.stated && it.stated.protein; if(!(s > 0) || !it.st) return;
  const p = lwCalc(it.st).p; if(Math.abs(p - s) > Math.max(3, s * .25)){ it.doubt = true; it.assumed = t('logQStatedOff', { v: fmt(s) }); }
}
// a branded food the app could not find itself: one web lookup for the card, in the background; it replaces the estimate only if you haven't touched that row
async function logQWeb(m, ch){
  const list = m.items.filter(it => it.brand && (it.src === 'est' || it.src === 'none') && !it.touched);
  if(!list.length || !AI.can('search') || !(await logQAIOk(2))) return;   // no web look-ups on this provider: the estimate stays (no request)
  list.forEach(it => { it.chk = true; }); logQRedraw(m);
  try{
    const r = await ch.ask(`Find these branded foods online and read their nutrition per 100 g (or 100 ml) as sold. Use THAT exact product (the brand's site, a supermarket listing or Open Food Facts); if you can't find that exact product, "found": false — never a similar product. Carbs as on EU labels (fibre not included).
name: short name in ${lang === 'el' ? 'Greek' : 'English'}, without the brand. assumed: a short phrase on what you assumed ("1 bar = 60 g"), or "".
Return ONLY JSON: {"items":[{"i":number,"found":boolean,"name":string,"brand":string,"kcal":number,"protein":number,"carbs":number,"fat":number,"fiber":number|null,"unit":"g"|"ml","assumed":string}]}
Foods:
${list.map((it, j) => `${j}) ${it.brand} ${it.name_en || it.name} ("${it.text}")`).join('\n')}`, null, { search: true, task: 'food-web', deadlineMs: 25000, timeoutMs: 20000, maxModels: 2 });
    const n = v => v === null || v === undefined || v === '' || !isFinite(+v) || +v < 0 ? null : +v;
    (r && Array.isArray(r.items) ? r.items : []).forEach(w => { const it = list[+w.i];
      if(!it || !w.found || it.touched || m.state === 'logged' || !m.items.includes(it)) return;
      const d = { name: w.name || it.name, brand: w.brand || it.brand || '', hint: it.name_en || '', kcal: n(w.kcal), protein: n(w.protein), carbs: n(w.carbs), fat: n(w.fat), fiber: n(w.fiber), unit: w.unit === 'ml' ? 'ml' : 'g', state: 'ready', source: 'web' };
      if(!FoodCoach.usable(d) || FoodCoach.check(d, { floor: false }).doubt || Search.quality(d) <= 0) return;
      const g = it.st ? lwCalc(it.st).g : 0; it.src = 'web'; it.st = logQState(logQTmpInfo(d), it); it.doubt = false;
      if(g > 0 && Math.abs(lwCalc(it.st).g - g) > 1){ const gi = it.st.units.length - 1; it.st.u = gi; it.st.n = r1(g / it.st.units[gi].size); }
      if(w.assumed) it.assumed = String(w.assumed).slice(0, 80); logQStated(it); });
  }catch(e){ /* the estimate stays; nothing else changes */ }
  finally{ list.forEach(it => { it.chk = false; }); logQRedraw(m); }
}
// can an AI request go out now? (a key, online, and the provider not cooling down after "out of quota") — answered without a network call
async function logQAIOk(maxModels){
  if(!AI.hasKey() || (typeof navigator !== 'undefined' && navigator.onLine === false)) return false;
  try{ return (await AIProvider.status({ maxModels: maxModels || 3 })).ok; }catch(e){ return false; }
}

// ---- 0.7.4.3 Food Coach (was Quick Log): the shared coach chat (js/coach.js) with the chef robot ----
// Each answer is one card: the foods it understood as a compact list (tap a row to change the amount, unit or food; X removes it)
// with the total underneath, and ONE Add button that logs every food on the list. Food Coach 2.0: Add (and Add & Save) stay off until
// every row has a food and an amount; a row marked Not Found is picked or removed first, so nothing is skipped without you knowing.
const FC = {};   // answer id → { m, card, ch }
const fcHtml = m => `<div class="fcwrap" data-mid="${m.id}">${m.meal ? mealCardHtml(m) : m.ask ? askCardHtml(m) : logQCardHtml(m)}</div>`;   // m.meal: a complex meal (js/meal.js)
function logQRedraw(m){ const x = FC[m.id]; if(x) x.ch.update(x.card, { body: fcHtml(m), ctx: logQCtx(m) }); }
function logQKeep(m){ const x = FC[m.id]; if(x){ x.card.body = fcHtml(m); x.card.ctx = logQCtx(m); } }
// Coaches 3.0 A4: what this card says, in words, for the chat the coach reads ("the second one", "no, the other" resolve against it)
function logQCtx(m){ const its = Array.isArray(m && m.items) ? m.items : []; if(!its.length) return '';
  return `Food list (${m.state === 'logged' ? 'added to the diary' : m.state === 'replaced' ? 'replaced by the corrected list below' : 'shown, not added yet'}): ` + its.map((it, i) => { const r = it.st ? lwCalc(it.st) : null;
    return `${i + 1}. ${it.st ? it.st.info.name : it.name}${r ? ` ${Math.round(r.g)} g, ${Math.round(r.kcal)} kcal` : ' (not found)'}`; }).join('; '); }   // after an in-place change: the next redraw shows the same thing
function logQTot(m){ return m.items.filter(it => it.st && !it.busy).reduce((a, it) => { const r = lwCalc(it.st); return { kcal: a.kcal + r.kcal, p: a.p + r.p, c: a.c + r.c, f: a.f + r.f }; }, { kcal: 0, p: 0, c: 0, f: 0 }); }
const logQCanAdd = m => !!m && (m.meal ? true : m.items.length > 0 && m.items.every(it => !it.busy && it.st && lwCalc(it.st).g > 0));
function logQCardHtml(m){
  const tot = logQTot(m), done = m.state === 'logged' || m.state === 'replaced';
  const foot = done ? '' : `<div class="lqfoot"><div class="lres"><span class="lk">${Math.round(tot.kcal)} kcal</span><span class="lm"><b class="p">P ${fmt(tot.p)}</b> · <b class="c">C ${fmt(tot.c)}</b> · <b class="f">F ${fmt(tot.f)}</b></span></div></div>`;
  const hint = done ? '' : `<small class="ls lqhint${logQCanAdd(m) || m.items.some(it => it.busy) ? ' hide' : ''}">${t('logQPickRows')}</small>`;
  const nm = m.naming && !done ? `<div class="lqname"><small class="ls">${esc(t('logQNameSub', { n: logQAutoName(m.items.filter(it => it.st).map(it => it.st.info)) }))}</small>
    <div class="lqnrow"><input class="lqsq" type="text" data-qname value="${esc(m.mname || '')}" placeholder="${t('logQNamePh')}" autocomplete="off" enterkeyhint="done" aria-label="${t('logQNamePh')}" maxlength="60">
    <button class="lqswapbtn" type="button" data-qnameok>${t('save')}</button></div></div>` : '';
  return `<div class="lqcard ${done ? 'logged' : ''}">${m.items.map((it, i) => logQRowHtml(m, it, i)).join('')}${foot}${hint}${nm}</div>`;
}
function logQRowHtml(m, it, i){
  const done = m.state === 'logged' || m.state === 'replaced', tag = it.src === 'std' ? `<span class="sttag lq std">${t('logQStd')}</span>` : it.src === 'web' ? `<span class="ctag web">${t('logQWebTag')}</span>` : it.src === 'est' ? `<span class="ctag est">${t('logQEstTag')}</span>` : '';
  const nm = it.st ? it.st.info.name : (it.name || it.text), sub = it.busy ? t('logQFind') : it.st ? lwSub(it.st) : t('logQNone');
  return `<div class="lqrow ${it.open && !done ? 'open' : ''} ${it.busy ? 'busy' : ''} ${!it.busy && !it.st ? 'miss' : ''}" data-qi="${i}">
    <div class="lrh"><button class="lrn" type="button" data-qopen ${done || it.busy ? 'disabled' : ''}><span class="nm">${esc(foodTitle(nm))}${nameTag(nm, it.st && (it.st.info.food || it.st.info.gen || {}).state)}${tag ? ' ' + tag : ''}</span><small class="ls">${it.busy ? AI.dots(sub) : esc(sub)}</small>${it.assumed && it.st ? `<small class="ls aiassume">${esc(it.assumed)}</small>` : ''}${it.doubt && it.st && !done ? `<small class="ls aiassume lqdoubt">${t('logQDoubt')}</small>` : ''}${it.chk && !done ? `<small class="ls aiassume">${AI.dots(t('logQChecking'))}</small>` : ''}</button>
    ${done ? '' : `<button class="lqx" type="button" data-qrm aria-label="${t('logQRm')}">${svgIcon('x', 14, 2.6)}</button>`}</div>
    ${it.open && !done ? logQPanel(it) : ''}</div>`;
}
function logQPanel(it){
  const sw = `<div class="lqswap"><div class="logfX"><input class="lqsq" type="search" data-qsq value="${esc(it.sq || '')}" placeholder="${t('logQSwapPh')}" autocomplete="off" enterkeyhint="search" aria-label="${t('logQSwapPh')}">${logfXBtn()}</div><div class="lqsres">${logQSwapRes(it)}</div></div>`;
  const st = it.st; if(!st) return `<div class="lpn">${sw}</div>`;
  const r = lwCalc(st);
  return `<div class="lpn"><div class="lamt"><input class="lan" type="number" inputmode="decimal" step="any" min="0" value="${fmt(+st.n || 0)}" aria-label="${t('lwAmount')}">
    <div class="ldd"><button class="ldb" type="button" data-ldd aria-haspopup="listbox"><span class="ldl">${esc(lwUnitLbl(st, st.u))}</span>${svgIcon('down', 16, 2.4)}</button><div class="ldm hide" role="listbox">${lwMenu(st)}</div></div></div>
    ${st.cook ? `<div class="seg lck">${st.cook.map((c, j) => `<button type="button" data-v="${j}" data-lck="${j}" class="${j === st.ck ? 'on' : ''}">${esc(lwL(c))}</button>`).join('')}</div>` : ''}
    <div class="lres"><span class="lk">${r.kcal} kcal</span><span class="lm"><b class="p">P ${fmt(r.p)}</b> · <b class="c">C ${fmt(r.c)}</b> · <b class="f">F ${fmt(r.f)}</b></span></div>
    ${it.swap ? sw : `<button class="lqswapbtn" type="button" data-qswap>${t('logQSwap')}</button>`}</div>`;
}
function logQSwapRes(it){
  const q = (it.sq || '').trim(); if(!q){ it.sres = []; return ''; }
  const s = searchLocal(q, false, { log: true, meals: true });
  it.sres = [...s.mine.slice(0, 4).map(f => [f.source === 'estimate' ? 'est' : 'mine', fInfo_(f)]), ...s.meals.slice(0, 2).map(m => ['meal', logQMealInfo(m)]), ...s.std.slice(0, 4).map(g => ['std', logQGenInfo(g)])];
  if(!it.sres.length) return `<div class="hint">${t('logQNoMatch', { q: esc(q) })}</div>`;
  return it.sres.map(([, inf], j) => `<button class="lqpick" type="button" data-qpick="${j}"><span>${esc(inf.name)}</span><small>${macrosFor(inf.per, 100).kcal} kcal / 100 ${inf.unit || 'g'}</small></button>`).join('');
}
// Add / Add & Save on or off, and the "pick or remove" line, without redrawing the card (typing keeps its focus)
function logQSyncBtns(m){
  const x = FC[m.id], el = x && document.querySelector(`#coachList [data-cid="${x.card.cid}"]`); if(!el) return; const ok = logQCanAdd(m);
  el.querySelectorAll('[data-ca]').forEach(b => { b.disabled = !ok; }); const h = el.querySelector('.lqhint'); if(h) h.classList.toggle('hide', ok);
}
// typing an amount / changing the unit or cooking: only that row and the card's total change
function logQUpd(m, row, it){
  lwUpdate(row, it.st); it.touched = true;
  if(it.doubt){ it.doubt = false; const d = row.querySelector('.lqdoubt'); if(d) d.remove(); }   // checked by the user: the note goes
  const card = row.closest('.lqcard'), tot = logQTot(m), k = card && card.querySelector('.lqfoot .lk'), mm = card && card.querySelector('.lqfoot .lm');
  if(k) k.textContent = Math.round(tot.kcal) + ' kcal';
  if(mm) mm.innerHTML = `<b class="p">P ${fmt(tot.p)}</b> · <b class="c">C ${fmt(tot.c)}</b> · <b class="f">F ${fmt(tot.f)}</b>`;
  logQKeep(m); logQSyncBtns(m);
}

// ---- open, answer, add ----
// opens Food Coach; q = words to put in the box (from Log Food's "nothing matches" row)
function logQOpenSheet(q){
  Coach.open('chef');
  if(q){ const ta = $('coachIn'); ta.value = q; ta.dispatchEvent(new Event('input')); setTimeout(() => { try{ ta.focus(); }catch(e){} }, 120); }
}
// logPhr holds 'm:<message>' (a whole message you added) and 'i:<food words>' (one food you added); the oldest go first past the limits
function logQTrim(){
  const cut = (pre, max) => { const ks = Object.keys(logPhr).filter(k => k.startsWith(pre)); if(ks.length <= max) return;
    ks.sort((a, b) => ((logPhr[a] || {}).at || 0) - ((logPhr[b] || {}).at || 0)).slice(0, ks.length - max).forEach(k => { delete logPhr[k]; }); };   // 'm:' lists have no .at: stable sort keeps insertion order
  cut('m:', 500); cut('i:', 400);
}

// Food Coach 2.0: one answer = at most ONE AI call (plus, for branded foods only, one web lookup in the background), inside one time budget.
// Everything that can be answered on the phone is: thanks, totals, small corrections, a message you added before, foods you have.
const LOGQ_AI = { deadlineMs: 25000, timeoutMs: 20000, maxModels: 2 };   // after that: the offline answer, never minutes of dots. Owner 9 Dec 2026: was 12 s / 9 s, but answers take about 8 s on a phone, so slower ones were cut off and the offline guess made fake food cards
let logQCalls = 0;
// Coaches 3.0 A2: does the message itself name the foods a remembered message had? (so "yes" / "same" / "that one" never reuse one)
const logQOwnWords = (txt, mem) => { const s = ' ' + norm(txt) + ' '; return mem.some(p => { const w = norm(p.text || p.name || ''); return w.length > 2 && s.includes(w); }); };
// Coaches 3.0 A2: a short message that only names something ("a burger", "pizza from Domino's"), not a question or a reply to the chat
const logQJustNames = txt => { const s = String(txt || '').trim(); return !!s && !/[?;;]\s*$/.test(s) && s.split(/\s+/).length <= 8 && !/^(?:and|also|but|no|yes|yeah|ok|the|that|this|it|same|και|αλλα|οχι|ναι|το|αυτο|ιδιο)(?![\p{L}\p{N}])/iu.test(norm(s)); };
// Coaches 3.0 A1: an answer the coach could not make → "I didn't catch that, can you repeat?" + Repeat (coach.js › miss)
const logQMiss = (ch, err) => ch.miss ? ch.miss(err) : ch.say(err ? AI.friendly(err) : t('coachMiss'));
const logQCh = ch => ({ ...ch, ask: (p, img, o) => { logQCalls++; return ch.ask(p, img, { ...LOGQ_AI, ...(o || {}) }); } });
async function logQSend(txt, ch, img){
  const t0 = Date.now(), n0 = logQCalls, how = { path: 'ai' };
  try{ await (img ? logQPhoto(txt, logQCh(ch), img, how) : logQAnswer(txt, logQCh(ch), how)); }
  finally{ FoodCoach.track(how.path, Date.now() - t0, logQCalls - n0); }
}
async function logQAnswer(txt, ch, how){
  const prev = logQPrev && FC[logQPrev.id] && !logQPrev.meal ? logQPrev : null;
  // Coaches 3.0 A2 (owner, 2026-12-08: "they don't understand context"): when the AI can answer, it reads the message together with the whole
  // chat and the list on screen. The phone readers below answer on their own only when the AI can't (offline, no key, limit), or as a fast
  // path for a message that cannot mean anything else (it names exactly one food on the list, or the list has one food). Anything less sure,
  // and every follow-up ("that one", "no, the other", "make that two"), goes to the AI.
  let ai = await logQAIOk(), err = null, parts = null, reply = '', fixAI = null;
  // 1. answered on the phone: thanks, hello, "how much protein was that?", "how much protein today?" (exact numbers from your own log)
  const q = FoodCoach.quick(txt);
  if(q && (q.kind !== 'last' || (prev && prev.items.length))){ how.path = 'local'; ch.say(logQQuick(q, prev)); return; }
  // 2. a small change to the list on screen: "make it 200g", "add another toast", "remove the bar", "I meant cooked"
  if(prev && prev.items.length){ const rows = logQRows(prev), cmd = FoodCoach.correction(txt, rows);
    const was = typeof FixLog !== 'undefined' ? logQFixRows(prev) : null;
    if(cmd && (!ai || rows.length === 1 || FoodCoach.pick(txt, rows).length === 1) && logQApplyCmd(prev, cmd, ch)){ how.path = 'local'; if(was) FixLog.note({ kind: 'list-fix-phone', msg: txt, why: JSON.stringify(cmd).slice(0, 200), before: was, after: logQFixRows(logQPrev) }, ch); return; }
    if(cmd && ai) fixAI = prev; }   // it reads like a change to the list but could mean more than one food: the AI corrects the list
  // 2b. Patch 39: a clear change to a food already logged ("I had half the rice", "delete the coffee"): a Discard / Apply card (no AI).
  // With the AI there, only when the message names a food that is in the log; otherwise ("delete it", "the pizza" when none is logged)
  // the AI reads it with the chat.
  if(logEditTry(txt, ch, !!ai)){ how.path = 'local'; return; }
  const mk = 'm:' + norm(txt);
  // 3. (removed) the same message again is answered again, like in a normal conversation: the AI may say it had it before, and the card comes back
  // Patch 39: a change that names a food already logged (and nothing on the list on screen) is about the log, not a correction of that list
  const logged = FoodCoach.edity(txt) && (dayLog[curDay] || []).length && FoodCoach.pick(txt, dayLog[curDay]).length && !(prev && FoodCoach.pick(txt, logQRows(prev)).length);
  const fix = fixAI || (prev && prev.items.length && logQIsFix(txt) && !logged ? prev : null);
  // 4. a message you added before: the same foods and amounts, no AI. Coaches 3.0 A2: with the AI there, only when the message itself names
  // those foods ("2 eggs and toast" again), never for a short reply that only means something after the chat ("yes", "same", "that one")
  const mem = !fix && Array.isArray(logPhr[mk]) ? logPhr[mk] : null;
  if(mem && mem.length && (!ai || logQOwnWords(txt, mem))){ how.path = 'memory'; logQShow(txt, ch, mem.map(p => ({ ...p, src: p.ref ? 'mem' : p.src })), t('logQGot')); return; }
  // Patch 39: it sounds like a change to the logged foods but the phone could not read it: the AI gets the numbered list and may answer "edit"
  // Coaches 4.0: a correction to a list that was already ADDED can also come back as a Discard / Apply card on the diary entries (nutrition fixes)
  const edFix = !!(fix && ai && fix.state === 'logged' && (dayLog[fix.day || curDay] || []).length), edDay = edFix ? (fix.day || curDay) : curDay;
  const ed = edFix || (!fix && FoodCoach.edity(txt) && (dayLog[edDay] || []).length) ? (dayLog[edDay] || []).slice() : null;
  if(ed && !ai){ how.path = 'local'; ch.say(t('fceOff')); return; }   // never offered as a new food to add
  // 4b. a clear "what should I eat?": the suggestion request itself is the one request (no classification request before it)
  if(!fix && FoodCoach.wantsIdeas(txt)){ how.path = 'suggest';
    if(!ai){ ch.say(AI.hasKey() ? t('logQSuggOff') : t('aiErrNoKey')); return; }
    await logQSuggest(ch, '', undefined, txt);   // a failure goes up to the chat window: friendly words + Retry (Coach chat spec)
    return; }
  // 5. a known dish: one AI call, one meal card (js/meal.js); a dish you added before needs none.
  // The request budget is one per message: a dish answer that could not be used ({ spent }) or failed ({ err }) goes to the offline reading, never to a second request.
  // 4c. a takeaway dish with no details (burger, pizza, crepe): one small card to tick what was in it; no AI (js/meal.js › askShow)
  // Coaches 3.0 A2: with the AI there, only for a short message that just names the dish (not a question about it, not a follow-up)
  if(!fix && (!ai || logQJustNames(txt))){ const det = mealDetect(txt), ask = askMatch(txt, det); if(ask){ how.path = 'local'; await askShow(txt, ch, ask, det); return; } }
  if(!fix){ const det = mealDetect(txt); if(det.dish){ const r = await mealSend(txt, ch, det, ai); if(r === true) return; if(r && (r.err || r.spent)){ if(r.err) err = r.err; ai = false; } } }
  // 6. the one AI call: what the message is, the reply, and the foods with an estimate each
  if(ai){
    try{ if(!fix && !ed && ch.guess && !FoodCoach.hasAmount(txt)) await ch.guess(txt, 'chef'); const r = await ch.ask(logQPrompt(txt, ch, fix, ed), null, { task: fix ? 'food-coach-fix' : 'food-coach' }) || {};
      // Coaches 3.0 A3: a plain-text answer (no JSON) is a reply; it is a log only when the message itself has amounts (the phone then reads the foods)
      // Coaches 4.0: a talk answer has no "intent" when it is only words (maybe with a chart): that is a reply, never an empty food log
      const intent = String(r.intent || (Array.isArray(r.items) && r.items.length ? 'log' : r.prose || (typeof r.reply === 'string' && r.reply.trim()) ? (FoodCoach.hasAmount(txt) ? 'log' : 'chat') : 'log'));
      reply = logQReply(r.reply);
      if(ed && intent === 'edit'){ logEditAI(r, ed, edDay, ch, reply, txt); return; }
      if(intent === 'suggest'){ await logQSuggest(ch, reply, Array.isArray(r.meals) && r.meals.length ? r.meals : null, txt, r.pick === true); return; }   // the ideas come in the same answer
      if(intent !== 'log'){ if(reply) ch.say(reply); else logQMiss(ch); return; }
      parts = logQClean(r.items); if(!(parts && parts.length)) parts = null;
      if(parts && r.complex === true && !fix){ const mi = mealFromItems(parts, r); if(mi && mealShow(txt, ch, mealDetect(txt), mi)) return; }
    }catch(e){ if(e.cancelled) throw e; err = e; }
  }
  if(ed && !edFix && err){ how.path = 'offline'; if(!logEditTry(txt, ch)) logQMiss(ch, err); return; }   // A2: the AI failed → the phone's reading after all; A1: else Repeat
  // 7. no AI (no key, offline, quota used up, or it failed): the app reads the message itself and matches what it can
  let note = reply || t('logQGot');
  if(!parts){
    how.path = 'offline'; parts = FoodCoach.parse(txt);
    // 0.8: only confident matches. A row counts when it closely matches a real food (or a Greek alias), or when you wrote an amount for it;
    // the rest ("how are you", "a plate of … with some …" leftovers) is ignored. No food words and no amounts = just talking: no card.
    parts = parts.filter(p => !FoodCoach.isTalk(p.name) && (p.qty != null || p.stated || logQMem(p) || logQLocal(p)));   // owner 9 Dec 2026: a reply ("none of these are 93g of protein") is never a food row
    if(!parts.length){ if(!FoodCoach.hasAmount(txt)){ how.path = 'local';
        // Learning 1.0 batch 5: with no AI answer, a question about something the app has learned gets its own conclusions
        let la = ''; try{ la = typeof CoachThinks !== 'undefined' && CoachThinks.answer ? CoachThinks.answer(txt, 'food') : ''; }catch(e){}
        ch.say(la || logQTalk()); return; } if(reply && !err) ch.say(reply); else if(err || ai) logQMiss(ch, err); else ch.say(t('logQFail')); return; }
    note = err && (err.plain || err.kind === 'auth' || err.kind === 'other' || err.nomodel || err.nokey) ? AI.friendly(err) + ' ' + t('logQLocalOnly') : err || !ai ? (AI.hasKey() ? t('logQOffline') : t('logQLocalOnly')) : reply || t('logQGot');   // a failed AI call says why (key / quota / busy / the provider's own reason), not only "can't reach"
  }
  logQShow(txt, ch, parts, note, parts && !how.path.startsWith('off') ? fix : null);
}
// items 15/16 (owner, 8 Dec 2026): a photo of a meal, a plate or a label (with or without words): one AI call reads the foods and
// estimates each amount and its macros; the usual card follows (Add / Add & Save). Photos need the AI: offline it says so, nothing guessed.
async function logQPhoto(txt, ch, img, how){
  if(!(await logQAIOk())){ how.path = 'local'; ch.say(AI.hasKey() ? t('fcPhotoOff') : t('aiErrNoKey')); return; }
  ch.status(t('coachStPhoto'));
  const r = await ch.ask(logQPrompt(txt || '(no words, only the photo)', ch, null, null) + '\n' + FC_PHOTO + await Scan.factsOf(img), img, { task: 'food-coach-photo', deadlineMs: 35000, timeoutMs: 30000 }) || {};
  const reply = logQReply(r.reply), parts = String(r.intent || 'log') === 'log' ? logQClean(r.items) : null;
  if(!(parts && parts.length)){ if(reply) ch.say(reply); else logQMiss(ch); return; }
  logQShow(txt, ch, parts, reply || t('logQGot'), null, true);
}
const FC_PHOTO = `The user sent one or more photos with this message. Read what is in them: a meal or plate, a packaged food, a nutrition label, a menu. For a meal or plate: list every food you can see as its own item, estimate the amount eaten in grams from what you see (plate and cutlery size, how full, pieces), and count visible oil, sauce and cheese; use their words above for anything they say (an amount, what it is, that they ate half). For a nutrition label: use its numbers per 100 g. intent is "log" when the photo shows food or drink, else "chat" with a short reply saying what you see. If a food is unclear, name your best guess and say in reply that they can correct it. Never say you added anything.`;
// Corrections For Review (js/fixlog.js): a list as plain rows
const logQFixRows = m => ((m && m.items) || []).map(it => { const r = it.st ? lwCalc(it.st) : null; return { name: it.st ? it.st.info.name : it.name, g: r && r.g, kcal: r && r.kcal, p: r && r.p, c: r && r.c, f: r && r.f, src: it.src, doubt: it.doubt, note: it.pfix || it.assumed }; });
// one list on screen: rows found on the phone at once, the background label check for branded estimates
function logQShow(txt, ch, parts, note, fixOf, photo){
  // 0.8: "yesterday / χθες" logs to yesterday; "takeaway / delivery / παρήγγειλα" makes a food without an amount one restaurant portion
  const wh = FoodCoach.when(txt); if(wh.takeaway) parts = parts.map(p => p.ref || p.tmp ? p : p.qty == null ? { ...p, qty: 1, unit: 'serving', rest: true } : { ...p, rest: true });
  const m = { id: uid(), items: logQRebuild(parts), mk: photo ? null : 'm:' + norm(txt), state: 'ready', fixOf: fixOf || null, at: todayKey(), day: wh.day ? addDays(todayKey(), wh.day) : null, ...(photo ? { photo: 1 } : {}) };
  if(m.day) note += ' ' + t('logQYest');
  logQResolve(m);
  ch.say(note + (m.fixOf && m.fixOf.state === 'logged' ? ' ' + t('logQFixNote') : ''));
  { const o = logQPrev && FC[logQPrev.id] && logQPrev.state === 'ready' ? logQPrev : null, k = it => logQKey(it.text || it.name || '');   // Coaches 4.0
    if(o && (o === fixOf || o.items.some(a => k(a) && m.items.some(b => k(b) === k(a))))){ if(m.fixOf === o) m.fixOf = o.fixOf || null; logQRetire(o); } }
  logQPrev = m; logQCard(m, ch);
  logQWeb(m, ch).catch(() => {});
  if(typeof FixLog !== 'undefined'){   // Corrections For Review: a corrected list (with a picture), and what the app itself caught
    if(fixOf) FixLog.note({ kind: 'list-fix', msg: txt, reply: note, before: logQFixRows(fixOf), after: logQFixRows(m) }, ch);
    m.items.filter(it => it.pfix || it.staleOf).forEach(it => FixLog.note({ kind: it.pfix ? 'protein-floor' : 'stale-saved', msg: txt, reply: note, why: it.pfix || it.staleOf, after: logQFixRows({ items: [it] }) }, ch)); }
}
function logQCard(m, ch, extra){
  const off = () => !logQCanAdd(m);
  const [card] = ch.cards([{ body: '', actions: [{ label: t('add'), primary: true, off, run: () => logQLogAll(m) }, { label: t('logQAddSave'), off, run: () => logQNameAsk(m) }], ...(extra || {}) }]);
  FC[m.id] = { m, card, ch }; logQRedraw(m); return card;
}
// Coaches 4.0: a list on screen that a newer list replaces (a correction, or the same foods sent again): its card says Updated Below and
// can no longer be added, so there is never a second Add for the same food. A list already added keeps its state (Add on the new one replaces it).
function logQRetire(p){ const x = p && FC[p.id]; if(!x || p.state !== 'ready') return; p.state = 'replaced'; p.items.forEach(it => { it.open = false; it.swap = false; });
  x.ch.update(x.card, { done: t('logQReplaced'), dim: true, body: fcHtml(p), ctx: logQCtx(p) }); }
// rows as FoodCoach.correction() reads them
const logQRows = m => m.items.map(it => ({ name: it.st ? it.st.info.name : it.name, text: it.text, counted: !!(it.st && it.st.units[it.st.u].k !== 'g') }));
// a small correction, done on the phone. The list still open changes in place (no second card); a list already added gets a corrected copy
// that replaces it when you tap Add (with undo), as before. false = not applied here (the AI decides).
function logQApplyCmd(prev, cmd, ch){
  // Coaches 4.0 (owner: "it should re-give me the same food card, but with 200 grams"): the corrected list always comes back as a NEW card at the
  // bottom of the chat; the one it corrects is marked Updated Below (a list already added is still replaced on Add, with undo, as before)
  const m = { ...prev, id: uid(), state: 'ready', undo: null, naming: false, fixOf: prev.state === 'logged' ? prev : prev.fixOf || null, items: prev.items.map(it => ({ ...it, st: it.st ? { ...it.st } : null, open: false, swap: false })) };
  const it = m.items[cmd.i]; if(!it) return false;
  if(cmd.type === 'remove') m.items.splice(cmd.i, 1);
  else {
    const st = it.st; if(!st) return false; const g = lwCalc(st).g;
    if(cmd.type === 'inc'){
      const u = st.units[st.u], cnt = /^(piece|slice|serving)$/.test(it.unit || '') && it.qty > 0 ? it.qty : 1;
      if(u.k === 'g'){ st.n = r1(+st.n + g / cnt * cmd.n / u.size); } else st.n = +st.n + cmd.n;
      if(cnt > 1 || /^(piece|slice|serving)$/.test(it.unit || '')) it.qty = cnt + cmd.n;
    } else if(cmd.type === 'set'){
      if(cmd.unit === 'g' || cmd.unit === 'ml'){ const gi = st.units.findIndex(x => x.k === 'g'); st.u = gi; st.n = r1(cmd.qty / st.units[gi].size); }
      else { const ns = logQState(st.info, { qty: cmd.qty, unit: cmd.unit }); ns.ck = st.ck; it.st = ns; }
    } else if(cmd.type === 'state'){
      const w = cmd.state + ' ' + (it.name_en || it.name), loc = logQLocal({ text: w, name: cmd.state + ' ' + it.name, name_en: w, brand: '' });
      if(!loc || lwRef(loc.info) === st.ref) return false;
      it.st = logQState(loc.info, { qty: g, unit: 'g' }); it.src = loc.src; it.swapped = true;
    }
    it.touched = true; it.doubt = false;
  }
  logQRetire(prev); logQPrev = m; ch.say(t(prev.state === 'logged' ? 'logQFixedNew' : 'logQFixed')); logQCard(m, ch);
  return true;
}
// ---------- Refinement Patch 39 (#43): Food Coach changes foods already logged, when the user clearly asks ----------
// Q34: a clear request ("I had half the rice", "delete the coffee", "change the chicken to 150g") is done at once through ONE checked change
// (logEdit) and shown as a done card with Undo; an unclear food (logged more than once) gets one question with a button per entry; an unclear
// amount asks for grams. Ids stay the same, so totals, Today, the streak and Athlete OS (nutrition.meal_edited / _deleted via Store) follow it.
// The AI never writes: its "edit" answer goes through the same checks. Nothing is said to be done before the diary is saved.
// The same request again within 10 minutes asks first (a repeated message never halves twice by accident).
const logEditScale = (e, x) => ({ ...e, amt: r1(e.amt * x), kcal: Math.round((e.kcal || 0) * x), p: r1((e.p || 0) * x), c: r1((e.c || 0) * x), f: r1((e.f || 0) * x),
  fib: r1((e.fib || 0) * x), na: Math.round((e.na || 0) * x), k: Math.round((e.k || 0) * x) });
// Coaches 4.0 (owner 16 Dec 2026): the nutrition of a food already added can be corrected ("the patty's protein was too low"): v = the new TOTALS for that
// entry as logged ({ kcal?, protein?, carbs?, fat? }); only the numbers given change, and the amount stays. null = nothing valid or nothing different.
const LOGEDIT_NUT = { kcal: ['kcal', 5000, 0], protein: ['p', 1000, 1], carbs: ['c', 1000, 1], fat: ['f', 1000, 1] };
function logEditNutri(e, v){
  if(!e || !v || typeof v !== 'object') return null; const a = { ...e }; let diff = false;
  for(const [k, [f, max, dec]] of Object.entries(LOGEDIT_NUT)){
    if(v[k] == null || v[k] === '') continue; const n = +v[k]; if(!isFinite(n) || n < 0 || n > max) return null;
    const x = dec ? r1(n) : Math.round(n); if(x !== a[f]) diff = true; a[f] = x; }
  return diff ? a : null;
}
// list: [{ e (the entry as seen), op: 'delete' | 'scale' | 'nutri', x | v }] → { rows, undo } | null (nothing changed: an entry is gone or changed since, a bad factor, or the save failed)
function logEdit(day, list){
  const l = dayLog[day]; if(!Array.isArray(l) || !list.length || new Set(list.map(z => z.e && z.e.id)).size !== list.length) return null;
  const rows = list.map(z => ({ z, i: l.indexOf(z.e) }));
  if(rows.some(r => r.i < 0 || (r.z.op !== 'delete' && !(r.z.op === 'scale' && isFinite(r.z.x) && r.z.x > 0 && r.z.x <= 5 && r.z.x !== 1 && r.z.e.amt > 0) && !(r.z.op === 'nutri' && logEditNutri(r.z.e, r.z.v))))) return null;
  const out = rows.map(({ z, i }) => ({ before: z.e, i, after: z.op === 'delete' ? null : z.op === 'nutri' ? logEditNutri(z.e, z.v) : logEditScale(z.e, z.x) })).sort((a, b) => a.i - b.i);
  if(out.some(o => o.after && !(o.after.amt > 0))) return null;
  const put = () => { out.forEach(o => { if(o.after) l[o.i] = o.after; }); out.slice().reverse().forEach(o => { if(!o.after) l.splice(o.i, 1); }); };
  const back = () => { const L2 = dayLog[day] = dayLog[day] || [];
    out.forEach(o => { if(o.after){ const k = L2.indexOf(o.after); if(k > -1) L2[k] = o.before; } else if(!L2.some(e => e.id === o.before.id)) L2.splice(Math.min(o.i, L2.length), 0, o.before); }); };
  put(); if(saveLog() === false){ back(); return null; }
  renderAll();
  let done = false;
  return { rows: out, undo(){ if(done) return; done = true; back(); saveLog(); renderAll(); } };
}
const logEditDayName = day => day === todayKey() ? t('fceToday') : day === addDays(todayKey(), -1) ? t('fceYday') : t('fceDay');
const logEditAmt = e => `${fmtSize(e.amt, e.unit)} · ${Math.round(e.kcal || 0)} kcal`;
// Coaches 2.0 (D18): a change to logged foods is never done at once, even when asked clearly: it is a Discard / Apply card (Apply → logEdit, with Undo)
function logEditGo(ch, day, list, key, lead){
  const one = list.length === 1 ? list[0] : null, del = list.every(z => z.op === 'delete');
  const nutri = z => { const b = logEditNutri(z.e, z.v) || z.e; return Object.entries(LOGEDIT_NUT).filter(([, [f]]) => b[f] !== z.e[f]).map(([k, [f]]) => `${k === 'kcal' ? 'Kcal' : titleCase(t('logQN_' + f))} ${t('fceFromTo', { a: fmt(z.e[f]), b: fmt(b[f]) })}${k === 'kcal' ? '' : ' g'}`).join(' · '); };
  const sub = one ? (one.op === 'delete' ? logEditAmt(one.e) : one.op === 'nutri' ? nutri(one) : t('fceFromTo', { a: logEditAmt(one.e), b: logEditAmt(logEditScale(one.e, one.x)) })) : list.every(z => z.op === 'nutri') ? list.map(z => z.e.name + ': ' + nutri(z)).join(' · ') : '';
  if(lead) ch.say(lead);
  ch.cards([AthleteActions.card({ title: (del ? t('fceDelQ') : t('fceChgQ')) + ': ' + list.map(z => z.e.name).join(', ').slice(0, 60), sub: (day !== curDay ? logEditDayName(day) + ' · ' : '') + sub,
    apply(){ const r = logEdit(day, list);
      if(r && typeof FixLog !== 'undefined'){ const row = e => e && ({ name: e.name, g: e.amt, kcal: e.kcal, p: e.p, c: e.c, f: e.f }); FixLog.note({ kind: 'diary-edit', reply: lead, why: `${day}: ${list.map(z => z.op).join(', ')}`, before: r.rows.map(o => row(o.before)), after: r.rows.map(o => row(o.after)).filter(Boolean) }, ch); }
      return r ? r.undo : null; } })]);
}
// FoodCoach.edit's reading → which entry, which change. true = handled here (done, asked or refused); false = not a change to a logged food
// sure (Coaches 3.0 A2, the AI can answer): only when the message names a food that is in the log; otherwise false (the AI reads it with the chat)
function logEditTry(txt, ch, sure){
  const cmd = FoodCoach.edit(txt); if(!cmd) return false;
  const day = cmd.yday ? addDays(todayKey(), -1) : curDay, l = dayLog[day] || [];
  let hit = FoodCoach.pick(cmd.what, l.map(e => ({ name: e.name }))).map(i => l[i]);
  if(sure && !hit.length) return false;
  if(!hit.length){ if(cmd.op === 'scale') return false; ch.say(t('fceNone', { n: cmd.what, d: logEditDayName(day) })); return true; }   // "half the pizza" with no pizza logged = a new food
  if(cmd.nth != null && hit.length > 1){ const s2 = hit.slice().sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')) || l.indexOf(a) - l.indexOf(b)); hit = [cmd.nth < 0 ? s2[s2.length - 1] : s2[cmd.nth - 1]].filter(Boolean); if(!hit.length){ if(sure) return false; ch.say(t('fceNone', { n: cmd.what, d: logEditDayName(day) })); return true; } }
  const key = `${day}|${norm(txt)}`;
  const specOf = e => { if(cmd.op === 'delete') return { e, op: 'delete' }; if(cmd.op === 'scale') return { e, op: 'scale', x: cmd.x };
    if(cmd.unit == null && cmd.qty < 20) return { ask: t('fceQty') };   // "change the eggs to 2": 2 what? asked, never guessed
    if(cmd.unit != null && cmd.unit !== 'g' && cmd.unit !== 'ml') return { ask: t('fceQty') };
    const u = cmd.unit || e.unit; if(u !== e.unit) return { ask: t('fceUnit', { n: e.name, u: e.unit }) };
    if(!(cmd.qty > 0 && cmd.qty <= 5000) || !(e.amt > 0)) return { ask: t('fceBad') };
    const x = cmd.qty / e.amt; return Math.abs(x - 1) < 1e-6 ? { ask: t('fceBad') } : { e, op: 'scale', x }; };
  if(hit.length > 1){ ch.say(t('fceWhich', { n: hit[0].name }));
    ch.cards([{ title: hit[0].name, actions: [...hit.map(e => ({ label: `${e.time || ''} · ${fmtSize(e.amt, e.unit)}`.replace(/^ · /, ''), run(cd, c2){ if(cd.done) return;
      const sp = specOf(e); if(sp.ask){ c2.update(cd, { done: sp.ask }); return; } c2.update(cd, { done: `${e.time || ''} · ${fmtSize(e.amt, e.unit)}`.replace(/^ · /, '') }); logEditGo(c2, day, [sp], key); } })),
      { label: t('gciNotNow'), run(cd, c2){ if(!cd.done) c2.update(cd, { done: t('gciKept') }); } }] }]);
    return true; }
  const sp = specOf(hit[0]); if(sp.ask){ ch.say(sp.ask); return true; }
  logEditGo(ch, day, [sp], key);
  return true;
}
// the numbered list for the AI (only when the message sounds like a change and the phone could not read it)
function logEditAsk(ed){
  return `\nintent "edit" = they clearly tell you to change or delete foods ALREADY LOGGED (below), e.g. "the souvlaki was a small one, make it two thirds". Then edits: one per food, n = its number below, op "delete", or "scale" with factor (0.5 = half), or "set" with amount = the new amount in that food's unit, or "nutrition" when they say the food's nutrition was wrong ("the patty's protein is too low"): then give the NEW TOTAL for that whole entry as logged in kcal, protein, carbs and fat (only the ones that change; give kcal too when the macros change the calories; keep numbers realistic for that food and amount). If which food or how much is unclear, ask in reply and give no edits. Never say in reply that it is done: the app checks, changes it and shows the result.\nLogged (${ed.length}):\n` + ed.slice(0, 40).map((e, i) => `${i + 1}. ${e.time || ''} ${String(e.name).slice(0, 40)}: ${fmtSize(e.amt, e.unit)}, ${Math.round(e.kcal || 0)} kcal`).join('\n');
}
// the AI's "edit": every row checked (number, operation, range, unit); any bad row → nothing changes
function logEditAI(r, ed, day, ch, reply, txt){
  const raw = Array.isArray(r.edits) ? r.edits.slice(0, 5) : [];
  if(!raw.length){ ch.say(reply || t('fceQty')); return; }
  const list = raw.map(x => { const n = +(x && x.n), e = Number.isInteger(n) ? ed[n - 1] : null; if(!e) return null; const op = String(x.op || '');
    if(op === 'delete') return { e, op };
    if(op === 'scale'){ const f = +x.factor; return f > 0 && f <= 5 && f !== 1 ? { e, op: 'scale', x: f } : null; }
    if(op === 'set'){ const a = +x.amount; return a > 0 && a <= 5000 && e.amt > 0 && a !== e.amt ? { e, op: 'scale', x: a / e.amt } : null; }
    if(op === 'nutrition'){ const v = { kcal: x.kcal, protein: x.protein, carbs: x.carbs, fat: x.fat }; return logEditNutri(e, v) ? { e, op: 'nutri', v } : null; }
    return null; });
  if(list.some(z => !z) || new Set(list.map(z => z.e.id)).size !== list.length){ ch.say(t('fceBad')); return; }
  logEditGo(ch, day, list, `${day}|${norm(txt)}`, reply);
}
// 0.8: a message that is just talking (no food words, no amounts) and no AI to chat: a short answer in the coach's personality, no card
function logQTalk(){ const b = (typeof Persona === 'object' && Persona.prefs && Persona.prefs().base) || 'balanced'; return t('logQTalk_' + (['balanced', 'motivator', 'analytical'].includes(b) ? b : 'balanced')); }
// thanks / hello / totals, in plain words
function logQQuick(q, prev){
  if(q.kind === 'thanks') return Persona.line('logQThanks');
  if(q.kind === 'hi') return Persona.line('logQHi');
  const v = (o, k) => k === 'kcal' ? `${Math.round(o.kcal)} kcal` : `${fmt(Math.round(o[k]))} g ${t('logQN_' + k)}`;
  if(q.kind === 'last') return t('logQAnsLast', { v: v(logQTot(prev), q.key) }) + (prev.items.some(it => !it.st) ? ' ' + t('logQAnsMiss') : '');
  const tg = targetFor(curDay), tk = { kcal: 'k', p: 'p', c: 'c', f: 'f' }[q.key];
  return t('logQAnsToday', { v: v(dayTotals(curDay), q.key), of: tg && tg[tk] ? t('logQOf', { t: q.key === 'kcal' ? tg.k + ' kcal' : tg[tk] + ' g' }) : '' });
}
// a list kept as plain data (chat memory, and a message you added): each row with its food id, amount and unit; an estimate keeps its values
function logQSer(m){
  return m.items.map(it => ({ text: it.text, name: it.name, name_en: it.name_en, brand: it.brand, qty: it.qty, unit: it.unit, grams: it.grams, ml: it.ml,
    kcal: it.kcal, protein: it.protein, carbs: it.carbs, fat: it.fat, stated: it.stated || null, src: it.src, assumed: it.assumed || '', doubt: !!it.doubt, g0: it.g0, touched: !!it.touched,
    ref: it.st && !it.st.info.tmp ? it.st.ref : null, tmp: it.st && it.st.info.tmp ? it.st.info.tmp : null, n: it.st ? +it.st.n : null, uk: it.st ? it.st.units[it.st.u].k : null, ck: it.st ? it.st.ck : null }));
}
function logQRebuild(list){
  return (list || []).map(p => {
    const it = { ...p, busy: false }; ['ref', 'tmp', 'n', 'uk', 'ck'].forEach(k => delete it[k]);
    if(!p.ref && !p.tmp){ it.st = null; return it; }
    const info = p.tmp ? logQTmpInfo(p.tmp) : logQInfoOf(p.ref);
    if(!info){ it.st = null; it.src = 'none'; return it; }   // the food was deleted since: pick another
    it.st = logQState(info, it); const j = p.uk ? it.st.units.findIndex(x => x.k === p.uk) : -1;
    if(j > -1 && p.n > 0){ it.st.u = j; it.st.n = p.n; } if(p.ck != null && it.st.cook) it.st.ck = p.ck;
    return it; });
}
// the chat on this phone (coach.js persist.load / persist.save): kept 7 days; lists from today come back as working cards, older ones are not offered again
function logQPersist(msgs){
  const out = [];
  (msgs || []).forEach(x => { if(x.work) return;
    if(x.ci && typeof x.ci === 'object'){ const k = FoodCoach.ciKeep(x.ci, (x.cards && x.cards[0] && x.cards[0].done) || ''); if(k) out.push(k); return; }   // a check-in card: as data
    if(x.cards){ x.cards.forEach(c => { const f = Object.values(FC).find(z => z.card === c); if(f && !f.m.meal && !f.m.ask) out.push({ who: 'bot', fc: { mk: f.m.mk, at: f.m.at || todayKey(), state: f.m.state, items: logQSer(f.m), added: f.m.added || null }, done: c.done || '' }); }); return; }
    if(x.text) out.push({ who: x.who, text: String(x.text).slice(0, 600), ...(x.first ? { first: true } : {}), ...(/^[a-z]{2,12}$/.test(x.by || '') ? { by: x.by } : {}), ...(/^[a-z0-9]{2,12}$/.test(x.kw || '') ? { kw: x.kw } : {}), ...(/^[a-z0-9]{2,12}$/.test(x.kwa || '') ? { kwa: x.kwa } : {}) }); });   // kw / kwa: a keyword question / its answer (Coach chat spec)   // by: a handed-over answer (Athlete OS)
  FoodCoach.chatSave(out);
}
function logQRestore(ch){
  const c = FoodCoach.chatLoad(); if(!c || !c.msgs.length) return null;
  const today = todayKey(), out = [], api = logQCh(ch);
  c.msgs.forEach(x => {
    if(x.ci){ const d = FoodCoach.ciLoad(x); if(d && Coach.ciMsg) out.push(Coach.ciMsg(d, d.done)); return; }   // a check-in card comes back with its buttons (or its answer)
    if(!x.fc){ if(x.text) out.push({ who: x.who === 'me' ? 'me' : 'bot', text: x.text, ...(x.first ? { first: true } : {}), ...(/^[a-z]{2,12}$/.test(x.by || '') ? { by: x.by } : {}), ...(/^[a-z0-9]{2,12}$/.test(x.kw || '') ? { kw: x.kw } : {}), ...(/^[a-z0-9]{2,12}$/.test(x.kwa || '') ? { kwa: x.kwa } : {}) }); return; }
    if(x.fc.at !== today) return;
    const m = { id: uid(), items: logQRebuild(x.fc.items), mk: x.fc.mk, state: x.fc.state === 'logged' ? 'logged' : x.fc.state === 'replaced' ? 'replaced' : 'ready', at: x.fc.at, fixOf: null, added: x.fc.added };   // Coaches 4.0: Updated Below stays so
    const off = () => !logQCanAdd(m), card = { cid: uid(), body: '', actions: [{ label: t('add'), primary: true, off, run: () => logQLogAll(m) }, { label: t('logQAddSave'), off, run: () => logQNameAsk(m) }] };
    FC[m.id] = { m, card, ch: api };
    if(m.state === 'logged' && m.added){ const u = logQUndoOf(m, m.added); m.undo = u; card.done = x.done || ''; card.undo = u; }
    else if(m.state === 'logged') card.done = x.done || '';
    else if(m.state === 'replaced'){ card.done = x.done || t('logQReplaced'); card.dim = true; }
    card.body = fcHtml(m); out.push({ who: 'bot', cards: [card] }); logQPrev = m;
  });
  return out.length ? out : null;
}
// "what should I eat?" in Food Coach: Fill My Macros, shown as the same greyed suggestion cards (and on Today)
// every word (4+ letters) of a built-in food's English or Greek name, minus words gym talk shares; built once
let FOODW = null; const FOODW_NOT = new Set(['press', 'plate', 'bench', 'rows', 'squat', 'curl', 'with', 'without', 'free', 'light', 'heavy', 'cooked', 'grilled', 'fried', 'boiled', 'raw', 'whole', 'mixed', 'plain']);
const foodWords = () => FOODW || (FOODW = new Set(GEN.flatMap(g => [g.en, g.el, g.alias].filter(Boolean).flatMap(s => norm(String(s)).split(' '))).filter(x => x.length >= 4 && !FOODW_NOT.has(x))));
// meals: ideas that came in the answer already (no request); null = this message's one request is spent and brought none (a short reply, no
// second request); undefined = ask for them now (the one request of a clear "what should I eat?")
// ask: the user's own words (the ideas answer that request); pick: the AI's answer said the meals are alternatives for one meal
async function logQSuggest(ch, reply, meals, ask, pick){
  if(!targetFor(curDay)){ ch.say(t('planNeedTargets')); return; }
  if(meals === null){ ch.say(reply || t('logQSuggSpent')); return; }
  let r, note = ''; const day = curDay, say = n => { note = n; };
  if(meals){ try{ r = planKeep({ pick: pick === true, meals: meals.map(m => ({ ...m, items: (m.items || []).map(it => ({ ...it, from: it.from || 'foods' })) })), tip: '' }, say); }catch(e){ ch.say(e.guard ? e.message : reply || t('logQSuggSpent')); return; } }
  else{ const a = await ch.ask(planPrompt(ask), null, { task: 'food-suggest', deadlineMs: 25000, timeoutMs: 15000 });
    try{ r = planKeep(a, say); }catch(e){ if(!e.guard) throw e; ch.say(e.message); return; } }
  ch.say((reply || t(r.pick === true ? 'logQSuggPick' : 'logQSugg')) + (note ? '\n\n' + note : ''));
  const cards = ch.cards(r.meals.map(m => ({ body: `<div class="eatrow sugg">${planRowHtml(m)}</div>`, dim: true,
    actions: [{ label: t('add'), primary: true, run: () => planAddMeal(day, m) }] })));
  cards.forEach((card, i) => PLANCH.push({ m: r.meals[i], card, ch }));
}
// what Add teaches: an amount the AI guessed and you changed, a food you swapped, or a food you corrected in the chat
function logQLearn(m, it, r){
  const guessed = it.qty == null && it.g0 > 0, moved = guessed && Math.abs(r.g - it.g0) > Math.max(10, it.g0 * .15);
  const before = m.fixOf && m.fixOf.items.find(p => logQKey(p.text || p.name) === logQKey(it.text || it.name) && p.st);
  const pr = before ? lwCalc(before.st) : null, chat = pr && (Math.abs(pr.g - r.g) > Math.max(10, pr.g * .1) || Math.abs(pr.kcal - r.kcal) > Math.max(30, pr.kcal * .1));
  if(!moved && !it.swapped && !chat) return;
  const per = it.g0 > 0 && it.st ? r.kcal / r.g : 0;
  logQFixNote(it, { g: r.g, kcal: r.kcal, aiG: chat ? pr.g : moved ? it.g0 : null, aiKcal: chat ? pr.kcal : moved && per ? it.g0 * per : null, to: it.swapped ? it.st.info.name : null });
}
// Add & Save: the foods on the card also become one meal in the library (AI estimates too), so the same plate is one tap next time.
// Each food is already in My Foods (saved on Add, logQSaveTmp); the meal keeps them together with these amounts. A meal on the card adds its own ingredients.
const logQAutoName = infos => { const n = infos.map(i => bareName(i.name)); return (n.slice(0, 3).join(' + ') + (n.length > 3 ? ' +' + (n.length - 3) : '')).slice(0, 60); };
// Add & Save: first the name YOU use for this plate (the card shows a name box); the meal keeps both names, so the AI learns that yours means this
function logQNameAsk(m){
  if(m.state === 'logged') return;
  if(!m.meal && m.items.some(it => it.busy)){ toast(t('logQFind'), undefined, undefined, 'search'); return; }
  if(!m.meal && !m.items.some(it => it.st)){ toast(t('logQNothing'), undefined, undefined, 'empty'); return; }
  if(!m.mname && !m.meal) m.mname = titleCase(logQAutoName(m.items.filter(it => it.st).map(it => it.st.info)));   // owner 8 Dec 2026: the AI's name is filled in, ready to edit
  m.naming = true; logQRedraw(m);
  setTimeout(() => { const i = document.querySelector(`#coachList [data-mid="${m.id}"] [data-qname]`); if(i){ try{ i.focus(); }catch(e){} } }, 30);
}
function logQNameOk(m){
  const name = String(m.mname || '').trim().slice(0, 60);
  if(!name){ toast(t('needMealName'), undefined, undefined, 'edit'); const i = document.querySelector(`#coachList [data-mid="${m.id}"] [data-qname]`); if(i) i.focus(); return; }
  m.naming = false; logQLogAll(m, name);
}
function logQSaveMeal(rows, name){
  const ings = [];
  rows.forEach(({ info, g }) => {
    if(info.food){ ings.push({ ref: { ...foods_ref(info.food), per: info.per }, grams: r1(g) }); return; }
    const ml = info.meal, f = ml && ml.cookedWeight > 0 ? g / ml.cookedWeight : 0;
    if(f && (ml.ingredients || []).length) ml.ingredients.forEach(i => ings.push({ ref: i.ref, grams: r1(i.grams * f) }));
  });
  if(!ings.length) return null;
  const tot = mealTotals(ings), w = tot.raw; if(!(w > 0)) return null;
  const aiName = logQAutoName(rows.map(r => r.info));
  const k = 100 / w, now = new Date().toISOString();
  const m = { id: uid(), createdAt: now, cookedAt: now, timesCooked: 1, name, aiName, ingredients: ings, rawWeight: Math.round(w), cookedWeight: Math.round(w), cookedEstimated: true, quick: true, via: 'coach',
    kcal: Math.round(tot.kcal * k), protein: r1(tot.protein * k), carbs: r1(tot.carbs * k), fat: r1(tot.fat * k), fiber: r1(tot.fib * k), salt: Math.round(tot.na * k / 400 * 100) / 100, potassium: Math.round(tot.k * k),
    total: { kcal: Math.round(tot.kcal), protein: r1(tot.protein), carbs: r1(tot.carbs), fat: r1(tot.fat) }, recipe: null, updatedAt: now };
  meals.push(m); if(!saveMeals()){ meals.pop(); return null; }
  return m;
}
function logQLogAll(m, keep){   // keep: the meal name for Add & Save
  if(m.meal) return mealLog(m, keep);   // a complex meal: one Eaten entry (js/meal.js)
  const x = FC[m.id]; if(!x || m.state === 'logged') return;
  if(m.items.some(it => it.busy)){ toast(t('logQFind'), undefined, undefined, 'search'); return; }
  if(!logQCanAdd(m)){ toast(t(m.items.length ? 'logQPickRows' : 'logQNothing'), undefined, undefined, 'choose'); return; }   // never a silent skip
  const fx = m.fixOf; if(fx && fx.state === 'logged' && fx.undo) fx.undo();   // a correction replaces the list it corrects
  const one = m.items.filter(it => it.st && lwCalc(it.st).g > 0).length === 1 && m.items.some(it => it.st && it.st.info.tmp);
  const day = m.day || curDay, added = [], rows = [];   // 0.8: "yesterday" in the message = yesterday
  // D6: a past day gets the usual time of the first food in the message that has one (one time for the whole message), else 13:00
  const tm = daysUntil(day) === 0 ? nowHM() : m.items.map(it => it.st && it.st.info && (it.st.info.meal || it.st.info.food)).filter(Boolean).map(x => usualTimeOf(x.id, null)).find(Boolean) || '13:00';
  m.items.forEach(it => { const st = it.st, r = lwCalc(st); if(!(r.g > 0)) return;
    let info = st.info;
    if(info.gen) info = fInfo_(saveGeneric(info.gen));
    if(info.tmp) info = fInfo_(logQSaveTmp(keep && one ? { ...info.tmp, name: keep } : info.tmp));   // an AI estimate / web value becomes a food in My Foods only now, when you add it; Add & Save on ONE estimate saves it under your name
    if(info !== st.info){ st.info = info; st.ref = lwRef(info); }
    info = { ...info, per: lwPer(st) };
    mlVia(m.photo ? 'p' : 'c', { set: false }); logEntry(day, info, r.g, tm); const l = dayLog[day]; added.push(l[l.length - 1]); rows.push({ info, g: r.g });
    logQLearn(m, it, r);
    const mk = logQMemKey(it); if(mk) logPhr[mk] = { ref: st.ref, g: Math.round(r.g), at: Date.now() };   // confirmed: these words mean this food next time
    const key = info.meal ? { mealId: info.meal.id } : { foodId: info.food.id };   // same as logging it in Log Food: it comes out of the fridge
    try{ if(key.foodId ? stockOf(key.foodId) > 0 : mealStock(key.mealId) > 0) takeFromFridge(key, r.g); }catch(e){}
  });
  if(!added.length){ toast(t('needAmount'), undefined, undefined, 'amount'); return; }
  const memo = logQSer(m).map(p => ({ ...p, tmp: null, assumed: '', doubt: false }));
  const mkey = !m.fixOf ? m.mk : fx && fx.mk;   // a correction: the first message now gives the corrected list next time
  if(mkey){ delete logPhr[mkey]; logPhr[mkey] = memo; }   // re-inserted, so the newest are last (logQTrim drops the oldest)
  logQTrim(); logQSavePhr(); logQFixSave();
  const meal = keep && !one ? logQSaveMeal(rows, keep) : null;   // one estimate: the food itself is the saved thing (no one-food meal)
  const k = Math.round(added.reduce((a, e) => a + e.kcal, 0)), msg = t('logQLogged', { n: added.length, k }) + (meal ? ' · ' + t('mealSaved', { n: meal.name }) : keep && one ? ' · ' + t('mealSaved', { n: keep }) : keep ? ' · ' + t('logQNoMeal') : '');
  m.added = { day, ids: added.map(e => e.id), meal: meal ? meal.id : null };
  const undo = logQUndoOf(m, m.added);
  m.undo = undo; m.state = 'logged'; x.card.body = fcHtml(m); x.ch.update(x.card, { done: msg, undo }); planRollover(); renderAll();
  toast(msg, t('undo'), undo, 'meal');
}
// a found food saved to My Foods (marked as from Food Coach); the same name + values already saved by Food Coach is not saved twice
function logQSaveTmp(d){
  const key = x => [norm(x.name || ''), norm(x.brand || ''), Math.round(+x.kcal || 0), r1(+x.protein || 0), r1(+x.carbs || 0), r1(+x.fat || 0), x.unit === 'ml' ? 'ml' : 'g'].join('|');
  let f = foods.find(x => x.via === 'coach' && key(x) === key(d));
  if(!f){ f = saveOnlineFood(d); f.via = 'coach'; saveFoods(); }
  return f;
}
// undo for an added list: removes exactly the entries it added (also after an app restart: the ids are kept with the chat)
function logQUndoOf(m, a){
  let undone = false;
  return () => { if(undone) return; undone = true; const x = FC[m.id];
    const ids = new Set(a.ids || []); dayLog[a.day] = (dayLog[a.day] || []).filter(e => !ids.has(e.id)); saveLog();
    if(a.meal){ const i = meals.findIndex(z => z.id === a.meal); if(i > -1){ meals.splice(i, 1); saveMeals(); } }
    m.state = 'ready'; m.undo = null; m.added = null; if(x){ x.card.done = ''; x.card.undo = null; } renderAll(); logQRedraw(m); };
}

// wiring (called once from wire/03, where the Log Food sheet is wired): Food Coach answers with logQSend; the rows inside its cards
function logQWire(){
  // keep: a message that names a dish or a food the app knows stays with Food Coach even if it also says "gym" (no handoff; Athlete OS routing)
  Coach.setup('chef', { kind: 'chef', first: () => Persona.line('coachFoodHi'), send: logQSend, camera: true, scan: () => startScan('log'),
    keep: txt => { try{ if(mealDetect(txt).dish) return true; const w = norm(txt).split(' '); return w.some(x => x.length >= 4 && foodWords().has(x)); }catch(e){ return false; } },
    persist: { load: (id, ch) => logQRestore(ch), save: (id, msgs) => msgs ? logQPersist(msgs) : FoodCoach.chatClear() } });   // Food Coach 2.0: the chat survives a restart (coach.js persist)
  // Patch 35 (#64): the Shopping Coach is the same Food Coach conversation (same memory, fridge and food facts), opened from Shopping with the Fridge AI robot
  Coach.setup('shop', { kind: 'fridge', share: 'chef', title: () => t('coachShop'), first: () => t('coachShopHi'), send: logQSend });
  const list = $('coachList');
  const msgOf = el => { const b = el.closest('[data-mid]'); const x = b && FC[b.dataset.mid]; return x ? x.m : null; };
  list.addEventListener('click', e => {
    const m = msgOf(e.target); if(!m || m.state === 'logged') return;
    if(e.target.closest('[data-qnameok]')){ Phone.haptic(); logQNameOk(m); return; }
    if(m.ask){ askClick(e, m); return; }
    if(m.meal){ mealClick(e, m); return; }
    const row = e.target.closest('[data-qi]'); if(!row) return; const i = +row.dataset.qi, it = m.items[i]; if(!it || it.busy) return;
    if(e.target.closest('[data-qrm]')){ m.items.splice(i, 1); logQRedraw(m); return; }
    const focusQ = () => setTimeout(() => { const r = document.querySelector(`#coachList [data-mid="${m.id}"] [data-qi="${i}"] .lqsq`); if(r) r.focus(); }, 30);
    if(e.target.closest('[data-qopen]')){ const was = it.open; m.items.forEach(x => { x.open = false; x.swap = false; }); it.open = !was; if(it.open && !it.st){ it.swap = true; focusQ(); } logQRedraw(m); return; }
    if(e.target.closest('[data-qswap]')){ it.swap = true; logQRedraw(m); focusQ(); return; }
    const pk = e.target.closest('[data-qpick]'); if(pk){ const [src, info] = (it.sres || [])[+pk.dataset.qpick] || []; if(!info) return;
      const g = it.st ? lwCalc(it.st).g : +it.grams || 0;
      it.st = logQState(info, g > 0 ? { qty: g, unit: 'g' } : {}); it.src = src; it.swap = false; it.sq = ''; it.swapped = true; it.doubt = false; it.touched = true; it.assumed = ''; logQRedraw(m); return; }
    const st = it.st; if(!st) return;
    const dd = e.target.closest('[data-ldd]'); if(dd){ lddToggle(row, dd); return; }
    const lu = e.target.closest('[data-lu]'); if(lu){ const j = +lu.dataset.lu, g = (+st.n || 0) * st.units[st.u].size, sz = st.units[j].size;
      st.u = j; st.n = st.units[j].k === 'g' ? r1((g || 100) / sz) : Math.max(.5, Math.round((g || sz) / sz * 2) / 2);
      row.querySelector('.lan').value = fmt(st.n); row.querySelector('.ldm').classList.add('hide'); logQUpd(m, row, it); return; }
    const ck = e.target.closest('[data-lck]'); if(ck){ st.ck = +ck.dataset.lck; row.querySelectorAll('[data-lck]').forEach(b => b.classList.toggle('on', b === ck)); logQUpd(m, row, it); }
  });
  list.addEventListener('keydown', e => { if(e.key !== 'Enter' || !e.target.matches('[data-qname]') || e.isComposing) return; e.preventDefault(); const m = msgOf(e.target); if(m && m.state !== 'logged') logQNameOk(m); });
  list.addEventListener('input', e => {
    const m = msgOf(e.target), row = e.target.closest('[data-qi]');
    if(m && e.target.matches('[data-qname]')){ m.mname = e.target.value; logQKeep(m); return; }
    if(m && m.meal){ mealInput(e, m); return; }
    if(!m || !row) return; const it = m.items[+row.dataset.qi]; if(!it) return;
    if(e.target.matches('[data-qsq]')){ it.sq = e.target.value; row.querySelector('.lqsres').innerHTML = logQSwapRes(it); logQKeep(m); return; }
    if(e.target.classList.contains('lan') && it.st){ it.st.n = e.target.value; logQUpd(m, row, it); }
  });
}

// ---------- 0.7.2 month calendar: tap the date on Today's Food, tap a day to jump to it ----------
let logCalM = null;   // the month on show, 'YYYY-MM'
// Coach chat spec (1 Dec 2026): the same calendar picks a coach chat. mode = { day (on show), live (today's chat), has: Set of days with a chat,
// sec: 'food' | 'gym' (the dot colour), pick(day) }: dots on days with a chat, every other day dimmed and not tappable; Today goes back to the live chat.
let logCalMode = null;
function logCalOpen(mode){ logCalMode = mode && mode.pick ? mode : null; logCalM = (logCalMode ? logCalMode.day : curDay).slice(0, 7); logCalDraw(); open('ovCal'); }
function logCalShift(n){ const [y, m] = logCalM.split('-').map(Number), d = new Date(y, m - 1 + n, 1); logCalM = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; logCalDraw(); }
function logCalDraw(){
  const [y, m] = logCalM.split('-').map(Number), loc = lang === 'el' ? 'el-GR' : 'en-GB', first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), lead = (first.getDay() + 6) % 7, today = todayKey();
  const ttl = first.toLocaleDateString(loc, { month: 'long', year: 'numeric' }); $('calT').textContent = ttl.charAt(0).toUpperCase() + ttl.slice(1);
  $('calWk').innerHTML = [...Array(7)].map((_, i) => `<span>${new Date(2024, 0, 1 + i).toLocaleDateString(loc, { weekday: 'narrow' })}</span>`).join('');   // 1 Jan 2024 was a Monday
  const cm = logCalMode; $('ovCal').classList.toggle('cmode', !!cm);
  const wkDays = new Set(cm ? [] : sessions.map(x => x.date)); let h = '<span></span>'.repeat(lead);
  if(cm){ const on = cm.day;
    for(let d = 1; d <= n; d++){ const k = `${logCalM}-${String(d).padStart(2, '0')}`, ok = cm.has.has(k), cls = [k === today ? 'today' : '', k === on ? 'on' : '', ok ? 'has' : 'off'].join(' ');
      h += `<button type="button" class="calday ${cls}" data-cald="${k}"${ok ? '' : ' disabled'} aria-label="${new Date(k + 'T12:00:00').toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })}"${k === on ? ' aria-current="date"' : ''}>${d}</button>`; }
    $('calDays').innerHTML = h; $('calNow').classList.toggle('hide', on === cm.live); return; }
  for(let d = 1; d <= n; d++){ const k = `${logCalM}-${String(d).padStart(2, '0')}`, cls = [k === today ? 'today' : '', k === curDay ? 'on' : '', (dayLog[k] || []).length ? 'has' : '', wkDays.has(k) ? 'wk' : ''].join(' ');
    h += `<button type="button" class="calday ${cls}" data-cald="${k}" aria-label="${new Date(k + 'T12:00:00').toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })}"${k === curDay ? ' aria-current="date"' : ''}>${d}${wkDays.has(k) ? `<span class="calwkic">${svgIcon('workouts', 11, 2)}</span>` : ''}</button>`; }
  $('calDays').innerHTML = h;
  $('calNow').classList.toggle('hide', curDay === today && logCalM === today.slice(0, 7));
}
// tap a day: Food and Workout both there → ask; only one → open it; neither → Food Log
function logCalTap(k){
  if(logCalMode){ const m = logCalMode; if(!m.has.has(k)) return; close('ovCal'); m.pick(k); return; }   // a coach chat day
  const wk = sessions.filter(x => x.date === k), food = (dayLog[k] || []).length > 0;
  if(wk.length && food){ calPickDay = k; $('calPickT').textContent = new Date(k + 'T12:00:00').toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'long' }); close('ovCal'); open('ovCalPick'); }
  else if(wk.length) logCalSession(k);
  else logCalGo(k);
}
let calPickDay = '';
function logCalSession(k){
  const loc = lang === 'el' ? 'el-GR' : 'en-GB';
  $('dsTitle').textContent = new Date(k + 'T12:00:00').toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'long' });
  $('dsBody').innerHTML = sessions.filter(x => x.date === k).map(ses => `<h3 class="dsname">${esc(ses.name || t('gymAny'))}</h3>
    <div class="statgrid"><div><b>${ses.mins || 0}</b><small>${t('smDur')}</small></div><div><b>${(ses.vol || 0).toLocaleString()}</b><small>${t('smVol')}</small></div>
      <div><b>${ses.exercises.reduce((a, x) => a + x.sets.filter(st => st.done && isMainSet(st)).length, 0)}</b><small>${t('smSets')}</small></div><div><b>≈${ses.kcal || 0}</b><small>${t('smKcal')}</small></div></div>
    <h3>${t('calExercises')}</h3>` + ses.exercises.map(x => { const card = isCardio(x.exId), sets = x.sets.filter(st => st.done);
      return `<div class="dsex"><b>${esc(exName(x.exId))}</b>${sets.length ? sets.map((st, i) => `<div class="dsset"><span>${t('setLbl')} ${i + 1}${st.side ? ' · ' + st.side : ''}${st.type === 'W' ? ' · W' : st.drop ? ' · D' : ''}</span><span>${card ? `${esc(st.r)} ${t('minLbl')}${+st.w ? ' · ' + esc(st.w) + ' ' + t('kmLbl') : ''}` : `${esc(st.w)} ${t('kgLbl')} × ${esc(st.r)} ${t('repsLbl')}`}</span></div>`).join('') : `<small class="hint">${t('calNoSets')}</small>`}</div>`; }).join('')).join('');
  close('ovCal'); open('ovDaySes');
}
function logCalGo(k){ curDay = k; close('ovCal'); renderToday(); }
function logCalWire(){
  $('dLabel').addEventListener('click', logCalOpen);
  if(typeof ResizeObserver !== 'undefined') new ResizeObserver(fitDay).observe($('dLabel'));   // page shown, phone turned
  $('calPrev').addEventListener('click', () => logCalShift(-1));
  $('calNext').addEventListener('click', () => logCalShift(1));
  $('calDays').addEventListener('click', e => { const b = e.target.closest('[data-cald]'); if(b) logCalTap(b.dataset.cald); });
  $('calPickFood').addEventListener('click', () => { close('ovCalPick'); logCalGo(calPickDay); });
  $('calPickWk').addEventListener('click', () => { close('ovCalPick'); logCalSession(calPickDay); });
  $('calNow').addEventListener('click', () => { if(logCalMode){ const m = logCalMode; close('ovCal'); m.pick(m.live); return; } logCalGo(todayKey()); });
}

// ---------- 0.7.3 Log Food: the X on an added chip removes that entry (with Undo) ----------
function logChipRm(id){
  const j = LW.added.findIndex(x => x.id === id); if(j < 0) return;
  LW.added.splice(j, 1); if(LW.edit === id){ LW.edit = null; LW.draft = null; lwEditBox(); } lwChips(); drawLog();   // the food's tick in the list goes with it   // a draft: nothing was saved, so nothing to undo
}

// ---------- Log Food sheet wiring (0.7.4.3: the pill beside Log Food is now the Food Coach pill, js/coach.js) ----------
function logFabWire(){
  $('ovLog').querySelector('.lwback').addEventListener('click', () => { const n = LW.added.length; if(n) toast(t('lwDiscarded', { n }), undefined, undefined, 'empty'); goBack(); });
  $('lwDone').addEventListener('click', lwDone);
  $('lAdded').addEventListener('click', e => { const x = e.target.closest('[data-chiprm]'); if(x){ e.stopPropagation(); logChipRm(x.dataset.chiprm); return; }
    const b = e.target.closest('[data-chipedit]'); if(b){ e.stopPropagation(); lwEditOpen(b.dataset.chipedit); } });
}
