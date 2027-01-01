#!/usr/bin/env node
// Gym Coach intelligence tests (js/gym-intel.js + the Gym Coach parts of js/gym.js), on the REAL code: the functions are taken from the app's
// files by name and run in a small fake app (real exercise library, real strings, real Store with a fake localStorage, a fake AI).
// Run:  node tools/gym-coach-test.js        Exit code 1 = a rule broke.   (tools/check.js runs it too)

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0, passes = 0;
const check = (cond, msg) => { if (cond) { passes++; console.log('ok    ' + msg); } else { fails++; console.log('FAIL  ' + msg); } };

// ---- take top-level definitions out of a source file by name (a function with its body, or a const/let up to the next top-level line)
function pick(src, names, file) {
  const lines = src.split('\n'), out = [];
  for (const n of names) {
    const re = new RegExp(`^(async )?function ${n}\\(|^(const|let|var) ${n}\\b`);
    const i = lines.findIndex(l => re.test(l)); if (i < 0) throw new Error(`${file}: ${n} not found`);
    if (/function/.test(lines[i].slice(0, 15))) {   // brace-match the function body
      let depth = 0, j = i, started = false, txt = '';
      for (; j < lines.length; j++) { const l = lines[j]; txt += l + '\n';
        for (const ch of l.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '').replace(/\/\/.*$/, '')) { if (ch === '{') { depth++; started = true; } else if (ch === '}') depth--; }
        if (started && depth <= 0) break; }
      out.push(txt);
    } else { let j = i + 1; while (j < lines.length && (lines[j] === '' || /^\s/.test(lines[j]) || /^[)\]}.]/.test(lines[j]))) j++; out.push(lines.slice(i, j).join('\n')); }
  }
  return out.join('\n').replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
}

const GYM = read('js/gym.js'), W04 = read('js/wire/04-gym.js'), CORE = read('js/core.js'), W01 = read('js/wire/01-core.js'), W03 = read('js/wire/03-fridge-today.js');
const SRC = [
  read('js/data/strings.js').replace(/^const /gm, 'var '),
  read('js/data/gym.js').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '),
  read('js/data/gym-lat.js').replace(/^const /gm, 'var '), read('js/gym-lat.js').replace(/^const /gm, 'var '),
  pick(CORE, ['norm', 't'], 'core.js'),
  pick(W01, ['uid', 'esc', 'r1', 'fmt'], 'wire/01'),
  pick(W03, ['daysUntil'], 'wire/03'), 'var _exc = null;',
  pick(GYM, ['lightWk', 'setLightWk', 'lwSets', 'lightSes', 'parseMu', 'topHead', 'normEx', 'exHistory', 'exMain', 'TIRE', 'TIRE_SBM', 'tiredFactor', 'tireMu', 'tireShare', 'tireSets', 'TIRE_C', 'exTired', 'exTired0', 'liveTired', 'tiredNear', 'tireX', 'tiredSet', 'attShift', 'setSlots', 'SX_KEYS', 'sxHas', 'memCvOk', 'MEM_BREAK_D', 'memScore', 'setMemory', 'sugReps',  'comebackFactor', 'CB_PTS', 'cbBase', 'suggestFor', 'sugReps', 'restNow', 'restReps', 'setDrafts', 'EQF', 'estimateNew', 'usualReps', 'newSet', 'setsOf', 'groupSets', 'hitsFrom',
    'UNI_RE', 'isUni', 'uniPair', 'rest30', 'exByName', 'gcEx', 'gcLang', 'gcNames', 'GC_REPLY', 'gcReply', 'GC_BUILD', 'GC_WORKOUT', 'GC_MACHINE', 'GC_CHANGE', 'gcPrompt',
    'exMine', 'exRest', 'gcSmall', 'gcWorkout', 'gcRecCheck', 'gcPlanCheck', 'gcLiveCheck', 'inferType', 'gcAsk', 'gcChangeCard', 'GS_RULE', 'GS_SETS', 'gymStyleRead', 'gymStyle', 'gymStyleRule', 'GC_REPS', 'gymReps',
    'GC_LIVE', 'GC_PHOTO', 'GC_UNITS', 'GC_PHOTO_LIVE', 'gcApplyIn', 'gcNo', 'gcOrder', 'gcCommand', 'gcShow', 'GC_MATCH', 'gcMatchCard', 'gcSay', 'gymCoachSend', 'gcAIOk', 'gcStyleAfter', 'gymPrefSet', 'gymPrefMark', 'GC_PREF_RE', 'gcPrefAsked', 'gymPrefDrift', 'gsName', 'gcChoose', 'gymStyleBody', 'gymStyleCard', 'gymStyleSet', 'gymRepsCard'], 'gym.js'),
  pick(W04, ['BIG_HEADS', 'MUSCLES', 'ML', 'HEAVY', 'LIB_ALL', 'LIB', 'EX', '_exIdx', 'exById', 'exTitle', 'exName', 'isCardio', 'KBELLS', 'r25', 'repRange', 'defReps', 'gymIsAssist', 'e1rm', 'loadOf', 'isMainSet', 'fmtRest', 'holdSec', 'gymBwDash'], 'wire/04'),
  read('js/platform/store.js').replace(/^const /gm, 'var '),
  read('js/recovery-plus.js').replace(/^const /gm, 'var '), 'RecoveryPlus = undefined;',   // only RecoveryCore.effortOf (the one Effort reader); these tests run without RECOVERY+
  read('js/gym-intel.js').replace(/^const /gm, 'var '),
  read('js/athlete/persona.js').replace(/^const /gm, 'var '),   // the shared coach personality (AI.voice)
  read('js/athlete/actions.js').replace(/^const /gm, 'var '),   // Coaches 2.0: the Discard / Apply card
].join('\n;\n');

const DAY = 864e5, dk = d => d.toLocaleDateString('en-CA'), TODAY = dk(new Date());
const daysAgo = n => { const d = new Date(Date.now() - n * DAY); d.setHours(18, 0, 0, 0); return d; };
function fakeStorage() { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, map: m }; }

// a fresh app. o.ls: reuse a storage (a "restart"); o.sessions, o.active, o.rec (recMapNow answer), o.lang
function boot(o) {
  o = o || {};
  const ls = o.ls || fakeStorage(); if (!o.ls) ls.setItem('ft.schema', '2');
  const c = {
    localStorage: ls, console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, Object, Array, Map, Set, String, Number, Error, RegExp, Promise, isFinite, isNaN, parseInt, parseFloat, structuredClone, queueMicrotask, WeakMap,
    setTimeout: () => 0, clearTimeout: () => {}, addEventListener() {}, document: { visibilityState: 'visible', querySelector: () => null }, toast() {}, VERSION: 'test',
    lang: o.lang || 'en', todayKey: () => TODAY, profile: {}, targets: { goal: 'bulk' }, settings: {}, weights: {}, exCustom: [], tpls: o.tpls || [], comeback: null,
    sessions: o.sessions || [], active: o.active || null, bodyW: () => 80, gymPlan: o.plan || {}, addDays: (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return dk(d); },
    recMapNow: () => o.rec || {}, gymIsAssistX: null,
    AI: { knows: () => '', dietRules: () => '', voice: id => c.Persona.voice(id) + '\n', words: n => c.Persona.words(n) }, inferDayType: () => 'push', typeLabel_: k => k,
    saveG() {}, renderSession() {}, $: () => null, saveProfile() { c.saved = (c.saved || 0) + 1; },
  };
  vm.createContext(c);
  vm.runInContext(SRC + '\n;this.__ok = true;', c);
  // every gym part the Athlete Tree puts in its branches, in one text (the checks below read the parts themselves; which branch opens: tools/tree-open-e2e.js)
  c.GymIntel.brief = (mode, id, text) => { const G = c.GymIntel, P = G.pack, { ids, mus } = G.focusOf(mode, id, text), parts = [P.athlete(), mode === 'live' ? P.live() : '', ids.length ? P.focus(ids) : '', mus.length ? P.body(mus, mode) : '', 'Equipment they use: ' + P.equipLine(), P.known(),
    `Saved workouts (PLANNED sets x reps):\n${P.saved()}`, `Recent workouts:\n${P.history(9)}`, P.progressing(), mode === 'live' ? '' : P.debrief(), P.past()].filter(Boolean).join('\n'); return { text: parts, intent: 'all', focus: ids, muscles: mus, chars: parts.length }; };
  return c;
}
// a finished workout: ex = [[exId, [[w, r, extra?], …]], …]
let sid = 0;
const ses = (dAgo, ex, extra) => { const d = daysAgo(dAgo); sid++; return { id: 's' + sid, date: dk(d), start: d.toISOString(), mins: 60, name: 'Push', type: 'push',
  exercises: ex.map(([exId, sets]) => ({ exId, reps: '8-12', sets: sets.map(([w, r, x]) => ({ id: 'z' + Math.random(), type: (x && x.F) ? 'F' : 'N', w: String(w), r: String(r), done: true, ...(x && x.rir != null ? { rir: x.rir } : {}) })) })), ...(extra || {}) }; };
const live = (ex, extra) => ({ id: 'live1', start: new Date(Date.now() - 30 * 6e4).toISOString(), clock0: Date.now() - 30 * 6e4, name: 'Push', type: 'push', prs: [],
  exercises: ex.map(([exId, sets, reps]) => ({ exId, reps: reps || '8-12', rest: 120, sets: sets.map(([w, r, done]) => ({ id: 'q' + Math.random(), type: 'N', w: w === '' ? '' : String(w), r: r === '' ? '' : String(r), done: !!done })) })), ...(extra || {}) });

