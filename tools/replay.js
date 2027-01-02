#!/usr/bin/env node
// Suggested against done, on a real history (Engines 1.0 fix 21; owner, 2 Jan 2027: "a tool that compares what actually has been done to what would be suggested to the user").
// Give it a backup file from the app. Every workout is lived through again, in order: the app is put back to that day, with only the workouts and weigh-ins it had then, and with the
// exercises before it already done; it is asked for the next weight, and the answer is compared with what was really lifted. Then the rest of the plan against real life: reps, sets,
// rest timers, recovery times, food targets, coach cards. The judge is the app's own js/athlete/advice.js, the same one the Beta profile uses.
//
// Run: node tools/replay.js <backup.json> [profile.json] [--rows] [--json] [--last N] [--root PATH]
//   profile.json   a Beta profile export: also prints what that phone itself wrote down (what was really suggested then, not worked out again)
//   --rows         every suggestion on its own line        --json   everything as data        --last N   only the last N workouts        --root   an older copy of the app, to compare
// The files are only read: never copied, changed or sent anywhere (the page has no network). Only numbers and exercise names are printed.
//
// fits = that day's best set shows the suggested weight was possible for the reps asked, and not more than 3 reps too easy; too heavy / too light = it was not
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; }, flag = k => process.argv.includes(k), VAL = ['--root', '--last'];
const files = process.argv.slice(2).filter((a, i, l) => !a.startsWith('--') && !VAL.includes(l[i - 1])), root = path.resolve(arg('--root') || path.join(__dirname, '..')), last = +arg('--last') || 400;
const die = m => { console.log(m); process.exit(1); };
if(!files.length) die('Give a backup file: node tools/replay.js <backup.json> [profile.json]');
let data = null, prof = null;
files.forEach(f => { if(!fs.existsSync(f)) die('No such file: ' + path.basename(f)); let j; try{ j = JSON.parse(fs.readFileSync(f, 'utf8')); }catch(e){ die('This file cannot be read: ' + path.basename(f)); } if(j && j.kind === 'food-tracker-beta-profile') prof = j; else data = j; });

const pc = (a, b) => b ? Math.round(a / b * 1000) / 10 + '%' : '-';
const score = s => `${s.n} suggestions: fits ${pc(s.fits, s.n)} · too heavy ${pc(s.heavy, s.n)} · too light ${pc(s.light, s.n)}`, line = (name, s) => `  ${String(name).padEnd(22)} ${String(s.n).padStart(3)}   fits ${String(s.fits).padStart(3)}   too heavy ${String(s.heavy).padStart(3)}   too light ${String(s.light).padStart(3)}`;
function printAdvice(a){ const o = [score(a)]; if(!a.n) return o.concat('  nothing to compare');
  o.push(`  they used about that weight ${a.took.n} times (fits ${pc(a.took.fits, a.took.n)}), another weight ${a.notTaken.n} times (fits ${pc(a.notTaken.fits, a.notTaken.n)})`);
  if(a.firstGuesses.n) o.push(`  first guesses for a new exercise, apart: ${score(a.firstGuesses)}`);
  o.push('', 'By the reps the plan asks for', ...a.byPlannedReps.map(r => line(r.k, r)), '', 'By kind of advice', ...a.byKind.map(r => line(r.k, r)), '', 'By exercise', ...a.byExercise.map(r => line(r.k, r)), '  (' + a.note + ')');
  return o; }
