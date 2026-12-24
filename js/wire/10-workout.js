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

// Refinements: swipe up on the last exercise and the exercise menu opens (the same as tapping Add Exercise). Closing it without a pick returns to the last exercise.
// Petros: only a swipe that STARTS on the last exercise does it; a swipe (even a hard flick) from an earlier one never opens the menu, it stops on the last exercise.
// Owner (2026-12-07): the finger drives the last card and the menu together (shared drag helper, inline transforms in the same frame, no page scrolling, no blur):
// the card goes up 1:1, the menu's top closes the gap under it in the first stretch and then rides just under the card's bottom; let go and both finish on one spring.
// Pulling the menu down (its top strip, or its list at the top) or its Back arrow brings the last card down with the menu's top edge; the timer stays where it is, behind the menu.
{ const bd = $('sesBody'), sesSheet = $('ovSession').querySelector(':scope>.sheet'), pk = $('ovExPick'), sh = pk.querySelector(':scope>.sheet'), GAP = 14;
  let cool = 0, rideCool = 0, y0 = 0, returning = false, base = 0;   // returning: the card is springing back from a swipe that did not open the menu; base: where a finger caught it   // y0: how far the finger had moved when a drag was claimed; taken off, so nothing leaps to catch up (2026-12-16 video: a jump of ~30 pt at the start)
  let R = null, riding = false, dropping = false, cardA = null, menuA = null;   // R: the ride's geometry, read once when it starts (never while moving)
  const cards = () => bd.querySelectorAll(':scope>.exc'), lastCard = () => { const cs = cards(); return cs[cs.length - 1]; };
  // the empty Add page is never a place to rest: back to the last card, at most once a second (owner 2026-12-08 video: on iPhone this pull and the page's
  // snapping fought every frame after Back from the exercise menu, the card shook at the top of the screen)
  let toLastAt = 0; const toLast = () => { const now = Date.now(); if(now - toLastAt < 1000) return; toLastAt = now; showCard(lastCard(), false); markPages(); };
  const onAdd = () => { const a = $('sesAddEx'); return !!(active && a.isConnected && active.exercises.length && a.getBoundingClientRect().top - bd.getBoundingClientRect().top <= PEEK + 24); };
  const live = () => !!(active && active.exercises.length && pk.classList.contains('open') && $('ovSession').classList.contains('open'));
  const stopAnim = () => { [cardA, menuA].forEach(a => { if(a){ a.onfinish = null; a.cancel(); } }); cardA = menuA = null; };
  // where the menu (overlay) starts, how tall it is, where the last card's bottom rests: the menu is open (laid out) when this is read
  // cb is measured from the menu's resting top (owner 2026-12-15: it starts just under the clock, workout.css)
  const geo = c => { const o = pk.getBoundingClientRect(), H = sh.offsetHeight || o.height || innerHeight, cb = c.getBoundingClientRect().bottom - (o.top + sh.offsetTop), extra = Math.max(0, H - cb - GAP);
    c.classList.add('exride'); bd.classList.add('ride'); return { c, H, cb, extra, ramp: Math.max(1, Math.min(Math.max(80, extra), cb + GAP)) }; };   // the gap is closed by the time the card is out of sight
  // opening: the card is d px up; the menu's top starts at the screen's foot and catches up with the card's bottom over the first `ramp` px
  const menuAt = d => Math.max(0, Math.min(R.H, R.cb - d + GAP + R.extra * Math.max(0, 1 - d / R.ramp)));
  const cardY = y => `translate3d(0,${y.toFixed(1)}px,0)`;
  const put = (cy, my) => { R.c.style.transform = cardY(cy); sh.style.transform = cardY(my); };
  const land = () => { stopAnim(); if(R){ R.c.style.transform = ''; R.c.classList.remove('exride'); } bd.classList.remove('ride'); R = null; };   // the card back in its place, as an ordinary card
  // owner 21 Dec 2026 (video): after Back from the menu the last card hopped (iPhone snapped the page again the moment snapping came back on, sometimes
  // to the card before). Like a page turn: the page is put exactly where the card rests while snapping is still off, and snapping returns a frame later.
  const landAt = () => { if(!R) return land(); const c = R.c; stopAnim(); c.style.transform = ''; c.classList.remove('exride'); R = null;
    const st = restTop(c); bd.scrollTop = st; markPages();
    requestAnimationFrame(() => { if(R || PG) return; bd.scrollTop = st; bd.classList.remove('ride'); markPages(); }); };
  // one spring for both: the same curve and timing, so the gap between the card and the menu changes smoothly and never jumps (u: speed as a share of the way per ms)
  // one spring moves the one being led (the card going up, the menu going down); the other is worked out from it at every step of the same curve, so the
  // menu's top stays just under the card's bottom the whole way (sampled once into keyframes, the same way as springTo in ui.js: runs on the compositor)
  const follow = (lead, y) => lead === 'card' ? menuAt(-y) : Math.min(0, y - GAP - R.cb);
  const pair = (lead, a0, a1, v, done) => { stopAnim(); const c = R.c, k = 240, damp = .92, cc = 2 * Math.sqrt(k) * damp, dt = 1 / 120, way = a1 - a0;
    let p = 0, u = Math.abs(way) > 1 ? Math.max(-8, Math.min(8, v * 1000 / way)) : 0, t = 0; const pts = [[0, 0]];
    while(t < 1.2){ const a = -k * (p - 1) - cc * u; u += a * dt; p += u * dt; t += dt; pts.push([t, p]); if(Math.abs(p - 1) < .002 && Math.abs(u) < .02) break; }
    const T = t, step = Math.max(1, Math.round(pts.length / 40)), kc = [], km = [];
    for(let i = 0; i < pts.length; i += step){ const last = i + step >= pts.length, y = a0 + way * (last ? 1 : pts[i][1]), f = follow(lead, y), o = last ? 1 : pts[i][0] / T;
      const cy = lead === 'card' ? y : f, my = lead === 'card' ? f : y; kc.push({ offset: o, transform: cardY(cy) }); km.push({ offset: o, transform: cardY(my) }); }
    const c1 = lead === 'card' ? a1 : follow(lead, a1), m1 = lead === 'card' ? follow(lead, a1) : a1;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){ kc.splice(0, kc.length - 1); km.splice(0, km.length - 1); kc.unshift({ ...kc[0], offset: 0 }); km.unshift({ ...km[0], offset: 0 }); }
    const ms = kc.length > 2 ? T * 1000 : 1, o = { duration: ms, easing: 'linear', fill: 'forwards' };
    cardA = c.animate(kc, o); menuA = sh.animate(km, o);
    // at the end each keeps its last place as a plain inline transform (no animation left holding it), so the next drag starts from there
    cardA.onfinish = () => { const a = cardA; cardA = null; c.style.transform = c1 ? cardY(c1) : ''; if(a) a.cancel(); };
    menuA.onfinish = () => { const a = menuA; menuA = null; sh.style.transform = m1 ? cardY(m1) : ''; if(a) a.cancel(); if(done) done(); }; };
  // the menu goes away and the last card comes down with its top edge, landing in its resting place as the menu leaves
  const drop = (m0, vy) => { if(!R) return; dropping = true; cool = Date.now() + 1200; pk.classList.remove('pkdim');   // the dim lifts as the menu falls (2026-12-16 video: it stayed until the end, then snapped off)
    pair('menu', m0, R.H, vy, () => { landAt(); dropping = false; rideCool = Date.now() + 150; pk.classList.add('pkcancel'); close('ovExPick'); }); };   // pkcancel stays while it is closed (the next opening clears it)
  // an open menu (any way it was opened) gets the last card ready under its top edge: the page is put on the last card at once, out of sight under the menu
  const rideOpen = () => { if(R) return true; const c = lastCard(); if(!c) return false; if(onAdd() || +(bd.dataset.cur || 0) !== cards().length - 1){ showCard(c, false); markPages(); }
    R = geo(c); stopAnim(); R.c.style.transform = cardY(-(R.cb + GAP)); pk.classList.add('pkdrag'); pk.classList.remove('pkdim'); return true; };
  // phone smoothness (owner 2026-12-07): while you rest on the last exercise the menu is built and laid out out of sight (invisible, below the screen, no taps),
  // so a swipe up starts at once instead of stalling while the phone lays the whole menu out for the first time
  const prep = () => { const on = !!(active && active.exercises.length && $('ovSession').classList.contains('open') && !pk.classList.contains('open') && !pk.classList.contains('closing')
      && !bd.classList.contains('moving') && +(bd.dataset.cur || 0) === cards().length - 1 && !onAdd());
    if(on === pk.classList.contains('pkready')) return; if(on){ pk.classList.remove('pkcancel'); pk.classList.add('searchy');   /* what open() and pkFit() will set, set ahead so opening changes nearly nothing */
      const vv = window.visualViewport; if(vv){ pk.style.setProperty('--pkvh', vv.height + 'px'); pk.style.setProperty('--pkvt', vv.offsetTop + 'px'); } if(PK_WARMED !== pkWarmKey()) (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => { if(pk.classList.contains('pkready')) pkPrewarm(); }, { timeout: 1500 }); }
    pk.classList.toggle('pkready', on); };
  new MutationObserver(() => setTimeout(prep, 0)).observe($('ovSession'), { attributes: true, attributeFilter: ['class'] });
  // Owner (2026-12-08): the live workout is not a scrolling window. One swipe anywhere on the page (a card or the dark space around it) moves exactly one
  // exercise and snaps; nothing scrolls freely. The finger moves the card you are on and its two neighbours 1:1 (shared drag helper, transform only), let go
  // and they spring to the next / previous exercise; the moment it lands the page is put there and the cards around it are hidden at once (no fade).
  // Only a set list longer than its card still scrolls by itself, until its end; past that the same swipe turns the page. The page itself is still moved
  // by the app (dots, the tip, reopening) with an ordinary smooth scroll.
  const canScrollDir = (el, dy) => { for(let n = el; n && n !== bd && n !== sesSheet; n = n.parentElement){ if(n.scrollHeight <= n.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(n).overflowY)) continue;
    if(dy < 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0) return true; } return false; };
  const curIx = () => Math.min(cards().length - 1, +(bd.dataset.cur || 0));
  const onPage = el => !!(el && (bd.contains(el) || el === $('sesTip') || $('sesTip').contains(el) || el === sesSheet));   // the cards, the space around them, the tip (not the header or the bottom card)
  const canPage = el => !!(active && active.exercises.length && $('ovSession').classList.contains('open') && (returning || (!pk.classList.contains('open') && !riding)) && !dropping && !PG && onPage(el)
    && !WHEEL && !(el.closest && el.closest('.exc:not(.after):not(.before):not(.far) [data-wheel]')));   // the tools wheel button and an open wheel keep the finger (two drags on one finger got one stuck)
  const canRide = () => Date.now() >= rideCool && curIx() === cards().length - 1;   // its own short pause (was the 0.6 s one: a second swipe right after a cancelled one only bounced)
  // where the page must stand for card c to rest where the snapping puts it (centred between the top gap and the bottom card; a too-tall card by its top)
  const restTop = c => { const b = bd.getBoundingClientRect(), r = c.getBoundingClientRect(), H = bd.clientHeight, max = Math.max(0, bd.scrollHeight - H);
    const y = c.classList.contains('tall') ? r.top - PEEK - (b.top + bd.clientTop + CARDTOP) : r.top + r.height / 2 - (b.top + bd.clientTop + CARDTOP + (H - CARDTOP - DOCKGAP) / 2);
    return Math.max(0, Math.min(max, bd.scrollTop + y)); };
  let PG = null, pgA = [];   // PG: one page turn (the cards that move and where each neighbour rests), read once when it starts
  const pgStop = () => { pgA.forEach(a => { a.onfinish = null; a.cancel(); }); pgA = []; };
  // owner 2026-12-15 (more premium, previewed first): depth while it turns. The card you leave shrinks a little (to PGS) and sinks back (moves a little
  // less than the finger, PGL); the card coming in grows from PGS to full size and brightens. Transform + opacity only, worked out from the finger alone.
  const PGS = .92, PGL = .08, pgEase = e => e * e * (3 - 2 * e);
  const pgLook = (c, y) => { const i = PG.cs.indexOf(c), up = y < 0, span = up ? PG.up : -PG.dn, f = span ? Math.min(1, Math.abs(y) / span) : 0;
    if(i === PG.i) return { y: y - y * PGL, s: 1 - (1 - PGS) * pgEase(f) };
    const e = (up ? i > PG.i : i < PG.i) ? pgEase(f) : 0; return { y, s: PGS + (1 - PGS) * e, op: .35 + .65 * e }; };
  const pgPut = y => { PG.els.forEach(c => { const L = pgLook(c, y); c.style.transform = `${cardY(L.y)} scale(${L.s.toFixed(4)})`; if(L.op != null) c.style.opacity = L.op.toFixed(3); }); };
  const pgStart = () => { pgStop(); bd.scrollTop = bd.scrollTop;   // stops a smooth scroll the app had started
    const cs = [...cards()], i = curIx(), s0 = bd.scrollTop, els = [cs[i - 1], cs[i], cs[i + 1]].filter(Boolean);
    PG = { cs, i, s0, els, up: cs[i + 1] ? restTop(cs[i + 1]) - s0 : 0, dn: cs[i - 1] ? restTop(cs[i - 1]) - s0 : 0 };
    bd.classList.add('moving', 'ride', 'paging'); els.forEach(c => c.classList.remove('far')); };
  const pgMove = dy => { if(!PG) return; let y = dy;
    if(y > 0 && !PG.dn) y = rubber(y, bd.clientHeight) * .35; if(y < 0 && !PG.up) y = rubber(y, bd.clientHeight) * .35;   // nothing that way: it gives a little and comes back
    if(y > 0 && PG.dn && y > -PG.dn) y = -PG.dn + rubber(y + PG.dn, bd.clientHeight) * .35; if(y < 0 && PG.up && -y > PG.up) y = -PG.up + rubber(y + PG.up, bd.clientHeight) * .35;   // one exercise per swipe
    pgPut(y); pgFade(y); return y; };
  // owner 2026-12-08: the card you swipe away fades out as it goes (opacity only, with the same finger), gone by 80% of the way
  const pgFade = y => { const c = PG.cs[PG.i], span = y < 0 ? PG.up : -PG.dn; c.style.opacity = span ? (1 - Math.min(1, Math.abs(y) / (span * .8))).toFixed(3) : ''; };
  const pgEnd = (s, ok) => { if(!PG) return; const y = pgMove(s.dy), i = PG.i; let to = i;
    if(ok && y < 0 && PG.up && (-y > PG.up * .2 || s.vy < -.35)) to = i + 1; else if(ok && y > 0 && PG.dn && (y > -PG.dn * .2 || s.vy > .35)) to = i - 1;
    const shift = to > i ? -PG.up : to < i ? -PG.dn : 0, other = to > i ? PG.cs[i - 1] : to < i ? PG.cs[i + 1] : null; if(other) other.classList.add('far');   // the neighbour you are not going to: hidden at once
    if(to !== i) Phone.haptic();   // a tiny buzz when a new exercise snaps in
    const P = PG, me = P.cs[i], inc = P.cs[to], opOf = c => c.style.opacity === '' ? 1 : +c.style.opacity; pgStop();
    // a touch springier than before (k 280, damp .82): the card lands with a soft give; the one you leave ends small and gone, the one you go to full size
    pgA = P.els.map(c => { const L = pgLook(c, y), sEnd = c === inc ? 1 : PGS, op1 = c === inc ? 1 : 0;
      return springTo(c, { y: L.y, s: L.s }, { y: shift, s: sEnd }, { y: s.vy }, { k: 280, damp: .82, fill: 'forwards', op: c === other ? [0, 0] : [opOf(c), op1] }); });
    pgA[0].onfinish = () => { pgStop(); P.els.forEach(c => { c.style.transform = ''; c.style.opacity = ''; }); bd.scrollTop = P.s0 - shift;   // the page is put where the cards landed, in the same frame
      markPages(); bd.classList.remove('ride', 'paging', 'moving'); PG = null; livePage(); prep(); }; };
  // the browser is told on the first move that a vertical swipe is ours, not a scroll (unless a set list can still scroll that way)
  let tsy = 0, tsx = 0, dec = '', tEl = null;
  sesSheet.addEventListener('touchstart', e => { const p = e.touches[0]; tsy = p.clientY; tsx = p.clientX; tEl = e.target; dec = e.touches.length === 1 && canPage(e.target) ? '' : 'native'; }, { passive: true });
  sesSheet.addEventListener('touchmove', e => { if(dec === 'native' || e.touches.length > 1) return; const p = e.touches[0], dy = p.clientY - tsy, dx = p.clientX - tsx;
    if(!dec){ if(Math.abs(dy) + Math.abs(dx) < 3) return; dec = Math.abs(dy) > Math.abs(dx) && !canScrollDir(tEl, dy) ? 'mine' : 'native'; }
    if(dec === 'mine' && e.cancelable) e.preventDefault(); }, { passive: false });
  let mode = '', pEl = null;
  dragger(sesSheet, { axis: 'y', slop: 8,
    item: e => { if(!canPage(e.target)) return null; pEl = e.target; return sesSheet; },
    claim: (dx, dy) => !canScrollDir(pEl, dy),
    start: s => { y0 = s.dy; base = 0;
      if(returning && R){ base = Math.max(0, -new DOMMatrix(getComputedStyle(R.c).transform).m42); stopAnim(); returning = false; pk.classList.remove('pkret'); mode = 'ride'; put(-base, menuAt(base)); return; }   // caught on its way back: it carries on from there (one read, at the start)
      mode = s.dy < 0 && canRide() ? 'ride' : 'page';
      if(mode === 'ride'){ stopAnim(); riding = true; pk.classList.remove('pkcancel', 'pkdim'); pk.classList.add('pkdrag'); sh.style.transform = 'translate3d(0,100%,0)'; $('sesAddEx').click(); R = geo(lastCard()); }
      else pgStart(); },
    move: s => { const dy = s.dy - y0; if(mode === 'page'){ pgMove(dy); return; } if(!R) return; const d = Math.max(0, base - dy); put(-d, menuAt(d)); },
    end: (s, ok) => { const dy = s.dy - y0; if(mode === 'page'){ pgEnd({ dy, vy: s.vy }, ok); return; } if(!R){ riding = false; return; } const d = Math.max(0, base - dy); base = 0;
      if(ok && s.vy < .3 && (d > Math.min(140, R.cb * .22) || (s.vy < -.45 && d > 24))){ Phone.haptic();
        pair('card', -d, Math.min(-d, -(R.cb + GAP)), s.vy, () => { riding = false; pk.classList.add('pkdim'); }); }   // open: the card waits up out of sight, the menu is an ordinary window again
      else { cool = Date.now() + 600; returning = true; pk.classList.add('pkret'); pair('card', -d, 0, s.vy, () => { returning = false; pk.classList.remove('pkret'); landAt(); riding = false; rideCool = Date.now() + 150; pk.classList.add('pkcancel'); close('ovExPick'); }); } } });
  // a mouse wheel or trackpad (computer): one notch, one exercise; down on the last one opens the menu
  let wAcc = 0, wCool = 0;
  bd.addEventListener('wheel', e => { if(returning || !canPage(e.target) || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; e.preventDefault(); const now = Date.now(); if(now < wCool) return;
    wAcc += e.deltaY; if(Math.abs(wAcc) < 40) return; const cs = cards(), i = curIx(), to = i + Math.sign(wAcc); wAcc = 0; wCool = now + 450;
    if(to >= cs.length){ $('sesAddEx').click(); return; } if(to >= 0) showCard(cs[to]); }, { passive: false });
  // owner 21 Dec 2026: a tap on the tip does what the swipe does, with the same motion: Swipe For Next turns the page to the next exercise (the
  // page-turn spring), Swipe To Add sends the last card up and brings the exercise menu in under it (the ride spring). Nothing is scrolled by the browser.
  const TIPV = -.6;   // as if a gentle flick up (px per ms)
  $('sesTip').addEventListener('click', () => { if(!active || !active.exercises.length || PG || riding || dropping || returning || WHEEL || pk.classList.contains('open')) return;
    const cs = cards(), i = curIx(); if(!cs.length) return;
    if(i < cs.length - 1){ pgStart(); pgEnd({ dy: -1, vy: TIPV }, true); return; }   // pgEnd gives the buzz as the next exercise lands
    if(!canRide()) return; Phone.haptic(); stopAnim(); riding = true; pk.classList.remove('pkcancel', 'pkdim'); pk.classList.add('pkdrag'); sh.style.transform = 'translate3d(0,100%,0)';
    $('sesAddEx').click(); R = geo(lastCard()); put(0, menuAt(0)); pair('card', 0, -(R.cb + GAP), TIPV, () => { riding = false; pk.classList.add('pkdim'); }); });
  $('sesAddEx').addEventListener('click', () => { if(riding) return; stopAnim(); pk.classList.remove('pkdrag', 'pkcancel', 'pkdim'); sh.style.transform = ''; }, true);
  // the app's own scrolling (dots, the tip, reopening, a card growing): when it stops, the card on screen is worked out again
  let tm = 0, settle = () => {};
  bd.addEventListener('scrollend', () => { if(bd.classList.contains('moving') && !PG){ clearTimeout(tm); settle(); } }, { passive: true });
  bd.addEventListener('scroll', () => { if(PG) return; if(!bd.classList.contains('moving')) bd.classList.add('moving'); clearTimeout(tm);
    tm = setTimeout(settle = () => { if(PG) return; markPages(); livePage(); bd.classList.remove('moving'); prep();
      if(!pk.classList.contains('open') && onAdd() && Date.now() >= cool) toLast(); }, 120); }, { passive: true });   // never left resting on the empty Add page
  // the browser is told before the finger lands that a downward pull on the top strip (and on the list while it is at the top) is ours, not a scroll
  const markLive = () => { pk.classList.toggle('pklive', live()); pk.classList.toggle('pkattop', $('pkBody').scrollTop <= 0); };
  $('pkBody').addEventListener('scroll', () => { const t = $('pkBody').scrollTop <= 0; if(t !== pk.classList.contains('pkattop')) pk.classList.toggle('pkattop', t); }, { passive: true });
  new MutationObserver(ms => { markLive();   // opened any other way (a tap, the Workout Library): the ordinary window, nothing left over from a swipe
    if(!riding && pk.classList.contains('open') && ms.some(m => !/\bopen\b/.test(m.oldValue || ''))){ stopAnim(); pk.classList.remove('pkdrag', 'pkcancel', 'pkdim'); sh.style.transform = ''; }
    if(!pk.classList.contains('open') && !riding && !dropping && R) land(); if(!pk.classList.contains('open') && !pk.classList.contains('closing')) setTimeout(prep, 0); }).observe(pk, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });   // closed by a pick or Done: the card is simply back in its place
  new MutationObserver(() => { if(pk.classList.contains('open')) return;
    setTimeout(() => { if(!onAdd() || Date.now() < cool) return; toLast(); }, 450); }).observe(pk, { attributes: true, attributeFilter: ['class'] });
  // pull the menu down to put it away (live workout only): anywhere above the first row of exercise tiles (the title strip, Upper | All Muscles | Lower,
  // the filters, the results title; owner 2026-12-08), or the list once it is scrolled to the top
  const PK_PULL = '.pktop,.pkreg,#pkFil,.pkrtop,#pkHold';
  let where = '', ty = 0, tx = 0;
  sh.addEventListener('touchstart', e => { const p = e.touches[0]; ty = p.clientY; tx = p.clientX; where = e.target.closest(PK_PULL) ? 'top' : e.target.closest('#pkBody') ? 'list' : ''; }, { passive: true });
  sh.addEventListener('touchmove', e => { if(!where || !live() || !e.cancelable || e.touches.length > 1) return; const p = e.touches[0], dy = p.clientY - ty, dx = p.clientX - tx;   // the list doesn't scroll or bounce while it is pulled
    if(dy > 0 && dy > Math.abs(dx) && (where === 'top' || $('pkBody').scrollTop <= 0)) e.preventDefault(); }, { passive: false });
  let fromTop = false;
  dragger(sh, { axis: 'y', slop: 8,
    item: e => { if(!live() || riding || dropping || e.target.closest('input,.pksearch') || !e.target.closest(PK_PULL + ',#pkBody')) return null; fromTop = !!e.target.closest(PK_PULL); return sh; },
    claim: (dx, dy) => dy > 0 && (fromTop || $('pkBody').scrollTop <= 0),
    start: s => { y0 = s.dy; rideOpen(); },
    move: s => { if(!R) return; const dy = s.dy - y0, y = dy > 0 ? dy : rubber(dy, R.H) * .3; put(Math.min(0, y - GAP - R.cb), y); },
    end: (s, ok) => { if(!R) return; const y = Math.max(0, s.dy - y0);
      if(ok && (y > R.H * .22 || (s.vy > .45 && y > 24))){ Phone.haptic(); drop(y, s.vy); }
      else pair('menu', y, 0, s.vy, () => pk.classList.add('pkdim')); } });
  // the Back arrow (live workout): the same drop as a pull, the card comes down with the menu (a search or Select mode is still left first)
  $('pkBar').addEventListener('click', e => { if(!e.target.closest('.sback') || !live() || riding || dropping || $('exSearch').value || PK.selOn) return;
    e.stopImmediatePropagation(); e.preventDefault(); Phone.haptic(); if(rideOpen()) drop(0, 0); else close('ovExPick'); }, true);
}
$('sesDots').addEventListener('click', e => { const d = e.target.closest('[data-dot]'); if(!d) return; $('sesBody').querySelectorAll(':scope>.exc.far').forEach(c => c.classList.remove('far'));   /* a jump across several: the cards on the way show while it travels */ showCard($('sesBody').querySelectorAll(':scope>.exc')[+d.dataset.dot]); });
// Workout Done: Save As Workout (the old pop-up after finishing now lives here)
$('smBody').addEventListener('click', e => { const ef = e.target.closest('[data-ef]'); if(ef){ Phone.haptic(); setEffort(+ef.dataset.ef * 2); return; }   if(e.target.closest('[data-smtpl]') && SM_SES){ Phone.haptic(); askSaveTpl(SM_SES, true); }   // a tap on a word: its upper step (the word's middle)
  const up = e.target.closest('[data-smtplupd]'); if(up && SM_SES){ Phone.haptic(); const tp = tpls.find(x => x.id === SM_SES.tplId), nx = tplChangeOf(SM_SES);   // item 6: only on this tap, never by itself
    if(tp && nx){ tp.exercises = nx; saveG('tpl'); renderAll(); toast(t('tplUpdatedT', { n: tp.name }), undefined, undefined, 'workout'); } up.remove(); }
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
$('svChg').addEventListener('click', e => { const b = e.target.closest('[data-svc]'); if(b) svToggle(b.dataset.svc); });   // 0.7.11 #7: tap a change to leave it out
$('svSkip').addEventListener('click', () => { SV = null; close('ovSaveTpl'); });
$('svNo').addEventListener('click', () => { Phone.haptic(); SV = null; close('ovSaveTpl'); });   // No Thanks (mockup): nothing saved

// Workout Library: open a past workout
$('gTplV').addEventListener('click', e => {
  const s = e.target.closest('[data-ses]'); if(s){ const ses = sessions.find(x => x.id === s.dataset.ses); if(!ses) return;
    if(e.target.closest('[data-sessave]')){ Phone.haptic(); return askSaveTpl(ses, true); } showSummary(ses); }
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
    if(L && W){ const ps = fz.querySelectorAll('path.rbln'), off = String((-L * prog).toFixed(2)); ps.forEach(p => p.setAttribute('stroke-dashoffset', off));   // the lines burn from the left and meet on the right
      const g = $('rbGlow'); if(g){ const x = ps[0].getPointAtLength(Math.min(L, L * prog)).x; g.style.transform = `translate3d(${Math.min(W, Math.max(0, x)).toFixed(1)}px,0,0)`; } }   // owner 2026-12-15: the faded fill slides along behind the burning tip (its soft front sits on the tip)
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
$('ovExSet').addEventListener('click', e => {
  if(e.target.closest('[data-exsreset]')){ Phone.haptic(); if(settings.gxEx) delete settings.gxEx[EXS_EX]; Store.save('settings', settings); return exsChanged(); }
  const hm = e.target.closest('[data-hm]'); if(hm){ Phone.haptic(); exsToggleM(hm.dataset.hm); return exsChanged(); }
  const kg = e.target.closest('[data-kgs]'); if(kg){ Phone.haptic(); const v = kg.dataset.kgs === 'auto' ? 'auto' : +kg.dataset.kgs; exsSetKg(v); exsKgPaint(v); return; }   // never redraws the card
  const g = e.target.closest('[data-gxk]'); if(g){ const k = g.dataset.gxk; Phone.haptic();
    if(exsOne() && !GX_EACH.includes(k)) toast(t('exsSharedT'), undefined, undefined, 'info');   // shared by all exercises: changed for all
    exsSet(k, !exsOn(k)); return exsChanged(); }
});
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

// 0.7.9.6 Pick Exercise: the back arrow sits in the title row of the solid top strip
{ const b = $('ovExPick').querySelector('.sheet>.sback'); if(b) $('pkBar').prepend(b); }

// 0.7.10.2 the app opens: a rank lower than last seen (a long break, say) shows once as Rank Changed (rank-fx.js)
setTimeout(() => { if(ui.setupDone) RankFx.onOpen(); }, 900);

// Effort slider: slide the thumb along the track (the shared drag helper; the thumb follows with transform only), tap a stage to pick it
// Effort slider: one smooth slider. The knob follows the finger 1:1 (the shared drag helper; --efp moves it with transform only, the track is
// measured once at the start) and stays where it is let go. The track is 10 equal zones: the zone under the knob is the step saved (1-10);
// the word above shows which of the 5 words it is in. A tap on a word picks that word.
const efPos = st => Math.max(0, Math.min(1, (st.x - st.efr.left - 13) / Math.max(1, st.efr.width - 26)));
dragger($('smBody'), { axis: 'x', slop: 4, item: e => e.target.closest('.eftrack'),
  start: st => { st.efr = st.it.getBoundingClientRect(); st.it.classList.add('drag'); },
  move: st => { const p = efPos(st), v = efStepAt(p); st.it.style.setProperty('--efp', p); if(st.efv !== v){ st.efv = v; setEffort(v, true); } },
  end: st => st.it.classList.remove('drag') });

// the same slider in the Edit Workout window: it changes the draft only (Save writes it with everything else); tapping the chosen word again = Not Rated
$('heEffort').addEventListener('click', e => { const ef = e.target.closest('[data-ef]'); if(ef && HE){ Phone.haptic(); heEffort(+ef.dataset.ef * 2, true); } });
dragger($('heEffort'), { axis: 'x', slop: 4, item: e => e.target.closest('.eftrack'),
  start: st => { st.efr = st.it.getBoundingClientRect(); st.it.classList.add('drag'); if(HE) HE.drag = true; },
  move: st => { const p = efPos(st), v = efStepAt(p); st.it.style.setProperty('--efp', p); if(HE) HE.efp = p;
    if(st.efv !== v && HE){ const was = RecoveryCore.effortWord(RecoveryCore.effortOf(HE.d)); st.efv = v; HE.d.effort10 = v; delete HE.d.effort;
      const l = $('heEffort').querySelector('.efv'); if(l) l.textContent = t(efWordKey(v)); st.it.classList.remove('none'); if(was !== RecoveryCore.effortWord(v)) Phone.haptic(); } },
  end: st => { st.it.classList.remove('drag'); if(HE){ HE.drag = false; if(st.efv != null){ HE.dragAt = Date.now(); heEffort(); } } } });

$('smEditB').addEventListener('click', () => { if(SM_SES){ Phone.haptic(); openHistEdit(SM_SES); } });
// Highlights / Records dots follow the scrolled page
$('smBody').addEventListener('scroll', e => { const sc = e.target.closest && e.target.closest('.smsnap'); if(!sc) return; const dots = sc.parentNode.querySelectorAll('.smdots i'); if(!dots.length) return; const per = sc.classList.contains('smhl') ? 3 : 1, rows = sc.children.length, pages = Math.ceil(rows / per), h = sc.children[0].offsetHeight * per || 1, i = Math.min(dots.length - 1, Math.round(sc.scrollTop / h * (dots.length > 1 ? 1 : 0))); dots.forEach((d, j) => d.classList.toggle('on', j === Math.min(i, pages - 1))); }, true);

// Done: closes the summary, then (for a workout just finished) offers Save As New Workout as its own window
$('smDone').addEventListener('click', () => { const ses = SM_SES, ask = SM_FRESH && ses && (!tpls.some(x => x.id === ses.tplId) || tplChangeOf(ses)) && ses.exercises.some(x => !isCardio(x.exId)); close('ovSummary'); if(ask) setTimeout(() => askSaveTpl(ses), 260); });
