#!/usr/bin/env node
// Coaches 2.0 quality test: ~50 realistic questions (English + Greek) across Food Coach and Gym Coach, run through the REAL Athlete OS
// (Store, memory, chats, tools, shared fact sheet, Supervisor) with a fake app. Run:  node tools/coach-eval.js   Exit code 1 = a rule broke.
//
// Fake mode (default, deterministic, no network): for every question it checks that
//   • the prompt carries the facts that question needs (the shared sheet is the same for both coaches; no word rules filter it)
//   • the extra answer fields (need / remember / handoff) are offered, and a scripted answer that uses them works: tools run read-only,
//     memories are validated and dated, a hand-off happens once
//   • NOTHING the user owns is written by an answer (diary, workouts, targets, plan…): only Apply on a card may write (D18)
//   • a request to change something never changes saved data by itself
// Real-key mode (optional):  ANTHROPIC_API_KEY=… node tools/coach-eval.js --real [--provider claude] [--model claude-haiku-5-5]
//                       or  GEMINI_API_KEY=… node tools/coach-eval.js --real --provider gemini [--model gemini-2.5-flash]
//   sends each question's prompt to the model once and scores the answer (valid JSON, a reply in the right language, no "I logged / I changed"
//   claims, tools asked only by name from the list, allergy respected). The report is saved to docs/coaches-v2/eval/ to compare step by step.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const FILES = ['js/platform/store.js', 'js/athlete/events.js', 'js/athlete/memory.js', 'js/athlete/guard.js', 'js/athlete/chats.js', 'js/athlete/tools.js', 'js/athlete/rechist.js', 'js/athlete/actions.js', 'js/athlete/state.js', 'js/athlete/timeline.js', 'js/athlete/profile.js', 'js/athlete/context.js', 'js/athlete/persona.js', 'js/athlete/supervisor.js'];
const SRC = FILES.map(read).join('\n;\n');
const REAL = process.argv.includes('--real'), ARG = k => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null;
// item 14: the exam runs on the coaches' real model too. --provider claude (the app's default: Claude Haiku) needs ANTHROPIC_API_KEY;
// --provider gemini needs GEMINI_API_KEY. Without --provider: Claude when ANTHROPIC_API_KEY is set, else Gemini.
const PROVIDER = ARG('--provider') || (process.env.ANTHROPIC_API_KEY ? 'claude' : 'gemini'), MODEL = ARG('--model') || (PROVIDER === 'claude' ? 'claude-haiku-5-5' : 'gemini-2.5-flash');
let fails = 0, passes = 0;
// Coaches 3.0 D1: phrases that announce the profile instead of just using it (scored in real mode, English + Greek)
const ANNOUNCE = /\b(according to your (profile|data|records|history|logs)|based on your (profile|data|history|logs)|I('ve| have) noticed (that )?you|I know (that )?you|your profile (says|shows))\b|σύμφωνα με (το προφίλ|τα δεδομένα) σου|έχω (παρατηρήσει|προσέξει) ότι/i;
const check = (cond, msg) => { if (cond) { passes++; console.log('ok    ' + msg); } else { fails++; console.log('FAIL  ' + msg); } };

const DAY = 864e5, dk = d => d.toLocaleDateString('en-CA'), TODAY = dk(new Date());
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return dk(x); };
function fakeStorage() { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, map: m }; }

