#!/usr/bin/env node
// Meal Rhythm, the food and supplement recorder (js/meal-log.js), on a clock this test controls: every way a food gets into the diary, corrections, deletes, Undo,
// another day, an import underneath. Offline, no browser. Run: node tools/meal-log-test.js      Exit code 1 = a rule broke.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0, passes = 0; const ok = (c, m) => { if(c){ passes++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } }, J = JSON.stringify, next = () => new Promise(r => setImmediate(r));
function boot(disk){ let now = new Date(2026, 11, 28, 8, 0, 0).getTime(); class D extends Date { constructor(...a){ if(a.length) super(...a); else super(now); } static now(){ return now; } }
  const big = new Map(), warn = []; let n = 0, heard = null, saved = J(disk || {});
  const c = { console: { log(){}, warn: (...x) => warn.push(x.map(String).join(' ')) }, Date: D, Math, JSON, Object, Array, Set, Map, String, Number, Promise, isFinite, isNaN, RegExp, suppLog: {},
    Store: { newId: () => 'new' + (++n), load: () => JSON.parse(saved), onChange: f => { heard = f; }, big: { put: (k, v) => { big.set(k, JSON.parse(J(v))); return Promise.resolve(true); }, del: k => { big.delete(k); return Promise.resolve(true); }, get: k => big.get(k), list: p => [...big.keys()].filter(k => k.startsWith(p)).sort() } } };
  c.dayLog = JSON.parse(saved); vm.createContext(c); vm.runInContext(read('js/meal-log.js') + '\n;this.M = MealLog;', c); const M = c.M;
  const A = { c, M, big, warn, get now(){ return now; }, at(d, h, m){ now = new Date(2026, 11, d, h, m || 0, 0).getTime(); return A; }, min: () => Math.floor(now / 6e4), hm: () => new D(now).toTimeString().slice(0, 5),
    save(){ M.sync(c.dayLog); saved = J(c.dayLog); if(heard) heard('dayLog', {}, 'save'); return A; }, imported(log){ saved = J(log); heard('dayLog', {}, 'import'); c.dayLog = JSON.parse(saved); },
    food(d, o){ const e = { id: 'e' + (++n), time: A.hm(), name: 'Oats', amt: 100, unit: 'g', kcal: 370, p: 13, c: 60, f: 7, ...(o || {}) }; (c.dayLog[d] = c.dayLog[d] || []).push(e); return e; },
    ev: d => M.history(d).map(e => e.slice(1, 3).join(' ')) };
  return A; }
