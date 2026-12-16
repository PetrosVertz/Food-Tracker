// The Greek naming test (separate from the numbers test in credibility.py). Usage: node tools/foods/greek-test.js
// Every Greek name written by greek-names.js must pass ALL of these, or the run fails and nothing should ship:
//  1 Greek letters only (plus digits, space , - % ( ) /) · 2 no Latin letters left over · 3 differs from the English name
//  4 same number of comma parts as the English name · 5 every word of 2+ syllables carries its accent (monotonic spelling)
//  6 no two foods share a Greek name (search hides repeats) · 7 every word comes from the checked dictionary
const fs = require('node:fs'), path = require('node:path');
const dir = __dirname;
const dict = fs.readFileSync(path.join(dir, 'greek-dict.tsv'), 'utf8').split('\n').filter(Boolean).map(l => l.split('\t'));
const known = new Set(['και', 'ή', 'με', 'χωρίς', 'σε']);
dict.forEach(([, g]) => g.toLowerCase().split(/\s+/).forEach(w => known.add(w)));
fs.readFileSync(path.join(dir, 'greek-parts.tsv'), 'utf8').split('\n').filter(Boolean).forEach(l => l.split('\t')[1].toLowerCase().split(/\s+/).forEach(w => known.add(w)));
const rows = fs.readFileSync(path.join(dir, 'sr-more-selection.tsv'), 'utf8').split('\n').slice(1).filter(Boolean).map(l => l.split('\t'));
const syllables = w => (w.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[αεοω][υι]|ου|υι/g, 'V').match(/[αεηιουωV]/g) || []).length;
const ONE = new Set(['για', 'μια', 'ως']);   // one-syllable words that are spelt with two vowels
const hasAccent = w => ONE.has(w) || /[άέήίόύώΐΰ]/.test(w);
let ok = 0, fail = 0; const seen = new Map();
for(const r of rows){
  const [fdc, , , , en, el0] = r; if(!el0) continue;
  const el = el0.replace(/(?<![A-Za-z])(D|C|E|K|T-bone)(?![A-Za-z])/g, '');   // the vitamin letter D and the cut T-bone are written in Latin letters in Greek too; nothing else may be
  const why = [];
  if(!/^[Α-ΩΆ-Ώα-ωά-ώΐΰϊϋ0-9 ,.\-%()\/]+$/.test(el)) why.push('characters other than Greek');
  if(/[A-Za-z]/.test(el)) why.push('Latin letters left over');
  if(el.toLowerCase() === en.toLowerCase()) why.push('same as English');
  if(el.split(',').length !== en.split(',').length) why.push('different number of parts');
  el.toLowerCase().split(/[\s,]+/).filter(Boolean).forEach(w => { if(syllables(w) >= 2 && !hasAccent(w)) why.push('missing accent: ' + w); if(!/^[0-9.%\/]+$/.test(w) && !known.has(w)) why.push('word not in dictionary: ' + w); });
  const k = el.toLowerCase(); if(seen.has(k)) why.push('same Greek name as ' + seen.get(k)); else seen.set(k, fdc);
  if(why.length){ fail++; console.log('FAIL ' + fdc + ' ' + en + ' => ' + el + ' :: ' + [...new Set(why)].join('; ')); } else ok++;
}
console.log(ok + ' Greek names passed, ' + fail + ' failed');
if(fail) { console.log('exit 1'); process.exit(1); } else console.log('All checks passed');
