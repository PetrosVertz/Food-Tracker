// Wiring that runs at start-up, in order: state, event listeners, first render.
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

const BIG_HEADS = new Set(['chest_mid','chest_upper','lats','upper_back','lower_back','quads','hamstrings','glutes','adductors']);

const MUSCLES = Object.fromEntries([...Object.entries(GROUPS).map(([k, v]) => [k, [v[0], v[1]]]), ...Object.entries(HEADS).map(([k, v]) => [k, [v[0], v[1]]]),
  ['side_delts', ['Side delts','Πλάγιοι δελτοειδείς']], ['rear_delts', ['Rear delts','Οπίσθιοι δελτοειδείς']], ['biceps', ['Biceps','Δικέφαλοι']], ['triceps', ['Triceps','Τρικέφαλοι']], ['abs', ['Abs','Κοιλιακοί']]]);

const ML = k => (MUSCLES[k] || MUSCLES.other)[lang === 'el' ? 1 : 0], EL = k => (EQUIP[k] || EQUIP.machine)[lang === 'el' ? 1 : 0];

const HEAVY = new Set(['bench','incline_bench','squat','front_squat','deadlift','sumo_deadlift','trap_bar_dl','ohp']);

const LIB_ALL = LIB_RAW.map(([id, en, el, eq, p, mu]) => { const m_ = parseMu(mu), th = topHead(m_);
  return { id, en, el, al: ALSO[id] || [], e: EQ[eq], p, mu: m_, h: th, m: HEADS[th] ? HEADS[th][2] : 'other', rest: HEAVY.has(id) ? 180 : REST_BY_PATTERN[p] ?? 90, ...(HOLD[id] ? { hold: HOLD[id] } : {}) }; });
// owner 20 Dec 2026: an exercise that is the same as another (EX_SAME in data/gym.js) is not listed; its names become synonyms (sy) of the one kept
Object.entries(EX_SAME).forEach(([old, keep]) => { const o = LIB_ALL.find(x => x.id === old), k = LIB_ALL.find(x => x.id === keep); if(o && k) k.sy = (k.sy || []).concat([o.en, o.el], o.al); });
const LIB = LIB_ALL.filter(x => !EX_SAME[x.id] && !(typeof TENDON_ON !== 'undefined' && !TENDON_ON && TENDON_NEW.has(x.id)));   // 0.7.11 #18: tendon moves hidden for now (config.js TENDON_ON)

let exGear = Store.load('exGear', {});   // Machine Position + attachment per exercise (handoff parts 04-06); one owner: gearSave() in js/gym.js
let exCustom = cxRestore(Store.load('exCustom', [])), tpls = Store.load('tpls', null), gymPlan = Store.load('gymPlan', {}), sessions = Store.load('sessions', []), active = Store.load('active', null), comeback = Store.load('comeback', null);

// V27: keyed on the list, its length AND its last id (removing one and importing another keeps the length the same)
const EX = () => { const n = exCustom.length, z = (exCustom[n - 1] || {}).id || ''; return (_exc && _exc.a === exCustom && _exc.n === n && _exc.z === z) ? _exc.l : (_exc = { a: exCustom, n, z, l: LIB.concat(exCustom.map(normEx)) }).l; };

// V3 performance: a direct id → exercise lookup, rebuilt whenever EX() hands out a new list (same answers as EX().find, first match wins)
let _exIdx = null;
const exById = id => { const l = EX(); if(!_exIdx || _exIdx.l !== l){ const m = new Map(); l.forEach(x => { if(!m.has(x.id)) m.set(x.id, x); }); _exIdx = { l, m }; }
  let x = _exIdx.m.get(id); if(x) return x;
  // not in the list: a hidden tendon move in a saved workout still reads by its name, a deleted own exercise gets a plain stand-in. Kept, so an old workout does not search the whole library on every look-up
  x = (LIB !== LIB_ALL && LIB_ALL.find(x => x.id === id)) || normEx({ id, en: id, el: id, m: 'other', e: 'machine', rest: 90 }); _exIdx.m.set(id, x); return x; };