function printPlan(a){ const o = ['', 'Reps: the plan against what they do (last 6 workouts with it)'], L = a.planReps.filter(p => p.workouts > 1); L.forEach(p => o.push(`  ${p.id.padEnd(22)} plan ${p.plan.padEnd(6)} really about ${String(p.usual).padStart(2)}   in range ${String(p.inRangePct).padStart(3)}% of ${p.sets} sets${p.off ? '   <- ' + p.off + ' the plan' : ''}`)); if(!L.length) o.push('  too little to say');
  const s = a.planSets, r = a.rest, g = a.greyNumbers; o.push('', 'Sets: ' + (s.workouts ? `${s.done} done of ${s.asked} asked in ${s.workouts} workouts; exercises skipped ${s.exercisesSkipped}, with fewer sets ${s.exercisesWithLess}, with more ${s.exercisesWithMore}` : 'unknown (these workouts did not save what their plan asked for)'));
  o.push('Rest: ' + (r.n ? `timer ${r.askedSeconds} s, really about ${r.takenSeconds} s (${r.n} rests): near ${r.nearPct}%, longer ${r.longerPct}%, shorter ${r.shorterPct}%` : 'unknown')); o.push('Grey numbers: ' + (g.shown ? `${g.shown} sets showed them: the same ${pc(g.same, g.shown)}, more ${pc(g.more, g.shown)}, less ${pc(g.less, g.shown)}, mixed ${pc(g.mixed, g.shown)}` : 'unknown (no workout with a recording yet)')); return o; }
function printRest(r){ const o = [], rc = r.recovery && r.recovery.score, n = r.food, c = r.coaches, t = r.days; o.push('Recovery: ' + (rc && rc.n ? `right ${rc.right} of ${rc.n} (ready sooner than said ${rc.fast}, later ${rc.slow})` : 'too little to say'));
  o.push('Food target: ' + (n ? `${n.daysChecked} complete days in the last 30: calories within 10% on ${n.kcalWithin10pctOfTarget}%, protein 90%+ on ${n.proteinAtLeast90pctOfTarget}%` : 'no complete days in the last 30')); o.push('Training days: ' + (t && t.plan ? `plan ${t.plan} a week, really ${t.real == null ? '?' : t.real}` : 'no week plan'));
  o.push('Coach cards: ' + (c && c.suggestions.answered ? `${c.suggestions.applied} applied (${c.suggestions.undone} undone), ${c.suggestions.refused} refused` : 'none answered')); return o; }

