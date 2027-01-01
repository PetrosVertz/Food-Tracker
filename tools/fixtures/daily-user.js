// A made-up person who logs everything every day for five months (training with a break, food, weigh-ins, sleep, supplements, notes, chats, trips, a healed
// and an open injury, machine positions, inventory, saved meals, coach cards). Used by the tests of what the coaches know. Nobody real.
// open(page, url, opts) fills a fresh app at the fixed moment NOW and leaves it loaded. Every number a test asks for is worked out from the app's own records.
const NOW = '2026-11-20T15:30:00';   // a Friday in the middle of a rank season
function before([el, light]){ localStorage.clear(); const dk = d => d.toLocaleDateString('en-CA'), D = n => { const x = new Date(); x.setDate(x.getDate() - n); return x; }, S = (k, v) => localStorage.setItem(k, JSON.stringify(v)), th = light ? 'light' : 'dark';
  S('ft.ui.v1', { setupDone: true, lang: el ? 'el' : 'en', theme: th, lastBackup: new Date().toISOString() }); S('ft.settings.v1', { geminiKey: 'k', model: 'gemini-flash-latest', theme: th });
  S('ft.targets.v1', { goal: 'bulk', bw: 80, gym: { k: 2900, p: 180, c: 340, f: 80 }, rest: { k: 2500, p: 180, c: 260, f: 80 } });
  // away: an old trip in July, and the one behind the 16-day training break (ended 11 days ago)
  S('ft.profile.v1', { sex: 'm', height: 181, birth: '1998-04-02', away: [{ from: dk(D(128)), to: dk(D(121)), why: 'travel', ok: dk(D(121)) }, { from: dk(D(25)), to: dk(D(12)), why: 'sick', ok: dk(D(12)) }] });
  const off = n => (n <= 128 && n >= 121) || (n <= 25 && n >= 12), w = {}, log = {};
  for(let n = 150; n >= 0; n -= 2) if(!off(n)) w[dk(D(n))] = +(78 + (150 - n) * .02 + (n % 3) * .3).toFixed(1);
  const F = [['Oats', '08:10', 380, 13, 60, 7], ['Greek yogurt', '11:00', 190, 20, 8, 10], ['Chicken breast with rice', '14:10', 720, 65, 80, 10], ['Protein shake', '18:00', 220, 40, 10, 3], ['Beef steak and potatoes', '21:10', 860, 60, 70, 32]];
  for(let n = 150; n >= 0; n--) if(!off(n)) log[dk(D(n))] = F.slice(0, n ? 5 : 2).map((f, i) => ({ id: 'e' + n + i, kind: 'meal', name: f[0], time: f[1], kcal: f[2] + (n % 5) * 20, p: f[3], c: f[4], f: f[5], amt: 300, unit: 'g' }));
  S('ft.weights.v1', w); S('ft.log.v1', log);
  // lift: start weight, reps, kg added per workout done (the EZ curl doubles: 10 → 20 kg)
  const P = { 'Push A': [['bench', 70, 6, .4], ['incline_db', 26, 8, .15], ['ohp', 42, 7, .2], ['lateral_db', 10, 13, .03], ['pushdown', 25, 12, .2]], 'Pull A': [['lat_pulldown', 60, 9, .3], ['bb_row', 60, 8, .3], ['reverse_fly', 12, 14, .03], ['ez_preacher', 10, 11, .17]], 'Legs A': [['hack_squat', 90, 6, .9], ['rdl', 80, 8, .5], ['leg_ext', 50, 12, 0], ['seated_calf', 40, 14, .3]] }, ses = [];
  for(let n = 150, i = 0; n >= 1; n -= 2, i++){ if(off(n)) continue; const nm = Object.keys(P)[i % 3], x = D(n); x.setHours(18, 5, 0, 0); let at = +x; const k2 = n <= 11 ? .9 : 1;
    ses.push({ id: 's' + i, tplId: 't' + i % 3, date: dk(x), start: x.toISOString(), mins: 65, effort10: (i % 4) + 5, vol: 5200, name: nm, type: ['push', 'pull', 'legs'][i % 3], prs: i % 5 ? [] : [{ exId: P[nm][0][0], kind: 'w', w: P[nm][0][1] + i * P[nm][0][3], r: 6 }],
      exercises: P[nm].map(([id, w0, r, up]) => ({ exId: id, sets: [0, 1, 2, 3].map(k => { at += 150e3; return { id: 'z' + i + id + k, type: k === 3 && i % 2 ? 'F' : 'N', w: String(Math.round((w0 + up * i) * k2 * 2) / 2), r: String(r - (k > 2 ? 1 : 0)), done: true, at }; }) })), end: new Date(at).toISOString() }); }
  S('ft.gym.sessions', ses); }