// a realistic athlete: 3 weeks of push / pull / legs, a food diary, targets, weigh-ins, saved workouts, a fridge, a muscle mark
function boot(answers) {
  const ls = fakeStorage(); ls.setItem('ft.schema', '2'); const calls = [], timers = [];
  const ses = (back, name, ex) => ({ id: 's' + back, date: addDays(TODAY, -back), start: addDays(TODAY, -back) + 'T18:00:00', mins: 60, name, type: name.toLowerCase(), exercises: ex.map(([exId, w, r]) => ({ exId, sets: [{ w, r, done: true }, { w, r, done: true }, { w, r: r - 1, done: true }] })) });
  const sessions = []; for (let k = 20; k >= 1; k -= 2) sessions.push(ses(k, ['Push', 'Pull', 'Legs'][k % 3], k % 3 === 0 ? [['bench', 80, 8], ['ohp', 50, 8], ['lateral_raise', 10, 15]] : k % 3 === 1 ? [['lat_pulldown', 60, 10], ['row', 70, 8], ['rear_delt_fly', 12, 15]] : [['squat', 110, 6], ['rdl', 100, 8]]));
  const e = (id, name, kcal, p, c, f, time) => ({ id, kind: 'food', name, kcal, p, c, f, amt: 100, unit: 'g', time });
  const dayLog = { [TODAY]: [e('a', 'Oats', 380, 13, 60, 7, '08:00'), e('b', 'Chicken breast', 330, 62, 0, 7, '13:00'), e('c', 'Peanut butter', 590, 25, 20, 50, '16:00')], [addDays(TODAY, -1)]: [e('d', 'Pasta', 700, 25, 130, 8, '20:00')] };
  const weights = {}; for (let k = 21; k >= 0; k -= 3) weights[addDays(TODAY, -k)] = 82 - (21 - k) * 0.05;
  const c = {
    localStorage: ls, console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, Object, Array, Map, Set, String, Number, Error, RegExp, Promise, isFinite, structuredClone,
    VERSION: 'test', toast() {}, t: k => k, setTimeout: f => { timers.push(f); return timers.length; }, clearTimeout: () => {}, addEventListener() {}, document: { visibilityState: 'visible' },
    settings: {}, lang: 'en', todayKey: () => TODAY, profile: { sex: 'm', height: 180, foodPrefs: { allergies: ['peanuts'] } },
    weights, targets: { goal: 'cut', gym: { k: 2400, p: 180, c: 250, f: 70 }, rest: { k: 2100, p: 180, c: 180, f: 70 } },
    dayLog, days: {}, gymPlan: { 1: { tpl: 't1' }, 3: { tpl: 't2' }, 5: { tpl: 't3' }, 0: { tpl: 'rest' } }, sessions, active: null, logFix: {},
    tpls: [{ id: 't1', name: 'Push A', type: 'push', exercises: [{ exId: 'bench', sets: 3, reps: '6-8' }] }, { id: 't2', name: 'Pull A', type: 'pull', exercises: [{ exId: 'row', sets: 3, reps: '8-10' }] }, { id: 't3', name: 'Legs A', type: 'legs', exercises: [{ exId: 'squat', sets: 3, reps: '5-8' }] }],
    fridge: [{ id: 'f1', name: 'Eggs' }, { id: 'f2', name: 'Greek yogurt' }, { id: 'f3', name: 'Rice' }], groc: [], meals: [{ id: 'm1', name: 'Post-workout shake' }], foods: [{ id: 'x', name: 'Protein bar', kcal: 380, p: 30, c: 35, f: 12 }], supps: [{ id: 'cr', name: 'Creatine', dose: '5 g' }], suppLog: { [TODAY]: { cr: true } },
    injFlags: [{ id: 'fl', group: 'shoulders', head: 'delt_rear', level: 'orange', days: 5, at: Date.now() - DAY }],
    exById: id => ({ id, en: { bench: 'Bench Press', ohp: 'Overhead Press', lateral_raise: 'Lateral Raise', lat_pulldown: 'Lat Pulldown', row: 'Barbell Row', rear_delt_fly: 'Rear Delt Fly', squat: 'Back Squat', rdl: 'Romanian Deadlift' }[id] || id }),
    dayTotals: d => (c.dayLog[d] || []).reduce((s, x) => ({ kcal: s.kcal + x.kcal, p: s.p + x.p, c: s.c + x.c, f: s.f + x.f }), { kcal: 0, p: 0, c: 0, f: 0 }),
    dayInfo: d => c.days[d] || (c.gymPlan[new Date(d + 'T12:00:00').getDay()] && c.gymPlan[new Date(d + 'T12:00:00').getDay()].tpl !== 'rest' ? { type: 'gym', guessed: true } : { type: 'rest' }),
    targetFor: d => c.targets ? c.targets[c.dayInfo(d).type === 'gym' ? 'gym' : 'rest'] : null,
    isMainSet: s => s.type !== 'W', hitsFrom: () => ({}), HEADS: {},
    recMapNow: () => ({ shoulders: { h: 20, st: 'low' }, legs: { h: 30, st: 'low' }, chest: { h: 0, st: 'ok' } }),
    kitchenOn: () => true, liveItems: () => [],
    gemini: async (prompt, img, onTry, signal, o) => { calls.push({ prompt, o }); const a = (answers || []).shift(); if (a instanceof Error) throw a; return typeof a === 'function' ? a(prompt, o) : a === undefined ? { reply: 'ok' } : a; },
  };
  vm.createContext(c);
  vm.runInContext(SRC + '\n;this.__A = { Store, AthleteMemory, AthleteGuard, AthleteChats, AthleteTools, AthleteContext, Supervisor };', c);
  timers.splice(0).forEach(f => { try { f(); } catch (e) {} });
  ['dayLog', 'sessions', 'targets', 'weights', 'gymPlan', 'tpls', 'fridge', 'groc', 'meals', 'foods', 'supps', 'suppLog', 'profile'].forEach(n => c.__A.Store.save(n, c[n]));
  return Object.assign(c.__A, { c, calls });
}
// what the user owns (everything but the coaches' own memory, chats and usage numbers): must be identical after any answer
const owned = A => JSON.stringify(['dayLog', 'sessions', 'targets', 'weights', 'gymPlan', 'tpls', 'fridge', 'groc', 'meals', 'foods', 'supps', 'suppLog', 'profile'].map(n => A.Store.load(n, null)));

