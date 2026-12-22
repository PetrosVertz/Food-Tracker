#!/usr/bin/env node
// Gym Coach muscle problems (owner, 2026-11-30) + the Gym Coach pill on the Gym Buddy home page.
// A muscle problem is checked with up to three yes / no questions when unclear; likely injury = red "Risk of Injury" + safe recovery time on the RECOVERY+
// map, a cramp / strain = orange, normal soreness = nothing; a mark said during a workout shows only after it ends; the next workout warns on cards that
// train that muscle; Mark As Healed removes it; works with no AI key.   Run: node tools/injury-e2e.js [--shots DIR]
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const root = path.join(__dirname, '..'), shots = arg('--shots'), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: shots ? 2 : 1 }); p.on('pageerror', e => errs.push(e.message));
  await p.route(/generativelanguage|googleapis\.com\/v1/, r => r.abort());   // no AI: everything here works on the phone
  await p.goto(`http://localhost:${port}/`);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() })); localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); });
  await p.goto(`http://localhost:${port}/?r=1`); await sleep(700); await p.evaluate(() => { location.hash = 'gym'; }); await sleep(900);
  ok(await p.evaluate(() => { const b = document.getElementById('cp-gym'); return !!b && !b.classList.contains('hide') && document.getElementById('fab').dataset.action === 'gym'; }), 'Gym Buddy home page: the Gym Coach pill sits beside the main button');
  if(shots) await p.screenshot({ path: path.join(shots, 'inj-home.png') });
  const say = async txt => { await p.evaluate(x => { const ch = { id: 'gym', said: [], cardsL: [], say(t2){ this.said.push(t2); }, cards(l){ this.cardsL.push(...l); l.forEach(c => { c.cid = 'c' + Math.random(); }); return l; }, update(c, o){ Object.assign(c, o); }, status(){} };
    window.__ch = ch; return gymCoachSend(x, ch); }, txt); await sleep(100); };
  const tap = (k, label) => p.evaluate(([k2, l]) => { const c = __ch.cardsL.find(c2 => c2.sub === t(k2) || c2.title === t(k2)); const a = c && c.actions.find(a2 => a2.label === l); if(a) a.run(c); return !!a; }, [k, label]);
  // Athlete Profile part 7 (owner: injuries → a card with Apply, never silent): the mark waits for Apply on its card
  // owner, 9 Dec 2026: the safety questions (see a doctor?) come before any mark; "No" to each keeps the usual flow
  const RF = ['injRfBack', 'injRfChest', 'injRfNerve', 'injRfUse', 'injRfBody', 'injRfLong'];
  const noFlags = () => p.evaluate(rf => { let n = 0, c; while((c = __ch.cardsL.find(c2 => rf.some(k => c2.sub === t(k)) && !c2.answered))){ c.actions.find(a2 => a2.label === t('injNo')).run(c); n++; } return n; }, RF);
  const apply = () => noFlags().then(() => p.evaluate(() => { const c = [...__ch.cardsL].reverse().find(c2 => c2.cls === 'actcard' && !c2.done); const a = c && c.actions.find(a2 => a2.label === t('actApply')); if(a) a.run(c, __ch); return !!a; }));
  const flags = () => p.evaluate(() => JSON.parse(localStorage.getItem('ft.gym.flags') || '[]').map(f => `${f.group}${f.head ? '/' + f.head : ''}:${f.level}:${f.days}`).join(','));
  // 1. unclear: questions; Yes then No = red, 7 days
  await say('my hamstring hurts'); ok(await p.evaluate(() => __ch.cardsL.length === 1 && /sharp pain/.test(__ch.cardsL[0].sub)), 'unclear: the coach asks first (sudden, sharp, a pop?)');
  await tap('injQ1', 'Yes'); await tap('injQ2', 'No'); await sleep(100);
  ok(await p.evaluate(() => __ch.cardsL.some(c => c.sub === t('injQ4'))) && !(await flags()), 'only one sign: not red yet, the coach asks if it still hurts at rest (owner: red must be really sure)');
  await tap('injQ4', 'No'); await noFlags(); await sleep(100);
  ok(!(await flags()) && await p.evaluate(() => { const c = __ch.cardsL[__ch.cardsL.length - 1]; return c.cls === 'actcard' && c.title === t('injMarkQ', { m: 'Hamstrings' }); }), 'the mark is offered as a card: nothing saved before Apply');
  ok(await apply() && await flags() === 'hamstrings:orange:2', 'one sign, fine at rest: orange (strain), about 2 days');
  await say('my hamstring hurts again'); await tap('injQ1', 'Yes'); await tap('injQ2', 'Yes'); await sleep(100); await apply();
  ok(await flags() === 'hamstrings:red:7' && await p.evaluate(() => /possible injury/.test(__ch.said.join(' '))), 'two clear signs: red "Risk of Injury" for the hamstrings, rest about 7 days');
  await say('I have a sharp pain in my shoulder'); ok(await p.evaluate(() => __ch.cardsL.length === 1) && !/shoulders/.test(await flags()), 'one danger word alone ("sharp") does not decide red: the coach asks');
  await tap('injQ1', 'Yes'); await tap('injQ2', 'No'); await tap('injQ4', 'Yes'); await sleep(100); await apply();
  ok(/shoulders:red:7/.test(await flags()), 'one sign that stays painful at rest: red, 7 days');
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('ft.gym.flags')).filter(f => f.group !== 'shoulders'); localStorage.setItem('ft.gym.flags', JSON.stringify(l)); injFlags = l; });
  ok(await p.evaluate(() => recHeadColors(RecoveryPlus.compute().tr).hamstrings === '#e5484d'), 'the RECOVERY+ map paints the hamstrings red');
  // 2. clear: two danger signs = red at once, 14 days
  await say('I felt a pop in my chest and now it is swollen'); ok(await p.evaluate(() => __ch.cardsL.length === 1 && __ch.cardsL[0].sub === t('injRfChest')), 'clear (a pop + swelling): no injury questions, only the safety check (chest: heart warning signs first)');
  await apply(); ok(/chest:red:7/.test(await flags()), 'clear: red after Apply, 7 days');
  // 3. cramp = orange; normal soreness = nothing
  await say('my calf cramped up'); await apply(); ok(/calves:orange:2/.test(await flags()), 'a cramp: orange, about 2 days');
  await say('my back is sore'); await tap('injQ1', 'No'); await tap('injQ2', 'No'); await tap('injQ3', 'No'); await sleep(100);
  ok(!/back/.test(await flags()) && await p.evaluate(() => /normal training soreness/.test(__ch.said.join(' '))), 'normal soreness: no mark, a calm answer');
  ok(await p.evaluate(() => { let c = 0; __ch.cardsL = []; return gymCoachSend('how do I avoid injuries?', { id: 'gym', say(){}, cards(){ c++; return []; }, status(){}, ask: () => Promise.reject(new Error('x')) }).catch(() => {}).then(() => c === 0); }), 'a general question about injuries is not taken as a problem');
  // 4. the Recovery page: a marked muscle on the body opens its window with the mark and its safe time; Mark As Healed removes it
  await p.evaluate(() => { location.hash = 'gym-rec'; }); await sleep(800);
  const muAl = g => p.evaluate(async g => { document.querySelectorAll('#recFig path[data-h]').forEach(x => { if(x.dataset.h === g && !window.__t){ window.__t = 1; x.dispatchEvent(new MouseEvent('click', { bubbles: true })); } }); window.__t = 0;
    await new Promise(f => setTimeout(f, 700)); return [...document.querySelectorAll('#ovRecMuBd .injal')].map(e => e.className.split(' ')[1] + ':' + e.querySelector('b').textContent + ':' + e.querySelector('small').textContent).concat((document.querySelector('#ovRecMuBd .rschip') || {}).textContent || ''); }, g);
  let v = await muAl('hamstrings');
  ok(v.length === 2 && /^red:Risk of Injury · Hamstrings:Safe to train in 7 days$/.test(v[0]) && /Injured/.test(v[1]), 'Recovery page: a tap on the hamstrings opens their window with "Risk of Injury", the safe time and Injured ' + JSON.stringify(v));
  if(shots) await p.screenshot({ path: path.join(shots, 'inj-recovery.png'), fullPage: false });
  await p.click('#ovRecMu .pbk'); await sleep(500);
  v = await muAl('calves'); ok(v.length === 2 && /^orange:/.test(v[0]) && /Strained/.test(v[1]), 'a cramp shows as Strained in the calves window ' + JSON.stringify(v));
  await p.click('#ovRecMuBd .injal.orange [data-injheal]'); await sleep(250); ok(!/calves/.test(await flags()) && !(await p.evaluate(() => document.querySelector('#ovRecMuBd .injal'))), 'Mark As Healed removes the mark (the window updates in place)');
  await p.click('#ovRecMu .pbk'); await sleep(500);
  // 5. during a workout: the mark waits until the workout ends; the next workout warns on cards that train that muscle
  await p.evaluate(() => { startSession({ id: 't', name: 'Legs', exercises: [{ exId: 'leg_ext', sets: 2, reps: '10', rest: 90 }, { exId: 'lying_curl', sets: 2, reps: '10', rest: 90 }] }); }); await sleep(700);
  await say('I tore something in my quad, sharp pain'); await sleep(100); await apply();
  ok(await p.evaluate(() => !recHeadColors(RecoveryPlus.compute().tr).quads && /when this workout ends/.test(__ch.cardsL[__ch.cardsL.length - 1].sub)), 'said during a workout: not on the map yet ("when this workout ends")');
  await p.evaluate(() => { active.exercises[0].sets[0].w = '40'; active.exercises[0].sets[0].r = '10'; active.exercises[0].sets[0].done = true; active.exercises[0].sets[0].at = Date.now(); finishWorkout(); }); await sleep(700);
  ok(await p.evaluate(() => recHeadColors(RecoveryPlus.compute().tr).quads === '#e5484d'), 'after the workout ends the quads turn red');
  await p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); startSession({ id: 't2', name: 'Legs', exercises: [{ exId: 'leg_ext', sets: 2, reps: '10', rest: 90 }, { exId: 'lat_pulldown', sets: 2, reps: '8', rest: 90 }] }); }); await sleep(800);
  v = await p.evaluate(() => [0, 1].map(i => { const w = document.querySelector(`#sesBody .exc[data-x="${i}"] .sorewarn.inj`); return w ? w.className.split(' ').pop() : '-'; }).join());
  ok(v === 'red,-', `next workout: Leg Extension carries the red warning, Lat Pulldown (no marked muscle) none (${v})`);
  // 6. see a doctor (owner, 9 Dec 2026): red flags asked as yes / no; never a diagnosis
  const doc = () => p.evaluate(() => { const c = __ch.cardsL.find(c2 => /docard/.test(c2.cls || '')); return c ? c.cls.replace('docard ', '') + ':' + c.title : null; });
  await say('my hamstring hurts'); await tap('injQ1', 'Yes'); await tap('injQ2', 'Yes'); await sleep(50);
  ok(await p.evaluate(() => /safety questions/.test(__ch.said.join(' ')) && __ch.cardsL.some(c => c.sub === t('injRfNerve')) && !__ch.cardsL.some(c => c.cls === 'actcard')), 'before any mark the coach asks the safety questions');
  await tap('injRfNerve', 'No'); await tap('injRfUse', 'Yes'); await sleep(50);
  ok(await doc() === 'today:See A Doctor Today' && await p.evaluate(() => __ch.cardsL.some(c => c.cls === 'actcard') && /not a diagnosis/.test(__ch.cardsL.find(c => /docard/.test(c.cls || '')).body)), 'can\'t use it → "See A Doctor Today" (not a diagnosis), the rest mark still offered');
  await say('my back hurts'); await tap('injQ1', 'Yes'); await tap('injQ2', 'Yes'); await sleep(50);
  ok(await p.evaluate(() => __ch.cardsL.find(c => c.sub && c.sub.startsWith('Any')).sub === t('injRfBack')), 'back pain: the first safety question is bladder / bowel / numbness between the legs');
  await tap('injRfBack', 'Yes'); await sleep(50);
  ok(await doc() === 'now:Get Urgent Help Now' && await p.evaluate(() => !__ch.cardsL.some(c => c.cls === 'actcard') && /112/.test(__ch.cardsL.find(c => /docard/.test(c.cls)).body)), 'back + bladder trouble → "Get Urgent Help Now" (112), no mark, no more questions');
  await say('my shoulder hurts'); await tap('injQ1', 'Yes'); await tap('injQ2', 'No'); await tap('injQ4', 'No'); await tap('injRfNerve', 'No'); await tap('injRfUse', 'No'); await tap('injRfBody', 'No'); await tap('injRfLong', 'Yes'); await sleep(50);
  ok(await doc() === 'soon:Book A Doctor Or Physio' && await p.evaluate(() => __ch.cardsL.some(c => c.cls === 'actcard')), 'lasted over a week / wakes at night → "Book A Doctor Or Physio", mark still offered');
  await say('my chest hurts and I feel dizzy and out of breath'); await sleep(50);
  ok(await doc() === 'now:Get Urgent Help Now' && await p.evaluate(() => __ch.cardsL.length === 1), 'chest pain + dizzy / breathless in their own words → urgent help at once, nothing else');
  await say('my left leg is numb and tingling'); await sleep(50);
  ok(await doc() === 'today:See A Doctor Today', 'numb / tingling leg in their own words → see a doctor today');
  await say('I pulled my quad, numb down my leg'); await sleep(50);
  ok(await doc() === 'today:See A Doctor Today' && await p.evaluate(() => !__ch.cardsL.some(c => c.sub === t('injRfNerve'))), 'said in their words: the doctor card, and the safety questions are not asked again');
  ok(await p.evaluate(() => { let c = 0; return gymCoachSend('what if someone has chest pain and is dizzy?', { id: 'gym', say(){}, cards(){ c++; return []; }, status(){}, ask: () => Promise.reject(new Error('x')) }).catch(() => {}).then(() => c === 0); }), 'a general question is not treated as their own emergency');
  // 7. Engines 1.0 fix 3: a hurt muscle is respected everywhere: the Recovery page, What Next, Swap, weight increases; two muscles in one message
  await p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); active = null; saveG('act'); sessions = []; injFlags = [];
    const d = n => new Date(Date.now() - n * 864e5).toISOString(), S = (n, w, r) => Array.from({ length: n }, () => ({ w, r, done: true, type: 'N' }));
    [22, 15, 8].forEach((n, i) => sessions.push({ id: 'z' + i, date: d(n).slice(0, 10), start: d(n), end: d(n - .04), name: 'Push', type: 'push', mins: 60, vol: 1, exercises: [{ exId: 'bench', reps: '6-8', sets: S(3, 80, 8) }, { exId: 'squat', reps: '6-8', sets: S(3, 100, 8) }] })); saveG('ses');
    tpls = [{ id: 'pu', name: 'Push Day', type: 'push', exercises: [{ exId: 'bench', sets: 4, reps: '6-8', rest: 150 }, { exId: 'ohp', sets: 3, reps: '8-10', rest: 120 }] }, { id: 'le', name: 'Leg Day', type: 'legs', exercises: [{ exId: 'squat', sets: 4, reps: '6-8', rest: 150 }, { exId: 'leg_ext', sets: 3, reps: '10-12', rest: 90 }] }]; saveG('tpl'); });
  await say('my knee and my shoulder hurt'); await tap('injQ1', 'Yes'); await tap('injQ2', 'Yes'); await sleep(50); await apply(); await sleep(50);
  await tap('injQ1', 'Yes'); await p.evaluate(() => { const l = __ch.cardsL.filter(c => c.sub === t('injQ1')); const c = l[l.length - 1]; c.actions.find(a => a.label === t('injYes')).run(c); }); await p.evaluate(() => { const l = __ch.cardsL.filter(c => c.sub === t('injQ2')); const c = l[l.length - 1]; c.actions.find(a => a.label === t('injYes')).run(c); }); await sleep(50); await apply();
  { const f = await flags(); ok(/quads:red/.test(f) && /shoulders:red/.test(f), 'two muscles in one message: both are asked about and marked (' + f + ')'); }
  const only = g => p.evaluate(g => { injFlags = g.map((x, i) => ({ id: 'q' + i, group: x[0], level: x[1], days: 7, at: Date.now() - 1000 })); saveG('flags'); Store.save('muscleFlags', injFlags); RecoveryPlus.invalidate(); renderRecovery(); }, g);
  await p.evaluate(() => { location.hash = 'gym-rec'; }); await sleep(600);
  await only([]); let w = await p.evaluate(() => ({ l: recWkList().map(x => x.tp.id + ':' + (x.risk ? x.risk.k : '-')).join(), up: suggestFor('squat', '6-8').act, say: recScoreSay(recScoreOf()) }));
  ok(!/inj/.test(w.l) && w.up === 'increase', `nothing hurts: no warnings, the squat goes up (${JSON.stringify(w)})`);
  await only([['quads', 'red']]); w = await p.evaluate(() => ({ l: recWkList().map(x => x.tp.id + ':' + (x.risk ? x.risk.k : '-')).join(), up: suggestFor('squat', '6-8').act, upB: suggestFor('bench', '6-8').act, say: recScoreSay(recScoreOf()), sc: recScoreOf().score, card: document.querySelector('#gRecV .rxwk').innerText }));
  ok(w.l === 'pu:-,le:inj' && /Push Day/.test(w.card) && /Most Rested/i.test(w.card), `quads marked: Leg Day goes last and is never "Most Rested" (${w.l})`);
  ok(/Quads/i.test(w.say) && /Train around it/.test(w.say) && !/train hard/i.test(w.say), 'the score window says to train around it: ' + w.say);
  ok(w.up === 'hold' && w.upB === 'increase', `no weight increase on the squat, the bench still goes up (${w.up}, ${w.upB})`);
  await p.click('#gRecV [data-recwin="wk"]'); await sleep(700);
  w = await p.evaluate(() => { const r = document.querySelectorAll('#ovRecWkBd .rswr')[1]; r.querySelector('.rswrh').click(); return r.innerText.replace(/\s+/g, ' '); }); await sleep(500);
  ok(/Train Around It/i.test(w) && /marked as injured \(2 of 2 exercises\)/.test(w) && !/Ready now/i.test(w) && !/It 100%/i.test(w), 'Workout Readiness: Leg Day says why: ' + w.slice(0, 140));
  if(shots) await p.screenshot({ path: path.join(shots, 'inj-readiness.png') });
  await p.click('#ovRecWk .pbk'); await sleep(500); await p.click('#gRecV [data-recwin="ins"]'); await sleep(900); if(shots) await p.screenshot({ path: path.join(shots, 'inj-insights.png') }); await p.click('#ovRecIns .pbk'); await sleep(500);
  await only([['quads', 'red'], ['chest', 'red'], ['shoulders', 'orange']]); w = await p.evaluate(() => document.querySelector('#gRecV .rxwk').innerText.replace(/\s+/g, ' '));
  ok(/Train Around It/i.test(w) && !/Most Rested/i.test(w), 'every saved workout loads something that hurts: "Train Around It", not "Most Rested" (' + w.slice(0, 110) + ')');
  if(shots) await p.screenshot({ path: path.join(shots, 'inj-allhurt.png') });
  // What Next and Swap during a workout
  await only([['quads', 'red']]); await p.evaluate(() => { startSession({ id: 'le', name: 'Leg Day', type: 'legs', exercises: [{ exId: 'squat', sets: 2, reps: '6-8', rest: 90 }] }); }); await sleep(700);
  w = await p.evaluate(() => { const q = id => Object.entries(exById(id).mu || {}).reduce((a, [h, v]) => a + (RecoveryCore.GROUP[h] === 'quads' ? v : 0), 0), nx = nextSuggestions(), ids = nx.flatMap(x => x.ex.map(e => e.id)); openSwap(0);
    const sw = [...document.querySelectorAll('#swList [data-ex]')].map(e => e.dataset.ex); return { n: ids.length, bad: ids.filter(i => q(i) >= 20), sn: sw.length, sbad: sw.filter(i => q(i) >= 20), sub: $('swSub').textContent, first: sw.slice(0, 4).map(i => exById(i).en) }; });
  ok(w.n > 0 && !w.bad.length, `What Next: ${w.n} ideas for leg day, none loads the hurt quads`);
  ok(w.sn > 0 && !w.sbad.length && /spare your Quads/i.test(w.sub), `Swap the squat: ${w.sn} exercises that spare the quads (${w.first.join(', ')})`);
  if(shots){ await sleep(600); await p.screenshot({ path: path.join(shots, 'inj-swap.png') }); }
  w = await p.evaluate(() => { SW.q = 'leg press'; drawSwap(); return document.querySelectorAll('#swList [data-ex]').length; }); ok(w > 0, 'Swap: a search still finds every exercise');
  // light mode + Greek
  if(shots){ await p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); active = null; saveG('act'); const u = JSON.parse(localStorage.getItem('ft.ui.v1')); u.lang = 'el'; u.theme = { ...(u.theme || {}), mode: 'light' }; localStorage.setItem('ft.ui.v1', JSON.stringify(u)); }); await p.goto(`http://localhost:${port}/?r=3#gym-rec`); await sleep(900);
    await p.evaluate(() => { location.hash = 'gym'; location.hash = 'gym-rec'; }); await sleep(700); await p.click('#gRecV [data-recwin="wk"]'); await sleep(800); await p.evaluate(() => document.querySelectorAll('#ovRecWkBd .rswr')[1].querySelector('.rswrh').click()); await sleep(500); await p.screenshot({ path: path.join(shots, 'inj-readiness-el-light.png') }); }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(1); });
