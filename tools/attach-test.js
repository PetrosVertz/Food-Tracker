#!/usr/bin/env node
// Attachment table checks (pure, no browser): every cable exercise has a reviewed entry, every split is valid and only a small shift,
// the default attachment keeps the exercise's own numbers, and the research pool document lists every exercise.   Run: node tools/attach-test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const ctx = { console, Math, JSON, Object, Array, Number, String, Set }; vm.createContext(ctx);
vm.runInContext(read('js/data/gym.js').replace(/^const /gm, 'var ') + '\n;this.G = { LIB_RAW, HEADS, ATTACH_KEYS, ATT_EX, ATT_BOTH, ATT_EST };', ctx);
const { LIB_RAW, HEADS, ATTACH_KEYS, ATT_EX, ATT_BOTH, ATT_EST } = ctx.G;
const parse = s => Object.fromEntries(s.trim().split(/\s+/).map(p => { const [k, v] = p.split(':'); return [k, +v]; }));
const cable = LIB_RAW.filter(r => r[3] === 'c').map(r => r[0]), ids = Object.keys(ATT_EX), mu = id => parse(LIB_RAW.find(r => r[0] === id)[5]);

ok(ATTACH_KEYS.length === 15 && new Set(ATTACH_KEYS).size === 15 && ATTACH_KEYS[0] === 'none', '15 attachment tiles, unique keys, No Attachment first');
ok(cable.length === 53 && cable.every(i => ATT_EX[i]), 'every cable exercise (' + cable.length + ') has an entry' + cable.filter(i => !ATT_EX[i]).map(i => ' missing ' + i).join(''));
ok(ids.every(i => cable.includes(i)), 'no entry for a non-cable or unknown exercise' + ids.filter(i => !cable.includes(i)).map(i => ' ' + i).join(''));
ok(ATT_BOTH.every(i => ATT_EX[i] && LIB_RAW.some(r => r[0] === i)), 'both-icon exercises are real cable exercises');
const bad = [];
for(const [id, [d, fits, sh, ev]] of Object.entries(ATT_EX)){
  const f = fits.split(' '), base = mu(id);
  if(!ATTACH_KEYS.includes(d) || f[0] !== d) bad.push(id + ': default must be a known key and listed first in fits');
  if(!f.every(k => ATTACH_KEYS.includes(k)) || new Set(f).size !== f.length) bad.push(id + ': unknown or repeated key in fits');
  if(!['S', 'M', 'E', 'N'].includes(ev)) bad.push(id + ': evidence must be S, M, E or N');
  if(ev === 'N' && Object.keys(sh).length) bad.push(id + ': evidence N cannot carry shifts');
  if(ev !== 'N' && !Object.keys(sh).length) bad.push(id + ': a shift evidence code needs at least one shift');
  for(const [k, s] of Object.entries(sh)){ const p = parse(s), sum = Object.values(p).reduce((a, b) => a + b, 0);
    if(k === d || !f.includes(k)) bad.push(id + '.' + k + ': a shift must be for a fitting, non-default attachment');
    if(sum !== 100) bad.push(id + '.' + k + ': split sums to ' + sum);
    if(!Object.keys(p).every(h => HEADS[h] && h !== 'cardio')) bad.push(id + '.' + k + ': unknown muscle head');
    const heads = new Set([...Object.keys(p), ...Object.keys(base)]), moved = [...heads].reduce((a, h) => a + Math.abs((p[h] || 0) - (base[h] || 0)), 0) / 2;
    if(moved === 0) bad.push(id + '.' + k + ': identical to the default, drop it');
    if(moved > 22) bad.push(id + '.' + k + ': shifts ' + moved + ' points, more than a small shift');
    const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0][0];
    if(top(p) !== top(base) && !(id === 'seated_row' && top(p) === 'upper_back')) bad.push(id + '.' + k + ': main muscle changed (' + top(base) + ' -> ' + top(p) + ')');
  }
}
for(const e of ATT_EST){ const [id, k] = e.split('.'); if(!ATT_EX[id] || !ATT_EX[id][2][k]) bad.push(e + ': listed as an estimate but has no shift'); }
for(const [id, [d, , sh, ev]] of Object.entries(ATT_EX)) if(ev === 'E' && Object.keys(sh).some(k => !ATT_EST.has(id + '.' + k))) bad.push(id + ': evidence E, so every shift must be listed in ATT_EST');
ok(!bad.length, 'every entry is well formed: default first, known keys, splits sum to 100, real heads, small shifts, main muscle kept' + bad.map(b => '\n     ' + b).join(''));
ok(ATT_EX.seated_row[2].wide && parse(ATT_EX.seated_row[2].wide).upper_back > mu('seated_row').upper_back && parse(ATT_EX.seated_row[2].wide).lats < mu('seated_row').lats,
  'seated row: the Wide Row Bar moves work from the lats to the upper back (Padovan 2025)');
ok(Math.abs(parse(ATT_EX.lat_pulldown[2].wide).lats - mu('lat_pulldown').lats) <= 2, 'lat pulldown: a wide bar barely changes lat work (grip width studies)');
ok(parse(ATT_EX.cable_curl[2].rope).forearms > mu('cable_curl').forearms, 'cable curl: the rope (hammer grip) moves work to the forearm flexors');
// the attachment dial shows up / down arrows on every tile (owner, Dec 2026): only these few, with one muscle and no grip change, have nothing to move
const flat = Object.entries(ATT_EX).flatMap(([id, [d, fits, sh]]) => fits.split(' ').filter(k => k !== d && !sh[k]).map(k => id + '.' + k)).sort().join(' ');
ok(flat === 'cable_abduction.single cable_adduction.single cable_wrist_curl.ez cable_wrist_curl.single cross_body_ext.ankle', `every fitting tile has a shift, apart from one-muscle exercises (${flat})`);
const doc = read('docs/attachments-research.md'); ok(cable.every(i => doc.includes('`' + i + '`')), 'the research pool document lists every cable exercise');
console.log(fails ? fails + ' check(s) failed' : 'All checks passed'); process.exit(fails ? 1 : 0);
