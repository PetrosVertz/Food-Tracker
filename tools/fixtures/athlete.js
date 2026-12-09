// One shared pretend athlete for the tests (item 24). New tests should start from this instead of building their own user.
// Older edge-case tests keep their own small data on purpose (one empty day, one odd backup…); only realistic "whole user" tests belong here.
//
//   const { athlete, SAVED, seedInPage } = require('./fixtures/athlete');
//   const a = athlete();            // plain saved data, dated around today (or athlete('2026-12-09'))
//   a.sessions, a.dayLog, a.targets…  // the same names the app's Store uses
//   await page.evaluate(seedInPage, athlete())   // in a Playwright test, after the app has loaded: saves it all through Store
//
// Who they are: a man, 180 cm, cutting from 82 kg, allergic to peanuts; three weeks of Push / Pull / Legs every second day,
// a food diary for today and yesterday, Mon / Wed / Fri plan, a fridge, a saved meal and food, creatine, and one orange mark on the rear delt.
const DAY = 864e5;
const dk = d => d.toLocaleDateString('en-CA');
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return dk(x); };

// the saved-data names this athlete fills (Store names, not storage keys)
const SAVED = ['dayLog', 'sessions', 'targets', 'weights', 'gymPlan', 'tpls', 'fridge', 'groc', 'meals', 'foods', 'supps', 'suppLog', 'profile'];

function athlete(today, now) {
  const TODAY = today || dk(new Date()), NOW = now || Date.now();
  const ses = (back, name, ex) => ({ id: 's' + back, date: addDays(TODAY, -back), start: addDays(TODAY, -back) + 'T18:00:00', mins: 60, name, type: name.toLowerCase(), exercises: ex.map(([exId, w, r]) => ({ exId, sets: [{ w, r, done: true }, { w, r, done: true }, { w, r: r - 1, done: true }] })) });
  const sessions = [];
  for (let k = 20; k >= 1; k -= 2) sessions.push(ses(k, ['Push', 'Pull', 'Legs'][k % 3], k % 3 === 0 ? [['bench', 80, 8], ['ohp', 50, 8], ['lateral_raise', 10, 15]] : k % 3 === 1 ? [['lat_pulldown', 60, 10], ['row', 70, 8], ['rear_delt_fly', 12, 15]] : [['squat', 110, 6], ['rdl', 100, 8]]));
  const e = (id, name, kcal, p, c, f, time) => ({ id, kind: 'food', name, kcal, p, c, f, amt: 100, unit: 'g', time });
  const dayLog = { [TODAY]: [e('a', 'Oats', 380, 13, 60, 7, '08:00'), e('b', 'Chicken breast', 330, 62, 0, 7, '13:00'), e('c', 'Peanut butter', 590, 25, 20, 50, '16:00')], [addDays(TODAY, -1)]: [e('d', 'Pasta', 700, 25, 130, 8, '20:00')] };
  const weights = {}; for (let k = 21; k >= 0; k -= 3) weights[addDays(TODAY, -k)] = 82 - (21 - k) * 0.05;
  return {
    today: TODAY,
    profile: { sex: 'm', height: 180, foodPrefs: { allergies: ['peanuts'] } },
    weights,
    targets: { goal: 'cut', gym: { k: 2400, p: 180, c: 250, f: 70 }, rest: { k: 2100, p: 180, c: 180, f: 70 } },
    dayLog, days: {},
    gymPlan: { 1: { tpl: 't1' }, 3: { tpl: 't2' }, 5: { tpl: 't3' }, 0: { tpl: 'rest' } },
    sessions,
    tpls: [{ id: 't1', name: 'Push A', type: 'push', exercises: [{ exId: 'bench', sets: 3, reps: '6-8' }] }, { id: 't2', name: 'Pull A', type: 'pull', exercises: [{ exId: 'row', sets: 3, reps: '8-10' }] }, { id: 't3', name: 'Legs A', type: 'legs', exercises: [{ exId: 'squat', sets: 3, reps: '5-8' }] }],
    fridge: [{ id: 'f1', name: 'Eggs' }, { id: 'f2', name: 'Greek yogurt' }, { id: 'f3', name: 'Rice' }], groc: [],
    meals: [{ id: 'm1', name: 'Post-workout shake' }],
    foods: [{ id: 'x', name: 'Protein bar', kcal: 380, p: 30, c: 35, f: 12 }],
    supps: [{ id: 'cr', name: 'Creatine', dose: '5 g' }], suppLog: { [TODAY]: { cr: true } },
    // the Gym Coach's muscle problem mark (saved as muscleFlags; the app keeps it in injFlags while running)
    injFlags: [{ id: 'fl', group: 'shoulders', head: 'delt_rear', level: 'orange', days: 5, at: NOW - DAY }],
  };
}

// runs INSIDE the page (Playwright page.evaluate): saves the athlete through the app's own Store, then the caller reloads
function seedInPage(a) {
  ['dayLog', 'sessions', 'targets', 'weights', 'gymPlan', 'tpls', 'fridge', 'groc', 'meals', 'foods', 'supps', 'suppLog', 'profile'].forEach(n => Store.save(n, a[n]));
  Store.save('muscleFlags', a.injFlags);
  return true;
}

module.exports = { athlete, SAVED, seedInPage, addDays, dk, DAY };