// 0.6.9: exercise names are titles — a capital on every word ("Lateral Raise")
const exTitle = s => String(s || '').replace(/(^|[\s(\-/])(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
const exName = x => exTitle((typeof x === 'string' ? exById(x) : x)[lang === 'el' ? 'el' : 'en']);

const isCardio = id => exById(id).m === 'cardio';   // cardio exercises are gone from the app; this stays false for everything (old history reads as plain "other")
// timed hold (dead hang, plank, ...): the set's reps field keeps SECONDS. holdSec = seconds per rep-equivalent (js/data/gym.js › HOLD), 0 for ordinary lifts
const holdSec = id => { const e = exById(id); return e && e.hold > 0 ? e.hold : 0; }, isHold = id => holdSec(id) > 0;
// reps a set counts as in volume, recovery and progress: a hold's seconds ÷ its factor (never below 1), the plain reps otherwise
const setReps = (exId, r) => { const h = holdSec(exId), n = +r || 0; return h && n > 0 ? Math.max(1, Math.round(n / h)) : n; };

// a weight that exists: dumbbells to 1 kg, kettlebells to a real bell (Engines 1.0 fix 7), everything else to 2.5 kg
const KBELLS = [4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48];
const r25 = (x, e) => e === 'dumbbell' ? Math.round(x) : e === 'kettlebell' && x > 0 ? (x > 48 ? Math.round(x / 4) * 4 : KBELLS.reduce((b, k) => Math.abs(k - x) < Math.abs(b - x) ? k : b, KBELLS[0])) : Math.round(x / 2.5) * 2.5;

const repRange = s => { const m = String(s || '').match(/(\d+)\s*[-–]\s*(\d+)/); if(m) return [+m[1], +m[2]]; const n = parseInt(s); return n ? [n, n] : [8, 12]; };

const defReps = rest => rest >= 180 ? '5-8' : rest >= 120 ? '8-12' : rest >= 90 ? '10-15' : '12-20';

// 0.7.1: your latest weigh-in, then the target body weight, then 75
// V3 performance: Progress asks this for every set in the history; the answer is kept only until the current task ends (queueMicrotask),
// and only while the weigh-ins look the same, so a new weigh-in is always seen. Before: one sort of every weigh-in date per set.
let _bw = null;
const bodyW = () => { const w = typeof weights === 'object' && weights ? weights : {}, tb = targets && targets.bw;
  if(_bw && _bw.w === w && _bw.tb === tb && (!_bw.k || w[_bw.k] === _bw.v)) return _bw.out;
  const k = Object.keys(w).filter(d => +w[d] > 30).sort().pop(), out = (k && +w[k]) || tb || 75;
  if(!_bw) queueMicrotask(() => { _bw = null; }); _bw = { w, tb, k, v: k && w[k], out }; return out; };
const gymIsAssist = exId => { const ex = exById(exId); return !!ex && /assist/i.test(`${ex.id} ${ex.en || ''}`); };
const gymBwDash = exId => { const ex = exById(exId); return !!ex && (ex.e === 'bodyweight' || gymIsAssist(exId)); };   // kg box starts with a dash

const e1rm = (w, r, id) => { const load_ = loadOf(id, w); return r >= 1 && r <= 20 && load_ > 0 ? load_ * (1 + r / 30) : 0; };

const fmtRest = s => s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}s`;

// Refinement Patch 09 (#8): every save of the live workout also writes its running rest timer (restT), as clock times, never as a count,
// so a workout reopened after the app was closed or killed shows the rest that is really left (resumeLive below)
const saveG = k => { if(k === 'act' && active){ if(REST && active.exercises[REST.xi]) active.restT = { end: REST.end, total: REST.total, xi: REST.xi, si: REST.si }; else delete active.restT; }
  if(k === 'act' && typeof WorkoutLog !== 'undefined') WorkoutLog.sync(active);   // the workout recorder (js/workout-log.js): writes down what changed since the save before
  return Store.save(GKEY[k], { custom: exCustom, tpl: tpls, plan: gymPlan, ses: sessions, act: active, cb: comeback }[k]); };

if(!tpls){
  const mk = (name, type, ids) => ({ id: uid(), name, type, exercises: ids.map(([id, sets]) => ({ exId: id, sets, reps: isCardio(id) ? '20' : defReps(exById(id).rest), rest: exById(id).rest })) });
  tpls = [];
  saveG('tpl');
}

// ---------- weekly plan feeds Today's food ----------
const WD = () => t('wdShort').split(' ');   // index = getDay(), Sunday first

// the weight a set really moved: body weight + belt on bodyweight moves, body weight − assistance on assisted machines
const loadOf = (exId, w) => gymIsAssist(exId) ? Math.max(0, bodyW() - (+w || 0)) : exById(exId).e === 'bodyweight' ? bodyW() + (+w || 0) : (+w || 0);
// 0.7.1 calories: counted from the sets you did, not the time (rest and a forgotten open workout don't add any).
// About a third of a kcal per kg of body weight per working set, more for big muscles and more reps; warm-ups, drops and single sides count less.
function gymSetKcal(exId, s, bw){
  if(isCardio(exId)) return +s.cal > 0 ? +s.cal : bw * 7 * (+s.r || 0) / 60;   // calories typed from the machine win
  const mu = exById(exId).mu || {}, big = Object.entries(mu).reduce((a, [h, v]) => a + (BIG_HEADS.has(h) ? v : 0), 0) / 100;
  const reps = Math.min(1.4, Math.max(.7, Math.sqrt((setReps(exId, s.r) || 8) / 10)));
  return bw * .33 * (.75 + .45 * big) * reps * (s.type === 'W' ? .5 : 1) * (s.drop ? .6 : 1) * (s.side ? .6 : 1); }

// a set that counts on its own: not a warm-up, not the R half of an L/R pair, not a drop under another set
const isMainSet = s => s.type !== 'W' && s.side !== 'R' && !s.drop;

// real external volume (two 20 kg bells × 12 = 480; 40 kg total × 12 = 480; a Left / Right pair of 20 × 12 = 480); old sets without a convention count w × r as always (js/gym-lat.js)
const exVol = (exId, sets, cv) => { const x = { exId, cv }; return sets.filter(s => s.done && s.type !== 'W').reduce((a, s) => a + Lat.volume(x, s, loadOf), 0); };
// the like-for-like volume records are compared on (per-implement weight × reps × sides), so a two-bell set never fakes a record against older history
const exVolBasis = (exId, sets, cv) => { const x = { exId, cv }; return sets.filter(s => s.done && s.type !== 'W').reduce((a, s) => a + Lat.basis(x, s, loadOf), 0); };

const exAt = el => { const c = el.closest('[data-x]'); return c ? active.exercises[+c.dataset.x] : null; };

$('sesBody').addEventListener('input', e => {
  const x = exAt(e.target), row = e.target.closest('[data-s]'); if(!x || !row) return; const s = x.sets[+row.dataset.s];
  if(e.target.matches('.fld input')){ e.target.size = inSize(e.target.value, e.target.placeholder); fldFit(e.target.closest('.gymsbox')); }
  setTimeout(() => exEndSync(x, row.closest('.exc')), 0);   // 0.7.11 #3: Skip Exercise <-> End Exercise as you type   // the box grows with the number (fallback where CSS field-sizing is missing)
  if(e.target.matches('[data-w]')){ const old = s.w; s.w = e.target.value.replace(',', '.'); latEdited(x, +row.dataset.s, 'w', old); barTipOnce(e.target, x.exId); } if(e.target.matches('[data-r]')){ const old = s.r; s.r = e.target.value; latEdited(x, +row.dataset.s, 'r', old); } if(e.target.matches('[data-cal]')) s.cal = e.target.value; if(e.target.matches('[data-lvl]')) s.lvl = e.target.value; saveG('act');
});
// 0.7.10.4: half reps / negatives are picked on the scroll wheel (openSx in gym.js), not typed
$('sesBody').addEventListener('click', e => { const b = e.target.closest('[data-sxpick]'); if(!b) return; const x = exAt(b), row = b.closest('[data-sxrow]'); if(!x || !row) return; Phone.haptic(); openSx(x, +row.dataset.sxrow, b.dataset.sxpick); });
// keyboard: Arrow Up / Down step half reps / negatives by one (0–30, 0 = none, same fields as the wheel), focus stays on the bracket
// one step up or down for half reps / negatives (0-30, 0 = none); a grey remembered value is the starting point. Returns false when nothing changed
function sxStep(x, j, k, d){ const s = x && x.sets[j]; if(!s) return false;
  const base = +s[k] > 0 ? +s[k] : +sxDraft(s, setDrafts(x, suggestFor(x.exId, x.reps))[j], k) || 0;
  const v = Math.max(0, Math.min(30, base + d)); if(v === (+s[k] || 0) && v > 0) return false; if(v > 0) s[k] = v; else { delete s[k]; sxDismiss(s, k); } saveG('act'); renderSession(); return true; }
$('sesBody').addEventListener('keydown', e => { if(e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; const b = e.target.closest('[data-sxpick]'); if(!b) return;
  const x = exAt(b), row = b.closest('[data-sxrow]'), j = row ? +row.dataset.sxrow : -1, k = b.dataset.sxpick; if(!x || !x.sets[j]) return; e.preventDefault();
  if(!sxStep(x, j, k, e.key === 'ArrowUp' ? 1 : -1)) return;
  const xi = active.exercises.indexOf(x), nb = document.querySelector(`#sesBody .exc[data-x="${xi}"] [data-sxrow="${j}"] [data-sxpick="${k}"]`); if(nb) nb.focus(); });
// the - / + inside the Half Reps and Negatives pills (owner C4)
$('sesBody').addEventListener('click', e => { const b = e.target.closest('[data-sxstep]'); if(!b) return; const x = exAt(b), row = b.closest('[data-sxrow]'); if(!x || !row) return;
  Phone.haptic(); sxStep(x, +row.dataset.sxrow, b.dataset.sxstep, +b.dataset.d); });
// RIR marker: tap a number, or slide the marker with the finger (shared drag helper: 1:1 with transform only, springs to the nearest number on release)
let RIRD = null;
const rirAt = (x, t) => Math.max(0, Math.min(5, Math.floor((x - t.l) / t.w * 6)));
function rirSet(rx, j, n, tap){ const s = rx && rx.sets[j]; if(!s) return; if(tap && s.rir === n){ delete s.rir; sxDismiss(s, 'rir'); } else s.rir = n; saveG('act'); }   // RIR 0 is a real answer (no reps left), not "none"; tapping the chosen number again clears it
dragger($('sesBody'), { axis: 'x', slop: 4, item: e => e.target.closest('.rtrack'),
  start: st => { const tk = st.it, r = tk.getBoundingClientRect(), k = tk.querySelector('.rknob'), kr = k.getBoundingClientRect(), row = tk.closest('[data-sxrow]');
    RIRD = { tk, k, l: r.left, w: r.width, k0: kr.left - r.left, x: exAt(tk), j: row ? +row.dataset.sxrow : -1, n: -1 }; tk.classList.add('drag'); },
  move: st => { const d = RIRD; if(!d) return; const kw = d.w / 6, px = Math.max(0, Math.min(d.w - kw, d.k0 + st.dx)); d.k.style.transform = `translateX(${px}px)`;
    const n = rirAt(d.l + px + kw / 2, d); if(n !== d.n){ d.n = n; d.tk.style.setProperty('--ri', n); d.tk.classList.toggle('z', n === 0); d.tk.querySelectorAll('.rn').forEach(b => b.classList.toggle('at', +b.dataset.rir === n)); Phone.vibrate(5); } },
  end: () => { const d = RIRD; RIRD = null; if(!d) return; d.tk.classList.remove('drag'); d.k.style.transform = '';   // the CSS transition springs it from where the finger let go to the number
    if(d.n >= 0) rirSet(d.x, d.j, d.n); setTimeout(() => { if(active) renderSession(); }, 320); } });
// 0.7.11 #9: #sxWheel is a drumPicker (ui.js): it handles its own drag, taps, wheel and keys
$('sxDone').addEventListener('click', () => { close('ovSx'); sxSave(); });
$('sxClear').addEventListener('click', () => { if(SX) SX.v = null; close('ovSx'); sxSave(); });
$('ovSx').addEventListener('click', e => { if(e.target === $('ovSx')) sxSave(); });   // tapping outside saves (the generic handler closes the window)


$('sesBody').addEventListener('click', e => { if(CARDANIM > Date.now() && e.target.closest('.exc')){ e.stopImmediatePropagation(); e.preventDefault(); } }, true);   // the finish / reopen animation plays: taps wait (~3/4 s)
$('sesBody').addEventListener('click', e => {
  const wb = e.target.closest('[data-wheel]'); if(wb){ if(!WHEEL){ const c = wb.closest('.exc'); if(c && wheelHere(c)) wheelOpen(+c.dataset.x, wb); } return; }   // tools wheel: a tap (or Enter) opens it and leaves it open; a press-and-drag is handled below
  const rs = e.target.closest('[data-rs]'); if(rs) return restAdjust(rs.dataset.rs);
  const sp = e.target.closest('[data-step]'); if(sp) return stepSet(sp);
  const tb = e.target.closest('[data-tierinfo]'); if(tb){ Phone.haptic(); return showTierGap(tb); }
  const rrk = e.target.closest('[data-rerank]'); if(rrk){ Phone.haptic(); return showRerank(rrk); }
  const nab = e.target.closest('[data-rankna]'); if(nab){ Phone.haptic(); return showRankNa(nab); }
  // tiers need body weight + sex: open Settings › Body on top of the workout; after Save the cards redraw with their tier
  if(e.target.closest('[data-tierbody]')){ Phone.haptic(); fillSettings(); open('ovSBody'); $('sBodySave').addEventListener('click', () => { if(active) renderSession(); }, { once: true }); return; }
  const rr = e.target.closest('[data-rir]'); if(rr){ const rx = exAt(rr), rw = rr.closest('[data-sxrow]'); if(rx && rw){ Phone.haptic(); rirSet(rx, +rw.dataset.sxrow, +rr.dataset.rir, true); renderSession(); } return; }   // a tap sets it (a grey remembered RIR is kept by tapping it); the same number again clears it
  const x = exAt(e.target); if(!x) return; const xi = active.exercises.indexOf(x), row = e.target.closest('[data-s]'), s = row ? x.sets[+row.dataset.s] : null;
  const lk = e.target.closest('[data-lrlink]'); if(lk){ lrToggle(x, +lk.dataset.lrlink); const on = lrLinked(x, +lk.dataset.lrlink); lk.classList.toggle('on', on); lk.setAttribute('aria-pressed', String(on)); lk.setAttribute('aria-label', t(on ? 'lrLinkedL' : 'lrUnlinkedL')); lk.innerHTML = svgIcon(on ? 'link' : 'unlink', 15, 2); return; }   // 0.7.11 #10: no redraw, the icon just changes
  const sk = e.target.closest('[data-skip]'); if(sk){ const t2 = x.sets[+sk.dataset.j]; if(t2 && !t2.done){ if(t2.skip) delete t2.skip; else t2.skip = true; saveG('act'); renderSession(); } return; }   // work done on one side only: the other side is simply not recorded
  if(e.target.closest('[data-cv]')){ Phone.haptic(); return openCv(xi, false); }   // the load convention chip
  if(e.target.closest('[data-info]')) return openExInfo(x.exId);
  if(e.target.closest('[data-adddrop]')){ const j = x.sets.map((z, k) => z.drop ? k : -1).filter(k => k >= 0).pop(); if(j !== undefined) addDrop(x, j); saveG('act'); renderSession(); return; }
  if(e.target.closest('[data-type]') && s){ const j = +row.dataset.s;
    // Patch 08 (#34): inside a drop chain the stage badge only toggles D <-> FD (a pair toggles both rows); the dotted Drop button adds the next stage
    if(s.drop){ const on = !s.fd; if(on && hideM('FD', x.exId)) return;   // Failure Drop Set switched off in Exercise Settings: a stage can still go back to a plain drop
      (jointOn(x) && s.side ? Lat.pairIdx(x, j) : [j]).forEach(k => { if(on) x.sets[k].fd = true; else delete x.sets[k].fd; }); Phone.haptic(); saveG('act'); renderSession(); return; }
    const cyc = ['N', 'W', 'D', 'F']; let nt = s.type; for(let q = 0; q < 4; q++){ nt = cyc[(cyc.indexOf(nt) + 1) % 4]; if(nt === 'N' || !hideM(nt, x.exId)) break; }   // skip the markers hidden in Exercise Settings
    if(nt === s.type) return; s.type = nt;
    if(s.type === 'D' && !(x.sets[j + 1] || {}).drop) addDrop(x, j);   // Drop Set: a lighter row appears under it
    if(s.type === 'F'){ while(x.sets[j + 1] && x.sets[j + 1].drop && !x.sets[j + 1].done) x.sets.splice(j + 1, 1); }
    saveG('act'); renderSession(); return; }
  if(e.target.closest('[data-ok]') && s && s.side){ const xi = active.exercises.indexOf(x), si = +row.dataset.s, m = Lat.mate(x, si), rj = s.side === 'R' ? si : m;   // 0.7.11 #10: the pair's chain fades with the tick
    const c = rj >= 0 ? document.querySelector(`#sesBody .exc[data-x="${xi}"] [data-lrlink="${rj}"]`) : null, was = lrState(c); queueMicrotask(() => lrFx(xi, rj, was)); }
  if(e.target.closest('[data-ok]') && s){ const si = +row.dataset.s, was = s.done;   // owner C5: a set with Half Reps / Negatives / RIR open tucks them away first, then turns green and is saved
    if(!was && tickWillFinish(x, s, row) && cardTuck(row, s, () => { if(active) tickSet(x, s, document.querySelector(`#sesBody .exc[data-x="${xi}"] .setrow[data-s="${si}"]`) || row, xi, si); })) return;
    tickSet(x, s, row, xi, si);
    if(was && !s.done) cardUntuck(document.querySelector(`#sesBody .exc[data-x="${xi}"] .setrow[data-s="${si}"]`), s);   // reopened: grey at once, the pills come back down
    return; }
  if(e.target.closest('[data-addset]')){   // Patch 08 (#21): after a failure set the next one starts as a failure draft
    if(!x.t0) x.t0 = Date.now(); const prev = x.sets[x.sets.length - 1], fl = failDraft(prev); const add = x.uni ? uniPair(fl ? prev : undefined) : [newSet(fl ? 'F' : undefined)]; x.sets.push(...add); memTypes(x, add); saveG('act'); renderSession(); focusSet(xi, x.sets.length - (x.uni ? 2 : 1)); return; }
  if(e.target.closest('[data-endex]')){ if(REST && REST.xi === xi){ REST = null; autoEndMark(0); }   // ending the exercise stops its rest timer
    if(!exTouched(x)) x.skipped = true; else delete x.skipped;   // 0.7.11 #3: nothing ticked or typed = a skip
    x.ended = true; if(x.t0 && !x.t1) x.t1 = Date.now(); if(!x.skipped) x.sets = x.sets.filter(z => z.done || (!z.auto && (z.w !== '' || z.r !== ''))); delete active.cur; saveG('act'); renderSession();   // a skip keeps its planned rows for a Reopen
    { const rp = document.querySelector(`#sesBody .exc[data-x="${xi}"] .reopenpill`); if(rp) rp.classList.add('rpin'); }   // 0.7.11 #2: the Reopen pill grows in once, only now
    const next = active.exercises.findIndex((z, j) => j > xi && !z.ended); setTimeout(() => showCard(document.querySelector(`.exc[data-x="${next >= 0 ? next : xi}"]`)), 60); return; }   // owner H2.1: never jumps to the exercise menu; owner 8 Dec 2026: only moves FORWARD to the next open card; on the last card it just ends (Finish Workout / swipe up are the user's)
  if(e.target.closest('[data-reopen]')){ x.ended = false; x.t1 = null; delete x.skipped; saveG('act'); renderSession(); return; }
  if(e.target.closest('[data-rest]')){ const opts = [60, 90, 120, 150, 180, 240, 300]; x.rest = opts[(opts.indexOf(x.rest) + 1) % opts.length] || 90; saveG('act'); renderSession(); return; }
  if(e.target.closest('[data-xrm]')){ active.exercises.splice(xi, 1); if(REST && REST.xi === xi) REST = null; saveG('act'); renderSession(); return; }
});

// the comeback note (top of the live workout and of Gym Buddy) → its window: Use My Normal / Keep It Lighter
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-cbopen],[data-cbown],[data-cbkeep]'); if(!el) return; Phone.haptic(); if(el.dataset.cbopen !== undefined) return openComeback();
  close('ovCb'); if(el.dataset.cbkeep !== undefined){ if(active){ active.cbSeen = 1; saveG('act'); renderSession(); } return; }
  const u = cbOwn(); if(u) toast(t('cbOwnDone'), t('undo'), u, 'strength'); });
