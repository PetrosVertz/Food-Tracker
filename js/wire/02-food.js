// Wiring that runs at start-up, in order: state, event listeners, first render.
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

window.addEventListener('hashchange', route);

$('backBtn').addEventListener('click', () => goBack());

$('backBtn2').addEventListener('click', () => goBack());


// 0.8: the Food Library home is a bento grid (renderFoodHub in food.js). A tile opens its page; the controls inside it do their own thing.
// the arc under a tap on the ring: by angle round the centre, so a tap a little off the thin arc (or in the middle) still counts
function fhSegAt(ring, x, y){ const segs = [...ring.querySelectorAll('[data-seg]')]; if(!segs.length) return null; const r = ring.getBoundingClientRect();
  const a = ((Math.atan2(x - (r.left + r.width / 2), -(y - (r.top + r.height / 2))) / (2 * Math.PI)) + 1) % 1;
  const dist = s => a >= +s.dataset.a0 && a < +s.dataset.a1 ? 0 : Math.min(...[s.dataset.a0, s.dataset.a1].map(v => { const d = Math.abs(a - v); return Math.min(d, 1 - d); }));
  return segs.sort((p, q) => dist(p) - dist(q))[0].dataset.seg; }
const FH_DO = { food: () => { pendingBarcode = null; openForm({}, null, 'new'); }, meal: () => newQuickMeal(), supp: () => openSuppLib(), prof: () => go('knows') };
$('fHub').addEventListener('click', e => { const hit = s => e.target.closest(s); let x;
  if(x = hit('#fhFoods .fring:not(.e)')){ const r = x.getBoundingClientRect(), mid = !e.detail || Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * .3, ks = [null, ...[...x.querySelectorAll('[data-seg]')].map(a => a.dataset.seg)];
    const k = mid ? ks[(ks.indexOf(FHT.mac) + 1) % ks.length] : fhSegAt(x, e.clientX, e.clientY); FHT.mac = !mid && k === FHT.mac ? null : k; Phone.haptic(); fhFoodsTile(); return; }   // the ring never opens the Foods page: an arc = the best foods for that macro (again = back), the middle goes round them
  if(x = hit('[data-fhfood]')){ fhLogFood(x.dataset.fhfood); return; }
  if(x = hit('[data-fhmeal]')){ fhMealTap(x.dataset.fhmeal); return; }
  if(x = hit('[data-fhgo]')){ Phone.haptic(); fhMealGo(+x.dataset.fhgo); return; }
  if(x = hit('[data-fhsupp]')){ suppTick(x.dataset.fhsupp); return; }
  if(x = hit('[data-fhtime]')){ const g = SGRP.filter(k => supps.some(s => suppGroup(s) === k)).indexOf(x.dataset.fhtime); go('supps'); setTimeout(() => { const h = document.querySelectorAll('#sList .sgh')[g]; if(h) h.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }); }, 350); return; }
  if(x = hit('[data-fhstat]')){ FHT.flip = FHT.flip === x.dataset.fhstat ? null : x.dataset.fhstat; Phone.haptic(); fhProfTile(); return; }
  if(x = hit('[data-fhdo]')){ FH_DO[x.dataset.fhdo](); return; }
  const b = e.target.closest('[data-fsec]'); if(!b) return;
  if(b.classList.contains('off')){ Phone.haptic(); toast(t('invOffT'), undefined, undefined, 'fridge'); return; } go(b.dataset.fsec); });
$('fHub').addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-fsec]')){ e.preventDefault(); e.target.click(); } });
// the Meals plates swipe sideways through the shared drag helper: 1:1 with the finger, a flick or a third of the way turns to the next one
{ let w = 1, tr = null; dragger($('fhMeals'), { axis: 'x', slop: 8, item: e => e.target.closest('.fhdeck') && (FHT.meals || []).length > 1 ? $('fhMeals').querySelector('.fhtrack') : null,
    start: s => { tr = s.it; w = tr.offsetWidth || 1; tr._drag = true; tr.style.transition = 'none'; },
    move: s => { const n = FHT.meals.length, dx = (FHT.i === 0 && s.dx > 0) || (FHT.i === n - 1 && s.dx < 0) ? rubber(s.dx, 60) : s.dx; tr.style.transform = `translate3d(${(-FHT.i * w + dx).toFixed(1)}px,0,0)`; },
    end: (s, ok) => { tr._drag = false; void tr.offsetWidth; tr.style.transition = ''; const d = ok && (Math.abs(s.dx) > w / 3 || Math.abs(s.vx) > .35 && Math.sign(s.vx) === Math.sign(s.dx)) ? -Math.sign(s.dx) : 0, i = FHT.i + d;
      if(d && i >= 0 && i < FHT.meals.length){ FHT.i = i; Phone.haptic(); } fhMealsTile(); } }); }
const FOOD_CAR = pillCarousel($('fTabs'), {
  items: [{ key: 'foods', label: () => t('tabStore') }, { key: 'mymeals', label: () => t('tabMyMeals') }, { key: 'meals', label: () => t('tabMeals') }, { key: 'supps', label: () => t('tabSupps') },
    { key: 'knows', label: () => t('tabKnows') },   // Coaches 3.0 B4: What Your Coach Thinks Of You (a quiet page, never pushed)
    { key: 'fridge', label: () => t('tFridge'), off: () => !kitchenOn() }, { key: 'groc', label: () => t('tGroc'), off: () => !kitchenOn() }].filter(x => libShown(x.key)),   // Petros: Inventory + Groceries; hidden ones left out (config.js LIB_HIDDEN)
  onPick: key => { if(location.hash.slice(1) === key) return; navKeepScroll = false; history.replaceState(null, '', '#' + key); route(); },
  page: { area: $('pgFoods'), views: () => ['storeView', 'myMealsView', 'mealsView', 'foodSupps', 'knowsView', 'fridgeView', 'pgGroc'].map($).filter(el => !el.classList.contains('hide')),
    // Petros: the section a swipe brings in is shown while the finger moves (ui.js swipePages)
    viewsFor: key => ({ foods: ['storeView'], mymeals: ['myMealsView'], meals: ['mealsView'], supps: ['foodSupps'], knows: ['knowsView'], fridge: ['fridgeView'], groc: ['pgGroc'] }[key] || []).map($),
    prep: key => { if(key === 'fridge') renderFridge(); else if(key === 'groc') renderGroc(); else if(key === 'knows') (typeof ProfileUI !== 'undefined' ? ProfileUI : CoachThinks).render(); else if(key === 'meals') renderRecipeTiles(true); } }
});

