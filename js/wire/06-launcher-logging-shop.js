// Wiring that runs at start-up, in order: state, event listeners, first render.
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

// ---------- logging: your usuals first, last amounts remembered, one-tap re-log, barcode in the bar ----------
const fInfo_ = record => {
  const f = barcodePortionsForView(record);
  return { name: foodName(f), icon: iconOf(f) || '', unit: f.unit, per: f, food: f, piece: foodPieceSize(f), pw: f.pieces };
};

$('lSearch').addEventListener('input', () => { clearTimeout(LOGON.timer); const q = $('lSearch').value.trim(); if(LOGON.q !== q){ LOGON.q = ''; LOGON.res = []; LOGON.busy = false; }
  if(q.length >= 3) LOGON.timer = setTimeout(() => { if($('lSearch').value.trim() === q) runLogOnline(q, true); }, 800); });   // online results load as you type

$('lScanIn').addEventListener('click', () => { close('ovLog'); startScan('log'); });

// editing a log entry keeps fibre / sodium / potassium right too
$('amSave').addEventListener('click', () => {
  if(!AM || AM.mode !== 'editlog') return; const e = (dayLog[AM.date] || []).find(x => x.id === AM.entry.id); if(!e || !AM.info.food && !AM.info.meal) return;
  const m = macrosFor(AM.info.per, e.amt); Object.assign(e, m); saveLog();
});

