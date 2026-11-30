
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
function draw(){ if(board === 'session' && W.cur >= W.items.length){ drawAddPage(); } else drawCard(); updateDock(); restKick(); }
function drawAddPage(){ $('sesBody').className = 'live-on'; $('sesBody').innerHTML = '<button class="addexbig" id="addExBig" type="button">' + ic('<path d="M12 5v14M5 12h14"/>', 22, 2.2) + '<b>Add Exercise</b></button><p class="addhint">Tap to pick one. Swipe back to keep training.</p>'; }

// ---------- boards ----------
function showBoard(b, viaGear){
  if(board === b) return;
  saveCur(); hideBub();
  if(b === 'session'){ if(!viaGear && DEMO) { /* demo state kept */ } board = 'session'; view = 'live'; loadCur(); }
  else { if(!viaGear){ DEMO = DEMO || cap(); } board = 'settings'; view = viaGear ? 'set' : (view || 'set'); if(!viaGear && DEMO){ applyState(DEMO); } else { loadCur(); } }
  cameFromSession = !!viaGear;
  $('setPane').hidden = board !== 'settings'; $('sesPane').hidden = board !== 'session'; $('sesPane2').hidden = board !== 'session';
  $('bSettings').setAttribute('aria-pressed', board === 'settings'); $('bSession').setAttribute('aria-pressed', board === 'session');
  document.querySelector('.exback').hidden = board === 'settings' && !viaGear && false;
  draw(); }
$('bSettings').onclick = () => { if(board === 'session'){ DEMO = DEMO || { ex: 'bench', sets: [], ended: false }; } showBoard('settings'); };
$('bSession').onclick = () => { if(board === 'settings'){ DEMO = cap(); } showBoard('session'); };
document.querySelector('.exback').addEventListener('click', () => { if(cameFromSession && board === 'settings'){ showBoard('session'); } });

// ---------- dock: clock, dots, coach, Discard, End Workout ----------
const sesMs = () => Date.now() - W.t0;
function updateDock(){ if(board !== 'session') return; const atEnd = W.cur >= W.items.length; document.querySelector('#sesTip span').textContent = atEnd ? 'Swipe Back To Keep Training' : 'Swipe For Next Exercise'; setDigits($('sesClock'), clk(sesMs())); $('sesDkTitle').textContent = W.name; $('sesName').textContent = W.name;
  const n = W.items.length + 1; $('sesDots').innerHTML = Array.from({ length: n }, (_, i) => '<i class="' + (i === W.cur ? 'on' : '') + (i === n - 1 ? ' plus' : '') + '"></i>').join(''); }
setInterval(() => { if(board === 'session' && W) setDigits($('sesClock'), clk(sesMs())); tickRest(); restKick(); }, 500);