// the floating button does the main thing of each page; the second one (Food Track, Fridge) is next to it
$('fab').addEventListener('click', () => { const a = $('fab').dataset.action;
  if(a === 'supps') openSuppLib(); else if(a === 'mymeals') newQuickMeal(); else if(a === 'today') openLogSearch(); else if(a === 'fridge') open('ovShop');
  else if(a === 'gym') $('gStart').click(); else if(a === 'gymlib') openTplNew();
  else { pendingBarcode = null; openForm({}, null, 'new'); } });   // Food Track: ＋ Add Food = type it in
// Refinements #4 (change 22A): Recipes shows its three options stacked: Suggest a Recipe and Quick Recipe (the Food Coach chef face
// on the left, no AI badge), then My Own Recipe. They replace the Cook a Meal button and its choice window.
document.querySelectorAll('.recFace').forEach(f => { f.innerHTML = AI.robot('chef', 34); });
$('fab2').addEventListener('click', () => { if($('fab').dataset.action === 'fridge'){ shopCamera(); return; } pendingBarcode = null; startScan(); });


$('search').addEventListener('input', render);

$('catChips').addEventListener('click', e => { const b = e.target.closest('.fchip'); if(!b) return; ui.cat = b.dataset.c; saveUI(); render(); });

$('sortBtn').addEventListener('click', () => { ui.sort = ui.sort === 'recent' ? 'az' : 'recent'; saveUI(); render(); });

$('list').addEventListener('click', e => { const card = e.target.closest('.card'); if(!card) return; const f = foods.find(x => x.id === card.dataset.id); if(f) openForm(f, null, 'edit'); });

document.querySelectorAll('#fState button').forEach(b => b.addEventListener('click', () => { F.stateTouched = true; setState(b.dataset.v); }));

document.querySelectorAll('#fUnit button').forEach(b => b.addEventListener('click', () => { F.unitTouched = true; setUnit(b.dataset.v); }));

document.querySelectorAll('#fPieces button').forEach(b => b.addEventListener('click', () => { F.piecesTouched = true; F.pieceSkipped = false; setPieces(b.dataset.v); }));

document.querySelectorAll('#fDisplay button').forEach(b => b.addEventListener('click', () => setDisplay(b.dataset.v)));

$('fPiece').addEventListener('input', () => { $('fCount').value = ''; pieceHint(); updatePreview(); });

$('fCount').addEventListener('input', () => {
  const n = num('fCount');
  if(n > 0 && F.usual) $('fPiece').value = r1(F.usual / n);
  else if(n > 0){ $('pieceHint').textContent = t('addPackFirst'); return; }
  pieceHint(); updatePreview();
});

$('typeBtn').addEventListener('click', () => {
  mountPicker($('typePicker'), F.cat ? { cat:F.cat, sub:F.sub, pc:F.pc, gid:F.gid } : null, v => { F.typeTouched = true; setType(v.cat, v.sub, false, v.pc); close('ovType'); });
  open('ovType');
});

$('noBrandBtn').addEventListener('click', () => { setNoBrand(!F.noBrand); if(!F.noBrand) $('fBrand').focus(); });

$('fName').addEventListener('input', () => {
  F.gid = null;
  if(F.editingId) return;
  const v = $('fName').value;
  if(!F.stateTouched) setState(guessState(v));
  if(!F.typeTouched){ const g = guessType(v); if(g) setType(g.cat, g.sub, true); }
  if(!F.piecesTouched && F.cat) setPieces(guessPieces(F.cat, F.sub, v));
});

$('packAdd').addEventListener('click', addPack);

$('packIn').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); addPack(); } });

$('packList').addEventListener('click', e => {
  const s = e.target.closest('[data-star]'), r = e.target.closest('[data-rm]');
  if(s){ F.usual = Number(s.dataset.star); drawPacks(); }
  if(r){ const v = Number(r.dataset.rm); F.packs = F.packs.filter(p => p !== v); if(F.usual === v) F.usual = F.packs[0] ?? null; drawPacks(); }
});

['fKcal','fP','fC','fF'].forEach(id => $(id).addEventListener('input', checkKcal));

$('saveBtn').addEventListener('click', trySave);

$('delBtn').addEventListener('click', () => {
  const i = foods.findIndex(x => x.id === F.editingId); if(i === -1) return;
  const [gone] = foods.splice(i, 1); saveFoods(); close('ovForm'); renderAll();
  toast(t('deleted', { n: foodName(gone) }), t('undo'), () => { foods.splice(i, 0, gone); saveFoods(); renderAll(); }, 'delete');
});

$('dupBtn').addEventListener('click', () => {
  const f = foods.find(x => x.id === F.editingId); if(!f) return;
  close('ovForm');
  setTimeout(() => { openForm({ ...f, id:null, barcode:null, createdAt:null, updatedAt:null, source:'manual' }, null, 'new');
    $('formSub').textContent = t('copyOf'); F.typeTouched = F.stateTouched = F.unitTouched = F.piecesTouched = true; }, 60);
});

$('optManual').addEventListener('click', () => { close('ovAdd'); const code = pendingBarcode; pendingBarcode = null; openForm({ barcode: code }, null, 'new'); });

$('optScan').addEventListener('click', () => { close('ovAdd'); startScan(); });

$('scanManual').addEventListener('click', () => { close('ovScan'); openForm({}, null, 'new'); });

$('scanLabel').addEventListener('click', () => { close('ovScan'); pendingBarcode = null; status($('addStatus'), ''); open('ovAdd'); $('optPhoto').click(); });