$('sesSupps').addEventListener('click', e => {
  const b = e.target.closest('[data-ssup]'); if(!b) return; const k = todayKey(); suppLog[k] = suppLog[k] || {};
  if(suppLog[k][b.dataset.ssup]) delete suppLog[k][b.dataset.ssup]; else suppLog[k][b.dataset.ssup] = true; Store.save('suppLog', suppLog); renderSession(); renderSupps();
});

const bestVolBefore = exId => { const h = exHistory(exId, active && active.id); return h.length ? Math.max(...h.map(z => exVolBasis(exId, z.sets.map(s => ({ ...s, done: true })), z.cv))) : 0; };


$('restBar').addEventListener('click', e => { const b = e.target.closest('[data-rs]'); if(b) restAdjust(b.dataset.rs); });

setInterval(() => { tickRest(); tickHold(); tickClock(); if(typeof restKick === 'function') restKick(); }, 500);

const exScore = (x, key) => HEADS[key] ? (x.mu[key] || 0) : Object.entries(x.mu).filter(([h]) => HEADS[h] && HEADS[h][2] === key).reduce((a, [, v]) => a + v, 0);

// Exercise Picker V27 (js/expick.js) and the custom exercise creator (js/excreate.js)
pkSetup(); cxSetup();

// Petros: one tap adds the exercise and closes the picker; a long press selects several, Add (N) adds them all
$('sesAddEx').addEventListener('click', () => openExPick(addToSession, { multi: true }));


$('ovSwap').querySelector('.pksi').innerHTML = svgIcon('search', 19, 2.1); $('swClr').innerHTML = svgIcon('x', 13, 2.6);
$('swSearch').addEventListener('input', () => { SW.q = $('swSearch').value; $('swClr').classList.toggle('hide', !SW.q.trim()); drawSwap(); $('swList').scrollTop = 0; });
$('swSearch').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); $('swSearch').blur(); } });
$('swClr').addEventListener('click', () => { $('swSearch').value = ''; SW.q = ''; $('swClr').classList.add('hide'); drawSwap(); $('swSearch').focus(); });
if(window.visualViewport){ visualViewport.addEventListener('resize', swFit); visualViewport.addEventListener('scroll', swFit); }
$('swList').addEventListener('click', e => {
  const inf = e.target.closest('[data-exinfo]'); if(inf){ e.stopPropagation(); openExInfo(inf.dataset.exinfo); return; }
  const b = e.target.closest('[data-ex]'); if(!b) return; $('swSearch').blur(); const x = active.exercises[SW.xi], nx = exById(b.dataset.ex);
  const hadDone = x.sets.some(s => s.done); x.exId = nx.id; x.rest = exRest(nx.id); x.volPR = false; x.sets = x.sets.filter(s => s.done).length ? x.sets.filter(s => !s.done).length ? x.sets.map(s => s.done ? s : newSet()) : [...x.sets, newSet()] : x.sets.filter(s => s.type !== 'W').map(() => newSet());
  if(!x.sets.length) x.sets = [newSet()];
  if(!hadDone) latReset(x);   // nothing finished yet: the new exercise starts from its own reviewed layout and load convention (finished sets keep the meaning they were typed with)
  saveG('act'); close('ovSwap'); renderSession(); toast(t('swapped', { n: exName(nx) }), undefined, undefined, 'swap');
});

$('sesNext').addEventListener('click', openNext);

$('nxBody').addEventListener('click', async e => {
  const inf = e.target.closest('[data-exinfo]'); if(inf){ e.stopPropagation(); openExInfo(inf.dataset.exinfo, addToSession); return; }
  const b = e.target.closest('[data-ex]'); if(b){ close('ovNext'); addToSession(b.dataset.ex); return; }
  const ai = e.target.closest('#nxAI'); if(!ai || ai.disabled) return;
  ai.disabled = true; ai.textContent = t('gThinking');
  try{
    const done = active.exercises.map(x => `${exById(x.exId).en}: ${x.sets.filter(s => s.done && s.type !== 'W').map(s => `${s.w}x${s.r}`).join(', ') || 'planned'}`).join('; ');
    const wk = hitsFrom(sessions.filter(s => -daysUntil(s.date) <= 6), false), wkTxt = Object.entries(wk).map(([h, v]) => `${HEADS[h][0]} ${Math.round(v)} sets`).join(', ');
    const av = AthleteGuard.avoid(), names = EX().filter(x => x.m !== 'cardio' && !(av && av(x.id))).map(x => x.en).join('; ');   // Engines 1.0 fix 3: nothing that loads a hurt muscle is on the list
    const r = await gemini(`You are a gym coach. Today's workout type: ${active.type}. Done so far: ${done || 'nothing yet'}. Hard sets per muscle in the last 7 days: ${wkTxt || 'none'}. Goal: ${targets ? targets.goal : 'build muscle'}.
${gymStyleRule()}${AI.knows('gym')}
Suggest the 3 best next exercises to balance this session (fill muscles that are missing, avoid overdoing ones already hit). Pick ONLY from this list, using the exact English names: ${names}.
Reply in ${lang === 'el' ? 'Greek' : 'English'} for the "why". Return ONLY JSON: {"picks":[{"name":string,"why":string,"sets":number,"reps":string}]}`, null, (i, n) => { ai.textContent = `${t('gThinking')} ${i}/${n}`; });
    const picks = (r.picks || []).map(p => ({ ...p, ex: EX().find(x => norm(x.en) === norm(p.name)) || EX().find(x => norm(x.en).includes(norm(p.name)) || norm(p.name).includes(norm(x.en))) })).filter(p => p.ex && !(av && av(p.ex.id)));
    $('nxAIOut').innerHTML = picks.map(p => `<div class="nxrow"><small class="rmeta">${esc(p.why || '')}${p.sets ? ` · ${p.sets}×${esc(p.reps || '')}` : ''} ${AI.badge()}</small>${exTiles([p.ex])}</div>`).join('') || `<p class="hint">${t('nothingHere')}</p>`;
    ai.remove();
  }catch(err){ ai.disabled = false; ai.innerHTML = t('nxAI') + ' ' + AI.badge(); $('nxAIOut').innerHTML = `<p class="hint">${esc(err.message)}</p>`; }
});

// ---------- finish → summary (ties into food and supplements) ----------
// 0.7.3: back with no exercises = no workout (the day goes back to how it was, the button stays "Start Workout")
function gymDropEmpty(){ if(!active || active.exercises.length) return; if(active.dayBefore !== undefined){ if(active.dayBefore) days[active.date] = active.dayBefore; else delete days[active.date]; saveDays(); }
  active = null; saveG('act'); REST = null; $('restBar').classList.add('hide'); keepAwake(false); }

// owner 2026-12-08: Discard is grey with red words and a trash can, as wide as the timer above it; holding it sweeps a red fill across with the words in white
// (.hlbl: a white copy of the label, uncovered by the fill). End Workout carries a chequered flag.
$('sesDiscard').insertAdjacentHTML('afterbegin', `<span class="dkic">${svgIcon('trash', 18, 2.2)}</span>`);
$('sesFinish').insertAdjacentHTML('afterbegin', `<span class="dkic">${svgIcon('flagchk', 18, 2)}</span>`);
{ const b = $('sesDiscard'), l = document.createElement('span'); l.className = 'hlbl'; l.setAttribute('aria-hidden', 'true');
  l.innerHTML = [...b.children].map(c => c.outerHTML).join(''); b.appendChild(l);
  const ck = $('sesClock'), dk = $('sesDock'); if(ck && dk && window.ResizeObserver) new ResizeObserver(() => { const w = ck.offsetWidth; if(w) dk.style.setProperty('--clkw', w + 'px'); }).observe(ck); }
holdButton($('sesDiscard'), 1000, 'holdDiscard', () => {   // the hold is the confirmation: no second question
  if(active && active.dayBefore !== undefined){ if(active.dayBefore) days[active.date] = active.dayBefore; else delete days[active.date]; saveDays(); }   // the day goes back to how it was
  active = null; saveG('act'); REST = null; $('restBar').classList.add('hide'); close('ovSession'); renderAll(); });

