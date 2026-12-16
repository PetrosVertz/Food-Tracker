// Greek names for the built-in USDA foods, from the checked dictionary tools/foods/greek-dict.tsv. Usage: node tools/foods/greek-names.js
// A name is translated only when EVERY comma-separated part is an exact dictionary entry, or entries joined by and / or / with / without / in.
// Anything else keeps an empty Greek column (the app then shows the English name). Run tools/foods/greek-test.js on the result.
const fs = require('node:fs'), path = require('node:path');
const dir = __dirname;
const dict = new Map(fs.readFileSync(path.join(dir, 'greek-dict.tsv'), 'utf8').split('\n').filter(Boolean).map(l => l.split('\t')).map(([e, g]) => [e.toLowerCase(), g]));
const parts = new Map(fs.readFileSync(path.join(dir, 'greek-parts.tsv'), 'utf8').split('\n').filter(Boolean).map(l => l.split('\t')).map(([e, g]) => [e.toLowerCase(), g]));   // whole parts checked one by one
const GLUE = new Set(['and', 'or', 'with', 'without', 'in']);
const MEAT = new Set(['beef', 'pork', 'lamb', 'veal', 'turkey', 'chicken']);
const phrases = [...dict.keys()].filter(k => k.includes(' ')).sort((a, b) => b.split(' ').length - a.split(' ').length);
const isNoun = g => /^[Α-ΩΆ-Ώ]/.test(g);
const isPost = (key, g) => key === 'lean' || /^(με|χωρίς|μόνο|μη) /.test(g);   // these follow the noun in Greek just as in English
// fixed number patterns (exact, no guessing)
const NUM = [[/^(\d+(?:\.\d+)?)% lean(?: meat)? \/ (\d+(?:\.\d+)?)% fat$/, (a, b) => a + '% άπαχο κρέας / ' + b + '% λίπος'], [/^(\d+(?:\.\d+)?)% milkfat$/, a => a + '% λιπαρά γάλακτος'],
  [/^(\d+(?:\.\d+)?)% fat$/, a => a + '% λιπαρά'], [/^(\d+(?:\.\d+)?)% protein$/, a => a + '% πρωτεΐνη'], [/^(\d+(?:\.\d+)?)% lean$/, a => a + '% άπαχο'], [/^(\d+(?:\.\d+)?)% fat free$/, a => a + '% χωρίς λιπαρά']];
function part(seg, first, head){
  for(const [re, f] of NUM){ const m = seg.toLowerCase().trim().match(re); if(m){ const t = f(...m.slice(1)); return first ? t[0].toUpperCase() + t.slice(1) : t; } }
  const whole = parts.get(seg.toLowerCase().trim()); if(whole) return first ? whole[0].toUpperCase() + whole.slice(1) : whole;
  let s = ' ' + seg.toLowerCase().trim() + ' ', out = [], guard = 0;
  while(s.trim() && guard++ < 12){
    let hit = phrases.find(p => s.startsWith(' ' + p + ' '));
    if(!hit){ const w = s.trim().split(' ')[0]; if(dict.has(w) || GLUE.has(w)) hit = w; }
    if(!hit) return null;
    if(hit === 'ground' && !MEAT.has(head)) return null;
    out.push(GLUE.has(hit) ? { glue: hit } : { key: hit, g: dict.get(hit) });
    s = s.slice(hit.length + 1);
  }
  for(let i = out.length - 3; i >= 0; i--) if(out[i].g && out[i + 1].glue && out[i + 2].g && out[i].g === out[i + 2].g) out.splice(i + 1, 2);   // "nonfat or fat free": both mean the same, say it once
  const items = out.filter(x => x.g); if(!items.length || items.length > 3) return null;
  if(out[0].glue && !['with', 'without'].includes(out[0].glue)) return null;
  if(out[out.length - 1].glue) return null;
  for(let i = 1; i < out.length; i++){   // two items side by side keep English order only when the second is a Greek after-word (lean only, with salt)
    const p = out[i - 1], c = out[i]; if(p.glue || c.glue) continue;
    if(!(isNoun(p.g) && isPost(c.key, c.g))) return null; }
  const txt = out.map((x, i) => x.g ? (i === 0 && first ? x.g : x.g[0].toLowerCase() + x.g.slice(1)) : { and: 'και', or: 'ή', with: 'με', without: 'χωρίς', in: 'σε' }[x.glue]).join(' ');
  return first ? txt[0].toUpperCase() + txt.slice(1) : txt;
}
function greek(en){
  if(/[()]/.test(en)) return '';
  const segs = en.split(',').map(x => x.trim()); if(segs.length > 5) return '';
  const head = segs[0].toLowerCase().split(' ')[0], res = [];
  for(let i = 0; i < segs.length; i++){ const g = part(segs[i], i === 0, head); if(!g) return ''; res.push(g); }
  return res.join(', ');
}
if(require.main === module){
  const f = path.join(dir, 'sr-more-selection.tsv'), lines = fs.readFileSync(f, 'utf8').split('\n');
  let n = 0, tot = 0; const seen = new Set();
  const out = lines.map((l, i) => { if(!i || !l) return l; const a = l.split('\t'); let g = greek(a[4]); if(g && seen.has(g.toLowerCase())) g = ''; if(g) seen.add(g.toLowerCase()); a[5] = g; tot++; if(g) n++; return a.join('\t'); });
  fs.writeFileSync(f, out.join('\n'));
  console.log(n + ' of ' + tot + ' names have a Greek name; the rest keep their English name');
}
module.exports = { greek, part };