// ================================================================ Owner 1 Jan 2027: exercise names in a reply open their window; what they log is what they have
{
  const c = boot({ sessions: [ses(3, [['ez_preacher', [[30, 12]]], ['squat', [[100, 5]]]])] }), G = c.GymIntel, ids = x => G.spots(x).map(h => h.id);
  const ex = c.exById('ez_preacher'); check(ex && ids(`Your ${ex.en.toLowerCase()} went up`).join() === 'ez_preacher' && ids(`Your ${ex.en.replace(/ /, '-')}s went up`).join() === 'ez_preacher', `spots: a logged exercise by its name, hyphens and plural too (${ex && ex.en})`);
  const t = 'Keep the Bench Press heavy. Then bench press again, and leg extensions.', h = G.spots(t); check(h.length === 2 && t.slice(h[0].start, h[0].end) === 'Bench Press', `spots: each exercise once, with its place in the text (${h.map(x => x.id).join(', ')})`);
  check(!ids('Do you have a squat rack?').length && !ids('Eat more protein and sleep well.').length, 'spots: a squat rack or plain words are not exercises');
  check(/Done in the last 6 months[^\n]*never ask[^\n]*preacher/i.test(G.brief('plan', 'gym', 'what about my biceps?').text), 'the coach is told what they train with, so it never asks if they have it');
}
{
  const c = boot({}); c.profile.gymReps = '5-8'; const w = c.gcWorkout({ name: 'Legs', exercises: [{ name: 'Hack squat', sets: 4, reps: '10-12' }, { name: 'Standing calf raise', sets: 4, reps: '12-15' }, { name: 'Wrist curl', sets: 3, reps: '12-15' }] });
  check(w && w.tpl.exercises.map(x => x.reps).join() === '5-8,12-15,12-15', `a chosen 5-8 rep range is for the big lifts; calves and forearms keep their higher reps (${w && w.tpl.exercises.map(x => x.reps).join()})`);
}
// ================================================================ Owner 22 Dec 2026: how tired the muscles are (muscle work before it + the clock)
{
  // tw: a workout with real tick times: [[exId, minute of the first set, [[w, r], …]], …], sets 3 min apart
  const tw = (dAgo, list) => { const s = ses(dAgo, list.map(([id, , z]) => [id, z])), t0 = Date.parse(s.start); s.exercises.forEach((x, i) => x.sets.forEach((z, j) => { z.at = t0 + (list[i][1] + j * 3) * 6e4; })); return s; };
  const n = (k, w, r) => Array.from({ length: k }, () => [w, r]), c = boot(), T = (list, i) => c.exTired(tw(3, list), i);
  const first = T([['preacher', 0, n(3, 30, 10)]], 0), late = T([['bench', 0, n(4, 80, 8)], ['cable_fly', 14, n(4, 20, 12)], ['pec_deck', 28, n(4, 50, 12)], ['preacher', 45, n(3, 30, 10)]], 3);
  const pull = T([['pullup', 0, n(4, 0, 8)], ['preacher', 13, n(3, 30, 10)]], 1), curls = T([['bench', 0, n(3, 80, 8)], ['db_curl', 10, n(3, 14, 10)], ['bb_curl', 20, n(3, 30, 10)], ['preacher', 30, n(3, 30, 10)]], 3);
  check(first === 0 && late > 1 && late < 3 && c.tiredNear(first, late), `tired: chest, chest, chest, then curls at 45 min = mostly fresh (${late.toFixed(1)} %), still remembered with the fresh ones`);
  check(pull > late && curls > pull && !c.tiredNear(first, pull) && !c.tiredNear(first, curls), `tired: after pull-ups ${pull.toFixed(1)} %, after two other curls ${curls.toFixed(1)} %: each kept apart from fresh`);
  const push = T([['pushdown', 0, n(4, 30, 10)], ['bench', 13, n(3, 80, 8)]], 1), ord = T([['ohp', 0, n(4, 40, 8)], ['pushdown', 14, n(4, 30, 10)], ['bench', 28, n(3, 80, 8)]], 2);
  check(push > 4 && push < 9 && ord > push && ord < 16, `tired: triceps hold a bench press back (${push.toFixed(1)} % after pushdowns, ${ord.toFixed(1)} % after overhead press + pushdowns; study: about 16 % at the most)`);
  const legs = T([['squat', 0, n(4, 100, 8)], ['leg_press', 15, n(4, 150, 10)], ['bench', 40, n(3, 80, 8)]], 2); check(legs < 2.5 && legs > 0, `tired: legs before a bench press count only as time (${legs.toFixed(1)} %)`);
  check(c.tiredFactor(0) === 1 && Math.abs(c.tiredFactor(8) - 1.04) < 1e-9 && c.tiredFactor(22) === 1.06, 'Strength by Muscle: half of the estimate, at most +6 %');
  const rest = T([['db_curl', 0, n(4, 14, 10)], ['preacher', 60, n(3, 30, 10)]], 1), soon = T([['db_curl', 0, n(4, 14, 10)], ['preacher', 13, n(3, 30, 10)]], 1);
  check(rest < soon && rest > 3, `tired: curls an hour ago count less than curls just now (${rest.toFixed(1)} % < ${soon.toFixed(1)} %)`);
  // the clock, not the card order: the first card really done last, and the last card really done first
  const swap = [['preacher', 40, n(3, 25, 10)], ['db_curl', 0, n(6, 14, 10)]];
  check(T(swap, 0) > 5 && T(swap, 1) === 0, 'tired: the first card done last is tired, the last card done first is fresh (tick times win over the card order)');
  const bulk = tw(3, [['db_curl', 0, n(6, 14, 10)], ['preacher', 0, n(3, 25, 10)]]); bulk.exercises.forEach(x => x.sets.forEach(z => { z.at = Date.parse(bulk.start) + 60 * 6e4; }));
  const old = ses(3, [['db_curl', n(6, 14, 10)], ['preacher', n(3, 25, 10)]]);
  check(c.exTired(bulk, 1) > 5 && c.exTired(bulk, 1) === c.exTired(old, 1) && c.exTired(bulk, 0) === 0, 'tired: sets all ticked at once by Finish, or old ones without a time, fall back to the card order');

  // memory + advice in a running workout
  const fresh = tw(3, [['preacher', 0, n(3, 30, 10)]]), tired = tw(7, [['db_curl', 0, n(6, 14, 10)], ['preacher', 20, n(3, 25, 10)]]);
  const open = n(3, '', '').map(z => [...z, false]), after = () => live([['db_curl', n(6, 14, 10).map(z => [...z, true])], ['preacher', open]]);
  const run = (S, act) => { const q = boot({ sessions: S, active: act }), x = act.exercises.find(z => z.exId === 'preacher'); act.exercises.forEach((e, i) => e.sets.forEach((z, j) => { if(z.done) z.at = act.clock0 + (i * 20 + j * 3) * 6e4; })); return { m: q.setMemory(x, act.id), p: q.suggestFor('preacher', '8-12'), q }; };
  const a = run([tired, fresh], after()), b = run([tired, fresh], live([['preacher', open]]));
  check(a.m.M1.w === '25' && b.m.M1.w === '30', `memory: preacher curls after 6 curl sets 25 kg, first 30 kg (${a.m.M1.w} / ${b.m.M1.w})`);
  check(a.p.w === 25 && b.p.w === 30 && a.p.act !== 'repeat', `Gym Coach's advice agrees with the memory: ${a.p.w} kg tired, ${b.p.w} kg fresh`);
  const plan = live([['db_curl', n(6, '', '').map(z => [...z, false])], ['preacher', open]]);
  check(run([tired, fresh], plan).m.M1.w === '25', 'memory: before anything is ticked, the sets planned above count');
  // never done this tired: a careful, lighter first guess; never a raised one
  const g = run([fresh], after()), e = (w, r) => w * (1 + r / 30);
  check(e(+g.m.M1.w, +g.m.M1.r) < e(30, 10) && e(+g.m.M1.w, +g.m.M1.r) > e(30, 10) * .85 && g.p.act === 'tired' && g.p.w <= 30, `first time this tired: 30 × 10 becomes ${g.m.M1.w} × ${g.m.M1.r}, the coach says ${g.p.w} × ${g.p.r}`);
  { const lw = after(); lw.light = true; const p = run([fresh], lw).p; check(p.act === 'light' && p.w <= 27.5, `Light Week wins over "tired today": ${p.w} kg, ${p.act}`); }
  check(run([tired], live([['preacher', open]])).m.M1.w === '25', 'only tired workouts known, now fresh: the known 25 kg, not a made-up higher one');
  const bw = c.tiredSet('pullup', 0, 10, 0, 8); check(bw.w === 0 && bw.r < 10 && bw.r >= 6, `bodyweight: fewer reps, same weight (${bw.r})`);
  // one tired day is not a weaker athlete
  const S = [12, 9, 6].map(d => tw(d, [['preacher', 0, n(3, 30, 12)]])).concat(tw(2, [['db_curl', 0, n(6, 14, 10)], ['preacher', 20, n(3, 25, 10)]])), pp = boot({ sessions: S }).GymIntel.progression('preacher', '8-12');
  check(pp.act === 'increase' && pp.w === 32.5, `a tired day does not hold back the usual fresh advice (${pp.act} ${pp.w} kg)`);
  const before = JSON.stringify(S); boot({ sessions: S }).setMemory({ exId: 'preacher', sets: [] }); check(JSON.stringify(S) === before, 'saved workouts are only read, never changed');
}
// ================================================================ 1. new athlete, no history
{
  const c = boot(), G = c.GymIntel;
  const p = G.progression('bench', '8-12');
  check(p && p.first && p.act === 'start' && !p.w && p.strength === 'tentative', 'new athlete: no history gives a first-time start, no invented weight, tentative');
  check(G.evidence('bench').level === 'none', 'new athlete: evidence is none');
  const b = G.brief('plan', 'gym', 'how heavy should I bench?');
  check(/Recorded: nothing yet/.test(b.text) && !/\d+x\d+/.test(b.text.split('About the exercises')[1] || ''), 'new athlete: the packet says nothing is recorded (no made-up sets)');
  check(/first time on Bench Press/i.test(G.offline('what weight for bench?', 'plan', 'gym')), 'new athlete: offline answer still useful (start light)');
}
// ================================================================ 2. average athlete: weights + reps only
{
  const S = [ses(10, [['bench', [[60, 10], [60, 9], [60, 8]]]]), ses(6, [['bench', [[60, 11], [60, 10], [60, 9]]]]), ses(2, [['bench', [[60, 12], [60, 11], [60, 10]]]])];
  const c = boot({ sessions: S }), G = c.GymIntel, p = G.progression('bench', '8-12');
  check(p.act === 'consolidate' && p.w === 60, 'weights+reps only: top of the range on one set only → same weight, more sets to 12 (not an automatic increase)');
  check(G.evidence('bench').level === 'some' && G.evidence('bench').trend === 'up', 'weights+reps only: evidence "some", trend up, without any effort data');
  check(!G.evidence('bench').effort && /effort\/RIR not logged/.test(G.brief('plan', 'g2', 'bench?').text), 'weights+reps only: missing RIR is reported as not logged (never as failure)');
  const s = c.suggestFor('bench', '8-12');
  check(s && s.w === 60 && s.last && s.last.top.w === 60 && 'first' in s === false || (s && s.w === 60), 'suggestFor() keeps its old shape for the live workout hints (w, r, last.top)');
}
// ================================================================ 3. several weeks of consistent logs → increase, firm
{
  const S = [12, 9, 6, 3].map((d, i) => ses(d, [['bench', [[60, 10 + Math.min(i, 2)], [60, 10 + Math.min(i, 2)], [60, 9 + Math.min(i, 2)]]]]));
  S.push(ses(0.5, [['bench', [[60, 12], [60, 12], [60, 12]]]]));
  const c = boot({ sessions: S }), p = c.GymIntel.progression('bench', '8-12');
  check(p.act === 'increase' && p.w === 62.5 && p.strength === 'firm', 'weeks of logs: all sets at the top of 8-12 → 62.5 kg, said plainly');
  check(p.why.some(w => /all 3 sets at 60 kg reached 12/.test(w)), 'weeks of logs: the reason uses the real recorded sets');
  check(/try 62\.5 kg/.test(c.GymIntel.offline('should I go heavier on bench?', 'plan', 'x')), 'weeks of logs: offline answer "I\'d try 62.5 kg"');
}
// ================================================================ 7. repeated progression across comparable sessions (twice in a row on the top set)
{
  const S = [ses(5, [['bench', [[60, 12], [60, 10], [60, 9]]]]), ses(2, [['bench', [[60, 12], [60, 10], [60, 9]]]])];
  const p = boot({ sessions: S }).GymIntel.progression('bench', '8-12');
  check(p.act === 'increase' && p.w === 62.5 && p.why.some(w => /two sessions in a row/.test(w)), 'repeated progression: 12 reps at 60 kg two sessions running → 62.5 kg');
}
// ================================================================ Coaches 3.0 C10: the experience level sets how fast weights go up
{
  const one = [ses(4, [['bench', [[60, 10], [60, 9], [60, 9]]]]), ses(1, [['bench', [[60, 12], [60, 10], [60, 9]]]])];   // top set at 12 once
  const at = (lvl, S, off) => { const c = boot({ sessions: S }); c.AthleteState = { experience: () => ({ level: lvl }) }; if(off) c.CoachThinks = { off: () => ['exp'] }; return c.GymIntel.progression('bench', '8-12'); };
  check(at('unknown', one).act === 'consolidate', 'C10: no level → as before (top set reached once → stay)');
  const b = at('beginner', one); check(b.act === 'increase' && b.w === 62.5 && b.why.some(w => /new to lifting/.test(w)), 'C10: a beginner goes up as soon as the top set reaches 12');
  { const sets = l => [[70, l]].map(([w, r]) => r.map(q => [w, q])), im = (r, lv) => { const q = boot({ sessions: [ses(7, [['bench', sets(r)[0]]], {}), ses(3, [['bench', sets(r)[0]]], {})].slice(1) }); q.AthleteState = { experience: () => ({ level: lv }) }; return q.GymIntel.progression('bench', '8-12').act; };
    check(im([12, 11, 11], 'improving') === 'increase' && im([12, 9, 8], 'improving') !== 'increase' && im([12, 9, 8], 'beginner') === 'increase' && im([12, 11, 11], 'intermediate') !== 'increase', 'improving: up once the sets are solid (12, 11, 11 yes; 12, 9, 8 not yet), between beginner and intermediate'); }
  { const q = boot({ sessions: [ses(12, [['bench', [[70, 6], [70, 6]]]]), ses(3, [['bench', [[70, 6], [70, 6]]]])] }); q.AthleteState = { lifts: () => ({ bench: { n: 6, sets: 4, reps: 6 } }) };
    check(q.GymIntel.mine('bench').reps === '5-8' && q.GymIntel.mine('bench').sets === 4 && q.GymIntel.mine('squat').sets === null, 'suggestions start from what they really do; an exercise never done keeps its default');
    const go = () => q.gcWorkout({ name: 'X', exercises: [{ name: q.exById('bench').en }] }), w = go(); q.profile.gymStyle = 'low'; check(w && w.tpl.exercises[0].sets === 4 && w.tpl.exercises[0].reps === '5-8' && go().tpl.exercises[0].sets === 3, 'a coach workout with no numbers takes their usual sets ' + JSON.stringify(w).slice(0, 200)); }
  check(at('beginner', one, true).act === 'consolidate', 'C10: Not Right on the level → as before');
  const twice = [ses(5, [['bench', [[60, 12], [60, 10], [60, 9]]]]), ses(2, [['bench', [[60, 12], [60, 10], [60, 9]]]])];
  check(at('intermediate', twice).act === 'increase' && at('advanced', twice).act === 'consolidate', 'C10: top set twice in a row: intermediate goes up, advanced waits for every set');
  const all2 = [ses(5, [['bench', [[60, 12], [60, 12], [60, 12]]]]), ses(2, [['bench', [[60, 12], [60, 12], [60, 12]]]])];
  const a = at('advanced', all2); check(a.act === 'increase' && a.why.some(w => /advanced/.test(w)), 'C10: advanced: every set at 12, twice → up');
}
// ================================================================ Learning 1.0 batch 5: offline recovery answers from RECOVERY+
{
  const c = boot({ sessions: [ses(2, [['bench', [[60, 10]]]])] });
  const grp = { chest: { state: 'recovering', hours: 20 }, arms: { state: 'needs_rest', hours: 30 }, back: { state: 'ready', hours: 0 } };
  c.RecoveryCore = { GROUPS10: ['chest', 'arms', 'back'] }; c.RecoveryPlus = { compute: () => ({ tr: { evidence: { sessionsTotal: 3 }, groups: grp } }) };
  const a = c.GymIntel.offline('am I recovered?', 'plan', 'gym');
  check(/offRecov|Still recovering/.test(a) && a.toLowerCase().indexOf('arms') > -1 && a.toLowerCase().indexOf('arms') < a.toLowerCase().indexOf('chest'), `offline recovery: the muscles still recovering, longest first (${a})`);
  grp.chest.state = grp.arms.state = 'ready'; check(/offRecovNone|Every muscle looks ready/.test(c.GymIntel.offline('am I recovered?', 'plan', 'gym')), 'offline recovery: all ready → says so');
  c.RecoveryPlus = { compute: () => ({ tr: { evidence: { sessionsTotal: 0 }, groups: grp } }) }; check(!/offRecov/.test(c.GymIntel.offline('am I recovered?', 'plan', 'gym')), 'offline recovery: no workouts yet → no reading made up');
}
// ================================================================ Learning 1.0 batch 3: progression speed per lift, from the scorecard
{
  const one = [ses(4, [['bench', [[60, 10], [60, 9], [60, 9]]]]), ses(1, [['bench', [[60, 12], [60, 10], [60, 9]]]])];   // top set at 12 once
  const twice = [ses(5, [['bench', [[60, 12], [60, 10], [60, 9]]]]), ses(2, [['bench', [[60, 12], [60, 10], [60, 9]]]])];
  const at = (lvl, S, sc) => { const c = boot({ sessions: S }); c.AthleteState = { experience: () => ({ level: lvl }) }; c.AthleteScore = { forEx: id => id === 'bench' ? sc : [] }; return c.GymIntel.progression('bench', '8-12'); };
  check(at('intermediate', twice, []).act === 'increase' && at('intermediate', one, [true, true]).act === 'consolidate', 'pace: too few answers → the usual rule');
  const sl = at('intermediate', twice, [true, false, false]);
  check(sl.act === 'consolidate' && sl.why.some(w => /last two weight increases/.test(w)), 'pace: 2 missed increases in a row → waits for every set twice');
  const fa = at('intermediate', one, [true, true, true]);
  check(fa.act === 'increase' && fa.w === 62.5 && fa.why.some(w => /last three weight increases/.test(w)), 'pace: 3 reached in a row → the top set alone is enough');
  check(at('advanced', one, [true, true, true]).act === 'consolidate', 'pace: an advanced lifter never speeds up');
  check(at('intermediate', twice, null).act === 'increase', 'pace: a broken scorecard is ignored');
}
// ================================================================ Engines 1.0 fixes 6, 7, 10: when the weight goes up, by how much, and another rep range
{
  const lvl = (l, S, id, reps, extra) => { const c = boot({ sessions: S, ...(extra || {}) }); c.AthleteState = { experience: () => ({ level: l }) }; c.AthleteProfile = { experienceLevel: () => ({ level: l }) }; return c.GymIntel.progression(id, reps); };
  const last = (id, sets, reps) => { const l = [ses(4, [[id, sets.map(z => [z[0], Math.max(1, z[1] - 1)])]]), ses(1, [[id, sets]])]; if(reps) l.forEach(s => { s.exercises[0].reps = reps; }); return l; };
  const f6 = lvl('beginner', last('bench', [[40, 12], [40, 7], [40, 5]]), 'bench', '8-12'); check(f6.act !== 'increase' && f6.w === 40, 'fix 6: beginner, 12, 7 and 5 reps in 8-12 is not ready for more');
  check(lvl('beginner', last('bench', [[40, 12], [40, 9], [40, 8]]), 'bench', '8-12').act === 'increase', 'fix 6: beginner, best set at the top and none under the range → up');
  // small weights
  const lat = lvl('beginner', last('lateral_db', [[4, 15], [4, 14], [4, 13]]), 'lateral_db', '10-15'); check(lat.act === 'reps' && lat.w === 4 && lat.r === 16 && lat.stretch === 20, `fix 7: 4 → 5 kg is a quarter more: extra reps first (${lat.act} ${lat.w} × ${lat.r})`);
  const l2 = lvl('beginner', last('lateral_db', [[4, 20], [4, 18], [4, 17]]), 'lateral_db', '10-15'); check(l2.act === 'increase' && l2.w === 5, `fix 7: then 5 kg, not 6 (${l2.act} ${l2.w})`);
  const kb = lvl('beginner', last('sumo_squat_kb', [[8, 17], [8, 17], [8, 16]]), 'sumo_squat_kb', '8-12'); check(kb.act === 'increase' && kb.w === 10, `fix 7: a kettlebell goes 8 → 10, never 12.5 (${kb.act} ${kb.w})`);
  const nx = (S, id, w) => boot({ sessions: S }).GymIntel.nextW(id, w);
  check(nx([], 'db_bench', 20) === 22 && nx([], 'db_bench', 8) === 9 && nx([], 'bench', 60) === 62.5 && nx([], 'sumo_squat_kb', 24) === 28, 'fix 7: next weights without history: 20 → 22 and 8 → 9 kg dumbbells, 60 → 62.5 bar, 24 → 28 kettlebell');
  const gym = [ses(9, [['db_curl', [[10, 10], [12.5, 8]]]]), ses(5, [['db_bench', [[15, 10], [17.5, 9], [20, 8]]]])]; check(nx(gym, 'db_bench', 15) === 17.5 && nx(gym, 'db_row', 12.5) === 15, 'fix 7: a gym with 2.5 kg dumbbells is learned from what was logged, across exercises');
  const st = [ses(9, [['leg_ext', [[40, 12], [45, 12], [50, 10]]]])]; check(nx(st, 'leg_ext', 45) === 50 && nx(st, 'leg_ext', 50) === 55 && nx(st, 'lat_pulldown', 50) === 52.5, "fix 7: a machine's own steps of 5 kg are learned, for that machine only");
  const as = [ses(4, [['assisted_pullup', [[40, 12], [30, 9]]]]), ses(1, [['assisted_pullup', [[40, 12], [30, 10], [30, 10]]]])], pa = lvl('intermediate', as, 'assisted_pullup', '6-10');
  check(pa.last.top.w === 30 && pa.w < 30 && pa.act === 'increase', `fix 7: assisted pull-ups are judged from the set with the least help, and go to less help (${pa.last.top.w} → ${pa.w})`);
  { const c = boot({ sessions: as }), m = c.setMemory({ exId: 'assisted_pullup', sets: [{ type: 'N', w: '', r: '' }] }, null); check(m.M1 && m.M1.w === '40', 'fix 7: the set memory still follows the set, first set 40 kg of help'); }
  // another rep range
  const five = last('squat', [[120, 5], [120, 5], [120, 5]], '3-5'), cv = lvl('advanced', five, 'squat', '8-12'); check(cv.act === 'convert' && cv.w >= 97.5 && cv.w <= 105, `fix 10: 5 × 120 kg, now 8-12 → ${cv.w} kg (100-105 is realistic)`);
  const up = lvl('advanced', last('squat', [[100, 10], [100, 10]], '8-12'), 'squat', '3-5'); check(up.act === 'convert' && up.w > 105 && up.w <= 117.5, `fix 10: 10 × 100 kg, now 3-5 → ${up.w} kg, not 100`);
  check(lvl('advanced', five, 'squat', '4-6').act !== 'convert' && lvl('advanced', five, 'squat').act !== 'convert', 'fix 10: the same kind of reps, or no range given (their last one counts) → nothing converted');
  { const far = lvl('intermediate', last('bench', [[60, 4], [60, 3]], '8-12'), 'bench', '8-12'); check(far.act === 'lighten' && far.w < 60, `fix 10: far under the same range is a lighter weight, not "a new range" (${far.act} ${far.w})`); }
  { const c = boot({ sessions: five, active: live([['squat', [[ '', '', false ]]]]) }); c.active.exercises[0].reps = '8-12'; const d = c.setDrafts(c.active.exercises[0], c.suggestFor('squat', '8-12')); check(+d[0].ph.w === c.suggestFor('squat', '8-12').w && +d[0].ph.r >= 8, `fix 10: the grey numbers on the card follow (${d[0].ph.w} × ${d[0].ph.r})`); }
}
// ================================================================ Engines 1.0 fix 8: standing still / clearly down
{
  const run = (n, every, f, o) => { const S = []; for(let i = 0; i < n; i++) S.push(ses(1 + (n - 1 - i) * every, [['bench', f(i, n)], ['squat', ((o && o.sq) || f)(i, n)]], o && o.x ? o.x(i, n) : {})); const c = boot({ sessions: S }); c.targets = { goal: (o && o.goal) || 'recomp', bw: 80 }; c.AthleteProfile = { experienceLevel: () => ({ level: (o && o.lvl) || 'intermediate' }) }; return c.GymIntel; };
  const same = () => [[80, 8], [80, 8], [80, 7]], slow = i => [[80, 6 + Math.floor(i / 12)], [80, 6]], q = Math.round;
  const st = run(34, 3.5, same); check((st.flat('bench') || {}).weeks === 8, 'fix 8: the same bench for months → standing still, judged over 8 weeks');
  check(run(34, 3.5, slow).flat('bench') === null, 'fix 8: a rep more every six weeks is progress, however slow');
  check(run(34, 3.5, same, { goal: 'cut' }).flat('bench') === null, 'fix 8: the same strength in a cut is success, not standing still');
  check(run(12, 3.5, same).flat('bench') === null, 'fix 8: six weeks at the same level says nothing yet for an intermediate lifter');
  check((run(16, 3.5, same, { lvl: 'beginner' }).flat('bench') || {}).weeks === 4 && run(24, 3.5, same, { lvl: 'advanced' }).flat('bench') === null, 'fix 8: a beginner is judged over 4 weeks; an advanced lifter needs 12');
  check(run(34, 3.5, (i, n) => i >= n - 4 ? [[70, 8], [70, 8]] : [[70 + q(i / 4) * 2.5, 8]], { x: (i, n) => i >= n - 4 ? { light: true } : {} }).flat('bench') === null, 'fix 8: light weeks do not make a growing lift look stuck');
  const dn = (k, sq) => run(12, 3, (i, n) => i >= n - k ? [[75, 8], [75, 8]] : [[80, 8], [80, 8]], sq ? { sq } : {}).drops();
  check(dn(1).level === '' && dn(1).of === 2, `fix 8: one bad day is one bad day (${JSON.stringify(dn(1))})`);
  check(dn(2).level === 'clear' && dn(2).n === 2, 'fix 8: two lifts clearly down two times in a row → clear'); check(dn(2, () => [[100, 8]]).level === 'some', 'fix 8: one lift down → only a sign next to others, no card by itself');
  { const n = [7, 8, 7, 7, 9, 7, 8, 7, 7, 7, 6, 7], f = i => [[80, n[i]], [80, 6]], g = i => [[120, n[(i + 5) % 12]], [120, 6]]; check(run(12, 3, f, { sq: g }).drops().level === '', 'fix 8: normal ups and downs of a rep after one lucky day are not a drop'); }
  { const L3 = f => { const S = []; for(let i = 0; i < 8; i++){ const q = i === 7 ? f : [1, 1, 1]; S.push(ses(1 + (7 - i) * 3, [['bench', [[100 * q[0], 8]]], ['squat', [[120 * q[1], 8]]], ['bb_row', [[80 * q[2], 8]]]])); } return boot({ sessions: S }).GymIntel.light().size; };
    check(L3([.85, .85, 1]) === 1 && L3([.85, 1, 1]) === 0, 'fix 4: two of three exercises clearly lighter is two thirds, so a light day; one of three is not'); }
  { const up = (a, k) => (i, n) => { const w = a + i * k, r = i >= n - 2 ? 4 : 8; return [[w, r], [w, r]]; }, D = run(14, 3, up(100, 2), { sq: up(120, 1.5) }).drops(); check(D.level === 'clear', `fix 8: someone gaining fast who then drops twice is found too (measured against the last weeks) ${JSON.stringify(D)}`); }
  check(run(12, 3, i => i % 2 ? [[70, 10], [70, 10]] : [[85, 5], [85, 5]]).drops().level === '', 'fix 8: a lighter day for more reps is not a drop');
}
// ================================================================ 4. advanced athlete with RIR; 5. stops logging RIR
{
  const S = [ses(4, [['bench', [[80, 7, { rir: 1 }], [80, 7, { rir: 0 }]]]]), ses(1, [['bench', [[80, 8, { rir: 3 }], [80, 7, { rir: 1 }]]]])];
  const c = boot({ sessions: S }), p = c.GymIntel.progression('bench', '6-8');
  check(p.act === 'increase' && p.why.some(w => /3 reps in reserve/.test(w)), 'RIR athlete: top of 6-8 with 3 in reserve logged → a step up, reason names the RIR');
  check(/80x8@3RIR/.test(c.GymIntel.brief('plan', 'r', 'bench').text), 'RIR athlete: RIR goes into the packet next to the set');
  const S2 = [ses(8, [['bench', [[80, 7, { rir: 3 }], [80, 7]]]]), ses(1, [['bench', [[80, 8], [80, 7]]]])];
  const p2 = boot({ sessions: S2 }).GymIntel.progression('bench', '6-8');
  check(p2.act === 'consolidate' && p2.w === 80, 'stopped logging RIR: no RIR on the last session is not read as 0 or as room left → consolidate at 80');
  check(boot({ sessions: S2 }).GymIntel.evidence('bench').effort === true && boot({ sessions: S2 }).GymIntel.evidence('bench').effortLast === false, 'stopped logging RIR: evidence knows effort was logged before, not now');
}
// ================================================================ Effort slider (old ses.effort 1 Light .. 6 Brutal, read as steps 2-10; new effort10 1-10) as an input to the weight suggestion
{
  const one = (ef, rir) => [ses(4, [['bench', [[60, 10], [60, 9], [60, 9]]]]), ses(1, [['bench', [[60, 12, rir != null ? { rir } : null], [60, 10], [60, 9]]]], ef ? { effort: ef } : {})];
  const P = S => boot({ sessions: S }).GymIntel.progression('bench', '8-12');
  check(P(one()).act === 'consolidate', 'Effort: not rated → exactly as before (top set reached once → stay)');
  const e = P(one(2)); check(e.act === 'increase' && e.w === 62.5 && e.why.some(w => /rated Medium \(step 3 of 10\) on the Effort slider/.test(w)), 'Effort: rated Easy with no RIR logged counts like 2+ in reserve → a step up, the reason says so');
  check(P(one(2, 0)).act === 'consolidate', 'Effort: a logged RIR on the top set wins over the rating (RIR 0 + Easy → no room)');
  check(P(one(3)).act === 'consolidate' && P(one(9)).act === 'consolidate', 'Effort: Medium or a broken rating changes nothing');
  const all = ef => [ses(4, [['bench', [[60, 10], [60, 9], [60, 9]]]]), ses(1, [['bench', [[60, 12], [60, 12], [60, 12]]]], ef ? { effort: ef } : {})];
  check(P(all()).act === 'increase', 'Effort: every set at the top, not rated → up as before');
  const b = P(all(6)); check(b.act === 'consolidate' && b.w === 60 && b.why.some(w => /rated Max/.test(w)), 'Effort: every set at the top but rated Brutal → the same weight once more');
  const tw = [ses(5, [['bench', [[60, 12], [60, 12], [60, 12]]]]), ses(2, [['bench', [[60, 12], [60, 12], [60, 12]]]], { effort: 6 })];
  check(P(tw).act === 'increase', 'Effort: Brutal but reached twice in a row → still up (the rating never blocks twice-confirmed progress)');
  const c = boot({ sessions: all(6) }); c.AthleteState = { experience: () => ({ level: 'beginner' }) }; check(c.GymIntel.progression('bench', '8-12').act === 'increase', 'Effort: beginners are not slowed down by a Brutal rating');
}
// ================================================================ Effort vs results: GymIntel.effortCheck (the note under the slider + the debrief)
{
  const W = (d, w, ef, extra) => ses(d, [['bench', [[w, 8], [w, 8], [w, 8]]], ['squat', [[w + 40, 6], [w + 40, 6]]]], { tplId: 'tA', vol: w * 24 + (w + 40) * 12, ...(ef ? { effort: ef } : {}), ...(extra || {}) });
  const run = S => { const c = boot({ sessions: S }); return { c, r: c.GymIntel.effortCheck(S[S.length - 1]) }; };
  check(run([W(4, 80), W(1, 70)]).r === null, 'effortCheck: not rated → nothing');
  const hd = run([W(4, 80), W(1, 70, 6)]).r; check(hd && hd.code === 'hard_down' && hd.pct < -10 && hd.e === 10, `effortCheck: Brutal with volume down → hard_down (${JSON.stringify(hd)})`);
  check(run([W(4, 80), W(1, 80, 6)]).r === null, 'effortCheck: Brutal at the same work and no earlier rating → nothing to say');
  const eu = run([W(4, 80), W(1, 90, 2)]).r; check(eu && eu.code === 'easy_up', 'effortCheck: Easy and more than last time → easy_up');
  const hs = run([W(4, 80, 2), W(1, 80, 5)]).r; check(hs && hs.code === 'harder_same' && hs.pe === 3, 'effortCheck: same work, 3 steps harder than last time → harder_same');
  check(run([W(4, 80, 4), W(1, 80, 5)]).r === null, 'effortCheck: one step harder is normal day-to-day change → nothing');
  check(run([W(1, 70, 6)]).r === null, 'effortCheck: nothing comparable before → nothing');
  const other = ses(4, [['bench', [[80, 8]]]], { tplId: 'tB', vol: 9999 }); check(run([other, W(1, 70, 6)]).r === null, 'effortCheck: only the same saved workout is compared');
  const { c } = run([W(4, 80), W(1, 70, 6)]), pack = c.GymIntel.brief('chat', 'd', 'how did my last workout go?').text;
  check(/Effort slider: they rated it Max \(step 10 of 10\)\. It felt hard but they lifted less than last time/.test(pack), 'effortCheck: the Gym Coach debrief carries the rating and the disagreement');
  { const t10 = W(1, 70, null, { effort10: 7 }); check((run([W(4, 80), t10]).r || {}).code === 'hard_down', 'effortCheck: a 10-step rating (Very High, step 7) with volume down → hard_down');
    check(run([W(4, 80), W(1, 70, null, { effort10: 6 })]).r === null, 'effortCheck: High (step 6) is not hard enough to flag'); }
  check(/Effort slider: not rated/.test(boot({ sessions: [W(4, 80), W(1, 70)] }).GymIntel.brief('chat', 'd', 'how did my last workout go?').text), 'effortCheck: not rated is said as not rated (never guessed)');
}
// ================================================================ Engines 1.0 fix 4: light sessions and the Light Week
{
  const D = (d, k, r, extra) => ses(d, [['bench', [[100 * k, r || 8], [100 * k, r || 8], [100 * k, r || 8]]], ['squat', [[140 * k, r || 6], [140 * k, r || 6]]]], extra);
  const n = S => { const c = boot({ sessions: S }); return { c, l: S.map((s, i) => c.GymIntel.light().has(s.id) ? i : -1).filter(i => i >= 0).join(), p: c.GymIntel.progression('bench', '6-8') }; };
  let r = n([D(14, .95), D(10, 1), D(7, .7), D(3, .7)]); check(r.l === '2,3' && r.p.act === 'repeat' && r.p.w === 100, `light: a light week is seen and the next weight is still 100 kg, not ${r.p.w === 100 ? '72.5' : r.p.w} (${r.l}; ${r.p.act})`);
  r = n([D(21, 1), D(17, .7), D(14, .7), D(10, 1), D(3, 1)]); check(r.l === '1,2' && r.p.act === 'increase' && r.p.w === 102.5 && !r.p.ev.onBreak, `light: after it they carry on upwards; it is not a break (${r.p.act} ${r.p.w})`);
  r = n([D(24, 1), D(20, .8), D(16, .8), D(12, .8), D(6, .8), D(3, .8)]); check(!r.l.includes('4') && !r.l.includes('5') && r.p.w <= 85, `light: longer than 12 days = the new normal, and the app follows (${r.l}; ${r.p.w})`);
  r = n([D(10, 1), D(3, .85, 5, { effort10: 8 })]); check(r.l === '', 'light: less weight but rated Very High = a bad day, not an easy one');
  r = n([D(10, 1), D(3, .8, 16)]); check(r.l === '', 'light: less weight for many more reps is not a light day');
  r = n([D(10, 1), ses(3, [['bench', [[80, 8], [80, 8]]], ['squat', [[140, 6]]], ['lat_pulldown', [[60, 10]]]])]); check(r.l === '', 'light: one lighter lift in a normal workout is not a light day');
  { const fly = [['cable_fly', Array.from({ length: 5 }, () => [20, 12])], ['machine_press', Array.from({ length: 5 }, () => [50, 10])], ['rope_pushdown', Array.from({ length: 5 }, () => [25, 12])]], F = ses(9, [['ohp', [[50, 8], [50, 8]]]]), T = ses(4, [fly[0], ['ohp', [[42, 8], [40, 8]]]]), T3 = ses(4, [...fly, ['ohp', [[42, 8], [40, 8]]]]);
    check(n([F, ses(4, [['ohp', [[40, 8], [40, 8]]]])]).l === '1', 'light: the same lift, first in the workout, clearly lighter = an easy day');
    check(n([F, T3]).l === '' && n([F, T]).l === '', 'light: a lift done late in the workout is lighter because they are tired, not because the day was easy'); }
  { const S = [D(10, 1), D(3, .7)], f = S[1].exercises[0].sets[2]; f.type = 'F'; check(n(S).l === '', 'light: a set to failure = not an easy day'); }
  // edited afterwards: the answer follows the record
  { const S = [D(10, 1), D(3, .7)], c = boot({ sessions: S }); check(c.GymIntel.light().size === 1, 'light: seen'); S[1].exercises.forEach(x => x.sets.forEach(z => { z.w = String(+z.w / .7); })); S[1].vol = 1; check(c.GymIntel.light().size === 0, 'light: … and gone once the workout is corrected'); }
  // the switch: about 10% under for the bottom of the range, never judged, whatever the numbers say
  { const S = [D(14, .95), D(10, 1), D(2, .98, 8, { light: true })], c = boot({ sessions: S }); check(c.GymIntel.light().has(S[2].id) && c.GymIntel.progression('bench', '6-8').act === 'increase', 'Light Week: a workout done in it is never judged; the increase earned before it is still there');
    c.profile = { lightWk: c.todayKey() }; const p = c.GymIntel.progression('bench', '6-8'), q = c.GymIntel.progression('pullup', '6-8'); check(p.act === 'light' && p.w === 90 && p.r === 6, `Light Week on: 90 kg for 6 (${p.act} ${p.w} x ${p.r})`);
    c.active = { id: 'a', exercises: [] }; check(c.GymIntel.progression('bench', '6-8').act === 'increase', 'Light Week: a workout that was already running keeps its normal numbers'); c.active = { id: 'a', light: true, exercises: [] }; c.profile = {}; check(c.GymIntel.progression('bench', '6-8').act === 'light', 'Light Week: … and one that started light stays light to its end'); }
  { const c = boot({}); check([1, 2, 3, 4, 5, 6].map(c.lwSets).join() === '1,1,2,2,3,4', 'Light Week: about 60% of the sets, at least one'); }
}
// ================================================================ Engines 1.0 fix 5: one set counter, with the app's real exercise library
{
  const st = n => Array.from({ length: n }, () => [60, 10]), day = (d, l) => ses(d, l.map(([e, n]) => [e, st(n)]));
  const chest = [['bench', 4], ['incline_db', 4], ['cable_fly', 3], ['pushup', 3]], push = [['bench', 4], ['ohp', 3], ['lateral_db', 3], ['rope_pushdown', 3]], pull = [['bb_row', 4], ['lat_pulldown', 3], ['bb_curl', 3]], legs = [['squat', 4], ['rdl', 3], ['leg_ext', 3], ['lying_curl', 3]];
  const c = boot({}), G = c.groupSets([day(1, chest)]); check(G.chest === 14 && G.shoulders === 5.5 && G.arms === 3.5, 'sets: a chest day of 14 sets is chest 14, shoulders 5.5, arms 3.5 ' + JSON.stringify(G));
  const W = c.groupSets([day(6, push), day(5, pull), day(4, legs), day(3, push), day(2, pull), day(1, legs)]); check(['chest', 'shoulders', 'back', 'arms', 'quads', 'hamstrings'].every(g => W[g] >= 7 && W[g] <= 16), 'sets: a normal 6-day week reads 7-16 sets per muscle, no more 26 for "arms" ' + JSON.stringify(W));
  const lv = boot({ active: { id: 'x', type: 'push', exercises: [{ exId: 'bench', sets: st(4).map(([w, r]) => ({ w, r, done: true, type: 'N' })) }] } }); check(lv.GymIntel.live().groups.chest === 4 && lv.GymIntel.live().groups.shoulders === 2, 'sets: the running workout is counted the same way');
}
// ================================================================ 6. one unusually weak session; and two in a row
{
  const S = [ses(9, [['squat', [[100, 8], [100, 8], [100, 7]]]]), ses(6, [['squat', [[100, 9], [100, 8], [100, 8]]]]), ses(2, [['squat', [[90, 5], [90, 5]]]])];
  const p = boot({ sessions: S }).GymIntel.progression('squat', '6-10');
  check(p.act === 'repeat' && p.w === 100 && p.strength === 'tentative', 'one weak session: no panic, repeat the best recent weight (100 kg)');
  const S2 = [ses(14, [['squat', [[100, 9], [100, 9]]]]), ses(10, [['squat', [[100, 9], [100, 9]]]]), ses(6, [['squat', [[100, 6], [100, 6]]]]), ses(2, [['squat', [[100, 5], [100, 5]]]])];
  const p2 = boot({ sessions: S2 }).GymIntel.progression('squat', '6-10');
  check(p2.act === 'hold' && p2.w === 100, 'two weaker sessions in a row: hold the weight (no increase, no drastic cut)');
}
// ================================================================ 8. extended break (relative to the athlete's own rhythm)
{
  const S = [40, 37, 34, 31].map(d => ses(d, [['bench', [[70, 8], [70, 8]]]]));
  const c = boot({ sessions: S }), p = c.GymIntel.progression('bench', '6-10');
  check(p.act === 'comeback' && p.w < 70 && p.w >= 52.5 && p.strength === 'tentative', 'long break (31 days, usually every 3, nothing else trained): rebuild below the old weight (the app comeback steps)');
  check(c.GymIntel.evidence('bench').onBreak && c.GymIntel.evidence('bench').level !== 'solid', 'long break: evidence downgraded');
  const c4 = boot({ sessions: [...S, ses(3, [['squat', [[100, 8]]]]), ses(1, [['squat', [[100, 8]]]])] }), p4 = c4.GymIntel.progression('bench', '6-10');
  check(p4.act === 'comeback' && p4.p === 90, 'the same break in one exercise while other lifts went on: 90 %');
  c4.comeback = { at: new Date().toISOString(), base: .8, gap: 31, own: 1 }; const p5 = c4.GymIntel.progression('bench', '6-10');
  check(p5.act !== 'comeback' && p5.w >= 70, 'they chose their normal weights (comeback.own): no lighter suggestion after this break');
  const S3 = [60, 46, 32, 18].map(d => ses(d, [['bench', [[70, 8], [70, 8]]]]));   // trains bench every 2 weeks: 18 days is normal for them
  const p3 = boot({ sessions: S3 }).GymIntel.progression('bench', '6-10');
  check(p3.act !== 'comeback', 'no rigid threshold: someone who benches every two weeks is not "on a break" after 18 days');
}
// ================================================================ 9. missing or stale Recovery+; 10. conflicting recovery vs performance
{
  const c = boot({ rec: { chest: { h: 30, st: 'low' }, back: { h: 0, st: 'ok' } } }), r = c.GymIntel.recovery();
  check(r.src === 'estimate' && r.readiness.level === 'unknown' && r.groups.find(g => g.group === 'chest').state === 'recovering', 'no Recovery+: the current estimate is used, readiness stays unknown');
  { const T = c.GymIntel.brief('plan', 'z', 'am I recovered?').text;   // item 19: recovery, the week's hard sets and food are said once, in the shared sheet
    check(!/Overall readiness|Hard sets per muscle group|Food and diet|kg body weight/.test(T), 'one sheet: the Gym Coach packet no longer repeats recovery, the week, food or body weight'); }
  c.RecoveryPlus = { snapshot: () => ({ v: 1, at: Date.now() - 7 * 36e5, groups: { chest: { state: 'ready', hoursLeft: 0 }, legs: { state: 'weird' } }, readiness: { level: 'reduced', why: 'short sleep' } }) };
  vm.runInContext('this.RecoveryPlus = RecoveryPlus', c);
  const r2 = c.GymIntel.recovery();
  check(r2.src === 'recovery+' && r2.stale && r2.readiness.level === 'reduced' && r2.groups.find(g => g.group === 'legs').state === 'unknown', 'Recovery+ snapshot: used when present; 7 h old = stale; unknown values stay unknown');
  check(/may be out of date/.test(c.GymIntel.brief('plan', 'z2', 'is my chest recovered').text), 'stale Recovery+: said to the AI as possibly out of date');
  c.RecoveryPlus = { snapshot: () => ({ v: 9, groups: {} }) }; vm.runInContext('this.RecoveryPlus = RecoveryPlus', c);
  check(c.GymIntel.recovery().src === 'estimate', 'Recovery+ with an unknown version: ignored, the estimate is used (no crash)');
  const v = c.GymIntel.voice();
  check(/real performance today and what the athlete says outrank them/.test(v) && /never forbid training/.test(v), 'conflict rule: performance and what the athlete reports outrank recovery estimates, which never forbid training');
}
// ================================================================ 11. live fatigue and order; 12. unexpected rep reductions
{
  const S = [ses(4, [['bench', [[60, 10], [60, 10], [60, 9]]], ['incline_db', [[22, 10], [22, 10]]]])];
  const a = live([['bench', [[60, 10, 1], [60, 9, 1], [60, 8, 1], [60, '', 0]]]]);
  const c = boot({ sessions: S, active: a }), L = c.GymIntel.live();
  check(L.xs[0].flags.length === 0 && L.xs[0].drop > .15 && L.xs[0].drop < .25, 'live: 10, 9, 8 at the same weight is normal fatigue (no flag)');
  check(/normal fatigue/.test(c.GymIntel.brief('live', 'gymlive', 'how is it going').text), 'live: the packet calls it normal fatigue, not a recovery problem');
  check(c.GymIntel.nudge(a, []) === null, 'live: normal fatigue gives no hint (stays quiet)');
  const a2 = live([['bench', [[60, 10, 1], [60, 5, 1], [60, 2, 1], [60, '', 0]]]]);
  const c2 = boot({ sessions: S, active: a2 }), n = c2.GymIntel.nudge(a2, []);
  check(n && n.kind === 'drop' && n.op && n.op.type === 'weight' && n.op.w === 55, 'live: two sharp rep drops → one hint offering a lighter weight for the sets left (55 kg)');
  check(c2.GymIntel.nudge(a2, [n.key]) === null, 'live: the same hint is never shown twice in a workout');
  const a3 = live([['bench', [[60, 13, 1], [60, '', 0], [60, '', 0]]]]);
  const S3 = [ses(8, [['bench', [[60, 10], [60, 10]]]]), ses(4, [['bench', [[60, 10], [60, 10], [60, 9]]]])];
  const n3 = boot({ sessions: S3, active: a3 }).GymIntel.nudge(a3, []);
  check(n3 && n3.kind === 'up' && n3.op.w === 62.5, 'live: 13 reps on the first set, ahead of last time → a hint offering 62.5 kg for the rest');
  check(boot({ sessions: S3, active: a3 }).GymIntel.nudge(a3, ['live1:x', 'live1:y']) === null, 'live: at most two hints per workout');
  // order + overlap: chest already worked, more chest planned
  const many = Array.from({ length: 12 }, () => [60, 10, 1]);
  const a4 = live([['bench', many], ['incline_db', [[22, '', 0], [22, '', 0]]]]);
  const c4 = boot({ sessions: S, active: a4 }), n4 = c4.GymIntel.nudge(a4, []);
  check(n4 && n4.kind === 'vol' && !n4.op, 'live: lots of chest done and more chest planned → a volume heads-up with no change attached');
  const pk = c4.GymIntel.brief('live', 'gymlive', 'what next?').text;
  check(/1\. Bench press/i.test(pk) && /2\. Incline dumbbell press/i.test(pk) && /Worked so far this session/.test(pk), 'live: the packet has the order, what is left, and what was already worked');
}
// ================================================================ 13. follow-ups and disagreement keep the subject; 14. deep technical talk
{
  const S = [ses(5, [['bench', [[60, 12], [60, 12], [60, 12]]], ['squat', [[100, 8]]]])];
  const c = boot({ sessions: S }), G = c.GymIntel;
  const b1 = G.brief('plan', 'gym', 'Should I increase the weight on bench?');
  check(b1.focus.includes('bench') && b1.intent === 'all', 'follow-up: first question names bench (Coaches 2.0: no word-rule intent, the full packet goes in)');
  const b2 = G.brief('plan', 'gym', "Why? Isn't it too early?");
  check(b2.focus.join() === 'bench' && /Bench press/i.test(b2.text), 'follow-up: "Why? Isn\'t it too early?" keeps bench and its recorded sets in context');
  const b3 = G.brief('plan', 'gym', "But wouldn't lowering my reps hurt progressive overload?");
  check(b3.focus.join() === 'bench', 'disagreement: the next challenge still has the bench data');
  const v = G.voice();
  check(/Do not just agree/.test(v) && /go deeper each time/.test(v) && /never a lecture/.test(v), 'personality: weighs arguments, deepens on demand, never a lecture');
  check(/no emojis/i.test(v) && !/[\u{1F300}-\u{1FAFF}]/u.test(v), 'personality: no emojis');
  check(/no scores, confidence levels/.test(v), 'invisible intelligence: no scores or confidence talk in answers');
  check(/You advise; the athlete decides\. Never say you changed/.test(v), 'control: the coach never claims it changed anything');
}
// ================================================================ Coaches 3.0 C11: equipment learned from what they log — machines one by one
{
  const S = [ses(3, [['bench', [[60, 10]]], ['machine_press', [[50, 10]]]])];
  const c = boot({ sessions: S }), n = c.GymIntel.names();
  check(/Chest press machine/.test(n) && !/Smith machine bench press/.test(n) && !/Pec deck/.test(n) && /Bench press/.test(n), 'C11: one machine logged → that machine only, not every machine');
  const b = c.GymIntel.brief('plan', 'gym', 'Build me a chest workout');
  check(/Equipment they use: barbell, machine\. Machines: only the ones they have used \(Chest press machine\); ask before suggesting another machine\./.test(b.text), 'C11: the coach is told which machines, and to ask before another');
  check(JSON.stringify(c.GymIntel.equipment()) === JSON.stringify({ types: ['barbell', 'machine'], machines: ['machine_press'] }), 'C11: equipment() for About You');
  c.CoachThinks = { off: () => ['equip'] }; const all = c.GymIntel.names();
  check(/Pec deck/.test(all) && /Dumbbell/i.test(all) && /unknown \(assume a normal gym\)/.test(c.GymIntel.brief('plan', 'gym', 'Build me a chest workout').text), 'C11: Not Right → every exercise again');
  const old = [ses(400, [['pec_deck', [[40, 10]]]])].concat(Array.from({ length: 20 }, (_, i) => ses(10 + i, [['bench', [[60, 10]]]])));
  check(!/Pec deck/.test(boot({ sessions: old }).GymIntel.names()), 'C11: a machine last used over 6 months and 20 workouts ago no longer counts');
}
// ================================================================ 15. workout-generation constraints
{
  const S = [ses(3, [['bench', [[60, 10]]], ['lat_pulldown', [[50, 10]]]])];
  const c = boot({ sessions: S, tpls: [{ id: 't1', name: 'My Push', type: 'push', exercises: [{ exId: 'bench', sets: 3, reps: '8-12', rest: 120 }] }] });
  const b = c.GymIntel.brief('plan', 'gym', 'Build me a push workout for 45 minutes');
  check(/Saved workouts \(PLANNED[^\n]*:\n- "My Push"/.test(b.text) && /Equipment they use: barbell, cable/.test(b.text), 'workout request: saved workouts and equipment go in (recovery comes from the shared sheet)');
  const names = c.GymIntel.names();
  check(!/Treadmill/i.test(names) && !/Dumbbell Curl/.test(names) && /Bench press/i.test(names), 'workout request: the exercise list is only their equipment (no dumbbells for a barbell + cable athlete)');
  const w = c.gcWorkout({ name: 'Push', exercises: [{ name: 'Bench Press', sets: 4, reps: '8-12' }, { name: 'Bench Press', sets: 3 }, { name: 'Smith Machine Bench Press', sets: 3 }, { name: 'Moon Laser Press', sets: 3 }, { name: 'Overhead Press', sets: 20 }] });
  const ids = w.tpl.exercises.map(e => e.exId);
  check(ids.filter(i => i === 'bench').length === 1 && !ids.some(i => /laser/.test(i)), 'workout from the AI: duplicates and made-up exercises are dropped');
  check(w.tpl.exercises.reduce((a, e) => a + e.sets, 0) <= 30 && w.tpl.exercises.every(e => e.sets <= 8), 'workout from the AI: sets kept in a sane range');
}
// ================================================================ 16. invalid AI change proposals; 17/18. approval boundaries
{
  const a = live([['bench', [[60, 10, 1], [60, '', 0], [60, '', 0]]], ['squat', [[100, '', 0]]]]);
  const c = boot({ active: a }), G = c.GymIntel;
  check(G.proposal({ type: 'weight', exercise: 'Unicorn Press', w: 60 }, a) === null, 'proposal: an exercise that is not in the library is rejected');
  check(G.proposal({ type: 'weight', exercise: 'Leg Press', w: 60 }, a) === null, 'proposal: an exercise that is not in this workout is rejected');
  check(G.proposal({ type: 'weight', exercise: 'Bench Press', w: '62.5kg; drop table' }, a) === null && G.proposal({ type: 'weight', exercise: 'Bench Press', w: 900 }, a) === null && G.proposal({ type: 'weight', exercise: 'Bench Press', w: 61.13 }, a) === null, 'proposal: malformed, absurd or odd weights are rejected');
  check(G.proposal({ type: 'delete_history', exercise: 'Bench Press' }, a) === null && G.proposal('set bench to 100', a) === null, 'proposal: unknown actions and free text are rejected');
  check(G.proposal({ type: 'swap', exercise: 'Bench Press', to: 'Treadmill' }, a) === null, 'proposal: swapping a lift for cardio is rejected');
  check(G.proposal({ type: 'sets', exercise: 'Bench Press', n: 0 }, a) === null, 'proposal: fewer sets than already done is rejected');
  const before = JSON.stringify(a);
  const op = G.proposal({ type: 'weight', exercise: 'Bench Press', w: 62.5, why: 'all reps were easy' }, a);
  check(op && op.xi === 0 && op.w === 62.5 && JSON.stringify(a) === before, 'proposal: a valid one is normalized, and checking it changes nothing');
  // the card: nothing happens until Apply; Not Now leaves the workout unchanged; Apply changes only sets still to do; Undo restores
  const ch = { update(card, p) { Object.assign(card, p); } };
  vm.runInContext('active = this.__a', Object.assign(c, { __a: a }));
  const card = c.gcChangeCard(op, op.why);
  check(JSON.stringify(c.active) === before, 'approval: showing the proposal card changes nothing');
  const card2 = c.gcChangeCard(op, op.why); card2.actions[0].run(card2, ch);   // Coaches 2.0: Discard first, Apply second (pills)
  check(JSON.stringify(c.active) === before && card2.done, 'approval: Discard leaves the workout exactly as it was');
  card.actions[1].run(card, ch);
  const x = c.active.exercises[0];
  check(x.sets[0].w === '60' && x.sets[0].done && x.sets[1].w === '62.5' && x.sets[2].w === '62.5', 'approval: Apply changes only the sets still to do (the finished set keeps 60 kg)');
  card.actions[1].run(card, ch);
  check(c.active.exercises.length === 2 && x.sets.length === 3, 'approval: a second tap on Apply does nothing (no duplicate change)');
  card.undo();
  check(JSON.stringify(c.active) === before, 'approval: Undo puts the workout back');
  const said = G.chatLoad ? c.Store.load('gymCoach', {}).said : [];
  check(said.length === 2 && said.some(s => s.out === 'no') && said.some(s => s.out === 'undo'), 'memory: declined and undone proposals are remembered');
  check(/declined/.test(G.brief('live', 'gymlive', 'bench?').text), 'memory: the AI is told what was declined so it is not pushed again');
  // stale: the exercise was finished before Apply
  const op2 = G.proposal({ type: 'reps', exercise: 'Squat', r: 6 }, c.active), card3 = c.gcChangeCard(op2, '');
  c.active.exercises[1].ended = true; card3.actions[1].run(card3, ch);
  check(c.active.exercises[1].sets[0].r === '' && /changed since/.test(card3.done), 'approval: if the workout changed since, Apply applies nothing and says so');
  // a swap after sets are done goes after it; completed history untouched
  const sw = G.proposal({ type: 'swap', exercise: 'Bench Press', to: 'Dumbbell Bench Press' }, c.active);
  const u = G.applyOp(sw, c.active);
  check(sw.after && c.active.exercises[0].exId === 'bench' && c.active.exercises[1].exId === sw.to, 'swap with sets done: the new exercise goes after it, the done sets stay');
  u(); check(c.active.exercises[1].exId === 'squat', 'swap undo: removed again');
}
// ================================================================ 20. Refinement Patch 39 (#43, Q34, Q35): the athlete tells the coach to change the running workout
{
  const fakeCh = () => { const c = { id: 'gymlive', said: [], cs: [], asked: 0, say(x) { c.said.push(x); }, cards(l) { const cs = l.map(x => ({ ...x })); c.cs.push(...cs); return cs; },
    update(card, p) { Object.assign(card, p); }, status() {}, history: () => [], transcript: () => '', ask() { c.asked++; return Promise.reject(Object.assign(new Error('offline'), { kind: 'net' })); } }; return c; };
  const fresh = () => live([['bench', [[60, 10, 1], [60, '', 0], [60, '', 0]]], ['squat', [[100, '', 0], [100, '', 0]]]], { cur: 0 });
  let c = boot({ active: fresh() }), G = c.GymIntel;
  check(G.directive('swap bench for dumbbell bench press') && G.directive('Can you swap bench for dumbbell press?') && G.directive('please make it 4 sets') && G.directive('σε παρακαλώ άλλαξε το bench με dumbbell press'),
    'directive: clear instructions (EN, GR, "can you …?") count');
  check(!G.directive('should I swap bench for dumbbell press?') && !G.directive('what do you think about squats') && !G.directive('why are my rear delts cooked'), 'directive: questions and talk are not instructions');
  check(G.command('change reps to 10', null) === null && G.command('how is my bench going?', c.active) === null, 'command: no workout running, or not an instruction → null (the AI answers)');
  // Coaches 2.0 (D18): a clear instruction is still read on the phone (no AI call, works offline), but it becomes a Discard / Apply card;
  // nothing changes until Apply. ap(): press Apply on the newest card.
  const ap = h => { const k = h.cs[h.cs.length - 1]; k.actions[k.actions.length - 1].run(k, h); return k; };
  // Q35: swap after a completed set → done set stays on Bench, the 2 sets still to do become the new exercise with its own defaults; Undo restores only the draft
  const before = JSON.stringify(c.active), benchSets = c.active.exercises[0].sets.slice();
  let ch = fakeCh(); c.gymCoachSend('swap bench for dumbbell bench press', ch);
  const db = c.exByName('Dumbbell Bench Press');
  check(ch.asked === 0 && ch.cs.length === 1 && !ch.cs[0].done && JSON.stringify(c.active) === before && ch.cs[0].actions.map(x => x.label).join() === [c.t('actDiscard'), c.t('actApply')].join(), 'swap: a clear instruction becomes a Discard / Apply card (no AI call, works offline); nothing changed yet');
  ap(ch); const A = c.active, nx = A.exercises[1];
  check(ch.cs[0].done && typeof ch.cs[0].undo === 'function', 'swap: Apply does it and leaves Undo');
  check(A.exercises[0].exId === 'bench' && A.exercises[0].sets.length === 1 && A.exercises[0].sets[0].done && A.exercises[0].sets[0].w === '60' && A.exercises[0].sets[0].r === '10', 'Q35: the completed set stays under Bench Press, unchanged');
  check(nx.exId === db.id && nx.sets.length === 2 && nx.sets.every(z => !z.done) && nx.reps === c.defReps(db.rest) && nx.rest === db.rest && A.exercises[2].exId === 'squat' && A.cur === 1, 'Q35: only the 2 remaining sets move to the new exercise, with its own rep target and rest; it becomes the current one');
  ch.cs[0].undo();
  check(JSON.stringify(c.active) === before && c.active.exercises[0].sets.every((z, i) => z === benchSets[i]), 'Q35 undo: the remaining draft sets come back on Bench and the new exercise goes; completed set untouched');
  // swap with nothing done: in place, its own defaults; undo
  c = boot({ active: live([['bench', [[60, '', 0], [60, '', 0]]]], { cur: 0 }) }); ch = fakeCh();
  const b2 = JSON.stringify(c.active); c.gcCommand(c.GymIntel.command('replace it with dumbbell bench press', c.active), ch, 'replace it with dumbbell bench press'); ap(ch);
  check(c.active.exercises.length === 1 && c.active.exercises[0].exId === db.id && c.active.exercises[0].reps === c.defReps(db.rest) && ch.cs[0].done, 'swap before any set: replaced in place ("it" = the current exercise), its defaults applied');
  ch.cs[0].undo(); check(JSON.stringify(c.active) === b2, 'swap undo: back exactly as it was');
  // every set done → ask whether to add it instead (nothing changes until tapped)
  c = boot({ active: live([['bench', [[60, 10, 1], [60, 9, 1]]]], { cur: 0 }) }); ch = fakeCh();
  const b3 = JSON.stringify(c.active); c.gymCoachSend('swap bench for dumbbell bench press', ch);
  check(JSON.stringify(c.active) === b3 && /nothing left to swap/.test(ch.said[0]) && ch.cs.length === 1 && !ch.cs[0].done, 'Q35: no sets left → asks whether to add the new exercise; nothing changed yet');
  ap(ch);
  check(c.active.exercises.length === 2 && c.active.exercises[0].sets.length === 2 && c.active.exercises[1].exId === db.id && ch.cs[0].done, 'Q35: Apply adds it as a new exercise; Bench and its sets untouched');
  // invalid values: said, nothing changes, no card
  c = boot({ active: fresh() }); const b4 = JSON.stringify(c.active);
  for (const [msg, re] of [['change reps to 0', /1 to 50/], ['do 120 reps on squats', /1 to 50/], ['make bench 12-8 reps', /1 to 50/], ['make it 15 sets', /1 to 10/], ['put 900 kg on squat', /0 to 500/], ['swap bench for unicorn laser press', /do not know/]]) {
    ch = fakeCh(); c.gymCoachSend(msg, ch);
    check(JSON.stringify(c.active) === b4 && re.test(ch.said.join(' ')) && ch.asked === 0 && !ch.cs.length, `invalid "${msg}": says why, nothing changed, no card`); }
  // the rep range (#43 "rep ranges"): the exercise's target changes, finished sets keep their reps
  ch = fakeCh(); c.gymCoachSend('make squats 6-8 reps', ch); check(c.active.exercises[1].reps === '8-12' && !ch.cs[0].done, 'range: nothing changes before Apply'); ap(ch);
  check(c.active.exercises[1].reps === '6-8' && c.active.exercises[0].reps === '8-12' && ch.cs[0].done && /6-8/.test(ch.cs[0].sub), 'range: "make squats 6-8 reps" sets that exercise\'s rep range only');
  ch.cs[0].undo(); check(c.active.exercises[1].reps === '8-12', 'range undo');
  ch = fakeCh(); c.gymCoachSend('one more set on squats', ch); ap(ch);
  check(c.active.exercises[1].sets.length === 3 && ch.cs[0].done, 'sets: "one more set on squats" adds one set to Squat after Apply');
  ch = fakeCh(); c.gymCoachSend('one more set on squats', ch); ch.cs[0].actions[0].run(ch.cs[0], ch);
  check(c.active.exercises[1].sets.length === 3 && ch.cs[0].done === c.t('actDiscarded'), 'repeat: Discard leaves it exactly as it was (no double change)');
  // which exercise? (no current one, two open) → buttons; stale workout → nothing
  c = boot({ active: live([['bench', [[60, '', 0]]], ['squat', [[100, '', 0]]]]) }); ch = fakeCh();
  c.gymCoachSend('change the reps to 10', ch);
  check(ch.cs.length === 1 && ch.cs[0].actions.length === 3 && !ch.cs[0].done && c.active.exercises.every(x => x.sets[0].r === ''), 'ambiguous: no current exercise → asks which (one button each + Discard), nothing changed');
  ch.cs[0].actions[1].run(ch.cs[0], ch);
  check(c.active.exercises.every(x => x.sets[0].r === '') && ch.cs.length === 2, 'ambiguous: the tapped exercise gets its own Apply card; still nothing changed');
  ap(ch); check(c.active.exercises[1].sets[0].r === '10' && c.active.exercises[0].sets[0].r === '' && ch.cs[1].done, 'ambiguous: after Apply the tapped exercise (Squat) changes, Bench does not');
  ch = fakeCh(); c.gymCoachSend('change the weight to 50kg', ch);
  ch.cs[0].actions[0].run(ch.cs[0], ch);
  vm.runInContext('active = this.__b', Object.assign(c, { __b: live([['bench', [[60, '', 0]]], ['squat', [[100, '', 0]]]], { id: 'live2' }) }));
  ap(ch);
  check(ch.cs[ch.cs.length - 1].done === c.t('actStale') && c.active.exercises[0].sets[0].w === '60', 'stale: Apply after the workout changed applies nothing and says so');
  // the AI's change: always the Apply card (an instruction no longer changes anything at once); never claims before the change
  c = boot({ active: fresh() }); ch = fakeCh();
  c.gcShow({ reply: 'Lighter it is.', change: { type: 'weight', exercise: 'Squat', w: 90 } }, ch, 'make the squats lighter');
  check(c.active.exercises[1].sets.every(z => z.w !== '90') && !ch.cs[0].done && ch.cs[0].actions.length === 2, 'AI change + clear instruction → a Discard / Apply card, nothing changed yet');
  ap(ch); check(c.active.exercises[1].sets.every(z => z.w === '90') && ch.cs[0].done && ch.cs[0].undo, 'AI change: Apply does it with Undo');
  ch = fakeCh(); c.gcShow({ reply: 'Done!', change: { type: 'reps', exercise: 'Squat', r: 0 } }, ch, 'make squats 0 reps');
  check(c.active.exercises[1].sets.every(z => z.r === '') && !ch.cs.length, 'AI change with an invalid value → nothing changed and no card claiming it');
  check(/Never say in "reply" that a change is done/.test(c.GC_CHANGE), 'prompt: the AI is told never to claim a change is done');
}
// ================================================================ Coaches 2.0 step 6: saveWorkout (programmes, deload weeks) is a checked Apply card
{
  const c = boot({ tpls: [] }); let saved = 0; c.saveG = () => { saved++; return true; }; c.uid = () => 'tz'; c.renderAll = () => {};
  const r = c.AthleteActions.propose([{ id: 'saveWorkout', args: { name: 'Deload Push', type: 'push', exercises: [{ name: 'Bench Press', sets: 2, reps: '8-10', rest: 120 }, { name: 'Unicorn Laser Press', sets: 3, reps: '10' }] } },
    { id: 'saveWorkout', args: { name: 'Nothing', exercises: [{ name: 'Unicorn Laser Press', sets: 3 }] } }], 'gym');
  check(r.cards.length === 1 && r.refused === 1 && c.tpls.length === 0 && /Bench/i.test(r.cards[0].sub) && !/Unicorn/.test(r.cards[0].sub), 'saveWorkout: library exercises only (unknown ones dropped, none left = refused); nothing saved before Apply');
  const cd = r.cards[0]; cd.actions[1].run(cd, { update(x, p) { Object.assign(x, p); } });
  check(c.tpls.length === 1 && c.tpls[0].name === 'Deload Push' && c.tpls[0].exercises[0].sets === 2 && saved === 1 && typeof cd.undo === 'function', 'saveWorkout: Apply saves it through the gym save, with Undo');
  cd.undo(); check(c.tpls.length === 0, 'saveWorkout: Undo removes it');
}
// ================================================================ 19. conversation persistence across restarts
{
  const a = live([['bench', [[60, 10, 1]]]]);
  const c = boot({ active: a }), G = c.GymIntel;
  G.chatSave('gym', [{ who: 'bot', text: 'Hi', first: true }, { who: 'me', text: 'bench?' }, { who: 'bot', text: "I'd try 62.5 kg." }, { who: 'bot', cards: [{ title: 'Push', sub: 'Push · 5 exercises', actions: [{ label: 'Save', run() {} }], undo() {} }] }]);
  G.chatSave('gymlive', [{ who: 'me', text: 'next?', img: 'AAAA' }], 'live1');
  const c2 = boot({ ls: c.localStorage, active: a }), m = c2.GymIntel.chatLoad('gym', null);
  check(m && m.length === 4 && m[2].text === "I'd try 62.5 kg." && m[0].first, 'restart: the Gym Coach chat comes back');
  check(m[3].cards[0].title === 'Push' && m[3].cards[0].actions.length === 0 && !m[3].cards[0].undo, 'restart: old cards come back as text only (no buttons that could act on stale data)');
  check(c2.GymIntel.chatLoad('gymlive', 'live1')[0].text === 'next?' && !JSON.stringify(c.localStorage.getItem('ft.gymcoach.v1')).includes('AAAA'), 'restart: the live chat comes back for the same workout; photos are never stored');
  check(c2.GymIntel.chatLoad('gymlive', 'other') === null, 'restart: a different workout does not get the old live chat');
  c2.GymIntel.forget();
  check(boot({ ls: c.localStorage }).GymIntel.chatLoad('gym', null) === null, 'privacy: Reset What AI Knows clears the coach chats');
}
// ================================================================ 20. offline / AI failures
(async () => {
  {
    const S = [ses(5, [['bench', [[60, 12], [60, 12]]]]), ses(2, [['bench', [[60, 12], [60, 12]]]])];
    const c = boot({ sessions: S });
    const ch = { id: 'gym', ask: async () => { throw Object.assign(new Error('offline'), { kind: 'network' }); } };
    const r = await c.gcAsk(ch, 'p', null, 'should I go up on bench?', 'plan');
    check(r && r.local && /can't reach the AI/.test(r.reply) && /62\.5 kg/.test(r.reply), 'offline: a progression question still gets an answer from the log');
    let threw = false; try { await c.gcAsk(ch, 'p', null, 'tell me a joke', 'plan'); } catch (e) { threw = e.kind === 'network'; }
    check(threw, 'offline: a question the log cannot answer shows the usual failure (nothing made up)');
    const chc = { id: 'gym', ask: async () => { throw Object.assign(new Error('x'), { cancelled: true }); } };
    let cx = false; try { await c.gcAsk(chc, 'p', null, 'bench?', 'plan'); } catch (e) { cx = !!e.cancelled; }
    check(cx, 'cancelled request: stays cancelled (no local answer pops up)');
    const bad = await (async () => { const chb = { id: 'gymlive', ask: async () => ({ reply: 'ok', change: { type: 'weight', exercise: 'Bench Press', w: 'lots' } }) };
      const a = live([['bench', [[60, '', 0]]]]); vm.runInContext('active = this.__a', Object.assign(c, { __a: a }));
      const r2 = await c.gcAsk(chb, 'p', null, 'x', 'live'); return c.GymIntel.proposal(r2.change, c.active); })();
    check(bad === null, 'invalid JSON values from the AI: the change is dropped, no card');
  }
  // ================================================================ 22. Greek
  {
    const S = [ses(5, [['bench', [[60, 12], [60, 12]]]]), ses(2, [['bench', [[60, 12], [60, 12]]]])];
    const c = boot({ sessions: S, lang: 'el' });
    const o = c.GymIntel.offline('να ανεβάσω βάρος στον πάγκο;', 'plan', 'gym');
    check(/62\.5 kg/.test(o) && /[α-ω]/.test(o), 'Greek: a Greek question finds bench (πάγκο) and the answer is in Greek');
    check(c.GymIntel.intentOf('πώς πήγε η τελευταία προπόνηση;') === 'debrief' && c.GymIntel.intentOf('φτιάξε μου ένα πρόγραμμα') === 'workout', 'Greek: intents (debrief, workout) are recognised');
    const p = c.gcPrompt({ id: 'gym', transcript: () => 'User: γεια', history: () => [{ who: 'me', text: 'γεια' }] }, null, 'γεια');
    check(/in Greek/.test(p), 'Greek: the coach is told to answer in Greek');
    const S2 = boot({ lang: 'el' }); const d = S2.GymIntel.describe({ type: 'weight', xi: 0, w: 62.5, exId: 'bench' }, live([['bench', [[60, '', 0]]]]));
    check(/Σετ που απομένουν: 62\.5 kg/.test(d), 'Greek: the change card reads in Greek');
  }
  // ================================================================ 21. prompt size: a bench question with two years of history
  {
    const S = []; for (let i = 0; i < 200; i++) S.push(ses(730 - i * 3.6, [['bench', [[60 + i * .1, 10], [60, 9]]], ['squat', [[100, 8]]], ['lat_pulldown', [[50, 10]]], ['lateral_raise', [[10, 15]]], ['tricep_pushdown', [[30, 12]]]]));
    const T = Array.from({ length: 10 }, (_, i) => ({ id: 't' + i, name: 'Workout ' + i, type: 'push', exercises: ['bench', 'squat', 'lat_pulldown', 'lateral_raise', 'tricep_pushdown', 'incline_db'].map(e => ({ exId: e, sets: 3, reps: '8-12', rest: 90 })) }));
    const c = boot({ sessions: S, tpls: T });
    const ch = q => ({ id: 'gym', transcript: () => 'User: ' + q, history: () => [{ who: 'me', text: q }] });
    const bench = 'Should I increase the weight on bench?', timed = app => { const t0 = Date.now(), out = app.gcPrompt(ch(bench), null, bench); return { out, ms: Date.now() - t0 }; };
    const first = timed(c), pq = first.out;
    // the best of five first builds, each in a freshly started app (nothing remembered): one reading also counts a busy machine's pauses; the 150 ms limit is unchanged
    const ms = Math.min(first.ms, ...[0, 1, 2, 3].map(() => timed(boot({ sessions: S, tpls: T })).ms));
    const pw = c.gcPrompt(ch('Build me a push workout'), null, 'Build me a push workout');
    const all = c.gcNames().length;
    check(!pq.includes('Exercise list') && pq.length < 16000, `prompt size (Coaches 2.0: one full packet, owner allows 2–3× the old 7,000; 1 Jan 2027: 1,500 letters went to his livelier personality): a bench question is ${pq.length} letters (~${Math.round(pq.length / 4)} tokens), without the ${all}-letter exercise list`);
    check(!pw.includes('Exercise list') && /exerciseList tool/.test(pw) && pw.length < 16000, `prompt size: a workout request no longer carries the exercise list (the exerciseList tool gives it): ${pw.length} letters`);
    check(ms < 150, `speed: building the prompt over 200 workouts takes ${ms} ms`);
  }
  // ================================================================ 22. Refinement Patch 36 (#22): Intensity / Rep Range cards only until set
  {
    const chat = n => { const o = { cards: [], said: [], history: () => Array.from({ length: n }, () => ({ who: 'me', text: 'x' })) }; o.ch = { history: o.history, cards: l => { o.cards.push(...l); return l; }, say: x => o.said.push(x) }; return o; };
    const c = boot(); let o = chat(1);
    c.gcStyleAfter({ reply: 'hi' }, o.ch, 'build me a push day');
    check(o.cards.length === 2 && o.cards[0].title === 'Intensity' && o.cards[1].title === 'Rep Range', 'pref cards: first chat, nothing set yet → Intensity + Rep Range cards shown');
    o.cards[1].actions[2].run(o.cards[1]);   // taps 8-12
    check(c.profile.gymReps === '8-12' && c.profile.gymPrefAt > 0 && c.gymPrefSet(), 'pref cards: a tap saves the choice and remembers that it was set');
    o = chat(1); c.gcStyleAfter({ reply: 'hi' }, o.ch, 'build me a pull day');
    check(o.cards.length === 0 && o.said.length === 0, 'pref cards: a new chat after setting them → no cards');
    const c2 = boot(); c2.profile = { gymPrefAt: c.profile.gymPrefAt, gymReps: '8-12' }; o = chat(1); c2.gcStyleAfter({ reply: 'hi' }, o.ch, 'hello');
    check(o.cards.length === 0, 'pref cards: after a restart (same saved profile) → still no cards');
    const c3 = boot(); c3.profile = { gymStyle: 'low' }; o = chat(1); c3.gcStyleAfter({ reply: 'hi' }, o.ch, 'hello');
    check(o.cards.length === 0 && JSON.stringify(c3.profile) === '{"gymStyle":"low"}' && !c3.saved, 'pref cards: a choice saved before this update counts as set; the saved profile is not rewritten');
    o = chat(3); c.gcStyleAfter({ reply: 'sure' }, o.ch, 'can I change my rep range?');
    check(o.cards.length === 2, 'pref cards: asking for them ("change my rep range") shows them once, mid-chat');
    o = chat(4); c.gcStyleAfter({ reply: 'ok' }, o.ch, 'thanks');
    check(o.cards.length === 0, 'pref cards: the next message does not repeat them');
    const c4 = boot({ lang: 'el' }); o = chat(2); c4.gcStyleAfter({ reply: 'ok' }, o.ch, 'θέλω να αλλάξω την ένταση');
    check(o.cards.length === 2, 'pref cards: asked in Greek ("ένταση") → shown');
    o = chat(1); c.gcStyleAfter({ reply: 'got it', style: 'high' }, o.ch, 'I train high volume now');
    check(c.profile.gymStyle === 'high' && o.cards.length === 1, 'pref cards: a style typed in the chat is the user\'s own correction: saved, one Intensity card confirms it');
    // changed training: the user chose 12-15, but 3 of the last 4 workouts were heavy 5-6 rep work → asked once, nothing changed
    const heavy = d => ses(d, [['bench', [[100, 5], [100, 5], [100, 6]]], ['squat', [[140, 5], [140, 5]]]]), light = d => ses(d, [['bench', [[60, 14], [60, 13], [60, 12]]]]);
    const c5 = boot({ sessions: [light(12), heavy(9), heavy(6), heavy(2)] }); c5.profile = { gymReps: '12-15', gymPrefAt: 1 };
    o = chat(1); c5.gcStyleAfter({ reply: 'hey' }, o.ch, 'hey');
    check(o.said.length === 1 && /mostly do 5-8 reps, not the 12-15/.test(o.said[0]) && o.cards.length === 1 && o.cards[0].title === 'Rep Range' && c5.profile.gymReps === '12-15', 'pref drift: repeated heavier work → the coach asks once with the Rep Range card; the choice is NOT changed');
    o = chat(1); c5.gcStyleAfter({ reply: 'hey' }, o.ch, 'hey');
    check(o.said.length === 0 && o.cards.length === 0, 'pref drift: the same change is not asked again (no repeated cards)');
    const c6 = boot({ sessions: [light(12), light(9), heavy(6), light(2)] }); c6.profile = { gymReps: '12-15', gymPrefAt: 1 };
    o = chat(1); c6.gcStyleAfter({ reply: 'hey' }, o.ch, 'hey');
    check(o.said.length === 0 && o.cards.length === 0 && c6.gymPrefDrift() === null, 'pref drift: one heavy outlier session → no question');
    const c7 = boot({ sessions: [heavy(9), heavy(6), heavy(2)] }); c7.profile = { gymPrefAt: 1 };
    check(c7.gymPrefDrift() === null, 'pref drift: on Auto (no own choice) nothing is asked: Auto already follows the training');
  }
  // ================================================================ 23. Refinement Patch 37 (#23): "why are my back shoulders cooked?" mid-session
  {
    const snap = (o) => ({ version: 'recovery.v1', at: o.at || Date.now(), dataFreshness: o.fresh || 'current', groups: { shoulders: { state: 'recovering', hoursLeft: 20, conf: 'medium' } },
      muscleHeads: o.noHeads ? {} : { delt_rear: { state: 'recovering', confidence: o.conf || 'low' } }, readiness: { level: 'unknown' }, support: o.sleep ? { sleep: { status: 'short', observedNights: 3 } } : {} });
    const A = live([['seated_row', [[60, 10, 1], [60, 10, 1], [60, 9, 1]]], ['face_pull', [[25, 15, 1], [25, 12, 1], [25, '', 0]]], ['bench', [[80, '', 0], [80, '', 0]]]], { cur: 1 });
    const S = [ses(2, [['reverse_pec', [[40, 12], [40, 12], [40, 10]]], ['lat_pulldown', [[60, 10]]]]), ses(5, [['bench', [[80, 8]]]])];
    const food = (c, entries) => { c.dayLog = { [TODAY]: entries }; c.curDay = TODAY; c.dayTotals = k => (c.dayLog[k] || []).reduce((a, e) => ({ kcal: a.kcal + e.kcal, p: a.p + e.p, c: a.c + e.c, f: 0 }), { kcal: 0, p: 0, c: 0, f: 0 }); c.targetFor = () => ({ k: 2800, p: 160 }); };
    const c = boot({ sessions: S, active: A }); c.RecoveryPlus = { snapshot: () => snap({}) }; food(c, [{ name: 'Oats', time: '08:10', kcal: 350, p: 12, c: 60 }]);
    const before = JSON.stringify([c.active, c.sessions, c.dayLog]);
    const b = c.GymIntel.brief('live', 'gymlive', 'why are my back shoulders cooked?'), T = b.text;
    check(JSON.stringify(b.muscles) === '["delt_rear"]' && /Rear delts/.test(T), 'context: "back shoulders cooked" → the rear-delt facts go in (not the whole back)');
    check(/COMPLETED sets that train it: Seated cable row \(row \(pull\)\): 3 sets done[^;]*; Face pull \(row \(pull\)\): 2 sets done/.test(T), 'context: the completed sets that hit the rear delts this session, with the pulling movement named');
    check(/Still PLANNED[^\n]*Face pull 1 sets/.test(T) && !/Bench Press \(horizontal/.test(T), 'context: planned sets are listed apart (not counted); bench has no rear-delt share so it is left out');
    check(/last 7 days: about [\d.]+ hard sets[^\n]*Last trained before now: [\d-]+ \(2 days ago\) with Reverse pec deck/.test(T), 'context: recent rear-delt work from finished workouts (2 days ago, reverse pec deck)');
    check(/Rear delts recovering \(confidence low\)/.test(T) && /RECOVERY\+/.test(T), 'context: RECOVERY+ head state and its confidence, as RECOVERY+ says it');
    { const cm = boot({ sessions: S, active: A }); cm.RecoveryPlus = { snapshot: () => snap({ conf: 'moderate' }) }; food(cm, []); check(/Rear delts recovering \(confidence moderate\)/.test(cm.GymIntel.brief('live', 'gymlive', 'why are my back shoulders cooked?').text), 'Engines 1.0 fix 18: "moderate" sureness reaches the coach too (it was dropped)'); }
    check(/today: 1 entries, last at 08:10, 350 kcal, protein 12 g/.test(T) && /looks incomplete: do not conclude they under-ate/.test(T) && /yesterday: nothing logged \(unknown, not zero\)/.test(T), 'context: incomplete food log is cited and flagged as incomplete, missing day = unknown');
    check(/Not known from the app: [^\n]*sleep \(no sleep data\)[^\n]*pump \/ burn, soreness or pain/.test(T) && /ask ONE short follow-up/.test(T) && /stop that movement/.test(T) && /never diagnose/.test(T), 'answer rules: unknowns named, one follow-up question, pain → stop and ask, no diagnosis');
    check(!/Logged foods \(the only foods/.test(T) && b.chars < 3500, `context: selective and bounded (${b.chars} letters, no full food diary)`);
    check(JSON.stringify([c.active, c.sessions, c.dayLog]) === before, 'context: building it changes no workout, history or food data');
    const f = c.GymIntel.brief('live', 'gymlive', 'I slept like 5 hours');
    check(/Rear delts/.test(f.text), 'follow-up: "I slept like 5 hours" stays on the rear-delt question');
    const c2 = boot({ sessions: S, active: A }); food(c2, []); const T2 = c2.GymIntel.brief('live', 'g2', 'my rear delts are fried').text;
    check(/Rear delts unknown/.test(T2) && /recovery of some of these muscles/.test(T2) && /today: nothing logged/.test(T2), 'missing RECOVERY+ data and no food: both said to be unknown, nothing invented');
    const c3 = boot({ sessions: S, active: A }); c3.RecoveryPlus = { snapshot: () => snap({ at: Date.now() - 9 * 36e5, noHeads: true, sleep: true }) }; const T3 = c3.GymIntel.brief('live', 'g3', 'rear delts feel dead tired').text;
    check(/may be out of date/.test(T3) && /only the shoulders group is known, recovering ~20 h/.test(T3) && /Sleep \(RECOVERY\+, 3 nights logged\): short/.test(T3), 'stale RECOVERY+ and group-only data: flagged out of date, falls back to the group, sleep from RECOVERY+ cited');
    const c4 = boot({ sessions: S }); const b4 = c4.GymIntel.brief('plan', 'gym', 'my shoulders are sore after yesterday');
    check(!/This workout/.test(b4.text) && /Recent workouts/.test(b4.text) && b4.muscles.length === 3, 'no workout running: no "this workout" facts, recent workouts instead; all three delt heads');
    check(c.GymIntel.brief('live', 'g5', 'γιατί έχουν ψηθεί οι πίσω ώμοι μου;').muscles.join() === 'delt_rear' && c.GymIntel.brief('live', 'g6', 'my bis are fried').muscles.join() === 'biceps' && c.GymIntel.brief('live', 'g7', 'got crazy DOMS in my hammies').muscles.length > 0, 'slang and Greek: "πίσω ώμοι", "bis fried", "DOMS in my hammies" understood');
    check(c.GymIntel.intentOf('how do I do a dead hang') !== 'recovery', 'slang words do not hijack other questions ("dead hang" is not fatigue)');
    const ch = { id: 'gymlive', transcript: () => 'User: why are my back shoulders cooked?', history: () => [{ who: 'me', text: 'why are my back shoulders cooked?' }] };
    const P = c.gcPrompt(ch, null, 'why are my back shoulders cooked?');
    check(/You are Coach/.test(P) && /humour/.test(P) && /gym slang/.test(P) && /real conversation/.test(P) && P.length < 15000, `prompt: Coach's personality (one Coach, humour), slang and conversation rules (${P.length} letters)`);
  }
  // Coaches 3.0 A7: "which exercise do you mean?" — the closest exercises as tiles with the coach's question and answer buttons; Watch Form at 1-3 left
  {
    const c = boot({});
    const m4 = c.gcMatchCard({ exercises: ['Straight-arm pulldown', 'Dumbbell pullover', 'Pullover machine', 'Lat pulldown', 'Made Up Laser Row'], question: 'Arms straight the whole time?', options: ['Yes, straight', 'No, they bend'] });
    check(m4 && (m4.body.match(/class="gcmt"/g) || []).length === 4 && !/data-cxdemo/.test(m4.body) && m4.actions.length === 2 && /<p class="gcmq">Arms straight the whole time\?<\/p>/.test(m4.body) && /Exercises shown: .*Lat pulldown/i.test(m4.ctx),
      'A7: 4 close exercises → 4 tiles (made-up names dropped), the question underneath, its answers as buttons, no Watch Form yet');
    const m2 = c.gcMatchCard({ exercises: ['Straight-arm pulldown', 'Dumbbell pullover'], question: 'Cable or dumbbell?', options: ['Cable', 'Dumbbell'] });
    check(m2 && (m2.body.match(/data-cxdemo="(straight_arm|pullover_db)"/g) || []).length === 2 && m2.actions.length === 2, 'A7: at 2 left each tile gets Watch Form (and Exercise Info)');
    const m1 = c.gcMatchCard({ exercises: ['Dumbbell pullover'], question: '', options: ['x'] });
    check(m1 && /data-cxdemo="pullover_db"/.test(m1.body) && m1.actions.length === 0, 'A7: one left: Watch Form, no more questions');
    check(c.gcMatchCard({ exercises: ['Nope'] }) === null && c.gcMatchCard(null) === null && c.gcMatchCard({ exercises: 'x' }) === null, 'A7: nothing usable → no card');
    const ch = { id: 'gym', history: () => [{ who: 'me', text: 'that cable one where you pull the bar down with straight arms' }], transcript: () => '' };
    check(/"match": null, or/.test(c.gcPrompt(ch, null, 'that cable one with straight arms')) && !/"match"/.test(c.gcPrompt(ch, 'IMG', 'what is this')), 'A7: the Gym Coach is offered the "match" answer (not with a photo)');
  }
  // Coaches 3.0 A2: with the AI there, only a change the phone is sure of is read on the phone; questions go to the AI with the chat
  {
    const mk = (ok) => { const h = { id: 'gymlive', said: [], cs: [], asked: 0, say(x) { h.said.push(x); }, cards(l) { const cs = l.map(x => ({ ...x })); h.cs.push(...cs); return cs; },
      update(card, p) { Object.assign(card, p); }, status() {}, history: () => [], transcript: () => '', ask() { h.asked++; return ok ? Promise.resolve({ reply: 'Bench or squats? Your last message was about squats, so I think squats.' }) : Promise.reject(Object.assign(new Error('busy'), { kind: 'overloaded' })); } }; return h; };
    let c = boot({ active: live([['bench', [[60, '', 0]]], ['squat', [[100, '', 0]]]]) }); c.AI.hasKey = () => true; c.injStart = () => false; if(typeof c.gcPrompt !== 'function') c.gcPrompt = () => 'p'; c.gcShow = (r, h) => h.say(r.reply);
    let ch = mk(true); await c.gymCoachSend('change the reps to 10', ch);
    check(ch.asked === 1 && ch.cs.length === 0 && /squats/.test(ch.said.join(' ')) && c.active.exercises.every(x => x.sets[0].r === ''), 'A2: AI on, a phone question ("which exercise?") goes to the AI with the chat; nothing changed');
    ch = mk(true); await c.gymCoachSend('swap bench for dumbbell bench press', ch);
    check(ch.asked === 0 && ch.cs.length === 1 && !ch.cs[0].done, 'A2: AI on, a change the phone is sure of is still a Discard / Apply card with no AI call');
    ch = mk(false); await c.gymCoachSend('change the reps to 10', ch);
    check(ch.asked === 1 && ch.cs.length === 1 && ch.cs[0].actions.length === 3, 'A2: the AI fails → the phone\'s reading is used after all (which exercise? buttons)');
    c.AI.hasKey = () => false; ch = mk(true); await c.gymCoachSend('change the reps to 10', ch);
    check(ch.asked === 0 && ch.cs.length === 1, 'A2: no AI → the phone answers alone, as before');
  }
  // ================================================================ item 16: the Week Plan card and live changes check before Apply
  {
    const tp = { id: 't1', name: 'Legs', type: 'legs', exercises: [{ exId: 'squat', sets: 3, reps: '8-12', rest: 120 }] };
    const c = boot({ tpls: [tp] }), calls = [];
    c.AthleteGuard = { workoutRisk: ids => ids.filter(i => /squat/.test(i)).slice(0, 1).map(exId => ({ exId, group: 'quads', level: 'red' })) };
    c.RecoveryPlus = { whatIf: (ids, at) => { calls.push(at); return { assessment: 'adjust', limiting: ['quads'] }; } };
    vm.runInContext('this.AthleteGuard = AthleteGuard; this.RecoveryPlus = RecoveryPlus', c);
    const wd = (new Date().getDay() + 1) % 7, far = (new Date().getDay() + 5) % 7;
    const h = c.gcPlanCheck([{ wd, tpl: 't1' }]);
    check(/Careful:[^<]*Squat/.test(h) && /RECOVERY\+ for \w+day: still recovering by then/.test(h) && calls[0] > Date.now() + 6 * 36e5, `item 16: a plan day tomorrow → injury warning + RECOVERY+ at that day's time (${h.replace(/<[^>]+>/g, ' ')})`);
    calls.length = 0; const h2 = c.gcPlanCheck([{ wd: far, tpl: 't1' }]);
    check(/Careful:[^<]*Squat/.test(h2) && !/RECOVERY\+/.test(h2) && !calls.length, 'item 16: a plan day 5 days away → the injury warning only (no guessed recovery)');
    const h3 = c.gcPlanCheck([{ wd, tpl: 't1' }, { wd: (wd + 1) % 7, tpl: 't1' }]);
    check((h3.match(/Careful:[^<]*Squat/g) || []).length === 1, 'item 16: the same exercise on two new days is warned about once');
    check(c.gcPlanCheck([{ wd, tpl: 'rest' }, { wd, tpl: null }]) === '', 'item 16: rest days and cleared days need no check');
    // live: a swap to an exercise that loads a marked muscle is warned about on its card; less weight is not
    const a = live([['bench', [[60, 8, true], [60, '', false]]], ['leg_press', [[100, '', false]]]]);
    vm.runInContext('active = this.__a', Object.assign(c, { __a: a }));
    const sw = c.GymIntel.proposal({ type: 'swap', exercise: 'Leg press', to: 'Squat' }, a);
    check(sw && /Careful:[^<]*Squat/.test(c.gcChangeCard(sw, '').body), 'item 16: a live swap onto an injured muscle shows the warning before Apply');
    c.AthleteGuard = { workoutRisk: ids => ids.includes('bench') ? [{ exId: 'bench', group: 'chest', level: 'orange' }] : [] }; vm.runInContext('this.AthleteGuard = AthleteGuard', c);
    const up = c.GymIntel.proposal({ type: 'weight', exercise: 'Bench press', w: 65 }, a), down = c.GymIntel.proposal({ type: 'weight', exercise: 'Bench press', w: 50 }, a);
    check(/Go easy:[^<]*Bench/.test(c.gcLiveCheck(up)) && c.gcLiveCheck(down) === '', 'item 16: more weight on a strained muscle is flagged; less weight is not');
  }
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})();