holdButton($('sesFinish'), 800, 'holdEnd', () => finishWorkout());

// save the workout. auto = true: ended by itself (no questions, no summary); 'asked': you answered Finish to "Finished Your Workout?".
// Both end at your last logged set.
async function finishWorkout(auto){
  if(!active) return false;
  if(sessions.some(s => s.id === active.id)){ liveDropSaved(); return true; }   // Patch 09: already in past workouts (closed mid-save): never a second copy
  if(!auto) active.exercises.forEach(x => x.sets.forEach(s => { if(!s.done && !s.skip && s.r !== '' && (s.w !== '' || ((gymBwDash(x.exId) || isCardio(x.exId)) && !s.auto && !s.dm))){ if(s.w === '') s.w = '0'; s.done = true; s.at = Date.now(); if(!x.t0) x.t0 = s.at; } }));   // kilograms and reps typed but not ticked: counts as done (bodyweight and cardio: the reps / minutes are enough, as when ticking)
  const doneSets = active.exercises.flatMap(x => x.sets.filter(s => s.done));
  if(!doneSets.length){ if(!auto) toast(t('noSets'), undefined, undefined, 'warning'); return false; }
  // owner 2026-12-08: End Exercise is not needed. Ending the workout ends every exercise that has finished sets (as End Exercise would, at its last set); its sets are kept
  active.exercises.forEach(x => { if(x.ended || !x.sets.some(s => s.done)) return; x.ended = true; const at = Math.max(0, ...x.sets.filter(s => s.done && s.at).map(s => s.at)); if(x.t0 && !x.t1) x.t1 = at || Date.now(); });
  const end = auto ? new Date(lastSetAt()) : new Date(), mins = Math.max(1, Math.round((end - (active.clock0 || new Date(active.start).getTime())) / 60000));
  const bw = bodyW(), kcal = Math.round(active.exercises.reduce((a, x) => a + x.sets.filter(s => s.done).reduce((b, s) => b + gymSetKcal(x.exId, s, bw), 0), 0) / 5) * 5;
  const vol = Math.round(active.exercises.filter(x => !isCardio(x.exId)).reduce((a, x) => a + exVol(x.exId, x.sets, x.cv), 0));
  const skips = [...new Set(active.exercises.filter(x => x.skipped && !x.sets.some(s => s.done)).map(x => x.exId))];   // 0.7.11 #3
  const ses = { ...active, end: end.toISOString(), mins, kcal, vol, ...(skips.length ? { skips } : {}), exercises: active.exercises.map(x => ({ ...x, sets: x.sets.filter(s => s.done).map(s => { if(!s.dx && !s.dm && !s.dmo && !s.rested) return s; const c = { ...s }; delete c.dx; delete c.dm; delete c.dmo; delete c.rested; return c; }) })).filter(x => x.sets.length).map(x => { if(!('attNo' in x)) return x; const c = { ...x }; delete c.attNo; return c; }) };   // attNo: live only   // dx / dm / dmo: draft-only markers, never saved with the workout
  if(!ses.name || ses.name === t('emptyWorkout')) ses.name = typeLabel_(inferDayType(ses.exercises));   // unnamed: Push / Pull / Legs… from what was done
  delete ses.cbSeen; ses.exercises.forEach(x => { delete x.cbn; });
  delete ses.last; delete ses.dayBefore; delete ses.cur; delete ses.restT; delete ses.pg; delete ses.pgTop; delete ses.idleFrom; delete ses.askedAt; delete ses.idleAsked; if(auto === true) ses.autoEnded = true;
  if(typeof WorkoutLog !== 'undefined') WorkoutLog.finish(active, ses, auto); delete ses.tl;   // the recording: a small summary (ses.rec) with the workout, the full timeline in the large store
  ses.recovEst = estimateRecovery(ses); ses.recov = { ...ses.recovEst };
  const rkBefore = rankNow(ses.exercises.map(x => x.exId));   // ranks before this workout (rank-fx.js)
  sessions.push(ses); saveG('ses');
  if(typeof Profiler !== 'undefined') Profiler.afterWorkout(ses);   // beta profiler: RECOVERY+ as issued right after this workout
  const rk = RankFx.afterWorkout(ses, rkBefore);   // ranks that changed in this workout (rank-fx.js)
  // Refinements #8: the rank ups are saved with the workout, so reopening it shows them in Workout Done without replaying the screens
  const ups = RankFx.upList(ses, rk), downs = rk.filter(c => c.kind === 'down'); if(ups.length){ ses.rankUps = ups; saveG('ses'); }
  // the comeback is kept that long so an exercise not done yet still starts light
  if(comeback && cbAge() >= CB_DAYS){ comeback = null; saveG('cb'); }
  active = null; saveG('act'); REST = null; SSNEXT = null; _recMapV = null; if(typeof Social !== 'undefined'){ Social.bubbleOff(); Social.soon(); }
  if(typeof AthleteScore !== 'undefined') try{ AthleteScore.afterWorkout(ses); }catch(e){ console.warn('scorecard', e); }   // Learning 1.0: the next-weight suggestions, checked at the next workout (silent)
  $('restBar').classList.add('hide');
  close('ovSession');
  if(auto === true){ const achAuto = AchUI.afterWorkout(); if(achAuto.length) setTimeout(() => AchUI.announce(achAuto), 900); renderAll(); toast(t('autoEnded', { t: fmtClock(fromMin(end.getHours() * 60 + end.getMinutes())) }), undefined, undefined, 'workout'); RankFx.play(rk.slice(0, 3)); return true; }
  if(gOn('sound')) Phone.sound('done');
  startRecLine(ses);   // the Gym Coach's recovery line: asked now, while the Rank Up screens play (it never waits for them)
  renderAll();
  // Refinements #8 change 23: a Rank Up screen per exercise first (Next is the only way on), then Workout Done; no rank up = straight to Workout Done
  const achNew = AchUI.afterWorkout();   // achievements: worked out once, from the saved workout; the pop-up comes after Workout Done is on screen
  const done = () => { showSummary(ses, true); if(downs.length) RankFx.play(downs.slice(0, 3)); if(achNew.length) setTimeout(() => AchUI.announce(achNew), 450); };
  if(ups.length) RankFx.ups(ups).then(done, done); else done();
  return true;
}

// ---------- 0.7.4.2 auto-end, any number of exercises (replaces the 4-exercise rule) ----------
// 10 min after the last rest ends or is skipped with nothing new logged: "Finished Your Workout?" (Finish / Resume), over whatever page is open.
// No answer for 15 more min: saved to past workouts, ending at the last logged set (Petros, Patch 09 follow-up: was 5 + 10 min). iPhone web apps don't run in the background,
// so with the app closed it's worked out from the saved times when the app opens again.
// A workout with nothing ticked keeps the old check: after 15 min without a tap, Back to Workout / End It (discards it).
const AE_ASK = 10 * 60000, AE_END = 15 * 60000, IDLE_MS = 15 * 60000;
let lastMark = 0, AEQ = null;   // AEQ: our question's answer slot, while it's on screen
function markActive(){ if(!active) return; const now = Date.now(); active.last = now; if(now - lastMark > 15000){ lastMark = now; saveG('act'); } }
$('ovSession').addEventListener('pointerdown', markActive, true); $('ovSession').addEventListener('input', markActive, true);
// the time of the last logged set (sets from before 0.7.4.2 have no time: the last tap instead)
function lastSetAt(){ const ts = active.exercises.flatMap(x => x.sets.filter(s => s.done && s.at).map(s => s.at)); return ts.length ? Math.max(...ts) : active.last || Date.now(); }
// when "Finished Your Workout?" is asked, and when the workout ends by itself (a question on screen always gets its 15 minutes)
function aeTimes(){ const askAt = (active.idleFrom || lastSetAt()) + AE_ASK; return { askAt, due: Math.max(askAt, active.askedAt || 0) + AE_END }; }
async function checkAbandoned(){
  if(!active) return; const now = Date.now();
  if(!active.last){ active.last = now; saveG('act'); }
  if(!active.exercises.some(x => x.sets.some(s => s.done))) return checkEmptyIdle(now);
  const { askAt, due } = aeTimes(); if(now < askAt) return;
  if(now >= due){ if(AEQ && ASK === AEQ){ askDone('timeout'); return; }   // still on screen: close it
    AEQ = null; await finishWorkout(true); return; }                     // never shown, or another question took its place
  if(AEQ || $('ovAsk').classList.contains('open')) return;   // already asking, or another question is open: try again next check
  active.askedAt = now; saveG('act'); Phone.haptic();
  const q = ask(t('aeQ'), t('aeFinish'), t('aeResume')); AEQ = ASK; const a = await q; AEQ = null;
  if(!active) return;
  if(a === 'timeout') return finishWorkout(true);
  if(a) return finishWorkout('asked');
  autoEndMark(0); if(!$('ovSession').classList.contains('open')) openSession();   // Resume: the 5 minutes start again
}
async function checkEmptyIdle(now){
  if(now - active.last < IDLE_MS || active.idleAsked === active.last || $('ovAsk').classList.contains('open')) return;
  active.idleAsked = active.last; saveG('act');
  if(await ask(t('idleQ', { m: Math.round((now - active.last) / 60000) }), t('idleBack'), t('idleEnd'))){ markActive(); saveG('act'); openSession(); return; }
  if(!active) return;
  if(active.dayBefore !== undefined){ if(active.dayBefore) days[active.date] = active.dayBefore; else delete days[active.date]; saveDays(); }
  active = null; saveG('act'); REST = null; $('restBar').classList.add('hide'); renderAll(); toast(t('idleDiscarded'), undefined, undefined, 'delete');
}
// ---------- Refinement Patch 09 (#8): the app always reopens in the live workout ----------
// Start-up (wire/08) and coming back to the app after 60 s or more away: a live workout opens straight away, as it was: every set, ticked or
// only typed, the exercise on screen (pg, pgTop) and the rest timer with the time really left (restT). The workout clock counts from its saved start.
// Nothing new is started and nothing is finished here; a workout already in past workouts is only cleared, and one the "left open" rule
// would end right now (checkAbandoned) is left to that rule instead of opening and closing again.
function liveDropSaved(){ active = null; saveG('act'); REST = null; $('restBar').classList.add('hide'); close('ovSession'); }
function resumeLive(){
  if(!active || !Array.isArray(active.exercises)) return false;
  if(sessions.some(s => s.id === active.id)){ liveDropSaved(); renderAll(); return false; }
  if(active.exercises.some(x => x.sets.some(s => s.done)) && Date.now() >= aeTimes().due) return false;
  const r = active.restT;
  if(!REST && r && r.end > Date.now() && active.exercises[r.xi]) REST = { end: r.end, total: r.total, rang: false, xi: r.xi, si: r.si };
  const pg = active.pg, wasOpen = $('ovSession').classList.contains('open');
  if(!wasOpen){ openSession();
    // back to where the swipe had settled (pgTop), once the window has its size; that exercise's card if the page height changed since
    if(pg > 0) requestAnimationFrame(() => requestAnimationFrame(() => { const bd = $('sesBody'), c = bd.querySelector(`:scope>.exc[data-x="${pg}"]`); if(!c || !active) return;
      bd.scrollTop = active.pgTop || 0; markPages(); const on = bd.querySelectorAll(':scope>.exc')[+(bd.dataset.cur || 0)];
      if(on !== c){ c.scrollIntoView({ block: c.matches('.tall') ? 'start' : 'end' }); markPages(); } })); }
  return true;
}
// the exercise on screen, saved when a swipe settles (wire/10) so a reopened workout lands on it again
function livePage(){ if(!active || !$('ovSession').classList.contains('open')) return; const bd = $('sesBody'), c = bd.querySelectorAll(':scope>.exc')[+(bd.dataset.cur || 0)];
  const x = c ? +c.dataset.x : null; if(x !== null && (active.pg !== x || active.pgTop !== bd.scrollTop)){ active.pg = x; active.pgTop = bd.scrollTop; saveG('act'); } }
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden'){ hiddenAt = Date.now(); return; }
  if(hiddenAt && Date.now() - hiddenAt >= 60000 && !$('ovAsk').classList.contains('open')) resumeLive(); hiddenAt = 0; });
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') setTimeout(checkAbandoned, 600); });
setInterval(checkAbandoned, 15000);