$('scanCancel').addEventListener('click', () => close('ovScan'));

$('torchBtn').addEventListener('click', async () => {
  const tr = stream && stream.getVideoTracks()[0]; if(!tr) return;
  try{ torchOn = !torchOn; await tr.applyConstraints({ advanced:[{ torch: torchOn }] }); $('torchBtn').classList.toggle('on', torchOn); }catch(e){ toast(t('lightNA'), undefined, undefined, 'flash-off'); }
});

$('scanPhotoBtn').addEventListener('click', () => { $('barcodePhoto').value = ''; $('barcodePhoto').click(); });

$('barcodePhoto').addEventListener('change', async e => {
  const file = e.target.files[0]; if(!file) return;
  status($('scanStatus'), t('readingPhoto'));
  try{
    const det = await Phone.barcodeReader(); const bmp = await createImageBitmap(file);
    const hit = (await det.detect(bmp)).map(r => r.rawValue).find(c => validGTIN(c));
    if(hit && scanCtx === 'fridge' && SHOP.scan){ status($('scanStatus'), ''); shopAddCode(hit); return; }
    if(hit){ stopScan(); lookup(hit); } else status($('scanStatus'), t('noCodeInPhoto'), true);
  }catch(err){ status($('scanStatus'), t('photoFail'), true); }
});

$('lookupBtn').addEventListener('click', async () => {
  const c = $('manualCode').value.replace(/\D/g,'');
  if(!c){ toast(t('typeCodeFirst'), undefined, undefined, 'barcode'); $('manualCode').focus(); return; }
  if(c.length < 8){ toast(t('codeShort'), undefined, undefined, 'barcode'); return; }
  if(!validGTIN(c) && !(await ask(t('codeInvalid')))) return;
  if(scanCtx === 'fridge' && SHOP.scan){ $('manualCode').value = ''; shopAddCode(c); return; }   // typed codes join the list too
  stopScan(); lookup(c);
});

$('manualCode').addEventListener('keydown', e => { if(e.key === 'Enter') $('lookupBtn').click(); });

$('optPhoto').addEventListener('click', () => {
  if(!AI.hasKey()){ status($('addStatus'), t('needKey'), true); return; }
  $('photoInput').value = ''; $('photoInput').click();
});

$('photoInput').addEventListener('change', async e => {
  const file = e.target.files[0]; if(!file) return;
  AI.wait($('addStatus'), t('readingLabel'));
  const onTry = (i, n) => AI.wait($('addStatus'), t('readingLabel') + (i > 1 ? ' ' + t('tryingModel', { i, n }) : ''));
  try{
    const img = await shrink(file);
    const d = await gemini(`You read food nutrition labels (often Greek). Return ONLY JSON:
{"brand":string|null,"name":string|null,"kcal":number|null,"protein":number|null,"carbs":number|null,"fat":number|null,"fiber":number|null,"sugar":number|null,"satFat":number|null,"salt":number|null,"potassium":number|null,"servingLabel":string|null,"quantityLabel":string|null,"unit":"g"|"ml","packSize":number|null,"state":"uncooked"|"cooked"|"ready"}
Rules: values from the per 100 g / 100 ml column, never per serving. kcal not kJ. carbs = total carbohydrate (Υδατάνθρακες), sugar = "εκ των οποίων σάκχαρα". If only per-serving values exist, convert to per 100 using the serving size. Copy the exact printed serving text into servingLabel, including any count, and the printed net quantity into quantityLabel, including multipacks. Use null if absent. potassium in mg per 100 g if listed. Use the unit on the nutrition table. Keep per 100 g and per 100 ml distinct. packSize = net quantity of the whole pack in g or ml. state "uncooked" for dry rice/pasta/oats/raw meat, else "ready". null for anything unreadable.`, img, onTry);
    photoPortions(d);
    if(d.unit === 'g' || d.unit === 'ml') d.unitFromLabel = true; else delete d.unit;
    if(pendingBarcode) d.barcode = pendingBarcode;
    d.source = 'label photo'; pendingBarcode = null;
    close('ovAdd'); openForm(d, t('theLabelPhoto'), 'new');
  }catch(err){ status($('addStatus'), t('labelFail', { e: err.message }), true); }
});

const macroLine = f => `${stTag(f.state)}${Math.round(f.kcal ?? 0)} kcal · P ${fmt(f.protein)} · C ${fmt(f.carbs)} · F ${fmt(f.fat)} / 100 ${f.unit || 'g'}`;

$('iSearch').addEventListener('input', () => {
  status($('iStatus'), ''); drawIngResults();
  clearTimeout(ING.timer);
  const text = $('iSearch').value.trim();
  const local = searchLocal(text);
  if(text.length >= 3 && local.mine.length + local.std.length < 2) ING.timer = setTimeout(() => runOnline(text), 700);
});

$('iResults').addEventListener('click', e => {
  if(e.target.closest('#iOnline')){ runOnline($('iSearch').value.trim()); return; }
  const b = e.target.closest('.sitem'); if(!b) return;
  const i = Number(b.dataset.i), k = b.dataset.k, saveIt = ING.force || $('iSaveMy').checked;
  if(k === 'm') return pickIng(foods_ref(lastLocal.mine[i]));
  if(k === 's'){ const g = lastLocal.std[i]; return pickIng(saveIt ? foods_ref(saveGeneric(g)) : gen_ref(g)); }
  if(k === 'o'){
    const d = ING.online[i];
    if(saveIt){ close('ovIng'); openForm(d, 'Open Food Facts', 'new', { onSaved: f => { ING.cb && ING.cb(foods_ref(f)); } }); return; }
    return pickIng(off_ref(d));
  }
});

const foods_ref = f => ({ type:'my', id:f.id, name:foodName(f), unit:f.unit, icon:iconOf(f), per:{ kcal:f.kcal, protein:f.protein, carbs:f.carbs, fat:f.fat, fiber:f.fiber, salt:f.salt, potassium:f.potassium } });

