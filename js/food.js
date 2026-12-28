// Food Track: food list, food form, barcode, ingredient search, cook a meal, meals. (functions only)
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

function portion(f){
  const pw = foodPieceSize(f);
  const pack = f.usualPack || null;
  let mode = f.display || 'auto';
  if(mode === 'auto') mode = pw ? 'piece' : (pack && pack <= SMALL_PACK ? 'pack' : '100');
  if(mode === 'piece' && !pw) mode = pack ? 'pack' : '100';
  if(mode === 'pack' && !pack) mode = '100';
  if(mode === 'piece') return { mode, amt: pw, label: t('perWLabel', { w: W(f.pieces) }), size: `${f.piece ? '' : '≈'}${fmtSize(pw, f.unit)}` };
  if(mode === 'pack') return { mode, amt: pack, label: t('perPackLabel'), size: fmtSize(pack, f.unit) };
  return { mode, amt: 100, label: t('per100Label', { u: f.unit }), size: '' };
}

function renderAll(){ render(); renderMeals(); renderQuickMeals(); renderSupps(); renderToday(); renderFridge(); renderGroc(); renderGym(); renderTodayRec(); drawStkBubs();
  const fab = $('fab'); if(fab.dataset.action === 'gym') { if(active) fab.textContent = t('resume', { m: Math.floor(sesMs() / 60000) }); else fab.innerHTML = fabBtn('play', t('startWk')); }
  if($('fHub').offsetParent) renderFoodHub();   // the Database tiles log and tick too: they follow every change while they show
  syncFab2(); Away.paint(); }

// the second floating button (0.6.9): the same pair on Food Tracker and Fridge — scan first (line scanner icon), then ＋ Add Food
function syncFab2(){ const a = $('fab').dataset.action, hid = $('fab').classList.contains('hide'), on = (a === 'store' || a === 'fridge') && !hid;
  $('fab2').classList.toggle('hide', !on); document.body.classList.toggle('twofab', on);
  const scan = l => `<span class="fabic">${svgIcon('scan', 18)}</span>${esc(l)}`;
  if(on && a === 'fridge'){ $('fab2').innerHTML = scan(t('scanReceipt')); $('fab').textContent = t('addFridgeFab'); } else $('fab2').innerHTML = scan(t('scanFoodFab'));
  if(on) requestAnimationFrame(() => document.documentElement.style.setProperty('--f2w', Math.ceil($('fab2').offsetWidth) + 'px')); }   // Patch 33: the Add pill fills what the Scan pill leaves

// 0.8 (24 Nov): the Food Library home is a bento grid. Six tiles, each a live preview of its own page (tap = that page).
// The Foods, Meals and Supplements tiles also log in one tap (through the diary's and the supplements' own functions); the rest only READ saved data.
// where most of a food's calories come from: protein ×4, carbs ×4, fat ×9 (null: no macros, e.g. water)
function foodClass(f){ const p = (+f.protein || 0) * 4, c = (+f.carbs || 0) * 4, fa = (+f.fat || 0) * 9;
  if(p + c + fa <= 0) return null; return p >= c && p >= fa ? 'p' : c >= fa ? 'c' : 'f'; }
// every macro a food is rich in, for the Foods ring: its main one, plus any other that gives at least a quarter of its calories
// (5 g protein + 80 g carbs = carbs only; 30 g protein + 70 g carbs = protein and carbs), so one food can count in two or three arcs
function foodRich(f){ const k = foodClass(f); if(!k) return []; const e = { p: (+f.protein || 0) * 4, c: (+f.carbs || 0) * 4, f: (+f.fat || 0) * 9 }, tot = e.p + e.c + e.f;
  return ['p', 'c', 'f'].filter(x => x === k || e[x] / tot >= .25); }
const fhMonth = () => todayKey().slice(0, 7);
// times each saved thing was logged this month: { refId: n } for one kind ('food' / 'meal')
function fhLogged(kind){ const m = fhMonth(), n = {};
  Object.keys(dayLog).forEach(d => { if(d.slice(0, 7) !== m) return; (dayLog[d] || []).forEach(e => { if(e.kind === kind && e.refId) n[e.refId] = (n[e.refId] || 0) + 1; }); });
  return n; }
const FH_CI = { bag: 'groceries', bowl: 'bowl', capsule: 'caps', user: 'lifter' };   // owner 20 Dec: Foods, Meals, Supplements get coloured icons; 21 Dec: Foods = a woven basket, Athlete Profile = the lifter; the rest keep line icons
const fhIco = k => `<span class="btic">${FH_CI[k] ? colorIcon(FH_CI[k], 22) : svgIcon(k, 18, 2)}</span>`;
const fhHead = (ic, key, right) => `<div class="bth">${fhIco(ic)}<b>${esc(t(key))}</b>${right ? `<span class="btr">${right}</span>` : ''}</div>`;
// a small progress ring (Recipes, Shopping List): a of b, coloured stroke on the inner track
function fhMiniRing(a, b, cls){ const R = 18, C = 2 * Math.PI * R, f = b ? Math.min(1, a / b) : 0;
  return `<span class="btring ${cls || ''}"><svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><circle cx="22" cy="22" r="${R}" class="trk"/>${f ? `<circle cx="22" cy="22" r="${R}" class="val" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 22 22)"/>` : ''}</svg><b>${a}/${b}</b></span>`; }
// how many saved foods are rich in each macro (the Foods ring)
function fhCls(){ const cls = { p: 0, c: 0, f: 0 }; foods.forEach(f => foodRich(f).forEach(k => cls[k]++)); return cls; }
// the macro ring: one arc per class (protein / carbs / fat); a tap on an arc (data-a0 / data-a1 = where it starts and ends, 0-1 clockwise from
// the top) turns the list beside it into the best foods for that macro; the middle goes round the macros (fhSegAt, wire/02)
function fhRing(cls){ const tot = cls.p + cls.c + cls.f, R = 50, C = 2 * Math.PI * R, gap = tot && [cls.p, cls.c, cls.f].filter(Boolean).length > 1 ? 17 : 0;
  let off = 0; const arcs = tot ? ['p', 'c', 'f'].filter(k => cls[k]).map(k => { const len = C * cls[k] / tot, d = Math.max(.5, len - gap);
    const a = `<circle cx="60" cy="60" r="${R}" class="seg s-${k}" data-seg="${k}" data-a0="${(off / C).toFixed(3)}" data-a1="${((off + len) / C).toFixed(3)}" stroke-dasharray="${d.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off - gap / 2).toFixed(1)}"/>`; off += len; return a; }).join('') : '';
  return `<button class="fring" type="button" aria-label="${esc(t('fhRingA', { p: cls.p, c: cls.c, f: cls.f }))}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${R}" class="trk"/><g transform="rotate(-90 60 60)">${arcs}</g></svg>
    <span class="fringt"><b class="btnum"></b><small></small></span></button>`; }
// Recipes: the saved recipe you can cook now with the most of its ingredients in My Fridge
function fhCookable(){ const ids = r => r && r.type === 'my' ? r.id : r && r.type === 'gen' ? ((foods.find(f => f.gid === r.id) || {}).id || null) : null;
  return meals.filter(m => !m.quick && (m.ingredients || []).some(i => i.ref)).map(m => { const ing = m.ingredients.filter(i => i.ref), miss = ing.filter(i => { const id = ids(i.ref); return !id || stockOf(id) <= 0; });
    return { m, have: ing.length - miss.length, of: ing.length, miss }; }).sort((a, b) => (b.have / b.of) - (a.have / a.of) || (b.m.timesCooked || 0) - (a.m.timesCooked || 0))[0] || null; }

// ---------- Database tiles (owner, 21-22 Dec 2026; mock-up "Database tiles"): Foods ring + tap to log, the Meals plate, Supplements through the day, Athlete Profile stats ----------
// Each tile is built once and then only painted (classes and texts), so a tick, a logged plate and the ring can move. The order of foods and meals is
// picked when the page opens and stays put while you tap (FHT.foods / FHT.meals); the numbers follow the diary.
const FHT = { mac: null, foods: null, meals: null, i: 0, flip: null, gold: null, hot: null };
const fhHd = (ic, key) => `<div class="bth"><button class="fhopen" type="button">${fhIco(ic)}<b>${esc(t(key))}</b></button><span class="btr"></span></div>`;   // the title is the button that opens the page (a tap anywhere free on the tile does too)
const fhText = (el, s) => { if(el && el.textContent !== s) el.textContent = s; };
// times each saved food / meal was logged in the last 30 days: { refId: n }
function fhLogged30(kind){ const n = {}, d0 = todayKey(); for(let i = 0; i < 30; i++) (dayLog[addDays(d0, -i)] || []).forEach(e => { if(e.kind === kind && e.refId) n[e.refId] = (n[e.refId] || 0) + 1; }); return n; }
const fhTop = (list, n) => list.filter(x => n[x.id]).sort((a, b) => n[b.id] - n[a.id] || String(a.id).localeCompare(String(b.id)));
// Foods: the four most eaten this month (early in a month: the last 30 days; nothing logged yet: the newest saved ones)
function fhFoodPick(){ const m = fhTop(foods, fhLogged('food')); if(m.length >= 4) return { k: 'month', ids: m.slice(0, 4).map(f => f.id) };
  const l = fhTop(foods, fhLogged30('food')); if(l.length) return l.length > m.length ? { k: '30', ids: l.slice(0, 4).map(f => f.id) } : { k: 'month', ids: m.map(f => f.id) };
  return { k: 'new', ids: foods.slice().sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).slice(0, 4).map(f => f.id) }; }
const FH_MK = { p: 'protein', c: 'carbs', f: 'fat' };
// what one tap logs: your last amount, else the portion on the label, one piece, a spoon of oil, a handful of nuts, or 100
function fhUsual(f){ const last = lastEntryOf(f.id); if(last && last.amt > 0) return last.amt; const info = fInfo_(f), u = defaultLabelUnit(info, lwUnits(info));
  return (u && u.size) || info.piece || (f.cat === 'oils' ? 10 : f.cat === 'nuts' ? 30 : 100); }
function fhFoodsTile(){ const el = $('fhFoods');
  if(!foods.length){ FHT.mac = null; setHTML(el, fhHd('bag', 'tabStore') + `<div class="fhbox fhfoods e">${fhRingE()}<div class="fhside"><p class="btempty">${esc(t('fhFoodsE'))}</p><button class="fhbtn acc" type="button" data-fhdo="food">${esc(t('fhAddFood'))}</button></div></div>`); return; }
  const cls = fhCls(); if(FHT.mac && !cls[FHT.mac]) FHT.mac = null; const k = FHT.mac;
  if(!FHT.foods || !FHT.foods.ids.some(id => foods.some(f => f.id === id))) FHT.foods = fhFoodPick();
  setHTML(el, fhHd('bag', 'tabStore') + `<div class="fhbox fhfoods">${fhRing(cls)}<div class="fhlist"></div></div>`);
  const ring = el.querySelector('.fring'); ring.className = 'fring' + (k ? ' k-' + k : '');
  ring.querySelectorAll('[data-seg]').forEach(a => a.classList.toggle('dim', !!k && a.dataset.seg !== k));
  fhText(ring.querySelector('.btnum'), String(k ? cls[k] : foods.length)); fhText(ring.querySelector('small'), t(k ? 'fhMac_' + k : 'fhSavedS'));
  const n = FHT.foods.k === 'month' ? fhLogged('food') : fhLogged30('food'), L = k ? foods.filter(f => foodRich(f).includes(k)).sort((a, b) => b[FH_MK[k]] - a[FH_MK[k]]).slice(0, 4) : FHT.foods.ids.map(id => foods.find(f => f.id === id)).filter(Boolean);
  fhText(el.querySelector('.btr'), t(k ? 'fhPer_' + k : 'fhList_' + FHT.foods.k)); const box = el.querySelector('.fhlist'); box.className = 'fhlist' + (k ? ' k-' + k : '') + (L.length < 3 ? ' one' : '');
  setHTML(box, L.map(f => { const info = fInfo_(f); return `<button class="fhf fhp" type="button" data-fhfood="${esc(f.id)}" aria-label="${esc(t('fhLogA', { n: foodName(f), a: fmtSize(fhUsual(f), info.unit) }))}">${foodIcon(f, 26)}<span><em>${esc(foodName(f))}</em><b>${k ? `${Math.round(+f[FH_MK[k]])} g` : FHT.foods.k === 'new' ? String(Math.round(+f.kcal || 0)) : (n[f.id] || 0) + '×'}</b></span></button>`; }).join(''));
  if(FHT.hot){ const h = [...box.querySelectorAll('[data-fhfood]')].find(b => b.dataset.fhfood === FHT.hot); FHT.hot = null; if(h){ h.classList.add('hot'); setTimeout(() => h.classList.remove('hot'), 700); } } }
