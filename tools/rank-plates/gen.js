// Rank plates (Gym Buddy, owner design 20 Dec 2026): writes the 30 metal/Diamond plates in img/rank/large and img/rank/small.
// Built on Petros's own plates (his Rank-Plates.html): his geometry to the decimal (face r 17 / 22.5 / 26.5, thickness disc 1 px lower,
// rim rings R-0.45 / R-1.45, groove at R-7.5, side dots at R-4, his "5 KG" lettering, hub 6.05 / 4.65 / hole 3.55). New: the surfaces,
// lighting and motion. Owner decisions: Bronze plain (III/II a little dirty), Silver as is, Gold = the grooves of his old Silver plate,
// Platinum = the engraving that was on Gold (a bit bolder), Diamond = his crystal + a white/cyan shine (no rainbow), no glow behind plates.
// Motion: only the I plates and every Diamond plate move (III/II metal plates are still); everything stops with Reduce Motion.
// Small plates (under 36 px) are still and clean. Titan files are Petros's own Atlas (see README.md; titan-lite.py makes the large one lighter).
// Run: node tools/rank-plates/gen.js   (writes the files; --check only compares them)
const fs = require('fs'), path = require('path');
const TAU = Math.PI * 2, f = n => +n.toFixed(2);
const SRC = path.join(__dirname, 'src'), OUT = path.join(__dirname, '..', '..', 'img', 'rank');
const LET = JSON.parse(fs.readFileSync(path.join(SRC, 'letters.json'), 'utf8'));
const jpg = f => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(SRC, f)).toString('base64');
const NAME = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum', diamond: 'Diamond' };
const LV = ['III', 'II', 'I'], RR = { III: 17, II: 22.5, I: 26.5 }, RS = { III: 22, II: 25, I: 27.5 };
// his colours: face/edge stops (dark, mid, light), hub dark, ink
const PAL = {
  bronze:   { dk: '#562611', base: '#b66131', mid: '#ffac68', hi: '#ffe3b5', glow: '#ff9a4d', tintA: '#7a4fb0', tintB: '#2f6fae', tintC: '#ffd27a' },
  silver:   { dk: '#303d52', base: '#79889e', mid: '#c8d4e5', hi: '#ffffff', glow: '#a9d2ff', blue: '#9fd0ff' },
  gold:     { dk: '#713400', base: '#e79104', mid: '#ffd244', hi: '#fff6b0', glow: '#ffc93d' },
  platinum: { dk: '#03443f', base: '#009c8a', mid: '#46e6c3', hi: '#cafff5', glow: '#4ff0cf' },
  diamond:  { dk: '#113e58', base: '#65d3ff', mid: '#a1eaff', hi: '#edffff', glow: '#5fe8ff', hub: '#122c75' },
};
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const P = (r, a) => [f(32 + r * Math.sin(a)), f(32 - r * Math.cos(a))];
const ring = (r1, r2) => `M${32 - r1} 32a${r1} ${r1} 0 1 0 ${2 * r1} 0a${r1} ${r1} 0 1 0 ${-2 * r1} 0ZM${32 - r2} 32a${r2} ${r2} 0 1 1 ${2 * r2} 0a${r2} ${r2} 0 1 1 ${-2 * r2} 0Z`;
const poly = pts => 'M' + pts.map(p => p.join(' ')).join('L') + 'Z';

// his lettering, exactly as drawn (glyph paths in src/letters.json), ink in the tier's dark
const letters = (tier, lvl) => LET.glyphs[lvl].split('fill="INK"').join(`fill="${LET.ink[tier]}"`);
// ids get a short prefix per file, so any mix of plates can also be inlined on one page
const scope = (svg, p) => { const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  ids.forEach(id => { svg = svg.split(`id="${id}"`).join(`id="${p}${id}"`).split(`#${id})`).join(`#${p}${id})`).split(`"#${id}"`).join(`"#${p}${id}"`); }); return svg; };
const PFX = (tier, lvl, sm) => (sm ? 's' : 'k') + tier[0] + tier[1] + { III: 3, II: 2, I: 1 }[lvl] + '-';

