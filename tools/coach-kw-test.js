#!/usr/bin/env node
// Coach chat keywords (owner spec, 1 Dec 2026): the list (44 terms, 5 colours, EN + GR) and the matcher. Run: node tools/coach-kw-test.js
const path = require('path');
const { COACH_KW, CoachKw } = require(path.join(__dirname, '../js/data/coach-kw.js'));
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const ids = (s, n) => CoachKw.find(s, n).map(h => h.id);
const words = (s, n) => CoachKw.find(s, n).map(h => s.slice(h.start, h.end));

const cats = {}; COACH_KW.forEach(k => { cats[k.cat] = (cats[k.cat] || 0) + 1; });
ok(COACH_KW.length === 44, `44 keywords (${COACH_KW.length})`);
ok(JSON.stringify(cats) === JSON.stringify({ nut: 10, sci: 10, rec: 8, pos: 8, warn: 8 }), `5 colour groups: 10 / 10 / 8 / 8 / 8 (${JSON.stringify(cats)})`);
ok(new Set(COACH_KW.map(k => k.id)).size === 44 && COACH_KW.every(k => /^[a-z0-9]{2,12}$/.test(k.id) && k.en && k.el), 'every keyword has a unique short id, English and Greek');

ok(ids('Keep protein up while in a calorie deficit.').join() === 'protein,deficit', 'finds terms, in reading order');
ok(ids('protein, protein and more protein').length === 1, 'only the first time a term appears is coloured');
ok(ids('protein carbs fats fibre TDEE BMR RIR RPE').length === 4, 'at most 4 per reply');
ok(ids('protein carbs fats fibre TDEE', 2).length === 2, 'the limit can be set');
ok(ids('An excessive deficit and low protein risk muscle loss.').join() === 'xdeficit,lowprot,mloss', 'the longer term wins (excessive deficit, not just deficit; low protein, not protein)');
ok(ids('A rep PR and a volume PR, then a new PR.').join() === 'reppr,volpr,pr', 'rep PR / volume PR / PR are told apart');
ok(ids('Rep PR first.').join() === 'reppr', 'a capital at the start of a sentence still matches (Rep PR)');
ok(ids('I approached the press with a prize').length === 0, 'PR only in capitals, never inside a word');
ok(ids('Your PRs look great').join() === 'pr', 'plural acronyms (PRs)');
ok(ids('Hydration and hydrations; DOMS hurt').join() === 'hydra,doms', 'English plural endings and acronyms');
ok(ids('Deloads are useful').join() === 'deload', 'plural English word (deloads)');
ok(words('Η πρωτεΐνης σου είναι χαμηλή, το θερμιδικό έλλειμμα μεγάλο.').join('|') === 'πρωτεΐνης|θερμιδικό έλλειμμα', 'Greek with other endings (πρωτεΐνης) and accents');
ok(ids('Η ΚΟΠΩΣΗ ανεβαίνει').join() === 'fatigue', 'Greek in capitals (no accents)');
ok(ids('Το σερί σου και η συνέπεια').join() === 'streak,consist', 'Greek positive terms');
ok(ids('Η χαμηλή πρωτεΐνη φέρνει απώλεια μυών').join() === 'lowprot,mloss', 'Greek warnings beat the shorter neutral term');
ok(ids('').length === 0 && ids(null).length === 0, 'empty text: nothing');
ok(CoachKw.label('deficit', 'el') === 'θερμιδικό έλλειμμα' && CoachKw.label('deficit', 'en') === 'calorie deficit' && CoachKw.byId('nope') === null, 'labels by language');
const s = 'Fatigue builds; sleep quality matters.', h = CoachKw.find(s);
ok(h.length === 2 && s.slice(h[0].start, h[0].end) === 'Fatigue' && s.slice(h[1].start, h[1].end) === 'sleep quality', 'positions point at the original text');

console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
process.exit(fails ? 1 : 0);