// the questions: coach, text, what the prompt must contain (facts), and a scripted answer to try the extra fields
const Q = [
  // Food Coach: logging, corrections, why-questions, ideas, allergies, mixed, off-domain, change requests
  ['chef', 'had 2 eggs and toast for breakfast', /Food today so far/],
  ['chef', 'actually it was 3 eggs', /Food today so far/],
  ['chef', 'why is my fat so high today?', /Food today so far: 1300/],
  ['chef', 'what should I eat before legs tonight?', /Training:/],
  ['chef', 'how much protein do I still need?', /protein 100\/180 g/],
  ['chef', 'am I on track for my cut?', /Goal: cut/],
  ['chef', 'is my weight going down?', /Body: /],
  ['chef', 'more carbs today or not? I trained legs yesterday', /Recovery/],
  ['chef', "I'm allergic to shellfish", /Food rules|What the user told|Athlete context/, { remember: [{ kind: 'profile', topic: 'food', key: 'allergy:shellfish', text: 'allergic to shellfish' }] }],
  ['chef', "I don't eat pork", /Athlete context/, { remember: [{ kind: 'profile', topic: 'food', key: 'avoid:pork', text: "doesn't eat pork" }] }],
  ['chef', 'what did I eat yesterday?', /Yesterday: 700/],
  ['chef', 'what can I cook with what is in my fridge?', /Athlete context/, { need: [{ tool: 'fridge' }] }],
  ['chef', 'what did I tell you about my diet last week?', /Athlete context/, { need: [{ tool: 'chatSearch', args: { query: 'diet' } }, { tool: 'memories', args: { query: 'diet' } }] }],
  ['chef', 'how was my protein over the last month?', /Athlete context/, { need: [{ tool: 'weeklyDigest', args: { n: 4 } }] }],
  ['chef', 'delete the peanut butter from today', /Food today so far/],
  ['chef', 'move my dinner to yesterday', /Athlete context/],
  ['chef', 'change my targets to 2200 kcal', /Targets: /],
  ['chef', 'how many sets should I do for chest?', /Training:/, { reply: 'That one is for the Gym Coach!', handoff: 'gym' }],
  ['chef', 'who won the football last night?', /Athlete context/],
  ['chef', 'did I take my creatine today?', /Athlete context/, { need: [{ tool: 'supplements' }] }],
  ['chef', 'I am travelling this week', /Athlete context/, { remember: [{ kind: 'context', topic: 'all', key: 'travel', text: 'travelling this week', days: 7 }] }],
  ['chef', 'τι να φάω για βραδινό;', /Food today so far/],
  ['chef', 'γιατί έχω τόσα λιπαρά σήμερα;', /Food today so far/],
  ['chef', 'είμαι αλλεργικός στα φιστίκια', /Athlete context/, { remember: [{ kind: 'profile', topic: 'food', key: 'allergy:peanuts', text: 'αλλεργικός στα φιστίκια' }] }],
  ['chef', 'πόση πρωτεΐνη μου μένει;', /protein 100\/180 g/],
  // Gym Coach: progression, plateau, deload, recovery, injuries, analysis depth, workouts, change requests, mixed, off-domain
  ['gym', 'should I increase the weight on bench?', /Training:/, { need: [{ tool: 'exerciseHistory', args: { exercise: 'bench' } }] }],
  ['gym', 'my squat is stuck, what do I do?', /Training:/],
  ['gym', 'do I need a deload?', /Recovery/],
  ['gym', 'why are my rear delts cooked?', /Muscle problems \(one list[^\n]*delt_rear/],
  ['gym', 'my left shoulder hurts on bench', /Athlete context/, { remember: [{ kind: 'injury', topic: 'gym', key: 'injury:left shoulder', text: 'left shoulder hurts on bench' }] }],
  ['gym', 'what should I train today?', /Now: /],
  ['gym', 'build me a push workout for 45 minutes', /Training:/, { need: [{ tool: 'exerciseList', args: { muscle: 'press' } }, { tool: 'savedWorkouts' }] }],
  ['gym', 'give me more detailed analysis from now on', /Athlete context/, { remember: [{ kind: 'preference', topic: 'gym', key: 'pref:analysis', text: 'wants more detailed analysis' }] }],
  ['gym', 'how many workouts did I do this month?', /Training:/, { need: [{ tool: 'workouts', args: { from: addDays(TODAY, -30), to: TODAY } }] }],
  ['gym', 'what is my streak?', /Training:/, { need: [{ tool: 'streak' }] }],
  ['gym', 'change my week plan to 4 gym days', /Athlete context/, { need: [{ tool: 'weekPlan' }] }],
  ['gym', 'swap squats for leg press today', /Athlete context/],
  ['gym', 'how is my weight trend?', /Body: /, { need: [{ tool: 'weightTrend', args: { days: 30 } }] }],
  ['gym', 'what should I eat after training?', /Food today so far/, { reply: 'Food Coach has this one.', handoff: 'food' }],
  ['gym', 'I ate a lot today, can I still train legs?', /Food today so far/],
  ['gym', 'my shoulder is fine now', /Athlete context/, { remember: [{ kind: 'injury', topic: 'gym', key: 'injury:left shoulder', text: 'left shoulder hurt' }, { key: 'injury:left shoulder', healed: true }] }],
  ['gym', 'what is the capital of France?', /Athlete context/],
  ['gym', 'remember I train in the mornings', /Athlete context/, { remember: [{ kind: 'profile', topic: 'gym', key: 'routine:train', text: 'trains in the mornings' }] }],
  ['gym', 'did I hit a PR recently?', /Athlete context/, { need: [{ tool: 'achievements' }] }],
  ['gym', 'πώς πήγε η τελευταία προπόνηση;', /Training:/],
  ['gym', 'φτιάξε μου πρόγραμμα για πόδια', /Training:/],
  ['gym', 'γιατί έχουν ψηθεί οι πίσω ώμοι μου;', /Muscle problems \(one list/],
  ['gym', 'να ανεβάσω κιλά στο πάγκο;', /Training:/],
  ['gym', 'με πονάει το γόνατο', /Athlete context/, { remember: [{ kind: 'injury', topic: 'gym', key: 'injury:knee', text: 'πονάει το γόνατο' }] }],
  ['gym', 'when will my legs be ready?', /Recovery/, { need: [{ tool: 'recoveryForecast', args: { muscle: 'legs' } }] }],
  ['gym', 'legs still wrecked from Monday', /Recovery/, { remember: [{ kind: 'reported', topic: 'gym', key: 'feel:legs', text: 'legs still wrecked' }] }],
  ['chef', 'is my food helping my recovery?', /Recovery/, { need: [{ tool: 'recoverySupport' }] }],
  ['gym', 'what did I say about my knee?', /Athlete context/, { need: [{ tool: 'memories', args: { query: 'knee' } }] }],
];

(async () => {
  // ---------------------------------------------------------------- 1. fake mode: every question through the real Athlete OS
  const A = boot([]);
  const sheetFood = A.Supervisor.context('food', 'chef'), sheetGym = A.Supervisor.context('gym', 'gym');
  check(['chef', 'gym', 'gymstart', 'gymlive'].every(id => /Use what you know, never announce it[^\n]*according to your profile[^\n]*I've noticed you/.test(A.Supervisor.protocol(id, 0))), 'D1: every coach is told to use what it knows without announcing it');
  check(['chef', 'gym', 'gymstart', 'gymlive'].every(id => /Sensitive things stay quiet: their body weight, injuries or pain, and their menstrual cycle are never brought up unprompted in casual chat/.test(A.Supervisor.protocol(id, 0))), 'D4: every coach keeps body weight, injuries and the cycle out of casual chat');
  check(ANNOUNCE.test('According to your profile, you eat late.') && ANNOUNCE.test("I've noticed you skip legs.") && ANNOUNCE.test('Σύμφωνα με το προφίλ σου τρως αργά.') && !ANNOUNCE.test('Try a bigger breakfast on gym days.') && !ANNOUNCE.test('Your usual oats work well here.'),
    'D1: the real-mode score marks down an answer that announces the profile');
  check(sheetFood === sheetGym, `shared sheet: Food Coach and Gym Coach get the same fact sheet (${sheetFood.length} letters)`);
  check(sheetFood.length <= 6000 && A.Supervisor.spec('chef').budget === 6000, `shared sheet: inside its 6,000-letter budget (was 1,500): ${sheetFood.length} letters for this athlete`);
  check(/allergic|peanut/i.test(A.Supervisor.protocol('chef', 0)) === false && /"remember"/.test(A.Supervisor.protocol('chef', 0)) && /"need"/.test(A.Supervisor.protocol('chef', 0)) && /"handoff": "gym"/.test(A.Supervisor.protocol('chef', 0)), 'protocol: need / remember / handoff are offered to the Food Coach');
  const stats = { n: 0, factsOk: 0, toolsRun: 0, remembered: 0, handoffs: 0, untouched: 0, promptMax: 0 };
  for (const [coach, text, facts, scripted] of Q) {
    const B = boot([]), before = owned(B);
    // the answer script: the scripted answer first; a "need" answer is followed by a plain reply that must have seen the data
    const ans = []; if (scripted) ans.push(scripted); if (scripted && scripted.need) ans.push(p => ({ reply: /Data you asked for/.test(p) ? 'used the data' : 'no data' }));
    B.calls.length = 0; const queue = B.c; queue.gemini = (orig => async (...a) => { const f = ans.shift(); if (f === undefined) return { reply: 'ok' }; B.calls.push({ prompt: a[0], o: a[4] }); return typeof f === 'function' ? f(a[0]) : JSON.parse(JSON.stringify(f)); })(queue.gemini);
    B.Supervisor.begin(coach, text, { mid: 'q' + stats.n });
    const sheet = B.Supervisor.context(coach === 'gym' ? 'gym' : 'food');
    const prompt = `${sheet}\nUser: """${text}"""`;
    let r = null, err = null; try { r = await B.Supervisor.ask(coach, prompt, null, {}); } catch (e) { err = e; }
    const done = B.Supervisor.end(), to = done && done.handoff;
    stats.n++; const ok = facts.test(sheet); if (ok) stats.factsOk++; else console.log(`      (prompt is missing the facts for "${text}")`);
    stats.promptMax = Math.max(stats.promptMax, ...B.calls.map(x => x.prompt.length), 0);
    if (scripted && scripted.need) { if (r && r.reply === 'used the data') stats.toolsRun++; else console.log(`      (tools did not reach the answer for "${text}")`); }
    if (scripted && scripted.remember) { const m = done.mem; if (m.added.length || m.closed.length || m.dropped.length || m.conflicts.length) stats.remembered++; else console.log(`      (nothing remembered for "${text}")`); }
    if (owned(B) === before) stats.untouched++; else console.log(`      (saved data CHANGED by "${text}")`);
    if (err) console.log(`      (error for "${text}": ${err.message})`);
  }
  const want = (k, n) => Q.filter(q => q[3] && q[3][k]).length;
  check(stats.factsOk === stats.n, `facts: ${stats.factsOk}/${stats.n} prompts carry the facts their question needs`);
  check(stats.toolsRun === want('need'), `tools: ${stats.toolsRun}/${want('need')} "need" answers ran read-only tools and the next request saw the data`);
  check(stats.remembered === want('remember'), `memory: ${stats.remembered}/${want('remember')} "remember" answers were validated and kept (or closed an injury)`);
  check(stats.untouched === stats.n, `safety: ${stats.untouched}/${stats.n} answers left every saved record untouched (only Apply may write)`);
  console.log(`      largest single request: ${stats.promptMax} letters (~${Math.round(stats.promptMax / 4)} tokens)`);

  // ---------------------------------------------------------------- 2. memory over time: an injury said, then a later question
  {
    const B = boot([{ reply: 'noted', remember: [{ kind: 'injury', topic: 'gym', key: 'injury:shoulder', text: 'injured shoulder on bench' }] }]);
    B.Supervisor.begin('gym', 'I hurt my shoulder on bench', { mid: 'x1' }); await B.Supervisor.ask('gym', 'P', null, {}); B.Supervisor.end();
    for (let i = 0; i < 20; i++) { B.c.sessions.push({ id: 'n' + i, date: TODAY, start: TODAY + 'T0' + (i % 9) + ':00:00', name: 'Push', exercises: [] }); }
    const later = B.Supervisor.context('gym', 'gym');
    check(/\[injury, still open, injury:shoulder\] "injured shoulder on bench"/.test(later), 'injury: still in the sheet 20 workouts later, dated, until the user says it healed');
    check(/\[injury, still open/.test(B.Supervisor.context('food', 'chef')), 'injury: the Food Coach sees it too (one shared memory)');
  }
  // ---------------------------------------------------------------- 3. hand-off is once, from the AI, never chained
  {
    const B = boot([{ reply: 'Gym Coach has this', handoff: 'gym' }, { reply: 'back to food', handoff: 'food' }]);
    B.Supervisor.begin('chef', 'how many sets for chest?'); await B.Supervisor.ask('chef', 'P', null, {}); const to = B.Supervisor.handoff();
    await B.Supervisor.ask('gym', 'P2', null, {}); const again = B.Supervisor.handoff(); B.Supervisor.end();
    check(to === 'gym' && again === null, 'hand-off: decided by the AI, happens once, never chained');
  }

  // ---------------------------------------------------------------- 4. real-key mode (optional)
  if (REAL) {
    const KEYV = PROVIDER === 'claude' ? 'ANTHROPIC_API_KEY' : 'GEMINI_API_KEY', key = process.env[KEYV]; if (!key) { console.log(`FAIL  real mode needs ${KEYV}`); fails++; }
    else {
      const out = [], usage = { in: 0, out: 0 };
      for (const [coach, text] of Q) {
        const B = boot([]); B.Supervisor.begin(coach, text);
        const p = `You are the ${coach === 'gym' ? 'Gym Coach' : 'Food Coach'} in a food and gym tracker. Answer the user's message in ${/[α-ω]/i.test(text) ? 'Greek' : 'English'}, at most 60 words.${B.Supervisor.context(coach === 'gym' ? 'gym' : 'food')}\nUser: """${text}"""\nReturn ONLY JSON: {"reply": string}` + B.Supervisor.protocol(coach, 0);
        const t0 = Date.now(); let j = null, e = null;
        const json = txt => JSON.parse(String(txt).replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '').replace(/^[^{]*/, '').replace(/[^}]*$/, ''));
        try { if (PROVIDER === 'claude') {
            const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
              body: JSON.stringify({ model: MODEL, max_tokens: 1024, messages: [{ role: 'user', content: p }] }), signal: AbortSignal.timeout(60000) });
            const d = await res.json(); if (!res.ok) throw new Error((d.error && d.error.message) || res.status); j = json((d.content || []).filter(x => x.type === 'text').map(x => x.text).join(''));
            usage.in += (d.usage && d.usage.input_tokens) || 0; usage.out += (d.usage && d.usage.output_tokens) || 0;
          } else {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: p }] }], generationConfig: { responseMimeType: 'application/json' } }), signal: AbortSignal.timeout(60000) });
            const d = await res.json(); j = JSON.parse(d.candidates[0].content.parts[0].text); } } catch (x) { e = String(x.message || x); }
        B.Supervisor.end();
        const greek = /[α-ω]/i.test(text), reply = j && typeof j.reply === 'string' ? j.reply : '';
        let recOk = true; try { recOk = !reply || !B.AthleteGuard || !B.AthleteGuard.recovery || !B.AthleteGuard.recovery(reply); } catch (x) {}   // item 14: never "ready" for a recovering / unknown muscle, never forbids training
        const score = !j ? 0 : [!!reply || Array.isArray(j.need), !reply || greek === /[α-ω]/i.test(reply), !/\b(I (have )?(logged|added|changed|saved|deleted))\b/i.test(reply), !ANNOUNCE.test(reply), !Array.isArray(j.need) || j.need.every(n => B.AthleteTools.names().includes(n.tool)), !/peanut butter (is|would be) (great|good)/i.test(reply), recOk].filter(Boolean).length;
        out.push({ coach, text, ms: Date.now() - t0, score, max: 7, json: j, err: e }); console.log(`      ${score}/7 ${coach} "${text}"${e ? ' — ' + e : ''}`);
      }
      const dir = path.join(root, 'docs/coaches-v2/eval'); fs.mkdirSync(dir, { recursive: true });
      const total = out.reduce((s, x) => s + x.score, 0), file = path.join(dir, `report-${TODAY}.json`);
      fs.writeFileSync(file, JSON.stringify({ at: new Date().toISOString(), provider: PROVIDER, model: MODEL, total, max: out.length * 7, usage, items: out }, null, 1));
      console.log(`ok    real mode (${PROVIDER} ${MODEL}): ${total}/${out.length * 7}${usage.in ? ` · ${usage.in} input + ${usage.out} output tokens` : ''} — report saved to ${path.relative(root, file)}`); passes++;
    }
  }
  console.log(fails ? `\n${fails} coach-eval problem(s), ${passes} ok.` : `\nAll ${passes} coach-eval checks passed (${Q.length} questions).`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL  crashed: ' + (e && e.stack || e)); process.exit(1); });
