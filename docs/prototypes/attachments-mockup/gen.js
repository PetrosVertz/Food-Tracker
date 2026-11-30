// Attachments menu mockup (design only; not part of the app). Run: node gen.js <output folder>
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../../..') + '/', OUT = process.argv[2] || __dirname;
const css = ['base', 'glass', 'motion', 'layout', 'workout', 'theme'].map(f => fs.readFileSync(R + 'css/' + f + '.css', 'utf8')).join('\n');
const gd = fs.readFileSync(R + 'js/data/gym.js', 'utf8'), INK = gd.slice(gd.indexOf('const GYM_INK'), gd.indexOf('const EQ_ORDER'));
const own = `
html,body{background:var(--t-bg);color:var(--t-text);font-family:var(--font);height:auto!important;min-height:100%;overflow:visible!important}
main{max-width:430px;margin:0 auto;padding:0 max(16px,env(safe-area-inset-left,0px)) 120px max(16px,env(safe-area-inset-left,0px))}
.themebar{display:flex;gap:6px;justify-content:flex-end;margin:0 0 6px}
.themebar button{border:1px solid var(--t-line);background:var(--t-card);color:var(--t-muted);border-radius:999px;font:inherit;font-size:12px;padding:6px 12px;cursor:pointer}
.themebar button[aria-pressed=true]{color:var(--t-text);border-color:var(--t-accent)}
.mph{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;margin:2px 0 10px}
.mph h1{margin:0;text-align:center;font-size:var(--fs-title)}
.mpback{background:none;border:0;color:var(--t-text);width:44px;height:44px;display:grid;place-items:center;padding:0;cursor:pointer;margin-left:-8px}
.idcard{display:flex;gap:12px;align-items:center;min-height:70px;padding:12px 14px;border-radius:20px;background:var(--t-card);border:1px solid var(--t-line)}
.idic{flex:none;display:grid;place-items:center;color:var(--t-text);width:34px}
.idtx{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:3px}
.idname{font-size:17px;font-weight:700}.idmeta{font-size:13px;font-weight:600}
.cur{flex:none;align-self:center;text-align:right;font-size:12px;color:var(--t-muted);max-width:110px;line-height:1.25}
.cur b{display:block;color:var(--t-accent-ink,var(--t-accent));font-size:14px}
.cap{margin:16px 4px 8px;font-size:12px;letter-spacing:.07em;text-transform:uppercase;color:var(--t-muted);font-weight:700;text-align:center}
.cap small{display:block;text-transform:none;letter-spacing:0;font-weight:500;font-size:12.5px;margin-top:2px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;grid-auto-flow:dense}
.tile{position:relative;display:flex;flex-direction:column;border:1px solid var(--t-line);background:var(--t-card);border-radius:20px;overflow:hidden;cursor:pointer;color:var(--t-text);font:inherit;padding:0;text-align:left;min-height:158px}
.tile .pic{flex:1;display:grid;place-items:center;background:linear-gradient(160deg,var(--t-card2),var(--t-sel));color:var(--t-muted);position:relative}
.tile .pic small{position:absolute;left:10px;bottom:6px;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--t-muted);opacity:.8}
.tile .nm{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:10px 12px;font-weight:700;font-size:14px}
.tile.sel{border-color:var(--t-accent);box-shadow:inset 0 0 0 1px var(--t-accent)}
.tile .ck{width:20px;height:20px;border-radius:50%;background:var(--t-accent);color:var(--t-on);display:grid;place-items:center;flex:none}
.tile.open{border-color:var(--t-text)}
.detail{border:1px solid var(--t-line);background:var(--t-card);border-radius:20px;padding:12px;display:flex;flex-direction:column;gap:10px;min-height:326px;overflow:hidden;transform-origin:var(--to,left) center}
.detail h3{margin:0;font-size:16px}
.detail .big{height:96px;border-radius:14px;background:linear-gradient(160deg,var(--t-card2),var(--t-sel));display:grid;place-items:center;color:var(--t-muted);position:relative}
.detail .big small{position:absolute;left:8px;bottom:5px;font-size:10px;letter-spacing:.06em;text-transform:uppercase;opacity:.8}
.detail .big{perspective:420px}
.spin{display:grid;place-items:center;animation:spin3d 5s linear infinite;transform-style:preserve-3d;color:var(--t-text)}
@keyframes spin3d{from{transform:rotateY(0)}to{transform:rotateY(360deg)}}
@media (prefers-reduced-motion:reduce){.spin{animation:none}}
.detail .hits{font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:var(--t-muted);font-weight:700}
.mus{display:grid;gap:3px}
.mus span{display:flex;justify-content:space-between;font-size:13px;font-weight:600}
.mus i{display:block;height:6px;border-radius:999px;background:var(--t-track)}
.mus u{display:block;height:100%;border-radius:999px;text-decoration:none}
.use{margin-top:auto;border:0;border-radius:999px;min-height:42px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;background:var(--t-accent);color:var(--t-on)}
.use.off{background:var(--t-card2);color:var(--t-text);border:1px solid var(--t-line)}
.toast2{position:fixed;left:50%;bottom:30px;transform:translate(-50%,20px);background:var(--t-sel);border:1px solid var(--t-line);border-radius:999px;padding:10px 18px;font-weight:600;opacity:0;transition:transform .25s,opacity .2s;pointer-events:none;z-index:20}
.toast2.in{transform:translate(-50%,0);opacity:1}
.note{margin-top:14px;text-align:center;font-size:12.5px;color:var(--t-muted)}
.democtl{margin-top:22px;border:1px dashed var(--t-line);border-radius:16px;padding:8px 12px;color:var(--t-muted)}
.democtl summary{cursor:pointer;font-size:12.5px;font-weight:600}
.democtl .r{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.democtl button{border:1px solid var(--t-line);background:var(--t-card);color:var(--t-text);border-radius:999px;font:inherit;font-size:12.5px;padding:6px 12px;cursor:pointer}
.democtl button[aria-pressed=true]{border-color:var(--t-accent)}
`;
const body = `
<main id="app">
  <div class="themebar"><button id="thD" type="button" aria-pressed="true">Dark</button><button id="thL" type="button" aria-pressed="false">Light</button></div>
  <div class="mph"><button class="mpback" type="button" aria-label="Back"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><h1>Attachments</h1><span></span></div>
  <div class="idcard" id="idcard"></div>
  <div class="cap">Pick Your Attachment<small>Tap one to see which muscles it works more</small></div>
  <div class="grid" id="grid"></div>
  <p class="note">Icons, the spinning 3D model and the muscle numbers are placeholders for now.</p>
  <details class="democtl"><summary>Mockup Controls</summary><div class="r" id="exSel"></div><div class="r"><button id="clearAll" type="button">Clear The Choice</button></div></details>
</main>
<div class="toast2" id="toast" role="status"></div>`;
const js = `
'use strict';
${INK}
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const motionOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// muscle colours = the app's own (GROUPS in js/data/gym.js)
const MC = { Chest: '#ff6b8b', Shoulders: '#ffb547', Back: '#5ab0ff', Lats: '#5ab0ff', 'Mid Back': '#5ab0ff', 'Upper Back': '#5ab0ff', Biceps: '#b388ff', Triceps: '#b388ff', Forearms: '#b388ff', 'Rear Delts': '#ffb547', Quads: '#c6f432', Hamstrings: '#4dd0e1', Glutes: '#ff8a65', Adductors: '#f48fb1' };
const EXS = { push: { n: 'Rope Pushdown', m: 'Triceps', mc: '#b388ff' }, row: { n: 'Seated Cable Row', m: 'Back', mc: '#5ab0ff' }, kick: { n: 'Cable Kickback', m: 'Glutes', mc: '#ff8a65' } };
// placeholder muscle emphasis (0 to 100), design only
const ATT = [
  { k: 'rope', n: 'Rope', hits: [['Triceps', 90], ['Rear Delts', 65], ['Biceps', 55], ['Forearms', 45]], ic: '<path d="M12 3c-3 3 3 5 0 8s3 5 0 8M9 5c-3 3 3 5 0 8s3 5 0 8" />' },
  { k: 'vbar', n: 'V-Bar', hits: [['Lats', 85], ['Mid Back', 80], ['Biceps', 55], ['Triceps', 50]], ic: '<path d="M4 6l8 12 8-12M4 6h3M17 6h3"/>' },
  { k: 'straight', n: 'Straight Bar', hits: [['Triceps', 80], ['Biceps', 75], ['Lats', 70], ['Forearms', 40]], ic: '<path d="M3 12h18M3 9v6M21 9v6"/>' },
  { k: 'ez', n: 'EZ Bar', hits: [['Biceps', 85], ['Triceps', 70], ['Forearms', 55], ['Shoulders', 30]], ic: '<path d="M3 12h4l2-3 3 6 3-6 2 3h4"/>' },
  { k: 'lat', n: 'Lat Bar', hits: [['Lats', 95], ['Upper Back', 70], ['Biceps', 45], ['Rear Delts', 40]], ic: '<path d="M2 8c3 0 3 5 6 5h8c3 0 3-5 6-5"/>' },
  { k: 'single', n: 'Single Handle', hits: [['Biceps', 70], ['Triceps', 65], ['Chest', 60], ['Shoulders', 55]], ic: '<path d="M12 3v5M6.5 19v-4.5a5.5 5.5 0 0 1 11 0V19z"/>' },
  { k: 'close', n: 'Close-Grip Handle', hits: [['Mid Back', 90], ['Lats', 75], ['Biceps', 55], ['Rear Delts', 45]], ic: '<path d="M12 3v4M7 20l5-13 5 13M9.5 14h5"/>' },
  { k: 'ankle', n: 'Ankle Strap', hits: [['Glutes', 90], ['Quads', 70], ['Hamstrings', 65], ['Adductors', 55]], ic: '<path d="M12 3v5M7 11a5 5 0 1 0 10 0 5 5 0 1 0-10 0M10 11a2 2 0 1 0 4 0"/>' }
];
const icn = (p, s) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
const seat = icn('<path d="M12 2.5V8"/><path d="M6.5 19v-4.5a5.5 5.5 0 0 1 11 0V19z"/>', 30);
let cur = 'push', open = null; const chosen = {};   // chosen[exercise] = attachment key
function head(){ const E = EXS[cur], ch = ATT.find(a => a.k === chosen[cur]);
  $('idcard').innerHTML = '<span class="idic">' + seat + '</span><div class="idtx"><span class="idname">' + esc(E.n) + '</span><span class="idmeta"><span style="color:' + gymInk('#4dd0e1') + '">Cable</span> <span style="color:var(--t-muted)">\\u00b7</span> <span style="color:' + gymInk(E.mc) + '">' + E.m + '</span></span></div><div class="cur">' + (ch ? 'Using<b>' + esc(ch.n) + '</b>' : 'Nothing picked yet') + '</div>'; }
function tile(a){ const sel = chosen[cur] === a.k; return '<button type="button" class="tile' + (sel ? ' sel' : '') + (open === a.k ? ' open' : '') + '" data-a="' + a.k + '" data-key="' + a.k + '" style="--r:0"><span class="pic">' + icn(a.ic, 46) + '<small>Icon</small></span><span class="nm"><span>' + esc(a.n) + '</span>' + (sel ? '<span class="ck"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></span>' : '') + '</span></button>'; }
function detail(a){ const sel = chosen[cur] === a.k;
  return '<div class="detail" data-key="detail"><h3>' + esc(a.n) + '</h3><div class="big"><span class="spin">' + icn(a.ic, 60) + '</span><small>3D spin from Blender</small></div><div class="hits">Works more</div>' + a.hits.map(h => '<div class="mus"><span><b style="color:' + gymInk(MC[h[0]] || '#8b949c') + '">' + h[0] + '</b><em style="font-style:normal;color:var(--t-muted)">' + h[1] + '%</em></span><i><u style="width:' + h[1] + '%;background:' + (MC[h[0]] || '#8b949c') + '"></u></i></div>').join('') + '<button type="button" class="use' + (sel ? ' off' : '') + '" data-use="' + a.k + '">' + (sel ? 'Remove' : 'Use This') + '</button></div>'; }
function draw(animate){
  const g = $('grid'), before = {}; g.querySelectorAll('[data-key]').forEach(e => { before[e.dataset.key] = e.getBoundingClientRect(); });
  head();
  const oi = open ? ATT.findIndex(a => a.k === open) : -1, rowN = oi >= 0 ? Math.floor(oi / 2) + 1 : 0, col = oi % 2, opp = oi >= 0 ? (col === 0 ? 2 : 1) : 0;
  g.innerHTML = ATT.map(a => { let h = tile(a); if(a.k === open) h = h.replace('style="--r:0"', 'style="grid-row:' + rowN + ';grid-column:' + (col + 1) + '"'); return h; }).join('');
  if(oi >= 0){ g.insertAdjacentHTML('beforeend', detail(ATT[oi])); const d = g.lastElementChild; d.style.gridRow = rowN + ' / span 2'; d.style.gridColumn = String(opp); d.style.setProperty('--to', opp === 2 ? 'left' : 'right'); }
  if(!animate || motionOff()) return;
  const E = 'cubic-bezier(.32,0,.12,1)';
  g.querySelectorAll('[data-key]').forEach(e => { const k = e.dataset.key, b = before[k], r = e.getBoundingClientRect();
    if(k === 'detail'){ e.animate([{ opacity: 0, transform: 'scaleX(.55)' }, { opacity: 1, transform: 'scaleX(1)' }], { duration: 360, easing: E }); return; }
    if(b && (Math.abs(b.left - r.left) > 1 || Math.abs(b.top - r.top) > 1)) e.animate([{ transform: 'translate(' + (b.left - r.left) + 'px,' + (b.top - r.top) + 'px)' }, { transform: 'translate(0,0)' }], { duration: 360, easing: E }); }); }
const toast = m => { const e = $('toast'); e.textContent = m; e.classList.add('in'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('in'), 1600); };
$('grid').addEventListener('click', e => {
  const u = e.target.closest('[data-use]'); if(u){ const k = u.dataset.use; chosen[cur] = chosen[cur] === k ? null : k; toast(chosen[cur] ? ATT.find(a => a.k === k).n + ' saved for this exercise' : 'Attachment removed'); open = null; draw(true); return; }
  const t = e.target.closest('[data-a]'); if(!t) return; open = open === t.dataset.a ? null : t.dataset.a; draw(true); });
$('exSel').innerHTML = Object.keys(EXS).map(k => '<button type="button" data-e="' + k + '" aria-pressed="' + (k === cur) + '">' + EXS[k].n + '</button>').join('');
$('exSel').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if(!b) return; cur = b.dataset.e; open = null; document.querySelectorAll('#exSel button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(false); });
$('clearAll').onclick = () => { chosen[cur] = null; open = null; draw(false); };
$('thD').onclick = () => { document.documentElement.setAttribute('data-theme', 'dark'); $('thD').setAttribute('aria-pressed', true); $('thL').setAttribute('aria-pressed', false); draw(false); };
$('thL').onclick = () => { document.documentElement.setAttribute('data-theme', 'light'); $('thL').setAttribute('aria-pressed', true); $('thD').setAttribute('aria-pressed', false); draw(false); };
draw(false);`;
const out = `<title>Attachments Mockup</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,500;0,700;0,800;1,700;1,800&display=swap">
<style>${css}</style>
<style>${own}</style>
<script>document.documentElement.setAttribute('data-theme','dark')</script>
${body}
<script>${js}</script>`;
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'attach-mock.html'), out); console.log(out.length);
