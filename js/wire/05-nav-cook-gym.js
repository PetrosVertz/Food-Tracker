// Wiring that runs at start-up, in order: state, event listeners, first render.
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

const workKind = ty => ['legs','lower','glutes'].includes(ty) ? 'legs' : ty === 'full' ? 'full' : ty === 'cardio' ? 'cardio' : 'upper';

const typeLabel_ = ty => t(({ upper:'wUpper', lower:'wLower', full:'wFull', push:'wPush', pull:'wPull', legs:'wLegs', cardio:'wCardio', chest:'wChest', back:'wBack', shoulders:'wShoulders', arms:'wArms', core:'wCore', glutes:'wGlutes' })[ty] || 'wUpper');

GEN.forEach(g => { const x = EXTRA[g.gid]; if(x){ g.fiber = x[0]; g.salt = r1(x[1] * 2.5 / 1000 * 100) / 100; g.potassium = x[2]; } });

COOKED.forEach(([id, rawId, en, el, kcal, protein, carbs, fat, fib, na, k]) => {
  const raw = GENBY[rawId]; if(!raw) return;
  const g = { ...raw, gid: id, en, el, alias: raw.alias, state: 'cooked', kcal, protein, carbs, fat, fiber: fib, salt: r1(na * 2.5 / 1000 * 100) / 100, potassium: k };
  g.hay = norm(`${en} ${el} ${raw.alias} cooked μαγειρεμενο ${subOf(raw.cat, raw.sub).en} ${subOf(raw.cat, raw.sub).el}`);
  GEN.push(g); GENBY[id] = g; PAIR[rawId] = id; PAIR[id] = rawId;
});

if(GENBY.rice_white && GENBY.rice_cooked){ PAIR.rice_white = 'rice_cooked'; PAIR.rice_cooked = 'rice_white'; }

if(GENBY.pasta && GENBY.pasta_cooked){ PAIR.pasta = 'pasta_cooked'; PAIR.pasta_cooked = 'pasta'; }

// standard foods saved before this version get fibre, salt and potassium filled in
foods.forEach(f => { const g = f.gid && GENBY[f.gid]; if(!g) return; if(f.fiber == null && g.fiber != null) f.fiber = g.fiber; if(f.salt == null && g.salt != null) f.salt = g.salt; if(f.potassium == null && g.potassium != null) f.potassium = g.potassium; });

if(foods.some(f => f.gid && GENBY[f.gid])) saveFoods();

NUM.potassium = 'fK';

// ---------- macros incl. fibre, sodium, potassium ----------
const naOf = per => per.salt != null ? per.salt * 400 : 0;

// 0.5.9: fibre target is automatic, from calories and goal (no input box)
const fibTarget = tg => { const k = tg ? tg.k : 2500, cut = targets && targets.goal === 'cut'; return cut ? Math.max(32, Math.round(k / 1000 * 16)) : Math.max(25, Math.round(k / 1000 * 14)); };

$('dTotals').addEventListener('click', e => { if(e.target.closest('[data-elec]')){ ui.elecMg = !ui.elecMg; saveUI(); renderToday(); } });

$('cookSuggestBtn').addEventListener('click', () => { $('cName').value = ''; SG.time = null; openSuggest(); setSeg('#sgTime', ''); $('sgLeft').textContent = t('sgAdult'); setTimeout(() => $('sgIn').focus(), 150); });

$('cookOwnBtn').addEventListener('click', () => { openCook(null, 'new'); setTimeout(() => $('cName').focus(), 150); });

$('cookQuickBtn').addEventListener('click', () => { open('ovQRec'); setTimeout(() => $('foodsQrIn').focus(), 150); });
$('foodsQrGo').addEventListener('click', foodsQuickRecipe);

$('pasteBtn').addEventListener('click', () => $('ownBtn').click());

// raw / cooked switch on every ingredient that has both versions
const pairOf = ref => { if(!ref) return null; if(ref.type === 'gen') return PAIR[ref.id] || null; if(ref.type === 'my'){ const f = foods.find(x => x.id === ref.id); return f && f.gid ? PAIR[f.gid] || null : null; } return null; };

const refState = ref => { const g = ref.type === 'gen' ? GENBY[ref.id] : ref.type === 'my' ? (foods.find(x => x.id === ref.id) || {}) : {}; return g.state || 'ready'; };

