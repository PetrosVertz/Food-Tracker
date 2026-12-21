// Exercise Picker V27 (Add Exercise): Upper | All Muscles | Lower on top (tap or drag the highlight), then ONE row of filter pills at a time
// (muscle → head → equipment), two-column exercise cards, global search at the bottom (on top while there is text in it).
// Owner 20 Dec 2026 (exercise menu mock-up v4, mockups/exmenu-current): a see-through pop-up window; the title, Upper | All | Lower and the
// filter row float on frosted glass and the cards scroll behind them; scrolling folds the filter row away; every pill tap animates (a squeeze,
// the old row slides out, the next pills spring in one by one); the chosen muscle or area glows softly on every card's figure. One tap adds and closes; a long press selects several (live workout, workout builder).
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.
// Data: the built-in library + your own exercises (EX()), muscle list EXM (js/excustom.js), history = completed sets in `sessions` (read only).
// Search is ExSearch.query (js/exsearch.js), always over every exercise. Nothing here saves anything except through the callers' own code.

const PK_STEP = 72;                                    // cards drawn at once in one long list (Show More adds the next 72)
PK = { cb: null, hist: new Map() };   // declared in js/data/config.js (shared state)
let PK_ST = 0;                                         // the filter row change waiting for the pill's press to show (a new tap replaces it)
const pkReduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pkName = k => k === 'abductors' ? t('pkAbd') : exTitle(ML(k));
const pkHeadsOf = m => exmHasHeads(m) ? exmHeads(m) : [];
// readable text on a coloured pill (V27): near-black on light colours, white on dark ones
function pkInk(hex){
  const v = String(hex || '').replace('#', ''); if(v.length !== 6) return '#fff';
  const c = [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
  const L = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; return (L + .05) / .05 >= 1.05 / (L + .05) ? '#171a1c' : '#fff';
}
// completed sets per exercise (and when it was last done): the only thing "most used" is built from
function pkHistory(){
  const m = new Map();
  (Array.isArray(sessions) ? sessions : []).forEach(s => { const at = Date.parse(s.start || s.date || '') || 0;
    (s.exercises || []).forEach(x => { const n = (x.sets || []).filter(z => z && z.done).length; if(!n || !x.exId) return;
      const o = m.get(x.exId) || { n: 0, at: 0 }; o.n += n; if(at > o.at) o.at = at; m.set(x.exId, o); }); });
  return m;
}
// a fixed "random" order for people with no history yet: the same every time, but mixed across muscles and equipment
const pkDisc = id => { let h = 2166136261; for(let i = 0; i < id.length; i++){ h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// ---------- open / close ----------
// cb(id) adds the exercise. Petros: one tap adds it and closes the picker. o.multi (live workout, workout builder): a long press on a
// card starts Select mode instead; then taps select / unselect and Add (N) adds them all, in the order chosen (cb once per exercise,
// then o.done(ids) if given). o.muscle / o.group open straight at that muscle (Gym Coach › Replace).
function openExPick(cb, o){
  o = o || {}; pkCancelAnim();
  const m = EXM[o.muscle] ? o.muscle : EXM[o.group] && o.group !== 'abductors' ? o.group : null;
  PK = { cb, multi: !!o.multi, done: o.done || null, sel: [], selOn: false, region: m ? exmRegion(m) : 'all', muscle: m, head: null, eq: null,
    step: m ? (pkHeadsOf(m).length ? 'head' : 'equipment') : 'region', limit: PK_STEP, q: '', last: null, hist: pkHistory() };
  if(!m && o.group === 'arms') PK.region = 'up';
  $('exSearch').value = ''; pkClr(); pkToastHide(); pkSelBar();
  const wk = !m && o.multi ? pkWarmKey() : null; if(!(wk && PK_WARMED === wk)){ PK_QUIET = true; try{ pkDraw(); } finally{ PK_QUIET = false; } } PK_WARMED = null;   // the menu built in the background is reused when nothing changed
  PK_FADE = false; $('pkFil').classList.remove('compact'); pkReg().classList.remove('tuck');   // a new menu starts with Upper | All | Lower showing
  open('ovExPick'); pkFit(); $('pkBody').scrollTop = 0; pkSegPut(false); pkHead(false);
}
// phone smoothness (owner, 2026-11-30): build the exercise menu once while nothing else happens (the window stays closed, so nothing is laid out),
// so the first swipe up into it does not stall while the phone prepares that code for the first time
let PK_WARMED = null;   // the key of the menu drawn in the background (null = must be drawn when it opens)
const pkWarmKey = () => [...pkHave()].sort().join(',') + '|' + (typeof lang !== 'undefined' ? lang : '');
let PK_QUIET = false;   // 2026-12-16: the menu drawn as it opens (or ahead, out of sight) shows its cards at once: no fade-in while it slides up
function pkPrewarm(){ if($('ovExPick').classList.contains('open')) return; const was = PK; PK_QUIET = true;
  try { PK = { cb: () => {}, multi: true, done: null, sel: [], selOn: false, region: 'all', muscle: null, head: null, eq: null, step: 'region', limit: PK_STEP, q: '', last: null, hist: pkHistory() }; pkDraw(); PK_WARMED = pkWarmKey(); $('exSearch').value = ''; $('pkBody').scrollTop = 0; }
  catch(e){ PK_WARMED = null; } finally { PK = was; PK_QUIET = false; } }
// the window always matches the visible screen, so the search strip sits right above the keyboard while typing
function pkFit(){ const ov = $('ovExPick'), vv = window.visualViewport; if(!vv || !ov.classList.contains('open')) return;
  ov.style.setProperty('--pkvh', vv.height + 'px'); ov.style.setProperty('--pkvt', vv.offsetTop + 'px'); ov.classList.toggle('kb', vv.height < innerHeight * .8); }
// exercises already in the workout this picker adds to
function pkHave(){ const op = id => $(id).classList.contains('open');
  const l = op('ovHistEdit') && HE ? HE.d.exercises : op('ovTpl') && TP ? TP.exercises : active && op('ovSession') ? active.exercises : [];
  return new Set(l.map(e => e.exId)); }
// Back / Escape: a search is cleared first, then Select mode ends; otherwise the window closes (ui.js goBack)
function pkBack(){ if($('exSearch').value){ $('exSearch').value = ''; pkSearch(); return true; } if(PK.selOn){ pkSelEnd(); return true; } return false; }

// ---------- which exercises, in which order ----------
function pkHits(x, m, head){
  if(x.custom){ const s = cxSpec(x); if(!s.mus.includes(m)) return false; if(!head) return true; const mine = s.heads.filter(h => exmHeads(m).includes(h)); return !mine.length || mine.includes(head); }
  return head ? (+(x.mu || {})[head] || 0) >= 25 : exmUse(x, m) >= 25;
}
const pkGrouped = () => !PK.q && !PK.muscle && (PK.region !== 'all' || !!PK.eq);
function pkList(){
  const H = PK.hist, h = id => H.get(id) || { n: 0, at: 0 }, hist = (a, b) => h(b.id).n - h(a.id).n || h(b.id).at - h(a.id).at;
  const use = (x, k) => { const v = x.custom ? null : PK.head && k === PK.muscle ? +(x.mu || {})[PK.head] || 0 : exmUse(x, k); return v == null ? -1 : v; };
  const byName = (a, b) => exName(a).localeCompare(exName(b));
  if(PK.q){
    const r = ExSearch.query(PK.q, { list: EX(), lang, sessions });
    PK.same = {}; r.items.forEach(i => { if(i.same) PK.same[i.id] = i.same; });   // owner 20 Dec 2026: a merged name that found this exercise → "Same As …"
    return { mode: 'search', items: r.items.map(i => i.x).filter(Boolean) };
  }
  let l = EX();
  if(PK.region !== 'all') l = l.filter(x => exmRegion(exmOf(x)) === PK.region);
  if(PK.muscle) l = l.filter(x => pkHits(x, PK.muscle, PK.head));
  if(PK.eq) l = l.filter(x => x.e === PK.eq);
  if(pkGrouped()){
    const bins = new Map(); l.forEach(x => { const k = exmOf(x); if(!bins.has(k)) bins.set(k, []); bins.get(k).push(x); });
    const order = [...EXM_UP, ...EXM_LOW], rank = k => { const i = order.indexOf(k); return i < 0 ? 99 : i; };
    const groups = [...bins.keys()].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
      .map(k => ({ k, items: bins.get(k).sort((a, b) => use(b, k) - use(a, k) || hist(a, b) || byName(a, b)) }));
    return { mode: 'grouped', groups, n: l.length };
  }
  if(PK.muscle) return { mode: 'flat', items: l.slice().sort((a, b) => use(b, PK.muscle) - use(a, PK.muscle) || hist(a, b) || byName(a, b)) };
  // everything: your most-done exercises first (completed sets, then the latest); the rest in the fixed discovery order, your own newest first
  const ci = new Map(exCustom.map((c, i) => [c.id, i]));
  return { mode: 'flat', items: l.slice().sort((a, b) => hist(a, b) || (ci.has(b.id) ? ci.get(b.id) : -1) - (ci.has(a.id) ? ci.get(a.id) : -1) || pkDisc(a.id) - pkDisc(b.id)) };
}

// ---------- the filter strip ----------
// owner 20 Dec 2026: no Filters / path line under the strip any more; at the equipment step the chosen muscle · area sits on the title row
function pkChosen(){
  return [PK.muscle && [pkName(PK.muscle), gymInk(exmCol(PK.muscle))], PK.head && [pkName(PK.head), gymInk(HEAD_COL[PK.head] || exmCol(PK.muscle))]].filter(Boolean)
    .map(([v, c]) => `<span style="color:${c}">${esc(v)}</span>`).join('<i aria-hidden="true">·</i>');
}
function pkPills(){
  const st = PK.step, all = [['all', t('all')]];
  let opts = [], sel = 'all';
  if(st === 'muscle'){ opts = all.concat((PK.region === 'all' ? [...EXM_UP, ...EXM_LOW] : PK.region === 'up' ? EXM_UP : EXM_LOW).map(k => [k, pkName(k)])); sel = PK.muscle || 'all'; }
  else if(st === 'head'){ opts = all.concat(pkHeadsOf(PK.muscle).map(k => [k, pkName(k)])); sel = PK.head || 'all'; }
  else if(st === 'equipment'){ opts = all.concat(EQ_ORDER.map(e => [e, exTitle(EL(e))])); sel = PK.eq || 'all'; }
  return opts.map(([v, l]) => {
    const dot = st === 'muscle' && v !== 'all' ? exmCol(v) : st === 'head' ? (v === 'all' ? exmCol(PK.muscle) : HEAD_COL[v]) : null, eq = st === 'equipment' && v !== 'all' ? EQ_COL[v] : null;
    const col = dot || eq || exmCol(PK.muscle || 'other'), on = v === sel;
    const cls = ['pkpill', on ? 'sel' : '', v === 'all' ? 'all' : '', st === 'head' ? 'head' : '', st === 'muscle' && v !== 'all' ? 'mus' : '', st === 'equipment' ? 'eq' : ''].filter(Boolean).join(' ');
    return `<button type="button" class="${cls}" data-c="${st}" data-v="${v}" aria-pressed="${on}" style="--dc:${dot || 'transparent'};--pc:${col};--sink:${pkInk(col)}">${eq ? `<span class="pkpi" aria-hidden="true">${eqIcon(v, 16)}</span>` : ''}<span class="pkpl">${esc(l)}</span>${dot ? '<span class="pkdot" aria-hidden="true"></span>' : ''}</button>`;
  }).join('');
}
function pkDrawFilters(keep){
  const st = PK.step, sl = keep && $('pkRail') ? $('pkRail').scrollLeft : null;
  pkSegMark();
  const title = { muscle: 'pkChoose', head: 'pkChooseArea', equipment: 'pkChooseEq' }[st];
  const right = st === 'muscle' || st === 'head' ? `<button type="button" class="pkgo" data-goto="equipment">${esc(t('pkEqGo'))}${svgIcon('chevR', 11, 2.6)}</button>`
    : st === 'equipment' && PK.muscle ? `<span class="pksum">${pkChosen()}</span>` : '';
  $('pkStt').innerHTML = title ? `<strong>${esc(t(title))}${st === 'equipment' ? `<small>${esc(t('pkOptional'))}</small>` : ''}</strong>${right}` : '';
  $('pkStt').classList.toggle('hide', !title);
  $('pkOpts').innerHTML = st === 'region' ? `<button type="button" class="pkreopen" data-goto="muscle">${esc(t('pkChoose'))}${svgIcon('chevR', 13, 2.6)}</button>`
    : title ? `<div class="pkrow"><button type="button" class="pkpback" data-pkback aria-label="${esc(t('pkPrev'))}">${svgIcon('back', 22, 2.5)}</button><div class="pkrail" id="pkRail">${pkPills()}</div></div>` : '';
  const rail = $('pkRail'); if(!rail) return;
  if(sl != null){ rail.scrollLeft = sl; return; }   // the same row redrawn (an equipment pill): it stays where the finger left it
  const s = rail.querySelector('.sel'); if(s && rail.scrollWidth > rail.clientWidth) rail.scrollLeft = Math.max(0, s.offsetLeft - rail.offsetLeft - 8);
}
// owner 21 Dec 2026 (video): Upper | All | Lower tucks away like every other tab pill (shared pillTuck in js/ui.js: scrolling down past 56 px
// slides it up and fades it, a small scroll up, the top or a tap on the title brings it back). The frost then shrinks to the title row.
const pkReg = () => $('pkHd').querySelector('.pkreg');
function pkTuckHost(){ return PK.q || $('ovExPick').classList.contains('pksearching') ? null : [pkReg(), 'tuck', () => pkHead(false)]; }
// the floating header: ONE read of its sizes, then the filter row's height, the frosted glass's lower edge (--gb: only its soft mask edge glides, the glass never moves) and where
// the list starts (--pkhh). When the list's start moves while it sits at the top, it glides there (FLIP on #pkIn: transform only).
let PK_HH = 0, PK_FADE = false, PK_FP = null;
function pkHead(flip){
  const ov = $('ovExPick'), hd = $('pkHd'), st = $('pkStage'), fil = $('pkFil'), body = $('pkBody'), op = $('pkOpts');
  if(PK.q || ov.classList.contains('pksearching')) return;   // the header steps aside while searching (CSS)
  const top = hd.querySelector('.pktop').offsetHeight; if(!top) return;   // not on screen yet (drawn ahead, closed): measured again when it opens
  if(PK_FP == null){ const c = getComputedStyle(fil); PK_FP = (parseFloat(c.paddingTop) || 0) + (parseFloat(c.paddingBottom) || 0); }
  const reg = hd.querySelector('.pkreg').offsetHeight, nat = op.offsetTop + op.offsetHeight, shown = fil.classList.contains('compact') ? 0 : nat;
  st.style.height = shown + 'px';
  const tk = hd.querySelector('.pkreg').classList.contains('tuck');   // Upper | All | Lower tucked away: the frost covers the title row only
  hd.style.setProperty('--gb', (top + (tk ? 0 : reg + PK_FP + shown) + (PK_FADE ? 26 : 0)) + 'px');   // + 26 once the list is under it: the frost fades out softly
  const full = top + reg + PK_FP + nat + 4;
  if(full === PK_HH) return;
  const d = PK_HH ? PK_HH - full : 0; PK_HH = full; body.style.setProperty('--pkhh', full + 'px');
  PK_FA.forEach(a => a.cancel()); PK_FA = [];
  if(flip && d && !pkReduce() && body.scrollTop < 4 && ov.classList.contains('open') && $('pkIn').animate){
    // owner 2026-12-21 video (iPhone): moving the whole list (#pkIn, thousands of px of body figures) made the phone draw all of it first, so the
    // glide was lost in a stall. Only the parts on screen glide now; 'add' keeps a card's own rise (pkCardIn) on top of it.
    const lim = innerHeight + Math.abs(d);
    for(const el of $('pkIn').querySelectorAll('.pkrtop,#pkHold:not(.hide),.pksech,.pkcard')){
      if(el.getBoundingClientRect().top > lim) break;
      PK_FA.push(el.animate([{ transform: `translate3d(0,${d}px,0)` }, { transform: 'translate3d(0,0,0)' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)', composite: 'add' })); } }
}
let PK_FA = [];   // the glides pkHead started (a new change cancels them)
function pkFold(f){ const fil = $('pkFil'); if(fil.classList.contains('compact') === f) return; fil.classList.toggle('compact', f); pkHead(false); }
// a new filter row: the old one slides out (a copy that can't be tapped), the new pills spring in one after another (dir 1 forward, -1 back,
// 0 = drawn in place). Transform and opacity only.
let PK_SK = '';
function pkStageSwap(dir){
  const st = $('pkStage'), key = [PK.step, PK.region, PK.muscle].join('|'), same = key === PK_SK;
  const move = !!dir && !same && !pkReduce() && !!st.animate && !PK.q && !$('pkFil').classList.contains('compact') && $('ovExPick').classList.contains('open');
  st.querySelectorAll(':scope>.pklay').forEach(l => l.remove());
  let old = null, osl = 0;
  if(move){ old = document.createElement('div'); old.className = 'pklay'; old.setAttribute('aria-hidden', 'true'); old.inert = true; osl = $('pkRail') ? $('pkRail').scrollLeft : 0;
    [...st.children].forEach(c => old.appendChild(c.cloneNode(true)));
    old.querySelectorAll('[id],[data-c],[data-goto],[data-pkback]').forEach(e => { ['id', 'data-c', 'data-goto', 'data-pkback'].forEach(a => e.removeAttribute(a)); }); }
  pkDrawFilters(same); PK_SK = key; pkHead(true);
  if(!move) return;
  const kids = [...st.querySelectorAll(':scope>.pkstt,#pkOpts .pkreopen,#pkOpts .pkpback,#pkRail>*')];   // the new row only (before the old copy goes on top)
  st.appendChild(old); const orail = old.querySelector('.pkrail'); if(orail) orail.scrollLeft = osl;
  old.animate([{ transform: 'translate3d(0,0,0)', opacity: 1 }, { transform: `translate3d(${-32 * dir}px,0,0)`, opacity: 0 }], { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).onfinish = () => old.remove();
  kids.forEach((k, i) => k.animate([{ transform: `translate3d(${34 * dir}px,0,0) scale(.86)`, opacity: 0 }, { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }],
    { duration: 380, delay: 60 + Math.min(i, 8) * 32, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'backwards' }));
}
// a pressed pill: a quick squeeze and a pop as its colour fills in (shown at once; the row changes after it)
function pkPress1(b){ if(!b || pkReduce() || !b.animate) return; b.animate([{ transform: 'scale(1)' }, { transform: 'scale(.88)', offset: .35 }, { transform: 'scale(1.07)', offset: .7 }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); }
function pkMarkPill(b){ const r = b.closest('.pkrail'); if(!r) return; r.querySelectorAll('.pkpill').forEach(p => { const on = p === b; p.classList.toggle('sel', on); p.setAttribute('aria-pressed', String(on)); }); }

// ---------- the cards ----------
function pkArt(x){
  if(!x) return '';
  const mu = x.custom ? Object.fromEntries(Object.keys(x.mu || {}).map(h => [h, 100])) : x.mu;   // your own: the chosen muscles lit evenly (no made-up shares)
  return miniMap({ id: x.id, mu }, true);   // the RECOVERY+ figure, cut to the card (raExerciseSVG in js/recovery-anatomy.js)
}
let PK_CN = 0;   // cards drawn so far in this list (pkDrawResults)
function pkCard(x, k, have, i){
  const nm = exName(x), inW = have.has(x.id), focus = PK.head && k === PK.muscle ? PK.head : k;
  const use = x.custom ? t('pkCustom') : t('muUse', { p: Math.round(HEADS[focus] && !EXM[focus] ? +(x.mu || {})[focus] || 0 : exmUse(x, focus)) });
  const badge = x.custom ? `<span class="pkpuz" role="img" aria-label="${esc(t('pkCustomL'))}">${gymIco('puzzle', 18, 1.9)}</span>`
    : `<button type="button" class="pkinfo" data-exinfo="${x.id}" aria-label="${esc(t('pkInfoL', { n: nm }))}">${svgIcon('info', 18, 2)}</button>`;
  const si = PK.sel ? PK.sel.indexOf(x.id) : -1;
  const still = PK_CN++ >= 8 ? ' pkst' : '';   // only the first cards (what fits on screen) rise in; the rest are simply there (2026-12-21 iPhone video)
  return `<div class="pkcard${inW ? ' added' : ''}${si > -1 ? ' sel' : ''}${still}" data-ex="${x.id}" role="button" tabindex="0" aria-label="${esc(t('pkAddL', { n: nm }))}"${PK.selOn ? ` aria-pressed="${si > -1}"` : ''} style="--i:${Math.min(i, 9)}">`
    + `<span class="pksn" aria-hidden="true">${si > -1 ? si + 1 : ''}</span>`
    + `<div class="pkctop"><span class="pkeq" style="color:${gymInk(EQ_COL[x.e] || '#8b949c')}">${eqIcon(x.e, 14)}<span>${esc(exTitle(EL(x.e)))}</span></span>${badge}</div>`
    + `<div class="pkart" data-art="${x.id}" aria-hidden="true"></div>`
    + `<div class="pkcbot"><span class="pkname">${esc(nm)}</span>${PK.q && PK.same && PK.same[x.id] ? `<span class="pksame">${esc(t('exSame', { n: exTitle(PK.same[x.id]) }))}</span>` : ''}${use ? `<span class="pkuse">${esc(use)}</span>` : ''}${inW ? `<span class="pkin" aria-hidden="true">${svgIcon('check', 12, 3)}</span>` : ''}</div></div>`;
}
// owner 20 Dec 2026: the chosen muscle (or one area of it) slowly brightens and fades on every card's figure, so you see what the filter picked.
// A light copy of only those regions lies over the figure and only its opacity moves, on one shared clock (every card pulses together).
const pkGlowHeads = () => PK.q ? null : PK.head ? [PK.head] : PK.muscle && EXM[PK.muscle] ? exmHeads(PK.muscle) : null;
const pkLite = hex => { const v = String(hex || '').replace('#', ''); if(!/^[0-9a-f]{6}$/i.test(v)) return '#ffffff';
  return '#' + [0, 2, 4].map(i => { const c = parseInt(v.slice(i, i + 2), 16); return Math.round(c + (255 - c) * .45).toString(16).padStart(2, '0'); }).join(''); };
function pkArtFill(el){
  el.innerHTML = pkArt(exById(el.dataset.art));
  const hs = pkGlowHeads(), svg = el.firstElementChild; if(!hs || !svg || !svg.classList.contains('ra-svg')) return;
  const set = new Set(hs), ps = [...svg.querySelectorAll('path[data-h]')].filter(q => set.has(q.dataset.h)); if(!ps.length) return;
  el.insertAdjacentHTML('beforeend', `<svg class="pkglow" viewBox="${svg.getAttribute('viewBox')}" width="${svg.getAttribute('width')}" height="${svg.getAttribute('height')}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">`
    + ps.map(q => `<path d="${q.getAttribute('d')}" fill="${pkLite(HEAD_COL[q.dataset.h])}"/>`).join('') + '</svg>');
  const g = el.lastElementChild; if(pkReduce() || !g.animate) return;
  const E = 'cubic-bezier(.45,0,.55,1)', a = g.animate([{ opacity: 0, easing: E }, { opacity: .85, offset: .5, easing: E }, { opacity: 0 }], { duration: 2600, iterations: Infinity });
  try { a.startTime = 0; } catch(e){}
}
let PK_IO = null;
function pkArtWatch(){
  const box = $('pkGrid'), arts = box.querySelectorAll('.pkart');
  if(!('IntersectionObserver' in window)){ arts.forEach(pkArtFill); return; }
  // only the cards near the screen carry their body drawing (each is a full anatomy figure); far ones are emptied again
  if(!PK_IO) PK_IO = new IntersectionObserver(es => es.forEach(e => { const el = e.target;
    if(e.isIntersecting){ if(!el.firstChild) pkArtFill(el); } else if(el.firstChild) el.textContent = ''; }), { root: $('pkBody'), rootMargin: '600px 0px' });
  PK_IO.disconnect(); arts.forEach((el, i) => { if(i < 6 && !el.firstChild) pkArtFill(el); PK_IO.observe(el); });   // the first rows are drawn at once (2026-12-16 video: empty tiles while the menu rose)
}
function pkDrawResults(){
  const L = pkList(), have = pkHave(), grid = $('pkGrid');
  const n = L.mode === 'grouped' ? L.n : L.items.length, H = PK.hist;
  $('pkRLabel').textContent = t(L.mode === 'search' ? 'pkSearchRes' : L.mode === 'grouped' ? 'pkByMuscle' : 'pkExercises');
  $('pkMeta').innerHTML = `<b>${esc(t(n === 1 ? 'pkCount1' : 'pkCount', { n }))}</b><span>${esc(t(L.mode === 'search' ? 'pkBest' : L.mode === 'grouped' ? 'pkHigh' : PK.muscle ? 'pkUsageFirst' : H.size ? 'pkMostSets' : 'pkDiscover'))}</span>`;
  let html = '', more = 0; PK_CN = 0;
  if(!n) html = `<div class="pkempty"><b>${esc(t('pkNoMatch'))}</b>${esc(t('pkNoMatchSub'))}</div>`;
  else if(L.mode === 'grouped') html = L.groups.map(g => `<section class="pksec" style="--sc:${gymInk(exmCol(g.k))}"><div class="pksech"><strong>${esc(g.k === 'other' ? t('pkOther') : pkName(g.k))}</strong><span>${esc(t(g.items.length === 1 ? 'pkCount1' : 'pkCount', { n: g.items.length }))}</span></div>`
    + `<div class="pkgrid">${g.items.map((x, i) => pkCard(x, g.k, have, i)).join('')}</div></section>`).join('');
  else { const show = L.items.slice(0, PK.limit); more = L.items.length - show.length; html = `<div class="pkgrid">${show.map((x, i) => pkCard(x, PK.muscle || exmOf(x), have, i)).join('')}</div>`; }
  grid.innerHTML = html; grid.classList.toggle('grouped', L.mode === 'grouped'); grid.classList.toggle('pkquiet', PK_QUIET);
  $('pkMore').classList.toggle('hide', !more); if(more) $('pkMore').textContent = t('pkMore', { n: more });
  $('pkHold').classList.toggle('hide', !PK.multi || !n); $('pkHold').classList.toggle('off', !!PK.selOn);   // Select mode only fades the hint (its line stays: the list never jumps)
  pkArtWatch();
}
function pkDraw(){ pkStageSwap(0); pkDrawResults(); }
const drawExPick = pkDraw;   // the old name (docs/architecture/module-map.md)

// ---------- choosing filters ----------
// owner 20 Dec 2026 (mock-up v3): the list follows a tap at once; the filter row changes after the pill's press has shown (170 ms)
function pkChoose(st, v){
  if(st === 'muscle'){ if(v === 'all'){ PK.muscle = null; PK.head = null; PK.step = 'muscle'; } else { PK.muscle = v; PK.head = null; PK.step = pkHeadsOf(v).length ? 'head' : 'equipment'; } }
  else if(st === 'head'){ PK.head = v === 'all' ? null : v; PK.step = 'equipment'; }
  else if(st === 'equipment') PK.eq = v === 'all' ? null : v;   // the equipment row stays, with its pill chosen
  PK.limit = PK_STEP; pkTop(); pkDrawResults();
}
const pkTop = () => { $('pkBody').scrollTop = 0; PK_FADE = false; pkReg().classList.remove('tuck'); pkFold(false); };
function pkCancelAnim(){ clearTimeout(PK_ST); PK_ST = 0; const st = $('pkStage'); if(st) st.querySelectorAll(':scope>.pklay').forEach(l => l.remove()); }
function pkPickPill(st, v, btn){
  pkCancelAnim(); Phone.haptic(); pkMarkPill(btn); pkPress1(btn);
  const was = PK.step + '|' + PK.muscle; pkChoose(st, v);
  const dir = st === 'equipment' || was === PK.step + '|' + PK.muscle ? 0 : v === 'all' ? -1 : 1;
  if(pkReduce()){ pkStageSwap(dir); return; }
  PK_ST = setTimeout(() => { PK_ST = 0; pkStageSwap(dir); }, 170);
}
function pkJump(st){ pkCancelAnim(); PK.step = st; pkTop(); pkStageSwap(1); }
function pkExpand(){ pkCancelAnim(); PK.step = 'muscle'; pkTop(); pkStageSwap(1); }
// the back chevron: one step back, and that step's choice (and what depended on it) is cleared
function pkStepBack(){ pkCancelAnim(); pkStepBack0(); pkStageSwap(-1); }
function pkStepBack0(){
  if(PK.step === 'equipment'){ PK.eq = null;
    if(PK.muscle && pkHeadsOf(PK.muscle).length){ PK.head = null; PK.step = 'head'; }
    else if(PK.muscle){ PK.muscle = null; PK.head = null; PK.step = 'muscle'; }
    else if(PK.region !== 'all'){ PK.region = 'all'; PK.step = 'muscle'; }
    else PK.step = 'muscle'; }
  else if(PK.step === 'head'){ PK.muscle = null; PK.head = null; PK.eq = null; PK.step = 'muscle'; }
  else { PK.region = 'all'; PK.muscle = null; PK.head = null; PK.eq = null; PK.step = 'region'; }
  PK.limit = PK_STEP; pkTop(); pkDrawResults(); pkSegPut(true);
}
function pkReset(){ pkCancelAnim(); pkReset0(); }
function pkReset0(){ Object.assign(PK, { region: 'all', muscle: null, head: null, eq: null, step: 'region', limit: PK_STEP, q: '' });
  $('exSearch').value = ''; pkClr(); pkTop(); pkDrawResults(); pkSegPut(true); pkStageSwap(-1); }
function pkRegion(r){
  if(r === PK.region && PK.step !== 'region'){ pkSegPut(true); return; }
  const dir = PK_REG.indexOf(r) >= PK_REG.indexOf(PK.region) ? 1 : -1;
  pkCancelAnim(); Phone.haptic(); Object.assign(PK, { region: r, muscle: null, head: null, step: 'muscle', limit: PK_STEP });
  pkTop(); pkDrawResults(); pkSegPut(true); pkStageSwap(dir);
}

// ---------- Upper | All Muscles | Lower: the highlight glides to a tap, and follows a finger 1:1 when dragged (shared drag helper) ----------
const PK_REG = ['up', 'all', 'low'];
function pkSegMark(){ document.querySelectorAll('#pkRegion [data-r]').forEach(b => { const on = b.dataset.r === PK.region; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); }
function pkSegPut(smooth){ const ind = $('pkInd'); if(!ind) return; ind.getAnimations().forEach(a => a.cancel()); ind.classList.toggle('still', !smooth); ind.style.transform = ''; ind.style.setProperty('--i', PK_REG.indexOf(PK.region)); pkSegMark(); }
function pkSegSetup(){
  const seg = $('pkRegion'), ind = $('pkInd'); let w = 0, base = 0;
  seg.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if(b) pkRegion(b.dataset.r); });
  dragger(seg, { axis: 'x', slop: 6,
    start: () => { ind.getAnimations().forEach(a => a.cancel()); w = ind.offsetWidth || 1; base = PK_REG.indexOf(PK.region) * w; ind.classList.add('still'); },
    move: s => { const x = Math.max(0, Math.min(2 * w, base + s.dx)); ind.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      const k = Math.round(x / w); seg.querySelectorAll('[data-r]').forEach((b, i) => b.classList.toggle('on', i === k)); },
    end: (s, ok) => { const x = Math.max(0, Math.min(2 * w, base + s.dx)), from = PK_REG.indexOf(PK.region);
      let k = Math.round(x / w); if(ok && Math.abs(s.vx) > .45 && Math.abs(s.dx) > 12) k = Math.max(0, Math.min(2, from + Math.sign(s.vx)));   // a flick: one step that way
      if(!ok) k = from;
      const a = springTo(ind, { x }, { x: k * w }, { x: s.vx }, { k: 320, damp: .9, fill: 'forwards' });
      a.onfinish = () => { a.cancel(); ind.style.transform = ''; ind.style.setProperty('--i', k); };
      ind.style.setProperty('--i', k);
      if(PK_REG[k] !== PK.region) pkRegion(PK_REG[k]); else pkSegMark(); } });
}

// ---------- adding (Petros): one tap adds and closes; a long press starts Select mode, Add (N) adds them all ----------
let PK_TT = 0;
function pkToast(msg){
  const el = $('pkToast'); el.querySelector('.pktm').innerHTML = `<span>${esc(msg)}</span>`;
  el.classList.add('show'); clearTimeout(PK_TT); PK_TT = setTimeout(pkToastHide, 3200);
}
function pkToastHide(){ clearTimeout(PK_TT); $('pkToast').classList.remove('show'); }
function pkPick(id){
  const x = exById(id); if(!x || !PK.cb) return;
  if(PK.selOn){ pkSelToggle(id); return; }
  if(PK.multi && pkHave().has(id)){ Phone.haptic(); pkToast(t('pkHave')); return; }
  Phone.haptic(); const cb = PK.cb, done = PK.done; pkFinish(); cb(id); if(done) done([id]);
}
// added: the window's work is done, so its search text is not brought back as a draft next time (js/draft.js)
function pkFinish(){ Draft.commit('ovExPick'); $('exSearch').value = ''; pkClr(); close('ovExPick'); }
// Select mode: the cards keep their order number; the bar at the bottom shows Cancel and Add (N)
function pkSelStart(id){
  if(!PK.multi || !PK.cb || PK.selOn) return;
  if(pkHave().has(id)){ Phone.haptic(); pkToast(t('pkHave')); return; }
  PK.selOn = true; PK.sel = [id]; Phone.haptic(); pkToastHide(); pkMarkSel(); pkSelBar(); $('pkHold').classList.add('off');
}
function pkSelToggle(id){
  const i = PK.sel.indexOf(id);
  if(i > -1) PK.sel.splice(i, 1); else if(pkHave().has(id)){ Phone.haptic(); pkToast(t('pkHave')); return; } else PK.sel.push(id);
  Phone.haptic(); pkMarkSel(); pkSelBar();
}
function pkSelEnd(){ PK.selOn = false; PK.sel = []; pkMarkSel(); pkSelBar(); $('pkHold').classList.remove('off'); }   // the hint comes back (2026-12-16 video: it stayed gone)
function pkSelAdd(){
  const ids = PK.sel.filter(id => exById(id)); if(!ids.length) return;
  const cb = PK.cb, done = PK.done; PK.selOn = false; PK.sel = []; pkSelBar(); Phone.haptic();
  pkFinish(); ids.forEach(id => cb(id)); if(done) done(ids);
}
function pkSelBar(){
  const bar = $('pkSelBar'), on = !!(PK.selOn), n = on ? PK.sel.length : 0;
  $('ovExPick').classList.toggle('pkselect', on); bar.classList.toggle('show', on); bar.setAttribute('aria-hidden', String(!on));
  $('pkSelN').textContent = t(n === 1 ? 'pkSel1' : 'pkSelN', { n });
  const add = $('pkSelAdd'); add.textContent = t('pkSelAdd', { n }); add.disabled = !n;
  const dn = $('pkDone'); if(dn){ dn.classList.toggle('hide', !on || !PK.q); dn.textContent = n ? t('pkDoneN', { n }) : t('done'); }   // 0.8: while searching, Done sits top right
}
// only the order numbers and outlines change (no redraw, no lost scroll)
function pkMarkSel(){
  $('pkGrid').querySelectorAll('.pkcard[data-ex]').forEach(c => { const i = PK.selOn ? PK.sel.indexOf(c.dataset.ex) : -1;
    c.classList.toggle('sel', i > -1); c.querySelector('.pksn').textContent = i > -1 ? i + 1 : '';
    if(PK.selOn) c.setAttribute('aria-pressed', String(i > -1)); else c.removeAttribute('aria-pressed'); });
}
// a long press: the finger stays put for 450 ms (a scroll or a drag cancels it); the tap that follows is swallowed
function pkLongPress(body){
  let tm = 0, x0 = 0, y0 = 0, st0 = 0, card = null; PK.ate = false;
  const stop = () => { clearTimeout(tm); tm = 0; if(card) card.classList.remove('pressing'); card = null; };
  body.addEventListener('pointerdown', e => { stop(); PK.ate = false; if(!PK.multi || PK.selOn || e.button > 0) return;
    const c = e.target.closest('.pkcard[data-ex]'); if(!c || e.target.closest('[data-exinfo]')) return;
    card = c; x0 = e.clientX; y0 = e.clientY; st0 = body.scrollTop; c.classList.add('pressing');
    tm = setTimeout(() => { const id = card && card.dataset.ex; stop(); if(!id) return; PK.ate = true; pkSelStart(id); }, 450); }, { passive: true });
  body.addEventListener('pointermove', e => { if(tm && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) stop(); }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(k => body.addEventListener(k, () => { if(tm) stop(); }, { passive: true }));
  body.addEventListener('scroll', () => { if(tm && Math.abs(body.scrollTop - st0) > 8) stop(); }, { passive: true });   // the list really moved
  body.addEventListener('contextmenu', e => { if(e.target.closest('.pkcard')) e.preventDefault(); });
}

// the press animation (.pr) belongs to a real tap only: it waits 70 ms and is dropped as soon as the finger moves or the list scrolls, so a
// swipe never flashes a tile and never ends in a pick (PK.moved is read by the click handler)
function pkPress(body){
  let tm = 0, card = null, x0 = 0, y0 = 0;
  const off = () => { clearTimeout(tm); tm = 0; if(card) card.classList.remove('pr'); card = null; };
  body.addEventListener('pointerdown', e => { off(); PK.moved = false; if(e.button > 0) return;
    const c = e.target.closest('.pkcard[data-ex]'); if(!c || e.target.closest('[data-exinfo]')) return;
    card = c; x0 = e.clientX; y0 = e.clientY; tm = setTimeout(() => { tm = 0; if(card) card.classList.add('pr'); }, 70); }, { passive: true });
  body.addEventListener('pointermove', e => { if(card && Math.hypot(e.clientX - x0, e.clientY - y0) > 8){ PK.moved = true; off(); } }, { passive: true });
  body.addEventListener('pointerup', () => { if(card && !card.classList.contains('pr')) card.classList.add('pr'); const c = card; card = null; clearTimeout(tm); if(c) setTimeout(() => c.classList.remove('pr'), 140); }, { passive: true });
  body.addEventListener('pointercancel', () => { PK.moved = true; off(); }, { passive: true });
  body.addEventListener('scroll', off, { passive: true });
}

// ---------- search: always over every exercise (filters are kept for when the box is cleared) ----------
// 0.8 (24 Nov): the search bar stays docked right above the keyboard (pkFit follows the visible screen). Once typing starts, the results panel
// slides up over the picker and fills everything above the bar; clearing the box (or Done on the keyboard) slides it back down.
function pkClr(){ const on = !!$('exSearch').value, ov = $('ovExPick'), was = ov.classList.contains('pksearching'); $('pkClr').classList.toggle('hide', !on);
  if(on === was) return;
  const body = $('pkBody'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; body.getAnimations().forEach(a => a.cancel());
  if(on){ ov.classList.add('pksearching'); if(!reduce && body.animate) body.animate([{ transform: 'translate3d(0,100%,0)', opacity: .4 }, { transform: 'translate3d(0,0,0)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.08,.5,1)' }); return; }
  if(reduce || !body.animate || !ov.classList.contains('open')){ ov.classList.remove('pksearching'); pkHead(false); return; }
  body.animate([{ transform: 'translate3d(0,0,0)', opacity: 1 }, { transform: 'translate3d(0,100%,0)', opacity: .4 }], { duration: 240, easing: 'cubic-bezier(.45,0,.2,1)' }).onfinish = () => { if(!$('exSearch').value){ ov.classList.remove('pksearching'); pkHead(false); } }; }
function pkSearch(){ pkCancelAnim(); PK.q = $('exSearch').value.trim(); pkClr(); PK.limit = PK_STEP;
  $('pkBody').scrollTop = 0; PK_FADE = false; pkReg().classList.remove('tuck'); $('pkFil').classList.toggle('compact', !!PK.q); pkDraw(); pkSelBar(); }
// Done on the keyboard: the chosen exercises are added (Select mode); otherwise the keyboard goes away and the results slide back down
function pkSearchDone(){ const sx = $('exSearch'); sx.blur();
  if(PK.selOn && PK.sel.length){ pkSelAdd(); return; }
  if(PK.selOn) pkSelEnd(); sx.value = ''; pkSearch(); }

// ---------- wiring (called once from js/wire/04-gym.js) ----------
function pkSetup(){
  const body = $('pkBody'), fil = $('pkFil');
  $('pkReset').innerHTML = gymIco('reset', 19, 2.1); $('pkSelX').innerHTML = svgIcon('x', 18, 2.4); $('ovExPick').querySelector('.pksi').innerHTML = svgIcon('search', 19, 2.1);
  $('pkClr').innerHTML = svgIcon('x', 13, 2.6); $('pkCustom').querySelector('.pkplus').innerHTML = svgIcon('plus', 18, 2.2); $('pkTPlus').innerHTML = svgIcon('plus', 18, 2.6);
  fil.addEventListener('click', e => {
    const back = e.target.closest('[data-pkback]'), pill = e.target.closest('[data-c]'), go = e.target.closest('[data-goto]');
    if(back){ Phone.haptic(); pkPress1(back); pkStepBack(); }
    else if(pill) pkPickPill(pill.dataset.c, pill.dataset.v, pill);
    else if(go){ if(go.dataset.goto === 'muscle' && PK.step === 'region') pkExpand(); else pkJump(go.dataset.goto); } });
  $('pkReset').addEventListener('click', () => { Phone.haptic(); pkReset(); });
  pkSegSetup();
  body.addEventListener('click', e => {
    const inf = e.target.closest('[data-exinfo]'); if(inf){ e.stopPropagation(); const id = inf.dataset.exinfo; openExInfo(id, () => pkPick(id), true); return; }
    if(e.target.closest('#pkMore')){ PK.limit += PK_STEP; pkDrawResults(); return; }
    if(e.target.closest('#pkCustom')){ openExCreate(); return; }
    const c = e.target.closest('.pkcard[data-ex]'); if(!c) return; if(PK.ate){ PK.ate = false; return; } if(PK.moved){ PK.moved = false; return; } pkPick(c.dataset.ex); });
  pkLongPress(body); pkPress(body);
  $('pkSBack').innerHTML = svgIcon('back', 20, 2.3); $('pkSBack').addEventListener('click', () => { Phone.haptic(); pkBack(); $('exSearch').blur(); });   // 0.8.2 #14: visible back while typing
  body.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.matches('.pkcard[data-ex]')){ e.preventDefault(); pkPick(e.target.dataset.ex); } });
  // scrolling the cards folds the filter row away (title and Upper | All | Lower stay, on frosted glass); back near the top it opens again.
  // The frost's soft lower edge shows once the cards are under it. Only class changes and one size read per change (pkHead), never per frame.
  body.addEventListener('scroll', () => { if(PK.q) return; const y = body.scrollTop, c = fil.classList.contains('compact') ? y > 16 : y > 36, f = y > 2;
    if(f !== PK_FADE){ PK_FADE = f; if(c === fil.classList.contains('compact')) pkHead(false); }
    if(c !== fil.classList.contains('compact')) pkFold(c); }, { passive: true });
  const sx = $('exSearch');
  sx.addEventListener('input', pkSearch);
  sx.addEventListener('focus', () => { if(PK.q) fil.classList.add('compact'); });
  if(window.ResizeObserver) new ResizeObserver(() => pkHead(false)).observe($('pkHd').querySelector('.pktop'));   // a turned phone / bigger text: measured again
  sx.addEventListener('keydown', e => { if(e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); pkSearchDone(); });
  $('pkDone').addEventListener('click', () => { Phone.haptic(); pkSearchDone(); });
  $('pkClr').addEventListener('click', () => { sx.value = ''; pkSearch(); sx.blur(); });
  $('pkSelAdd').addEventListener('click', pkSelAdd); $('pkSelX').addEventListener('click', () => { Phone.haptic(); pkSelEnd(); });
  if(window.visualViewport){ visualViewport.addEventListener('resize', pkFit); visualViewport.addEventListener('scroll', pkFit); }
}