$('smMeal').addEventListener('click', () => { close('ovSummary'); curDay = todayKey(); go('today'); setTimeout(() => { if(AI.hasKey() && targets) $('planBtn').click(); else openLogSearch(); }, 120); });

// Refinements: the Gym Buddy sections are a rotating pill carousel (pillCarousel in ui.js). (Partner, a Coming Soon pill with no screen, was removed.)
const GYM_CAR = pillCarousel($('gTabs'), {
  items: [{ key: 'gym-lib', label: () => t('hubLib') }, { key: 'gym-prog', label: () => t('hubProg') }, { key: 'gym-week', label: () => t('hubWeek') },
    { key: 'gym-rec', label: () => t('hubRec') }],
  onPick: key => { if(location.hash.slice(1) === key) return; navKeepScroll = false; history.replaceState(null, '', '#' + key); route(); },
  page: { area: $('pgGym'), views: () => ['gPlanV', 'gTplV', 'gWeigh', 'gProgV', 'gRecV'].map($).filter(el => !el.classList.contains('hide')),
    // Petros: the section a swipe brings in is shown while the finger moves (ui.js swipePages); RECOVERY+ is drawn only when needed
    viewsFor: key => ({ 'gym-lib': ['gTplV'], 'gym-prog': ['gProgV'], 'gym-week': ['gPlanV'], 'gym-rec': ['gRecV'] }[key] || []).map($),
    prep: key => { if(key === 'gym-rec') renderRecovery(); else if(key === 'gym-prog' && typeof sbmSync === 'function') requestAnimationFrame(sbmSync); } }
});

// Start Workout (pop-up redesign): the workout planned for today first (Week Planner), then Saved Workouts (opens the templates list), then Start Empty Workout.
// The templates list is its own window, #ovTplPick (also redrawn after a swipe-delete while it is open).
// how long it will take them, from their own recorded workouts (WorkoutFlow.forecast); nothing until it is known
function tplMins(tp){ let n = null; try{ n = typeof WorkoutFlow !== 'undefined' ? WorkoutFlow.forecast(tp.exercises) : null; }catch(e){} return n ? ' · ' + t('flwAbout', { n }) : ''; }
function tplRowsHtml(tp, q){
  const list = (tp ? [tp] : []).concat(tpls.filter(x => x !== tp)), shown = q ? Search.filter(list, q, x => [x.name]) : list;
  return shown.map(x => `<button class="strow ${x === tp ? 'today' : ''}" data-st="${x.id}"><span class="t"><b>${esc(x.name)}</b><small>${nExT(x.exercises.length)}${tplMins(x)}${x === tp ? ' · ' + t('stPlannedToday') : ''}</small></span>${x === tp ? `<span class="stplan" role="img" aria-label="${esc(t('stPlannedToday'))}">${svgIcon('star', 22, 1.6)}</span>` : ''}</button>`).join('');
}
function fillTplList(){ const today = planFor(todayKey()), tp = today && today.tpl && tpls.find(x => x.id === today.tpl), q = $('tpkSearch').value.trim();
  const html = tplRowsHtml(tp, q); $('stList').innerHTML = html; $('tpkNone').classList.toggle('hide', !!html || !q); }
function fillStartList(){
  $('stTitle').innerHTML = svgIcon('play', 22, 1.9) + '<span>' + esc(t('stTitleStart')) + '</span>'; $('tpkTitle').innerHTML = gymIco('card', 22, 1.9) + '<span>' + esc(t('tpkTitle')) + '</span>';
  const today = planFor(todayKey()), tp = today && today.tpl && tpls.find(x => x.id === today.tpl);
  $('stBody').innerHTML = (tp ? `<button class="pop-pill on" type="button" data-st="${tp.id}">${svgIcon('calendar', 22, 1.9)}<span>${esc(tp.name)}<small>${t('stPlannedToday')}${tplMins(tp)}</small></span></button>` : '')
    + (tpls.length ? `<button class="pop-pill" type="button" id="stSaved">${gymIco('card', 22, 1.9)}<span>${t('savedTpls')}</span></button>` : '')
    + `<button class="pop-pill" type="button" data-st="">${svgIcon('emptywk', 22, 1.9)}<span>${t('startEmpty')}</span></button>`;
  if($('ovTplPick').classList.contains('open')) fillTplList();
}
$('tpkSi').innerHTML = svgIcon('search', 20, 2); $('stBk').innerHTML = svgIcon('back', 22, 2.2); $('tpkBk').innerHTML = svgIcon('back', 22, 2.2);

$('gStart').addEventListener('click', () => {
  if(active) return openSession();
  if(!tpls.length) return startSession(null);   // nothing saved yet: straight into an empty workout
  fillStartList();
  gymHeadRobot('stCoach'); open('ovStart');
});

const startPick = e => { const b = e.target.closest('[data-st]'); if(b) startSession(tpls.find(x => x.id === b.dataset.st) || null); };
$('stList').addEventListener('click', startPick);
$('stBody').addEventListener('click', e => { if(e.target.closest('#stSaved')){ Phone.haptic(); $('tpkSearch').value = ''; fillTplList(); open('ovTplPick'); return; } startPick(e); });
$('tpkSearch').addEventListener('input', fillTplList);

$('gScanBtn').addEventListener('click', () => { Phone.haptic(); startWkScan(); });   // Patch 18 (#27): header QR icon (was a wide button in the list)
$('gTplV').addEventListener('click', e => {
  if(e.target.closest('#tpNew')) return openTplNew();
  if(e.target.closest('[data-libjump]')){ Phone.haptic(); $('gTplV').querySelector('[data-libsec="past"]').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
  const c = e.target.closest('[data-tp]'); if(!c) return; const x = tpls.find(y => y.id === c.dataset.tp);
  if(e.target.closest('[data-qr-tp]')){ Phone.haptic(); return openWkQR(x); }
  openTpl(x);
});

// 0.7.7 gym-qr: Scan a Workout — the camera stops whenever the window closes
new MutationObserver(() => { if(!$('ovWkScan').classList.contains('open')) stopWkScan(); }).observe($('ovWkScan'), { attributes: true, attributeFilter: ['class'] });
$('wsPhotoBtn').addEventListener('click', () => $('wsPhoto').click());
$('wsPhoto').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; wkScanPhoto(f); });
// 0.7.7 gym-qr: let the screen sleep again when the QR closes (unless a live workout is keeping it on)
new MutationObserver(() => { if(!$('ovWkQR').classList.contains('open') && !$('ovSession').classList.contains('open')) Phone.keepScreenOn(false); })
  .observe($('ovWkQR'), { attributes: true, attributeFilter: ['class'] });

document.querySelectorAll('#tpType button').forEach(b => b.addEventListener('click', () => { TP.type = b.dataset.v; setSeg('#tpType', TP.type); }));

$('tpList').addEventListener('click', e => {
  const r = e.target.closest('[data-i]'); if(!r) return; const i = +r.dataset.i, x = TP.exercises[i];
  if(e.target.closest('[data-demo2]')) return openDemo(x.exId);
  if(e.target.closest('[data-rd]')) x.reps = bumpReps(x.reps, -1); if(e.target.closest('[data-ru]')) x.reps = bumpReps(x.reps, 1);
  if(e.target.closest('[data-trest]')){ const o = [60, 90, 120, 150, 180, 240]; x.rest = o[(o.indexOf(x.rest) + 1) % o.length] || 90; }
  if(e.target.closest('[data-rsd]')) x.rest = Math.max(30, rest30(x.rest) - 30); if(e.target.closest('[data-rsu]')) x.rest = Math.min(300, rest30(x.rest) + 30);
  if(e.target.closest('[data-sd]')) x.sets = Math.max(1, x.sets - 1); if(e.target.closest('[data-su]')) x.sets = Math.min(10, x.sets + 1);
  if(e.target.closest('[data-rm]')) TP.exercises.splice(i, 1);
  if(!e.target.matches('[data-reps]')) drawTpl();
});

$('tpList').addEventListener('input', e => { if(e.target.matches('[data-reps]')) TP.exercises[+e.target.closest('[data-i]').dataset.i].reps = e.target.value; });

// Petros: one tap adds one exercise (its card with Sets and Rest, ready to change) and closes the picker; a long press selects several,
// Add (N) adds them all with the usual sets and rest, then each card is set one by one. The first new card is brought into view.
$('tpAdd').addEventListener('click', () => openExPick(id => { TP.exercises.push({ exId: id, sets: isCardio(id) ? 1 : 3, reps: isCardio(id) ? '20' : defReps(exById(id).rest), rest: exRest(id) }); },
  { multi: true, done: ids => { const first = TP.exercises.length - ids.length; drawTpl();
    const c = $('tpList').querySelector(`.tpcard[data-i="${first}"]`); if(!c) return;
    setTimeout(() => { c.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      $('tpList').querySelectorAll('.tpcard').forEach((el, i) => el.classList.toggle('tpnew', i >= first)); }, 260); } }));

// Create: Empty Workout (asks for the first exercise) or Use Saved Workout (a copy of one you have, saved as a new one). The name is asked at Save.
// Add Workout: the first window on the pop-up foundation (css/layout.css .sheet.pop): plus icon in the title, two pills, the saved list in the taller size
function tnPaint(list){ const sh = $('tnSheet'); sh.classList.toggle('ps', !list); sh.classList.toggle('pl', !!list); $('tnBody').classList.toggle('scrl', !!list); $('tnBody').classList.toggle('fade', !!list); popFit(sh);
  $('tnTitle').innerHTML = (list ? gymIco('card', 22, 1.9) : svgIcon('plus', 22, 1.9)) + '<span>' + esc(t(list ? 'tpkTitle' : 'tnAdd')) + '</span>'; }
