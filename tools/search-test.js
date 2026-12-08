#!/usr/bin/env node
// Shared search engine (js/search.js): Greeklish + accents + plurals work for food names AND brands, and Search.filter() is the one filter every plain search bar uses.
// Runs offline in Node. Run:  node tools/search-test.js      Exit code 1 = a rule broke.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
let fails = 0, passes = 0;
const check = (c, m) => { if (c) { passes++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } };
const foods = [
  { id: 'a', name: 'Κοτόπουλο στήθος', brand: 'Γιώτης', cat: 'meat' },
  { id: 'b', name: 'Corn Flakes', brand: "Kellogg's", cat: 'cereal' },
  { id: 'c', name: 'Γιαούρτι 2%', brand: 'ΔΕΛΤΑ', cat: 'dairy' },
  { id: 'd', name: 'Peanut Butter', brand: 'Skippy', cat: 'spread' },
  { id: 'e', name: 'Rice', brand: 'Uncle Bens', cat: 'grain' },
];
const c = { console, window: {}, lang: 'en', foods, meals: [], dayLog: {}, GEN: [], GENBY: {}, settings: {}, document: { addEventListener() {}, querySelectorAll: () => [] },
  L: x => x.name, foodName: x => x.name, subOf: () => null, popBonus: () => 0, toMin: () => null, fetchT: () => Promise.reject(new Error('offline')), t: k => k };
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(root, 'js/core.js'), 'utf8').match(/function norm\(s\)\{[^\n]*\}/)[0] + '\n' + fs.readFileSync(path.join(root, 'js/search.js'), 'utf8') + '\n;this.__S = Search;', c);
const S = c.__S, ids = (q, l = foods) => S.filter(l, q, f => [f.name, f.brand]).map(f => f.id).join('');
check(typeof S.filter === 'function' && typeof S.fold === 'function', 'Search.filter and Search.fold exist');
if (typeof S.filter === 'function') {
  check(ids('kotopoulo') === 'a', 'Greeklish food name: "kotopoulo" finds Κοτόπουλο');
  check(ids('kotopoylo') === 'a', 'Greeklish spelled another way: "kotopoylo"');
  check(ids('giotis') === 'a' && ids('yiotis') === 'a', 'Greek brand typed in Greeklish: "giotis" / "yiotis" find Γιώτης');
  check(ids('γιωτης') === 'a', 'Greek brand with an accent/spelling difference');
  check(ids('δελτα') === 'c' && ids('delta') === 'c', 'Greek brand ΔΕΛΤΑ in capitals, and as "delta"');
  check(ids('κελογκς') === 'b' && ids('kelloggs') === 'b', "Latin brand Kellogg's typed in Greek letters, and without the apostrophe");
  check(ids('peanut butters') === 'd' && ids('skipy') === 'd', 'plurals and a typo in a brand');
  check(ids('giaourti') === 'c', 'Greeklish yogurt');
  check(ids('') === 'abcde', 'empty search keeps everything, in the same order');
  check(ids('zzzz') === '', 'no match = nothing');
  check(ids('rice') === 'e', 'plain English still exact');
}
console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed'); process.exit(fails ? 1 : 0);
