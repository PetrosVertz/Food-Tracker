// Attachment strip mockup (design only; not part of the app). Replaces the "Coach: the X suits this exercise" box on a cable exercise card
// with a sideways-scrolling row of attachment tiles: the picked name above, the muscle it leans on more below. Run: node gen.js [output folder]
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../../..') + '/', OUT = process.argv[2] || __dirname;
const src = fs.readFileSync(R + 'js/data/strings.js', 'utf8') + '\n' + fs.readFileSync(R + 'js/data/gym.js', 'utf8');
const D = new Function('document', 'window', 'navigator', 'localStorage', src + ';return {S,ATT_EX,ATT_ICON,HEADS,GROUPS,LIB_RAW}')({ documentElement: { getAttribute(){} } }, {}, {}, { getItem(){} });
const theme = fs.readFileSync(R + 'css/theme.css', 'utf8');
const tc = s => s.replace(/\b\w/g, c => c.toUpperCase());
const parse = s => Object.fromEntries(String(s || '').trim().split(/\s+/).filter(Boolean).map(p => { const [k, v] = p.split(':'); return [k, +v]; }));
// data for the exercises in the mockup, straight from the app's research table (ATT_EX) and exercise list (LIB_RAW)
const EXS = ['lat_pulldown', 'seated_row', 'cable_curl', 'rope_pushdown'].map(id => {
  const row = D.LIB_RAW.find(r => r[0] === id), e = D.ATT_EX[id], base = parse(row[5]);
  const keys = [e[0], ...e[1].split(' ').filter(k => k !== e[0])];
  return { id, name: tc(row[1]), def: e[0], tiles: keys.map(k => ({ k, n: D.S['att_' + k][0], cue: (D.S['attCue_' + k] || [''])[0].replace(/^[^:]+:\s*(.)/, (m, c) => c.toUpperCase()), split: e[2][k] ? parse(e[2][k]) : base })), base };
});
const HEADS = Object.fromEntries(Object.entries(D.HEADS).map(([h, v]) => [h, { n: tc(v[0]), c: (D.GROUPS[v[2]] || [])[3] || '#8b949c' }]));
const ICON = D.ATT_ICON;
const html = `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Attachment Strip Mockup</title><style>${theme}
*{box-sizing:border-box}html,body{margin:0;background:var(--t-bg);color:var(--t-text);font-family:var(--font,-apple-system,system-ui,sans-serif)}
main{max-width:430px;margin:0 auto;padding:16px 14px 60px}
.themebar{display:flex;gap:6px;justify-content:flex-end;margin:0 0 10px}
.themebar button,.exsel button{border:1px solid var(--t-line);background:var(--t-card);color:var(--t-muted);border-radius:999px;font:inherit;font-size:12px;padding:6px 12px;cursor:pointer}
.themebar button[aria-pressed=true],.exsel button[aria-pressed=true]{color:var(--t-text);border-color:var(--t-accent)}
.exsel{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.card{background:var(--t-card);border:1px solid var(--t-line);border-radius:22px;padding:14px 14px 12px}
.card h2{margin:0 0 2px;font-size:18px}.card .meta{font-size:13px;font-weight:600;color:#5ab0ff;margin-bottom:12px}
[data-theme=light] .card .meta{color:#1f6fb8}
/* the new attachment block */
.att{background:var(--t-card2);border:1px solid var(--t-line);border-radius:18px;padding:10px 0 12px;margin:0 0 12px}
.atttop{display:flex;align-items:center;justify-content:space-between;padding:0 12px}
.attlbl{font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:var(--t-muted);font-weight:700;display:flex;align-items:center;gap:6px}
.attno{background:none;border:0;color:var(--t-muted);font:inherit;font-size:13px;font-weight:700;padding:6px 0 6px 10px;cursor:pointer}
.attname{padding:2px 12px 8px;font-size:20px;font-weight:800;display:flex;align-items:center;gap:8px;min-height:34px}
.attname .def{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--t-muted);border:1px solid var(--t-line);border-radius:999px;padding:3px 8px}
.strip{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 12px 4px;scroll-padding:0 12px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.strip::-webkit-scrollbar{display:none}
.tile{flex:0 0 86px;scroll-snap-align:start;display:flex;flex-direction:column;align-items:center;gap:4px;border:1px solid var(--t-line);background:var(--t-card);border-radius:16px;padding:8px 4px 8px;color:var(--t-text);font:inherit;cursor:pointer;position:relative;transition:transform .2s cubic-bezier(.32,0,.12,1),border-color .2s}
.tile>svg{transform:rotate(-38deg);color:var(--t-muted)}
.tile span{font-size:11.5px;font-weight:700;text-align:center;line-height:1.2;min-height:28px;display:flex;align-items:center}
.tile.sel{border-color:var(--t-accent);box-shadow:inset 0 0 0 1px var(--t-accent)}
.tile.sel>svg{color:var(--t-text)}
.tile i{position:absolute;top:6px;right:6px;width:18px;height:18px;border-radius:50%;background:var(--t-accent);color:var(--t-on);display:grid;place-items:center}
.tile:active{transform:scale(.95)}
.emph{padding:10px 12px 0;display:grid;gap:6px}
.erow{display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:12px;font-weight:700;color:var(--t-muted)}
.erow b{min-width:72px;text-transform:uppercase;letter-spacing:.06em;font-size:11px}
.chip{border:1px solid var(--mc);border-radius:999px;padding:4px 10px;font-size:13px;font-weight:700;color:var(--t-text);background:color-mix(in srgb,var(--mc) 14%,transparent);display:inline-flex;align-items:center;gap:4px}
.chip.lo{border-color:var(--t-line);background:none;color:var(--t-muted)}
.chip svg{flex:none}
.cue{font-size:12.5px;color:var(--t-muted);line-height:1.4;margin:2px 0 0}
.sets{display:grid;gap:6px}.set{display:grid;grid-template-columns:28px 1fr 1fr 34px;gap:8px;align-items:center;font-size:14px;color:var(--t-muted)}
.set div{background:var(--t-card2);border-radius:10px;height:34px;display:grid;place-items:center;color:var(--t-text);font-weight:700}
.set em{width:30px;height:30px;border-radius:50%;border:1.5px solid var(--t-line)}
.note{margin-top:14px;text-align:center;font-size:12.5px;color:var(--t-muted);line-height:1.45}
</style></head><body><main>
<div class="themebar"><button id="thD" aria-pressed="true">Dark</button><button id="thL" aria-pressed="false">Light</button></div>
<div class="exsel" id="exsel"></div>
<div class="card"><h2 id="exn"></h2><div class="meta">Cable</div>
<div class="att" id="att"></div>
<div class="sets"><div class="set">1<div>40 kg</div><div>10</div><em></em></div><div class="set">2<div>40 kg</div><div>10</div><em></em></div></div></div>
<p class="note">Swipe the row sideways and tap one to pick it. "Hits More" compares it with the attachment the exercise is built around. No percentages are shown, only which muscle it leans on.</p>
</main><script>
const EXS = ${JSON.stringify(EXS)}, HEADS = ${JSON.stringify(HEADS)}, ICON = ${JSON.stringify(ICON)};
const $ = id => document.getElementById(id);
const ic = (k, s) => '<svg width="'+s+'" height="'+s+'" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(ICON[k]||'')+'</svg>';
const up = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
const ck = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
const attic = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="4" r="2"/><path d="M12 6v4M12 10l-7 9h14z"/></svg>';
let ex = EXS[0], pick = new URLSearchParams(location.search).get('pick'), exq = new URLSearchParams(location.search).get('ex');
if(exq) ex = EXS.find(e => e.id === exq) || ex; if(!pick) pick = ex.def;
const chip = (h, lo, flat) => '<span class="chip'+(lo?' lo':'')+'" style="--mc:'+HEADS[h].c+'">'+(lo||flat?'':up)+HEADS[h].n+'</span>';
function emph(t){
  const isDef = t.k === ex.def, d = Object.keys({...t.split, ...ex.base}).filter(h => h !== 'cardio').map(h => [h, (t.split[h]||0) - (ex.base[h]||0)]);
  const more = d.filter(x => x[1] >= 2).sort((a,b) => b[1]-a[1]), less = d.filter(x => x[1] <= -2).sort((a,b) => a[1]-b[1]);
  const top = Object.entries(t.split).sort((a,b) => b[1]-a[1]);
  let h = '';
  if(isDef) h += '<div class="erow"><b>Main</b>'+chip(top[0][0],false,true)+'</div><div class="erow"><b>Also</b>'+top.slice(1).filter(x=>x[1]>=10).map(x=>chip(x[0],true)).join('')+'</div>';
  else if(!more.length) h += '<div class="erow"><b>Muscles</b><span>Same as the '+ex.tiles[0].n+'</span></div>';
  else { h += '<div class="erow"><b>Hits More</b>'+more.slice(0,2).map(x=>chip(x[0])).join('')+'</div>'; if(less.length) h += '<div class="erow"><b>A Bit Less</b>'+less.slice(0,2).map(x=>chip(x[0],true)).join('')+'</div>'; }
  if(t.cue && (isDef || !more.length)) h += '<p class="cue">'+t.cue+'</p>';   // the how-to tip only where it cannot contradict the muscle line
  return h;
}
function draw(){
  const t = ex.tiles.find(x => x.k === pick) || ex.tiles[0];
  $('exn').textContent = ex.name;
  $('att').innerHTML = '<div class="atttop"><span class="attlbl">'+attic+'Attachment</span><button class="attno">Not Now</button></div>'
    + '<div class="attname">'+t.n+(t.k===ex.def?'<span class="def">Usual</span>':'')+'</div>'
    + '<div class="strip" id="strip">'+ex.tiles.map(x => '<button class="tile'+(x.k===t.k?' sel':'')+'" data-k="'+x.k+'">'+(x.k===t.k?'<i>'+ck+'</i>':'')+ic(x.k,46)+'<span>'+x.n+'</span></button>').join('')+'</div>'
    + '<div class="emph">'+emph(t)+'</div>';
  const s = $('strip'), el = s.querySelector('.sel'); if(el) s.scrollLeft = Math.max(0, el.offsetLeft - s.clientWidth/2 + el.clientWidth/2);
  s.onclick = e => { const b = e.target.closest('.tile'); if(b){ pick = b.dataset.k; draw(); } };
  $('exsel').innerHTML = EXS.map(e => '<button data-e="'+e.id+'" aria-pressed="'+(e===ex)+'">'+e.name+'</button>').join('');
}
$('exsel').onclick = e => { const b = e.target.closest('button'); if(!b) return; ex = EXS.find(x => x.id === b.dataset.e); pick = ex.def; draw(); };
const th = l => { document.documentElement.dataset.theme = l ? 'light' : 'dark'; $('thD').ariaPressed = !l; $('thL').ariaPressed = l; };
$('thD').onclick = () => th(false); $('thL').onclick = () => th(true);
if(new URLSearchParams(location.search).get('light')) th(true);
draw();
</script></body></html>`;
fs.writeFileSync(path.join(OUT, 'index.html'), html); console.log('wrote', path.join(OUT, 'index.html'));
