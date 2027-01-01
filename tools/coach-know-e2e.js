#!/usr/bin/env node
// Athlete Tree, step 1 (docs/athlete-tree/PLAN.md): the coaches' starting score, and the check every later step must not lose.
// 40 questions a real person asks, for a made-up daily user (tools/fixtures/daily-user.js). For each one: which facts a right answer needs (worked out from the
// app's own records), and how many of them are really in what the AI receives WITHOUT having to ask for more. No AI is called: this measures what reaches it,
// not how well it writes (that is Settings › AI › Test The Coaches, on the owner's phone). Run: node tools/coach-know-e2e.js   LIST=1 shows each question
const fs = require('fs'), path = require('path'), http = require('http'), pw = require('playwright'), U = require('./fixtures/daily-user.js');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
// the best share (%) so far; a later step may only raise it
const FLOOR = 76, TREE_FLOOR = 97;   // the old sheet; the Athlete Tree (step 3)
function run(tree){ const H = id => exHistory(id), E = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), nm = id => exById(id).en, td = todayKey(), y = addDays(td, -1), old = id => H(id)[0], last = id => H(id).slice(-1)[0], K = v => E(String(+v)), best = id => H(id).slice().sort((a, b) => +b.top.w - +a.top.w || +b.top.r - +a.top.r)[0];
  const sets = h => h.sets.map(s => `${K(s.w)} ?(?:kg )?[x×] ?${s.r}`).join('[^\\n]{0,24}?'), o = sbmOverview(), P = p => E((p > 0 ? '+' : p < 0 ? '-' : '') + (Math.abs(p) < 10 ? Math.round(Math.abs(p) * 10) / 10 : Math.round(Math.abs(p)))) + '%', pull = sessions.filter(s => s.name === 'Pull A').slice(-1)[0], W = Object.keys(weights).sort(), dt = d => `(?:${d}|${d.slice(5)})`;
  const tot = d => dayTotals(d), ach = Object.keys((profile.ach || {}).got || {}).map(id => { try{ const e = S['an_' + id]; return e ? e[0] : null; }catch(e){ return null; } }).filter(Boolean);
  // [coach, question, { what a right answer needs: pattern }]
  const Q = [
    ['gym', 'How is my strength progressing lately?', { overall: 'overall ' + P(o.pct), 'last 4 weeks': P(o.recent), 'by muscle': '(?:Biceps|biceps)[^\\n]{0,20}[+-]\\d' , 'the break explains it': '1[3-7] days' }],
    ['gym', 'Is my bench stuck?', { 'weight now': '[^]{0,1600}'.replace('[^]', nm('bench') + '[^]') + sets(last('bench')), 'best ever': `best[^\\n]{0,60}${K(best('bench').top.w)}`, 'where it began': `${K(old('bench').top.w)} ?kg[^\\n]{0,40}${dt(old('bench').date)}|${dt(old('bench').date)}[^\\n]{0,40}${K(old('bench').top.w)} ?kg`, 'the break': '(?:sick|break)[^\\n]{0,200}' + dt(addDays(td, -25)) }],
    ['gym', 'What about my biceps?', { 'curl now': nm('ez_preacher') + '[^\\n]{0,400}' + K(last('ez_preacher').top.w), 'muscle change': '(?:Biceps|biceps)[^\\n]{0,20}[+-]\\d', recovery: '(?:[Bb]iceps|arms)[^\\n]{0,60}(?:ready|recover)' }],
    ['gym', 'How much did I curl when I started, and how far have I come?', { start: `${K(old('ez_preacher').top.w)} ?kg`, 'start day': dt(old('ez_preacher').date), best: K(best('ez_preacher').top.w), doubled: '(?:doubled|\\+\\d{2,3} ?%)' }],
    ['gym', 'Can you check my last pull workout?', { day: dt(pull.date), ...Object.fromEntries(pull.exercises.map(x => [nm(x.exId), nm(x.exId) + '[^\\n]{0,80}?' + x.sets.map(s => `${K(s.w)} ?(?:kg )?[x×] ?${s.r}`).join('[^\\n]{0,24}?')])) }],
    ['gym', 'How should I change my leg day for more quads?', { 'the saved workout': '"?Legs A"?[^\\n]*' + nm('hack_squat'), 'sets a week': '[Qq]uads \\d', 'hack squat now': nm('hack_squat') + '[^\\n]{0,200}' + K(last('hack_squat').top.w), 'prefers hack squat': 'Prefers hack squat', recovery: 'quads' }],
    ['gym', 'Do I need a deload?', { effort: 'Effort slider|effort', 'the break': '1[3-7] days', recovery: 'Recovery' }],
    ['gym', 'My shoulder felt strange on the incline press', { 'open injury': 'Left shoulder clicks on wide grip bench', 'incline history': nm('incline_db') + '[^\\n]{0,300}' + K(last('incline_db').top.w) }],
    ['gym', 'Is my right knee healed?', { healed: '(?:healed[^\\n]{0,30}[Rr]ight knee|[Rr]ight knee[^\\n]{0,80}healed)' }],
    ['gym', 'What seat setting do I use on the hack squat?', { seat: 'Seat[^\\n]{0,4} 4', pad: 'Back Pad[^\\n]{0,4} 2' }],
    ['gym', 'How long do I rest between bench sets?', { rest: nm('bench') + '[^]{0,1600}2:30' }],
    ['gym', 'Was I away this summer, and did it hurt my training?', { 'the July trip': dt(addDays(td, -128)), 'until': dt(addDays(td, -121)) }],
    ['gym', 'Have I got my strength back after being sick?', { sick: 'sick', before_after: nm('hack_squat') + ' \\d+%' }],
    ['gym', 'What is my plan for this week?', { plan: 'Mon[^\\n]{0,4}Push A[^\\n]*Fri[^\\n]{0,4}Legs A' }],
    ['gym', 'When are my legs ready again?', { quads: '(?:quads|legs)[^\\n]{0,80}(?:~? ?\\d+ h|ready)' }],
    ['gym', 'What rank is my bench?', { rank: nm('bench') + '[^\\n]{0,60}(?:Iron|Bronze|Silver|Gold|Platinum|Diamond|Master|Titan|[IV]+\\b)' }],
    ['gym', 'How many sets of chest do I do a week?', { chest: '[Cc]hest \\d+' }],
    ['gym', 'How long do my workouts take?', { mins: '65 min' }],
    ['gym', 'Which records did I break last month?', { prs: 'new bests?' }],
    ['gym', 'What achievements do I have?', { names: ach.length ? ach.slice(0, 3).map(E).join('|') : 'never' }],
    ['gym', 'Did the changes you gave me work?', { applied: 'applied \\d', what: 'Legs A with more quads' }],
    ['gym', 'Build me a push workout', { equipment: 'barbell, dumbbell, cable, machine', real: nm('bench') + '[^\\n]{0,60}', shoulder: 'Left shoulder', reps: '(?:really|x about|× about)' }],
    ['gym', 'What do you know about me?', { arms: 'bigger arms', job: 'desk', goal: '100 kg bench', days: 'days a week', football: 'football' }],
    ['gym', 'hey', { today: td }],
    ['chef', 'How much protein do I have left today?', { eaten: `protein ${Math.round(tot(td).p)}`, target: '180' }],
    ['chef', 'What should I eat before training tonight?', { allergy: 'walnuts', window: 'Pre-Workout', session: 'Legs A', fish: 'like fish' }],
    ['chef', 'What did I eat yesterday?', { steak: 'Beef steak and potatoes[^\\n]{0,40}\\d{3}', rice: 'Chicken breast with rice[^\\n]{0,40}\\d{3}', total: String(Math.round(tot(y).kcal)) }],
    ['chef', 'What can I cook with what I have?', { eggs: 'Eggs', thighs: 'Chicken thighs', allergy: 'walnuts' }],
    ['chef', 'What is on my shopping list?', { oats: 'Oats 1 kg', bananas: 'Bananas' }],
    ['chef', 'Do I have a saved meal with pasta?', { meal: 'Sunday Pastitsio' }],
    ['chef', 'How has my weight changed since the summer?', { first: K(weights[W[0]]), now: K(weights[W[W.length - 1]]) }],
    ['chef', 'Am I eating enough to grow?', { maintenance: 'maintenance', goal: 'bulk', average: 'average \\d{4}', trend: 'kg/week' }],
    ['chef', 'How did I sleep this week?', { nights: '(?:6\\.5[^\\n]*){2}', average: 'average' }],
    ['chef', 'Did I miss any supplements this week?', { vitd: 'Vitamin D', 'which days': dt(addDays(td, -2)) + '[^\\n]{0,90}(?:Creatine|Omega 3|Magnesium)' }],
    ['chef', 'How much rice did I correct you on?', { fix: '150 g' }],
    ['chef', 'Is late dinner bad for me?', { usual: '21:1\\d' }],
    ['chef', 'How do my gym days and rest days differ in food?', { gym: '2900', rest: '2500' }],
    ['chef', 'What did we talk about last time?', { chat: 'leg day number' , said: 'hack squat first' }],
    ['chef', 'Should I take magnesium?', { takes: 'Magnesium[^\\n]{0,20}\\d+/\\d+' }],
    ['chef', 'thanks!', { today: td }]];
  const out = []; for(const [coach, q, need] of Q){ const ch = { id: coach, transcript: () => '', history: () => [{ who: 'me', text: q, at: Date.now() }], turns: () => true, earlier: () => '' }; Supervisor.begin(coach, q, {}); AthleteContext._clear(); AthleteTree._clear(); settings.coachTree = tree; const t0 = performance.now(); let p = '', ids = ''; try{ if(tree){ const k = AthleteTree.packet(q, { coach, chat: 'x' + out.length }); p = (coach === 'gym' ? gcPrompt(ch, null, q) : k.text) + k.head; ids = k.ids.join(' '); } else p = coach === 'gym' ? gcPrompt(ch, null, q) : logQPrompt(q, ch) + AI.knows('food', 'chef'); }catch(e){ p = 'ERR ' + e.message; } const ms = performance.now() - t0; Supervisor.end();
    const miss = Object.entries(need).filter(([, r]) => !new RegExp(r).test(p)).map(x => x[0]); out.push({ coach, q, n: Object.keys(need).length, miss, chars: p.length, ms, ids, err: /^ERR/.test(p) ? p : '' }); }
  return out; }