// 0.8: a long press on the slim gym-day line also skips (the Skip button is hidden when the phone is too narrow for it)
{ let tm = 0, x0 = 0, y0 = 0; const stop = () => { clearTimeout(tm); tm = 0; };
  $('dBlocks').addEventListener('pointerdown', e => { stop(); const c = e.target.closest('[data-gdhold]'); if(!c || e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY;
    tm = setTimeout(() => { tm = 0; Phone.haptic(); skipGymDay(); }, 550); }, { passive: true });
  $('dBlocks').addEventListener('pointermove', e => { if(tm && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) stop(); }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(k => $('dBlocks').addEventListener(k, stop, { passive: true })); }
// Skip on the Gym Day card. Change #13: the streak counts workouts per week, not which days, so skipping needs no freeze;
// when today was the last chance to reach this week's goal, say so first (Skip anyway / Go to Gym).
async function skipGymDay(){
  const v = Streak.view();
  if(daysUntil(curDay) === 0 && v.kept > 0 && v.state === 'last' && !(await ask(t('stkSkipLast'), t('frzSkipBtn'), t('frzGoBtn')))){ gymStartToday(); return; }
  setDay({ type: 'rest', skipped: true }); renderAll(); toast(t('gymSkippedT'), undefined, undefined, 'rest');
}

$('dBlocks').addEventListener('click', e => {
  if(e.target.closest('[data-gymstart]') || e.target.closest('[data-gymresume]')) return gymStartToday();   // Start / Resume on the gym-day card
  if(e.target.closest('[data-streak]')){ Phone.haptic(); openStreak(); return; }
  if(e.target.closest('[data-skipday]')){ skipGymDay(); return; }   // skip: a warning first when today was the last chance for this week's goal
  if(e.target.closest('[data-unskip]')){ const pl = planFor(curDay) || {}; setDay({ type: 'gym', skipped: false, work: pl.work || 'upper', time: pl.time || profile.gymTime || '18:00' }); renderAll(); return; }
  if(e.target.closest('[data-rmx]')){ ui.remHide = curDay; saveUI(); renderTodayRec(); } if(e.target.closest('[data-gorec]')) go('gym-rec'); });

const WD1 = () => [1, 2, 3, 4, 5, 6, 0];

// First setup (js/ui.js drawSetup): every choice is a tap; General applies at once (language, theme, units, time) so they see it
$('suBody').addEventListener('click', e => {
  const on = (sel, v) => $('suBody').querySelectorAll(sel).forEach(b => { const y = b === v; b.classList.toggle('on', y); b.setAttribute('aria-pressed', String(y)); });
  const nv = e.target.closest('[data-sunav]'); if(nv){ Phone.haptic(); readSetup(); const k = nv.dataset.sunav;
    if(k === 'back') return suMove(-1);
    if(k === 'skip'){ suSkipPage(); return suMove(1); }
    if(SUP.step === 'you' && !(SUP.bw > 30)){ toast(t('suNeedW'), undefined, undefined, 'scale'); $('suBw').focus(); return; }
    SUP.skipped = SUP.skipped.filter(x => x !== SUP.step); return suMove(1); }
  const L2 = e.target.closest('[data-sulang]'); if(L2){ Phone.haptic(); readSetup(); setLang(L2.dataset.sulang); SUP.dir = ''; drawSetup(); return; }
  const th = e.target.closest('[data-suth]'); if(th){ Phone.haptic(); pickMode(th.dataset.suth); on('[data-suth]', th); return; }
  const un = e.target.closest('[data-suun]'); if(un){ Phone.haptic(); const imp = un.dataset.suun === 'imperial'; ui.units = { w: imp ? 'lb' : 'kg', h: imp ? 'ft' : 'cm', f: imp ? 'oz' : 'g' }; saveUI(); on('[data-suun]', un); renderAll(); return; }
  const tf = e.target.closest('[data-sutf]'); if(tf){ Phone.haptic(); if(tf.dataset.sutf === 'system') delete ui.timeFmt; else ui.timeFmt = tf.dataset.sutf; saveUI(); on('[data-sutf]', tf); renderAll(); return; }
  const bk = e.target.closest('[data-subk]'); if(bk){ Phone.haptic(); SUP.bk = !SUP.bk; bk.classList.toggle('on', SUP.bk); bk.setAttribute('aria-checked', String(SUP.bk)); return; }
  const sx = e.target.closest('[data-susex]'); if(sx){ Phone.haptic(); readSetup(); SUP.sex = sx.dataset.susex; on('[data-susex]', sx); $('suKcal').innerHTML = suKcalText(); return; }
  const g = e.target.closest('[data-sugoal]'); if(g){ Phone.haptic(); readSetup(); SUP.goal = g.dataset.sugoal; on('[data-sugoal]', g); $('suKcal').innerHTML = suKcalText(); return; }
  const gd = e.target.closest('[data-sugym]'); if(gd){ Phone.haptic(); const d = +gd.dataset.sugym; SUP.gym.has(d) ? SUP.gym.delete(d) : SUP.gym.add(d); gd.classList.toggle('on', SUP.gym.has(d)); gd.setAttribute('aria-pressed', String(SUP.gym.has(d)));
    const n = SUP.gym.size; $('suBody').querySelector('.su-count').textContent = n ? t(n === 1 ? 'su2Day1' : 'su2DaysN', { n }) : t('su2Day0'); return; }
  const td = e.target.closest('[data-sutod]'); if(td){ Phone.haptic(); SUP.tod = td.dataset.sutod; on('[data-sutod]', td); return; }
  const ex = e.target.closest('[data-suexp]'); if(ex){ Phone.haptic(); SUP.exp = ex.dataset.suexp; on('[data-suexp]', ex); return; }
  const all = e.target.closest('[data-suall]'); if(all){ Phone.haptic(); SUP.fp = { allergies: [], allergyText: '', avoid: [], avoidText: '' }; SUP.dir = ''; drawSetup(); return; }
  const fc = e.target.closest('.fpchips button'); if(fc){ fc.classList.toggle('on'); Phone.haptic(); readSetup(); const a = $('suBody').querySelector('[data-suall]'); if(a){ const f = SUP.fp || {}, none = !f.allergies.length && !f.avoid.length && !f.allergyText && !f.avoidText; a.classList.toggle('on', none); a.setAttribute('aria-pressed', String(none)); } return; }
});
// the calories line follows the weight / height as they type
$('suBody').addEventListener('input', e => { if(['suBw', 'suH', 'suAge'].includes(e.target.id) && $('suKcal')){ readSetup(); $('suKcal').innerHTML = suKcalText(); } });
$('suBody').addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.classList.contains('su-num')) e.target.blur(); });

// Food Preferences "Type It In" (setup, Settings › Food Preferences, Athlete Profile): the pill opens a field, Add (or Done on the keyboard) adds a chip
function fpAddFrom(el){ const box = el.closest('.fpadd'), root = box && box.parentElement; if(!root || !foodPrefsAdd(root, box.dataset.fpadd)) return; Phone.haptic();
  if(root.id === 'apFood') saveFoodPrefs(readFoodPrefs(root));
  const all = root.classList.contains('su-fp') && $('suBody').querySelector('[data-suall]'); if(all){ all.classList.remove('on'); all.setAttribute('aria-pressed', 'false'); } }
document.addEventListener('click', e => {
  const ty = e.target.closest('[data-fptype]'); if(ty){ const box = ty.closest('.fphd').nextElementSibling; box.classList.toggle('hide'); if(!box.classList.contains('hide')) box.querySelector('input').focus(); return; }
  const go = e.target.closest('[data-fpaddgo]'); if(go) fpAddFrom(go); });