const gen_ref = g => ({ type:'gen', id:g.gid, name:L(g), unit:g.unit, icon:subOf(g.cat,g.sub).icon, per:{ kcal:g.kcal, protein:g.protein, carbs:g.carbs, fat:g.fat, fiber:g.fiber, salt:g.salt, potassium:g.potassium } });

const off_ref = d => ({ type:'off', id:d.barcode, name:d.name, unit:d.unit || 'g', icon:'', per:{ kcal:d.kcal ?? Math.round(d.protein*4 + d.carbs*4 + d.fat*9), protein:d.protein, carbs:d.carbs, fat:d.fat, fiber:d.fiber, salt:d.salt, potassium:d.potassium } });

const newRow = () => ({ key: uid(), ref: null, grams: null, wanted: '' });

$('recipeShow').addEventListener('click', e => { if(e.target.closest('#dropRecipe')){ D.recipe = null; drawRecipeBox(); } });

$('iRows').addEventListener('click', e => {
  const row = e.target.closest('.irow'); if(!row) return;
  const r = D.rows.find(x => x.key === row.dataset.key);
  if(e.target.closest('[data-rm]')){ D.rows = D.rows.filter(x => x !== r); if(!D.rows.length) D.rows.push(newRow()); drawRows(); return; }
  if(e.target.closest('[data-pick]')) openIngSearch(r.wanted || '', ref => { r.ref = ref; drawRows(); const inp = document.querySelector(`.irow[data-key="${r.key}"] [data-g]`); if(inp && !r.grams) inp.focus(); });
});

$('iRows').addEventListener('input', e => {
  if(!e.target.matches('[data-g]')) return;
  const r = D.rows.find(x => x.key === e.target.closest('.irow').dataset.key);
  const v = e.target.value.trim().replace(',', '.'); r.grams = v === '' ? null : Number(v); calcMeal();
});

$('addIng').addEventListener('click', () => {
  const r = newRow(); D.rows.push(r); drawRows();
  openIngSearch('', ref => { r.ref = ref; drawRows(); const inp = document.querySelector(`.irow[data-key="${r.key}"] [data-g]`); if(inp) inp.focus(); });
});

['cPotFull','cPotEmpty','cCooked'].forEach(id => $(id).addEventListener('input', () => { if(id !== 'cCooked'){ const w = num('cPotFull') - (num('cPotEmpty') || 0); if(num('cPotFull') && num('cPotEmpty') !== null) $('cCooked').value = w > 0 ? r1(w) : ''; } calcMeal(); }));

$('cSave').addEventListener('click', async () => {
  const name = $('cName').value.trim();
  if(!name){ toast(t('needMealName'), undefined, undefined, 'edit'); $('cName').focus(); return; }
  const rows = D.rows.filter(r => r.ref || r.grams);
  if(!rows.length){ toast(t('needIng'), undefined, undefined, 'add'); return; }
  if(rows.some(r => !r.ref)){ toast(t('unsetIng'), undefined, undefined, 'choose'); return; }
  if(rows.some(r => !(r.grams > 0))){ toast(t('needGrams'), undefined, undefined, 'amount'); return; }
  if(num('cPotFull') && num('cPotEmpty') !== null && num('cPotFull') <= num('cPotEmpty')){ toast(t('potNegative'), undefined, undefined, 'warning'); return; }
  const tot = mealTotals(rows), w = num('cCooked');
  // 0.6.1: no cooked weight = worked out from the ingredients, no question
  const cooked = !D.quick && w > 0 ? w : tot.raw, m = 100 / cooked, now = new Date().toISOString();
  const rec = { name, ingredients: rows.map(({ key, wanted, ...r }) => r), rawWeight: tot.raw, cookedWeight: cooked, cookedEstimated: D.quick || !(w > 0), ...(D.quick ? { quick: true } : {}),
    kcal: Math.round(tot.kcal*m), protein: r1(tot.protein*m), carbs: r1(tot.carbs*m), fat: r1(tot.fat*m), fiber: r1(tot.fib*m), salt: Math.round(tot.na*m/400*100)/100, potassium: Math.round(tot.k*m),
    total: { kcal: Math.round(tot.kcal), protein: r1(tot.protein), carbs: r1(tot.carbs), fat: r1(tot.fat) },
    recipe: D.recipe, updatedAt: now };
  if(D.id){ const i = meals.findIndex(x => x.id === D.id);
    meals[i] = { ...meals[i], ...rec, cookedAt: D.mode === 'again' ? now : meals[i].cookedAt, timesCooked: D.mode === 'again' ? (meals[i].timesCooked || 1) + 1 : (meals[i].timesCooked || 1) }; }
  else meals.push({ id: uid(), createdAt: now, cookedAt: now, timesCooked: 1, ...rec });
  if(!saveMeals()) return;
  const extra = afterCook(D.id || meals[meals.length - 1].id, rows, cooked);
  close('ovCook'); go(D.quick ? 'mymeals' : 'meals'); renderAll(); toast(t('mealSaved', { n: name }) + extra, undefined, undefined, 'recipe');
});

$('cDelete').addEventListener('click', async () => {
  const i = meals.findIndex(x => x.id === D.id); if(i === -1) return;
  if(!(await ask(t('deleteMeal', { n: meals[i].name })))) return;
  const [gone] = meals.splice(i, 1); saveMeals(); close('ovCook'); renderAll();
  toast(t('deleted', { n: gone.name }), t('undo'), () => { meals.splice(i, 0, gone); saveMeals(); renderAll(); }, 'delete');
});