function after(){
  ['Push A', 'Pull A', 'Legs A'].forEach((n, i) => tpls.push({ id: 't' + i, name: n, type: ['push', 'pull', 'legs'][i], exercises: sessions.find(s => s.name === n).exercises.map(x => ({ exId: x.exId, sets: 4, reps: '10-15', rest: 120 })) })); saveG('tpl'); [1, 3, 5].forEach((d, i) => { gymPlan[d] = { tpl: 't' + i }; }); saveG('plan');
  ['Creatine', 'Vitamin D', 'Omega 3', 'Magnesium'].forEach((n, i) => supps.push({ id: 'su' + i, name: n, dose: '1', often: 'daily', createdAt: '2026-01-01T10:00:00Z' })); Store.save('supps', supps);
  for(let n = 40; n >= 0; n--) suppLog[addDays(todayKey(), -n)] = { takes: Object.fromEntries(supps.filter((s, i) => i === 1 || (n + i) % 4).map(s => [s.id, ['09:00']])) }; Store.save('suppLog', suppLog);
  for(let n = 6; n >= 0; n--) sleepLog[addDays(todayKey(), -n)] = [6.5, 7.5, 5.5, 8.5][n % 4]; Store.save('sleepLog', sleepLog);
  const N = ['Wants a wider back and bigger arms', 'Goal: 100 kg bench press by summer', 'Trains in the evening after work', 'Works at a desk, long hours', 'Prefers hack squat over barbell squat', 'Hates burpees and long cardio', 'Gym has two cable towers', 'Likes detailed answers with reasons', 'Cooks on Sundays for the week', 'Does not like fish', 'Left shoulder clicks on wide grip bench', 'Works late on Mondays', 'Lives in Greece, eats Greek food',
    'Was on a cut until September', 'Plays football on some Saturdays', 'Uses straps on rows', 'Wants abs to show by June', 'Rarely trains on Sunday', 'Coffee before training', 'Allergic to walnuts', 'Trains alone, no spotter', 'Exam week until Friday'];
  N.forEach((x, i) => AthleteMemory.accept([{ kind: i === 21 ? 'context' : i === 10 ? 'injury' : i === 7 ? 'preference' : 'profile', topic: [8, 9, 12, 19].includes(i) ? 'food' : [0, 1, 4, 10, 15, 20].includes(i) ? 'gym' : 'all', key: 'k' + i, text: x, days: 20 }], 'gym', { day: todayKey() }));
  AthleteMemory.accept([{ kind: 'injury', topic: 'gym', key: 'injury:right knee', text: 'Right knee hurt on lunges' }], 'gym', { day: addDays(todayKey(), -60) }); AthleteMemory.accept([{ kind: 'injury', topic: 'gym', key: 'injury:right knee', text: 'Right knee hurt on lunges', healed: true }], 'gym', { day: addDays(todayKey(), -30) });
  for(let n = 6; n >= 1; n--){ const d = Date.now() - n * 864e5; AthleteChats.archive(n % 2 ? 'gym' : 'chef', [0, 1, 2, 3].flatMap(i => [{ who: 'me', text: 'A question about leg day number ' + i, at: d + i * 6e4, mid: 'm' + n + i }, { who: 'bot', text: 'Keep the hack squat first for three weeks. Then we look again.', at: d + i * 6e4 + 3e4 }]), d); }
  gearSave('hack_squat', { pos: [{ n: 'Seat', v: 4 }, { n: 'Back Pad', v: 2 }] });
  ['Eggs', 'Feta', 'Chicken thighs', 'Spinach'].forEach((n, i) => fridge.push({ id: 'fr' + i, name: n, qty: 4, unit: 'pc', at: Date.now() })); Store.save('fridge', fridge);
  ['Oats 1 kg', 'Bananas'].forEach((n, i) => groc.push({ id: 'gr' + i, name: n })); Store.save('groc', groc);
  meals.push({ id: 'me1', name: 'Sunday Pastitsio', kcal: 640, p: 38, c: 62, f: 24, items: [{ name: 'Minced beef' }, { name: 'Pasta' }] }); Store.save('meals', meals);
  profile.ach = { v: 1, got: {} }; try{ Ach.record(); }catch(e){}
  AthleteMemory.decide('gym', 'apply', 0, 'saveWorkout', 'Legs A with more quads'); AthleteMemory.decide('gym', 'dismiss', 0, 'lightWeek', 'Light Week'); AthleteMemory.decide('chef', 'apply', 0, 'addShopping', 'Oats');
  FixLog.note({ kind: 'list-fix', msg: 'No, the rice was 150 g cooked, not 300', reply: 'Fixed', shot: false, before: [{ name: 'Rice', g: 300, kcal: 390 }], after: [{ name: 'Rice', g: 150, kcal: 195 }] });
  Know.daily(true); }
async function open(page, url, o){ o = o || {}; await page.clock.install({ time: new Date(NOW) }); await page.goto(url + '/'); await page.evaluate(before, [!!o.el, !!o.light]); await page.goto(url + '/?r=1'); await page.clock.runFor(1500); await page.evaluate(after); await page.clock.runFor(1500); }
module.exports = { NOW, before, after, open };
