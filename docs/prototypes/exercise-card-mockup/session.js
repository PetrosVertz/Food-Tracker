
// =====================================================================================================================
// LIVE WORKOUT board: a whole workout session around the same card (Exercise Settings changes show up here too).
// Ported from the app: the seven-segment clock, hourglass and the rest bracket (js/ui.js, js/gym.js, js/wire/10-workout.js).
// =====================================================================================================================
${PORT}
const t = k => ({ sub15: 'Subtract 15 seconds', add15: 'Add 15 seconds', skip: 'Skip' }[k] || k);
const LIB = [
  ['bench', 'Bench Press', 'Chest', 'Barbell', 'up'], ['incdb', 'Incline Dumbbell Press', 'Chest', 'Dumbbell', 'up'], ['chestm', 'Chest Press Machine', 'Chest', 'Machine', 'up'],
  ['ohp', 'Overhead Press', 'Shoulders', 'Barbell', 'up'], ['lat', 'Lateral Raise', 'Shoulders', 'Dumbbell', 'up'], ['pushdown', 'Rope Pushdown', 'Triceps', 'Cable', 'up'],
  ['dips', 'Dips', 'Triceps', 'Bodyweight', 'up'], ['row', 'Seated Cable Row', 'Back', 'Cable', 'up'], ['pulldown', 'Lat Pulldown', 'Back', 'Machine', 'up'],
  ['curl', 'Barbell Curl', 'Biceps', 'Barbell', 'up'], ['squat', 'Back Squat', 'Quads', 'Barbell', 'lo'], ['legpress', 'Leg Press', 'Quads', 'Machine', 'lo'],
  ['rdl', 'Romanian Deadlift', 'Hamstrings', 'Barbell', 'lo'], ['calf', 'Standing Calf Raise', 'Calves', 'Machine', 'lo']];
LIB.forEach(([k, n, m, e]) => { EX[k] = { n, m, e }; });
EX.pulldown.both = true;   // a machine that can take positions AND attachments: shows both icons
const PHS = { bench: ['60', '8'], incdb: ['22', '10'], ohp: ['40', '8'], chestm: ['45', '10'] };
function mkSets(k){ const ph = PHS[k] || ['20', '10'], n = () => newS({ w: ph[0], r: ph[1] }, { t: 'N' });
  if(k === 'bench') return [newS({ w: ph[0], r: ph[1] }, { t: 'N', mh: 1, mn: 2, mr: 3 }), n(), n()];
  if(k === 'incdb') return [n(), { t: 'P', l: newS({ w: '22', r: '10' }), r: newS({ w: '22', r: '10' }) }];
  return [n(), n(), n()]; }
const mkItem = k => ({ k, sets: mkSets(k), ended: false });
let W = null, board = 'settings', cameFromSession = false, DEMO = null, REST = null, REST_LEN = 20, wbell = null;
function newWorkout(){ W = { name: 'Push', t0: Date.now(), items: ['bench', 'ohp', 'incdb'].map(mkItem), cur: 0, done: false }; REST = null; }
newWorkout();
const cap = () => ({ ex, sets: SETS, ended: ENDED });
const applyState = s => { ex = s.ex; SETS = s.sets; ENDED = s.ended; };
const saveCur = () => { if(W && W.cur < W.items.length){ W.items[W.cur].sets = SETS; W.items[W.cur].ended = ENDED; } };
function loadCur(){ if(W.cur < W.items.length){ const it = W.items[W.cur]; ex = it.k; SETS = it.sets; ENDED = it.ended; } }

// ---------- the draw wrapper: one exercise card, or the Add Exercise page at the end ----------
let SCROLLKEY = -1;
function setFades(){ const sl = document.querySelector('#sesBody .setlist'); if(!sl) return; sl.querySelectorAll('.slf').forEach(e => e.remove());
  if(sl.scrollHeight <= sl.clientHeight + 2) return;
  sl.insertAdjacentHTML('afterbegin', '<i class="slf top"></i>'); sl.insertAdjacentHTML('beforeend', '<i class="slf bot"></i>');
  const upd = () => { sl.classList.toggle('st', sl.scrollTop > 2); sl.classList.toggle('sb', sl.scrollTop + sl.clientHeight < sl.scrollHeight - 2); };
  sl.addEventListener('scroll', upd, { passive: true }); upd(); }