$('tnBk').innerHTML = svgIcon('back', 22, 2.2); $('tnEmpty').insertAdjacentHTML('afterbegin', svgIcon('emptywk', 22, 1.9)); $('tnSaved').insertAdjacentHTML('afterbegin', gymIco('card', 22, 1.9));
function openTplNew(){ $('tnChoose').classList.remove('hide'); $('tnList').classList.add('hide'); tnPaint(false); open('ovTplNew'); }
$('tnEmpty').addEventListener('click', () => { close('ovTplNew'); openTpl(null); setTimeout(() => $('tpAdd').click(), 200); });   // straight to the first exercise
$('tnSaved').addEventListener('click', () => { if(!tpls.length) return toast(t('tnNoSaved'), undefined, undefined, 'empty');
  $('tnList').innerHTML = tpls.map(x => `<button class="strow" data-tn="${x.id}"><span class="t"><b>${esc(x.name)}</b><small>${nExT(x.exercises.length)}</small></span></button>`).join('');
  $('tnChoose').classList.add('hide'); $('tnList').classList.remove('hide'); tnPaint(true); });
$('tnList').addEventListener('click', e => { const b = e.target.closest('[data-tn]'); if(!b) return; const x = tpls.find(y => y.id === b.dataset.tn); if(!x) return;
  const c = JSON.parse(JSON.stringify(x)); c.id = null; close('ovTplNew'); openTpl(c); $('tpTitle').textContent = t('newWorkout'); });   // a copy: the original stays as it is

function commitTpl(name){
  TP.type = inferType(TP.exercises); TP.name = name.trim() || typeLabel_(TP.type);
  if(TP.id){ const i = tpls.findIndex(y => y.id === TP.id); if(i >= 0) tpls[i] = TP; else tpls.push(TP); } else { TP.id = uid(); tpls.push(TP); }
  const wd = WPNEW; WPNEW = null; saveG('tpl'); if(wd != null) gymPlan[wd] = { ...(gymPlan[wd] || {}), tpl: TP.id }, saveG('plan');   // built from the Week Planner: it goes on that day
  close('ovTplName'); close('ovTpl'); renderAll(); toast(t('updated'), undefined, undefined, 'saved');
}
$('tpSave').addEventListener('click', () => { TP.type = inferType(TP.exercises); $('tnName').value = TP.name || ''; open('ovTplName'); setTimeout(() => $('tnName').focus(), 150); });
$('tnSave').addEventListener('click', () => commitTpl($('tnName').value));
$('tnName').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); commitTpl($('tnName').value); } });
$('tnBack').addEventListener('click', () => close('ovTplName'));

// Patch 18 (#24, Q16): a saved workout is deleted by swiping its row (Saved Workouts and the Start list) or by HOLDING Delete inside the editor.
// Only the template goes (past workouts keep their records, a running workout is untouched); Undo in the toast puts it back in the same place.
function delTpl(id){ const i = tpls.findIndex(y => y.id === id); if(i === -1) return false; const [gone] = tpls.splice(i, 1);
  const wds = Object.keys(gymPlan).filter(k => gymPlan[k] && gymPlan[k].tpl === id); wds.forEach(k => { gymPlan[k].tpl = 'gym'; }); if(wds.length) saveG('plan');   // its planner days stay Gym days
  saveG('tpl'); renderAll();
  if($('ovStart').classList.contains('open') || $('ovTplPick').classList.contains('open')){ if(tpls.length) fillStartList(); else { close('ovTplPick'); close('ovStart'); } }
  toast(t('deleted', { n: gone.name }), t('undo'), () => { if(!tpls.some(y => y.id === gone.id)) tpls.splice(Math.min(i, tpls.length), 0, gone); saveG('tpl');
    wds.forEach(k => { if(gymPlan[k] && gymPlan[k].tpl === 'gym') gymPlan[k].tpl = id; }); if(wds.length) saveG('plan'); renderAll(); if($('ovStart').classList.contains('open') || $('ovTplPick').classList.contains('open')) fillStartList(); }, 'delete'); return true; }
makeSwipeDelete($('gTplV'), '.card[data-tp]', c => delTpl(c.dataset.tp), { buttons: true });
makeSwipeDelete($('stList'), '.strow', c => delTpl(c.dataset.st), { buttons: true });
// Patch 19 (#58): the same press-and-hold as the live workout's Discard (1 s, fill sweep, haptic, "Hold to Delete" nudge on an early release)
holdButton($('tpDel'), 1000, 'tplHoldDel', () => { const id = TP && TP.id; close('ovTpl'); if(id) delTpl(id); });

$('gProgV').addEventListener('change', e => { if(e.target.id === 'gLast'){ profile.gymLast = e.target.value || null; saveProfile(); renderGym(); } });

$('gProgV').addEventListener('click', e => { const c = e.target.closest('[data-ses]'); if(c){ const s = sessions.find(x => x.id === c.dataset.ses); if(s) showSummary(s); } });

$('dRec').addEventListener('click', e => { if(e.target.closest('[data-gorec]')){ ui.gtab = 'rec'; saveUI(); go('gym'); } });

// Progress: folds; weight chart Day / Week / Month
$('gProgV').addEventListener('click', e => { const pb = e.target.closest('[data-sbmp]');   // Patch 11: the period of the % (1 / 3 / 6 / 12 months, 0 = all time)
  if(pb) return sbmSetPeriod(+pb.dataset.sbmp);
  // Progress redesign (Dec 2026): body, wheel, chips, ring names, the middle of the rings, pieces / exercise buttons (js/progress.js)
  const hub = e.target.closest('[data-sbmhub]'); if(hub){ Phone.haptic(); return openSbm(SBM.cur, SBM.part); }
  const x = e.target.closest('[data-sbmx]'); if(x){ Phone.haptic(); return openSbmEx(x.dataset.sbmx); }
  const pt = e.target.closest('[data-sbmpart]'); if(pt){ Phone.haptic(); return sbmSetPart(pt.dataset.sbmpart || null); }
  const li = e.target.closest('[data-sbmm]'); if(li){ Phone.haptic(); return li.dataset.sbmm === SBM.cur ? openSbm(SBM.cur, SBM.part) : sbmPick(li.dataset.sbmm); }
  const hp = e.target.closest('.sbmfig path[data-h]'); if(hp) sbmBodyTap(hp.dataset.h); });
$('gProgV').addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-sbmhub]')){ e.preventDefault(); openSbm(SBM.cur, SBM.part); } });
$('gProgV').addEventListener('scroll', e => { if(e.target.classList && e.target.classList.contains('sbmwl')) sbmWheelScroll(); }, true);   // the wheel (scroll does not bubble)
$('gProgV').addEventListener('pointerover', e => { if(!e.target.closest('#sbmRings')) return; const x = e.target.closest('[data-sbmx]'); sbmFocus(x ? x.dataset.sbmx : null); });
$('gProgV').addEventListener('pointerout', e => { if(e.target.closest('#sbmRings') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('#sbmRings [data-sbmx]'))) sbmFocus(null); });
// the two windows: their period chooser, an exercise row, the finger-drag readout on the chart
['sbmBody', 'sbmExBody'].forEach(id => { const b = $(id);
  b.addEventListener('click', e => { const pb = e.target.closest('[data-sbmp]'); if(pb) return sbmSetPeriod(+pb.dataset.sbmp); const x = e.target.closest('[data-sbmx]'); if(x){ Phone.haptic(); openSbmEx(x.dataset.sbmx); } });
  b.addEventListener('pointerdown', e => { const s = e.target.closest('svg.sbmlc'); if(s){ if(s.setPointerCapture) s.setPointerCapture(e.pointerId); sbmScrub(s, e); } });
  b.addEventListener('pointermove', e => { const s = e.target.closest('svg.sbmlc'); if(s && (e.pointerType === 'mouse' || e.buttons)) sbmScrub(s, e); });
  b.addEventListener('pointerup', e => { const s = e.target.closest('svg.sbmlc'); if(s && e.pointerType !== 'mouse') setTimeout(() => sbmUnscrub(s), 900); });
  b.addEventListener('pointerleave', () => b.querySelectorAll('svg.sbmlc').forEach(sbmUnscrub), true); });
if('wtMode' in ui){ delete ui.wtMode; saveUI(); }   // Refinements #7: the Day / Week / Month choice is gone, the chart picks its own level

// long press to reorder exercises (workout editor + live workout)
makeSortable($('tpList'), '.tpcard', (a, b, out) => { ssMove(TP.exercises, a, b, out); drawTpl(); },
  (a, b) => { ssMerge(TP.exercises, a, b); drawTpl(); toast(t('ssMade'), undefined, undefined, 'link'); },
  (a, b) => !isCardio(TP.exercises[a].exId) && !isCardio(TP.exercises[b].exId));   // cardio doesn't superset
// the live workout is one exercise per page now, so hold-to-reorder / hold-to-superset live in the workout editor only (the list above)

// swipe to delete: exercises (live workout + workout editor) and sets, with Undo
makeSwipeDelete($('sesBody'), '.exc', c => { const i = +c.dataset.x, gone = active.exercises.splice(i, 1)[0]; if(!gone) return;
  const rest = REST; if(REST && REST.xi === i){ REST = null; $('restBar').classList.add('hide'); } else if(REST && REST.xi > i) REST.xi--;
  saveG('act'); renderSession(); toast(t('exRemoved', { n: exName(gone.exId) }), t('undo'), () => { active.exercises.splice(i, 0, gone); if(rest && rest.xi >= i && REST) REST.xi++; saveG('act'); renderSession(); }, 'remove'); });
makeSwipeDelete($('tpList'), '.tpcard', c => { const i = +c.dataset.i, gone = TP.exercises.splice(i, 1)[0]; if(!gone) return; drawTpl();
  toast(t('exRemoved', { n: exName(gone.exId) }), t('undo'), () => { TP.exercises.splice(i, 0, gone); drawTpl(); }, 'remove'); });
makeSwipeDelete($('sesBody'), '.setrow', row => { const xi = +row.closest('[data-x]').dataset.x, si = +row.dataset.s, x = active.exercises[xi]; if(!x || !x.sets[si]) return;
  // a Left / Right set is ONE set: both of its rows go together (and come back together with Undo), so no lone arm is left behind to throw the numbers off
  Lat.ensurePairs(x); const idx = x.sets[si].side ? Lat.pairIdx(x, si) : [si], gone = idx.map(k => x.sets[k]);
  [...idx].reverse().forEach(k => x.sets.splice(k, 1));
  if(REST && REST.xi === xi){ if(idx.includes(REST.si)){ REST = null; $('restBar').classList.add('hide'); } else REST.si -= idx.filter(k => k < REST.si).length; }
  saveG('act'); renderSession(); toast(t('setRemoved'), t('undo'), () => { idx.forEach((k, n) => x.sets.splice(Math.min(k, x.sets.length), 0, gone[n])); saveG('act'); renderSession(); }, 'remove'); });

