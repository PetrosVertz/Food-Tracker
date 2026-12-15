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
.att{background:var(--t-card2);border:1px solid var(--t-line);border-radius:18px;padding:10px 0 12px;margin:0 0 12px;--up:#59d38c;--dn:#ff6b6b}
[data-theme=light] .att{--up:#1d7a43;--dn:#c62828}
.atttl{display:flex;align-items:center;gap:10px;padding:0 14px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--t-muted);font-weight:700}
.atttl::before,.atttl::after{content:"";flex:1;height:1px;background:var(--t-line)}
.attname{text-align:center;padding:4px 12px 8px;font-size:18px;font-weight:800;min-height:30px}
.attname .def{font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--t-muted);border:1px solid var(--t-line);border-radius:999px;padding:2px 7px;margin-left:6px;vertical-align:3px}
.strip{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 12px 4px;scroll-padding:0 12px;scrollbar-width:none}
.strip::-webkit-scrollbar{display:none}
.tile{flex:0 0 66px;height:66px;scroll-snap-align:start;display:grid;place-items:center;border:1px solid var(--t-line);background:var(--t-card);border-radius:16px;padding:0;color:var(--t-muted);font:inherit;cursor:pointer;position:relative;transition:transform .2s cubic-bezier(.32,0,.12,1),border-color .2s}
.tile>svg{transform:rotate(-38deg)}
.tile.pv{border-color:var(--t-muted);color:var(--t-text)}
.tile.sel{border-color:var(--t-accent);box-shadow:inset 0 0 0 1px var(--t-accent);color:var(--t-text)}
.tile i{position:absolute;top:4px;right:4px;width:16px;height:16px;border-radius:50%;background:var(--t-accent);color:var(--t-on);display:grid;place-items:center}
.tile:active{transform:scale(.95)}
.mline{display:flex;justify-content:center;flex-wrap:wrap;gap:4px 14px;padding:10px 12px 0;font-size:13.5px;font-weight:700;min-height:28px}
.mline span{display:inline-flex;align-items:center;gap:4px}
.mline .up{color:var(--up)}.mline .dn{color:var(--dn)}.mline .dn svg{transform:scaleY(-1)}
.mline .same{color:var(--t-muted);font-weight:600}
.attbt{display:flex;justify-content:center;padding:10px 12px 0}
.pill{border:1px solid var(--t-line);background:var(--t-card);color:var(--t-text);border-radius:999px;font:inherit;font-size:14px;font-weight:700;min-height:38px;padding:0 22px;cursor:pointer;transition:background .2s,color .2s}
.pill.on{background:var(--t-accent);border-color:var(--t-accent);color:var(--t-on);font-weight:800}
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
<p class="note">Shows only the first time you do this exercise. Swipe and tap a tile to pick it; tiles go from most used to least used for this exercise; the arrows compare each one with the most used. Not Now keeps the usual one.</p>
</main><script>
const EXS = ${JSON.stringify(EXS)}, HEADS = ${JSON.stringify(HEADS)}, ICON = ${JSON.stringify(ICON)};
const $ = id => document.getElementById(id);
const ic = (k, s) => '<svg width="'+s+'" height="'+s+'" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(ICON[k]||'')+'</svg>';
const trend = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>';
const ck = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
let ex = EXS[0], Q = new URLSearchParams(location.search), pick = Q.get('pick'); if(Q.get('ex')) ex = EXS.find(e => e.id === Q.get('ex')) || ex;
const mu = (h, c) => '<span class="'+c+'"'+(c?'':' style="color:'+HEADS[h].c+'"')+'>'+(c?trend:'')+HEADS[h].n+'</span>';
function mline(t){
  const d = Object.keys({...t.split, ...ex.base}).filter(h => h !== 'cardio').map(h => [h, (t.split[h]||0) - (ex.base[h]||0)]);
  const more = d.filter(x => x[1] >= 2).sort((a,b) => b[1]-a[1]).slice(0,2), less = d.filter(x => x[1] <= -2).sort((a,b) => a[1]-b[1]).slice(0,2);
  if(t.k === ex.def) return Object.entries(t.split).sort((a,b) => b[1]-a[1]).filter(x => x[1] >= 10).slice(0,3).map(x => mu(x[0], '')).join('');
  if(!more.length && !less.length) return '<span class="same">Same muscles as the '+ex.tiles[0].n+'</span>';
  return more.map(x => mu(x[0], 'up')).join('') + less.map(x => mu(x[0], 'dn')).join('');
}
function draw(){
  const t = ex.tiles.find(x => x.k === (pick || ex.def));
  $('exn').textContent = ex.name;
  $('att').innerHTML = '<div class="atttl">Attachments</div>'
    + '<div class="attname">'+t.n+'</div>'
    + '<div class="strip" id="strip">'+ex.tiles.map(x => '<button class="tile'+(x.k===pick?' sel':x.k===t.k?' pv':'')+'" data-k="'+x.k+'" aria-label="'+x.n+'">'+(x.k===pick?'<i>'+ck+'</i>':'')+ic(x.k,40)+'</button>').join('')+'</div>'
    + '<div class="mline">'+mline(t)+'</div>'
    + '<div class="attbt">'+(pick ? '<button class="pill on">Done</button>' : '<button class="pill">Not Now</button>')+'</div>';
  const s = $('strip'), el = s.querySelector('.sel,.pv'); if(el) s.scrollLeft = Math.max(0, el.offsetLeft - s.clientWidth/2 + el.clientWidth/2);
  s.onclick = e => { const b = e.target.closest('.tile'); if(b){ pick = b.dataset.k; draw(); } };
  $('att').querySelector('.pill').onclick = () => { $('att').innerHTML = '<div class="atttl">Saved: '+t.n+'</div>'; };
  $('exsel').innerHTML = EXS.map(e => '<button data-e="'+e.id+'" aria-pressed="'+(e===ex)+'">'+e.name+'</button>').join('');
}
$('exsel').onclick = e => { const b = e.target.closest('button'); if(!b) return; ex = EXS.find(x => x.id === b.dataset.e); pick = null; draw(); };
const th = l => { document.documentElement.dataset.theme = l ? 'light' : 'dark'; $('thD').ariaPressed = !l; $('thL').ariaPressed = l; };
$('thD').onclick = () => th(false); $('thL').onclick = () => th(true);
if(Q.get('light')) th(true);
draw();
</script></body></html>`;
fs.writeFileSync(path.join(OUT, 'index.html'), html); console.log('wrote', path.join(OUT, 'index.html'));