$('suggestBtn').addEventListener('click', async () => {
  if(recCtl){ recCtl.abort(); return; }   // second tap = cancel
  const name = $('cName').value.trim();
  if(!name){ toast(t('suggestNeedName'), undefined, undefined, 'edit'); $('cName').focus(); return; }
  if(!AI.hasKey()){ $('suggestHint').textContent = t('needKey'); $('suggestHint').classList.add('warn'); return; }
  $('suggestHint').classList.remove('warn'); $('suggestHint').textContent = t('suggestHint');
  const btn = $('suggestBtn'); btn.innerHTML = AI.dots(t('thinking')); recCtl = new AbortController(); const ctl = recCtl;
  const onTry = (i, n) => { if(recCtl === ctl) btn.textContent = t('cancelRec', { i, n }); };
  try{
    const have = foods.slice(0, 80).map(f => foodName(f)).join('; ');
    const r = await Supervisor.ask('fridge', `${AI.voice('fridge')}Here you write a practical home-cooked recipe for someone who lifts weights and tracks macros.
Dish: "${name}". Write ALL text in ${lang === 'el' ? 'Greek' : 'English'}.
Return ONLY JSON: {"title":string,"servings":number,"minutes":number,"ingredients":[{"name":string,"name_en":string,"grams":number,"note":string|null}],"steps":[string]}
Rules: amounts in grams for the whole batch (liquids: 1 ml = 1 g), weighed raw as they go in (dry pasta and rice, raw meat). Include cooking oil explicitly. 3–10 ingredients, 4–10 short clear steps. name_en is a plain generic English food name (e.g. "chicken breast", "olive oil", "onion", "beef mince").
Foods the user already has (prefer them when they fit): ${have || 'none listed'}${AI.dietRules()}${AI.knows('food', 'fridge')}`, null, { onTry, signal: ctl.signal, robot: 'chef', mood: 'cook' });   // Athlete OS: Fridge AI (recipe for a dish); the Food Coach cooks it (owner 2026-12-15)
    const v = Recipes.validate(r); if(!v.ok) throw new Error(t('rpBad'));
    if(typeof AthleteGuard !== 'undefined'){ const gd = AthleteGuard.recipe(v.recipe); if(gd.strict) throw Object.assign(new Error(t('guardRecipe', { n: gd.block.join(', ') })), { guard: true }); }   // Engines 1.0 fix 2: the prompt has the allergies, the answer is checked too
    showRecipe(v.recipe, 'ai', true);
  }catch(err){ if(!err.cancelled){ $('suggestHint').textContent = t('recipeFail', { e: err.message }); $('suggestHint').classList.add('warn'); } }
  finally{ recCtl = null; btn.textContent = t('suggestRecipe'); }
});

// ---------- Patch 40: the recipe sheet (preset tile or AI suggestion) ----------
let RV = null;   // { r, n, src: 'preset' | 'ai', cook: opened from the Cook form, savedId }
const rvFmt = g => fmtSize(g, 'g');
function showRecipe(r, src, cook){
  RV = { r, n: r.servings || 1, src, cook: !!cook, savedId: null }; pendingRecipe = r; drawRecipeSheet(); open('ovRecipe'); }
function drawRecipeSheet(){
  const { r, n, cook } = RV, nu = Recipes.nutrition(r, n), k = n / (r.servings || 1), step = (d, ic, lbl) => `<button type="button" data-rvn="${d}" aria-label="${esc(t(lbl))}" ${(d < 0 && n <= 1) || (d > 0 && n >= 12) ? 'disabled' : ''}>${svgIcon(ic, 18, 2.6)}</button>`;
  const nut = nu.complete ? `<div class="rvnut">${t('rpNutFull')}</div>` : `<div class="rvnut est">${nu.missing.length === nu.rows.length ? t('rpNutNone') : t('rpNutEst', { m: esc(nu.missing.join(', ')) })}</div>`, gd = typeof AthleteGuard !== 'undefined' ? AthleteGuard.recipe(r).note : '';
  $('rBody').innerHTML = `<div class="recipe"><b>${esc(r.title)}</b>
    <div class="rmeta">${[RV.src === 'ai' ? t('rpAi') : t('rpPreset'), r.minutes ? t('minutes', { n: r.minutes }) : ''].filter(Boolean).join(' · ')}</div></div>
    ${cook ? '' : `<div class="rvstep"><span class="rvl">${t('rpServings')}</span>${step(-1, 'minus', 'rpMore')}<output aria-live="polite">${n}</output>${step(1, 'plus', 'rpLess')}</div>`}
    ${nu.kcal || nu.protein ? `<div class="macroline"><span class="m kc"><b>${nu.kcal}</b> kcal</span><span class="m p">P <b>${fmt(nu.protein)}</b></span><span class="m c">C <b>${fmt(nu.carbs)}</b></span><span class="m f">F <b>${fmt(nu.fat)}</b></span> <small class="rmeta">${nu.complete ? '' : '≈ '}${t('rpPerServing')}</small></div>` : ''}${nut}
    ${gd ? `<div class="fpwarn">${svgIcon('warn', 16, 2.2)}<span>${esc(gd)}</span></div>` : ''}
    <div class="recipe"><div class="sgroup">${t('ingredients')}</div><ul>${r.ingredients.map(i => `<li>${esc(i.name)} — ${rvFmt(Math.round(i.grams * k * 10) / 10)}${i.note ? ` (${esc(i.note)})` : ''}</li>`).join('')}</ul>
    <div class="sgroup">${t('steps')}</div><ol>${r.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>`;
  $('rvx').classList.toggle('hide', cook); $('rShop').classList.toggle('hide', !kitchenOn()); $('rLog').classList.toggle('hide', !nu.complete);
  $('rYes').textContent = t(cook ? 'useRecipe' : 'rpSave');
}
$('rBody').addEventListener('click', e => { const b = e.target.closest('[data-rvn]'); if(!b || !RV) return; RV.n = Math.min(12, Math.max(1, RV.n + (+b.dataset.rvn))); Phone.haptic(); drawRecipeSheet(); });
// Save as an ordinary Recipes record. A recipe with an ingredient the food list can't find goes to the Cook form instead, so the person picks it (nothing is guessed or dropped).
function saveRecipeNow(){
  if(RV.savedId) return meals.find(x => x.id === RV.savedId) || null;
  const rec = Recipes.toMeal(RV.r, RV.n, RV.src); if(!rec) return null;
  meals.push(rec); if(!saveMeals()){ meals.pop(); return null; } RV.savedId = rec.id; return rec; }