// ---------- 0.7.4.3 Gym Coach (the shared coach chat, sweatband robot) ----------
// 0.7.9.6: suggestion chips under the opening message (Improve only once there is a saved workout)
// Gym Coach intelligence: a How Did It Go? chip for 3 days after a finished workout; the chats come back after a restart (GymIntel memory, this phone only;
// the live workout's chat only while that same workout is running)
const gcStarters = () => [t('gcAskW'), ...(tpls.length ? [t('gcAskImp')] : []), ...(sessions.some(s => s.date && -daysUntil(s.date) <= 3) ? [t('gcAskDeb')] : []), t('gcAskSets')];
// one conversation for the three Gym Coach doors (share: 'gym'), kept 7 days; the live workout's door adds its live data to the answers (gym.js gcPrompt)
const gcPersist = { load: () => GymIntel.chatLoad('gym', null), save: (id, msgs) => GymIntel.chatSave('gym', msgs, null) };
Coach.setup('gym', { kind: 'gym', share: 'gym', camera: true, send: gymCoachSend, starters: gcStarters, persist: gcPersist });
// 0.7.8: the Start Workout window's door: opened from the robot in its title bar, no floating bubble
Coach.setup('gymstart', { kind: 'gym', share: 'gym', camera: true, send: gymCoachSend, starters: gcStarters, persist: gcPersist });
$('stCoach').addEventListener('click', () => { Phone.haptic(); Coach.open('gymstart'); });
// the live workout's door: the sweatband robot bubble, its own opening message
Coach.setup('gymlive', { kind: 'gym', share: 'gym', camera: true, first: () => t('gcLiveHi'), send: gymCoachSend, persist: gcPersist });

// Profile › Leaderboards: no body weight or sex yet → Settings › Body (tiers need both)
// 0.7.9 leaderboards: Add a 1RM
$('pfBody').addEventListener('click', e => { if(e.target.closest('[data-orm]')){ Phone.haptic(); openOrm(); return; }
  if(e.target.closest('[data-rkcustom]')){ Phone.haptic(); openRankPick(); return; }
  const pn = e.target.closest('[data-statpin]'); if(pn){ togglePin(pn.dataset.statpin); return; }
  if(e.target.closest('[data-statall]')){ Phone.haptic(); openStatAll(); return; }
  if(e.target.closest('[data-statshuf]')){ Phone.haptic(); if(ui.statRot) ui.statRot = { ...ui.statRot, next: 0 }; delete ui.statShuf; saveUI(); renderProfile(); return; }   // your own early pick: a new set and a new 24 hours
  if(e.target.closest('[data-streak]')){ Phone.haptic(); openStreak(); return; }
  if(e.target.closest('[data-rkreset]')){ resetRankPick(); return; }
  // Refinements #8: the leaderboard lift menu (Bench Press, Deadlift, Squat) and a row tap showing the date it was lifted
  // Refinements #8: a tap on a Highest Ranked plate pops a small bubble with its exercise; it fades after 3 s or on a tap elsewhere
  const rb = e.target.closest('[data-rkbub]'); if(rb){ const on = !rb.classList.contains('bub'); rkBubClose(); if(on){ rb.classList.add('bub'); Phone.haptic(); RKBUB_T = setTimeout(rkBubClose, 3000); } return; }
  const lr = e.target.closest('[data-lbrow]'); if(lr){ lr.classList.toggle('showd'); return; } });
document.addEventListener('pointerdown', e => { if(!e.target.closest('[data-rkbub]')) rkBubClose(); }, true);
let RKBUB_T = 0;
function rkBubClose(){ clearTimeout(RKBUB_T); document.querySelectorAll('.pfrkslot.bub').forEach(b => b.classList.remove('bub')); }
$('ormEx').addEventListener('change', ormHint);
$('ormSave').addEventListener('click', saveOrm);
$('rkList').addEventListener('click', e => { const b = e.target.closest('[data-rkpick]'); if(b) togglePick(b.dataset.rkpick); });
$('rkSearch').addEventListener('input', drawRankPick); $('stAllSearch').addEventListener('input', drawStatAll);
$('stAllList').addEventListener('click', e => { const b = e.target.closest('[data-statpin2]'); if(b) togglePin(b.dataset.statpin2).then(drawStatAll); });   // View All: the same pin, same saved order
$('rkReset').addEventListener('click', resetRankPick);
$('ormList').addEventListener('click', e => { const b = e.target.closest('[data-ormdel]'); if(b){ Phone.haptic(); delOrm(b.dataset.ormdel); } });
$('pfBody').addEventListener('click', e => { if(!e.target.closest('[data-tierbody]')) return; Phone.haptic(); openSettings(); setTimeout(() => { fillSettings(); open('ovSBody'); }, 360); });

// RECOVERY+ page (owner 21 Dec 2026): the score card opens Recovery Insights, a muscle on the body opens its window, the workout card opens
// Workout Readiness; no data yet: Start A Workout
$('gRecV').addEventListener('click', e => {
  if(e.target.closest('[data-recstart]')){ Phone.haptic(); $('gStart').click(); return; }
  const w = e.target.closest('[data-recwin]'); if(w){ Phone.haptic(); recWinOpen(w.dataset.recwin === 'ins' ? 'ovRecIns' : 'ovRecWk'); return; }
  const p = $('recFig') && raPressAt($('recFig'), 'path[data-h]', e, x => RecoveryCore.GROUP[x.dataset.h]), g = p && RecoveryCore.GROUP[p.dataset.h];
  if(g && (RecoveryPlus.compute().tr.evidence.sessionsTotal || injShown().some(f => f.head ? RecoveryCore.GROUP[f.head] === g : f.group === g))){ Phone.haptic(); recMuOpen(g); }   // no workouts yet: only a marked muscle opens
});
// Engines 1.0 fix 19: how long did you sleep (on the page and in the Sleep part of Recovery Insights): one tap saves, Undo in the message, the same tap again clears it
{ const tap = e => { const b = e.target.closest('[data-slp]'); if(!b) return false; const was = sleepLog[todayKey()], now = sleepSet(+b.dataset.slp); Phone.haptic();
    const back = () => { if(was == null) sleepSet(null); else { sleepLog[todayKey()] = was; Store.save('sleepLog', sleepLog); } renderRecovery(); };
    toast(t(now == null ? 'slpOff' : 'slpSaved'), t('undo'), back, 'recovery'); const v = $('gRecV'); v.classList.add('rxquiet'); renderRecovery(); setTimeout(() => v.classList.remove('rxquiet'), 1200); return true; };
  $('gRecV').addEventListener('click', tap); $('ovRecInsBd').addEventListener('click', tap); }
