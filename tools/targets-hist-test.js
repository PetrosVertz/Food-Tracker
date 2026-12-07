#!/usr/bin/env node
// Calorie targets keep their history: changing the goal (e.g. Recomp → Cut) only changes days from that day on; older days keep the targets they had.
// Runs offline in Node. Run:  node tools/targets-hist-test.js      Exit code 1 = a rule broke.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
let fails = 0, passes = 0;
const check = (c, m) => { if (c) { passes++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } };

let NOW = '2026-12-07';
const c = { console, window: {}, Store: { load: (k, d) => d, save() { return true; }, onChange() {} }, document: { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] }, todayKey: () => NOW, days: {}, planFor: d => ({ type: d.endsWith('1') ? 'gym' : 'rest' }), targets: null };
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(root, 'js/today.js'), 'utf8') + '\n;this.__T = { targetFor, targetsStamp, targetsOn };', c);
const T = c.__T;
const recomp = { goal: 'recomp', bw: 80, gym: { k: 2600, p: 160, c: 300, f: 70 }, rest: { k: 2400, p: 160, c: 250, f: 70 } };
const cut = { goal: 'cut', bw: 80, gym: { k: 2200, p: 170, c: 220, f: 60 }, rest: { k: 2000, p: 170, c: 180, f: 60 } };

check(typeof T.targetsStamp === 'function' && typeof T.targetsOn === 'function', 'helpers exist');
if (typeof T.targetsStamp === 'function') {
  c.targets = recomp;
  check(T.targetFor('2026-12-01').k === 2600, 'before any change: gym day uses the targets');
  // change Recomp → Cut today (7 Dec)
  c.targets = T.targetsStamp(recomp, { ...cut });
  check(T.targetFor('2026-12-01').k === 2600 && T.targetFor('2026-12-02').k === 2400, 'old days keep the old (recomp) targets');
  check(T.targetFor('2026-12-07').k === 2000 || T.targetFor('2026-12-07').k === 2200, 'today uses the new (cut) targets');
  check(T.targetFor('2026-12-11').k === 2200 && T.targetFor('2026-12-12').k === 2000, 'future days use the new targets');
  // second change on the same day keeps the very first old values for the past
  const mid = { ...cut, gym: { ...cut.gym, k: 2100 } };
  c.targets = T.targetsStamp(c.targets, mid);
  check(T.targetFor('2026-12-01').k === 2600, 'same-day re-edit does not overwrite the old history');
  // a later change adds a second step
  NOW = '2026-12-20';
  const bulk = { ...recomp, goal: 'bulk', gym: { ...recomp.gym, k: 3000 } };
  c.targets = T.targetsStamp(c.targets, bulk);
  check(T.targetFor('2026-12-11').k === 2100, 'middle period keeps the cut targets');
  check(T.targetFor('2026-12-01').k === 2600, 'oldest period still keeps recomp');
  check(T.targetFor('2026-12-21').k === 3000, 'after the second change: new targets');
  // saving the same numbers again adds no history
  const n = c.targets.hist.length; c.targets = T.targetsStamp(c.targets, { ...c.targets });
  check(c.targets.hist.length === n, 'saving unchanged numbers adds no history step');
  // first ever save, and old data without history
  check(T.targetsStamp(null, { ...cut }).hist === undefined, 'first save: no history');
  c.targets = recomp; check(T.targetFor('2026-01-01').k === 2400 || T.targetFor('2026-01-01').k === 2600, 'old data without history still works');
}
console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed'); process.exit(fails ? 1 : 0);