function openRecipeInCook(){
  const r = { ...RV.r, servings: RV.n, ingredients: RV.r.ingredients.map(i => ({ ...i, grams: Math.round(i.grams * RV.n / (RV.r.servings || 1) * 10) / 10 })) };
  close('ovRecipe'); openCook(null, 'new'); $('cName').value = r.title; applyRecipe(r, false); toast(t('rpSaveFix'), undefined, undefined, 'choose'); }
$('rShop').addEventListener('click', () => { if(!RV) return; const o = Recipes.shop(RV.r, RV.n); renderAll(); Phone.haptic(); toast(t('rpShopDone', { a: o.added, s: o.skipped }), undefined, undefined, 'basket'); });
$('rLog').addEventListener('click', async () => {
  if(!RV) return; const nu = Recipes.nutrition(RV.r, RV.n); if(!nu.complete) return;
  if(!(await ask(t('rpLogQ', { n: RV.r.title, k: nu.kcal })))) return;
  const m = saveRecipeNow(); if(!m) return; logServing(m); close('ovRecipe'); renderAll(); });
function logServing(m){
  const g = Recipes.servingGrams(m); if(!(g > 0)) return; const d = todayKey();
  const e = logEntry(d, { name: m.name, icon: mealIcon(m), unit: 'g', per: m, meal: m, piece: null }, g); planRollover(); Phone.haptic(); renderAll();
  toast(t('rpLogged', { n: m.name }), t('undo'), () => { const i = (dayLog[d] || []).findIndex(z => z.id === e.id); if(i > -1){ dayLog[d].splice(i, 1); if(!dayLog[d].length) delete dayLog[d]; saveLog(); renderAll(); } }, 'meal');
}
$('mdLog').addEventListener('click', async () => { const m = meals.find(x => x.id === openMealId); if(!m) return; const g = Recipes.servingGrams(m);
  if(!(await ask(t('rpLogQ', { n: m.name, k: Math.round(m.kcal * g / 100) })))) return; close('ovMeal'); logServing(m); });
// Preset tiles
let rpKey = '', rpHtml = '';
// Worked out only while the Recipes section is on screen (or about to slide in: force). Each tile's calories need a food search per ingredient
// over the whole built-in list (~50 searches over 6,300 foods): at start-up that was ~4 s on a slow phone, for a section that is usually not open.
// route() redraws the section (renderMeals) when it opens, so the tiles are there the moment it shows.
function renderRecipeTiles(force){
  const box = $('rpGrid'); if(!box) return; if(!force && $('mealsView').classList.contains('hide')) return; const key = lang + '|' + foods.length;
  if(key !== rpKey){ rpKey = key; rpHtml = Recipes.presets().map(r => { const nu = Recipes.nutrition(r, r.servings);
    return `<button class="rptile" type="button" data-rp="${r.id}"><b>${esc(r.title)}</b><small>${t('minutes', { n: r.minutes })} · ${t('serves', { n: r.servings })}</small>${nu.kcal ? `<span class="rpk">${nu.complete ? '' : '≈ '}${nu.kcal} kcal · P ${fmt(nu.protein)}</span>` : ''}</button>`; }).join(''); }
  box.innerHTML = rpHtml; }
$('rpGrid').addEventListener('click', e => { const b = e.target.closest('[data-rp]'); if(!b) return; Phone.haptic(); const r = Recipes.presets().find(x => x.id === b.dataset.rp); if(r) showRecipe(r, 'preset', false); });

$('rNo').addEventListener('click', () => { pendingRecipe = null; RV = null; close('ovRecipe'); });

$('rYes').addEventListener('click', () => {
  if(RV && !RV.cook){   // Recipes tab: explicit save (nothing is saved or logged by itself)
    const m = saveRecipeNow(); if(!m){ openRecipeInCook(); return; }
    close('ovRecipe'); go('meals'); renderAll(); toast(t('rpSaved', { n: m.name }), undefined, undefined, 'recipe'); return; }
  if(pendingRecipe){ const r = pendingRecipe; if(!$('ovCook').classList.contains('open')){ openCook(null, 'new'); if(r.title) $('cName').value = r.title; }
    applyRecipe(r, false); pendingRecipe = null; }
  close('ovRecipe'); if(D && D.recipe && (D.recipe.servings || 1) <= 1) $('cLeft').checked = false; });   // one-plate recipes: no leftovers by default

const nk = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/ς/g,'σ');

const R_AMT = new RegExp(`${R_NUM}\\s*(${R_UNITS.map(u => u[0]).join('|')})(?![a-zα-ω])\\.?`);

$('ownBtn').addEventListener('click', () => { OWN = null; $('ownText').value = ''; $('ownOut').innerHTML = ''; $('ownUse').disabled = true; open('ovOwn'); setTimeout(() => $('ownText').focus(), 120); });

$('ownRead').addEventListener('click', readOwn);

$('ownUse').addEventListener('click', () => { if(!OWN) readOwn(); if(OWN && (OWN.ingredients.length || OWN.steps.length)){ applyRecipe(OWN, true); close('ovOwn'); } });

$('mSearch').addEventListener('input', renderMeals);

// Meals tab
$('qmSearch').addEventListener('input', renderQuickMeals);
function newQuickMeal(){ openCook(null, 'new', true); setTimeout(() => $('cName').focus(), 150); }   // Create a Meal: the floating pill on the Meals page and the Database tile
// Every Database page (owner, 24 Dec 2026: every page with a pill): scrolling down sinks the bottom pills and the Shopping dock into the bar, like My Food Log and
// Workouts (body.pillsunk); back at the top they return. Never while typing in the Shopping dock.
{ const pg = $('pgFoods'); let last = 0;
  pg.addEventListener('scroll', () => { const y = pg.scrollTop, was = last; last = y; if($('shopDock').contains(document.activeElement)) return;
    if(y > 1 && y > was + 1) document.body.classList.add('pillsunk'); else if(y <= 2 && !navSinkHold()) document.body.classList.remove('pillsunk'); }, { passive: true });
  addEventListener('hashchange', () => { document.body.classList.remove('pillsunk'); last = 0; }); }