document.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.closest('.fpadd')){ e.preventDefault(); fpAddFrom(e.target); } });

// ---------- fridge = stock only; shopping in by photo, receipt or barcode ----------

$('shopOpts').addEventListener('click', e => {
  const b = e.target.closest('[data-shop]'); if(!b) return; const k = b.dataset.shop;
  if(k === 'search'){ close('ovShop'); openFridgeChooser(); return; }
  if(k === 'scan'){ close('ovShop'); startScan('fridge'); return; }
  if(!AI.hasKey()){ toast(t('needKeyFirst'), undefined, undefined, 'key'); return; }
  $('shopFile').value = ''; $('shopFile').click();
});

// 0.7: receipts and grocery photos: the best model reads the lines at full sharpness, the app finds the foods (shop.js)
$('shopFile').addEventListener('change', () => { const file = $('shopFile').files[0]; if(!file) return; close('ovShop'); shopPhoto(file); });

// table photo: after a receipt (when unsure), from the scan menu, or from the review list
$('tableFile').addEventListener('change', () => { const file = $('tableFile').files[0]; if(!file) return; close('ovTable'); close('ovShop'); shopTable(file); });
$('tableTake').addEventListener('click', () => { if(!AI.hasKey()){ toast(t('needKeyFirst'), undefined, undefined, 'key'); return; } $('tableFile').value = ''; $('tableFile').click(); });
$('shopTableBtn').addEventListener('click', () => { if(!AI.hasKey()){ toast(t('needKeyFirst'), undefined, undefined, 'key'); return; } $('tableFile').value = ''; $('tableFile').click(); });

// the review list: tick, change the food, pack size, the count wheel, Add all
$('shopList').addEventListener('click', e => {
  const r = e.target.closest('[data-si]'); if(!r) return; const x = SHOP.items[+r.dataset.si]; if(!x) return;
  if(e.target.closest('[data-son]')){ if(!x.on && !x.foodId && !x.gid && !x.data) return shopPickFor(x); x.on = !x.on; shopRedrawRow(x); drawShopBtn(); return; }
  const wn = e.target.closest('[data-wn]'); if(wn){ const w = wn.closest('.wheel'); w.scrollTo({ top: (+wn.dataset.wn - 1) * WH, behavior: 'smooth' }); }
  if(!e.target.closest('.wheelw,.spack')) shopEdit(x);
});
function shopPickFor(x){ openIngSearch(x.name_en || x.name || '', ref => { if(ref.type === 'my'){ const f = foods.find(y => y.id === ref.id); if(f) shopSetFood(x, f); } else if(ref.type === 'gen'){ x.gid = ref.id; x.foodId = null; x.data = null; x.web = false; x.name = ref.name; }
  x.on = true; open('ovShopRev'); drawShop(); if(SHED === x) shopEdit(x); }, { force: true }); }
makeSwipeDelete($('shopList'), '.shoprow', c => { const x = SHOP.items[+c.dataset.si]; if(x) shopRemove(x); else drawShop(); }, { buttons: true });
$('shedName').addEventListener('input', () => { const x = SHED; x.name = $('shedName').value; if(x.data) x.data.name = x.name; });
$('shedSize').addEventListener('input', () => { SHED.size = +$('shedSize').value.replace(',', '.') || null; SHED.sizeFixed = true; });
$('shedFoodBtn').addEventListener('click', () => { const x = SHED; shopPickFor(x); });
$('shedTags').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; if(b.dataset.sfrz !== undefined) SHED.frozen = !SHED.frozen; else SHED.tag = b.dataset.stag; drawShedTags(); });
document.querySelectorAll('[data-shedn]').forEach(b => b.addEventListener('click', () => { SHED.count = Math.max(1, Math.min(30, SHED.count + +b.dataset.shedn)); SHED.userCount = true; $('shedCount').textContent = SHED.count; }));
$('shedDone').addEventListener('click', () => { close('ovShopEd'); const x = SHED; x.on = true; SHED = null; drawShop(); });
function drawShopBtn(){ const n = shopVisible().filter(({ x }) => x.on).length; $('shopAddBtn').textContent = n ? t('shopAddAll', { n }) : t('done'); }
$('shopList').addEventListener('input', e => { const r = e.target.closest('[data-si]'); if(!r) return; const x = SHOP.items[+r.dataset.si];
  if(e.target.matches('[data-ssize]')){ x.size = +e.target.value.replace(',', '.') || null; x.sizeFixed = true; } });