const fhRingE = () => `<span class="fring e"><svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(-90 60 60)">${['p', 'c', 'f'].map((k, i) => `<circle cx="60" cy="60" r="50" class="seg s-${k}" stroke-dasharray="90 400" stroke-dashoffset="${-105 * i}"/>`).join('')}</g></svg></span>`;
function fhLogFood(id){ const f = foods.find(x => x.id === id); if(!f) return; const d = todayKey(), info = fInfo_(f), amt = fhUsual(f); logEntry(d, info, amt); const e = dayLog[d][dayLog[d].length - 1];
  FHT.hot = id; planRollover(); Phone.haptic(); renderAll();
  toast(`${t('mealLogged', { n: foodName(f) })} · ${fmtSize(amt, info.unit)}`, t('undo'), () => fhUnlog(d, e.id), 'food'); }
function fhUnlog(d, id){ const l = dayLog[d]; if(!l) return; const i = l.findIndex(e => e.id === id); if(i < 0) return; l.splice(i, 1); if(!l.length) delete dayLog[d]; saveLog(); renderAll(); }
// Meals: up to three saved meals (the ones you log most, then the newest), each on its plate: its foods' pictures, a rim split by where the calories come from
function fhMealIcons(m){ const seen = new Set(), out = []; (m.ingredients || []).slice().sort((a, b) => (+b.grams || 0) - (+a.grams || 0)).forEach(i => { const r = i.ref, f = r && (r.type === 'my' ? foods.find(x => x.id === r.id) : GENBY[r.id]); const h = f ? foodIcon(f, 44) : ''; if(h && !seen.has(h) && out.length < 3){ seen.add(h); out.push(h); } });
  return out.length ? out : [picIcon(FOOD_ICON.meal, 44)]; }
const fhMealToday = id => (dayLog[todayKey()] || []).filter(e => e.kind === 'meal' && e.refId === id);
function fhSlot(id){ const v = toMin(usualTimeOf(id, null)); return v == null ? '' : t('fhSl_' + (v < 660 ? 'b' : v < 990 ? 'l' : v < 1140 ? 's' : 'd')); }   // needs two logs to know when you eat it
function fhMealsTile(){ const el = $('fhMeals'), all = meals.filter(m => m.quick && m.cookedWeight > 0);
  if(!all.length){ setHTML(el, fhHd('bowl', 'tabMyMeals') + `<div class="fhbox fhe"><svg class="fhplate0" viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="45" class="pl"/><circle cx="55" cy="55" r="34" class="wl"/><circle cx="55" cy="55" r="51.5" class="rm"/></svg><p class="btempty">${esc(t('fhMealsE'))}</p><button class="fhbtn" type="button" data-fhdo="meal">${esc(t('fhMakeMeal'))}</button></div>`); return; }
  if(!FHT.meals || !FHT.meals.length || FHT.meals.some(id => !all.some(m => m.id === id)) || FHT.meals.length < Math.min(3, all.length)){ const n = fhLogged30('meal'), at = m => m.updatedAt || m.cookedAt || '';
    FHT.meals = all.slice().sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0) || String(at(b)).localeCompare(String(at(a)))).slice(0, 3).map(m => m.id); FHT.i = 0; }
  const L = FHT.meals.map(id => all.find(m => m.id === id)); FHT.i = Math.min(FHT.i, L.length - 1);
  setHTML(el, fhHd('bowl', 'tabMyMeals') + `<div class="fhbox fhmeals"><div class="fhdeck" data-noswipe><div class="fhtrack">${L.map(m => { const w = mealWhole(m), cal = [w.protein * 4, w.carbs * 4, w.fat * 9], sum = cal[0] + cal[1] + cal[2], C = 2 * Math.PI * 51.5, gap = cal.filter(Boolean).length > 1 ? 10 : 0; let o = 0;
      const arcs = sum > 0 ? cal.map((c, j) => { const len = C * c / sum, a = c ? `<circle cx="55" cy="55" r="51.5" class="s-${'pcf'[j]}" stroke-dasharray="${Math.max(.5, len - gap).toFixed(1)} 400" stroke-dashoffset="${(-(o + gap / 2)).toFixed(1)}"/>` : ''; o += len; return a; }).join('') : '', ic = fhMealIcons(m);
      return `<div class="fhslide"><button class="fhplate fhp" type="button" data-fhmeal="${esc(m.id)}"><svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="45" class="pl"/><circle cx="55" cy="55" r="34" class="wl"/><g transform="rotate(-90 55 55)" class="rim">${arcs}</g></svg>
        <span class="fhics n${ic.length}">${ic.map(h => `<i>${h}</i>`).join('')}</span><span class="fhck">${svgIcon('check', 44, 3)}</span><span class="fhplus"><i>${svgIcon('plus', 16, 3.2)}</i><i>${svgIcon('check', 16, 3.2)}</i></span></button>
        <b class="fhmn">${esc(m.name)}</b><span class="fhmk"><b></b><small></small></span></div>`; }).join('')}</div></div>
    ${L.length > 1 ? `<button class="fharr fhp" type="button" data-fhgo="-1" aria-label="${esc(t('fhPrevMeal'))}">${svgIcon('back', 16, 2.8)}</button><button class="fharr r fhp" type="button" data-fhgo="1" aria-label="${esc(t('fhNextMeal'))}">${svgIcon('back', 16, 2.8)}</button><span class="fhdots" aria-hidden="true">${L.map(() => '<i></i>').join('')}</span>` : ''}</div>`);
  el.querySelectorAll('.fhslide').forEach((sl, i) => { const m = L[i], w = mealWhole(m), on = fhMealToday(m.id).length > 0, b = sl.querySelector('.fhplate'); sl.classList.toggle('on', on); sl.inert = i !== FHT.i;
    fhText(sl.querySelector('.fhmk b'), on ? t('fhOn') : String(w.kcal)); fhText(sl.querySelector('.fhmk small'), on ? '' : ' kcal');
    b.setAttribute('aria-label', on ? t('fhMealOffA', { n: m.name }) : t('fhMealA', { n: m.name, k: w.kcal, p: fmt(w.protein), c: fmt(w.carbs), f: fmt(w.fat) })); });
  el.querySelectorAll('.fhdots i').forEach((d, i) => d.classList.toggle('on', i === FHT.i));
  fhText(el.querySelector('.btr'), fhSlot(L[FHT.i].id)); const tr = el.querySelector('.fhtrack'); if(!tr._drag) tr.style.transform = `translate3d(${-100 * FHT.i}%,0,0)`; }
function fhMealGo(d){ const n = (FHT.meals || []).length; if(n < 2) return; FHT.i = (FHT.i + d + n) % n; fhMealsTile(); }
// tap the plate = logged today; tap it again = taken out again (Undo either way)
function fhMealTap(id){ const on = fhMealToday(id), d = todayKey(); if(!on.length){ logQuickMeal(id); return; }
  const e = on[on.length - 1], l = dayLog[d], i = l.indexOf(e); l.splice(i, 1); if(!l.length) delete dayLog[d]; saveLog(); Phone.haptic(); renderAll();
  toast(t('fhMealOff', { n: e.name }), t('undo'), () => { const x = dayLog[d] = dayLog[d] || []; x.splice(Math.min(i, x.length), 0, e); saveLog(); renderAll(); }, 'remove'); }
// Supplements: a circle for each one due today, on the arc from the sun (morning) to the moon (before bed), at its own time of day; the ones of the same time
// share a holder. Tap = taken, tap again = not. More than six: one circle per time of day with how many are left; a tap opens that part of the page.
const FH_DAY = ['morning', 'pre', 'midday', 'any', 'post', 'evening', 'bed'], FH_R = 63, FH_LEG = 38, FH_W = 40 + 2 * FH_R, FH_ARC = 2 * FH_LEG + Math.PI * FH_R, FH_STEP = 43, FH_PATH = `M20 125V${125 - FH_LEG}A${FH_R} ${FH_R} 0 0 1 ${FH_W - 20} ${125 - FH_LEG}V125`;   // FH_R = how wide and soft the curve is, FH_LEG = the straight part at each end (css .fharc has the same width)
const fhXY = d => { if(d <= FH_LEG) return [20, 125 - d]; if(d >= FH_ARC - FH_LEG) return [FH_W - 20, 125 - (FH_ARC - d)]; const a = (d - FH_LEG) / FH_R; return [20 + FH_R - FH_R * Math.cos(a), 125 - FH_LEG - FH_R * Math.sin(a)]; };
// groups: [[time index, how many]] in day order → where each circle sits along the arc (0 = sun, FH_ARC = moon) and the holders [start, length]
function fhPlace(gs){ if(!gs.length) return { pos: [], hold: [] }; const w = g => (g[1] - 1) * FH_STEP, first = gs[0][0] === 0, last = gs[gs.length - 1][0] === 6 && gs.length > (first ? 1 : 0), mid = gs.slice(first ? 1 : 0, last ? -1 : gs.length);
  const lo = first ? w(gs[0]) : -FH_STEP, hi = last ? FH_ARC - w(gs[gs.length - 1]) : FH_ARC + FH_STEP, gap = (hi - lo - mid.reduce((n, g) => n + w(g), 0)) / (mid.length + 1), pos = [], hold = [];
  const put = (g, at) => { for(let i = 0; i < g[1]; i++) pos.push(at + i * FH_STEP); if(g[1] > 1) hold.push([at, w(g)]); };
  if(first) put(gs[0], 0); let at = lo; mid.forEach(g => { at += gap; put(g, at); at += w(g); }); if(last) put(gs[gs.length - 1], hi); return { pos, hold }; }