$('qmList').addEventListener('click', e => { const lg = e.target.closest('[data-qlog]'); if(lg){ logQuickMeal(lg.dataset.qlog); return; } const c = e.target.closest('[data-qid]'); if(c) openMeal(c.dataset.qid); });
$('mdMove').addEventListener('click', () => moveMeal(openMealId));

$('mList').addEventListener('click', e => { const c = e.target.closest('[data-mid]'); if(c) openMeal(c.dataset.mid); });

$('mdPlate').addEventListener('input', () => {
  const m = meals.find(x => x.id === openMealId), g = num('mdPlate'), el = $('mdPlateRes');
  if(!m || !(g > 0)){ el.classList.remove('show'); return; }
  const x = g / 100; el.innerHTML = `${fmtSize(g, 'g')}: <b>${Math.round(m.kcal*x)} kcal</b> · P ${r1(m.protein*x)} · C ${r1(m.carbs*x)} · F ${r1(m.fat*x)}`; el.classList.add('show');
});

$('mdCookAgain').addEventListener('click', () => { const m = meals.find(x => x.id === openMealId); close('ovMeal'); if(m) setTimeout(() => openCook(m, 'again'), 60); });

$('mdEdit').addEventListener('click', () => { const m = meals.find(x => x.id === openMealId); close('ovMeal'); if(m) setTimeout(() => openCook(m, 'edit'), 60); });

// the quick picks come from the supplements catalogue (js/data/supplements.js, owner 17 Dec #3): typical label doses, always editable;
// ids never change (a saved supplement keeps its qid). need = what it asks of the day (water, with food, carbs / protein to pair, keep apart)
const QUICK = SUPP_DATA.map(([id, en, el, dose, unit, times, top, need]) => ({ id, en, el, dose, unit, times, icon: '', top: !!top, need: need || {} }));

const QBY = Object.fromEntries(QUICK.map(q => [q.id, q]));

const todayKey = () => new Date().toLocaleDateString('en-CA');

const suppName = s => (s.qid && QBY[s.qid] && s.name === QBY[s.qid].en) || (s.qid && QBY[s.qid] && s.name === QBY[s.qid].el) ? L(QBY[s.qid]) : s.name;

// Icon kit v2.0 (owner): the coloured pill art (img/icons/food/caps.svg, the Supplements food category icon) for every supplement
const suppPic = sz => `<img class="spic" src="${FOOD_ICON.caps}" width="${sz}" height="${sz}" alt="" aria-hidden="true" decoding="async">`;
const suppIcon = s => `<span class="sic">${suppPic(16)}</span>`;

const unitLabel = u => t('u_' + u);

// the Supplements page (owner 20 Dec 2026): tick = taken now (tick again = not taken, Undo in the toast); tap a row = the info window
$('sList').addEventListener('click', e => { const r = e.target.closest('.srow[data-sid]'); if(!r) return;
  if(e.target.closest('[data-stick]')) suppTick(r.dataset.sid); else openSuppInfo(r.dataset.sid); });
// Add Supplement = the Library: search, category chips, + = the Add window, a row = the info window, Add Your Own = the old form
$('slQ').addEventListener('input', drawSuppLib);
$('slCats').addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if(!b) return; SL.cat = b.dataset.sc; drawSuppCats(); drawSuppLib();
  const on = $('slCats').querySelector('.on'); if(on) on.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }); });
$('slList').addEventListener('click', e => { if(e.target.closest('[data-own]')){ openSupp(null); return; } const r = e.target.closest('[data-q]'); if(!r) return; const have = suppHave(r.dataset.q);
  if(e.target.closest('[data-sladd]') && !have) openSuppAdd(r.dataset.q, null); else if(have) openSuppInfo(have.id); else openSuppInfo(null, r.dataset.q); });
$('ovSuppInfo').addEventListener('click', suppInfoTap);
$('ovSuppInfo').addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-siedit]')){ e.preventDefault(); suppInfoTap(e); } });
$('ovSuppAdd').addEventListener('click', suppAddTap);
$('ovSuppAdd').addEventListener('change', suppAddTime);

$('supTimes').addEventListener('click', e => { const b = e.target.closest('[data-t2]'); if(!b) return; const v = b.dataset.t2;
  SU.times = SU.times.includes(v) ? SU.times.filter(x => x !== v) : [...SU.times, v]; drawSupTimes(); });

document.querySelectorAll('#supOften button').forEach(b => b.addEventListener('click', () => { SU.often = b.dataset.v; setSeg('#supOften', SU.often); }));

$('supQuickList').addEventListener('click', e => {
  const b = e.target.closest('[data-q]'); if(!b) return; const q = QBY[b.dataset.q];
  SU.qid = q.id; SU.icon = q.icon; SU.times = [...q.times];
  $('supName').value = L(q); $('supDose').value = q.dose; $('supUnit').value = q.unit; drawSupTimes();
  if(q.id === 'whey'){ const w = foods.find(f => f.sub === 'whey'); if(w) $('supFood').value = w.id; }
  $('supQuickList').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  drawSupNeed();
});

$('supName').addEventListener('input', () => { const n = norm($('supName').value); const q = QUICK.find(x => norm(x.en) === n || norm(x.el) === n); SU.qid = q ? q.id : null; SU.icon = q ? q.icon : null; drawSupNeed(); });
// a new supplement: the quick picks follow what is typed in Name (the whole catalogue is searchable; empty = the most used ones)
$('supName').addEventListener('input', () => { if(!$('supQuick').classList.contains('hide')) drawSupQuick($('supName').value); });

