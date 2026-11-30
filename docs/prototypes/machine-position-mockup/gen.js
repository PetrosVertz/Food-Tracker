// Machine Position window mockup (design only; not part of the app). Run: node gen.js <output folder>
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../../..') + '/', OUT = process.argv[2] || __dirname;
const css = ['base', 'glass', 'motion', 'layout', 'workout', 'theme'].map(f => fs.readFileSync(R + 'css/' + f + '.css', 'utf8')).join('\n');
const own = `
html,body{background:var(--t-bg);color:var(--t-text);font-family:var(--font);height:auto!important;min-height:100%;overflow:visible!important}
main{max-width:430px;margin:0 auto;padding:0 max(16px,env(safe-area-inset-left,0px)) 150px max(16px,env(safe-area-inset-left,0px))}
.themebar{display:flex;gap:6px;justify-content:flex-end;margin:0 0 6px}
.themebar button{border:1px solid var(--t-line);background:var(--t-card);color:var(--t-muted);border-radius:999px;font:inherit;font-size:12px;padding:6px 12px;cursor:pointer}
.themebar button[aria-pressed=true]{color:var(--t-text);border-color:var(--t-accent)}
.mph{display:grid;grid-template-columns:44px 1fr 64px;align-items:center;margin:2px 0 8px}
.mph h1{margin:0;text-align:center;font-size:var(--fs-title)}
.mpback{background:none;border:0;color:var(--t-text);width:44px;height:44px;display:grid;place-items:center;padding:0;cursor:pointer;margin-left:-8px}
.mpedit{justify-self:end;border:0;background:none;color:var(--t-ink,var(--t-accent));font:inherit;font-weight:700;font-size:15px;cursor:pointer;min-height:44px;padding:0 4px}
.idcard{display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:20px;background:var(--t-card);border:1px solid var(--t-line)}
.idic{width:52px;height:52px;border-radius:16px;background:var(--t-card2);display:grid;place-items:center;color:var(--t-muted);flex:none}
.idcard b{display:block;font-size:16px}.idcard small{color:var(--t-muted);font-size:12.5px}
.cap{margin:16px 6px 8px;font-size:12px;letter-spacing:.07em;text-transform:uppercase;color:var(--t-muted);font-weight:700;display:flex;justify-content:space-between;align-items:baseline}
.cap span{text-transform:none;letter-spacing:0;font-weight:500}
.prow2{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:var(--t-card);border:1px solid var(--t-line);margin-bottom:8px}
.prow2 .nm{flex:1;min-width:0}.prow2 .nm b{display:block;font-size:15px}
.prow2 .nm small{color:var(--t-muted);font-size:12px}
.rmb{width:28px;height:28px;border-radius:50%;border:0;background:var(--t-danger,#e5484d);color:#fff;display:none;place-items:center;flex:none;cursor:pointer;padding:0}
.editing .rmb{display:grid}
.stp{width:132px;flex:none}
.stp .gymsbox{height:42px}
.stp .gymsbox button{flex:0 0 34px;display:grid;place-items:center;opacity:1;color:var(--t-text);font-size:0}
.stp .gymsbox input{font-size:18px}
.stp .gymsbox input.hint{color:var(--t-muted)}
.stp .gymsbox input.mine{color:var(--t-accent-ink,var(--t-accent))}
.addp{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;border-radius:999px;border:1.5px dashed var(--t-line);background:none;color:var(--t-text);font:inherit;font-weight:700;cursor:pointer;margin-top:2px}
.sugg{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.sugg button{border:1px solid var(--t-line);background:var(--t-card2);color:var(--t-text);font:inherit;font-size:13px;font-weight:600;border-radius:999px;padding:0 14px;min-height:38px;cursor:pointer}
.cust{display:flex;gap:8px;margin-top:10px}
.cust input{flex:1;min-height:42px;border-radius:999px;border:1px solid var(--t-line);background:var(--t-card2);color:var(--t-text);padding:0 16px;font:inherit}
.cust button{border:0;border-radius:999px;background:var(--t-accent);color:var(--t-on);font:inherit;font-weight:800;padding:0 18px;cursor:pointer}
.notebox{width:100%;min-height:84px;border-radius:18px;border:1px solid var(--t-line);background:var(--t-card);color:var(--t-text);padding:12px 14px;font:inherit;font-size:14px;resize:vertical}
.photo{display:flex;align-items:center;justify-content:center;gap:10px;min-height:96px;border-radius:18px;border:1.5px dashed var(--t-line);color:var(--t-muted);margin-top:8px}
.dock2{position:fixed;left:0;right:0;bottom:0;padding:10px max(16px,env(safe-area-inset-right)) calc(12px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));background:linear-gradient(to bottom,transparent,var(--t-bg) 30%)}
.dock2 .in{max-width:430px;margin:0 auto;display:flex;gap:10px}
.dock2 button{flex:1;min-height:50px;border-radius:999px;border:0;font:inherit;font-weight:800;font-size:15px;cursor:pointer}
.dock2 .sec{background:var(--t-card);color:var(--t-text);border:1px solid var(--t-line)}
.dock2 .pri{background:var(--t-accent);color:var(--t-on)}
.toast2{position:fixed;left:50%;bottom:92px;transform:translate(-50%,20px);background:var(--t-sel);border:1px solid var(--t-line);border-radius:999px;padding:10px 18px;font-weight:600;opacity:0;transition:transform .25s,opacity .2s;pointer-events:none;z-index:20}
.toast2.in{transform:translate(-50%,0);opacity:1}
.q{margin-top:18px;background:var(--t-card);border:1px solid var(--t-line);border-radius:18px;padding:12px 14px;font-size:13.5px}
.q h2{font-size:14px;margin:0 0 6px}.q ul{margin:0;padding-left:18px;color:var(--t-muted)}.q li{margin:3px 0}
`;
const body = `
<main id="app">
  <div class="themebar"><button id="thD" type="button" aria-pressed="true">Dark</button><button id="thL" type="button" aria-pressed="false">Light</button></div>
  <div class="mph"><button class="mpback" type="button" aria-label="Back"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><h1>Machine Position</h1><button class="mpedit" id="mpEdit" type="button">Edit</button></div>
  <div class="idcard"><span class="idic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4l2.5 9H15M10.5 13v6M7 19h7M19 6v7M16.8 8.2L19 6l2.2 2.2M16.8 10.8L19 13l2.2-2.2"/></svg></span><div><b>Chest Press Machine</b><small>Machine · Chest</small><br><small id="lastT">Saved from your workout on Mon 24 Nov</small></div></div>
  <div class="cap"><b>Positions</b><span>Grey = from last time</span></div>
  <div id="list"></div>
  <button class="addp" id="addP" type="button"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Add Position</button>
  <div id="addBox" hidden><div class="sugg" id="sugg"></div><div class="cust"><input id="custIn" type="text" placeholder="Name Your Own" autocomplete="off" maxlength="28"><button id="custAdd" type="button">Add</button></div></div>
  <div class="cap"><b>Note</b><span>Shown with the positions</span></div>
  <textarea class="notebox" id="note" placeholder="For example: pull the pin until it clicks"></textarea>
  <div class="cap"><b>Photo</b><span>Idea</span></div>
  <div class="photo"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z"/></svg>Add A Photo Of The Machine</div>
  <div class="q"><h2>Decide together</h2><ul>
    <li>Which positions do you want ready as suggestions? (Seat Height, Back Pad, Handle Width, Foot Plate, Arm Start, Chest Pad, Lever Angle)</li>
    <li>Whole numbers only (pin holes) or also halves?</li>
    <li>Photo: worth it, or keep this to numbers and a note?</li>
    <li>One set of positions per machine in the app, or per gym?</li></ul></div>
</main>
<div class="dock2"><div class="in"><button class="sec" id="same" type="button">Same As Last Time</button><button class="pri" id="done" type="button">Done</button></div></div>
<div class="toast2" id="toast" role="status"></div>`;
const js = `
'use strict';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pmI = plus => '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">' + (plus ? '<path d="M12 5v14M5 12h14"/>' : '<path d="M5 12h14"/>') + '</svg>';
const SUGG = ['Seat Height', 'Back Pad', 'Handle Width', 'Foot Plate', 'Arm Start', 'Chest Pad', 'Lever Angle'];
// last = remembered from the last workout (grey); v = what is set now; touched = the user changed it (theme colour)
let P = [{ n: 'Seat Height', last: 6, v: null, t: false }, { n: 'Back Pad', last: 3, v: null, t: false }, { n: 'Handle Width', last: 4, v: null, t: false }, { n: 'Foot Plate', last: 2, v: null, t: false }];
const val = p => p.t ? p.v : (p.last != null ? p.last : 0);
function draw(){
  $('list').innerHTML = P.map((p, i) => '<div class="prow2" data-i="' + i + '"><button class="rmb" type="button" data-rm aria-label="Remove ' + esc(p.n) + '"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 12h14"/></svg></button><div class="nm"><b>' + esc(p.n) + '</b><small>' + (p.last != null ? 'Last time ' + p.last : 'New') + '</small></div><div class="stp"><div class="gymsbox"><button type="button" data-d="-1" aria-label="Lower">' + pmI(0) + '</button><input readonly class="' + (p.t ? 'mine' : 'hint') + '" value="' + val(p) + '" aria-label="' + esc(p.n) + '"><button type="button" data-d="1" aria-label="Higher">' + pmI(1) + '</button></div></div></div>').join('')
    || '<div class="prow2"><div class="nm"><b>No positions yet</b><small>Add the first one below.</small></div></div>';
  const have = P.map(p => p.n);
  $('sugg').innerHTML = SUGG.filter(s => !have.includes(s)).map(s => '<button type="button" data-s="' + esc(s) + '">' + esc(s) + '</button>').join('');
  $('app').classList.toggle('editing', EDIT); $('mpEdit').textContent = EDIT ? 'Done' : 'Edit';
}
let EDIT = false;
const toast = m => { const e = $('toast'); e.textContent = m; e.classList.add('in'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('in'), 1800); };
$('list').addEventListener('click', e => { const row = e.target.closest('[data-i]'); if(!row) return; const p = P[+row.dataset.i];
  if(e.target.closest('[data-rm]')){ P.splice(+row.dataset.i, 1); draw(); return; }
  const b = e.target.closest('[data-d]'); if(!b) return; const cur = val(p); p.v = Math.max(0, Math.min(99, cur + +b.dataset.d)); p.t = true; draw(); });
$('mpEdit').onclick = () => { EDIT = !EDIT; draw(); };
$('addP').onclick = () => { $('addBox').hidden = !$('addBox').hidden; };
const addName = n => { n = n.trim(); if(!n || P.some(p => p.n.toLowerCase() === n.toLowerCase())) return; P.push({ n, last: null, v: 1, t: true }); draw(); };
$('sugg').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if(b) addName(b.dataset.s); });
$('custAdd').onclick = () => { addName($('custIn').value); $('custIn').value = ''; };
$('custIn').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); $('custAdd').click(); } });
$('same').onclick = () => { P = P.filter(p => p.last != null); P.forEach(p => { p.v = null; p.t = false; }); draw(); toast('Back to last time'); };
$('done').onclick = () => { P.forEach(p => { p.last = val(p); p.v = null; p.t = false; }); draw(); toast('Saved for this machine'); };
$('thD').onclick = () => { document.documentElement.setAttribute('data-theme', 'dark'); $('thD').setAttribute('aria-pressed', true); $('thL').setAttribute('aria-pressed', false); };
$('thL').onclick = () => { document.documentElement.setAttribute('data-theme', 'light'); $('thL').setAttribute('aria-pressed', true); $('thD').setAttribute('aria-pressed', false); };
draw();`;
const out = `<title>Machine Position Mockup</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,500;0,700;0,800;1,700;1,800&display=swap">
<style>${css}</style>
<style>${own}</style>
<script>document.documentElement.setAttribute('data-theme','dark')</script>
${body}
<script>${js}</script>`;
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'machine-mock.html'), out); console.log(out.length);
