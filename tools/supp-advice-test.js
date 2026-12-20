#!/usr/bin/env node
// Supplement advice for the coaches (owner 20 Dec 2026): js/supp-advice.js recommends or advises against supplements from the user's own records.
// Each rule fires on the records it names and stays quiet without them. Run: node tools/supp-advice-test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
let pass = 0, fails = 0;
const must = (c, m) => { if(c){ pass++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } };
const cx = {}; vm.createContext(cx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/data/supplements.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/supp-advice.js'), 'utf8') + '\nthis.A = SuppAdvice;', cx);
const A = cx.A, TODAY = '2026-12-20';
const dk = n => { const d = new Date(TODAY + 'T12:00:00'); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
const sup = (id, qid, x) => Object.assign({ id, qid, name: qid, often: 'daily' }, x || {});
const takes = (sid, days) => { const L = {}; days.forEach(n => { L[dk(n)] = { takes: { [sid]: ['09:00'] } }; }); return L; };
const sesN = (n, hour, mins) => Array.from({ length: n }, (_, i) => { const d = dk(1 + Math.floor(i * 27 / Math.max(1, n))); return { date: d, start: `${d}T${String(hour).padStart(2, '0')}:00:00`, mins: mins || 60 }; });
const ctx = o => Object.assign({ today: TODAY, supps: [], suppLog: {}, sessions: [], dayLog: {}, targetFor: () => ({ p: 150 }), dayInfo: null, dayStatus: () => 'full', sleep: null }, o);
const codes = (rv, lv) => rv.flags.filter(f => !lv || f.level === lv).map(f => f.code);

// empty records: nothing flagged (no guesses)
let r = A.review(ctx({}));
must(r.flags.length === 0 && r.mine.length === 0, 'no supplements and no records: nothing to say');
must(/No supplements on the list/.test(A.text(r)) && /Nothing to flag/.test(A.text(r)), 'the coach text says so plainly');

// doubled up
r = A.review(ctx({ supps: [sup('a', 'creatine'), sup('b', 'creahcl'), sup('c', 'omega3'), sup('d', 'krill')] }));
must(codes(r, 'discourage').filter(c => c === 'double').length === 2, 'creatine + creatine HCl and omega-3 + krill oil: two "one is enough" notes');
r = A.review(ctx({ supps: [sup('a', 'multi'), sup('b', 'vitd'), sup('c', 'b6')] }));
must(codes(r, 'caution').includes('in_multi') && /vitd, b6/.test(r.flags.find(f => f.code === "in_multi").txt), 'a multivitamin with vitamin D and B6 on top: check the label');
r = A.review(ctx({ supps: [sup('a', 'caffeine'), sup('b', 'prewo')] }));
must(codes(r).includes('caffeine_stack'), 'caffeine + pre-workout: the day\'s caffeine adds up');

// keep apart at the same time
r = A.review(ctx({ supps: [sup('a', 'iron', { usualTime: '08:00' }), sup('b', 'calcium', { usualTime: '08:00' })] }));
must(codes(r).filter(c => c === 'apart').length === 1, 'iron and calcium at the same time: one keep-apart note');
r = A.review(ctx({ supps: [sup('a', 'iron', { usualTime: '08:00' }), sup('b', 'calcium', { usualTime: '20:00' })] }));
must(!codes(r).includes('apart'), 'iron in the morning, calcium at dinner: no note');

// stimulant late: needs the workout times or the sleep reading
r = A.review(ctx({ supps: [sup('a', 'prewo')], sessions: sesN(10, 19) }));
must(codes(r).includes('late') && /18:00 or later/.test(r.flags.find(f => f.code === 'late').txt), 'pre-workout and most workouts at 19:00: not near bed');
r = A.review(ctx({ supps: [sup('a', 'prewo')], sessions: sesN(10, 9) }));
must(!codes(r).includes('late'), 'pre-workout and morning workouts: quiet');
r = A.review(ctx({ supps: [sup('a', 'caffeine')], sleep: 'possible_concern' }));
must(codes(r).includes('late'), 'caffeine and RECOVERY+ says sleep is short: not near bed');

// ask a doctor: straight from the catalogue tip
r = A.review(ctx({ supps: [sup('a', 'berberine'), sup('b', 'curcumin'), sup('c', 'ashwa')] }));
must(codes(r).filter(c => c === 'doctor').length === 3 && r.flags.every(f => f.code !== 'doctor' || /doctor/.test(f.txt)), 'berberine, curcumin and ashwagandha: the catalogue\'s ask-a-doctor sentence');

// no training for 14 days
const old = sesN(8, 10).map(s => Object.assign({}, s, { date: s.date.replace(/^2026-12/, '2026-10'), start: s.start.replace(/^2026-12/, '2026-10') }));
r = A.review(ctx({ supps: [sup('a', 'prewo'), sup('b', 'creatine')], sessions: old }));
must(codes(r, 'discourage').includes('no_training') && r.flags.filter(f => f.code === 'no_training').length === 1, 'no workout in 14 days: the pre-workout is flagged, creatine (daily) is not');
r = A.review(ctx({ supps: [sup('a', 'prewo')], sessions: [] }));
must(!codes(r).includes('no_training'), 'no workouts ever logged: unknown, so quiet');

// protein already covered by food
const meals = (p, n) => { const L = {}; for(let i = 1; i <= n; i++) L[dk(i)] = [{ p }]; return L; };
r = A.review(ctx({ supps: [sup('a', 'whey')], dayLog: meals(160, 8) }));
must(codes(r, 'discourage').includes('protein_covered') && /8 of 8/.test(r.flags.find(f => f.code === 'protein_covered').txt), 'food alone met protein on 8 of 8 days: whey may not be needed daily');
r = A.review(ctx({ supps: [sup('a', 'whey')], dayLog: meals(160, 3) }));
must(!codes(r).includes('protein_covered'), 'only 3 complete days: too few to say');
r = A.review(ctx({ supps: [sup('a', 'whey')], dayLog: meals(160, 8), dayStatus: () => 'low' }));
must(!codes(r).includes('protein_covered'), 'half-logged days never count');

// steady / not steady
r = A.review(ctx({ supps: [sup('a', 'creatine')], suppLog: takes('a', [1, 3]) }));
must(codes(r, 'caution').includes('not_steady') && /2 of its last 6/.test(r.flags[0].txt), 'creatine ticked 2 of 6 days: it works with daily use');
r = A.review(ctx({ supps: [sup('a', 'creatine')], suppLog: takes('a', [1, 2, 3, 4, 5, 6]) }));
must(codes(r, 'good').includes('steady'), 'creatine every day: going well');
r = A.review(ctx({ supps: [sup('a', 'creatine', { often: 'needed' })] }));
must(!codes(r).includes('not_steady') && r.mine[0].due === 0, '"when needed" supplements are never counted as missed');

// consider
r = A.review(ctx({ supps: [sup('a', 'vitd')], sessions: sesN(14, 10) }));
must(codes(r, 'consider').includes('creatine'), '14 workouts in 4 weeks and no creatine: consider creatine');
r = A.review(ctx({ supps: [sup('a', 'vitd')], sessions: sesN(6, 10) }));
must(!codes(r, 'consider').includes('creatine'), '6 workouts in 4 weeks: no creatine suggestion');
r = A.review(ctx({ supps: [sup('a', 'vitd')], dayLog: meals(90, 7) }));
must(codes(r, 'consider').includes('protein'), 'protein under 80 % on 7 of 7 days and no powder: consider a shake');
r = A.review(ctx({ supps: [sup('a', 'vitd')], sessions: sesN(8, 10, 110) }));
must(codes(r, 'consider').includes('electrolytes'), '110-minute workouts: consider electrolytes');
r = A.review(ctx({ supps: [sup('a', 'creatine')] }));
must(codes(r, 'consider').includes('vitd'), 'December, no vitamin D or multivitamin: consider vitamin D');
r = A.review(ctx({ supps: [sup('a', 'multi')] }));
must(!codes(r, 'consider').includes('vitd'), 'a multivitamin on the list: no vitamin D suggestion');
r = A.review(ctx({ today: '2026-07-10', supps: [sup('a', 'creatine')] }));
must(!codes(r, 'consider').includes('vitd'), 'July: no vitamin D suggestion');

// matching by name, unknown supplements
r = A.review(ctx({ supps: [{ id: 'x', name: 'Κρεατίνη', often: 'daily' }, { id: 'y', name: 'Mystery Blend', often: 'daily' }] }));
must(r.mine[0].id === 'creatine' && r.mine[1].id === null, 'a supplement typed in Greek is found; an unknown one stays unknown');
must(/Mystery Blend \(taken 0\/6 due days\) \(not in the catalogue: unknown, say so\)/.test(A.text(r)), 'the coach is told to say what it does not know');

// catalogue facts for the coach
const f = A.facts('creatine');
must(/label dose 5 g/.test(f) && /\+500 ml water/.test(f) && /carbs and protein/.test(f), 'facts: creatine label dose, water and food from the catalogue');
must(/keep apart from Calcium, Zinc, Caffeine/.test(A.facts('iron')) && /not within 6 hours of bed/.test(A.facts('caffeine')), 'facts: iron keep-apart list and caffeine bedtime line');
must(A.facts('nope') === null, 'facts: unknown id = nothing');
must(/label doses only/.test(A.text(A.review(ctx({})))) && /ask a doctor first/.test(A.text(A.review(ctx({})))), 'the coach text carries the rules: label doses, ask a doctor');

// never writes
const before = JSON.stringify(ctx({ supps: [sup('a', 'creatine')], suppLog: takes('a', [1]) }));
const c2 = ctx({ supps: [sup('a', 'creatine')], suppLog: takes('a', [1]) }); A.review(c2);
must(JSON.stringify(c2) === before, 'review() changes nothing it reads');

console.log(`\n${pass} passed, ${fails} failed`);
console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
process.exit(fails ? 1 : 0);