const D = '2026-12-28', Y = '2026-12-27';
(async () => {
  // ---- 1. how and when
  { const A = boot(); A.at(28, 8, 30); A.M.via('s'); const e = A.food(D); A.save(); ok(J(e.rec) === J({ at: A.min(), h: 's' }) && A.M.sure(e) === true, `logged as they ate: ${J(e.rec)}`); ok(J(e.rec).length < 32, 'it costs about 30 letters on a food');
    await next(); const q = A.food(D); A.save(); ok(!('h' in q.rec), 'the way of adding holds for that tap only');
    A.at(28, 15); A.M.via('s', { set: true }); const l = A.food(D, { time: '13:00' }); A.save(); ok(l.rec.t === 1 && A.M.sure(l) === true, 'logged later with the time they picked: that time counts'); await next();
    A.M.via('f', { set: false }); const f = A.food(D, { time: '20:00' }); A.save(); ok(f.rec.t === 2 && A.M.sure(f) === false, 'an hour the app filled in says nothing about when they eat'); await next();
    A.M.via('c', { set: false }); const c = A.food(Y, { time: '13:00' }); A.save(); ok(c.rec.t === 2, 'added for yesterday at the usual hour: filled in'); await next(); const b = A.food(D); b.time = '14:50'; A.save(); ok(!b.rec.t, 'ten minutes between picking and Done is still "as they ate"');
    const d = A.M.day(D); ok(d.n === 5 && d.rec === 5 && d.live === 3 && d.picked === 1 && d.filled === 1 && d.how.s === 2, `the day in numbers: ${J(d)}`); ok(A.M.day(Y).late === 1, 'a food written down a day later is counted as late'); }
  // ---- 2. older entries are never touched
  { const old = { [Y]: [{ id: 'a', time: '09:00', name: 'Egg', amt: 50, kcal: 70, p: 6, c: 0, f: 5 }, { id: 'b', time: '13:00', name: 'Rice', amt: 200, kcal: 260, p: 5, c: 56, f: 0 }] }, was = J(old); const A = boot(old); A.food(D); A.save();
    ok(J(A.c.dayLog[Y]) === J(old[Y]) && J({ [Y]: A.c.dayLog[Y] }) === was, 'foods from before the recorder stay exactly as they were'); ok(A.M.sure(A.c.dayLog[Y][0]) === null, '... and read as unknown, not as sure'); ok(A.ev(D).length === 1, '... and nobody "added" them today');
    const e = A.c.dayLog[Y][1]; e.amt = 150; e.kcal = 195; A.save(); ok(J(e.rec) === J({ g0: 200 }) && A.M.sure(e) === null, `an old food corrected today: only the first amount is noted (${J(e.rec)})`); e.amt = 200; e.kcal = 260; A.save(); ok(!('rec' in e), 'corrected back: nothing is left behind'); }
  // ---- 3. corrections, Undo, delete, another day
  { const A = boot(); A.M.via('c'); const e = A.food(D); A.save(); await next(); e.amt = 150; e.kcal = 555; A.save(); e.amt = 180; e.kcal = 666; A.save(); ok(e.rec.g0 === 100 && e.rec.h === 'c', 'corrected twice: the FIRST amount is kept'); e.amt = 100; e.kcal = 370; A.save(); ok(!('g0' in e.rec), 'Undo of a correction is not a correction');
    e.kcal = 420; A.save(); ok(e.rec.k0 === 370, 'only the nutrition corrected: the calories before are kept'); e.kcal = 370; A.save(); A.at(28, 12); e.time = '07:15'; A.save(); ok(e.rec.t === 1 && A.M.sure(e), 'a time they corrected is their time'); A.save(); A.save(); const n = A.ev(D).length; A.save(); ok(A.ev(D).length === n, 'a save without a change writes nothing');
    const r = J(e.rec); A.c.dayLog[D] = []; A.save(); A.at(28, 12, 1); A.c.dayLog[D] = [e]; A.save(); ok(J(e.rec) === r && A.ev(D).slice(-2).join() === `- ${e.id},< ${e.id}`, 'deleted and put back: the same recording, not a new food');
    const was = { ...e }, now2 = { ...e, amt: 50, kcal: 185 }; A.c.dayLog[D] = [now2]; A.save(); ok(was.rec.g0 === undefined && now2.rec.g0 === 100, "a coach's change works on a copy: the entry Undo puts back is clean"); A.c.dayLog[D] = [was]; A.save(); ok(!('g0' in was.rec), '... and Undo of it leaves no correction'); }
  { const A = boot(); A.at(29, 0, 40); const e = A.food('2026-12-29'); A.save(); A.c.dayLog = { [D]: [e] }; A.save(); ok(!e.rec.t && A.M.sure(e) && A.ev('2026-12-29').join() === `+ ${e.id},> ${e.id}`, 'after midnight, moved to yesterday (the night bubble): still logged as they ate'); ok(A.M.day(D).late === 0, '... and not late'); }
  // ---- 4. copies
  { const A = boot(); A.at(27, 20); A.M.via('s'); const e = A.food(Y); A.save(); await next(); A.at(28, 9); A.M.via('y', { set: false }); const z = { ...e, id: 'copy' }; A.c.dayLog[D] = [z]; A.save(); ok(z.rec.h === 'y' && z.rec.t === 2 && z.rec.at === A.min() && e.rec.h === 's', 'Copy Yesterday: its own recording, and the copied hour is not theirs'); await next();
    A.M.via('q'); const q = A.food(D); A.save(); await next(); A.at(28, 11); A.M.via('q', { of: q.id }); const q2 = { ...q, id: 'q2', amt: 60, kcal: 222 }; delete q2.rec; A.c.dayLog[D] = A.c.dayLog[D].filter(x => x !== q).concat(q2); A.save(); ok(q2.rec.at === q.rec.at && q2.rec.g0 === 100, 'Quick Add edited (a new entry takes its place): still the food logged this morning, corrected'); }
  // ---- 5. an import or another phone
  { const A = boot(); A.food(D); A.save(); A.imported({ ...A.c.dayLog, [Y]: [{ id: 'i1', time: '10:00', amt: 1, kcal: 1 }, { id: 'i2', time: '10:00', amt: 1, kcal: 1, rec: { at: 5, h: 'b' } }] }); const e = A.food(D); A.save();
    ok(!('rec' in A.c.dayLog[Y][0]) && A.c.dayLog[Y][1].rec.at === 5 && e.rec.at, 'imported foods keep what they came with; only the new one is recorded'); }
  { const A = boot(); const e = A.food(D); delete e.id; A.save(); const r = J(e.rec); A.at(28, 10); A.save(); ok(e.id && J(e.rec) === r, 'an entry without an id gets one and is recorded once'); A.c.dayLog['not-a-date'] = [{ id: 'x' }]; A.c.dayLog[Y] = null; A.save(); ok(!A.warn.length, 'odd data is stepped over'); }
  // ---- 6. supplements
  { const A = boot(), L = A.c.suppLog, set = (d, id, arr) => { const day = L[d] = L[d] || {}; day.takes = day.takes || {}; A.M.supp(day, d, id, day.takes[id], arr); if(arr.length) day.takes[id] = arr; else delete day.takes[id]; };
    A.at(28, 9, 5); set(D, 's1', ['09:05']); ok(L[D].rec.s1 === A.min() && A.M.took(D, 's1') === 545, 'a supplement ticked now: its real time'); const r = J(L[D]); A.at(28, 9, 6); set(D, 's1', []); ok(!('rec' in L[D]) && A.M.took(D, 's1') === null, 'unticked: gone'); set(D, 's1', ['09:05']); ok(J(L[D]) === r, 'Undo brings back the same record');
    set(Y, 's1', ['08:00']); ok(A.M.took(Y, 's1') === null && L[Y].rec.s1, 'ticked today for yesterday: taken, but the hour is not theirs'); L['2026-12-20'] = { takes: { s1: ['08:00'] } }; ok(A.M.took('2026-12-20', 's1') === undefined, 'from before the recorder: unknown'); ok(A.ev(D).join() === 's s1,x s1,s s1,s s1', 'the history of ticks'); }
  // ---- 7. the long history has a limit, and a big diary stays quick
  { const A = boot(); for(let i = 0; i < 100; i++){ A.at(1 + i, 12); A.food(new Date(A.now).toLocaleDateString('en-CA')); A.save(); await next(); } ok(A.big.size === 90, `the newest 90 days of history (${A.big.size})`);
    const big = {}; for(let i = 0; i < 700; i++){ const d = new Date(2025, 0, 1 + i).toLocaleDateString('en-CA'); big[d] = Array.from({ length: 14 }, (_, k) => ({ id: d + k, time: '12:00', name: 'F', amt: 100, kcal: 100, p: 1, c: 1, f: 1 })); } const B = boot(big); B.food(D); B.save(); let ms = Infinity; for(let i = 0; i < 12; i++){ const t0 = process.hrtime.bigint(); B.food(D); B.save(); ms = Math.min(ms, Number(process.hrtime.bigint() - t0) / 1e6); }   // the best of 12: a busy computer must not fail it
    ok(ms < 60, `a food added to two years of diary (9,800 foods): ${ms.toFixed(0)} ms with reading and writing everything`); ok(!B.warn.length, 'no faults'); }
  console.log(fails ? `\n${fails} check(s) failed.` : `\nAll ${passes} checks passed.`); process.exit(fails ? 1 : 0);
})();
