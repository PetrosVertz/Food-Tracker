// Machine Position window mockup (design only; not part of the app). Run: node gen.js <output folder>
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../../..') + '/', OUT = process.argv[2] || __dirname;
const css = ['base', 'glass', 'motion', 'layout', 'workout', 'theme'].map(f => fs.readFileSync(R + 'css/' + f + '.css', 'utf8')).join('\n');
const gd = fs.readFileSync(R + 'js/data/gym.js', 'utf8'), INK = gd.slice(gd.indexOf('const GYM_INK'), gd.indexOf('const EQ_ORDER'));   // the app's own text-colour helper for Light mode
const own = `
html,body{background:var(--t-bg);color:var(--t-text);font-family:var(--font);height:auto!important;min-height:100%;overflow:visible!important}
main{max-width:430px;margin:0 auto;padding:0 max(16px,env(safe-area-inset-left,0px)) 130px max(16px,env(safe-area-inset-left,0px))}
.themebar{display:flex;gap:6px;justify-content:flex-end;margin:0 0 6px}
.themebar button{border:1px solid var(--t-line);background:var(--t-card);color:var(--t-muted);border-radius:999px;font:inherit;font-size:12px;padding:6px 12px;cursor:pointer}
.themebar button[aria-pressed=true]{color:var(--t-text);border-color:var(--t-accent)}
.mph{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;margin:2px 0 10px}
.mph h1{margin:0;text-align:center;font-size:var(--fs-title)}
.mpback{background:none;border:0;color:var(--t-text);width:44px;height:44px;display:grid;place-items:center;padding:0;cursor:pointer;margin-left:-8px}
.idcard{display:flex;gap:12px;align-items:center;min-height:76px;padding:12px 14px;border-radius:20px;background:var(--t-card);border:1px solid var(--t-line)}
.idic{flex:none;display:grid;place-items:center;color:var(--t-text);width:34px}
.idtx{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:3px}
.idname{display:block;min-width:0;font-size:17px;font-weight:700}
.idmeta{font-size:13px;font-weight:600}
.edpill{flex:none;align-self:center;border:0;border-radius:999px;background:var(--t-accent);color:var(--t-on);font:inherit;font-weight:800;font-size:14px;min-height:36px;padding:0 18px;cursor:pointer}
.mq.ov{-webkit-mask-image:linear-gradient(90deg,transparent,#000 var(--fl),#000 calc(100% - var(--fr)),transparent);mask-image:linear-gradient(90deg,transparent,#000 var(--fl),#000 calc(100% - var(--fr)),transparent)}
@property --fl{syntax:'<length>';inherits:false;initial-value:0px}
@property --fr{syntax:'<length>';inherits:false;initial-value:18px}
.cap{margin:18px 4px 8px;font-size:12px;letter-spacing:.07em;text-transform:uppercase;color:var(--t-muted);font-weight:700;text-align:center}
.cap small{display:block;text-transform:none;letter-spacing:0;font-weight:500;font-size:12.5px;margin-top:2px}
.mprow{display:flex;align-items:center;gap:8px;min-height:50px;padding:0 6px 0 14px;border-radius:999px;background:var(--t-card);border:1px solid var(--t-line);margin-bottom:8px}
.posic{flex:none;width:26px;display:grid;place-items:center;color:var(--t-text)}
.mprow b{flex:1;min-width:0;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stp{display:flex;align-items:center;flex:none}
.setat{flex:none;color:var(--t-muted);font-size:12.5px;font-weight:600;margin-left:6px}
.stp button{width:36px;height:40px;border:0;background:none;color:var(--t-text);display:grid;place-items:center;border-radius:50%;cursor:pointer;padding:0}
.stp .num{width:38px;text-align:center;font-size:20px;font-weight:800;font-style:italic;font-variant-numeric:tabular-nums;color:var(--t-accent-ink,var(--t-accent))}
.mprow.view{padding-right:20px}.mprow.view .num2{font-size:20px;font-weight:800;font-style:italic;color:var(--t-accent-ink,var(--t-accent))}
.empty{text-align:center;color:var(--t-muted);padding:14px 10px;border:1.5px dashed var(--t-line);border-radius:999px;font-size:14px}
.pills{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.pl{border:1px solid var(--t-line);background:var(--t-card2);color:var(--t-text);font:inherit;font-size:14px;font-weight:600;border-radius:999px;min-height:40px;padding:0 16px;cursor:pointer;transition:background .15s,color .15s,border-color .15s}
.pl.on{background:var(--t-accent);border-color:var(--t-accent);color:var(--t-on);font-weight:800}
.pl.dash{border-style:dashed;background:none;color:var(--t-muted)}
.sub{font-size:12px;color:var(--t-muted);text-align:center;margin:12px 0 8px}
.cust{display:flex;gap:8px;margin-top:10px}
.cust input{flex:1;min-height:42px;border-radius:999px;border:1px solid var(--t-line);background:var(--t-card2);color:var(--t-text);padding:0 16px;font:inherit}
.cust button{border:0;border-radius:999px;background:var(--t-accent);color:var(--t-on);font:inherit;font-weight:800;padding:0 18px;cursor:pointer}
.notebox{width:100%;min-height:78px;border-radius:20px;border:1px solid var(--t-line);background:var(--t-card);color:var(--t-text);padding:12px 16px;font:inherit;font-size:14px;resize:vertical}
.noteview{border-radius:20px;border:1px solid var(--t-line);background:var(--t-card);padding:12px 16px;font-size:14px;color:var(--t-text)}
.dock2{position:fixed;left:0;right:0;bottom:0;padding:10px max(16px,env(safe-area-inset-right)) calc(12px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));background:linear-gradient(to bottom,transparent,var(--t-bg) 32%)}
.dock2 .in{max-width:430px;margin:0 auto}
.dock2 button{width:100%;min-height:52px;border-radius:999px;border:0;font:inherit;font-weight:800;font-size:16px;cursor:pointer;background:var(--t-accent);color:var(--t-on)}
.toast2{position:fixed;left:50%;bottom:92px;transform:translate(-50%,20px);background:var(--t-sel);border:1px solid var(--t-line);border-radius:999px;padding:10px 18px;font-weight:600;opacity:0;transition:transform .25s,opacity .2s;pointer-events:none;z-index:20}
.toast2.in{transform:translate(-50%,0);opacity:1}
.democtl{margin-top:26px;border:1px dashed var(--t-line);border-radius:16px;padding:8px 12px;color:var(--t-muted)}
.democtl summary{cursor:pointer;font-size:12.5px;font-weight:600}
.democtl .r{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.democtl button{border:1px solid var(--t-line);background:var(--t-card);color:var(--t-text);border-radius:999px;font:inherit;font-size:12.5px;padding:6px 12px;cursor:pointer}
.democtl button[aria-pressed=true]{border-color:var(--t-accent)}
@media (prefers-reduced-motion:reduce){.pl{transition:none}}
`;
const body = `
<main id="app">
  <div class="themebar"><button id="thD" type="button" aria-pressed="true">Dark</button><button id="thL" type="button" aria-pressed="false">Light</button></div>
  <div class="mph"><button class="mpback" id="mpBack" type="button" aria-label="Back"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><h1>Machine Position</h1><span></span></div>
  <div class="idcard" id="idcard"></div>
  <div id="editPane" hidden>
    <div class="cap">Your Positions<small>Tap a position below to add it</small></div>
    <div id="rows"></div>
    <div class="cap">Add Positions<small id="recL">Suggested for this machine</small></div>
    <div class="pills" id="recPills"></div>
    <div class="sub" id="moreSub">More positions</div>
    <div class="pills" id="morePills"></div>
    <div class="cust" id="custBox" hidden><input id="custIn" type="text" placeholder="Name Your Own" autocomplete="off" maxlength="24"><button id="custAdd" type="button">Add</button></div>
    <div class="cap">Note</div>
    <textarea class="notebox" id="note" placeholder="For example: pull the pin until it clicks"></textarea>
  </div>
  <div id="viewPane" hidden>
    <div class="cap">Your Positions</div>
    <div id="vrows"></div>
    <div id="vnoteBox"><div class="cap">Note</div><div class="noteview" id="vnote"></div></div>
  </div>
  <details class="democtl"><summary>Mockup Controls</summary><div class="r" id="machSel"></div><div class="r"><button id="resetFirst" type="button">Reset This Machine To First Time</button></div></details>
</main>
<div class="dock2" id="dock" hidden><div class="in"><button id="save" type="button">Save</button></div></div>
<div class="toast2" id="toast" role="status"></div>`;
const js = `
'use strict';
${INK}
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const motionOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const EQC = { machine: '#b388ff', cable: '#4dd0e1' };
// simple names a person can remember. rec = what this kind of machine usually has, shown first.
const MACH = {
  chest:  { n: 'Chest Press Machine', m: 'Chest', mc: '#ff6b8b', e: 'Machine', rec: ['Seat Height', 'Handle Start', 'Back Pad'] },
  legext: { n: 'Leg Extension', m: 'Quads', mc: '#c6f432', e: 'Machine', rec: ['Back Pad', 'Shin Pad', 'Knee Pad', 'Start Position'] },
  legcurl:{ n: 'Seated Leg Curl', m: 'Hamstrings', mc: '#4dd0e1', e: 'Machine', rec: ['Back Pad', 'Thigh Pad', 'Shin Pad', 'Start Position'] },
  row:    { n: 'Seated Cable Row', m: 'Back', mc: '#5ab0ff', e: 'Cable', rec: ['Seat Height', 'Chest Pad', 'Foot Plate', 'Handle Height'] },
  long:   { n: 'Seated Leg Extension Machine With Adjustable Ankle Pad', m: 'Quads', mc: '#c6f432', e: 'Machine', rec: ['Back Pad', 'Shin Pad', 'Knee Pad', 'Start Position'] }
};
const ALL = ['Seat Height', 'Seat Distance', 'Seat Angle', 'Back Pad', 'Backrest Angle', 'Chest Pad', 'Thigh Pad', 'Knee Pad', 'Shin Pad', 'Foot Plate', 'Foot Position', 'Handle Height', 'Handle Width', 'Handle Start', 'Arm Pad', 'Elbow Pad', 'Shoulder Pad', 'Start Position', 'Pulley Height', 'Bar Height', 'Safety Stops', 'Bench Angle'];
let cur = 'chest', EDIT = true;
const STORE = {};   // saved per machine: { pos: [{ n, v }], note }
const draft = {};   // what is being edited: { pos: [{ n, v, t }], note }
const mqHtml = inner => '<span class="mq"><span class="mqi">' + inner + '</span></span>';
const MQ = { anim: new WeakMap() };
function mqFit(el){ const a = MQ.anim.get(el); if(a){ a.cancel(); MQ.anim.delete(el); } const i = el.firstElementChild; if(!i || !el.clientWidth) return;
  const dd = Math.ceil(i.scrollWidth - el.clientWidth); el.classList.toggle('ov', dd > 2); if(dd <= 2 || motionOff() || !i.animate) return;
  const move = Math.max(3000, dd / 22 * 1000), T = 2000 + move + 1500 + 900, m = move / T, r = 900 / T, e0 = (2000 + move + 1500) / T, s = 2000 / T, F = 18, k = (fl, fr, o) => ({ '--fl': fl + 'px', '--fr': fr + 'px', offset: o });
  const a1 = i.animate([{ transform: 'translateX(0)', offset: 0 }, { transform: 'translateX(0)', offset: s, easing: 'ease-in-out' }, { transform: 'translateX(-' + dd + 'px)', offset: s + m }, { transform: 'translateX(-' + dd + 'px)', offset: e0, easing: 'ease-in-out' }, { transform: 'translateX(0)', offset: 1 }], { duration: T, iterations: Infinity });
  const a2 = el.animate([k(0, F, 0), k(0, F, s), k(F, F, s + m * .08), k(F, F, s + m * .92), k(F, 0, s + m), k(F, 0, e0), k(F, F, e0 + r * .15), k(F, F, 1 - r * .15), k(0, F, 1)], { duration: T, iterations: Infinity });
  MQ.anim.set(el, { cancel(){ a1.cancel(); a2.cancel(); } }); }
const seat = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4l2.5 9H15M10.5 13v6M7 19h7M19 6v7M16.8 8.2L19 6l2.2 2.2M16.8 10.8L19 13l2.2-2.2"/></svg>';
const pm = plus => '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">' + (plus ? '<path d="M12 5v14M5 12h14"/>' : '<path d="M5 12h14"/>') + '</svg>';
const posIc = '<span class="posic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M7.5 8.5L4 12l3.5 3.5M16.5 8.5L20 12l-3.5 3.5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg></span>';   // one general "position" icon for every picked position
const D = () => draft[cur] || (draft[cur] = { pos: [], note: '' });
function head(){ const M = MACH[cur], eq = M.e.toLowerCase();
  $('idcard').innerHTML = '<span class="idic">' + seat + '</span><div class="idtx"><span class="idname">' + mqHtml(esc(M.n)) + '</span><span class="idmeta"><span style="color:' + gymInk(EQC[eq] || '#b388ff') + '">' + M.e + '</span> <span style="color:var(--t-muted)">\\u00b7</span> <span style="color:' + gymInk(M.mc) + '">' + M.m + '</span></span></div>' + (EDIT ? '' : '<button class="edpill" id="edBtn" type="button">Edit</button>');
  requestAnimationFrame(() => document.querySelectorAll('.mq').forEach(mqFit)); }
function draw(){
  const M = MACH[cur], saved = STORE[cur]; EDIT = !saved || EDIT; if(saved && !EDIT_FORCED) EDIT = false;
  head(); $('editPane').hidden = !EDIT; $('viewPane').hidden = EDIT; $('dock').hidden = !EDIT;
  if(EDIT){ const d = D(), has = n => d.pos.some(p => p.n === n);
    $('rows').innerHTML = d.pos.length ? d.pos.map((p, i) => '<div class="mprow" data-i="' + i + '">' + posIc + '<b>' + esc(p.n) + '</b><span class="setat">Set At:</span><div class="stp"><button type="button" data-d="-1" aria-label="Lower ' + esc(p.n) + '">' + pm(0) + '</button><span class="num' + (p.t ? ' mine' : '') + '">' + p.v + '</span><button type="button" data-d="1" aria-label="Higher ' + esc(p.n) + '">' + pm(1) + '</button></div></div>').join('') : '<div class="empty">Nothing added yet</div>';
    const pill = n => '<button type="button" class="pl' + (has(n) ? ' on' : '') + '" data-p="' + esc(n) + '" aria-pressed="' + has(n) + '">' + esc(n) + '</button>';
    $('recPills').innerHTML = M.rec.map(pill).join('') + '<button type="button" class="pl dash" id="ownBtn">Your Own</button>';
    const more = ALL.filter(n => !M.rec.includes(n)); const extra = d.pos.map(p => p.n).filter(n => !ALL.includes(n));
    $('morePills').innerHTML = more.concat(extra).map(pill).join('');
    $('note').value = d.note; }
  else { $('vrows').innerHTML = saved.pos.length ? saved.pos.map(p => '<div class="mprow view">' + posIc + '<b>' + esc(p.n) + '</b><span class="setat">Set At:</span><span class="num2">' + p.v + '</span></div>').join('') : '<div class="empty">No positions saved</div>';
    $('vnoteBox').hidden = !saved.note; $('vnote').textContent = saved.note; } }
let EDIT_FORCED = false;
const toast = m => { const e = $('toast'); e.textContent = m; e.classList.add('in'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('in'), 1800); };
function setMode(edit){ EDIT_FORCED = edit; EDIT = edit; draw(); }
document.addEventListener('click', e => {
  const eb = e.target.closest('#edBtn'); if(eb){ const s = STORE[cur]; draft[cur] = { pos: s.pos.map(p => ({ ...p, t: true })), note: s.note }; setMode(true); return; }
  const row = e.target.closest('.mprow[data-i]'); if(row){ const b = e.target.closest('[data-d]'); if(!b) return; const p = D().pos[+row.dataset.i]; p.v = Math.max(0, Math.min(99, p.v + +b.dataset.d)); p.t = true; draw(); return; }
  const p = e.target.closest('[data-p]'); if(p){ const d = D(), n = p.dataset.p, i = d.pos.findIndex(x => x.n === n); if(i >= 0) d.pos.splice(i, 1); else d.pos.push({ n, v: 0, t: false }); draw(); return; }
  if(e.target.closest('#ownBtn')){ $('custBox').hidden = !$('custBox').hidden; if(!$('custBox').hidden) $('custIn').focus(); return; } });
const addOwn = () => { const n = $('custIn').value.trim(); if(!n) return; const d = D(); if(!d.pos.some(p => p.n.toLowerCase() === n.toLowerCase())) d.pos.push({ n, v: 0, t: false }); $('custIn').value = ''; draw(); };
$('custAdd').onclick = addOwn; $('custIn').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); addOwn(); } });
$('note').addEventListener('input', e => { D().note = e.target.value; });
$('save').onclick = () => { const d = D(); STORE[cur] = { pos: d.pos.map(p => ({ n: p.n, v: p.v })), note: d.note.trim() }; setMode(false); toast('Saved for this machine'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
$('mpBack').onclick = () => { if(STORE[cur] && EDIT){ setMode(false); } else toast('Back to the workout'); };
// mockup controls
$('machSel').innerHTML = Object.keys(MACH).map(k => '<button type="button" data-m="' + k + '" aria-pressed="' + (k === cur) + '">' + MACH[k].n.slice(0, 26) + (MACH[k].n.length > 26 ? '\\u2026' : '') + '</button>').join('');
$('machSel').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if(!b) return; cur = b.dataset.m; EDIT_FORCED = !STORE[cur]; document.querySelectorAll('#machSel button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); window.scrollTo({ top: 0 }); });
$('resetFirst').onclick = () => { delete STORE[cur]; delete draft[cur]; EDIT_FORCED = true; draw(); };
$('thD').onclick = () => { document.documentElement.setAttribute('data-theme', 'dark'); $('thD').setAttribute('aria-pressed', true); $('thL').setAttribute('aria-pressed', false); head(); };
$('thL').onclick = () => { document.documentElement.setAttribute('data-theme', 'light'); $('thL').setAttribute('aria-pressed', true); $('thD').setAttribute('aria-pressed', false); head(); };
EDIT_FORCED = true; draw();`;
const out = `<title>Machine Position Mockup</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,500;0,700;0,800;1,700;1,800&display=swap">
<style>${css}</style>
<style>${own}</style>
<script>document.documentElement.setAttribute('data-theme','dark')</script>
${body}
<script>${js}</script>`;
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'machine-mock.html'), out); console.log(out.length);