$('supSave').addEventListener('click', () => {
  const name = $('supName').value.trim(), dose = num('supDose');
  if(!name){ toast(t('supNeedName'), undefined, undefined, 'edit'); $('supName').focus(); return; }
  if(!(dose > 0)){ toast(t('supNeedDose'), undefined, undefined, 'capsule'); $('supDose').focus(); return; }
  if(!SU.times.length) SU.times = ['any']; SU.often = 'daily';   // name + dose only
  const now = new Date().toISOString();
  const rec = { name, qid: SU.qid, icon: SU.icon, dose, unit: $('supUnit').value, times: SLOTS.filter(x => SU.times.includes(x)), often: SU.often,
    usualTime: $('supTime').value || null, foodId: $('supFood').value || null, notes: $('supNotes').value.trim(), updatedAt: now };
  if(SU.id){ const i = supps.findIndex(x => x.id === SU.id); supps[i] = { ...supps[i], ...rec }; }
  else supps.push({ id: uid(), createdAt: now, ...rec });
  if(!saveSupps()) return;
  close('ovSupp'); renderAll(); toast(SU.id ? t('updated') : t('saved', { i: '' }).trim(), undefined, undefined, 'saved');
});

$('supDel').addEventListener('click', () => {
  const i = supps.findIndex(x => x.id === SU.id); if(i === -1) return;
  const [gone] = supps.splice(i, 1); saveSupps(); close('ovSupp'); renderAll();
  toast(t('deleted', { n: suppName(gone) }), t('undo'), () => { supps.splice(i, 0, gone); saveSupps(); renderAll(); }, 'delete');
});

// Food Track: folds per category
$('list').addEventListener('click', e => { const b = e.target.closest('[data-fcat]'); if(!b) return; FCAT.open = FCAT.open === b.dataset.fcat ? null : b.dataset.fcat; render();   // Patch 32: one category open at a time
  const nb = FCAT.open && document.querySelector('#list [data-fcat="' + FCAT.open + '"]'); if(nb) nb.scrollIntoView({ block: 'nearest' }); });
// Add food: the other ways hide behind "Can't scan?"
$('cantScanBtn').addEventListener('click', () => { const c = $('cantScan'), op = c.classList.toggle('hide'); $('cantScanBtn').classList.toggle('open', !op); if(!op) setTimeout(() => c.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60); });
// Add food: Advanced holds everything under the four macros
$('fAdvSw').addEventListener('change', () => $('fAdv').classList.toggle('hide', !$('fAdvSw').checked));

// scanner: a photo of the whole item (the AI recognises it and fills in typical values)
$('scanItemBtn').addEventListener('click', () => { if(!AI.hasKey()){ toast(t('needKeyFirst'), undefined, undefined, 'key'); return; } $('itemPhoto').value = ''; $('itemPhoto').click(); });
$('itemPhoto').addEventListener('change', async () => {
  const file = $('itemPhoto').files[0]; if(!file) return; const ctx = scanCtx;
  try{
    const img = await shrink(file);
    const d = await gemini(`This is a photo of a food or drink product (often from a Greek supermarket). Identify it from the packaging (brand, product name, flavour/variant). Read the nutrition table if visible. Return null for values you cannot read. Copy printed serving and net quantity text verbatim, including counts, into servingLabel and quantityLabel. Return ONLY JSON:
{"food":boolean,"brand":string|null,"name":string,"kcal":number|null,"protein":number|null,"carbs":number|null,"fat":number|null,"fiber":number|null,"sugar":number|null,"satFat":number|null,"salt":number|null,"unit":"g"|"ml","packSize":number|null,"servingLabel":string|null,"quantityLabel":string|null}
Values per 100 g / 100 ml, kcal not kJ, carbs = total carbohydrate. packSize = net weight of one pack in g or ml. food = false if it is not something people eat or drink (then only name is needed).`, img);
    if(d && d.food === false && d.name){ close('ovScan'); scanCtx = null;   // not food: it never goes in the fridge, but can be rescued from the skipped list
      if(ctx === 'fridge'){ (SHOP.skipped = SHOP.skipped || []).push({ name: d.name, l: { line: d.name, name_en: d.name, name_el: d.name, brand: d.brand, count: 1 } }); SHOP.scan = null; shopReview(); } else toast(t('notFoodToast', { n: d.name }), undefined, undefined, 'info');
      return; }
    if(!d || !d.name) throw new Error('not recognised');
    photoPortions(d); if(d.unit !== 'g' && d.unit !== 'ml') d.unit = 'g';
    if([d.kcal,d.protein,d.carbs,d.fat].some(v => !Number.isFinite(v) || v < 0)){
      close('ovScan'); d.source = 'item photo';
      if(ctx === 'fridge' && SHOP.scan){
        openForm(d, t('theItemPhoto'), 'new', { onSaved: f => {
          const x = shopItem({scans:1}); shopSetFood(x, f); SHOP.items.push(x); SHOP.scan = null; scanCtx = null; shopReview();
        } });
      } else openForm(d, t('theItemPhoto'), 'new');
      return;
    }
    if(ctx === 'fridge' && SHOP.scan){ const f = saveOnlineFood({ ...d, source: 'item photo' }), x = shopItem({ scans: 1 }); shopSetFood(x, f); SHOP.items.push(x);
      SHOP.scan = null; close('ovScan'); scanCtx = null; renderAll(); shopReview(); return; }   // the photographed item joins the review list
    close('ovScan'); scanCtx = null;
    if(ctx === 'log' || ctx === 'fridge'){ const f = saveOnlineFood({ ...d, source: 'item photo' }); renderAll(); if(ctx === 'log') openAmt({ mode: 'log', info: fInfo_(f) }); else openFridgeAdd(f); toast(t('scanSaved'), undefined, undefined, 'library'); return; }
    d.source = 'item photo'; openForm(d, t('theItemPhoto'), 'new');
  }catch(err){ if(!err.cancelled) toast(t('itemFail'), undefined, undefined, 'photo-error'); }
});

// 0.7.3 search boxes: the X clears the box (pointerdown keeps the keyboard up)
logfXInit();
document.addEventListener('pointerdown', e => { if(e.target.closest('.logfXb')) e.preventDefault(); });
document.addEventListener('click', logfXTap, true);