// the wheel: scroll snaps to a number; a light tick each time it passes one
$('shopList').addEventListener('scroll', e => { const w = e.target; if(!w.classList || !w.classList.contains('wheel')) return;
  const x = SHOP.items[+w.closest('[data-si]').dataset.si], n = Math.max(1, Math.min(30, Math.round(w.scrollTop / WH) + 1));
  if(n !== x.count){ x.count = n; x.userCount = true; Phone.vibrate(5); w.querySelectorAll('[data-wn]').forEach(d => d.classList.toggle('on', +d.dataset.wn === n)); } }, true);
new ResizeObserver(() => syncWheels()).observe($('shopList'));
$('shopAddBtn').addEventListener('click', shopAddAll);
$('shopDone').addEventListener('click', e => { if(e.target.closest('#shopUndoSure')){ takeBack(SHOP.sureIds || []); SHOP.items.forEach(x => { if(x.sure){ x.done = false; x.on = true; } }); SHOP.sureIds = []; renderAll(); drawShop(); } });

$('shopSkip').addEventListener('click', e => { const b = e.target.closest('[data-rescue]'); if(b) shopRescue(+b.dataset.rescue); });

// the scanner's "More items?" (after the first scan)
$('scanQMore').addEventListener('click', () => { if(!SHOP.scan) return; SHOP.scan.cont = true; SHOP.scan.ask = false; scanUI(); });
$('scanQClose').addEventListener('click', () => close('ovScan'));

// ✨ Check My Foods
$('checkFoodsBtn').addEventListener('click', checkFoods);
$('chkCancel').addEventListener('click', () => { if(CHK && CHK.running) CHK.ctl.abort(); else close('ovCheck'); });
$('chkList').addEventListener('click', e => { const r = e.target.closest('[data-ck]'); if(!r) return;
  if(e.target.closest('[data-cacc]')) checkDecide(+r.dataset.ck, true); else if(e.target.closest('[data-ckeep]')) checkDecide(+r.dataset.ck, false); });

$('gOther').addEventListener('click', () => { forcePick = true; $('gStart').click(); });

// ---------- gym: big, labelled − / + steppers instead of empty boxes ----------
const stepOf = (exId, k) => isCardio(exId) ? (k === 'w' ? .5 : k === 'cal' ? 10 : 1) : k === 'r' ? (isHold(exId) ? 5 : 1) : (kgStepOf(exId) !== 'auto' ? +kgStepOf(exId) : ({ dumbbell: 2, kettlebell: 4, bodyweight: 2.5, band: 1 }[exById(exId).e] || 2.5));   // Kg Step in Exercise Settings (Auto = this rule)

// − / + steppers: the first tap on an empty box starts from a sensible number (or takes the suggestion)
function stepSet(b){
  const x = exAt(b), row = b.closest('[data-s]'); if(!x || !row) return; const s = x.sets[+row.dataset.s], k = b.dataset.step, inp = row.querySelector(`[data-${k}]`);
  if(s[k] === undefined) s[k] = '';
  const old = s[k];
  const hasPh = inp.placeholder && !inp.dataset.zero && !isNaN(+inp.placeholder), st = stepOf(x.exId, k);
  if(s[k] === '' && !hasPh){ // nothing to go on yet: start from a sensible number instead of 0
    const e0 = exById(x.exId).e, start = k === 'r' ? (isCardio(x.exId) ? 20 : isHold(x.exId) ? 30 : (parseInt(String(x.reps || '').split('-')[0], 10) || 8)) : isCardio(x.exId) ? (k === 'cal' ? 100 : 1) : ({ barbell: 20, dumbbell: 10, machine: 20, cable: 10, kettlebell: 8, bodyweight: 0, band: 0 }[e0] ?? 10);
    s[k] = String(start); inp.value = s[k]; inp.size = inSize(inp.value, inp.placeholder); latEdited(x, +row.dataset.s, k, old); saveG('act'); return; }
  const cur = s[k] !== '' ? +s[k] : (hasPh ? +inp.placeholder : 0);
  let v = Math.max(0, r1(cur + st * +b.dataset.d)); if(s[k] === '' && hasPh && +b.dataset.d > 0 && cur === +inp.placeholder) v = cur; // first tap takes the suggestion
  s[k] = String(v); inp.value = s[k]; inp.size = inSize(inp.value, inp.placeholder); if(typeof fldFit === 'function') fldFit(inp.closest('.gymsbox')); latEdited(x, +row.dataset.s, k, old); saveG('act');
}