$('iRows').addEventListener('click', e => {
  const b = e.target.closest('[data-rc]'); if(!b) return; e.stopPropagation();
  const r = D.rows.find(x => x.key === b.closest('.irow').dataset.key), pr = pairOf(r.ref); if(!pr) return;
  const mine = foods.find(f => f.gid === pr); r.ref = mine ? foods_ref(mine) : gen_ref(GENBY[pr]); drawRows();
}, true);

let SG = { sel: new Set() };

$('sgAdd').addEventListener('click', addSgChip);

$('sgIn').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); $('sgGo').click(); } });

$('sgChips').addEventListener('click', e => { const b = e.target.closest('[data-sg]'); if(!b) return; const v = b.dataset.sg; SG.sel.has(v) ? SG.sel.delete(v) : SG.sel.add(v); drawSgChips(); });

$('sgGo').addEventListener('click', async () => {
  if(sgCtl){ sgCtl.abort(); return; }
  const dish = $('sgIn').value.trim() || $('cName').value.trim();
  if(!SG.sel.size && !dish){ toast(t('sgPick'), undefined, undefined, 'choose'); return; }
  if(!AI.hasKey()){ toast(t('needKey'), undefined, undefined, 'key'); openSettings(); return; }
  const btn = $('sgGo'); sgCtl = new AbortController(); const ctl = sgCtl; btn.innerHTML = AI.dots(t('thinking'));
  const rm = remainingToday(), fr = liveItems().map(x => x.info.name).slice(0, 30).join(', ');
  try{
    const r = await Supervisor.ask('fridge', `${AI.voice('fridge')}Here you suggest a practical home-cooked plate for someone who lifts weights and tracks macros. Write ALL text in ${lang === 'el' ? 'Greek' : 'English'}.
${dish ? `Their instructions: "${dish}".` : 'Pick a fitting dish.'} They want: ${[...SG.sel].join(', ') || 'anything good'}.
${SG.time ? `Total cooking time: ${{ quick: '20 minutes or less', mid: '20 to 60 minutes', long: 'over 60 minutes is fine' }[SG.time]}.` : ''}
A serving is a normal adult portion of a main meal (roughly 600–800 kcal, high protein), whatever they have eaten today. Do not write calories or macros: the app works them out.
${kitchenOn() ? `In their fridge (use these when they fit): ${fr || 'unknown'}.\n` : ''}Return ONLY JSON: {"title":string,"servings":number,"minutes":number,"ingredients":[{"name":string,"name_en":string,"grams":number,"note":string|null}],"steps":[string]}
Rules: servings = the number of portions they ask for, else 1. Amounts in grams for the whole recipe, raw as they go in (dry pasta/rice, raw meat). Include cooking oil. No steps about weighing the cooked food. 3–10 ingredients, 4–10 short steps. name_en = plain generic English food name (e.g. "chicken breast", "olive oil").${AI.dietRules()}${AI.knows('food', 'fridge')}`, null, { onTry: (i, n) => { if(sgCtl === ctl) btn.textContent = t('cancelRec', { i, n }); }, signal: ctl.signal });   // Athlete OS: Fridge AI
    const v = Recipes.validate(r); if(!v.ok) throw new Error(t('rpBad'));   // Patch 40: a bad answer is never shown as a recipe or saved; the AI's own macro numbers are not used
    if(typeof AthleteGuard !== 'undefined'){ const gd = AthleteGuard.recipe(v.recipe); if(gd.strict) throw Object.assign(new Error(t('guardRecipe', { n: gd.block.join(', ') })), { guard: true }); }   // Engines 1.0 fix 2: the prompt has the allergies, the answer is checked too
    close('ovSuggest'); showRecipe(v.recipe, 'ai', false);
  }catch(err){ if(!err.cancelled) toast(err.message === t('rpBad') ? err.message : t('recipeFail', { e: err.message }), undefined, undefined, 'warning'); }
  finally{ sgCtl = null; btn.textContent = t('sgGo'); }
});

// ---------- navigation: 3 tabs, back + forward history, orange back on every sheet ----------
let NAV = [location.hash.slice(1)], NAVI = 0, navMode = false;

window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if(navMode){ navMode = false; return; } if(NAV[NAVI] === h) return; NAV = NAV.slice(0, NAVI + 1); NAV.push(h); NAVI = NAV.length - 1; });