// Snap only when the rest timer ends (or is skipped). Scrolling by hand never snaps.
// If the next set is cut off by the bottom blur, the list glides up until the BOTTOM of that set is the bottom of what is shown (earlier sets move up).
let SNAPPING = false;
function snapNext(si){ const sl = document.querySelector('#sesBody .setlist'); if(!sl || board !== 'session') return;
  const nx = SETS.findIndex((s, i) => i > si && s.t === 'N' && !s.done); if(nx < 0) return;
  const row = sl.querySelector('.setblk[data-si="' + nx + '"]'); if(!row) return;
  const R = sl.getBoundingClientRect(), r = row.getBoundingClientRect(), PAD = 6; let d = 0;
  if(r.bottom > R.bottom - PAD) d = r.bottom - (R.bottom - PAD); else if(r.top < R.top + PAD) d = r.top - (R.top + PAD);
  if(Math.abs(d) < 1) return;
  const to = Math.max(0, Math.min(sl.scrollHeight - sl.clientHeight, sl.scrollTop + d));
  if(motionOff()){ sl.scrollTop = to; return; }
  const from = sl.scrollTop, dur = Math.min(1100, 650 + Math.abs(to - from) * 2), t0 = performance.now(), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // slow, soft start and finish
  const my = SNAPID = (typeof SNAPID === 'number' ? SNAPID : 0) + 1;
  const stop = () => { SNAPID++; }; sl.addEventListener('wheel', stop, { once: true, passive: true }); sl.addEventListener('touchstart', stop, { once: true, passive: true });   // the finger always wins
  const step = now => { if(my !== SNAPID) return; const t = Math.min(1, (now - t0) / dur); sl.scrollTop = from + (to - from) * ease(t); if(t < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
var SNAPID = 0;
function draw(){ const prev = document.querySelector('#sesBody .setlist'), keep = prev && board === 'session' && SCROLLKEY === W.cur ? prev.scrollTop : 0; drawCard();
  if(board === 'session'){ const sl = document.querySelector('#sesBody .setlist'); if(sl && keep) sl.scrollTop = keep; SCROLLKEY = W.cur; setFades(); }
  updateDock(); restKick(); if(board === 'session' && REST && !REST.intro && $('rbWrap')){ REST.intro = true; animateRestIn(); } }
// The rest timer arrives after the set has finished (collapsed, then green): a small blue-outlined square with the hourglass, the same shape as the tick above it, drops out from under
// the tick, then grows to the left (right to left) into the full bracket with the clock and the buttons.
function animateRestIn(){ const w = $('rbWrap'); if(!w || motionOff() || !w.animate) return; const k = w.querySelector('.rbk'); if(!k) return; const fullW = k.offsetWidth, E = 'cubic-bezier(.32,0,.12,1)';
  k.style.marginLeft = 'auto';
  w.animate([{ maxHeight: '0px' }, { maxHeight: '60px' }], { duration: 360, easing: E });
  k.animate([{ transform: 'translateY(-16px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 380, easing: E, fill: 'backwards' });
  k.animate([{ width: '48px', offset: 0 }, { width: '48px', offset: .3 }, { width: fullW + 'px', offset: 1 }], { duration: 960, easing: E, fill: 'backwards' }).onfinish = () => { k.style.marginLeft = ''; }; }
function drawAddPage(){ $('sesBody').className = 'live-on'; $('sesBody').innerHTML = '<button class="addexbig" id="addExBig" type="button">' + ic('<path d="M12 5v14M5 12h14"/>', 22, 2.2) + '<b>Add Exercise</b></button><p class="addhint">Tap to pick one. Swipe back to keep training.</p>'; }

// ---------- boards ----------
function showBoard(b, viaGear){
  if(board === b) return;
  if(board === 'session' || cameFromSession) saveCur();   // the sets on screen belong to the workout only while in the workout (or in its settings, opened with the gear)
  hideBub();
  if(b === 'session'){ if(!viaGear && DEMO) { /* demo state kept */ } board = 'session'; view = 'live'; loadCur(); }
  else { if(!viaGear){ DEMO = DEMO || cap(); } board = 'settings'; view = viaGear ? 'set' : (view || 'set'); if(!viaGear && DEMO){ applyState(DEMO); } else { loadCur(); } }
  cameFromSession = !!viaGear;
  $('setPane').hidden = board !== 'settings'; $('setTop').hidden = board !== 'settings'; $('demoCtl').hidden = board !== 'settings'; $('sesPane').hidden = board !== 'session'; $('sesPane2').hidden = board !== 'session';
  $('bSettings').setAttribute('aria-pressed', board === 'settings'); $('bSession').setAttribute('aria-pressed', board === 'session');
  document.querySelector('.exback').hidden = board === 'settings' && !viaGear && false;
  draw(); }
$('bSettings').onclick = () => { if(board === 'session'){ DEMO = DEMO || { ex: 'bench', sets: [], ended: false }; } showBoard('settings'); };
$('bSession').onclick = () => { if(board === 'settings'){ DEMO = cap(); } showBoard('session'); };
document.querySelector('.exback').addEventListener('click', () => { if(cameFromSession && board === 'settings'){ showBoard('session'); } });

// ---------- dock: clock, dots, coach, Discard, End Workout ----------
const sesMs = () => Date.now() - W.t0;
function updateDock(){ document.body.classList.toggle('bs', board === 'session'); if(board !== 'session') return; const atEnd = W.cur >= W.items.length - 1; document.querySelector('#sesTip span').textContent = atEnd ? 'Swipe Up To Add An Exercise' : 'Swipe For Next Exercise'; setDigits($('sesClock'), clk(sesMs())); $('sesDkTitle').textContent = W.name; $('sesName').textContent = W.name;
  const n = W.items.length + 1; $('sesDots').innerHTML = Array.from({ length: n }, (_, i) => '<i class="' + (i === W.cur ? 'on' : '') + (i === n - 1 ? ' plus' : '') + '"></i>').join(''); }
// The clock box grows (smoothly) when the time passes one hour: 59:59 becomes 1:00:00 (the first group always has two digits, so 01:00:00).
function clockTick(){ const box = $('sesClock'); if(!box) return; const w0 = box.offsetWidth, v = clk(sesMs()); setDigits(box, v); const w1 = box.offsetWidth;
  if(w0 && Math.abs(w1 - w0) > 2 && box.animate && !motionOff()){ const E = 'cubic-bezier(.32,0,.12,1)', D = 760, dx = w1 - w0, sv = box.firstElementChild;
    // the old digits stay where they were while the box opens to the right and the new hour digits slide in from the left edge (no fade, no flash)
    box.style.overflow = 'hidden'; box.animate([{ width: w0 + 'px' }, { width: w1 + 'px' }], { duration: D, easing: E });
    if(sv && sv.animate) sv.animate([{ transform: 'translateX(' + (-dx) + 'px)' }, { transform: 'translateX(0)' }], { duration: D, easing: E });
    setTimeout(() => { box.style.overflow = ''; }, D + 30); } }
$('clkJump').onclick = () => { W.t0 -= 59 * 60 * 1000 + 50 * 1000; clockTick(); };
setInterval(() => { if(board === 'session' && W) clockTick(); tickRest(); restKick(); }, 500);

// ---------- going to another exercise (the card slides in) ----------
let SLIDE = 0;
function goEx(i, dir){ if(i < 0 || i > W.items.length || i === W.cur) return; saveCur(); W.cur = i; loadCur(); hideBub(); draw();
  const el = $('sesBody').firstElementChild; if(el && el.animate && !motionOff()) el.animate([{ transform: 'translateY(' + (dir || 1) * 46 + 'px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' }); }
$('sesTip').addEventListener('click', () => { if(W.cur >= W.items.length - 1) openPicker(); else goEx(W.cur + 1, 1); });
// A vertical swipe on the card's title area or the tip: the card follows the finger 1:1 (transform only), and springs back or commits on release.
// Swiping up on the LAST exercise opens the exercise menu (the picker); pressing End Exercise never does.
{ let sw = null; const cardEl = () => $('sesBody').firstElementChild;
  document.addEventListener('pointerdown', e => { if(board !== 'session' || PICK) return; const hit = e.target.closest('.exhead, #sesTip'); if(!hit || e.target.closest('button:not(#sesTip), .ctl:not(.exname)')) return; sw = { y: e.clientY, x: e.clientX, dy: 0, el: cardEl(), go: false }; });
  document.addEventListener('pointermove', e => { if(!sw || !sw.el) return; const dy = e.clientY - sw.y, dx = e.clientX - sw.x; if(!sw.go){ if(Math.abs(dy) < 8 || Math.abs(dy) < Math.abs(dx)) return; sw.go = true; }
    const last = W.cur >= W.items.length - 1, first = W.cur === 0, damp = (dy < 0 && last) || (dy > 0 && first) ? .35 : .7; sw.dy = dy; sw.el.style.transform = 'translateY(' + (dy * damp) + 'px)'; });
  const end = () => { if(!sw) return; const s0 = sw; sw = null; if(!s0.go || !s0.el) return; const dy = s0.dy, el = s0.el, from = dy * (((dy < 0 && W.cur >= W.items.length - 1) || (dy > 0 && W.cur === 0)) ? .35 : .7);
    el.style.transform = '';
    if(Math.abs(dy) > 70){ if(dy < 0 && W.cur >= W.items.length - 1){ openPicker(from); return; } if(dy < 0 && W.cur < W.items.length - 1){ goEx(W.cur + 1, 1); return; } if(dy > 0 && W.cur > 0){ goEx(W.cur - 1, -1); return; } }
    if(el.animate && !motionOff()) el.animate([{ transform: 'translateY(' + from + 'px)' }, { transform: 'translateY(0)' }], { duration: 380, easing: 'cubic-bezier(.2,1.2,.3,1)' }); };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end); }

// ---------- sheets ----------
function sheet(id, html){ const old = document.getElementById(id); if(old) old.remove(); const o = document.createElement('div'); o.className = 'overlay open'; o.id = id; o.innerHTML = '<div class="sheet">' + html + '</div>';
  o.addEventListener('click', e => { if(e.target === o || e.target.closest('[data-close]')) o.remove(); }); document.body.appendChild(o); return o; }
const closeSheets = () => document.querySelectorAll('.overlay.open[id^="mk"]').forEach(o => o.remove());
const exById = k => EX[k] || { n: k, m: '', e: '' };
function infoSheet(k){ const x = exById(k); sheet('mkInfo', '<h2>' + esc(x.n) + '</h2><p class="hint">' + esc(x.m) + ' · ' + esc(x.e) + '</p><div class="infobox"><b>How To</b><p>Set up, brace, lower under control and press back to the start. Keep your shoulder blades pulled back and your feet planted.</p></div><div class="actions"><button class="btn" data-close type="button">Close</button><button class="btn danger" id="infoRm" type="button">Remove From Workout</button></div>');
  $('infoRm').onclick = () => { closeSheets(); removeCur(); }; }
function demoSheet(k){ sheet('mkDemo', '<h2>' + esc(exById(k).n) + ' Form</h2><div class="demobox"><span>Form Video</span></div><p class="hint">A short demonstration plays here in the app.</p><div class="actions"><button class="btn" data-close type="button">Close</button></div>'); }
function swapSheet(){ const cur = exById(ex), alts = LIB.filter(l => l[2] === cur.m && l[0] !== ex);
  const o = sheet('mkSwap', '<h2>Swap Exercise</h2><p class="hint">Same muscle: ' + esc(cur.m) + '. Your sets here are not carried over.</p><div class="swlist">' + (alts.length ? alts.map(l => '<button class="swrow" type="button" data-sw="' + l[0] + '"><b>' + esc(l[1]) + '</b><small>' + l[3] + '</small></button>').join('') : '<p class="hint">No other exercise for this muscle in this mockup.</p>') + '</div><div class="actions"><button class="btn" data-close type="button">Close</button></div>');
  o.addEventListener('click', e => { const b = e.target.closest('[data-sw]'); if(!b) return; W.items[W.cur] = mkItem(b.dataset.sw); loadCur(); o.remove(); REST = null; draw(); say('Swapped to ' + exById(b.dataset.sw).n + '.'); }); }
const ATT = {}, ATTL = ['Rope', 'V-Bar', 'Straight Bar', 'EZ Bar', 'Lat Bar', 'Single Handle', 'D-Handle', 'Ankle Strap'];
// The Attachment menu (first idea): pick the handle or bar used for this exercise; it is remembered for next time. Design still open.
function attachSheet(){ const o = sheet('mkAtt', '<h2>Attachment</h2><p class="hint">What you use on ' + esc(exById(ex).n) + '. It is remembered for next time.</p><div class="attlist">' + ATTL.map(a => '<button type="button" data-a="' + a + '" class="' + (ATT[ex] === a ? 'on' : '') + '">' + a + '</button>').join('') + '</div><div class="actions"><button class="btn" data-close type="button">Close</button></div>');
  o.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if(!b) return; ATT[ex] = ATT[ex] === b.dataset.a ? null : b.dataset.a; o.querySelectorAll('[data-a]').forEach(x => x.classList.toggle('on', x === b && ATT[ex])); say(ATT[ex] ? 'Attachment: ' + ATT[ex] + '.' : 'No attachment chosen.'); draw(); }); }
function removeCur(){ if(W.items.length <= 1){ say('A workout needs at least one exercise in this mockup.'); return; } W.items.splice(W.cur, 1); REST = null; W.cur = Math.min(W.cur, W.items.length - 1); loadCur(); draw(); }
$('sesBody').addEventListener('click', e => { if(board !== 'session') return;
  
  const core = e.target.closest('[data-core]'), k = e.target.closest('[data-k]');
  if(core && core.dataset.core === 'name') return infoSheet(ex);
  if(core && core.dataset.core === 'gear'){ DEMO = DEMO || cap(); scope = 'all'; saveCur(); showBoard('settings', true); return; }
  if(k && k.dataset.k === 'formPill') return demoSheet(ex);
  if(k && k.dataset.k === 'swapPill') return swapSheet();
  if(k && k.dataset.k === 'machine') return say('Machine Position opens its own window (see the second mockup).');
  if(k && k.dataset.k === 'attach') return attachSheet();
  if(k && k.dataset.k === 'rank') return say('Rank: Diamond I. Tap shows how far the next rank is.');
  if(k && k.dataset.k === 'lbAtt') return say('Leaderboard Attempt: logs one attempt with its weight and a tick.'); });
let PICK = null;
// The exercise menu (picker): a full-screen panel. It slides up while the last card moves up; closing it (back arrow, or dragging the title bar down) slides it away
// and the card glides back down to the centre where it was.
function openPicker(from){ if(PICK) return; let reg = 'all', q = ''; const card = $('sesBody').firstElementChild, up = -56;
  const o = document.createElement('div'); o.className = 'pkfull'; o.id = 'mkPick';
  o.innerHTML = '<div class="pkhead" id="pkHead"><button class="mpback2" id="pkBack" type="button" aria-label="Back"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><h2>Add Exercise</h2><span></span></div><div class="pkbody"><div class="p17seg pkreg2" role="group"><button type="button" data-r="up">Upper</button><button type="button" data-r="all" aria-pressed="true">All Muscles</button><button type="button" data-r="lo">Lower</button></div><div class="swlist" id="pkList"></div></div><label class="pksbox2"><input id="pkQ" type="search" placeholder="Search exercises" autocomplete="off"></label>';
  document.body.appendChild(o); PICK = o; o.style.transform = 'translateY(100%)';
  const list = () => { const have = W.items.map(i => i.k); $('pkList').innerHTML = LIB.filter(l => (reg === 'all' || l[4] === reg) && (!q || (l[1] + ' ' + l[2] + ' ' + l[3]).toLowerCase().includes(q))).map(l => '<button class="swrow" type="button" data-add="' + l[0] + '"><b>' + esc(l[1]) + '</b><small>' + l[2] + ' \u00b7 ' + l[3] + (have.includes(l[0]) ? ' \u00b7 In Workout' : '') + '</small></button>').join('') || '<p class="hint">Nothing matches.</p>'; };
  list(); $('pkQ').oninput = e => { q = e.target.value.trim().toLowerCase(); list(); };
  const E = 'cubic-bezier(.2,.9,.25,1)', anim = (el, kf, ms) => el && el.animate && !motionOff() ? el.animate(kf, { duration: ms, easing: E, fill: 'forwards' }) : null;
  requestAnimationFrame(() => { o.style.transition = 'transform .34s ' + E; o.style.transform = 'translateY(0)'; });
  if(card){ card.style.transform = 'translateY(' + up + 'px)'; if(card.animate && !motionOff()) card.animate([{ transform: 'translateY(' + (from || 0) + 'px)' }, { transform: 'translateY(' + up + 'px)' }], { duration: 340, easing: E }); }
  const close = (dragFrom) => { if(!PICK) return; PICK = null; o.style.transition = 'transform .32s ' + E; o.style.transform = 'translateY(100%)'; setTimeout(() => o.remove(), 340);
    const c = $('sesBody').firstElementChild; if(c){ c.style.transform = ''; if(c.animate && !motionOff()) c.animate([{ transform: 'translateY(' + up + 'px)' }, { transform: 'translateY(0)' }], { duration: 420, easing: E }); } };
  $('pkBack').onclick = () => close();
  // dragging the title bar down closes it (follows the finger, springs back if let go early)
  { let dg = null; const head = $('pkHead');
    head.addEventListener('pointerdown', e => { if(e.target.closest('button')) return; dg = { y: e.clientY, dy: 0 }; try{ head.setPointerCapture(e.pointerId); }catch(x){} o.style.transition = 'none'; });
    head.addEventListener('pointermove', e => { if(!dg) return; dg.dy = Math.max(0, e.clientY - dg.y); o.style.transform = 'translateY(' + dg.dy + 'px)'; const c = $('sesBody').firstElementChild; if(c) c.style.transform = 'translateY(' + (up * (1 - Math.min(1, dg.dy / 300))) + 'px)'; });
    const up2 = () => { if(!dg) return; const d = dg; dg = null; if(d.dy > 110) close(); else { o.style.transition = 'transform .32s cubic-bezier(.2,1.2,.3,1)'; o.style.transform = 'translateY(0)'; const c = $('sesBody').firstElementChild; if(c) c.style.transform = 'translateY(' + up + 'px)'; } };
    head.addEventListener('pointerup', up2); head.addEventListener('pointercancel', up2); }
  o.addEventListener('click', e => { const r = e.target.closest('[data-r]'); if(r){ reg = r.dataset.r; o.querySelectorAll('[data-r]').forEach(b => b.setAttribute('aria-pressed', b === r)); list(); return; }
    const a2 = e.target.closest('[data-add]'); if(!a2) return; saveCur(); W.items.push(mkItem(a2.dataset.add)); W.cur = W.items.length - 1; loadCur(); PICK = null; o.style.transition = 'transform .32s ' + E; o.style.transform = 'translateY(100%)'; setTimeout(() => o.remove(), 340); draw();
    const c = $('sesBody').firstElementChild; if(c && c.animate && !motionOff()) c.animate([{ transform: 'translateY(46px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 360, easing: E }); say(exById(a2.dataset.add).n + ' added.'); }); }

// ---------- the rest timer (the app's own bracket: burning fuse, hourglass, seven-segment time, -15 / +15 / Skip) ----------
function bell(){ try{ const A = window.AudioContext || window.webkitAudioContext; if(!A) return; wbell = wbell || new A(); const o = wbell.createOscillator(), g = wbell.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(.0001, wbell.currentTime); g.gain.exponentialRampToValueAtTime(.2, wbell.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, wbell.currentTime + .9); o.connect(g); g.connect(wbell.destination); o.start(); o.stop(wbell.currentTime + .95); }catch(x){} }
// Every set remembers whether its own rest has been used (`rested`). Unticking a set leaves a running timer alone; ticking it again never starts a second one, and a set whose rest already finished
// does not get another. Only a set that has not had its rest yet starts one (it replaces the rest of an earlier set that may still be running).
function onSetDone(s, si){ if(board !== 'session' || s.rested) return; s.rested = true; const secs = s.t === 'N' && false ? 60 : REST_LEN; REST = { end: Date.now() + secs * 1000, total: secs, rang: false, xi: W.cur, si: +si }; }
// after the rest timer is gone: if the next set is cut off by the blur, glide the list so the whole set shows (nothing moves if it already fits)
function revealNext(si){ snapNext(si); }
function tickRest(){ if(!REST) return; const left = REST.end - Date.now();
  if(left <= 0 && !REST.rang){ REST.rang = true; if(isOn('sound', curId())) bell(); try{ navigator.vibrate && navigator.vibrate([300, 120, 300]); }catch(x){}
    setTimeout(() => { const w = $('rbWrap'); if(w) w.classList.add('fold'); setTimeout(() => { if(REST && REST.rang){ const si = REST.si; REST = null; if(board === 'session'){ draw(); revealNext(si); } } }, 360); }, 900); } }
function restAdjust(v){ if(!REST) return; if(v === 'skip'){ const si = REST.si; REST = null; draw(); revealNext(si); return; }
  REST.end = Math.max(Date.now() + 1000, REST.end + +v * 1000); REST.total = Math.max(REST.total, Math.round((REST.end - Date.now()) / 1000)); REST.rang = false; tickRest(); }
$('sesBody').addEventListener('click', e => { const b = e.target.closest('[data-rs]'); if(b) restAdjust(b.dataset.rs); });
$('restLen').onclick = () => { REST_LEN = REST_LEN === 20 ? 90 : 20; $('restLen').textContent = 'Rest: ' + REST_LEN + ' s'; };

// ---------- the dock buttons ----------
$('sesCoach').onclick = () => { const x = exById(ex), cable = x.e === 'Cable', has = ATT[ex];
  if(cable && !has){   // the coach may SUGGEST an attachment and how to use it; only the user's tap saves it (the app never guesses)
    const o = sheet('mkCoach', '<h2>Gym Coach</h2><p class="hint">For ' + esc(x.n) + ' the <b>Rope</b> works well: split the ends at the bottom, keep your elbows pinned to your sides and squeeze the triceps for a second. Want to use it?</p><div class="actions"><button class="btn" data-close type="button">Not Now</button><button class="btn primary" id="coachUse" type="button">Use Rope</button></div>');
    $('coachUse').onclick = () => { ATT[ex] = 'Rope'; o.remove(); draw(); say('Attachment: Rope. The coach will remember it for this exercise.'); }; return; }
  sheet('mkCoach', '<h2>Gym Coach</h2><p class="hint">' + (cable && has ? 'You are using the ' + esc(has) + '. Keep your elbows still and control the way back up. ' : '') + 'Your bench is moving well. Try 62.5 kg for the next set and keep two reps in reserve.</p><div class="actions"><button class="btn" data-close type="button">Close</button></div>'); };
$('sesDiscard').onclick = () => { const o = sheet('mkDisc', '<h2>Discard Workout?</h2><p class="hint">Everything you logged in this workout will be thrown away.</p><div class="actions"><button class="btn" data-close type="button">Keep Training</button><button class="btn danger" id="discYes" type="button">Discard</button></div>'); $('discYes').onclick = () => { o.remove(); newWorkout(); loadCur(); draw(); say('Workout discarded.'); }; };
$('sesFinish').onclick = () => { saveCur(); const sets = W.items.flatMap(i => i.sets.flatMap(s => s.t === 'P' ? [s.l, s.r] : [s])).filter(s => s.done), vol = Math.round(sets.reduce((a, s) => a + (+s.w || 0) * (+s.r || 0), 0));
  const o = sheet('mkEnd', '<h2>Workout Done</h2><div class="sumgrid"><div><b>' + clk(sesMs()) + '</b><small>Time</small></div><div><b>' + W.items.length + '</b><small>Exercises</small></div><div><b>' + sets.length + '</b><small>Sets</small></div><div><b>' + vol.toLocaleString() + ' kg</b><small>Volume</small></div></div><div class="actions"><button class="btn" data-close type="button">Keep Training</button><button class="btn primary" id="endYes" type="button">Finish</button></div>');
  $('endYes').onclick = () => { o.remove(); newWorkout(); loadCur(); draw(); say('Workout saved. A new one started.'); }; };