// the motion, inside each file (CSS keyframes run in an <img> too). Off-plate resting places, so a still plate shows no band.
const CSS_BASE = '.rk-sweep{transform:translateX(58px)}.dg-glare,.dg-streak{transform:translateX(64px)}.dg-flash,.dg-star,.dg-spark{opacity:0}';
const CSS_MOVE = {
  metal: '.rk-reflect{animation:rkReflect 7.5s cubic-bezier(.45,0,.25,1) infinite}.rk-sweep{animation:rkSweep 6.3s cubic-bezier(.36,.03,.24,1) -1.6s infinite}'
    + '.rk-aniso{transform-origin:32px 32px;animation:rkAniso 9s ease-in-out infinite alternate}',
  diamond: '.rk-reflect{animation:rkReflect 7.5s cubic-bezier(.45,0,.25,1) infinite}.rk-caustic{animation:rkCaustic 3.4s ease-in-out infinite alternate}'
    + '.rk-rimlight{animation:rkRim 4.2s ease-in-out infinite}'
    + '.dg-glare{animation:dgSweep 5.2s cubic-bezier(.45,.05,.3,1) infinite}.dg-streak{animation:dgSweep 5.2s cubic-bezier(.45,.05,.3,1) .22s infinite both}'
    + '.dg-flash{transform-origin:0 0;animation:dgFlash 5.2s ease-out infinite both}.dg-star{transform-origin:0 0;animation:dgStar 5.2s ease-out infinite}'
    + '.dg-spark{transform-origin:32px 32px;animation:dgSpark 5.2s cubic-bezier(.5,0,.3,1) infinite}',
  both: '.rk-float{animation:rkFloat 5s ease-in-out infinite}.rk-hshadow{transform-origin:32px 33px;animation:rkShadow 5s ease-in-out infinite}'
    + '.rk-twinkle{transform-origin:0 0;animation:rkTwinkle 2.8s ease-in-out infinite}.rk-rimarc{transform-origin:32px 32px;animation:rkSpin 11s linear infinite,rkRim 4.2s ease-in-out infinite}',
};
const KEYS = {
  rkReflect: '0%{transform:translateX(-24px)}55%,100%{transform:translateX(84px)}', rkSweep: '0%{transform:translateX(-58px)}38%,100%{transform:translateX(58px)}',
  rkAniso: 'from{transform:rotate(-16deg)}to{transform:rotate(16deg)}', rkFloat: '0%,100%{transform:translateY(0)}50%{transform:translateY(-.55px)}',
  rkShadow: '0%,100%{transform:scale(1);opacity:1}50%{transform:translateY(.55px) scale(.94);opacity:.75}',
  rkTwinkle: '0%,100%{transform:scale(.2);opacity:0}45%{transform:scale(1.1) rotate(20deg);opacity:1}70%{opacity:.2}',
  rkSpin: 'to{transform:rotate(360deg)}', rkCaustic: 'from{opacity:.2}to{opacity:.75}', rkRim: '0%,100%{opacity:.55}50%{opacity:1}',
  dgSweep: '0%{transform:translateX(-64px)}34%,100%{transform:translateX(64px)}',
  dgFlash: '0%{opacity:0;transform:scale(.2)}4%{opacity:1;transform:scale(1.15) rotate(20deg)}13%,100%{opacity:0;transform:scale(.3) rotate(40deg)}',
  dgStar: '0%,33%{opacity:0;transform:scale(.1) rotate(0)}40%{opacity:1;transform:scale(1.15) rotate(25deg)}52%,100%{opacity:0;transform:scale(.2) rotate(50deg)}',
  dgSpark: '0%,30%{opacity:0;transform:rotate(-80deg)}36%{opacity:1}62%{opacity:1}72%,100%{opacity:0;transform:rotate(280deg)}',
};
function style(tier, lvl){ const dia = tier === 'diamond', moves = dia || lvl === 'I';
  if(!moves) return `<style>${CSS_BASE}</style>`;
  const rules = (dia ? CSS_MOVE.diamond : CSS_MOVE.metal) + CSS_MOVE.both;
  const keys = Object.keys(KEYS).filter(k => rules.includes(k + ' ')).map(k => `@keyframes ${k}{${KEYS[k]}}`).join('');
  return `<style>${CSS_BASE}${rules}${keys}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>`; }