function fhSuppsTile(){ const el = $('fhSupps'), d = todayKey();
  if(!supps.length){ el.classList.remove('gold'); FHT.gold = null; setHTML(el, fhHd('capsule', 'tabSupps') + `<div class="fhbox fhe"><svg class="fhsun0" viewBox="0 0 142 80" aria-hidden="true"><path d="M20 72A51 51 0 0 1 122 72"/></svg><p class="btempty">${esc(t('fhSuppsE'))}</p><button class="fhbtn" type="button" data-fhdo="supp">${esc(t('fhAddSupp'))}</button></div>`); return; }
  suppDefs(); const gi = s => Math.max(0, FH_DAY.indexOf(suppGroup(s))), L = suppsDue(d).map((s, i) => [s, i]).sort((a, b) => gi(a[0]) - gi(b[0]) || a[1] - b[1]).map(x => x[0]), took = s => takesOf(d, s.id).length > 0;
  const n = L.filter(took).length, all = L.length > 0 && n === L.length, next = L.find(s => !took(s)), ml = suppWaterFor(d), by = [...new Set(L.map(gi))].map(g => [g, L.filter(s => gi(s) === g)]), many = L.length > 6;
  const P = fhPlace(by.map(([g, x]) => [g, many ? 1 : x.length])), at = i => { const [x, y] = fhXY(P.pos[i]); return `--x:${(x - 20).toFixed(1)};--y:${(y - 20).toFixed(1)}`; };
  setHTML(el, fhHd('capsule', 'tabSupps') + `<div class="fhbox fhsupps"><div class="fharc"><svg viewBox="0 0 ${FH_W} 170" aria-hidden="true"><defs><linearGradient id="fhDay" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#f6b33c"/><stop offset=".5" stop-color="#6fb4f2"/><stop offset="1" stop-color="#8f74f0"/></linearGradient></defs>
      <path d="${FH_PATH}" class="ln"/>${P.hold.map(([a, w]) => `<path d="${FH_PATH}" class="hold" stroke-dasharray="${w} 999" stroke-dashoffset="${(-a).toFixed(1)}"/>`).join('')}
      <g transform="translate(20 162)" class="sun"><circle r="3.5"/><path d="M0-8v1.5M0 6.5V8M-8 0h1.5M6.5 0H8M-5.6-5.6l1 1M4.6 4.6l1 1M-5.6 5.6l1-1M4.6-4.6l1-1"/></g><path transform="translate(${FH_W - 20} 162)" class="moon" d="M7 1.5A7 7 0 1 1-1.5-7 5.5 5.5 0 0 0 7 1.5Z"/></svg>
      <span class="fhnum" role="img"><b><span></span><small></small></b><em></em><i></i></span>
      ${many ? by.map(([g], i) => `<button class="fhdose fhp" type="button" data-fhtime="${FH_DAY[g]}" style="${at(i)}"><b></b><span class="tk">${svgIcon('check', 22, 3.4)}</span></button>`).join('')
        : L.map((s, i) => `<button class="fhdose fhp" type="button" data-fhsupp="${esc(s.id)}" style="${at(i)}">${suppPill(suppCatOf(suppInfo(s)), 28)}<span class="tk">${svgIcon('check', 22, 3.4)}</span></button>`).join('')}</div><b class="fhnext"></b></div>`);
  el.querySelectorAll('[data-fhsupp]').forEach(b => { const s = L.find(x => x.id === b.dataset.fhsupp), on = took(s); b.classList.toggle('on', on); b.classList.toggle('nx', s === next); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', `${t(on ? 'sbUntick' : 'sbTick', { n: suppName(s) })}, ${t('sgrp_' + suppGroup(s))}`); });
  el.querySelectorAll('[data-fhtime]').forEach((b, i) => { const x = by[i][1], left = x.filter(s => !took(s)).length; b.classList.toggle('on', !left); b.classList.toggle('nx', x.includes(next)); fhText(b.querySelector('b'), left ? String(left) : ''); b.setAttribute('aria-label', `${t('sgrp_' + b.dataset.fhtime)}: ${t('fhSuppTaken', { a: x.length - left, b: x.length })}`); });
  const num = el.querySelector('.fhnum'); num.setAttribute('aria-label', t('fhSuppTaken', { a: n, b: L.length })); fhText(num.querySelector('b>span'), String(n)); fhText(num.querySelector('small'), '/' + L.length);
  fhText(num.querySelector('em'), ml > 0 ? `+${ml} ml` : ''); fhText(num.querySelector('i'), t(ml > 0 ? 'fhWater' : 'fhTaken')); fhText(el.querySelector('.fhnext'), all ? t('fhSuppAll') : next ? t('fhSuppNext', { n: suppName(next) }) : t('fhNoDue'));
  el.classList.toggle('gold', all); if(all && FHT.gold === d + '0' && el.offsetParent && !reducedMotion()) fhBurst(el.querySelector('.fharc')); FHT.gold = d + (all ? 1 : 0); }
// everything taken: the short gold burst of the Supplements page (css .sdburst)
function fhBurst(box){ const b = document.createElement('div'); b.className = 'sdburst'; b.setAttribute('aria-hidden', 'true');
  for(let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2, d = 50 + (i % 3) * 10, e = document.createElement('i'); e.style.setProperty('--x', (Math.cos(a) * d).toFixed(1) + 'px'); e.style.setProperty('--y', (Math.sin(a) * d).toFixed(1) + 'px'); if(i % 2) e.className = 'l'; b.appendChild(e); }
  box.appendChild(b); setTimeout(() => b.remove(), 1000); }
// Athlete Profile: stats only, all from the Athlete Picture (what the app worked out, the user's corrections first). A tap shows where a stat comes from.
function fhFacts(){ const get = k => { try{ return AthletePicture.get(k); }catch(e){ return null; } }, LV = ['beginner', 'improving', 'intermediate', 'advanced'], RC = ['slower', 'normal', 'faster'];
  const lb = () => { let b = ''; try{ b = AthleteState.experience().basis; }catch(e){} return { history: 'gym', typed: 'you' }[b] || 'lifts'; };   // where the level comes from (AthleteState.experience)
  const x = get('experience'), xl = x ? { level: x.value, src: x.fixed ? 'you' : lb() } : (() => { const e = AthleteProfile.experienceLevel(); return { level: e.level, src: e.src === 'history' ? lb() : 'you' }; })(), lv = LV.indexOf(xl.level);
  const w = get('trainsPerWeek'), pd = AthleteProfile.visible().trainDays, days = Math.min(7, Math.round((w ? +w.value : pd) || 0)), b = get('maintenanceKcal'), r = get('recoverySpeed'), rv = r ? RC.indexOf(r.value) : -1;
  return [{ k: 'level', v: lv < 0 ? null : t('fhLv_' + xl.level), src: xl.src, n: lv + 1, of: 4 },
    { k: 'train', v: days > 0 ? t(days === 1 ? 'fhDay1' : 'fhDays', { n: days }) : null, src: w ? w.fixed ? 'you' : 'weeks' : 'plan', n: days, of: 7 },
    { k: 'burn', v: b && b.value && b.value.kcal ? `${Math.round(b.value.kcal).toLocaleString(lang === 'el' ? 'el-GR' : 'en-GB')} kcal` : null, src: b && b.fixed ? 'you' : 'diary', n: 1, of: 1 },
    { k: 'recov', v: rv < 0 ? null : t('fhRc_' + r.value), src: r && r.fixed ? 'you' : r && /RECOVERY/.test(r.src) ? 'recov' : 'gym', n: rv + 1, of: 3 }]; }
function fhProfTile(){ const el = $('fhProf'), F = typeof AthleteProfile !== 'undefined' ? fhFacts() : [];
  if(!F.some(f => f.v)){ setHTML(el, fhHd('user', 'fhProfT') + `<div class="fhbox fhprof0"><p class="btempty">${esc(t('fhProfE'))}</p><button class="fhbtn" type="button" data-fhdo="prof">${esc(t('fhSetProf'))}</button></div>`); return; }
  setHTML(el, fhHd('user', 'fhProfT') + `<div class="fhbox"><div class="fhstats">${F.map(f => `<button class="fhst fhp st-${f.k}${f.v ? '' : ' no'}" type="button" data-fhstat="${f.k}"><span></span><b>${esc(f.v || t('fhLearn'))}</b><i>${Array.from({ length: f.of }, (_, i) => `<u${f.v && i < f.n ? ' class="on"' : ''}></u>`).join('')}</i></button>`).join('')}</div></div>`);
  el.querySelectorAll('[data-fhstat]').forEach((b, i) => { const f = F[i], on = FHT.flip === f.k, src = t(f.v ? 'fhSrc_' + f.src : 'fhNeed_' + f.k); b.classList.toggle('flip', on); fhText(b.querySelector('span'), on ? src : t('fhSt_' + f.k)); b.setAttribute('aria-label', `${t('fhSt_' + f.k)}: ${f.v || t('fhLearn')}. ${src}`); }); }

function renderFoodHub(fresh){
  if(!$('fhFoods')) return;
  const on = kitchenOn(), empty = (k, ic) => `<p class="btempty">${esc(t(k))}</p>`;
  if(fresh) Object.assign(FHT, { mac: null, foods: null, meals: null, i: 0, flip: null });
  fhFoodsTile(); fhMealsTile(); fhSuppsTile(); fhProfTile();
  // Recipes: one you can cook now
  { const r = fhCookable();
    setHTML($('fhRecipes'), fhHead('pot', 'tabMeals') + (r ? `<div class="btringrow">${fhMiniRing(r.have, r.of, 'acc')}<span class="btsub">${esc(t('fhInFridge'))}</span></div><b class="btname">${esc(r.m.name)}</b><span class="btsub">${esc(r.miss.length ? t('fhMissing', { x: r.miss.map(i => i.ref.name).slice(0, 2).join(', ') }) : t('fhReady'))}</span>`
      : empty(meals.some(m => !m.quick) ? 'fhNoIng' : 'fhNoRecipes'))); }
  // Shopping List
  { const tot = groc.length, done = groc.filter(g => g.done).length, next = groc.filter(g => !g.done).slice(0, 2);
    setHTML($('fhGroc'), fhHead('cart', 'fhGrocT') + (!on ? empty('invOff') : tot ? `<div class="btringrow">${fhMiniRing(done, tot, 'ok')}<span class="btsub">${esc(tot - done ? t('fhToBuy', { n: tot - done }) : t('fhAllBought'))}</span></div><div class="btlist">${next.map(g => `<span>${esc(g.name)}${g.size ? ' ' + esc(fmtSize(g.size, g.unit || 'g')) : ''}${g.count > 1 ? ' ×' + g.count : ''}</span>`).join('')}</div>` : empty('fhNoGroc'))); }
  // My Fridge: count, a bar split by Food Library category (the most common first; past 4 kinds the rest join "Other"), low items in amber
  { const its = on ? liveItems() : [], cnt = {}; its.forEach(x => { const c = x.info.food && CAT[x.info.food.cat] ? x.info.food.cat : 'other'; cnt[c] = (cnt[c] || 0) + 1; });
    let ks = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || CATS.findIndex(c => c.id === a) - CATS.findIndex(c => c.id === b));
    if(ks.length > 4){ const rest = ks.slice(3).filter(k => k !== 'other'), o = rest.reduce((n, k) => n + cnt[k], cnt.other || 0); ks = ks.slice(0, 3).filter(k => k !== 'other'); cnt.other = o; if(ks.length < 4) ks.push('other'); }
    const low = [...new Set(its.filter(x => x.info.food && +x.info.food.minStock > 0 && stockOf(x.info.food.id) < +x.info.food.minStock).map(x => x.info.name))];
    setHTML($('fhInv'), fhHead('fridge', 'tFridge', low.length ? `<em class="btlow">${esc(t('fhLow', { x: low.slice(0, 2).join(', ') }))}</em>` : '') + (!on ? empty('invOff') : its.length ? `<div class="bthero"><b class="btnum">${its.length}</b><span>${esc(t(its.length === 1 ? 'fhItem1' : 'fhItems'))}</span></div>
      <div class="fstack">${ks.map(k => `<i class="kc-${k}" style="flex:${cnt[k]}"></i>`).join('')}</div><div class="flegend">${ks.map(k => `<span><i class="kc-${k}"></i>${esc(L(CAT[k]) || t('fhOther'))} ${cnt[k]}</span>`).join('')}</div>` : empty('fhNoFridge'))); }
  ['fhInv', 'fhGroc'].forEach(id => { $(id).classList.toggle('off', !on); $(id).setAttribute('aria-disabled', String(!on)); });
  document.querySelectorAll('#fBento [data-fsec]').forEach(el => el.classList.toggle('hide', !libShown(el.dataset.fsec)));   // hidden sections (config.js LIB_HIDDEN)
  $('fBento').classList.toggle('fb4', !libShown('meals') && !libShown('fridge') && !libShown('groc'));
  [['fhFoods', 'tabStore'], ['fhMeals', 'tabMyMeals'], ['fhSupps', 'tabSupps'], ['fhRecipes', 'tabMeals'], ['fhProf', 'fhProfT'], ['fhGroc', 'tGroc'], ['fhInv', 'tFridge']].forEach(([id, k]) => $(id).setAttribute('aria-label', t(k)));
  bentoFit('pgFoods', 'fBento');
  if(fresh) bentoRise($('fBento'));
}

// ======================= store-bought list =======================
const FCAT = { open: null };   // the one open category in My foods (Patch 32: only one at a time)
function render(){
  const q = norm($('search').value);
  const counts = {}; foods.forEach(f => { const k = f.cat || 'none'; counts[k] = (counts[k]||0) + 1; });
  ui.cat = 'all';   // 0.6.1: categories are drop-downs now, no chips
  const chips = [`<button class="fchip ${ui.cat==='all'?'on':''}" data-c="all">${t('all')} ${foods.length||''}</button>`]
    .concat(CATS.filter(c => counts[c.id]).map(c => `<button class="fchip ${ui.cat===c.id?'on':''}" data-c="${c.id}">${esc(L(c))} ${counts[c.id]}</button>`))
    .concat(counts.none ? [`<button class="fchip ${ui.cat==='none'?'on':''}" data-c="none">${t('noType')} ${counts.none}</button>`] : []);
  $('catChips').innerHTML = '';
  $('sortBtn').innerHTML = foods.length ? t(ui.sort === 'recent' ? 'sortRecent' : 'sortAZ') : '';
  const tokens = q.split(' ').filter(Boolean);
  const items = foods
    .filter(f => ui.cat === 'all' || (f.cat || 'none') === ui.cat)
    .filter(f => !tokens.length || Search.matches(q, f))
    .sort(ui.sort === 'recent' ? (a,b) => (b.updatedAt||'').localeCompare(a.updatedAt||'') : (a,b) => norm(foodName(a)).localeCompare(norm(foodName(b))) || norm(a.brand).localeCompare(norm(b.brand)));
  if(!foods.length){ $('list').innerHTML = `<div class="empty">${t('noFoods')}</div>`; return; }
  if(!items.length){ $('list').innerHTML = `<div class="empty">${q ? t('nothingMatches', { q: esc($('search').value) }) : t('nothingHere')}</div>`; return; }
  // Refinement Patch 32 (#67): a saved food uses the same card as My Food Log (.card.eatrow: icon + name, P C F + amount, kcal);
  // the name scrolls when long (Patch 31). Tapping opens the food to edit; nothing here touches the day's log.
  const cardOf = f => {
    const pt = portion(f), x = pt.amt / 100;
    const sc = v => (v === null || v === undefined || isNaN(v)) ? null : v * x;
    const chk = f.checked ? `<span class="fchk" title="${t('chkTick')}" aria-label="${t('chkTick')}">${svgIcon('check', 10, 3.4)}</span>` : '';
    return `<div class="card eatrow" data-id="${f.id}">${eatIco(f, isAIFood(f))}<div class="et"><span class="name"><span class="nmt">${mqHtml(esc(foodTitle(foodName(f))))}</span>${nameTag(foodName(f), f.state)}${chk}</span>
      <small class="esub"><b class="p">P ${fmt(sc(f.protein))}</b> · <b class="c">C ${fmt(sc(f.carbs))}</b> · <b class="f">F ${fmt(sc(f.fat))}</b> · <span class="eamt">${esc(pt.label)}${pt.size ? ' · ' + esc(pt.size) : ''}</span></small></div>
      <span class="ekc">${f.kcal == null ? '–' : Math.round(f.kcal * x)}<small>kcal</small>${estUnder(isAIFood(f))}</span></div>`;
  };
  // Refinement Patch 32 (#66): no All Foods drop-down. "Total Saved Foods : X", then one pill per category (icon, name, slanted count in the
  // theme colour, no arrow). A tap opens that category downwards; only one is open at a time (owner Q27). Searching shows the matches straight away.
  if(tokens.length){ $('list').innerHTML = items.map(cardOf).join(''); return; }
  const groups = {}; items.forEach(f => { const k = foodCat30(f) || 'none'; (groups[k] = groups[k] || []).push(f); });   // Food Picker 30: the 30 categories, foods with none under No Type
  const order = [...FOOD30.map(c => c.k).filter(id => groups[id]), ...(groups.none ? ['none'] : [])];
  if(FCAT.open && !groups[FCAT.open]) FCAT.open = null;
  $('list').innerHTML = `<div class="fltotal"><span>${esc(t('totSaved'))}</span><b>${foods.length}</b></div>` + order.map(id => { const c = FOOD30_KEY[id], op = FCAT.open === id;
    return `<button class="foldh catfold ${op ? 'open' : ''}" data-fcat="${id}" aria-expanded="${op}"><b>${c ? food30Icon(c.k, 20) + esc(L(c)) : t('noType')}</b><span class="fn">${groups[id].length}</span></button>` +
      (op ? `<div class="foldb catbody">${groups[id].map(cardOf).join('')}</div>` : ''); }).join('');
}

// ======================= type picker =======================
// Food Picker 30: one flat screen, 30 categories, no second screen. A tap picks the category and closes (js/data/food-picker.js).
function mountPicker(el, current, onPick){
  const on = current ? foodCat30(current) : null;
  el.innerHTML = `<div class="pgrid pgrid30">${FOOD30.map(c => `<button type="button" class="pitem pitem30 ${on === c.k ? 'on' : ''}" data-k="${c.k}" aria-pressed="${on === c.k}">${food30Icon(c.k, 32)}<span>${esc(L(c))}</span></button>`).join('')}</div>`;
  el.onclick = e => { const b = e.target.closest('[data-k]'); if(!b) return; const c = FOOD30_KEY[b.dataset.k], [cat, sub] = c.pair.split('/'); onPick({ cat, sub, pc: c.k }); };
}

function num(id){ const v = $(id).value.trim().replace(',', '.'); return v === '' ? null : Number(v); }

function setState(v){ F.state = v; setSeg('#fState', v); }

function setUnit(v){ F.unit = v; setSeg('#fUnit', v); $('per100').textContent = t('per100', { u: v }); $('packUnit').textContent = v;
  document.querySelector('#fDisplay [data-v="100"]').textContent = t('per100', { u: v }); setPieces(F.pieces); drawPacks(); }

function setPieces(v){
  F.pieces = v; setSeg('#fPieces', v);
  $('pieceBox').classList.toggle('hide', v === 'none');
  $('pieceLbl').textContent = t('oneWeighs', { w: W(v), u: F.unit });
  $('countLbl').textContent = t('orCount', { ws: WS(v) });
  const pb = document.querySelector('#fDisplay [data-v="piece"]');
  pb.textContent = t('perW', { w: W(v) }); pb.classList.toggle('hide', v === 'none');
  if(v === 'none' && F.display === 'piece') setDisplay('auto');
  pieceHint(); updatePreview();
}

function setDisplay(v){ F.display = v; setSeg('#fDisplay', v); updatePreview(); }

function pieceHint(){
  const pw = num('fPiece'), el = $('pieceHint');
  if(pw) el.textContent = t('everyCounts', { w: W(F.pieces), s: fmtSize(pw, F.unit) });
  else if(F.serving && F.source !== 'openfoodfacts') el.textContent = t('usingEst', { s: fmtSize(F.serving, F.unit) });
  else el.textContent = t('weighOrCount', { w: W(F.pieces) });
}

function setType(cat, sub, guessed, pc){
  F.cat = cat; F.sub = sub; F.pc = pc && FOOD30_KEY[pc] ? pc : null;
  const s = subOf(cat, sub);
  $('typeBtn').classList.toggle('missing', !cat);
  $('typeBtn').innerHTML = cat
    ? `<span>${esc(F.pc ? L(FOOD30_KEY[F.pc]) : typeLabel(cat, sub))}<small>${guessed ? t('guessed') : t('tapChange')}</small></span>`
    : `<span>${t('chooseType')}<small>${t('chooseTypeSub')}</small></span>`;
  if(cat && !F.pc && !F.unitTouched && !F.editingId && s.opt.ml) setUnit('ml');   // the flat picker never changes the unit
  if(cat && !F.piecesTouched) setPieces(guessPieces(cat, sub, $('fName').value));
}

function setNoBrand(on){ F.noBrand = on; $('noBrandBtn').classList.toggle('on', on); $('fBrand').disabled = on; if(on) $('fBrand').value = ''; }

function drawPacks(){
  F.packs.sort((a,b) => a-b);
  $('packList').innerHTML = F.packs.map(p => `<span class="pack ${F.usual===p?'usual':''}">${fmtSize(p, F.unit)}
     <button class="star" data-star="${p}" aria-label="${t('packStarA')}">${svgIcon(F.usual===p ? 'starOn' : 'star', 18)}</button><button data-rm="${p}" aria-label="${t('delete')}">${svgIcon('x', 16)}</button></span>`).join('');
  updatePreview();
}

function addPack(){
  const v = num('packIn'); if(!v || v <= 0){ toast(t('typePack'), undefined, undefined, 'amount'); return; }
  if(!F.packs.includes(v)) F.packs.push(v);
  if(F.usual === null) F.usual = v;
  $('packIn').value = ''; drawPacks();
  if(num('fCount')) $('fCount').dispatchEvent(new Event('input'));
}

function updatePreview(){
  const pt = portion({ pieces:F.pieces, piece:num('fPiece'), serving:F.serving, usualPack:F.usual, display:F.display, unit:F.unit });
  const auto = F.display === 'auto', x = `${pt.label}${pt.size ? ' (' + pt.size + ')' : ''}`;
  $('displayHint').textContent = auto
    ? t('autoPicks', { x }) + (pt.mode === 'piece' ? t('becausePieces', { ws: WS(F.pieces) }) : pt.mode === 'pack' ? t('becauseSmall', { n: SMALL_PACK, u: F.unit }) : t('becauseBig'))
    : t('showing', { x }) + '.';
  const p = num('fP'), c = num('fC'), f = num('fF'); let k = num('fKcal');
  const el = $('packPreview');
  if(p===null || c===null || f===null){ el.classList.remove('show'); return; }
  if(k===null) k = p*4 + c*4 + f*9;
  const line = (amt, label) => { const m = amt/100; return `${label}: <b>${Math.round(k*m)} kcal</b> · P ${r1(p*m)} · C ${r1(c*m)} · F ${r1(f*m)}`; };
  const parts = [];
  const pw = foodPieceSize({pieces: F.pieces, piece: num('fPiece'), serving: F.serving, source: F.source});
  if(pw) parts.push(line(pw, `${t('onePiece', { w: W(F.pieces) })} (${num('fPiece') ? '' : '≈'}${fmtSize(pw, F.unit)})`));
  if(F.usual) parts.push(line(F.usual, `${t('wholePack')} (${fmtSize(F.usual, F.unit)})`));
  el.innerHTML = parts.join('<br>'); el.classList.toggle('show', parts.length > 0);
}

function openForm(data, sourceNote, mode, opts){
  opts = opts || {};
  data = normFood(data || {});
  F.editingId = mode === 'edit' ? data.id : null;
  F.fromScan = !!opts.fromScan; F.onSaved = opts.onSaved || null;
  F.stateTouched = mode === 'edit';
  F.unitTouched = mode === 'edit' || !!data.unitFromLabel || !!data.gid;
  F.typeTouched = !!data.cat && (mode === 'edit' || !!data.gid);
  F.piecesTouched = mode === 'edit' || !!data.gid || ['openfoodfacts','label photo','item photo'].includes(data.source);
  F.source = data.source || (sourceNote ? sourceNote : 'manual');
  F.gid = data.gid || null;
  F.packs = [...data.packs]; F.usual = data.usualPack ?? (F.packs[0] ?? null);
  F.serving = data.serving > 0 ? Number(data.serving) : null;
  F.pieceSkipped = !!data.pieceSkipped;
  F.pieces = data.pieces; F.display = data.display;
  $('fPiece').value = data.piece > 0 ? data.piece : ''; $('fCount').value = '';
  $('formTitle').textContent = mode === 'edit' ? t('editFood') : t('newFood');
  $('formSub').textContent = mode === 'edit' ? t('changeAny') : t('checkLabel');
  $('fBrand').value = data.brand || ''; $('fName').value = data.gid ? foodName(data) : (data.name || '');
  $('fCode').value = data.barcode || ''; $('fNotes').value = data.notes || ''; $('packIn').value = '';
  for(const [k,id] of Object.entries(NUM)) $(id).value = (data[k] ?? '') === '' ? '' : data[k];
  setNoBrand(!!data.noBrand);
  setUnit(data.unit || 'g');
  setState(mode === 'edit' || data.state !== 'ready' ? data.state : guessState(data.name || ''));
  if(data.cat) setType(data.cat, data.sub || 'general', false, data.pc);
  else { const g = guessType(`${data.name||''} ${data.hint||''}`); g ? setType(g.cat, g.sub, true) : setType(null, null); }
  if(F.piecesTouched) setPieces(data.pieces); else if(!F.cat) setPieces('none');
  setDisplay(data.display || 'auto');
  $('fSource').textContent = sourceNote ? t('filledFrom', { s: sourceNote }) : (mode==='edit' && data.updatedAt ? t('lastUpdated', { d: fmtDate(data.updatedAt) }) : '');
  $('delBtn').classList.toggle('hide', mode !== 'edit');
  $('dupBtn').classList.toggle('hide', mode !== 'edit');
  $('brandList').innerHTML = [...new Set(foods.map(f => f.brand).filter(Boolean))].sort().map(b => `<option value="${esc(b)}">`).join('');
  checkKcal(); drawPacks();
  open('ovForm');
  if(mode !== 'edit' && !data.name) setTimeout(() => $('fName').focus(), 150);
  const adv = ['fSug', 'fSat', 'fSalt', 'fK'].some(id => $(id).value !== ''); $('fAdvSw').checked = adv; $('fAdv').classList.toggle('hide', !adv);
}

function checkKcal(){
  const k = num('fKcal'), p = num('fP'), c = num('fC'), f = num('fF'), el = $('kcalCheck');
  el.onclick = null; el.classList.remove('warn','click');
  if(p===null || c===null || f===null){ el.textContent=''; updatePreview(); return; }
  const est = p*4 + c*4 + f*9;
  if(k === null){ el.textContent = t('noKcal', { n: Math.round(est) }); el.classList.add('click'); el.onclick = () => { $('fKcal').value = Math.round(est); checkKcal(); }; }
  else if(Math.abs(k - est) / Math.max(k,1) > 0.15 && Math.abs(k-est) > 20){ el.textContent = t('kcalWarn', { n: Math.round(est), k }); el.classList.add('warn'); }
  else el.textContent = t('kcalOk', { n: Math.round(est) });
  updatePreview();
}

function readForm(){
  const vals = {}; for(const [k,id] of Object.entries(NUM)) vals[k] = num(id);
  return { name: $('fName').value.trim(), brand: F.noBrand ? '' : $('fBrand').value.trim(), vals };
}

async function commit(){
  const { name, brand, vals } = readForm();
  if(vals.kcal === null) vals.kcal = Math.round(vals.protein*4 + vals.carbs*4 + vals.fat*9);
  const code = $('fCode').value.replace(/\D/g,'');
  const others = foods.filter(f => f.id !== F.editingId);
  const sameCode = code && others.find(f => f.barcode === code);
  if(sameCode && !(await ask(t('sameCode', { n: foodName(sameCode) })))) return;
  const sameName = !sameCode && others.find(f => norm(foodName(f)) === norm(name) && norm(f.brand) === norm(brand));
  if(sameName && !(await ask(t('sameName', { n: (brand ? brand + ' ' : '') + name })))) return;
  const now = new Date().toISOString();
  const rec = { brand, noBrand: F.noBrand, name, gid: F.gid, barcode: code || null, cat: F.cat, sub: F.sub || 'general', ...(F.pc ? { pc: F.pc } : {}), state: F.state, unit: F.unit,
    packs: [...F.packs], usualPack: F.usual, pieces: F.pieces, piece: F.pieces !== 'none' ? num('fPiece') : null,
    pieceSkipped: F.pieceSkipped, display: F.display, serving: F.serving,
    notes: $('fNotes').value.trim(), source: F.source, ...vals, checked: null, updatedAt: now };   // editing a food takes its ✓ (Check My Foods) away
  const wasEdit = !!F.editingId; let saved;
  if(wasEdit){ const i = foods.findIndex(f => f.id === F.editingId); foods[i] = saved = { ...foods[i], ...rec }; }
  else foods.push(saved = { id: uid(), createdAt: now, ...rec });
  if(!saveFoods()) return;
  close('ovForm'); if(ui.cat !== 'all' && ui.cat !== F.cat) ui.cat = 'all'; renderAll();
  lastAutoFridge = null; if(!wasEdit && !F.onSaved && !scanCtx){ autoFridge(saved); renderAll(); }
  if(F.onSaved){ const cb = F.onSaved; F.onSaved = null; cb(saved); return; }
  if(!wasEdit && scanCtx){ const c = scanCtx; scanCtx = null;
    if(c === 'fridge') return openFridgeAdd(saved);
    if(c === 'log') return openAmt({ mode: 'log', info: { name: foodName(saved), icon: iconOf(saved) || '', unit: saved.unit, per: saved, food: saved, piece: foodPieceSize(saved), pw: saved.pieces } }); }
  if(wasEdit) toast(t('updated'), undefined, undefined, 'saved');
  else if(F.fromScan) toast(lastAutoFridge ? t('inFridgeToo', { i: '' }) : t('saved', { i: '' }), t('scanNext'), () => startScan(), lastAutoFridge ? 'fridge' : 'saved');
  else if(lastAutoFridge){ const it = lastAutoFridge; toast(t('inFridgeToo', { i: '' }), t('notInFridge'), () => { fridge = fridge.filter(x => x.id !== it.id); saveFridge(); renderAll(); }, 'fridge'); }
  else toast(t('saved', { i: '' }), undefined, undefined, 'saved');
}

function validGTIN(c){
  if(!/^\d{8}$|^\d{12,14}$/.test(c)) return /^\d{6,}$/.test(c);
  const d = c.split('').map(Number), check = d.pop();
  const sum = d.reverse().reduce((s, n, i) => s + n * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - sum % 10) % 10 === check;
}

async function startScan(ctx){
  scanCtx = ctx || null; $('cantScan').classList.add('hide'); $('cantScanBtn').classList.remove('open');
  if(scanCtx === 'fridge') shopScanStart(); else { SHOP.scan = null; scanUI(); }   // 0.7: fridge scanning keeps going and collects a list
  open('ovScan'); status($('scanStatus'), t('startingCam')); $('manualCode').value = '';
  $('torchBtn').classList.add('hide'); torchOn = false;
  if(!Phone.hasCamera()){ status($('scanStatus'), t('camFail'), true); return; }
  try{
    const [det, s] = await Promise.all([Phone.barcodeReader(), Phone.camera()]);
    if(!$('ovScan').classList.contains('open')){ s.getTracks().forEach(tr => tr.stop()); return; }
    stream = s; const v = $('video'); v.srcObject = s; await v.play().catch(()=>{});
    const track = s.getVideoTracks()[0], caps = track.getCapabilities ? track.getCapabilities() : {};
    try{ if(caps.focusMode && caps.focusMode.includes('continuous')) await track.applyConstraints({ advanced:[{ focusMode:'continuous' }] }); }catch(e){}
    if(caps.torch) $('torchBtn').classList.remove('hide');
    status($('scanStatus'), '');
    scanOn = true; let last = null;
    const tick = async () => {
      if(!scanOn) return;
      try{
        if(v.readyState >= 2){
          const res = await det.detect(v);
          const hit = res.map(r => r.rawValue).find(c => validGTIN(c));
          if(scanCtx === 'fridge' && SHOP.scan) shopSeen(hit || null);   // fridge: every pack counts, the camera stays on
          else if(hit){ if(hit === last){ scanOn = false; Phone.vibrate(60); stopScan(); lookup(hit); return; } last = hit; }
        }
      }catch(e){}
      scanLoop = setTimeout(tick, 90);
    };
    tick();
  }catch(e){
    status($('scanStatus'), e && e.name === 'NotAllowedError' ? t('camBlocked') : location.protocol !== 'https:' ? t('camHttps') : t('camFail'), true);
  }
}

function stopScan(){ scanOn = false; clearTimeout(scanLoop); if(stream){ stream.getTracks().forEach(tr => tr.stop()); stream = null; } const v = $('video'); if(v) v.srcObject = null; }

// Normalize only the units the food form can represent. Keep grams and millilitres separate.
function labelAmount(value, unit){
  const n = Number(String(value ?? '').replace(',', '.'));
  const scale = { g: 1, gr: 1, kg: 1000, ml: 1, cl: 10, l: 1000, lt: 1000 }[unit];
  return n > 0 && Number.isFinite(n) && scale ? { size: n * scale, unit: ['g','gr','kg'].includes(unit) ? 'g' : 'ml' } : null;
}

function labelWeights(text){
  const re = /(\d+(?:[.,]\d+)?)\s*(kg|gr|g|ml|cl|lt|l|γρ)(?![\p{L}])/giu;
  return [...String(text || '').matchAll(re)].map(m => labelAmount(m[1], m[2].toLowerCase().replace('γρ','g')));
}

function parseQty(p){
  const structured = labelAmount(p.product_quantity, String(p.product_quantity_unit || '').toLowerCase());
  if(structured) return structured;
  const text = norm(p.quantity);
  const weights = labelWeights(text);
  if(weights.length !== 1) return null;
  const multi = text.match(/^(\d+)\s*(?:bars?|μπαρεσ)?\s*[x×]\s*\d/i);
  const each = text.match(/^(\d+)\s*(?:bars?|μπαρεσ|pieces?|slices?)\s+(?:of\s+)?\d+.*(?:each|ανά τεμάχιο|ανα τεμαχιο)$/u)
    || text.match(/^(\d+)\s*(?:bars?|μπαρεσ|pieces?|slices?)\s+of\s+\d/u);
  if(each) return { ...weights[0], size: Number(each[1]) * weights[0].size };
  if(multi) return +multi[1] > 0 ? { ...weights[0], size: +multi[1] * weights[0].size } : null;
  if(/[x×]\s*\d/i.test(text)) return null;
  return weights[0];
}

// Counts need explicit label evidence. A packet can contain two bars and a serving can be half a bar.
function offPortions(p, pack){
  const servingText = norm(p.serving_size);
  const qtyText = norm(p.quantity);
  const unit = String(p.serving_quantity_unit || '').toLowerCase();
  const weights = labelWeights(servingText);
  const printed = weights.length === 1 ? weights[0] : null;
  const structured = labelAmount(p.serving_quantity, unit || printed?.unit || pack?.unit);
  const basis = pack?.unit || printed?.unit || structured?.unit;
  const agrees = (a,b) => !a || !b || (a.unit === b.unit && Math.abs(a.size - b.size) < 0.11);
  const serving = agrees(printed, structured) && weights.length <= 1 ? printed || structured : null;
  const sv = serving?.unit === basis ? serving?.size : null;
  const result = { serving: sv || null, pieces: 'none', piece: null, unit: basis };
  if(basis !== 'g') return result;
  function count(text){
    const m = text.match(/(?:^|[^\p{L}\d/.,])(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?|one|μια|ενα|half(?:\s+(?:a|of a))?|½)\s*(?:(?:cereal|protein|granola|snack)\s+)?(bars?|slices?|pieces?|μπαρα|μπαρεσ|φετα|φετεσ|τεμαχι[οα])(?!\p{L})/u);
    if(!m){
      const oneBar = /^(?:(?:cereal|protein|granola)\s+)?(?:bar|μπαρα)\s*[(,]?\s*\d/u.test(text);
      return oneBar ? { n: 1, kind: 'bar' } : null;
    }
    const raw = m[1].replace(/\s/g,'').replace(',','.');
    let n;
    if(raw.includes('/')){ const [a,b] = raw.split('/').map(Number); n = a / b; }
    else n = /^(one|μια|ενα)$/.test(raw) ? 1 : /^(half|½)/.test(raw) ? 0.5 : Number(raw);
    return Number.isFinite(n) && n > 0 ? { n, kind: /^(bar|μπαρ)/.test(m[2]) ? 'bar' : /^(slice|φετ)/.test(m[2]) ? 'slice' : 'piece' } : null;
  }
  const perServing = count(servingText), perPack = count(qtyText);
  const each = (text, size, c) => {
    if(!c || !size || /\d\s*[-–]\s*\d/.test(text)) return null;
    const oneWeight = /(?:\beach\b|ανά μπάρα|ανα μπαρα)/.test(text);
    return { kind: c.kind, size: oneWeight ? size : size / c.n };
  };
  const a = each(servingText, sv, perServing);
  const b = perPack && pack ? { kind: perPack.kind, size: pack.size / perPack.n } : null;
  if(a && b && (a.kind !== b.kind || !agrees({unit:'g',size:a.size},{unit:'g',size:b.size}))) return result;
  const barName = norm([p.product_name, p.product_name_en, p.product_name_el].filter(Boolean).join(' '));
  const singleBar = /(?:^|[^\p{L}])(?:bar|μπαρα)(?!\p{L})/u.test(barName) && !/(?:bars\b|μπαρεσ|pack|κουτι)/u.test(barName)
    && sv && pack && Math.abs(sv - pack.size) < 0.01 && !/\d\s*[×x]\s*\d/.test(qtyText)
    && (!servingText || /^(?:\d+(?:[.,]\d+)?\s*(g|gr|γρ))$/.test(servingText));
  const known = a || b || (singleBar ? { kind: 'bar', size: sv } : null);
  if(known && known.size > 0 && (!pack || known.size <= pack.size + .1)){
    result.pieces = known.kind; result.piece = Math.round(known.size * 1000) / 1000;
  }
  return result;
}

// Photo scans use the same count rules as a barcode. Only printed portions enter a saved record.
function photoPortions(d){
  const pack = labelAmount(d.packSize, d.unit);
  const p = offPortions({ product_name: d.name, serving_size: d.servingLabel, quantity: d.quantityLabel }, pack);
  Object.assign(d, {pieces: p.pieces, piece: p.piece, serving: p.serving});
  if(pack) Object.assign(d, {packs: [pack.size], usualPack: pack.size, unitFromLabel: true});
}

function offToFood(p, code){
  const n = p.nutriments || {};
  const g = k => { const v = n[k + '_100g']; const value = typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : NaN; return Number.isFinite(value) && value >= 0 ? value : null; };
  let kcal = g('energy-kcal'); const kj = g('energy-kj') ?? g('energy'); if(kcal === null && kj !== null) kcal = Math.round(kj / 4.184);
  const q = parseQty(p), portions = offPortions(p, q), potassium = g('potassium');
  return {
    barcode: code || p.code || null, brand: (p.brands || '').split(',')[0].trim(),
    name: (lang === 'el' ? p.product_name_el : p.product_name_en) || p.product_name || p.product_name_el || p.product_name_en || p.generic_name || '',
    hint: (p.categories_tags || []).slice(-3).map(x => x.replace(/^\w\w:/,'').replace(/-/g,' ')).join(' '),
    kcal, protein: g('proteins'), carbs: g('carbohydrates'), fat: g('fat'),
    fiber: g('fiber'), sugar: g('sugars'), satFat: g('saturated-fat'), salt: g('salt'), potassium: potassium === null ? null : Math.round(potassium * 1000),
    ...portions, unitFromLabel: !!portions.unit, packs: q ? [q.size] : [], usualPack: q ? q.size : null, source: 'openfoodfacts'
  };
}

async function lookup(code){
  open('ovScan'); status($('scanStatus'), t('lookingUp', { c: code }));
  const existing = foods.find(f => f.barcode === code);
  if(existing){ close('ovScan');
    if(scanCtx === 'fridge'){ scanCtx = null; openFridgeAdd(existing); return; }
    if(scanCtx === 'log'){ scanCtx = null; openAmt({ mode: 'log', info: fInfo_(existing) }); return; }
    toast(t('alreadyHave'), undefined, undefined, 'existing'); openForm(barcodePortionsForView(existing), null, 'edit'); return; }
  const local = LABEL_BY_CODE[code];
  if(local){
    close('ovScan');
    if(scanCtx === 'log'){ scanCtx = null; openAmt({ mode: 'log', info: fInfo_(saveGeneric(local)) }); }
    else if(scanCtx === 'fridge'){ scanCtx = null; openFridgeAdd(saveGeneric(local)); }
    else openForm({ ...local, name: L(local), source: 'label' }, local.brand, 'new', { fromScan: true });
    return;
  }
  try{
    const r = await fetchT(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${OFF_FIELDS}`, {}, 9000);
    const j = await r.json();
    if(j.status !== 1 || !j.product) return notFound(code, t('notInOFF'));
    const data = offToFood(j.product, code);
    if(data.protein === null && data.carbs === null && data.fat === null) return notFound(code, t('noMacros'));
    if([data.kcal, data.protein, data.carbs, data.fat].some(v => v == null)){
      close('ovScan'); openForm(data, 'Open Food Facts', 'new', { fromScan: true }); return;
    }
    if(scanCtx === 'log'){ scanCtx = null; close('ovScan'); const f = saveOnlineFood({ ...data, source: 'openfoodfacts' }); renderAll(); openAmt({ mode: 'log', info: fInfo_(f) }); toast(t('scanSaved'), undefined, undefined, 'library'); return; }
    close('ovScan'); openForm(data, 'Open Food Facts', 'new', { fromScan: true });
  }catch(e){ notFound(code, t('lookupFail')); }
}

function notFound(code, why){
  close('ovScan'); open('ovAdd'); pendingBarcode = code;
  status($('addStatus'), t('notFoundMsg', { c: code, why }), true);
}


// ======================= ingredient search =======================
// Order: your own foods → the standard list (works in Greek and English) → Open Food Facts online
// names are checked in both Greek and English, so "κοτόπουλο στήθος" and "chicken breast" land on the same food
function openIngSearch(prefill, cb, opts){
  opts = opts || {};
  ING = { cb, online:[], onlineQ:'', timer:null, force: !!opts.force };
  let sb = $('iScanBtn');
  if(!sb){ sb = document.createElement('button'); sb.id = 'iScanBtn'; sb.className = 'btn iscanbtn';
    $('iSearch').closest('.logfX').before(sb); sb.addEventListener('click', () => { const c = sb.dataset.ctx; close('ovIng'); startScan(c); }); }
  sb.innerHTML = svgIcon('scan', 18) + `<span>${esc(t('scanTitle'))}</span>`; sb.dataset.ctx = opts.scanBtn || ''; sb.classList.toggle('hide', !opts.scanBtn);
  $('iSearch').value = prefill || ''; status($('iStatus'), ''); $('iSaveMy').checked = true;
  drawIngResults(); open('ovIng'); setTimeout(() => $('iSearch').focus(), 120);
}

function itemHtml(kind, i, icon, title, subline){ const tg = /sttag/.test(subline) ? '' : nameTag(title); return `<button class="sitem" data-k="${kind}" data-i="${i}"><span class="t"><b>${icon || ''}${esc(foodTitle(title))}${tg}</b><small>${subline}</small></span></button>`; }

function drawIngResults(){
  const text = $('iSearch').value.trim();
  if(!text){ $('iResults').innerHTML = `<div class="hint">${t('typeToSearch')}</div>`; $('iSaveWrap').classList.add('hide'); return; }
  lastLocal = searchLocal(text);
  let h = '';
  if(lastLocal.mine.length) h += `<div class="sgroup">${t('grpMine')}</div>` + lastLocal.mine.map((f,i) => itemHtml('m', i, foodIcon(f), foodName(f), `${f.noBrand ? '' : esc(f.brand) + ' · '}${macroLine(f)}`)).join('');
  if(lastLocal.std.length) h += `<div class="sgroup">${t('grpStd')}</div>` + lastLocal.std.map((g,i) => itemHtml('s', i, foodIcon(g), L(g), `${macroLine(g)} · ${t('stdValues')}`)).join('');
  if(ING.online.length && ING.onlineQ === text) h += `<div class="sgroup">${t('grpOnline')}</div>` + ING.online.map((d,i) => itemHtml('o', i, '', d.name, `${esc(d.brand || '')}${d.brand ? ' · ' : ''}${macroLine(d)}`)).join('');
  else h += `<button class="btn" id="iOnline" style="width:100%;margin-top:12px">${t('searchOnline', { q: esc(text) })}</button>`;
  if(ING.onlineQ === text && !ING.online.length && !lastLocal.mine.length && !lastLocal.std.length && !ING.busy) h = emptyState('search', t('nothingFound'), t('tryAnother'));
  $('iResults').innerHTML = h;
  $('iSaveWrap').classList.toggle('hide', ING.force || !(lastLocal.std.length || ING.online.length));
}

async function runOnline(text){
  status($('iStatus'), ''); ING.busy = true; $('iResults').insertAdjacentHTML('beforeend', skRows(3));
  try{ const res = await searchOnline(text); if($('iSearch').value.trim() !== text) return;
    ING.online = res; ING.onlineQ = text; ING.busy = false; status($('iStatus'), ''); drawIngResults(); }
  catch(e){ if($('iSearch').value.trim() !== text) return; ING.busy = false; drawIngResults(); status($('iStatus'), t(e && e.message === 'offline' ? 'onlineNoNet' : 'onlineBusy'), true); }
}

function pickIng(ref){ close('ovIng'); ING.cb && ING.cb(ref); }

function recipeHtml(r, compact){
  return `<div class="recipe"><b>${esc(r.title || t('recipeT'))}</b>
    <div class="rmeta">${[r.own ? t('ownTag') : '', r.servings ? t('serves', { n: r.servings }) : '', r.minutes ? t('minutes', { n: r.minutes }) : ''].filter(Boolean).join(' · ')}</div>
    ${compact ? '' : `<ul>${(r.ingredients || []).map(i => `<li>${esc(i.name)}${Number(i.grams) > 0 ? ` — ${r1(Number(i.grams))} g` : ''}${i.note ? ` (${esc(i.note)})` : ''}</li>`).join('')}</ul>`}
    <div class="sgroup">${t('steps')}</div><ol>${(r.steps || []).map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>`;
}

function calcMeal(){
  const tot = mealTotals(D.rows);
  $('cTotals').innerHTML = `<span>${t(D && D.quick ? 'qmTotal' : 'rawTotal')}: <b>${fmtSize(tot.raw, 'g')}</b></span><span><b>${Math.round(tot.kcal)}</b> kcal · P ${Math.round(tot.protein)} · C ${Math.round(tot.carbs)} · F ${Math.round(tot.fat)}</span>`;
  const w = num('cCooked'), el = $('cResult');
  if(!tot.raw){ el.innerHTML = ''; el.classList.remove('show'); return; }
  el.classList.add('show');
  const base = w > 0 ? w : tot.raw, m = 100 / base;
  el.innerHTML = (w > 0 ? t('foodWeight', { s: fmtSize(w, 'g') }) + '<br>' : `<span style="color:var(--c)">${t('noWeightYet', { s: fmtSize(tot.raw, 'g') })}</span><br>`) +
    t('resultPer100', { k: Math.round(tot.kcal*m), p: r1(tot.protein*m), c: r1(tot.carbs*m), f: r1(tot.fat*m) });
}

function parseNum(s){ s = s.replace(',', '.').trim(); const parts = s.split(/\s+/); let v = 0;
  for(const p of parts){ if(p.includes('/')){ const [a,b] = p.split('/').map(Number); if(b) v += a / b; } else v += Number(p) || 0; } return v; }

function cleanName(s){
  return s.replace(/\([^)]*\)/g, ' ').replace(/^[\s\-–—:,.*•·x×]+|[\s\-–—:,.*•·]+$/g, '').replace(/^(of|από|απο)\s+/i, '').replace(/\s{2,}/g, ' ').trim();
}

function parseIngLine(line){
  let src = line; for(const [k,v] of Object.entries(FRAC)) src = src.split(k).join(v);
  const low = nk(src), m = low.match(R_AMT);
  if(m){
    const val = parseNum(m[1]); const u = R_UNITS.find(x => new RegExp(`^(?:${x[0]})$`).test(m[2]));
    let name = cleanName(src.slice(0, m.index) + ' ' + src.slice(m.index + m[0].length));
    let f = u ? u[1] : 1; if(f === 15 && /λαδ|oil|ελαιολαδ/.test(nk(name))) f = 13.5;
    return { name, grams: val > 0 ? r1(val * f) : null };
  }
  const c = low.match(/^\s*(\d+(?:[.,]\d+)?|\d+\/\d+|\d+\s+\d+\/\d+)\s+(?=\S)/);
  if(c){
    const n = parseNum(c[1]), name = cleanName(src.slice(c[0].length)), nn = nk(name);
    const w = COUNT_W.find(([k]) => new RegExp(k).test(nn)); const g = GEN.find(x => x.piece && (nk(x.en).includes(nn) || nn.includes(nk(x.el).split(' ')[0])));
    return { name, grams: w ? r1(n * w[1]) : g ? r1(n * g.piece) : null, count: n };
  }
  return null;
}

// Cook a Meal › Quick Recipe: type the recipe freely; the AI turns it into a Home-cooked meal (your own foods first: applyRecipe matches them before the built-in list)
async function foodsQuickRecipe(){
  const txt = $('foodsQrIn').value.trim(); if(!txt){ $('foodsQrIn').focus(); return; }
  let r = null;
  if(AI.hasKey()){
    try{ const have = foods.slice(0, 80).map(f => foodName(f)).join('; ');
      r = await gemini(`Turn this home recipe into structured data. Write names in ${lang === 'el' ? 'Greek' : 'English'}. Text: """${txt}"""
Return ONLY JSON: {"title":string,"servings":number,"ingredients":[{"name":string,"name_en":string,"grams":number}],"steps":[string]}
Rules: grams for the whole batch as weighed raw; convert spoons/cups/pieces to grams; include oil; servings = the portions the text mentions, else 1; title = a short dish name; name_en = plain generic English food name; steps only if the text has them.
Foods the user already has (use these names when they fit): ${have || 'none listed'}`, null, null, null, { robot: 'chef', mood: 'cook' }); }
    catch(err){ if(err.cancelled) return; toast(t('cqFail'), undefined, undefined, 'warning'); r = null; }
  }
  if(!r || !Array.isArray(r.ingredients) || !r.ingredients.length){ r = parseRecipe(txt); if(!r.ingredients.length){ toast(t(AI.hasKey() ? 'cqFail' : 'cqNoKey'), undefined, undefined, 'warning'); return; } }
  if(!Array.isArray(r.steps)) r.steps = [];
  close('ovQRec'); openCook(null, 'new');
  if(r.title) $('cName').value = r.title;
  applyRecipe(r, true); $('foodsQrIn').value = ''; toast(t('cqDone', { n: r.ingredients.length }), undefined, undefined, 'add');
}

function parseRecipe(text){
  const H_ING = /^(ingredients?|υλικα|τα υλικα|συστατικα)\s*:?$/, H_STEP = /^(steps?|method|instructions?|directions?|preparation|how to make( it)?|οδηγιεσ|εκτελεση|βηματα|παρασκευη|διαδικασια|τροποσ παρασκευησ|μεθοδοσ)\s*:?$/;
  const lines = text.split(/\r?\n/).map(s => s.replace(/^[#>*\s]+/, '').replace(/\*\*/g, '').trim()).filter(Boolean);
  const out = { title: '', ingredients: [], steps: [] }; let mode = null;
  lines.forEach((raw, idx) => {
    const key = nk(raw).replace(/[:.]$/, '').trim();
    if(H_ING.test(key)){ mode = 'ing'; return; }
    if(H_STEP.test(key)){ mode = 'steps'; return; }
    const numbered = /^\d+\s*[.)]\s+/.test(raw) && !/^\d+[.,]\d/.test(raw);
    const body = raw.replace(/^[-–•·]\s*/, '').replace(/^\d+\s*[.)]\s+(?=\D)/, '').trim();
    const amt = mode === 'steps' ? null : parseIngLine(body);
    if(idx === 0 && !amt && mode === null && lines.length > 1 && body.length < 70 && !/[.!]$/.test(body)){ out.title = body; return; }
    if(mode === 'steps' || (mode === null && ((!amt && (numbered || body.length > 45 || /[.!]$/.test(body))) || (amt && body.length > 60)))){ out.steps.push(body); return; }
    if(amt) out.ingredients.push(amt);
    else out.ingredients.push({ name: cleanName(body), grams: null });
  });
  out.ingredients = out.ingredients.filter(i => i.name);
  return out;
}

function readOwn(){
  OWN = parseRecipe($('ownText').value);
  if(!OWN.ingredients.length && !OWN.steps.length){ $('ownOut').innerHTML = `<div class="status show err">${t('nothingFound')}</div>`; $('ownUse').disabled = true; return; }
  const items = OWN.ingredients.map(i => { const ref = matchIng([i.name]);
    return `<li class="${ref && i.grams ? '' : 'miss'}">${esc(i.name)} — ${i.grams ? fmtSize(i.grams, 'g') : t('noAmount')}${ref ? ` → <b>${esc(ref.name)}</b>` : ` · ${t('willPick')}`}</li>`; }).join('');
  $('ownOut').innerHTML = `<div class="recipe parsed">${OWN.title ? `<b>${esc(OWN.title)}</b>` : ''}
    <div class="sgroup">${t('foundIng', { n: OWN.ingredients.length })}</div><ul style="color:var(--text)">${items}</ul>
    <div class="sgroup">${t('foundSteps', { n: OWN.steps.length })}</div><ol>${OWN.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>`;
  $('ownUse').disabled = false;
}

// ======================= meals list + detail =======================
function mealIcon(m){ return ''; }   // food-type emojis are gone (0.7.4.0.5); kept because other parts call it

function renderMeals(){
  renderRecipeTiles();   // Patch 40: preset tiles (wire/02-food.js)
  const q = norm($('mSearch').value), tokens = q.split(' ').filter(Boolean);
  const recs = meals.filter(m => !m.quick);
  const items = Search.filter(recs, $('mSearch').value, m => [m.name, m.ingredients.map(i => i.name).join(' ')])   // the shared search: typos, Greeklish, brands
    .sort((a,b) => (b.cookedAt||'').localeCompare(a.cookedAt||''));
  $('mCount').textContent = recs.length ? (items.length === 1 ? t('nMeal') : t('nMeals', { n: items.length })) : '';
  if(!recs.length){ $('mList').innerHTML = `<div class="empty">${t('noMeals')}</div>`; return; }
  if(!items.length){ $('mList').innerHTML = `<div class="empty">${t('nothingMatches', { q: esc($('mSearch').value) })}</div>`; return; }
  $('mList').innerHTML = items.map(m => `<div class="card" data-mid="${m.id}">
      <div class="ficon">${svgIcon('pot', 22)}</div>
      <div class="body">
        <div class="row"><div class="brand">${fmtDate(m.cookedAt)}${m.timesCooked > 1 ? ' · ' + t('timesCooked', { n: m.timesCooked }) : ''}</div><div class="kcal">${m.kcal} <small>kcal</small></div></div>
        <div class="name">${esc(m.name)}</div>
        <div class="row" style="margin-top:2px">
          <div class="macros"><span class="m p">P <b>${fmt(m.protein)}</b></span><span class="m c">C <b>${fmt(m.carbs)}</b></span><span class="m f">F <b>${fmt(m.fat)}</b></span></div>
          <span class="chip ${m.recipe ? 'ok' : ''}">${m.recipe ? t('recipeBadge') + ' · ' : ''}${m.cookedEstimated ? '≈ ' : ''}${t('per100cooked')}</span>
        </div>
      </div></div>`).join('');
}

// Meals tab: one-plate meals (meals[].quick). The numbers on the card are for the whole meal; one tap on Log adds it to today.
function mealWhole(m){ const w = +m.cookedWeight || 0, x = w / 100, g = k => (+m[k] || 0) * x;
  return { g: w, kcal: Math.round(g('kcal')), protein: r1(g('protein')), carbs: r1(g('carbs')), fat: r1(g('fat')) }; }
function renderQuickMeals(){
  const box = $('qmList'); if(!box) return;
  const all = meals.filter(m => m.quick), tokens = norm($('qmSearch').value).split(' ').filter(Boolean);
  const items = Search.filter(all, $('qmSearch').value, m => [m.name, (m.ingredients || []).map(i => (i.ref && i.ref.name) || i.name || '').join(' ')])   // the shared search
    .sort((a, b) => (b.updatedAt || b.cookedAt || '').localeCompare(a.updatedAt || a.cookedAt || ''));
  $('qmCount').textContent = all.length ? (items.length === 1 ? t('nMeal') : t('nMeals', { n: items.length })) : '';
  if(!all.length){ box.innerHTML = `<div class="empty">${t('noQMeals')}</div>`; return; }
  if(!items.length){ box.innerHTML = `<div class="empty">${t('nothingMatches', { q: esc($('qmSearch').value) })}</div>`; return; }
  box.innerHTML = items.map(m => { const w = mealWhole(m), ing = (m.ingredients || []).map(i => (i.ref && i.ref.name) || i.name || '').filter(Boolean).join(', ');
    return `<div class="card qmcard" data-qid="${m.id}"><div class="ficon">${svgIcon('bowl', 22)}</div><div class="body">
      <div class="row"><div class="name">${esc(m.name)}</div><div class="kcal">${w.kcal} <small>kcal</small></div></div>
      <div class="row" style="margin-top:2px"><div class="macros"><span class="m p">P <b>${fmt(w.protein)}</b></span><span class="m c">C <b>${fmt(w.carbs)}</b></span><span class="m f">F <b>${fmt(w.fat)}</b></span></div><button class="btn small primary qmlog" type="button" data-qlog="${m.id}">${esc(t('mealLog'))}</button></div>
      ${ing ? `<div class="qming">${esc(ing)}</div>` : ''}</div></div>`; }).join('');
}
function logQuickMeal(id){
  const m = meals.find(x => x.id === id); if(!m || !(m.cookedWeight > 0)) return;
  const d = todayKey();
  const e = logEntry(d, { name: m.name, icon: mealIcon(m), unit: 'g', per: m, meal: m, piece: null }, m.cookedWeight);
  planRollover(); Phone.haptic(); renderAll();
  toast(t('mealLogged', { n: m.name }), t('undo'), () => { const i = (dayLog[d] || []).findIndex(z => z.id === e.id); if(i > -1){ dayLog[d].splice(i, 1); if(!dayLog[d].length) delete dayLog[d]; saveLog(); renderAll(); } }, 'meal');
}
// Move a saved meal between Recipes and Meals. A weighed batch becomes one plate: its numbers are scaled so the whole raw total is one meal. Undo restores the original.
function moveMeal(id){
  const i = meals.findIndex(x => x.id === id); if(i < 0) return; const before = JSON.parse(JSON.stringify(meals[i])), m = meals[i];
  if(m.quick){ delete m.quick; }
  else { const raw = +m.rawWeight || 0, cw = +m.cookedWeight || 0;
    if(!m.cookedEstimated && raw > 0 && cw > 0 && Math.abs(raw - cw) > 0.5){ const k = cw / raw;
      ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'salt', 'potassium'].forEach(q => { if(typeof m[q] === 'number') m[q] = q === 'kcal' || q === 'potassium' ? Math.round(m[q] * k) : Math.round(m[q] * k * 100) / 100; });
      m.cookedWeight = Math.round(raw); m.cookedEstimated = true; }
    m.quick = true; }
  m.updatedAt = new Date().toISOString();
  if(!saveMeals()){ meals[i] = before; return; }
  close('ovMeal'); renderAll(); go(m.quick ? 'mymeals' : 'meals');
  toast(t(m.quick ? 'mealMoved' : 'mealMovedBack', { n: m.name }), t('undo'), () => { const j = meals.findIndex(x => x.id === id); if(j > -1){ meals[j] = before; saveMeals(); renderAll(); } }, m.quick ? 'meal' : 'recipe');
}

function openMeal(id){
  const m = meals.find(x => x.id === id); if(!m) return; openMealId = id;
  $('mdName').textContent = m.name;
  const q = !!m.quick; $('mdWhen').textContent = q ? t('mealWhole') : m.cookedEstimated ? t('estimated') : t('per100cooked');
  $('mdCookAgain').classList.toggle('hide', q); $('mdMove').textContent = t(q ? 'mealMoveBack' : 'mealMoveTo');
  $('mdMeta').textContent = t('mealMeta', { d: fmtDate(m.cookedAt), s: fmtSize(m.cookedWeight, 'g') }) + (m.timesCooked > 1 ? ' · ' + t('timesCooked', { n: m.timesCooked }) : '');
  { const w = q ? mealWhole(m) : m; $('mdStats').innerHTML = `<div><b>${w.kcal}</b><small>kcal</small></div><div><b style="color:var(--p)">${fmt(w.protein)}</b><small>${t('protein')}</small></div><div><b style="color:var(--c)">${fmt(w.carbs)}</b><small>${t('carbs')}</small></div><div><b style="color:var(--f)">${fmt(w.fat)}</b><small>${t('fat')}</small></div>`; }
  $('mdPlate').value = ''; $('mdPlateRes').classList.remove('show');
  $('mdLogRow').classList.toggle('hide', q || !(Recipes.servingGrams(m) > 0));   // Patch 40: one serving of a saved recipe, one tap + confirmation
  $('mdIngs').innerHTML = `<ul style="color:var(--text)">${m.ingredients.map(i => `<li>${esc(i.ref.name)} — ${fmtSize(i.grams, i.ref.unit)}</li>`).join('')}</ul>`;
  $('mdRecipe').innerHTML = m.recipe ? `<h3>${t('recipeT')}</h3>` + recipeHtml(m.recipe, true) : `<p class="hint">${t('noRecipe')}</p>`;
  open('ovMeal');
}

function drawSupTimes(){ $('supTimes').innerHTML = SLOTS.map(sl => `<button data-t2="${sl}" class="${SU.times.includes(sl) ? 'on' : ''}">${t('slot_' + sl)}</button>`).join(''); }

function faHint(){
  const f = FA.food, a = num('faAmt') || 0, n = num('faCount') || 1;
  $('faHint').textContent = f && foodPieceSize(f) ? `≈ ${Math.round(a * n / foodPieceSize(f))} ${WS(f.pieces)}` : (n > 1 ? `= ${fmtSize(a * n, f ? f.unit : 'g')}` : '');
}

function amRes(){
  const a = num('amAmt'), el = $('amRes');
  if(AM && !AM.typing && AM.units){ const u = AM.units[AM.u] || { size: 1 }; $('amN').value = a > 0 ? r1(a / u.size) : ''; }
  $('amParts').innerHTML = AM && AM.mode === 'editlog' ? mealPartsHtml(AM.entry, a) : '';   // a Food Coach meal: its parts (js/meal.js)
  if(!(a > 0)){ el.innerHTML = ''; el.style.display = 'none'; return; }
  const m = macrosFor(AM.info.per, a); el.style.display = 'block';
  el.innerHTML = `<div class="lres"><span class="lk">${m.kcal} kcal</span><span class="lm"><b class="p">P ${m.p}</b> · <b class="c">C ${m.c}</b> · <b class="f">F ${m.f}</b> · ${fmtSize(a, AM.info.unit)}</span></div>`;
}

async function shareList(){
  const text = grocText(); if(!text){ toast(t('nothingToSend'), undefined, undefined, 'empty'); return; }
  try{ if(await Phone.shareText(t('tGroc'), text)) return; }catch(e){ if(e && e.name === 'AbortError') return; }
  await Phone.copy(text); toast(t('listCopied'), undefined, undefined, 'copy');
}

function updateTake(){
  if(!D) return;
  const n = D.rows.filter(r => { const k = fridgeKeyForRef(r.ref); return k && stockOf(k.foodId) > 0; }).length;
  $('cTakeWrap').classList.toggle('hide', !n || D.mode === 'edit');
  $('cTakeTxt').textContent = t('takeIng', { n });
}

function renderUseUp(mode){
  const box = $('useUp'), kit = kitchenOn(); $('cLeft').checked = kit && mode !== 'edit'; $('cLeftWrap').classList.toggle('hide', mode === 'edit' || !kit);   // Refinements #4: no leftovers toggle with Kitchen off
  if(mode === 'edit'){ box.innerHTML = ''; return; }
  box.innerHTML = '';   // 0.7: the "use these soon" ideas went with the expiry dates
}

function afterCook(mealId, rows, cooked){
  let msg = '';
  if(D.mode !== 'edit' && !$('cTakeWrap').classList.contains('hide') && $('cTake').checked){
    let n = 0; rows.forEach(r => { const k = fridgeKeyForRef(r.ref); if(k && stockOf(k.foodId) > 0){ takeFromFridge(k, r.grams); n++; } });
    if(n) msg += ' · ' + t('tookOut', { n });
  }
  if(D.mode !== 'edit' && $('cLeft').checked && cooked > 0){
    addToFridge({ mealId, qty: r1(cooked), unit: 'g', loc: 'fridge' });
  }
  return msg;
}

function tgCheck(){
  const msgs = []; [['G', t('gymDayTargets')], ['R', t('restDayTargets')]].forEach(([p, lbl]) => {
    const k = num('tg' + p + 'k'), pp = num('tg' + p + 'p'), c = num('tg' + p + 'c'), f = num('tg' + p + 'f');
    if(k && pp !== null && c !== null && f !== null){ const n = Math.round(pp * 4 + c * 4 + f * 9); if(Math.abs(n - k) > 60) msgs.push(t('tgMismatch', { d: lbl, n, k })); }
  });
  $('tgCheck').textContent = msgs.length ? msgs.join(' ') : t('tgOk'); $('tgCheck').classList.toggle('warn', !!msgs.length);
}

function saveGeneric(g){
  const existing = foods.find(f => f.gid === g.gid || (g.barcode && f.barcode === g.barcode)); if(existing) return existing;
  const now = new Date().toISOString();
  const f = normFood({ id: uid(), gid: g.gid, name: L(g), brand:g.brand || '', noBrand:!g.brand, barcode:g.barcode || null, cat:g.cat, sub:g.sub, unit:g.unit, state:g.state,
    kcal:g.kcal, protein:g.protein, carbs:g.carbs, fat:g.fat, fiber: g.fiber ?? null, salt: g.salt ?? null, potassium: g.potassium ?? null,
    sugar:g.sugar, satFat:g.satFat, packs:g.packs || [], usualPack:g.usualPack, serving:g.serving,
    pieces:g.pieces, piece:g.piece, pieceSkipped: !g.piece && g.pieces !== 'none', source:'standard', createdAt: now, updatedAt: now });
  foods.push(f); saveFoods(); renderAll(); return f;
}

function matchIng(names){
  for(const q of names){ if(!q) continue; const k = norm(q).replace(/[.,]/g, '').trim(); const gid = DEFAULT_PICK[k];
    if(gid){ const mine = foods.find(f => f.gid === gid); const ref = mine ? foods_ref(mine) : gen_ref(GENBY[gid]); ref.vague = true; return ref; } }
  const tryQ = q => { const s = searchLocal(q, true); return s.mine.length ? foods_ref(s.mine[0]) : s.std.length ? gen_ref(s.std[0]) : null; };
  for(const q of names){ if(!q) continue; const r = tryQ(q); if(r) return r; }
  for(const q of names){ if(!q) continue;
    for(const w of norm(q).split(' ').filter(w => w.length >= 4).sort((a,b) => b.length - a.length)){ const g = DEFAULT_PICK[w]; if(g){ const ref = gen_ref(GENBY[g]); ref.vague = true; return ref; } const r = tryQ(w); if(r) return r; } }
  return null;
}

function openCook(meal, mode, quick){
  const qk = quick != null ? !!quick : !!(meal && meal.quick);
  D = { quick: qk, id: mode === 'edit' ? meal.id : (mode === 'again' ? meal.id : null), mode, recipe: meal && meal.recipe ? meal.recipe : null,
        rows: meal ? meal.ingredients.map(r => ({ ...r, key: uid() })) : [], timesCooked: meal ? (meal.timesCooked || 1) : 0 };
  $('cookTitle').textContent = qk ? t(mode === 'edit' ? 'editMealT' : 'newMealT') : mode === 'edit' ? t('editMeal') : mode === 'again' ? t('cookAgainT') : t('cookMeal');
  $('cName').value = meal ? meal.name : '';
  $('cPotFull').value = ''; $('cPotEmpty').value = ''; $('cCooked').value = mode === 'edit' && meal && !meal.cookedEstimated ? meal.cookedWeight : '';
  $('cDelete').classList.toggle('hide', mode !== 'edit');
  renderUseUp(mode); drawRecipeBox(); drawRows(); cookStep(true);
  // a Meal (one plate) has no recipe steps and no pot weight: the whole of its ingredients is the meal
  ['recipeBox', 'pasteBtn', 'cWeighLink'].forEach(id => $(id).classList.toggle('hide', qk)); if(qk) $('cWeighBox').classList.add('hide');
  { const lb = document.querySelector('label[for="cName"]'), hint = $('ingHint') || document.querySelector('#cookMain .hint');
    if(lb) lb.textContent = t(qk ? 'qmName' : 'mealName'); $('cName').placeholder = t(qk ? 'qmNamePh' : 'mealNamePh'); if(hint) hint.textContent = t(qk ? 'qmIngHint' : 'ingHint'); }
  if(qk){ $('cLeft').checked = false; $('cLeftWrap').classList.add('hide'); }
  open('ovCook');
}

function drawRows(){
  $('iRows').innerHTML = D.rows.map(r => { const pr = pairOf(r.ref), st = r.ref ? refState(r.ref) : null;
    return `<div class="irow" data-key="${r.key}">
      <button class="ipick ${r.ref ? '' : 'unset'} ${r.ref && r.ref.vague ? 'vague' : ''}" data-pick>${r.ref ? `<span>${esc(r.ref.name)}${r.ref.vague ? `<small>${t('tapChangeV')}</small>` : ''}</span>` : `<span>${esc(r.wanted || t('chooseFood'))}</span>`}</button>
      ${pr ? `<button class="rc ${st === 'cooked' ? 'ck' : ''}" data-rc>${st === 'cooked' ? t('cookedS') : t('raw')}</button>` : ''}
      <div class="igr"><input type="number" inputmode="decimal" step="any" min="0" value="${r.grams ?? ''}" data-g placeholder="0"><i>${r.ref && r.ref.unit === 'ml' ? 'ml' : 'g'}</i></div>
      <button class="irm" data-rm aria-label="${t('delete')}">${svgIcon('x', 16)}</button></div>`; }).join('');
  calcMeal(); updateTake();
}

function openSuggest(){
  SG.sel = new Set(); $('sgIn').value = ''; const rm = remainingToday();
  $('sgLeft').textContent = rm ? t('sgLeft', rm) : t('sgNoTargets'); drawSgChips(); open('ovSuggest');
}

function drawSgChips(){
  const all = [...(ui.sgChips || []), ...SG_DEFAULT[lang === 'el' ? 'el' : 'en']];
  $('sgChips').innerHTML = [...new Set(all)].map(c => `<button class="fchip ${SG.sel.has(c) ? 'on' : ''}" data-sg="${esc(c)}">${esc(c)}</button>`).join('');
}

function addSgChip(){ const v = $('sgIn').value.trim(); if(!v) return; ui.sgChips = [v, ...(ui.sgChips || []).filter(x => x !== v)].slice(0, 16); saveUI(); SG.sel.add(v); $('sgIn').value = ''; drawSgChips(); }

// ---------- tags: raw (light blue) / cooked (light green) ----------
function stTag(state){ return state === 'uncooked' ? `<span class="sttag raw">${t('rawTag')}</span>` : state === 'cooked' ? `<span class="sttag cooked">${t('cookedTag')}</span>` : state === 'ready' ? `<span class="sttag ready">${t('readyTag')}</span>` : ''; }
// "Chicken breast, cooked" → "Chicken breast" (the tag says it instead)
const bareName = n => String(n || '').replace(/,\s*(cooked|raw|uncooked|ready[- ]to[- ]eat|μαγειρεμέν[οηα]|ωμ[όήά])\s*$/i, '');
// a food name as shown: no ", cooked" (the tag says it) and every English word capitalised ("Basmati rice, cooked" → "Basmati Rice")
const foodTitle = n => titleCase(bareName(n));
// the Cooked / Raw tag for a name that had it as a word (or a known state); "ready" foods show no tag here
const nameTag = (n, state) => { const s = state === 'cooked' || state === 'uncooked' ? state : /,\s*(cooked|μαγειρεμέν)/i.test(n || '') ? 'cooked' : /,\s*(raw|uncooked|ωμ)/i.test(n || '') ? 'uncooked' : ''; return s ? stTag(s) : ''; };

function saveOnlineFood(d){
  if(d.barcode){ const ex = foods.find(f => f.barcode === d.barcode); if(ex) return ex; }
  const now = new Date().toISOString(), g = guessType(d.name + ' ' + (d.hint || ''));
  const f = normFood({ id: uid(), name: d.name, brand: d.brand || '', noBrand: !d.brand, barcode: d.barcode || null, cat: g ? g.cat : 'other', sub: g ? g.sub : 'general', unit: d.unit || 'g', state: d.state || 'ready',
    kcal: d.kcal ?? Math.round(d.protein * 4 + d.carbs * 4 + d.fat * 9), protein: d.protein, carbs: d.carbs, fat: d.fat, fiber: d.fiber ?? null, salt: d.salt ?? null, potassium: d.potassium ?? null,
    packs: d.packs || [], usualPack: d.usualPack || null, pieces: d.pieces || 'none', piece: d.piece || null, serving: d.serving || null, sugar: d.sugar, satFat: d.satFat, source: d.source || 'online', createdAt: now, updatedAt: now });
  foods.push(f); saveFoods(); return f;
}

// ---------- fewer pop-ups when saving a food ----------
function trySave(){
  const { name, brand, vals } = readForm();
  if(!name){ toast(t('needName'), undefined, undefined, 'edit'); $('fName').focus(); return; }
  if(vals.protein === null || vals.carbs === null || vals.fat === null){ toast(t('needMacros'), undefined, undefined, 'amount'); return; }
  if(Object.values(vals).some(v => v !== null && (isNaN(v) || v < 0))){ toast(t('numbersOff'), undefined, undefined, 'warning'); return; }
  if(!brand && !F.noBrand) setNoBrand(true);
  if(!F.cat){ const g = guessType(name + ' ' + (F.hint || '')); if(g) setType(g.cat, g.sub, false); else setType('other', 'general', false); }
  if(F.pieces !== 'none' && !num('fPiece')) F.pieceSkipped = true;
  commit();
}

// the old home page is gone (0.7.4.0.5). Kept empty only because gym.js and wire/04-gym.js still call it; delete once they stop.
function renderHome(){}