// Recovery Insights: a part in the legend glides to its card
$('ovRecInsBd').addEventListener('click', e => { const j = e.target.closest('[data-rsjump]'); if(!j) return; const c = $('ovRecInsBd').querySelector(`[data-rspart="${j.dataset.rsjump}"]`); if(!c) return;
  Phone.haptic(); c.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' }); c.classList.remove('rsflash'); void c.offsetWidth; c.classList.add('rsflash'); });
// Workout Readiness: a row opens (one at a time, remembered for this visit); a muscle in it slides its window in; Start = the usual Start Workout
$('ovRecWkBd').addEventListener('click', e => {
  if(e.target.closest('[data-lightwk]')){ Phone.haptic(); const on = !lightWk(); if(!setLightWk(on)) return; toast(t(on ? 'lwToastOn' : 'lwToastOff'), undefined, undefined, 'recovery'); renderRecovery(); return; }
  const m = e.target.closest('[data-recmu]'); if(m){ Phone.haptic(); recMuOpen(m.dataset.recmu); return; }
  const h = e.target.closest('.rswrh'); if(!h) return; const row = h.closest('[data-recwk]'); Phone.haptic();
  REC_WK = row.dataset.recwk; $('ovRecWkBd').querySelectorAll('[data-recwk]').forEach(r => { const on = r === row; r.classList.toggle('open', on); r.querySelector('.rswrh').setAttribute('aria-expanded', on); });
  $('ovRecWkFt').innerHTML = recWkFoot(); });
$('ovRecWkFt').addEventListener('click', e => { if(!e.target.closest('[data-recgo]')) return; const tp = tpls.find(x => x.id === REC_WK); if(!tp) return;
  Phone.haptic(); ['ovRecMu', 'ovRecWk', 'ovRecIns'].forEach(id => close(id)); setTimeout(() => startSession(tp), 260); });
// the muscle window: Mark As Healed (Undo in the toast); a workout that trains it (back to Workout Readiness with that row open); another muscle swaps in place
$('ovRecMuBd').addEventListener('click', e => {
  const b = e.target.closest('[data-injheal]'); if(b){ Phone.haptic(); const gone = injFlags.find(f => f.id === b.dataset.injheal); injFlags = injFlags.filter(f => f.id !== b.dataset.injheal); injSave();
    toast(t('injCleared'), gone ? t('undo') : undefined, () => { if(!injFlags.some(f => f.id === gone.id)) injFlags.push(gone); injSave(); renderRecovery(); }, 'recovery'); renderRecovery(); return; }
  const w = e.target.closest('[data-recwkgo]'); if(w){ Phone.haptic(); REC_WK = w.dataset.recwkgo;
    if($('ovRecWk').classList.contains('open') && $('ovRecMu')._deep === $('ovRecWk')){ recWinFill('ovRecWk', true); close('ovRecMu'); } else recWinOpen('ovRecWk'); return; }
  const s = e.target.closest('[data-recswap]'); if(s){ Phone.haptic(); recMuSwap(s.dataset.recswap); } });
// the muscle stops breathing on the body once its window has closed
new MutationObserver(() => { if(!$('ovRecMu').classList.contains('open') && REC_SEL){ REC_SEL = null; recSelPaint(); } }).observe($('ovRecMu'), { attributes: true, attributeFilter: ['class'] });
// the "?" next to the title, and its window's food / sleep data switches (settings.recNoFood / recNoSleep: off = not read, not shared)
$('gRecHelp').innerHTML = `<span>${svgIcon('qmark', 16, 2.2)}</span>`;
$('gRecHelp').addEventListener('click', () => { Phone.haptic(); openRecHelp(); });
$('recHelpBd').addEventListener('click', e => { const o = e.target.closest('[data-recopt]'); if(!o) return;
  settings[o.dataset.recopt] = !settings[o.dataset.recopt]; Store.save('settings', settings); RecoveryPlus.invalidate(); Phone.haptic(); renderRecovery(); recHelpFill(); });
$('cvList').addEventListener('click', e => { const o = e.target.closest('[data-cvo]'); if(o) cvChoose(+o.dataset.cvo); });

// Patch 21 (#61): Workouts page collapses the nav bar and pills like My Food Log (body.pillsunk) when the page scrolls down (the lists no longer scroll on their own, Dec 2026);
// they return only when the page and both lists are back at the top, or on leaving the page.
{ const pg = $('pgGym'), unsink = () => document.body.classList.remove('pillsunk'), last = new WeakMap();
  const atTop = () => pg.scrollTop <= 2 && [...pg.querySelectorAll('.libscroll')].every(l => l.scrollTop <= 2);
  if(pg) pg.addEventListener('scroll', e => { const el = e.target; if(el !== pg && !(el.classList && el.classList.contains('libscroll'))) return;
    const y = el.scrollTop, was = last.get(el) || 0; last.set(el, y);
    if(y > 1 && y > was + 1) document.body.classList.add('pillsunk'); else if(y <= 2 && atTop() && !navSinkHold()) unsink(); }, { capture: true, passive: true });
  addEventListener('hashchange', () => { unsink(); pg && pg.querySelectorAll('.libscroll').forEach(l => { l.scrollTop = 0; }); });
}

// press and hold a part of the exercise card (500 ms, finger still): its explanation card (owner C5b); the tap that follows a hold does nothing else
{ let lp = null, ate = false; const cancel = () => { if(lp){ clearTimeout(lp.tm); lp = null; } };
  $('sesBody').addEventListener('pointerdown', e => { if($('lpCard')) { lpHide(); ate = true; return; } cancel(); ate = false; if(e.button > 0) return; const p = lpPart(e.target); if(!p) return;
    lp = { x: e.clientX, y: e.clientY, tm: setTimeout(() => { lp = null; ate = true; lpShow(p); }, 500) }; });
  $('sesBody').addEventListener('pointermove', e => { if(lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 8) cancel(); });
  ['pointerup', 'pointercancel'].forEach(n => $('sesBody').addEventListener(n, cancel));
  $('sesBody').addEventListener('click', e => { if(ate){ ate = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  $('sesBody').addEventListener('contextmenu', e => { if(lpPart(e.target)) e.preventDefault(); });
  document.addEventListener('scroll', () => { cancel(); lpHide(); }, true);
  document.addEventListener('pointerdown', e => { if($('lpCard') && !e.target.closest('#sesBody')) lpHide(); }, true);
  document.addEventListener('keydown', e => { if(e.key === 'Escape') lpHide(); }); }
$('sesBody').addEventListener('scroll', e => { if(e.target.matches && e.target.matches('.exc>.setlist')) listFadeUpd(e.target); }, { capture: true, passive: true });   // the set list's blur strips
// Machine Position (handoff part 04): the icon on the card opens the window; positions add / remove with their pills; - / + whole numbers 0-99; Save; Edit
$('mpBody').addEventListener('click', e => { if(!MP) return; const n = $('mpNote'); if(n) MP.d.note = n.value;
  const st = e.target.closest('[data-mpstep]'); if(st){ const p = MP.d.pos[+st.dataset.mpstep]; if(!p) return; p.v = Math.max(0, Math.min(99, (Math.round(+p.v) || 0) + +st.dataset.d)); Phone.haptic();
    const row = st.closest('.mprow2'), el = row && row.querySelector('.mpord'); if(el) el.outerHTML = mpOrd(p.v); return; }   // only the number changes: no redraw under the finger
  const pp = e.target.closest('[data-mppos]'); if(pp){ const k = pp.dataset.mppos, i = MP.d.pos.findIndex(p => p.n === k); if(i >= 0) MP.d.pos.splice(i, 1); else MP.d.pos.push({ n: k, v: 0 }); Phone.haptic(); drawMachPos(); return; }
  if(e.target.closest('[data-mpown]')){ MP.own = !MP.own; drawMachPos(); return; }
  if(e.target.closest('[data-mpownadd]')){ const v = ($('mpOwnIn').value || '').trim().slice(0, 24); if(v && !MP.d.pos.some(p => p.n.toLowerCase() === v.toLowerCase())) MP.d.pos.push({ n: v, v: 0 }); MP.own = false; drawMachPos(); return; }
  if(e.target.closest('[data-mpdone]')){ mpSave(); return; } if(e.target.closest('[data-mpedit]')){ MP.edit = true; Phone.haptic(); drawMachPos(); } });
$('mpBody').addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.id === 'mpOwnIn'){ e.preventDefault(); const b = document.querySelector('[data-mpownadd]'); if(b) b.click(); } });
$('mpSave').addEventListener('click', mpSave);
// Attachments (handoff parts 05 / 06): the icon on a cable card opens the menu; a tile opens its detail tile (tap again closes); Use This / Remove
$('attGrid').addEventListener('click', e => { if(!ATTM) return; const u = e.target.closest('[data-attuse]'); if(u){ attChoose(u.dataset.attuse); return; }
  const tl = e.target.closest('[data-att]'); if(!tl) return; Phone.haptic(); ATTM.open = ATTM.open === tl.dataset.att ? null : tl.dataset.att; drawAttach(true);
  const d = $('attGrid').querySelector('.attdet'); if(d) setTimeout(() => d.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 380); });   // the detail tile glides into view once it has opened
// the attachment dial on a cable card (js/gym.js › attDialHtml): swipe it (shared drag helper: 1:1, then a spring to the nearest tile), tap a tile to roll it
// to the middle, arrow keys on the dial, the pill = Not Now / Done
dragger($('sesBody'), { axis: 'x', slop: 6, item: e => { const d = e.target.closest('.attdial'); return d && d._ad && !d._ad.closing && e.target.closest('.adwin') ? d : null; },
  start: s => attDialGrab(s.it), move: s => attDialDrag(s.it, s.dx), end: s => attDialLet(s.it, s.vx) });
$('sesBody').addEventListener('click', e => { const d = e.target.closest('.attdial'); if(!d || !d._ad) return;
  if(e.target.closest('[data-adpill]')){ attDialClose(d); return; }
  const tl = e.target.closest('[data-adk]'); if(tl && !d._ad.closing) attDialGo(d, +tl.dataset.adk, 0); });
$('sesBody').addEventListener('keydown', e => { if(e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const d = e.target.closest('.attdial'); if(!d || !d._ad || !e.target.closest('.adtrack')) return;
  e.preventDefault(); attDialGo(d, d._ad.cur + (e.key === 'ArrowRight' ? 1 : -1), 0); });

// owner 21 Dec 2026 (video): only the card you are on opens its wheel. The next card's button sits under the tip while the page settles after a swipe;
// a press there opened the wheel (and Swap) for the next exercise.
const wheelHere = c => { const bd = $('sesBody'); return !!bd && !bd.classList.contains('paging') && +c.dataset.x === +(bd.dataset.cur || 0) && !c.matches('.after,.before,.far'); };
// ---------- Tools wheel (js/gym.js › wheelOpen): press the card's wheel button and it opens at once; drag to a slice and let go to pick it,
// let go in the centre (or after leaving every slice) to cancel. The shared drag helper tracks the finger (capture on the card list, so a redraw
// under the finger never loses it); nothing moves with the finger, the slice under it springs out (css). A plain tap leaves the wheel open: then a
// slice is picked with a tap (or a press-and-slide on the wheel itself), and a tap anywhere else closes it.
$('sesBody').addEventListener('pointerdown', e => { const wb = e.target.closest('[data-wheel]'); if(!wb || (e.pointerType === 'mouse' && e.button > 0)) return;
  const c = wb.closest('.exc'); if(!c || !wheelHere(c)) return; if(WHEEL && WHEEL.xi === +c.dataset.x) return; wheelOpen(+c.dataset.x, wb); if(WHEEL) WHEEL.pid = e.pointerId;
  try{ wb.setPointerCapture(e.pointerId); }catch(x){} }, true);   // the press stays with the button (a mouse too), so the slide is followed under the wheel
dragger($('sesBody'), { slop: 6, item: e => e.target.closest('[data-wheel]'),
  move: st => { if(WHEEL) wheelHover(wheelAt(st.x, st.y)); },
  end: (st, ok) => { if(!WHEEL) return; if(ok && WHEEL.hot) return wheelAct(WHEEL.hot);
    // owner 2026-12-08: a fast swipe registers too. The slices are still where they were (same distances); a flick that crossed a slice and let go past
    // the wheel's edge picks the slice in the direction it went
    const far = ok && WHEEL.went && Math.hypot(st.vx, st.vy) > .5 && wheelAt(st.x, st.y, true);   // only a flick: a slow drag let go outside still cancels
    if(far && !wheelAt(st.x, st.y) && Math.hypot(st.x - WHEEL.cx, st.y - WHEEL.cy) > 58 * WHEEL.k){ const g = $('exWheel').querySelector(`.wsl[data-wk="${far}"]`); if(g && !g.classList.contains('na')) return wheelAct(far); }
    if(!ok || WHEEL.went) wheelClose(); } });
// a quick finger moves further between two frames than a slice is wide: every pointer sample (also the ones the phone bundles) is checked, not one per frame,
// so a slice the finger crossed is never missed
$('sesBody').addEventListener('pointermove', e => { if(!WHEEL || WHEEL.pid !== e.pointerId) return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; let k = null; (evs.length ? evs : [e]).forEach(v => { const h = wheelAt(v.clientX, v.clientY); if(h) k = h; });
  if(k) wheelHover(k); }, true);
{ let down = false;
  const on = (n, f, o) => document.addEventListener(n, e => { if(WHEEL && e.target.closest && e.target.closest('#exWheel')) f(e); }, o);
  on('pointerdown', e => { down = true; wheelHover(wheelAt(e.clientX, e.clientY)); if(e.cancelable) e.preventDefault(); });
  on('pointermove', e => { if(down || e.pointerType === 'mouse') wheelHover(wheelAt(e.clientX, e.clientY)); });
  on('pointerup', e => { if(!down) return; down = false; const k = wheelAt(e.clientX, e.clientY); if(k) wheelAct(k); else wheelClose(); });
  on('pointercancel', () => { down = false; wheelHover(null); });
  on('touchmove', e => { if(e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', e => { if(!WHEEL) return; if(e.key === 'Escape'){ e.preventDefault(); return wheelClose(); }   // keyboard: arrows move round the slices, Enter / Space picks
    if(/^Arrow/.test(e.key)){ e.preventDefault(); const ks = WHEEL_KEYS.filter(k => !document.querySelector(`#exWheel .wsl.na[data-wk="${k}"]`)), d = /Right|Down/.test(e.key) ? 1 : -1, n = ks.length, i = ks.indexOf(WHEEL.hot); if(n) wheelHover(ks[i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n]); return; }
    if((e.key === 'Enter' || e.key === ' ') && WHEEL.hot){ e.preventDefault(); wheelAct(WHEEL.hot); } });
  window.addEventListener('resize', () => { if(WHEEL) wheelClose(); }); }
// 0.7.11 #6: a turn of the phone or a new screen size moves the Start Workout pill, so the Gym home re-measures the room above it
addEventListener('resize', () => { const pg = $('pgGym'); if(pg && !pg.classList.contains('hide') && typeof ghFabClear === 'function') requestAnimationFrame(ghFabClear); });