// ---------- going to another exercise (the card slides in) ----------
let SLIDE = 0;
function goEx(i, dir){ if(i < 0 || i > W.items.length || i === W.cur) return; saveCur(); W.cur = i; loadCur(); hideBub(); draw();
  const el = $('sesBody').firstElementChild; if(el && el.animate && !motionOff()) el.animate([{ transform: 'translateY(' + (dir || 1) * 46 + 'px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' }); }
$('sesTip').addEventListener('click', () => goEx(W.cur >= W.items.length ? W.cur - 1 : W.cur + 1, W.cur >= W.items.length ? -1 : 1));
// a vertical swipe on the title area or the tip moves to the next or the earlier exercise
{ let sw = null; const area = $('sesPane').parentElement;
  document.addEventListener('pointerdown', e => { if(board !== 'session') return; const hit = e.target.closest('.exhead, #sesTip, .addhint, #addExBig'); if(!hit || e.target.closest('button:not(#sesTip):not(#addExBig), .ctl:not(.exname)')) return; sw = { y: e.clientY, x: e.clientX }; });
  document.addEventListener('pointerup', e => { if(!sw) return; const dy = e.clientY - sw.y, dx = e.clientX - sw.x; sw = null; if(Math.abs(dy) > 54 && Math.abs(dy) > Math.abs(dx) * 1.5) goEx(W.cur + (dy < 0 ? 1 : -1), dy < 0 ? 1 : -1); });
  document.addEventListener('pointercancel', () => { sw = null; }); }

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
function removeCur(){ if(W.items.length <= 1){ say('A workout needs at least one exercise in this mockup.'); return; } W.items.splice(W.cur, 1); REST = null; W.cur = Math.min(W.cur, W.items.length - 1); loadCur(); draw(); }
$('sesBody').addEventListener('click', e => { if(board !== 'session') return;
  if(e.target.closest('#addExBig')) return openPicker();
  const core = e.target.closest('[data-core]'), k = e.target.closest('[data-k]');
  if(core && core.dataset.core === 'name') return infoSheet(ex);
  if(core && core.dataset.core === 'gear'){ DEMO = DEMO || cap(); scope = 'one'; saveCur(); showBoard('settings', true); return; }
  if(k && k.dataset.k === 'formPill') return demoSheet(ex);
  if(k && k.dataset.k === 'swapPill') return swapSheet();
  if(k && k.dataset.k === 'machine') return say('Machine Position opens its own window (see the second mockup).');
  if(k && k.dataset.k === 'rank') return say('Rank: Diamond I. Tap shows how far the next rank is.');
  if(k && k.dataset.k === 'lbAtt') return say('Leaderboard Attempt: logs one attempt with its weight and a tick.'); });
function openPicker(){ let reg = 'all', q = '';
  const o = sheet('mkPick', '<div class="pkh"><h2>Add Exercise</h2><button class="btn" data-close type="button">Close</button></div><div class="p17seg pkreg2" role="group"><button type="button" data-r="up">Upper</button><button type="button" data-r="all" aria-pressed="true">All Muscles</button><button type="button" data-r="lo">Lower</button></div><div class="swlist" id="pkList"></div><label class="pksbox2"><input id="pkQ" type="search" placeholder="Search exercises" autocomplete="off"></label>');
  const list = () => { const have = W.items.map(i => i.k); $('pkList').innerHTML = LIB.filter(l => (reg === 'all' || l[4] === reg) && (!q || (l[1] + ' ' + l[2] + ' ' + l[3]).toLowerCase().includes(q))).map(l => '<button class="swrow" type="button" data-add="' + l[0] + '"><b>' + esc(l[1]) + '</b><small>' + l[2] + ' · ' + l[3] + (have.includes(l[0]) ? ' · In Workout' : '') + '</small></button>').join('') || '<p class="hint">Nothing matches.</p>'; };
  list(); $('pkQ').oninput = e => { q = e.target.value.trim().toLowerCase(); list(); };
  o.addEventListener('click', e => { const r = e.target.closest('[data-r]'); if(r){ reg = r.dataset.r; o.querySelectorAll('[data-r]').forEach(b => b.setAttribute('aria-pressed', b === r)); list(); return; }
    const a = e.target.closest('[data-add]'); if(!a) return; saveCur(); W.items.push(mkItem(a.dataset.add)); W.cur = W.items.length - 1; loadCur(); o.remove(); draw(); say(exById(a.dataset.add).n + ' added.'); }); }

// ---------- the rest timer (the app's own bracket: burning fuse, hourglass, seven-segment time, -15 / +15 / Skip) ----------
function bell(){ try{ const A = window.AudioContext || window.webkitAudioContext; if(!A) return; wbell = wbell || new A(); const o = wbell.createOscillator(), g = wbell.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(.0001, wbell.currentTime); g.gain.exponentialRampToValueAtTime(.2, wbell.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, wbell.currentTime + .9); o.connect(g); g.connect(wbell.destination); o.start(); o.stop(wbell.currentTime + .95); }catch(x){} }
function onSetDone(s, si){ if(board !== 'session') return; const secs = s.t === 'N' && false ? 60 : REST_LEN; REST = { end: Date.now() + secs * 1000, total: secs, rang: false, xi: W.cur, si: +si }; }
function tickRest(){ if(!REST) return; const left = REST.end - Date.now();
  if(left <= 0 && !REST.rang){ REST.rang = true; if(isOn('sound', curId())) bell(); try{ navigator.vibrate && navigator.vibrate([300, 120, 300]); }catch(x){}
    setTimeout(() => { const w = $('rbWrap'); if(w) w.classList.add('fold'); setTimeout(() => { if(REST && REST.rang){ REST = null; if(board === 'session') draw(); } }, 360); }, 900); } }
function restAdjust(v){ if(!REST) return; if(v === 'skip'){ REST = null; draw(); return; }
  REST.end = Math.max(Date.now() + 1000, REST.end + +v * 1000); REST.total = Math.max(REST.total, Math.round((REST.end - Date.now()) / 1000)); REST.rang = false; tickRest(); }
$('sesBody').addEventListener('click', e => { const b = e.target.closest('[data-rs]'); if(b) restAdjust(b.dataset.rs); });
$('restLen').onclick = () => { REST_LEN = REST_LEN === 20 ? 90 : 20; $('restLen').textContent = 'Rest: ' + REST_LEN + ' s'; };

// ---------- the dock buttons ----------
$('sesCoach').onclick = () => sheet('mkCoach', '<h2>Gym Coach</h2><p class="hint">Your bench is moving well. Try 62.5 kg for the next set and keep two reps in reserve.</p><div class="actions"><button class="btn" data-close type="button">Close</button></div>');
$('sesDiscard').onclick = () => { const o = sheet('mkDisc', '<h2>Discard Workout?</h2><p class="hint">Everything you logged in this workout will be thrown away.</p><div class="actions"><button class="btn" data-close type="button">Keep Training</button><button class="btn danger" id="discYes" type="button">Discard</button></div>'); $('discYes').onclick = () => { o.remove(); newWorkout(); loadCur(); draw(); say('Workout discarded.'); }; };
$('sesFinish').onclick = () => { saveCur(); const sets = W.items.flatMap(i => i.sets.flatMap(s => s.t === 'P' ? [s.l, s.r] : [s])).filter(s => s.done), vol = Math.round(sets.reduce((a, s) => a + (+s.w || 0) * (+s.r || 0), 0));
  const o = sheet('mkEnd', '<h2>Workout Done</h2><div class="sumgrid"><div><b>' + clk(sesMs()) + '</b><small>Time</small></div><div><b>' + W.items.length + '</b><small>Exercises</small></div><div><b>' + sets.length + '</b><small>Sets</small></div><div><b>' + vol.toLocaleString() + ' kg</b><small>Volume</small></div></div><div class="actions"><button class="btn" data-close type="button">Keep Training</button><button class="btn primary" id="endYes" type="button">Finish</button></div>');
  $('endYes').onclick = () => { o.remove(); newWorkout(); loadCur(); draw(); say('Workout saved. A new one started.'); }; };
