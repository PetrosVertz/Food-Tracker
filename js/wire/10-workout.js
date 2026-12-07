// Wiring for 0.5.8: workout screen (light bulb, save-for-later, auto-scroll, wake lock) and the Workout Library sections.
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

// 💡 only when adding to a live workout
$('sesAddEx').addEventListener('click', () => { $('pkBulb').classList.remove('hide'); gymBulbRobot(); }, true);
$('pkBulb').addEventListener('click', openBulb);
$('blBody').addEventListener('click', e => {
  const bt = e.target.closest('[data-bt]'); if(bt){ drawBulbPlan(bt.dataset.bt); return; }
  if(e.target.closest('#blAccept')){ acceptBulbPlan(); return; }
  const inf = e.target.closest('[data-exinfo]'); if(inf){ e.stopPropagation(); openExInfo(inf.dataset.exinfo); return; }
  const ex = e.target.closest('[data-ex]'); if(ex){ close('ovBulb'); close('ovExPick'); addToSession(ex.dataset.ex); }
});

// Refinements: swipe on past the last exercise and the exercise menu opens (the same as tapping Add Exercise). Closing it without a pick returns to the last exercise.
// Petros: only a swipe that STARTS on the last exercise does it; a swipe (even a hard flick) from an earlier one never opens the menu, it stops on the
// last exercise. The menu rises with the page (inline transform only, no blur) and lands with a spring. In a live workout it can be pulled down again
// from anywhere in its top strip, or from its list when the list is at the top, and it drops away (shared drag helper, 1:1 with the finger).
{ const bd = $('sesBody'), pk = $('ovExPick'), sh = pk.querySelector(':scope>.sheet');
  let tm = 0, raf = 0, drag = false, pv = 0, atAdd = false, cool = 0, touching = false, s0 = 0, armed = false, anim = null;
  const cards = () => bd.querySelectorAll(':scope>.exc'), lastCard = () => { const cs = cards(); return cs[cs.length - 1]; };
  const onAdd = () => { const a = $('sesAddEx'); return !!(active && a.isConnected && active.exercises.length && a.getBoundingClientRect().top - bd.getBoundingClientRect().top <= PEEK + 24); };
  // progress = how far you are along the swipe from where the last exercise rested to the Add page at the top: the menu is fully up exactly when the Add page arrives
  const prog = () => { if(!armed || !active || !active.exercises.length) return 0; const room = bd.scrollHeight - bd.clientHeight - s0; return room < 40 ? 0 : Math.max(0, Math.min(1, (bd.scrollTop - s0) / room)); };
  const put = p => { sh.style.transform = `translate3d(0,${((1 - p) * 100).toFixed(2)}%,0)`; };   // p: 0 = below the screen, 1 = up
  // owner (2026-11-30): while the finger pushes the last card up, the menu's top rises exactly as far as the card has travelled (it rides with the card);
  // let go and it springs the rest of the way to full screen. Pixels, not a share of the whole page, so the two stay together.
  let SH = 0; const travelP = () => { if(!armed) return 0; const H = SH || (SH = sh.offsetHeight || innerHeight); return Math.max(0, Math.min(1, (bd.scrollTop - s0) / H)); };
  const stopAnim = () => { if(anim){ anim.onfinish = null; anim.cancel(); anim = null; } };
  const spring = (p0, p1, vy, done) => { stopAnim(); const H = sh.offsetHeight || innerHeight;
    anim = springTo(sh, { y: (1 - p0) * H }, { y: (1 - p1) * H }, { y: vy || 0 }, { k: 240, damp: .92, fill: 'forwards' }); anim.onfinish = () => { put(p1); stopAnim(); if(done) done(); }; };
  const landed = () => { sh.style.transform = ''; };   // pkdrag stays on while it is open (taking it off would replay the opening animation)
  // the menu drops away: the last exercise comes back down at the same time
  // owner (2026-11-30): the reverse of opening: the page is put back on the last card at once (hidden under the menu) and the card rides down with the
  // menu's top edge, on the same spring, landing in its resting place as the menu leaves (transform only, no scrolling while it moves)
  const drop = (p0, vy) => { cool = Date.now() + 1200; const H = sh.offsetHeight || innerHeight, c = lastCard();
    if(onAdd() && c){ showCard(c, false); if(!matchMedia('(prefers-reduced-motion: reduce)').matches) springTo(c, { y: -H * p0 }, { y: 0 }, { y: vy || 0 }, { k: 240, damp: .92 }); }
    spring(p0, 0, vy, () => { pk.classList.add('pkcancel'); close('ovExPick'); }); };   // pkcancel stays while it is closed (the next opening clears it)
  // only your own finger or wheel drives it (not the scroll the app does itself); where the page rested when you started is "0"
  const grab = () => { if(touching) return; touching = true; s0 = bd.scrollTop; armed = +(bd.dataset.cur || 0) === cards().length - 1 && !onAdd(); };
  ['touchstart', 'pointerdown', 'wheel'].forEach(k => bd.addEventListener(k, grab, { passive: true }));
  // Petros: nothing settles while the finger is still on the glass (a pause mid-swipe used to spring the menu away under the finger); it waits for the lift
  let down = false, waitUp = false;
  bd.addEventListener('touchstart', () => { down = true; }, { passive: true });
  ['touchend', 'touchcancel'].forEach(k => bd.addEventListener(k, e => { if(e.touches.length) return; down = false;
    if(waitUp){ waitUp = false; clearTimeout(tm); tm = setTimeout(() => settle(), 120); } }, { passive: true }));   // a fling's scrolling resets this wait
  ['touchend', 'pointerup'].forEach(k => bd.addEventListener(k, () => setTimeout(() => { if(!bd.classList.contains('moving')) touching = false; }, 90), { passive: true }));   // a tap, no swipe
  const frame = () => { raf = 0; if(pk.classList.contains('open') && !drag) return; if(!touching || (!drag && Date.now() < cool)) return; const p = prog();
    if(!drag && p > .02){ drag = true; SH = 0; stopAnim(); pk.classList.remove('pkcancel'); pk.classList.add('pkdrag'); put(0); $('sesAddEx').click(); }
    if(drag){ pv = travelP(); put(pv); } };
  // let go: the page has already snapped (the menu followed it all the way), so the menu just finishes where the page landed
  const settleDrag = () => { if(!drag) return; drag = false; if(onAdd()) spring(pv, 1, 0, landed); else drop(pv, 0); };
  $('sesAddEx').addEventListener('click', () => { if(drag) return; stopAnim(); pk.classList.remove('pkdrag', 'pkcancel'); sh.style.transform = ''; }, true);
  let settle = () => {};
  bd.addEventListener('scrollend', () => { if(bd.classList.contains('moving')){ clearTimeout(tm); settle(); } }, { passive: true });   // where the phone tells us the page has stopped: no extra wait
  bd.addEventListener('scroll', () => { if(!bd.classList.contains('moving')) bd.classList.add('moving');   /* only a real change: the same class written again on every scroll event woke every class watcher */ if(!raf) raf = requestAnimationFrame(frame); clearTimeout(tm); tm = setTimeout(settle = () => { if(down){ waitUp = true; return; } const was = bd.dataset.cur; if(was !== undefined && markPages() !== +was) Phone.haptic(); else markPages(); livePage(); bd.classList.remove('moving');   // a tiny buzz when a new exercise snaps in
    const mine = touching, fromLast = armed; touching = false; if(drag){ settleDrag(); return; }
    if(pk.classList.contains('open')) return; const on = onAdd();
    if(on && mine && !fromLast){ showCard(lastCard()); return; }   // flung past the last exercise from an earlier one: back to the last exercise, no menu
    if(on && !atAdd){ atAdd = true; $('sesAddEx').click(); } else if(!on) atAdd = false; }, 120); }, { passive: true });
  const live = () => !!(active && active.exercises.length && pk.classList.contains('open') && $('ovSession').classList.contains('open'));
  // the browser is told before the finger lands that a downward pull on the top strip (and on the list while it is at the top) is ours, not a scroll
  const markLive = () => { pk.classList.toggle('pklive', live()); pk.classList.toggle('pkattop', $('pkBody').scrollTop <= 0); };
  $('pkBody').addEventListener('scroll', () => { const t = $('pkBody').scrollTop <= 0; if(t !== pk.classList.contains('pkattop')) pk.classList.toggle('pkattop', t); }, { passive: true });
  new MutationObserver(ms => { markLive();   // opened any other way (a tap, the Workout Library): the ordinary window, nothing left over from a swipe
    if(!drag && pk.classList.contains('open') && ms.some(m => !/\bopen\b/.test(m.oldValue || ''))){ stopAnim(); pk.classList.remove('pkdrag', 'pkcancel'); sh.style.transform = ''; } }).observe(pk, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  new MutationObserver(() => { if(pk.classList.contains('open')) return;
    setTimeout(() => { if(!onAdd() || Date.now() < cool) return; showCard(lastCard()); }, 450); }).observe(pk, { attributes: true, attributeFilter: ['class'] });
  // pull the menu down to put it away (live workout only): the top strip anywhere, or the list once it is scrolled to the top
  let where = '', ty = 0, tx = 0;
  sh.addEventListener('touchstart', e => { const p = e.touches[0]; ty = p.clientY; tx = p.clientX; where = e.target.closest('.pktop') ? 'top' : e.target.closest('#pkBody') ? 'list' : ''; }, { passive: true });
  sh.addEventListener('touchmove', e => { if(!where || !live() || !e.cancelable || e.touches.length > 1) return; const p = e.touches[0], dy = p.clientY - ty, dx = p.clientX - tx;   // the list doesn't scroll or bounce while it is pulled
    if(dy > 0 && dy > Math.abs(dx) && (where === 'top' || $('pkBody').scrollTop <= 0)) e.preventDefault(); }, { passive: false });
  let H = 0, fromTop = false;
  dragger(sh, { axis: 'y', slop: 8,
    item: e => { if(!live() || drag || e.target.closest('input,.pksearch') || !e.target.closest('.pktop,#pkBody')) return null; fromTop = !!e.target.closest('.pktop'); return sh; },
    claim: (dx, dy) => dy > 0 && (fromTop || $('pkBody').scrollTop <= 0),
    start: () => { stopAnim(); H = sh.offsetHeight || innerHeight; pk.classList.add('pkdrag'); },
    move: s => { const y = s.dy > 0 ? s.dy : rubber(s.dy, H) * .3; sh.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; },
    end: (s, ok) => { const y = Math.max(0, s.dy), p = 1 - y / H;
      if(ok && (y > H * .22 || (s.vy > .45 && y > 24))){ Phone.haptic(); drop(p, s.vy); } else spring(p, 1, s.vy, landed); } });
}
$('sesDots').addEventListener('click', e => { const d = e.target.closest('[data-dot]'); if(!d) return; showCard($('sesBody').querySelectorAll(':scope>.exc')[+d.dataset.dot]); });
// the tip: Swipe For Next goes to the next exercise; only Swipe To Add opens the exercise menu
$('sesTip').addEventListener('click', () => { Phone.haptic(); const bd = $('sesBody'), cs = bd.querySelectorAll(':scope>.exc'), c = +(bd.dataset.cur || 0);
  if(c < cs.length - 1) showCard(cs[c + 1]); else $('sesAddEx').click(); });
// Workout Done: Save As Workout (the old pop-up after finishing now lives here)
$('smBody').addEventListener('click', e => { if(e.target.closest('[data-smtpl]') && SM_SES){ Phone.haptic(); askSaveTpl(SM_SES); }
  const up = e.target.closest('[data-smtplupd]'); if(up && SM_SES){ Phone.haptic(); const tp = tpls.find(x => x.id === SM_SES.tplId), nx = tplChangeOf(SM_SES);   // item 6: only on this tap, never by itself
    if(tp && nx){ tp.exercises = nx; saveG('tpl'); renderAll(); toast(t('tplUpdatedT', { n: tp.name })); } up.remove(); }
  if(e.target.closest('[data-smedit]') && SM_SES){ Phone.haptic(); openHistEdit(SM_SES); } });
// Refinement Patch 10 (#25): Edit Past Workout. Every tap changes only the draft copy (HE.d); Save commits it, Cancel / closing drops it.
$('heList').addEventListener('input', e => { const f = e.target.closest('[data-hf]'); if(!f || !HE) return; const c = f.closest('[data-x]'), r = f.closest('[data-s]'); if(!c || !r) return;
  const s = HE.d.exercises[+c.dataset.x].sets[+r.dataset.s]; if(s){ s[f.dataset.hf] = f.value; f.classList.remove('bad'); } });
$('heList').addEventListener('click', e => { if(!HE) return; const c = e.target.closest('[data-x]'); if(!c) return; const x = HE.d.exercises[+c.dataset.x]; if(!x) return;
  const r = e.target.closest('[data-s]'), j = r ? +r.dataset.s : -1;
  if(e.target.closest('[data-hety]') && j >= 0){ Phone.haptic(); heTypeTap(x, j); drawHistEdit(); return; }
  if(e.target.closest('[data-hedel]') && j >= 0){ Phone.haptic(); const g = heGroup(x, j); x.sets = x.sets.filter((_, k) => !g.includes(k)); drawHistEdit(); return; }
  if(e.target.closest('[data-headd]')){ Phone.haptic(); heAddSet(x); drawHistEdit(); const n = c.dataset.x; setTimeout(() => { const ins = document.querySelectorAll(`#heList .hecard[data-x="${n}"] .herow:last-of-type [data-hf]`); if(ins[0]) ins[0].focus(); }, 30); return; }
  if(e.target.closest('[data-herm]')){ Phone.haptic(); HE.d.exercises.splice(+c.dataset.x, 1); drawHistEdit(); } });
$('heAdd').addEventListener('click', () => { if(!HE) return; openExPick(id => heAddEx(id), { multi: true, done: () => { drawHistEdit(); const l = $('heList').lastElementChild; if(l) setTimeout(() => l.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 120); } }); });
$('heSave').addEventListener('click', () => { Phone.haptic(); heSave(); });
$('heMins').addEventListener('input', () => $('heMins').classList.remove('bad'));
// closing the editor any way but Save (Cancel, the backdrop, Back) throws the draft away
new MutationObserver(() => { if(!$('ovHistEdit').classList.contains('open')) HE = null; }).observe($('ovHistEdit'), { attributes: true, attributeFilter: ['class'] });
// save an empty workout for later
$('svSave').addEventListener('click', saveSessionAsTpl);
$('svSkip').addEventListener('click', () => { SV = null; close('ovSaveTpl'); });

// Workout Library: open a past workout
$('gTplV').addEventListener('click', e => {
  const s = e.target.closest('[data-ses]'); if(s){ const ses = sessions.find(x => x.id === s.dataset.ses); if(ses) showSummary(ses); }
});

// after ticking a set, the next set slides to the middle of the screen
$('sesBody').addEventListener('click', e => { const ok = e.target.closest('[data-ok]'); if(!ok) return;
  const x = ok.closest('[data-x]'), r = ok.closest('[data-s]'); if(!x || !r) return; const xi = x.dataset.x, si = r.dataset.s;
  setTimeout(() => { if(SSNEXT) return; const rows = [...document.querySelectorAll('#sesBody .exc:not(.ended) .setrow')], cur = document.querySelector(`#sesBody [data-x="${xi}"] [data-s="${si}"]`);
    if(!cur || !cur.classList.contains('done')) return; const i = rows.indexOf(cur), next = rows.slice(i + 1).find(el => !el.classList.contains('done'));
    const bd = $('sesBody'), card = next && next.closest('.exc');   // the page already shows the whole card: nothing to scroll
    if(next && card === cur.closest('.exc') && card.classList.contains('capped')){ listReveal(next.closest('.setlist'), next); return; }   // a card at its height limit scrolls its own set list, never the page
    if(next && !(card === cur.closest('.exc') && card.offsetHeight <= bd.clientHeight)) next.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120); });
// Active Exercise card cap: window resize and the on-screen keyboard (visualViewport) re-measure once per frame; the field being typed in stays in its list's view
{ let fr = 0; const refit = () => { if(fr || !active) return; fr = requestAnimationFrame(() => { fr = 0; if(!active || !$('ovSession').classList.contains('open')) return; fitPages();
    const f = document.activeElement, l = f && f.closest && f.closest('#sesBody .setlist'); if(l) listReveal(l, f.closest('.setrow')); }); };
  addEventListener('resize', refit); if(window.visualViewport) visualViewport.addEventListener('resize', refit);
  // the page's own size settles after the window's resize event (sheet layout): watch it directly. Its size never depends on the cards, so no loop
  if(window.ResizeObserver){ let h0 = 0; new ResizeObserver(es => { const h = es[0].contentRect.height; if(Math.abs(h - h0) < 1) return; h0 = h; refit(); }).observe($('sesBody')); } }
// a compact (older, finished) set opens again when you tap or focus it; it stays open for this screen only (nothing saved) and is kept in view
{ const reopen = e => { const r = e.target.closest('.exc.capped .setrow.old'); if(!r || !active || e.target.closest('[data-ok]')) return;   // the tick keeps working as a tick
    const x = active.exercises[+r.closest('[data-x]').dataset.x], s = x && x.sets[+r.dataset.s]; if(!s) return;
    SET_OPEN.add(s); r.classList.remove('old'); listReveal(r.closest('.setlist'), r); };
  $('sesBody').addEventListener('focusin', reopen); $('sesBody').addEventListener('pointerdown', reopen, true); }

// keep the screen on (it's released automatically when you switch apps)
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && $('ovSession').classList.contains('open')) keepAwake(true); });