const tabOf = h => h === 'profile' || h === 'settings' ? 'profile' : h === 'today' ? 'today' : h.startsWith('gym') ? 'gym' : 'food';   // Petros: Inventory (#fridge) and Groceries (#groc) are in the Food Library

document.querySelectorAll('.overlay .sheet').forEach(sh => { const ov = sh.parentElement.id; if(ov === 'ovLang' || ov === 'ovSession' || ov === 'ovAsk' || ov === 'ovPick' || ov === 'ovTpl' || sh.classList.contains('pop')) return;   // ovTpl draws its own back arrow in its header; pop-up redesign windows (.pop) draw theirs in popHead()
  const b = document.createElement('button'); b.className = 'sback'; b.type = 'button'; b.setAttribute('aria-label', t('back')); b.dataset.ta = 'back'; b.innerHTML = BACK_SVG; b.addEventListener('click', goBack); sh.prepend(b); });

$('gBento').addEventListener('click', e => {
  if(e.target.closest('[data-ghfirst]')){ Phone.haptic(); openTplNew(); return; }   // no workout saved yet: straight to Pre-Saved / Empty Workout
  const b = e.target.closest('[data-sec]'); if(b) go(b.dataset.sec); });
$('gBento').addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-sec]')){ e.preventDefault(); e.target.click(); } });

// 0.8: the streak bubble (top left of the main pages) opens the streak history
document.addEventListener('click', e => { if(e.target.closest('.stkbub')){ Phone.haptic(); openStreak(); } else if(e.target.closest('[data-stkrules]')){ Phone.haptic(); openStreakRules(); } });

$('gBackBtn').addEventListener('click', goBack);

const workFor = d => { const p = gymPlan[new Date(d + 'T12:00:00').getDay()]; return p && p.work ? p.work : null; };

$('gPlanV').addEventListener('click', e => { if(e.target.closest('#wpAdv')){ ui.wpAdv = !ui.wpAdv; saveUI(); renderGymPlan(); } });   // 0.7.2: a pill switch, not a checkbox
$('gPlanV').addEventListener('click', e => {
  const ws = e.target.closest('[data-wpset]'); if(ws){ const wd = +ws.closest('[data-wd]').dataset.wd, p = { ...(gymPlan[wd] || {}) };
    if(ws.dataset.wpset === 'rest') p.tpl = 'rest'; else { if(!p.tpl || p.tpl === 'rest') p.tpl = 'gym'; p.time = p.time || profile.gymTime || '18:00'; }
    gymPlan[wd] = p; saveG('plan'); renderAll(); return; }
  const row = e.target.closest('[data-wd]'); if(!row) return; const wd = +row.dataset.wd, p = gymPlan[wd] || {};
  if(e.target.closest('[data-wadd]')){ p.work = { from: '09:00', to: '17:00' }; gymPlan[wd] = p; saveG('plan'); renderGymPlan(); renderToday(); }
  if(e.target.closest('[data-wrm]')){ delete p.work; if(p.tpl) gymPlan[wd] = p; else delete gymPlan[wd]; saveG('plan'); renderGymPlan(); renderToday(); }
});

$('gPlanV').addEventListener('change', e => {
  const row = e.target.closest('[data-wd]'); if(!row || !(e.target.matches('[data-wfrom]') || e.target.matches('[data-wto]'))) return;
  const p = gymPlan[+row.dataset.wd]; if(!p || !p.work) return;
  if(e.target.matches('[data-wfrom]')) p.work.from = e.target.value; else p.work.to = e.target.value; saveG('plan'); renderToday();
  renderGymPlan();   // Refinements: the row may have been redrawn before this saved, so draw it again with the new work time
});
// Refinements: the time text follows the wheel while it turns (saving still happens on change, as before)
$('gPlanV').addEventListener('input', e => { const sp = e.target.matches('.wptime input') && e.target.closest('.wptime'); if(sp) sp.firstElementChild.textContent = wpTime(e.target.value); });

$('dBlocks').addEventListener('change', e => { if(e.target.id === 'dRemTime' && e.target.value){ setDay({ type: 'gym', time: e.target.value }); renderAll(); } });

$('dRec').addEventListener('click', e => { if(e.target.closest('[data-gorec]')) go('gym-rec'); }, true);