(async () => { const port = srv.address().port, url = `http://localhost:${port}`, errs = [], b = await pw.chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort()); const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message)); await U.open(page, url);
  const score = [];
  for(const tree of [false, true]){ const R = await page.evaluate(run, tree), name = tree ? 'Athlete Tree' : 'old sheet', n = R.reduce((a, x) => a + x.n, 0), have = n - R.reduce((a, x) => a + x.miss.length, 0), full = R.filter(x => !x.miss.length).length, pct = Math.round(have / n * 100), avg = k => Math.round(R.filter(x => !k || x.coach === k).reduce((a, x) => a + x.chars, 0) / R.filter(x => !k || x.coach === k).length);
  if(process.env.LIST) console.log('---- ' + name); if(process.env.LIST) R.forEach(x => console.log(`${x.miss.length ? '-' : '+'} ${x.coach.padEnd(4)} ${String(x.chars).padStart(6)} ${x.q}${x.miss.length ? '   MISSING: ' + x.miss.join(', ') : ''}${x.err}${x.ids ? '\n          [' + x.ids + ']' : ''}`));
  ok(!R.some(x => x.err), name + ': every question gets a prompt' + R.filter(x => x.err).map(x => ' ' + x.q + ' ' + x.err).join());
  score.push(pct); ok(pct >= (tree ? TREE_FLOOR : FLOOR), `${name}: the facts a right answer needs, already in the AI's hands: ${pct}% (${have} of ${n}); ${full} of ${R.length} questions complete; letters per question: Gym Coach ${avg('gym')}, Food Coach ${avg('chef')}; slowest ${Math.round(Math.max(...R.map(x => x.ms)))} ms`); }
  ok(score[1] >= score[0], `the tree knows at least as much as the old sheet (${score[1]}% against ${score[0]}%)`);
  ok(!errs.length, 'no page errors ' + errs.join(' | ')); await b.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0); })();