// rest bar glides (updated every frame, not once a second). 0.8: the loop runs only while a rest is on screen and the app is visible
// (restKick() starts it: the 500 ms tick and coming back to the app); the glow shrinks with transform (scaleX from the right), not left.
function restLoop(ts){
  const fz = REST && $('rbFuse');
  if(!fz || document.hidden){ restLoop.on = false; return; }
  // the burn moves a fraction of a pixel per frame, so it is drawn about 30 times a second, and the box is measured only now and then (not every frame)
  if(!(ts - (restLoop.last || 0) >= 30)){ requestAnimationFrame(restLoop); return; }
  restLoop.last = ts;
  { const left = Math.max(0, REST.end - Date.now()), prog = Math.min(1, 1 - left / (REST.total * 1000)), secs = Math.ceil(left / 1000);
    if(!(ts - (restLoop.fit || 0) < 500) || fz !== restLoop.el){ restLoop.fit = ts; restLoop.el = fz; restLoop.L = restFit(fz); }
    const L = restLoop.L, W = +fz.dataset.w;
    if(L && W){ const ps = fz.querySelectorAll('path'), off = String((-L * prog).toFixed(2)); ps.forEach(p => p.setAttribute('stroke-dashoffset', off));   // the lines burn from the left and meet on the right
      const g = $('rbGlow'); if(g){ const f = Math.min(1, Math.max(0, ps[0].getPointAtLength(Math.min(L, L * prog)).x / W)); g.style.transformOrigin = '100% 50%'; g.style.transform = `scaleX(${(1 - f).toFixed(3)})`; g.style.opacity = (.6 + .4 * prog).toFixed(2); } }
    const tx = $('restTxt2'); if(tx){ const v = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'); setDigits(tx, v); const last = secs <= 10 && left > 0; if(tx.classList.contains('last') !== last) tx.classList.toggle('last', last); }
    if(!left) tickRest(); }
  requestAnimationFrame(restLoop); }
function restKick(){ if(restLoop.on || !REST || document.hidden || !$('rbFuse')) return; restLoop.on = true; requestAnimationFrame(restLoop); }
document.addEventListener('visibilitychange', restKick); restKick();

// 0.7.7: the Gym Coach robot lives in the live workout header (top right). Tap it → the chat. 0.7.8: closing the chat makes no floating bubble (coach.js HEAD).
// When the workout ends its chat ends with it (the next workout starts a fresh chat).
$('sesCoach').addEventListener('click', () => { Phone.haptic(); gcOpenLive(); });   // Gym Coach intelligence: shows a waiting hint, if any
{ let was = false; new MutationObserver(() => { const on = $('ovSession').classList.contains('open'); if(on === was) return; was = on;
    document.body.classList.toggle('inses', on);
    if(!on && !active) Coach.dismiss('gymlive'); }).observe($('ovSession'), { attributes: true, attributeFilter: ['class'] }); }

// Exercise Settings (Petros): switches save at once and the open workout redraws. The list of sections opens one at a time (Back returns);
// the switch on top changes all ↔ individual; with individual on, the card's exercise keeps its own choices (shared ones stay shared).
$('exsMode').addEventListener('click', e => { const b = e.target.closest('[data-exscope]'); if(!b || b.disabled) return; const v = b.dataset.exscope; if(v === EXS_SCOPE) return;
  Phone.haptic(); EXS_SCOPE = v; const sc = $('exsMode').querySelector('.exscope'); sc.classList.toggle('one', v === 'one'); setTimeout(drawExSet, 280); });   // the knob slides, then the screen follows the scope
// tap an optional item in the preview, a marker or a chip: off / on (always-on parts give a small shake); the workout card follows at once
const exsChanged = () => { drawExSet(); if(active) renderSession(); };
$('exsBody').addEventListener('click', e => {
  if(e.target.closest('[data-exsreset]')){ Phone.haptic(); if(settings.gxEx) delete settings.gxEx[EXS_EX]; Store.save('settings', settings); return exsChanged(); }
  const hm = e.target.closest('[data-hm]'); if(hm){ Phone.haptic(); exsToggleM(hm.dataset.hm); return exsChanged(); }
  const kg = e.target.closest('[data-kgs]'); if(kg){ Phone.haptic(); const v = kg.dataset.kgs === 'auto' ? 'auto' : +kg.dataset.kgs; exsSetKg(v); exsKgPaint(v); return; }   // never redraws the card
  const g = e.target.closest('[data-gxk]'); if(g){ const k = g.dataset.gxk; Phone.haptic();
    if(exsOne() && !GX_EACH.includes(k)) toast(t('exsSharedT'));   // shared by all exercises: changed for all
    exsSet(k, !exsOn(k)); return exsChanged(); }
  const core = e.target.closest('#exsPrev .snum, #exsPrev .gymsbox, #exsPrev .sok, #exsPrev [data-exset], #exsPrev [data-info], #exsPrev .newset, #exsPrev .endex2');
  if(core && core.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) core.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(0)' }], { duration: 300 }); });
// Kg Step marker: tap a choice or slide it (shared drag helper: 1:1 with transform only, springs to the nearest choice on release)
function exsKgPaint(v){ const seg = document.querySelector('#exsBody .kgseg'); if(!seg) return; const i = KG_STEPS.indexOf(v); seg.style.setProperty('--ki', i); seg.querySelectorAll('.kgo').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', j === i); }); }
{ let K = null;
  dragger($('exsBody'), { axis: 'x', slop: 4, item: e => e.target.closest('.kgseg'),
    start: st => { const sg = st.it, r = sg.getBoundingClientRect(), k = sg.querySelector('.kgknob'); K = { sg, k, l: r.left, w: r.width, k0: k.getBoundingClientRect().left - r.left, n: -1 }; sg.classList.add('drag'); },
    move: st => { if(!K) return; const kw = K.w / 5, px = Math.max(0, Math.min(K.w - kw, K.k0 + st.dx)); K.k.style.transform = `translateX(${px}px)`; const n = Math.max(0, Math.min(4, Math.floor((px + kw / 2) / kw)));
      if(n !== K.n){ K.n = n; K.sg.querySelectorAll('.kgo').forEach((b, j) => b.classList.toggle('on', j === n)); Phone.vibrate(5); } },
    end: () => { if(!K) return; const { sg, k, n } = K; K = null; sg.classList.remove('drag'); k.style.transform = ''; if(n >= 0){ exsSetKg(KG_STEPS[n]); exsKgPaint(KG_STEPS[n]); } } }); }
// press and hold in Exercise Settings: the same explanation card as the workout card (items with data-lpk, or a card part)
{ let lp = null, ate = false; const cancel = () => { if(lp){ clearTimeout(lp.tm); lp = null; } };
  $('exsBody').addEventListener('pointerdown', e => { if($('lpCard')){ lpHide(); ate = true; return; } cancel(); ate = false; if(e.button > 0) return;
    const el = e.target.closest('[data-lpk]'), p = el ? { m: el, k: el.dataset.lpk, ic: el.matches('.kgpill') ? 't:kgStepT' : el.matches('[data-hm]') ? 't:mk' + el.dataset.hm : 't:' + el.dataset.lpk } : lpPart(e.target); if(!p) return;
    if(!el){ const g = e.target.closest('[data-gxk]'); if(g){ const M = { machine: ['lpMach', 'svg'], attach: ['lpAttach', 'svg'], tips: ['lpTip', 't:lpbTip'] }; if(M[g.dataset.gxk]){ p.k = M[g.dataset.gxk][0]; p.ic = M[g.dataset.gxk][1]; p.m = g; } } }
    lp = { x: e.clientX, y: e.clientY, tm: setTimeout(() => { lp = null; ate = true; lpShow(p); }, 450) }; });
  $('exsBody').addEventListener('pointermove', e => { if(lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 8) cancel(); });
  ['pointerup', 'pointercancel'].forEach(n => $('exsBody').addEventListener(n, cancel));
  $('exsBody').addEventListener('click', e => { if(ate){ ate = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  $('exsBody').addEventListener('scroll', () => { cancel(); lpHide(); }, { passive: true }); }
$('ovExSetAsk').addEventListener('click', e => { const b = e.target.closest('[data-gxask]'); if(b) exSetChoose(b.dataset.gxask); });

// 0.7.9.6 Pick Exercise: the back arrow sits in the title row of the solid top strip
{ const b = $('ovExPick').querySelector('.sheet>.sback'); if(b) $('pkBar').prepend(b); }

// 0.7.10.2 the app opens: a rank lower than last seen (a long break, say) shows once as Rank Changed (rank-fx.js)
setTimeout(() => { if(ui.setupDone) RankFx.onOpen(); }, 900);
