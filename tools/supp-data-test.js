#!/usr/bin/env node
// Supplements catalogue (js/data/supplements.js, owner 17 Dec #3): ids unique and stable, doses / units / times valid, needs well formed,
// every older quick-pick id still there (saved supplements keep their qid), every need has its words in strings.js. Run: node tools/supp-data-test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.resolve(__dirname, '..');
const ctx = {}; vm.createContext(ctx);
['js/data/foods.js', 'js/data/supplements.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8') + '\nthis.SLOTS = typeof SLOTS !== "undefined" ? SLOTS : null; this.SUNITS = typeof SUNITS !== "undefined" ? SUNITS : null; this.SUPP_CATS = typeof SUPP_CATS !== "undefined" ? SUPP_CATS : null; this.SUPP_KINDS = typeof SUPP_KINDS !== "undefined" ? SUPP_KINDS : null; this.SUPP_DATA = typeof SUPP_DATA !== "undefined" ? SUPP_DATA : null;', ctx));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if(!c) fails++; };
const D = ctx.SUPP_DATA, ids = D.map(r => r[0]);
ok(D.length >= 100, `catalogue has ${D.length} supplements (100 or more)`);
ok(new Set(ids).size === ids.length, 'ids are unique');
['creatine', 'whey', 'magnesium', 'melatonin', 'vitd', 'omega3', 'zinc', 'multi', 'caffeine', 'electrolytes', 'vitc', 'ashwa'].forEach(id => ok(ids.includes(id), `older quick pick "${id}" still there`));
const W = ['meal', 'carbs', 'fat', 'empty', 'water'];
D.forEach(([id, en, el, dose, unit, times, top, need]) => {
  const bad = [];
  if(!en || !el) bad.push('name'); if(!(dose > 0)) bad.push('dose'); if(!ctx.SUNITS.includes(unit)) bad.push('unit ' + unit);
  if(!Array.isArray(times) || !times.length || times.some(x => !ctx.SLOTS.includes(x))) bad.push('times');
  if(top !== 0 && top !== 1) bad.push('top'); if(!need || typeof need !== 'object') bad.push('need');
  else { if(need.water !== undefined && !(need.water > 0 && need.water <= 1000)) bad.push('water'); if(need.with !== undefined && !W.includes(need.with)) bad.push('with');
    if(need.carbs !== undefined && !(need.carbs > 0 && need.carbs <= 100)) bad.push('carbs'); if(need.protein !== undefined && !(need.protein > 0 && need.protein <= 60)) bad.push('protein');
    if(need.apart && need.apart.some(a => !ids.includes(a) || a === id)) bad.push('apart');
    if(!['pre', 'during', 'post', 'any'].includes(need.wo)) bad.push('wo');
    if(!ctx.SUPP_KINDS.includes(need.kind) || (need.wo !== 'any' && need.kind !== need.wo) || (need.wo === 'any' && ['pre', 'during', 'post'].includes(need.kind))) bad.push('kind');
    if(!ctx.SUPP_CATS.includes(need.cat)) bad.push('cat'); if(!(need.step > 0 && need.step <= dose * 2 + 1)) bad.push('step');
    if(!Array.isArray(need.tip) || need.tip.length !== 2 || need.tip.some(x => typeof x !== 'string' || x.length < 20 || x.length > 330)) bad.push('tip (English + Greek, 20 to 330 letters)');
    if(![1, 2, 3].includes(need.ev)) bad.push('ev (evidence 1 to 3)');
    if(!Array.isArray(need.does) || need.does.length !== 2 || need.does.some(x => typeof x !== 'string' || x.length < 10 || x.length > 140)) bad.push('does (English + Greek, 10 to 140 letters)'); }
  ok(!bad.length, `${id}: ${bad.length ? 'bad ' + bad.join(', ') : 'valid'}`); });
ok(D.filter(r => r[6]).length >= 8 && D.filter(r => r[6]).length <= 16, 'between 8 and 16 quick picks are shown first');
ctx.SUPP_CATS.forEach(c => ok(D.some(r => r[7].cat === c), `category "${c}" has supplements`));
ctx.SUPP_KINDS.forEach(k => ok(D.some(r => r[7].kind === k), `type "${k}" has supplements`));
const str = fs.readFileSync(path.join(root, 'js/data/strings.js'), 'utf8');
['snWater', 'snCarbs', 'snCarbsP', 'snMeal', 'snFat', 'snEmpty', 'snGlass', 'snApart', 'snLate'].forEach(k => ok(new RegExp('\\b' + k + ':\\s*\\[').test(str), `words for "${k}" in strings.js`));
console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
