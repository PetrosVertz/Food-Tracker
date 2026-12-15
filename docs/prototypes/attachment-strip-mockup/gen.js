// Attachment strip mockup (design only; not part of the app). Replaces the "Coach: the X suits this exercise" box on a cable exercise card
// with a sideways-scrolling row of attachment tiles: the picked name above, the muscle it leans on more below. Run: node gen.js [output folder]
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../../..') + '/', OUT = process.argv[2] || __dirname;
const src = fs.readFileSync(R + 'js/data/strings.js', 'utf8') + '\n' + fs.readFileSync(R + 'js/data/gym.js', 'utf8');
const D = new Function('document', 'window', 'navigator', 'localStorage', src + ';return {S,ATT_EX,ATT_ICON,HEADS,GROUPS,LIB_RAW}')({ documentElement: { getAttribute(){} } }, {}, {}, { getItem(){} });
const theme = fs.readFileSync(R + 'css/theme.css', 'utf8');
const tc = s => s.replace(/\b\w/g, c => c.toUpperCase());
const parse = s => Object.fromEntries(String(s || '').trim().split(/\s+/).filter(Boolean).map(p => { const [k, v] = p.split(':'); return [k, +v]; }));
// data for the exercises in the mockup, straight from the app's research table (ATT_EX) and exercise list (LIB_RAW)
// tiles in the order most people use them on that exercise (design guess; the app's list keeps the usual one first)
const POP = { lat_pulldown: 'lat close vbar wide straight angl angm single rope ez', seated_row: 'close vbar wide straight rope lat angm angs angc neut ez', cable_curl: 'straight ez rope single', rope_pushdown: 'rope straight vbar ez' };
const EXS = ['lat_pulldown', 'seated_row', 'cable_curl', 'rope_pushdown'].map(id => {
  const row = D.LIB_RAW.find(r => r[0] === id), e = D.ATT_EX[id], base = parse(row[5]);
  const fit = [e[0], ...e[1].split(' ').filter(k => k !== e[0])], keys = POP[id] ? POP[id].split(' ').filter(k => fit.includes(k)) : fit;
  return { id, name: tc(row[1]), def: e[0], tiles: keys.map(k => ({ k, n: D.S['att_' + k][0], cue: (D.S['attCue_' + k] || [''])[0].replace(/^[^:]+:\s*(.)/, (m, c) => c.toUpperCase()), split: e[2][k] ? parse(e[2][k]) : base })), base };
});
const HEADS = Object.fromEntries(Object.entries(D.HEADS).map(([h, v]) => [h, { n: tc(v[0]), c: (D.GROUPS[v[2]] || [])[3] || '#8b949c' }]));
const ICON = D.ATT_ICON;
const html = `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Attachment picker mock-up</title><meta name="claude:search" content="An animated phone mock-up of a gym app card for picking a cable attachment. A sideways row of icon tiles lets you tap a lat bar, rope, V-bar or handle; the name changes above and green up or red down arrows below show which muscles it works more or less. Dark and light themes, Replay button."><style>${theme}
*{box-sizing:border-box}html,body{margin:0;background:var(--t-bg);color:var(--t-text);font-family:var(--font,-apple-system,system-ui,sans-serif);-webkit-tap-highlight-color:transparent}
main{max-width:430px;margin:0 auto;padding:16px 14px 60px}
.bar{display:flex;gap:6px;justify-content:space-between;margin:0 0 10px}
.bar button,.exsel button{border:1px solid var(--t-line);background:var(--t-card);color:var(--t-muted);border-radius:999px;font:inherit;font-size:12px;padding:6px 12px;cursor:pointer}
.bar button[aria-pressed=true],.exsel button[aria-pressed=true]{color:var(--t-text);border-color:var(--t-accent)}
.exsel{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.card{background:var(--t-card);border:1px solid var(--t-line);border-radius:22px;padding:14px 14px 12px}
.card h2{margin:0 0 2px;font-size:18px}.card .meta{font-size:13px;font-weight:600;color:#5ab0ff;margin-bottom:12px;display:flex;gap:5px}
[data-theme=light] .card .meta{color:#1f6fb8}
.card .meta b{color:var(--t-text);font-weight:700}
/* the attachment block; collapses (grid rows) when it is done */
.attwrap{display:grid;grid-template-rows:1fr;transition:grid-template-rows .42s cubic-bezier(.32,0,.12,1),margin .42s cubic-bezier(.32,0,.12,1);margin:0 0 12px}
.attwrap.gone{grid-template-rows:0fr;margin:0}
.attwrap>div{min-height:0;overflow:hidden}
.att{background:var(--t-card2);border:1px solid var(--t-line);border-radius:18px;padding:10px 0 12px;--up:#59d38c;--dn:#ff6b6b}
[data-theme=light] .att{--up:#1d7a43;--dn:#c62828}
.atttl{display:flex;align-items:center;gap:10px;padding:0 14px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--t-muted);font-weight:700}
.atttl .ln{flex:1;height:1px;background:var(--t-line);transform-origin:right center}.atttl .ln+span+.ln{transform-origin:left center}
.attname{display:grid;justify-items:center;padding:4px 12px 8px;font-size:18px;font-weight:800;min-height:34px;overflow:hidden}
.attname>span{grid-area:1/1;white-space:nowrap}
.strip{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 12px 6px;scroll-padding:0 12px;scrollbar-width:none}
.strip::-webkit-scrollbar{display:none}
.tile{flex:0 0 66px;height:66px;scroll-snap-align:start;display:grid;place-items:center;border:1px solid var(--t-line);background:var(--t-card);border-radius:16px;padding:0;color:var(--t-muted);font:inherit;cursor:pointer;position:relative;transition:transform .14s cubic-bezier(.32,0,.12,1),border-color .25s,color .25s,box-shadow .25s}
.tile>svg{transform:rotate(-38deg)}
.tile.pv{border-color:var(--t-muted);color:var(--t-text)}
.tile.sel{border-color:var(--t-accent);box-shadow:inset 0 0 0 1px var(--t-accent),0 6px 18px -8px var(--t-accent);color:var(--t-text)}
.tile.down{transform:scale(.93)}
.tile .ck{position:absolute;top:4px;right:4px;width:16px;height:16px;border-radius:50%;background:var(--t-accent);color:var(--t-on);display:grid;place-items:center}
.tile .ck path{stroke-dasharray:24;stroke-dashoffset:0}
.tile .ring{position:absolute;inset:-1px;border-radius:16px;border:2px solid var(--t-accent);opacity:0;pointer-events:none}
.mline{display:flex;justify-content:center;flex-wrap:wrap;gap:4px 14px;padding:10px 12px 0;font-size:13.5px;font-weight:700;min-height:30px}
.mline span{display:inline-flex;align-items:center;gap:4px}
.mline .up{color:var(--up)}.mline .dn{color:var(--dn)}.mline .dn svg{transform:scaleY(-1)}
.mline .same{color:var(--t-muted);font-weight:600}
.attbt{display:flex;justify-content:center;padding:10px 12px 0}
.pill{position:relative;overflow:hidden;isolation:isolate;border:1px solid var(--t-line);background:var(--t-card);color:var(--t-text);border-radius:999px;font:inherit;font-size:14px;font-weight:800;height:40px;min-width:132px;padding:0 22px;cursor:pointer;display:grid;place-items:center;transition:transform .14s cubic-bezier(.32,0,.12,1),border-color .3s,color .3s}
.pill .fill{position:absolute;inset:0;border-radius:inherit;background:var(--t-accent);transform:scale(0);z-index:-1}
.pill.on{border-color:var(--t-accent);color:var(--t-on)}.pill.on .fill{transform:none}
.pill>span:not(.fill){grid-area:1/1;display:inline-flex;align-items:center;gap:6px}
.pill:active{transform:scale(.95)}
.sets{display:grid;gap:6px}.set{display:grid;grid-template-columns:28px 1fr 1fr 34px;gap:8px;align-items:center;font-size:14px;color:var(--t-muted)}
.set div{background:var(--t-card2);border-radius:10px;height:34px;display:grid;place-items:center;color:var(--t-text);font-weight:700}
.set em{width:30px;height:30px;border-radius:50%;border:1.5px solid var(--t-line)}
.note{margin-top:14px;text-align:center;font-size:12.5px;color:var(--t-muted);line-height:1.45}
</style></head><body><main>
<div class="bar"><button id="replay">Replay</button><span><button id="thD" aria-pressed="true">Dark</button> <button id="thL" aria-pressed="false">Light</button></span></div>
<div class="exsel" id="exsel"></div>
<div class="card"><h2 id="exn"></h2><div class="meta" id="meta">Cable</div>
<div class="attwrap" id="wrap"><div><div class="att" id="att"></div></div></div>
<div class="sets"><div class="set">1<div>40 kg</div><div>10</div><em></em></div><div class="set">2<div>40 kg</div><div>10</div><em></em></div></div></div>
<p class="note">Shows only the first time you do this exercise. Swipe and tap a tile to pick it. Tiles go from most used to least used; the arrows compare each one with the most used. Not Now keeps the most used one. Tap Replay to see it come in again.</p>
</main><script>
const EXS = ${JSON.stringify(EXS)}, HEADS = ${JSON.stringify(HEADS)}, ICON = ${JSON.stringify(ICON)};
const $ = id => document.getElementById(id), RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const E = 'cubic-bezier(.32,0,.12,1)', SPR = 'cubic-bezier(.22,1.2,.36,1)', OUT = 'cubic-bezier(.4,0,1,1)';
const an = (el, k, o) => (!RM && el && el.animate) ? el.animate(k, { fill: 'backwards', ...o }) : null;
const ic = (k, s) => '<svg width="'+s+'" height="'+s+'" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(ICON[k]||'')+'</svg>';
const trend = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>';
const ckSvg = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
let ex = EXS[0], pick = null, Q = new URLSearchParams(location.search); if(Q.get('ex')) ex = EXS.find(e => e.id === Q.get('ex')) || ex;
const tileOf = k => ex.tiles.find(x => x.k === k);
const mu = (h, c) => '<span class="'+c+'"'+(c?'':' style="color:'+HEADS[h].c+'"')+'>'+(c?trend:'')+HEADS[h].n+'</span>';
function mline(t){
  const d = Object.keys({...t.split, ...ex.base}).filter(h => h !== 'cardio').map(h => [h, (t.split[h]||0) - (ex.base[h]||0)]);
  const more = d.filter(x => x[1] >= 2).sort((a,b) => b[1]-a[1]).slice(0,2), less = d.filter(x => x[1] <= -2).sort((a,b) => a[1]-b[1]).slice(0,2);
  if(t.k === ex.def) return Object.entries(t.split).sort((a,b) => b[1]-a[1]).filter(x => x[1] >= 10).slice(0,3).map(x => mu(x[0], '')).join('');
  if(!more.length && !less.length) return '<span class="same">Same muscles as the '+ex.tiles[0].n+'</span>';
  return more.map(x => mu(x[0], 'up')).join('') + less.map(x => mu(x[0], 'dn')).join('');
}
// the muscle line: each item rises (more) or drops (less) into place, one after another
function showMline(t, delay){ const m = $('mline'); m.innerHTML = mline(t);
  [...m.children].forEach((el, i) => { const y = el.classList.contains('dn') ? -8 : 8;
    an(el, [{ opacity: 0, transform: 'translate3d(0,'+y+'px,0) scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: (delay||0) + i * 60, easing: SPR });
    const a = el.querySelector('svg'); if(a) an(a, [{ transform: (el.classList.contains('dn') ? 'scaleY(-1) ' : '') + 'translate3d(-5px,5px,0)', opacity: 0 }, { transform: el.classList.contains('dn') ? 'scaleY(-1)' : 'none', opacity: 1 }], { duration: 420, delay: (delay||0) + i * 60 + 80, easing: SPR }); }); }
// the name: the old one slides out the way you moved, the new one slides in after it
function showName(t, dir){ const box = $('attname'), old = box.lastElementChild, s = document.createElement('span'); s.textContent = t.n; box.appendChild(s);
  if(old){ const a = an(old, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d('+(-dir*28)+'px,0,0)' }], { duration: 200, easing: OUT, fill: 'forwards' }); a ? a.finished.then(() => old.remove()) : old.remove(); }
  an(s, [{ opacity: 0, transform: 'translate3d('+(dir*28)+'px,0,0)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: old ? 90 : 0, easing: E }); }
function center(el, smooth){ const s = $('strip'); s.scrollTo({ left: Math.max(0, el.offsetLeft - s.clientWidth / 2 + el.clientWidth / 2), behavior: smooth && !RM ? 'smooth' : 'auto' }); }
function build(enter){
  pick = null; const t = tileOf(ex.def); $('att').getAnimations().forEach(a => a.cancel());   // clear the last box's fade-out
  $('exn').textContent = ex.name; $('meta').innerHTML = 'Cable'; $('wrap').classList.remove('gone');
  $('att').innerHTML = '<div class="atttl"><i class="ln"></i><span>Attachments</span><i class="ln"></i></div><div class="attname" id="attname"></div>'
    + '<div class="strip" id="strip">'+ex.tiles.map(x => '<button class="tile'+(x.k===ex.def?' pv':'')+'" data-k="'+x.k+'" aria-label="'+x.n+'"><span class="ring"></span>'+ic(x.k,40)+'</button>').join('')+'</div>'
    + '<div class="mline" id="mline"></div><div class="attbt"><button class="pill" id="pill"><span class="fill"></span><span>Not Now</span></button></div>';
  showName(t, 0); showMline(t, enter ? 420 : 0); center($('strip').querySelector('.pv'), false);
  const s = $('strip');
  s.onpointerdown = e => { const b = e.target.closest('.tile'); if(b) b.classList.add('down'); };
  s.onpointerup = s.onpointercancel = s.onpointerleave = () => s.querySelectorAll('.down').forEach(b => b.classList.remove('down'));
  s.onclick = e => { const b = e.target.closest('.tile'); if(b) choose(b); };
  $('pill').onclick = finish;
  $('exsel').innerHTML = EXS.map(e => '<button data-e="'+e.id+'" aria-pressed="'+(e===ex)+'">'+e.name+'</button>').join('');
  if(!enter) return;
  // coming in: the box rises and fades in, the title lines draw out, the tiles slide in one after another, then the usual tile gives one soft pulse
  an($('att'), [{ opacity: 0, transform: 'translate3d(0,14px,0) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: E });
  $('att').querySelectorAll('.ln').forEach(l => an(l, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 560, delay: 120, easing: E }));
  [...s.children].forEach((b, i) => an(b, [{ opacity: 0, transform: 'translate3d(36px,0,0) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 140 + i * 45, easing: SPR }));
  an($('pill'), [{ opacity: 0, transform: 'translate3d(0,8px,0)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 520, easing: E });
  const pv = s.querySelector('.pv .ring'); an(pv, [{ opacity: 0, transform: 'scale(1)' }, { opacity: .7, transform: 'scale(1)', offset: .3 }, { opacity: 0, transform: 'scale(1.22)' }], { duration: 900, delay: 900, easing: 'ease-out' });
}
function choose(b){
  const k = b.dataset.k; if(k === pick) return; const tiles = [...$('strip').children], ni = tiles.indexOf(b), prev = pick || ex.def, oi = ex.tiles.findIndex(x => x.k === prev), dir = ni >= oi ? 1 : -1, first = !pick;
  tiles.forEach(x => { x.classList.remove('pv'); if(x.classList.contains('sel') && x !== b){ x.classList.remove('sel'); const c = x.querySelector('.ck');
    if(c){ const a = an(c, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }], { duration: 180, easing: OUT, fill: 'forwards' }); a ? a.finished.then(() => c.remove()) : c.remove(); } } });
  pick = k; b.classList.add('sel'); const c = document.createElement('span'); c.className = 'ck'; c.innerHTML = ckSvg; b.appendChild(c);
  // the tile springs, its picture gives a small swing, a ring ripples out, and the tick pops in and draws itself
  an(b, [{ transform: 'scale(.93)' }, { transform: 'scale(1.07)', offset: .45 }, { transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.3,.7,.3,1)' });
  an(b.querySelector('svg'), [{ transform: 'rotate(-38deg)' }, { transform: 'rotate(-20deg)', offset: .35 }, { transform: 'rotate(-46deg)', offset: .7 }, { transform: 'rotate(-38deg)' }], { duration: 620, easing: 'ease-out' });
  an(b.querySelector('.ring'), [{ opacity: .8, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.28)' }], { duration: 520, easing: 'ease-out' });
  an(c, [{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: .6 }, { transform: 'scale(1)' }], { duration: 380, delay: 60, easing: 'ease-out' });
  an(c.querySelector('path'), [{ strokeDashoffset: 24 }, { strokeDashoffset: 0 }], { duration: 300, delay: 160, easing: E });
  center(b, true); showName(tileOf(k), dir); showMline(tileOf(k), 60);
  if(first) morphPill('Done');
}
// Not Now becomes Done: the accent colour grows out from the middle while the words swap
function morphPill(txt, icon){ const p = $('pill'), old = p.lastElementChild, s = document.createElement('span'); s.innerHTML = (icon||'') + txt; p.appendChild(s); p.classList.add('on');
  an(p.querySelector('.fill'), [{ transform: 'scale(0)', opacity: .4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 460, easing: SPR });
  const a = an(old, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,-14px,0)' }], { duration: 200, easing: OUT, fill: 'forwards' }); a ? a.finished.then(() => old.remove()) : old.remove();
  an(s, [{ opacity: 0, transform: 'translate3d(0,14px,0)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 90, easing: SPR }); }
// Done / Not Now: a tick, the box sinks and fades, the space closes up, and the attachment's name slides into the card's top line
function finish(){ const k = pick || ex.def, t = tileOf(k), p = $('pill'), w = $('wrap');
  const go = () => { const a = an($('att'), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,-6px,0) scale(.96)' }], { duration: 260, easing: OUT, fill: 'forwards' });
    const end = () => { w.classList.add('gone'); setTimeout(() => { $('meta').innerHTML = 'Cable<span class="nm">·</span><b>'+t.n+'</b>'; const m = $('meta');
      [...m.children].forEach((el, i) => an(el, [{ opacity: 0, transform: 'translate3d(-10px,0,0)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 70, easing: SPR })); }, RM ? 0 : 260); };
    a ? a.finished.then(end) : end(); };
  if(!pick){ go(); return; }
  morphPill('Saved', '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>');
  p.querySelector('.fill').getAnimations().forEach(x => x.cancel());
  an(p, [{ transform: 'scale(.94)' }, { transform: 'scale(1.05)', offset: .5 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
  setTimeout(go, RM ? 0 : 650); }
$('exsel').onclick = e => { const b = e.target.closest('button'); if(!b) return; ex = EXS.find(x => x.id === b.dataset.e); build(true); };
$('replay').onclick = () => build(true);
const th = l => { document.documentElement.dataset.theme = l ? 'light' : 'dark'; $('thD').ariaPressed = !l; $('thL').ariaPressed = l; };
$('thD').onclick = () => th(false); $('thL').onclick = () => th(true);
if(Q.get('light')) th(true);
build(true);
</script></body></html>`;
fs.writeFileSync(path.join(OUT, 'index.html'), html); console.log('wrote', path.join(OUT, 'index.html'));