async function replay(){
  const pw = require('playwright'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0); await new Promise(r => srv.once('listening', r));
  const port = srv.address().port, browser = await pw.chromium.launch(), ctx = await browser.newContext({ serviceWorkers: 'block' }); await ctx.route(u => u.hostname !== 'localhost', r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${port}/manifest.webmanifest`);
  // the app's clock stands at the moment of the export, so "the last 30 days" means what it meant then
  const at = Date.parse(data && data.exportedAt || '') || Date.now(); await p.clock.setFixedTime(at);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, tourDone: true, lang: 'en', lastBackup: new Date().toISOString() })); }); await p.goto(`http://localhost:${port}/?r=1`); await p.waitForTimeout(500);
  if(!await p.evaluate(() => typeof AdviceCheck !== 'undefined')) await p.addScriptTag({ path: path.join(__dirname, '..', 'js/athlete/advice.js') });   // an older copy of the app (--root): the same judge
  const out = await p.evaluate(([raw, last]) => {
    let d = null; try{ d = Store.upgradeBackup(raw); }catch(e){ return { err: 'not a backup of this app' }; } const pl = Backup.plan({ foods: [], meals: [], supps: [], suppLog: {}, fridge: [], groc: [], dayLog: {}, days: {}, plans: {}, targets: null, weights: {}, combos: [], logPhr: {}, foodFix: {}, profile: {}, sessions: [], tpls: [], exCustom: [], gymPlan: {}, active: null }, d);
    if(!pl.ok) return { err: pl.reason }; const n = pl.next, all = n.sessions.filter(s => s && isFinite(Date.parse(s.start)) && Array.isArray(s.exercises)).sort((a, b) => String(a.start).localeCompare(String(b.start)));
    dayLog = n.dayLog; weights = n.weights; targets = n.targets; profile = n.profile; tpls = n.tpls; exCustom = n.exCustom; gymPlan = n.gymPlan; days = n.days; suppLog = n.suppLog; supps = n.supps;
    const RD = Date, now0 = RD.now(); let at = now0, err = 0; window.Date = class extends RD{ constructor(...a){ a.length ? super(...a) : super(at); } static now(){ return at; } };
    const W0 = weights, said = new Map(), fresh = () => { RecoveryPlus.invalidate(); AthleteState._clear(); Store.save('sessions', sessions); }, day = s => s.date || String(s.start).slice(0, 10);
    try{ all.forEach((s, i) => { sessions = all.slice(0, i); weights = Object.fromEntries(Object.entries(W0).filter(([d]) => d <= day(s))); at = Date.parse(s.start);
      if(i >= all.length - last){ fresh(); s.exercises.forEach((x, k) => { if(!x || !x.exId) return; const done = (x.sets || []).map(z => +(z && z.at)).filter(v => v > 0); at = done.length ? Math.min(...done) : Date.parse(s.start);
        active = { id: s.id, date: s.date, start: s.start, prs: [], exercises: s.exercises.map((e, j) => j < k ? e : { ...e, ended: false, sets: (e.sets || []).map(z => ({ ...z, done: false })) }) };   // the exercises before it are done, this one is about to begin
        try{ const q = suggestFor(x.exId, x.reps); if(q && q.w != null) said.set(s.id + '|' + k, { w: q.w, r: q.r, act: q.first ? 'first' : q.act, from: 'replay' }); }catch(e){ err++; } }); active = null; } }); }
    finally{ active = null; sessions = all; weights = W0; at = now0; window.Date = RD; fresh(); }
    const S = all.slice(-last), o = { sessions: S, suggest: (s, x, i) => said.get(s.id + '|' + i) || null }, A = AdviceCheck.summary(o), rows = AdviceCheck.rows(o);
    const safe = f => { try{ const v = f(); return v === undefined ? null : v; }catch(e){ return null; } }, rep = safe(() => Profiler.report()) || {}, hb = safe(() => AthleteState.habits()) || {};
    // the decisions on coach cards come straight from the file (counts only)
    const L = ((raw.athleteMem || {}).ledger || []).filter(Boolean), c = k => L.filter(x => x.act === k).length;
    return { workouts: S.length, advice: A, rows, err, recovery: { score: safe(() => RecoveryPlus.score()) }, food: (rep.progress || {}).nutritionOutcome || null, days: { plan: hb.plan || null, real: hb.real == null ? null : hb.real }, coaches: { suggestions: { answered: c('apply') + c('dismiss'), applied: c('apply'), undone: c('undo'), refused: c('dismiss') } } }; }, [data, last]);
  await browser.close(); srv.close(); return { ...out, pageErrors: errs.length }; }

(async () => {
  const out = data ? await replay() : null; if(out && out.err && !out.advice) die('Could not read the backup: ' + out.err); if(out && !out.advice.n && !out.workouts && !prof) die('No workouts in this file.');
  const ph = prof ? prof.advice || null : undefined;
  if(flag('--json')){ console.log(JSON.stringify({ ...(out ? { replay: out } : {}), ...(prof ? { phone: ph } : {}) }, null, 1)); return; }
  const L = []; if(out){ L.push(`WORKED OUT AGAIN with this version of the app: ${out.workouts} workouts`, '', 'Next weight: ' + printAdvice(out.advice)[0], ...printAdvice(out.advice).slice(1), ...printPlan(out.advice), ...printRest(out)); if(out.err) L.push(`suggestions that failed: ${out.err}`); if(out.pageErrors) L.push(`page errors: ${out.pageErrors}`);
    if(flag('--rows')) L.push('', 'Every suggestion', ...out.rows.map(r => `  ${r.date} ${r.id.padEnd(20)} plan ${String(r.plan || '-').padEnd(6)} said ${`${r.kg} x ${r.reps}`.padEnd(14)} ${r.act.padEnd(12)} did ${r.did}   -> ${r.v === 'fits' ? 'fits' : 'TOO ' + r.v.toUpperCase()} (about ${r.could} reps possible)`)); }
  if(prof) L.push(...(out ? [''] : []), 'WRITTEN DOWN BY THE PHONE ITSELF (Beta profile)', ''), L.push(...(ph ? ['Next weight: ' + printAdvice(ph)[0], ...printAdvice(ph).slice(1), ...(out ? [] : printPlan(ph))] : ['This profile is from before 2 January 2027: it has no suggestions in it. Export a new one.']));
  console.log(L.join('\n'));
})().catch(e => die('crashed: ' + e.message));