const bumpReps = (r, d) => { const parts = String(r).split('-').map(x => parseInt(x, 10)).filter(n => !isNaN(n)); if(!parts.length) return String(Math.max(1, 10 + d)); return parts.map(n => Math.max(1, n + d)).join('-'); };

$('tpTypeShow').addEventListener('click', e => { if(e.target.closest('#tpTypeChg')) $('tpType').classList.toggle('hide'); });

document.querySelectorAll('#tpType button').forEach(b => b.addEventListener('click', () => { $('tpType').classList.add('hide'); drawTpl(); }));

const FEDB_IMG = p => `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/${p}`;

const tokz = s => norm(s).replace(/[()/,]/g, ' ').split(' ').filter(Boolean).map(w => SYN[w] || w).join(' ').split(' ').filter(w => w.length > 1 && !['the', 'with', 'and', 'on', 'to', 'of', 'grip'].includes(w));

$('dmNext').addEventListener('click', () => { if(!DEMO.list || DEMO.list.length < 2) return; DEMO.i = (DEMO.i + 1) % DEMO.list.length; ui.demoPick = { ...(ui.demoPick || {}), [DEMO.exId]: DEMO.list[DEMO.i].id }; saveUI(); drawDemo(); });
$('dmWrong').addEventListener('click', () => { if(!DEMO.exId) return; Phone.haptic();
  ui.formWrong = { ...(ui.formWrong || {}), [DEMO.exId]: true }; if(ui.demoPick) delete ui.demoPick[DEMO.exId]; saveUI(); DEMO.list = []; DEMO.i = 0; drawDemo(); });
$('dmBody').addEventListener('click', e => { const b = e.target.closest('#dmPct'); if(!b) return; const on = !b.classList.contains('on');
  b.classList.toggle('on', on); b.setAttribute('aria-checked', on); ui.formPct = on; saveUI(); const g = $('fmLbl'); if(g) g.style.opacity = on ? 1 : 0; });

 let weights = Store.load('weights', {});

$('wiSave').addEventListener('click', () => { const w = r1(bwIn(num('wiIn'))); if(!(w > 30)) { $('wiIn').focus(); return; } weights[todayKey()] = w; Store.save('weights', weights);
  if(targets){ targets.bw = w; Store.save('targets', targets); } $('tgBw').value = w; drawWeigh(true); toast(t('wiSaved'), undefined, undefined, 'scale'); });



// ---------- cooking: just weigh the food; the pot method hides behind a link ----------
$('potOther').addEventListener('click', () => $('cPotFull').closest('.grid').classList.toggle('hide'));

// ---------- smooth sliders ----------


// new sheets get the back arrow and tap-outside-to-close, like the others
['ovSetup', 'ovQuick', 'ovShop', 'ovTable', 'ovShopRev', 'ovShopEd', 'ovDemo', 'ovCheck'].forEach(id => { const ov = $(id), sh = ov.querySelector('.sheet');
  if(id !== 'ovSetup' && !sh.classList.contains('pop') && !sh.querySelector('.sback')){ const b = document.createElement('button'); b.className = 'sback'; b.type = 'button'; b.setAttribute('aria-label', t('back')); b.dataset.ta = 'back'; b.innerHTML = BACK_SVG; b.addEventListener('click', goBack); sh.prepend(b); }
  if(id !== 'ovSetup') ov.addEventListener('click', e => { if(e.target === ov) close(id); }); });

$('qaSave').addEventListener('click', saveQuick);

 $('qaDel').addEventListener('click', delQuick);

$('suAgainBtn').addEventListener('click', () => { close('ovSettings'); openSetup(); });
// Dec 2026: Settings › About › Watch The Tour Again, and Settings › Your Data › Weekly Backup Reminder (on unless turned off)
$('tourAgainBtn').addEventListener('click', () => { close('ovSAbout'); setTimeout(() => Tour.start(), 280); });
$('bkRemOn').addEventListener('change', e => { if(e.target.checked) delete ui.bkRemindOff; else ui.bkRemindOff = true; saveUI(); });
document.addEventListener('click', e => { if(e.target.closest('[data-sp="ovSData"]')) $('bkRemOn').checked = !ui.bkRemindOff; }, true);

applyTabOrder(); history.replaceState(null, '', homeHash()); NAV = [homeHash().slice(1)]; NAVI = 0;   // the app opens on the first tab (Today's Food, or Gym Buddy for mainly-gym use)

// Setup: male / female