function plate(tier, lvl, o = {}){
  const c = PAL[tier], R = RR[lvl], Ri = R - 7.5, Rd = R - 4, top = lvl === 'I', mid = lvl !== 'III', dia = tier === 'diamond';
  const rnd = rng(tier.length * 131 + R * 7 | 0), D = [], B = [];
  // ---------- reusable defs ----------
  D.push(`<linearGradient id="face" x2=".64" y2="1"><stop offset="0" stop-color="${c.base}"/><stop offset=".28" stop-color="${c.mid}"/><stop offset=".44" stop-color="${c.hi}"/><stop offset=".72" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.base}"/></linearGradient>`);
  D.push(`<linearGradient id="edge" x2=".64" y2="1"><stop offset="0" stop-color="${c.hi}"/><stop offset=".25" stop-color="${c.mid}"/><stop offset=".44" stop-color="${c.base}"/><stop offset=".52" stop-color="${c.hi}"/><stop offset=".65" stop-color="${c.mid}"/><stop offset=".9" stop-color="${c.base}"/><stop offset="1" stop-color="${c.hi}"/></linearGradient>`);
  D.push(`<linearGradient id="hub" x2=".64" y2="1"><stop offset="0" stop-color="${c.hub || c.dk}"/><stop offset=".45" stop-color="${c.base}"/><stop offset=".6" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.hi}"/></linearGradient>`);
  D.push(`<linearGradient id="side" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="${c.base}"/><stop offset=".8" stop-color="${c.dk}"/><stop offset="1" stop-color="${c.dk}"/></linearGradient>`);
  D.push(`<linearGradient id="bv" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="#fff" stop-opacity=".05"/><stop offset=".6" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>`);
  D.push(`<linearGradient id="bi" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset=".5" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity=".75"/></linearGradient>`);
  D.push(`<radialGradient id="ao" cx=".5" cy=".5" r=".5"><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>`);
  D.push(`<radialGradient id="sp" cx=".3" cy=".2" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`);
  D.push(`<radialGradient id="sh" cx=".5" cy=".5" r=".5"><stop offset=".5" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`);
  D.push(`<radialGradient id="dm" cx=".36" cy=".3" r=".72"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="${c.dk}" stop-opacity="0"/><stop offset="1" stop-color="${c.dk}" stop-opacity=".55"/></radialGradient>`);
  if(top && !dia) D.push(`<linearGradient id="ray"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".48" stop-color="#fff" stop-opacity=".12"/><stop offset=".61" stop-color="#fff" stop-opacity=".7"/><stop offset=".69" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`);
  D.push(`<linearGradient id="soft"><stop stop-color="${c.hi}" stop-opacity="0"/><stop offset=".5" stop-color="${c.hi}" stop-opacity=".32"/><stop offset="1" stop-color="${c.hi}" stop-opacity="0"/></linearGradient>`);
  D.push(`<clipPath id="disc"><circle cx="32" cy="32" r="${R}"/></clipPath><clipPath id="inner"><circle cx="32" cy="32" r="${Ri - 1}"/></clipPath><mask id="band"><path d="${ring(R - 1.45, Ri + .6)}" fill="#fff" fill-rule="evenodd"/></mask>`);
  if(dia) D.push(`<radialGradient id="dhalo"><stop stop-color="#bff7ff" stop-opacity=".95"/><stop offset=".35" stop-color="#46d9ff" stop-opacity=".55"/><stop offset="1" stop-color="#2bb8ff" stop-opacity="0"/></radialGradient><linearGradient id="dstreak"><stop stop-color="#6fe4ff" stop-opacity="0"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".9"/><stop offset="1" stop-color="#6fe4ff" stop-opacity="0"/></linearGradient>`);
  if(dia) D.push(`<linearGradient id="dglare"><stop stop-color="#bff6ff" stop-opacity="0"/><stop offset=".35" stop-color="#7fe6ff" stop-opacity=".28"/><stop offset=".55" stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#bff6ff" stop-opacity="0"/></linearGradient>`);
  D.push(`<path id="st" d="M0-5Q.5-.5 4 0Q.5.5 0 5Q-.5.5-4 0Q-.5-.5 0-5Z" fill="#fff"/>`);
  if(dia) D.push(`<image id="gem" x="5.16" y="5.16" width="53.69" height="53.69" href="${o.gem}"/><mask id="gemL" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><use href="#gem"/></mask>
    <linearGradient id="ice" x1="0" y1=".1" x2=".8" y2=".95"><stop stop-color="#f7ffff"/><stop offset=".18" stop-color="#63c7fb"/><stop offset=".23" stop-color="#fff"/><stop offset=".39" stop-color="#3888bf"/><stop offset=".57" stop-color="#d8fbff"/><stop offset=".64" stop-color="#fff"/><stop offset=".82" stop-color="#53b7f4"/><stop offset="1" stop-color="#eaffff"/></linearGradient>
    <linearGradient id="mist" x1=".2" y1="0" x2=".7" y2="1"><stop stop-color="#e5f8ff" stop-opacity=".95"/><stop offset=".33" stop-color="#77cdfb" stop-opacity=".3"/><stop offset=".53" stop-color="#fff" stop-opacity=".32"/><stop offset=".72" stop-color="#92e2ff" stop-opacity=".32"/><stop offset="1" stop-color="#e2f6ff" stop-opacity=".95"/></linearGradient>`);

  // ---------- 1. breathing glow + contact shadow ----------
  // no glow behind the plate (owner 20 Dec: too much)
  B.push(`<ellipse cx="32" cy="${f(33.6)}" rx="${f(R + 1.2)}" ry="${f(R + .9)}" fill="url(#sh)" opacity=".55"/>`);
  // ---------- 2. plate thickness (his edge disc, now a lit metal side) ----------
  const rim = [];
  rim.push(dia ? `<circle cx="32" cy="33" r="${R + .5}" fill="#0d2a44" fill-opacity=".55" stroke="#327ea5" stroke-width=".84"/>`
               : `<circle cx="32" cy="33" r="${R + .5}" fill="url(#side)" stroke="${c.dk}" stroke-width="1.1"/>`);
  if(!dia) for(let i = 0; i < 26; i++){ const a = Math.PI * (.55 + i / 25 * .9); const [x1, y1] = P(R + .1, a); const [x2, y2] = P(R + .95, a);   // knurled side, lower half
    rim.push(`<path d="M${x1} ${f(y1 + .5)}L${x2} ${f(y2 + .45)}" stroke="${i % 2 ? c.hi : c.dk}" stroke-opacity="${i % 2 ? .35 : .5}" stroke-width=".22"/>`); }
  // ---------- 3. face ----------
  if(dia){
    rim.push(`<g clip-path="url(#disc)"><circle cx="32" cy="32" r="${R}" fill="#0f3554"/><use href="#gem" opacity=".46"/><use href="#gem" mask="url(#gemL)" opacity=".92"/>`
      + `<circle cx="32" cy="32" r="${f((R + Ri) / 2)}" fill="none" stroke="#e2f6ff" stroke-opacity=".38" stroke-width="${f(R - Ri)}"/>`   // frosted band so "25 KG" reads (owner 20 Dec)
      + `<circle cx="32" cy="32" r="${f((R + Ri) / 2)}" fill="none" stroke="url(#mist)" stroke-width="6.8"/></g>`);
  } else {
    rim.push(`<circle cx="32" cy="32" r="${R}" fill="url(#face)" stroke="${c.dk}" stroke-width="1.6"/>`);
  }
  B.push(`<g class="L-rim">${rim.join('')}</g>`);

  // ---------- 4. material, layer by layer ----------
  const tex = [], band = [], scr = [];
  if(tier === 'bronze'){
    tex.push(`<circle cx="32" cy="32" r="${R}" fill="#d0662a" opacity=".16"/>`);
    if(lvl !== 'I'){ const n = lvl === 'III' ? 16 : 11;   // a little grime: soft dark smudges near the rim and groove, a few specks
      for(let i = 0; i < n; i++){ const a = rnd() * TAU, r = (rnd() > .5 ? R - 2 - rnd() * 2 : Ri + .5 + rnd() * 2.5), [x, y] = P(r, a), s2 = .8 + rnd() * 1.6;
        tex.push(`<ellipse cx="${x}" cy="${y}" rx="${f(s2)}" ry="${f(s2 * .6)}" fill="#3a1606" opacity="${f(.07 + rnd() * .08)}" transform="rotate(${f(rnd() * 180)} ${x} ${y})"/>`); }
      for(let i = 0; i < n * 2; i++){ const r = Math.sqrt(rnd()) * (R - 1.5), [x, y] = P(r, rnd() * TAU); tex.push(`<circle cx="${x}" cy="${y}" r="${f(.12 + rnd() * .18)}" fill="#2a1004" opacity="${f(.15 + rnd() * .15)}"/>`); }
      tex.push(`<circle cx="32" cy="32" r="${f(Ri + .9)}" fill="none" stroke="#3a1606" stroke-width="1" opacity=".12"/>`); }
  }
  if(tier === 'gold'){     // engraved grooves, copied from his old Silver plate: rings from r 6.7 to the edge, every 0.9, dark / light in turn (owner 20 Dec)
    for(let i = 0, r = 6.7; r <= R + .01; i++, r += .9) tex.push(`<circle cx="32" cy="32" r="${f(r)}" fill="none" stroke="${i % 2 ? '#fff6d0' : c.dk}" stroke-opacity="${i % 2 ? .3 : .2}" stroke-width=".4"/>`);
  }
  if(tier === 'silver'){   // spun-brushed: very fine rings + turning bow-tie highlight + soft blue reflection
    for(let r = 4.8; r < R - 1.4; r += .22) tex.push(`<circle cx="32" cy="32" r="${f(r)}" fill="none" stroke="${rnd() > .5 ? '#fff' : '#3b4656'}" stroke-opacity="${f(.05 + rnd() * .12)}" stroke-width=".11"/>`);
    D.push(`<linearGradient id="blue" x1="0" y1="1" x2="1" y2="0"><stop offset=".25" stop-color="${c.blue}" stop-opacity="0"/><stop offset=".47" stop-color="${c.blue}" stop-opacity=".5"/><stop offset=".62" stop-color="${c.blue}" stop-opacity="0"/></linearGradient>`);
    tex.push(`<circle cx="32" cy="32" r="${R}" fill="url(#blue)"/>`);
  }
  if(tier === 'platinum'){   // engraving (moved from Gold, owner 20 Dec)     // guilloché + two layers of engraved filigree on the face; a vine on the rim between the labels
    const n = top ? 40 : mid ? 32 : 22, rx = (Ri - 1) * .5, ry = (Ri - 1) * .2;
    tex.push(`<g opacity=".32">${Array.from({ length: n }, (_, i) => `<ellipse cx="${f(32 + rx * .55)}" cy="32" rx="${f(rx * .6)}" ry="${f(ry)}" fill="none" stroke="${c.dk}" stroke-width=".2" transform="rotate(${f(i * 360 / n)} 32 32)"/>`).join('')}</g>`);
    if(Ri > 9){ const rw = Ri - 3.2, amp = Ri > 15 ? 1.1 : .8, nw = top ? 16 : 12, pts = [];
      for(let i = 0; i <= 240; i++){ const a = i / 240 * TAU, r = rw + amp * Math.sin(a * nw); pts.push(P(r, a)); }
      const dv = 'M' + pts.map(q => q.join(' ')).join('L') + 'Z';
      tex.push(`<path d="${dv}" fill="none" stroke="${c.dk}" stroke-opacity=".62" stroke-width=".5"/><path d="${dv}" fill="none" stroke="${c.hi}" stroke-opacity=".85" stroke-width=".2" transform="translate(.14 .26)"/>`);
      for(let i = 0; i < nw * 2; i++){ const a = (i + .5) / (nw * 2) * TAU, out = i % 2 === 0, [x, y] = P(rw + (out ? amp + .35 : -amp - .35), a), sc = .55, rot = a * 180 / Math.PI + (out ? 0 : 180);
        const d = `M0 ${f(.9 * sc)}C${f(-1.1 * sc)} 0 ${f(-.4 * sc)} ${f(-1.3 * sc)} ${f(.5 * sc)} ${f(-.8 * sc)}C${f(1.1 * sc)} ${f(-.4 * sc)} ${f(.6 * sc)} ${f(.4 * sc)} 0 ${f(.1 * sc)}`;
        tex.push(`<path d="${d}" fill="none" stroke="${c.dk}" stroke-opacity=".58" stroke-width=".36" stroke-linecap="round" transform="translate(${x} ${y}) rotate(${f(rot)})"/>`); }
      const rr = 7.6; for(let i = 0; i < 12; i++){ const a = i / 12 * TAU; tex.push(`<path d="M${P(6.4, a)}Q${P(rr + 1.2, a + .14)} ${P(rr + 1.6, a + .26)}Q${P(rr + .4, a + .3)} ${P(6.4, a + .52)}" fill="none" stroke="${c.dk}" stroke-opacity=".5" stroke-width=".32"/>`); } }
    const rv = (R - 1.45 + Ri) / 2;
    for(const side of [1, -1]) for(let j = 0; j < (top ? 5 : mid ? 4 : 2); j++){ const a = side * (Math.PI / 2 + (j - (top ? 2 : mid ? 1.5 : .5)) * .2); if(Math.abs(Math.abs(a) - Math.PI / 2) < .09) continue;
      const [x, y] = P(rv, a), sc = (R - Ri) * .13, rot = a * 180 / Math.PI + (j % 2 ? 0 : 180), d = `M${-sc * 1.5} 0C${-sc} ${-sc * 1.2} ${sc} ${-sc * 1.2} ${sc} 0C${sc} ${sc * .7} ${-sc * .2} ${sc * .7} ${-sc * .2} ${sc * .1}`;
      band.push(`<path d="${d}" fill="none" stroke="${c.dk}" stroke-opacity=".62" stroke-width=".42" stroke-linecap="round" transform="translate(${x} ${y}) rotate(${f(rot)})"/>`); }
  }
  if(tier === 'platinum'){ for(let r = 7; r < Ri - 1.2; r += .5) tex.push(`<circle cx="32" cy="32" r="${f(r)}" fill="none" stroke="${rnd() > .5 ? '#fff' : '#012a26'}" stroke-opacity="${f(.03 + rnd() * .05)}" stroke-width=".1"/>`); }   // faint satin grain
  if(dia){                 // crystal extras over his diamond: caustic light, a faint refraction ghost of the facet star (no rainbow: owner 20 Dec)
    tex.push(`<g opacity=".3" transform="translate(.55 .4)">${Array.from({ length: 16 }, (_, i) => `<path d="M${P(Ri - 1.2, i / 16 * TAU)}L${P((Ri - 1.2) * .5, (i + .5) / 16 * TAU)}" stroke="#fff" stroke-width=".14"/>`).join('')}</g>`);
    tex.push(`<path class="rk-caustic" d="M${f(32 + Ri * .22)} ${f(32 + Ri * .52)}q${f(Ri * .3)} ${f(-Ri * .05)} ${f(Ri * .44)} ${f(-Ri * .36)}q${f(-Ri * .05)} ${f(Ri * .3)} ${f(-Ri * .44)} ${f(Ri * .36)}Z" fill="#fff" opacity=".6"/>`);
  }
  // turning anisotropic highlight (metals) + micro scratches + inner AO of the recess
  if(!dia) tex.push(`<g class="rk-aniso"><path d="${poly([[32, 32], P(R, -.6), P(R, -.18)])}" fill="#fff" opacity="${tier === 'bronze' ? .1 : .2}"/><path d="${poly([[32, 32], P(R, Math.PI - .6), P(R, Math.PI - .18)])}" fill="#fff" opacity="${tier === 'bronze' ? .06 : .12}"/></g>`);
  for(let i = 0; i < (top ? 22 : mid ? 15 : 9); i++){ const a = rnd() * TAU, r = 5 + rnd() * (R - 6), [x, y] = P(r, a), l = .7 + rnd() * 2.6, t = rnd() * TAU;
    scr.push(`<path d="M${x} ${y}l${f(Math.cos(t) * l)} ${f(Math.sin(t) * l)}" stroke="${rnd() > .45 ? '#fff' : '#000'}" stroke-opacity="${f(.1 + rnd() * .2)}" stroke-width=".09"/>`); }
  B.push(`<g class="L-face" clip-path="url(#disc)">${tex.join('')}${scr.join('')}<circle cx="32" cy="32" r="${Ri - 1}" fill="url(#ao)"/></g>`);

  // ---------- 5. his rim + groove, with extra bevels and a deeper recess ----------
  const g = [];
  g.push(`<circle cx="32" cy="32" r="${f(R - .45)}" fill="none" stroke="${dia ? 'url(#ice)' : 'url(#edge)'}" stroke-width="${dia ? .85 : 1.25}"/>`);          // polished chamfer (his)
  g.push(`<path d="${ring(R - .1, R - 1.1)}" fill-rule="evenodd" fill="url(#bv)" opacity=".55"/>`);                                                          // bevel light on top of it
  g.push(`<circle cx="32" cy="32" r="${f(R - 1.45)}" fill="none" stroke="${c.dk}" stroke-width=".42" opacity=".58"/>`);                                     // step (his)
  g.push(`<circle cx="32" cy="32.25" r="${f(R - 1.7)}" fill="none" stroke="#fff" stroke-width=".16" opacity=".55"/>`);                                     // second lip catch-light
  g.push(`<g mask="url(#band)">${band.join('')}</g>`);
  g.push(`<circle cx="32" cy="32.45" r="${f(Ri + .25)}" fill="none" stroke="${c.hi}" stroke-width="1.15"/>`);                                               // groove lip (his)
  g.push(`<circle cx="32" cy="32" r="${Ri}" fill="none" stroke="${c.dk}" stroke-width="1.15"/>`);                                                          // groove (his)
  g.push(`<circle cx="32" cy="31.75" r="${f(Ri - .55)}" fill="none" stroke="#000" stroke-width=".5" opacity=".28"/>`);                                     // groove shadow (new, depth)
  g.push(`<circle cx="32" cy="32" r="${Ri - 1}" fill="none" stroke="${dia ? 'url(#ice)' : 'url(#edge)'}" stroke-width=".65"/>`);                           // polished inner edge (his)
  // side dots (his, 3 and 9 o'clock) → machined rivets in recessed sockets
  for(const a of [Math.PI / 2, -Math.PI / 2]){ const [x, y] = P(Rd, a);
    g.push(dia ? `<g transform="translate(${x} ${y}) rotate(${a > 0 ? 0 : 180})"><path d="M-1.25 0h2.5" stroke="#154568" stroke-width=".84" stroke-linecap="round"/><path d="M-1.25 .5h2.5" stroke="#fff" stroke-width=".23"/></g>`
      : `<circle cx="${x}" cy="${y}" r="1" fill="${c.dk}" opacity=".85"/><circle cx="${x}" cy="${y}" r="1" fill="none" stroke="url(#bi)" stroke-width=".3"/><circle cx="${x}" cy="${f(y - .05)}" r=".62" fill="url(#hub)"/><circle cx="${f(x - .2)}" cy="${f(y - .26)}" r=".2" fill="#fff" opacity=".9"/>`); }
  // premium corner detailing: tiny engraved ticks on the diagonals of the rim (II and I)
  if(mid) for(const a of [.86, -.86, Math.PI - .86, Math.PI + .86]){ const rc = (R - 1.45 + Ri) / 2, r1 = rc - .7, r2 = rc + .7;
    g.push(`<path d="M${P(r1, a)}L${P(r2, a)}" stroke="${c.dk}" stroke-opacity=".55" stroke-width=".42" stroke-linecap="round"/><path d="M${P(r1, a)}L${P(r2, a)}" stroke="#fff" stroke-opacity=".5" stroke-width=".14" transform="translate(0 .32)"/>`); }
  B.push(`<g class="L-rim2">${g.join('')}</g>`);
  // ---------- 6. his lettering ----------
  B.push(`<g class="L-lbl">${letters(tier, lvl)}</g>`);

  // ---------- 7. floating hub (same radii as his) ----------
  const h = [];
  h.push(`<circle class="rk-hshadow" cx="32" cy="33.1" r="7" fill="url(#sh)"/>`);
  h.push(`<circle cx="32" cy="32" r="${dia ? 5.6 : 6.05}" fill="url(#hub)" stroke="${dia ? '#efffff' : c.dk}" stroke-width=".55"/>`);
  // tier motif engraved on the collar band (4.65 … 6.05)
  const motif = { bronze: [6, 'rivet'], silver: [12, 'slot'], gold: [8, 'star'], platinum: [24, 'tick'], diamond: [8, 'facet'] }[tier];
  for(let i = 0; i < motif[0]; i++){ const a = i / motif[0] * TAU + (tier === 'bronze' ? TAU / 12 : 0);
    if(motif[1] === 'rivet'){ const [x, y] = P(5.35, a); h.push(`<circle cx="${x}" cy="${y}" r=".32" fill="${c.dk}"/><circle cx="${f(x - .07)}" cy="${f(y - .08)}" r=".17" fill="${c.hi}"/>`); }
    if(motif[1] === 'slot') h.push(`<path d="M${P(4.95, a)}Q${P(5.4, a + .22)} ${P(5.8, a + .34)}" fill="none" stroke="${c.dk}" stroke-opacity=".6" stroke-width=".26" stroke-linecap="round"/>`);
    if(motif[1] === 'star') h.push(`<path d="${poly([P(4.85, a - .17), P(5.95, a), P(4.85, a + .17)])}" fill="${c.dk}" fill-opacity=".45"/><path d="M${P(4.9, a)}L${P(5.85, a)}" stroke="${c.hi}" stroke-width=".12"/>`);
    if(motif[1] === 'tick') h.push(`<path d="M${P(4.95, a)}L${P(5.8, a)}" stroke="${i % 2 ? c.dk : c.hi}" stroke-opacity=".6" stroke-width=".16"/>`);
    if(motif[1] === 'facet') h.push(`<path d="M${P(4.6, a)}L${P(5.5, a + TAU / 16)}" stroke="#fff" stroke-opacity=".75" stroke-width=".12"/>`);
  }
  h.push(`<circle cx="32" cy="32" r="${dia ? 4.35 : 4.65}" fill="${dia ? '#eafaff' : 'url(#edge)'}"/>`);
  h.push(`<circle cx="32" cy="32" r="${f((dia ? 4.35 : 4.65) - .1)}" fill="none" stroke="url(#bv)" stroke-width=".35"/>`);
  h.push(`<circle cx="32" cy="32" r="3.55" fill="${dia ? '#0c1932' : '#10121b'}" stroke="${dia ? '#35759b' : c.dk}" stroke-width="${dia ? .6 : .65}"/><circle cx="32" cy="32" r="3.2" fill="none" stroke="url(#bi)" stroke-width=".35"/>`);
  B.push(`<g class="L-emb"><g class="rk-float">${h.join('')}</g></g>`);

  // ---------- 8. light: specular, slow reflection, his sweep (level I), sparkles, rim light ----------
  const L = [`<circle cx="32" cy="32" r="${R}" fill="url(#sp)"/>`, `<g class="rk-reflect"><rect x="-10" y="-8" width="24" height="80" fill="url(#soft)" transform="skewX(-22)"/></g>`];
  if(top && !dia) L.push(`<g class="rk-sweep"><path d="M32 0H55L32 64H9Z" fill="url(#ray)" opacity=".5"/></g>`);
  if(dia){ // premium diamond shine (owner 20 Dec): soft glare + crisp streak, facets flashing as the light passes, a star glint, a spark around the rim
    L.push(`<g class="dg-glare"><path d="M32 0H62L32 64H2Z" fill="url(#dglare)"/></g><g class="dg-streak"><path d="M32 0H37.5L32 64H26.5Z" fill="url(#dstreak)"/><path d="M32 0H33.2L32 64H30.8Z" fill="#fff"/></g>`);
    const fl = [], nf = lvl === 'I' ? 14 : lvl === 'II' ? 11 : 8;
    for(let i = 0; i < nf; i++){ const a = rnd() * TAU, r = i % 3 === 2 ? Ri + 1 + rnd() * (R - Ri - 3) : 6.8 + rnd() * (Ri - 8.5), [x, y] = P(r, a), sz = (.55 + rnd() * .6) * (R / 26.5 * .5 + .55);
      const d = (Math.max(0, Math.min(1, (x - 4) / 56)) * 1.45 + .05).toFixed(2);
      fl.push(`<g transform="translate(${x} ${y}) scale(${f(sz * .62)})"><g class="dg-flash" style="animation-delay:${d}s"><circle r="3.2" fill="url(#dhalo)"/><use href="#st" transform="rotate(${f(rnd() * 30 - 15)})"/></g></g>`); }
    L.push(`<g>${fl.join('')}</g>`);
  }
  B.push(`<g class="L-light" clip-path="url(#disc)">${L.join('')}</g>`);
  B.push(`<circle class="rk-rimarc" cx="32" cy="32" r="${f(R - .3)}" fill="none" stroke="${dia ? c.glow : c.hi}" stroke-width="${dia ? .7 : .35}" stroke-opacity="${dia ? .9 : .6}" stroke-dasharray="${f(R * 1.9)} ${f(R * 4.4)}"/>`);
  if(dia){ const [sx, sy] = P(R - 1.2, -.78), k = f(R / 26.5 * .8 + .35);
    B.push(`<g transform="translate(${sx} ${sy}) scale(${k})"><g class="dg-star"><path d="M0-7Q.35-.35 7 0Q.35.35 0 7Q-.35.35-7 0Q-.35-.35 0-7Z" fill="#fff"/><path d="M0-3.6Q.2-.2 3.6 0Q.2.2 0 3.6Q-.2.2-3.6 0Q-.2-.2 0-3.6Z" fill="#fff" transform="rotate(45)" opacity=".8"/><circle r="1.5" fill="#dffcff"/></g></g>`);
    B.push(`<circle class="dg-spark" cx="32" cy="32" r="${f(R - .35)}" fill="none" stroke="#fff" stroke-width="${f(.6 + R / 60)}" stroke-linecap="round" stroke-dasharray="1.6 ${f(TAU * R)}"/>`); }
  if(dia) B.push(`<circle class="rk-rimlight" cx="32" cy="32" r="${f(R + .3)}" fill="none" stroke="${c.glow}" stroke-width="1.1" stroke-opacity=".3"/>`);
  const spots = [[-.6, .55], [2.3, .9], [.95, .42], [-2.4, .55], [-1.3, .92]], n = dia ? (top ? 5 : mid ? 4 : 3) : (top ? 2 : 1), SP = [];
  for(let i = 0; i < n; i++){ const [a, k] = spots[i], [x, y] = P(R * k, a); SP.push(`<g transform="translate(${x} ${y}) scale(${f((dia ? .2 : .15) * (R / 26.5 + .35))})"><use href="#st" class="rk-twinkle" style="animation-delay:${f(i * .8)}s"/></g>`); }
  B.push(`<g class="L-spark">${SP.join('')}</g>`);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${NAME[tier]} ${lvl}">${style(tier, lvl)}<defs>${D.join('')}</defs>${B.join('')}</svg>`;
  return scope(svg, PFX(tier, lvl));
}