// clear out the old ready-made workouts if they were never used
if(!ui.seedClean053){
  const seedNames = new Set(['Upper','Legs','Full body','Cardio','Πάνω σώμα','Πόδια','Όλο το σώμα']);
  const used = new Set([...sessions.map(s => s.tplId), ...Object.values(gymPlan).map(p => p && p.tpl)].filter(Boolean));
  tpls = tpls.filter(x => !(seedNames.has(x.name) && !used.has(x.id))); saveG('tpl'); ui.seedClean053 = true; saveUI();
}

// Cardio is gone: saved presets lose their cardio exercises (a preset that was only cardio is removed and leaves the week plan); the cardio work type becomes Full Body.
// Workout history is never touched. Safe to run on every start.
{ let ch = false; const gone = [];
  tpls = tpls.map(tp => { const all = tp.exercises || [], ex = all.filter(e => !CARDIO_GONE.has(e.exId)); if(ex.length === all.length && tp.type !== 'cardio') return tp;
    ch = true; if(all.length && !ex.length) gone.push(tp.id); return { ...tp, exercises: ex, type: tp.type === 'cardio' ? 'full' : tp.type }; }).filter(tp => !gone.includes(tp.id));
  Object.keys(gymPlan).forEach(k => { const p = gymPlan[k]; if(!p) return; if(gone.includes(p.tpl)){ ch = true; p.tpl = null; if(!p.work) delete gymPlan[k]; } if(p && p.work === 'cardio'){ ch = true; p.work = 'full'; } });
  if(ch){ saveG('tpl'); saveG('plan'); } }

// Icon kit v2.0: coloured equipment art, one file per theme in img/icons/equip/{dark,light}/; applyTheme() swaps data-eqi images when the theme changes.
const EQ_FILES = new Set(['barbell','dumbbell','machine','cable','bodyweight','kettlebell','band']);
const eqSrc = (e, look) => 'img/icons/equip/' + (look === 'light' ? 'light' : 'dark') + '/' + e + '.svg';
const eqIcon = (e, s) => EQ_FILES.has(e) ? `<img class="eqi" data-eqi="${e}" src="${eqSrc(e, document.documentElement.getAttribute('data-theme'))}" width="${s || 16}" height="${s || 16}" alt="" aria-hidden="true" decoding="async">` : '';


[...GEN_MORE, ...GEN_067].forEach(([id, en, el, alias, cat, sub, unit, state, kcal, protein, carbs, fat, fib, na, k, pieces, piece]) => {
  if(GENBY[id]) return;
  const so = subOf(cat, sub) || {}; const g = { gid: id, en, el, alias, cat, sub, unit, state, kcal, protein, carbs, fat, fiber: fib, salt: r1(na * 2.5 / 1000 * 100) / 100, potassium: k,
    pieces: pieces || 'none', piece: piece || null, hay: norm(`${en} ${el} ${alias} ${so.en || ''} ${so.el || ''} ${(so.kw || []).join(' ')}`) };
  GEN.push(g); GENBY[id] = g;
});

for (const data of [...SR_FOODS, ...SURVEY_FOODS, ...LABEL_FOODS, ...SR_MORE_FOODS]) {
  const old = GENBY[data.gid];
  if (old) {
    Object.assign(old, data);
    continue;
  }
  const g = { pieces: 'none', piece: null, alias: '', ...data };
  if (!g.el) { g.el = g.en; g.elAuto = true; }   // no checked Greek name yet: the English name shows in Greek too (tools/foods/greek-names.js adds the checked ones)
  g.hay = norm([g.en, g.el, g.alias, g.barcode].filter(Boolean).join(' '));
  GEN.push(g);
  GENBY[g.gid] = g;
}
setTimeout(() => Search.warm(), 1500);   // start-up speed: the search word index is built while the phone is idle (js/search.js warm())
const LABEL_BY_CODE = Object.fromEntries(LABEL_FOODS.filter(g => g.barcode).map(g => [g.barcode, GENBY[g.gid]]));

const POPI = Object.fromEntries(POP.map((g, i) => [g, i]));

const popBonus = gid => gid in POPI ? 7 * (1 - POPI[gid] / POP.length) + 1 : 0;


// Suggest a meal: time available (tap again to clear)
document.querySelectorAll('#sgTime button').forEach(b => b.addEventListener('click', () => { SG.time = SG.time === b.dataset.v ? null : b.dataset.v; setSeg('#sgTime', SG.time || ''); }));
// My Own Recipe: the cooked weight is worked out from the ingredients; weighing it yourself is optional and folded away
$('cWeighLink').addEventListener('click', () => $('cWeighBox').classList.toggle('hide'));