// under 36 px: his small plate layout (bigger disc, no lettering or fine texture), new materials
function small(tier, lvl, o = {}){
  const c = PAL[tier], R = RS[lvl], Ri = R - 7.5, dia = tier === 'diamond';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${NAME[tier]} ${lvl}"><defs>
<linearGradient id="face" x2=".64" y2="1"><stop offset="0" stop-color="${c.base}"/><stop offset=".3" stop-color="${c.mid}"/><stop offset=".46" stop-color="${c.hi}"/><stop offset=".72" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.base}"/></linearGradient>
<linearGradient id="edge" x2=".64" y2="1"><stop offset="0" stop-color="${c.hi}"/><stop offset=".44" stop-color="${c.base}"/><stop offset=".52" stop-color="${c.hi}"/><stop offset=".9" stop-color="${c.base}"/><stop offset="1" stop-color="${c.hi}"/></linearGradient>
<linearGradient id="hub" x2=".64" y2="1"><stop offset="0" stop-color="${c.hub || c.dk}"/><stop offset=".5" stop-color="${c.base}"/><stop offset="1" stop-color="${c.hi}"/></linearGradient>
<clipPath id="d"><circle cx="32" cy="32" r="${R}"/></clipPath>${dia ? `<image id="gem" x="5.16" y="5.16" width="53.69" height="53.69" href="${o.gem}"/>` : ''}</defs>
<circle cx="32" cy="33.2" r="${R + .5}" fill="${dia ? '#245f86' : c.dk}"/>
${dia ? `<g clip-path="url(#d)"><circle cx="32" cy="32" r="${R}" fill="#0f3554"/><use href="#gem" transform="translate(32 32) scale(${f(R / 26.5)}) translate(-32 -32)"/></g>` : `<circle cx="32" cy="32" r="${R}" fill="url(#face)" stroke="${c.dk}" stroke-width="1.8"/>`}
<circle cx="32" cy="32" r="${R - .6}" fill="none" stroke="url(#edge)" stroke-width="1.4"/>
<circle cx="32" cy="32.6" r="${Ri + .3}" fill="none" stroke="${c.hi}" stroke-width="1.5"/><circle cx="32" cy="32" r="${Ri}" fill="none" stroke="${c.dk}" stroke-width="1.6"/>
<circle cx="32" cy="32" r="7" fill="url(#hub)" stroke="${c.dk}" stroke-width=".7"/><circle cx="32" cy="32" r="5.2" fill="url(#edge)"/><circle cx="32" cy="32" r="4" fill="#10121b"/>
<path d="M${f(32 - R * .55)} ${f(32 - R * .62)}A${R} ${R} 0 0 1 ${f(32 + R * .3)} ${f(32 - R * .9)}" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".55"/></svg>`;
  return scope(svg.replace(/\n/g, ''), PFX(tier, lvl, true));
}

// write (or --check) the 30 plate files; titan.svg in both folders is Petros's Atlas and is left as it is
const GEM_L = jpg('gem-480.jpg'), GEM_S = jpg('gem-200.jpg'), check = process.argv.includes('--check');
let bad = 0;
for(const tier of Object.keys(PAL)) for(const lvl of LV){
  for(const [dir, svg] of [['large', plate(tier, lvl, { gem: GEM_L })], ['small', small(tier, lvl, { gem: GEM_S })]]){
    const file = path.join(OUT, dir, `${tier}-${lvl}.svg`), body = svg + '\n';
    if(check){ if(!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== body){ bad++; console.log('differs:', path.relative(OUT, file)); } }
    else fs.writeFileSync(file, body);
  } }
if(check && bad) process.exit(1);
console.log(check ? 'rank plates: all 30 match the generator' : 'rank plates: 30 files written');
