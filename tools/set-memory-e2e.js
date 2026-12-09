#!/usr/bin/env node
// Refinement patch 06 (owner notes #7, #9): each set remembers its own last completed values (Playwright, real app).
// Run: node tools/set-memory-e2e.js   (exit 1 = a check failed)
// Checks: sets 1–3 get their own kg / reps (60×10, 70×8, 80×5), set 4 comes from an older workout (Q8), a new 5th set copies the set before it;
// RIR 0 stays 0 and a missing RIR stays missing; a new set beyond last time starts empty except the kg of the set above; remembered drop stages come back as grey draft rows; half reps / negatives per set; the F mark comes back as a draft; a drop stage gets its own
// remembered kg; drafts are never saved as done, never change past workouts; ticking keeps the draft extras that are on screen, a hidden
// extra adds nothing, a cleared draft stays cleared; reload keeps everything; the next workout remembers the best completed values (the newest after a 3-week break).
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const day = n => new Date(Date.now() - n * 864e5);
const S = (id, w, r, o) => ({ id, type: 'N', w: String(w), r: String(r), done: true, at: 1, ...(o || {}) });
// older workout (10 days ago): 4 sets; the newest (3 days ago): 3 sets + a drop stage after set 3
const older = { id: 'old1', date: day(10).toISOString().slice(0, 10), start: day(10).toISOString(), end: day(10).toISOString(), mins: 40, name: 'Push', type: 'push', prs: [],
  exercises: [{ exId: 'bench', reps: '8-12', rest: 90, sets: [S('a1', 50, 12, { rir: 3 }), S('a2', 55, 10), S('a3', 60, 8), S('a4', 75, 6, { rir: 1, hr: 3 })] }] };
const newest = { id: 'new1', date: day(3).toISOString().slice(0, 10), start: day(3).toISOString(), end: day(3).toISOString(), mins: 40, name: 'Push', type: 'push', prs: [],
  exercises: [{ exId: 'bench', reps: '8-12', rest: 90, sets: [S('b1', 60, 10, { rir: 2, hr: 1 }), S('b2', 70, 8, { rir: 0, ng: 2 }), S('b3', 80, 5, { type: 'F' }), S('b4', 65, 6, { type: 'D', drop: true })] }] };
const TPL = { id: 't1', name: 'Push', type: 'push', exercises: [{ exId: 'bench', sets: 4, reps: '8-12', rest: 90 }] };

(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await page.evaluate(([o, n]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.sessions', JSON.stringify([o, n]));
    localStorage.setItem('ft.settings.v1', JSON.stringify({ gx: { half: true, neg: true, rir: true } })); }, [older, newest]);
  await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(500);
  const hist0 = await page.evaluate(() => JSON.stringify(sessions));
  await page.evaluate(t => startSession(t), TPL); await page.waitForTimeout(600);

  const rows = () => page.evaluate(() => [...document.querySelectorAll('#sesBody .exc[data-x="0"] .setrow')].map(r => { const j = +r.dataset.s, x = document.querySelector(`#sesBody .exc[data-x="0"] [data-sxrow="${j}"]`);
    return { j, w: r.querySelector('[data-w]').placeholder, r: r.querySelector('[data-r]').placeholder, wv: r.querySelector('[data-w]').value, lbl: r.querySelector('[data-type]').textContent.trim(),
      rir: x ? [...x.querySelectorAll('[data-rir].mem')].map(b => b.textContent) : null, rirOn: x ? [...x.querySelectorAll('[data-rir].on')].map(b => b.textContent) : null,
      hr: x && x.querySelector('[data-sxpick="hr"]') ? { mem: x.querySelector('[data-sxpick="hr"]').classList.contains('mem'), v: x.querySelector('[data-sxpick="hr"] b').textContent } : null,
      ng: x && x.querySelector('[data-sxpick="ng"]') ? { mem: x.querySelector('[data-sxpick="ng"]').classList.contains('mem'), v: x.querySelector('[data-sxpick="ng"] b').textContent } : null }; }));
  let R = await rows();
  // owner C6.4 / H5.2: set 3 had a drop set last time, so its remembered drop stage appears by itself as a grey draft row (hint 65 x 6, nothing typed, never done)
  let D = await page.evaluate(() => active.exercises[0].sets.map(s => ({ drop: !!s.drop, dm: !!s.dm, w: s.w, done: s.done })));
  ok(D.length === 5 && D[3].drop && D[3].dm && D[3].w === '' && !D[3].done && R[3].w === '65' && R[3].r === '6' && R[3].lbl === 'D', `the remembered drop stage comes back as a grey draft row under set 3: ${R[3].lbl} ${R[3].w}×${R[3].r}`);
  // swipe it away (the set-row swipe deletes it): it does not come back when the card is drawn again or the exercise's memory runs again
  await page.evaluate(() => { const x = active.exercises[0]; x.sets.splice(3, 1); memTypes(x, x.sets); saveG('act'); renderSession(); }); await page.waitForTimeout(250);
  D = await page.evaluate(() => active.exercises[0].sets.filter(s => s.drop).length); ok(D === 0, 'a dismissed remembered drop row stays dismissed');
  R = await rows();
  ok(R[0].w === '60' && R[0].r === '10' && R[1].w === '70' && R[1].r === '8' && R[2].w === '80' && R[2].r === '5', `#7 sets 1–3 each get their own memory: ${R.slice(0, 3).map(z => z.w + '×' + z.r).join(', ')}`);
  ok(R[3].w === '75' && R[3].r === '6', `Q8 set 4 uses the most recent completed set 4, from the older workout: ${R[3].w}×${R[3].r}`);
  ok(JSON.stringify(R[0].rir) === '["2"]' && R[0].hr.mem && R[0].hr.v === '1' && !R[0].ng.mem, '#9 set 1: draft RIR 2, half reps 1, no negatives');
  ok(JSON.stringify(R[1].rir) === '["0"]' && R[1].ng.mem && R[1].ng.v === '2', '#9 set 2: RIR 0 is remembered as 0 (not missing), negatives 2');
  ok(JSON.stringify(R[2].rir) === '[]' && !R[2].hr.mem && !R[2].ng.mem, '#9 set 3: no RIR last time stays no RIR (nothing inferred)');
  ok(R[2].lbl === 'F' && R[0].lbl === '1', `Q7 failure status: set 3 starts marked F (draft), set 1 stays normal (${R.map(z => z.lbl).join(' ')})`);
  let A = await page.evaluate(() => active.exercises[0].sets.map(s => ({ w: s.w, r: s.r, done: s.done, rir: s.rir, hr: s.hr, ng: s.ng })));
  ok(A.every(s => s.w === '' && s.r === '' && !s.done && s.rir === undefined && s.hr === undefined && s.ng === undefined), 'drafts are hints only: no set holds a value or is done');

  // 5th set: no memory anywhere. Owner C6.1: it starts empty: kg hint from the set above only; reps, half reps, negatives and RIR at a grey 0
  await page.click('#sesBody .exc[data-x="0"] [data-addset]'); await page.waitForTimeout(300); R = await rows();
  ok(R[4].w === '75' && R[4].r === '0' && JSON.stringify(R[4].rir) === '[]' && R[4].hr.v === '0' && !R[4].hr.mem && R[4].ng.v === '0', `C6.1 a new 5th set: kg from set 4 (${R[4].w}), reps ${R[4].r}, no RIR, half reps ${R[4].hr.v}, negatives ${R[4].ng.v}`);

  // drop stage: its own remembered kg (65), not the computed lighter weight
  await page.evaluate(() => { addDrop(active.exercises[0], 2); saveG('act'); renderSession(); }); await page.waitForTimeout(300); R = await rows();
  A = await page.evaluate(() => active.exercises[0].sets.map(s => ({ w: s.w, drop: !!s.drop })));
  ok(A[3].drop && A[3].w === '' && R[3].w === '65' && R[3].r === '6', `Q7 drop stage remembered: hint ${R[3].w}×${R[3].r}, nothing typed`);
  await page.evaluate(() => { active.exercises[0].sets.splice(3, 1); saveG('act'); renderSession(); }); await page.waitForTimeout(200);

  // tick set 2: kg / reps from the hints, RIR 0 and negatives 2 kept
  await page.click('#sesBody .exc[data-x="0"] .setrow[data-s="1"] [data-ok]'); await page.waitForTimeout(1500);
  A = await page.evaluate(() => active.exercises[0].sets[1]);
  ok(A.done && A.w === '70' && A.r === '8' && A.rir === 0 && A.ng === 2 && A.hr === undefined && !A.dx, `ticking keeps the draft on screen: ${A.w}×${A.r}, RIR ${A.rir}, neg ${A.ng}`);

  // set 1: confirm then clear the remembered RIR, tick: no RIR, half reps kept
  const rirBtn = '#sesBody .exc[data-x="0"] [data-sxrow="0"] [data-rir="2"]';
  await page.click(rirBtn); await page.waitForTimeout(200); R = await rows();
  ok(JSON.stringify(R[0].rirOn) === '["2"]', 'tapping the grey RIR confirms it');
  await page.click(rirBtn); await page.waitForTimeout(200); R = await rows();
  ok(JSON.stringify(R[0].rir) === '[]' && JSON.stringify(R[0].rirOn) === '[]', 'a second tap clears it and the grey draft does not come back');
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(500); await page.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await page.waitForTimeout(500);
  R = await rows(); A = await page.evaluate(() => active.exercises[0].sets.map(s => ({ w: s.w, done: s.done, rir: s.rir })));
  ok(A[1].done && A[1].rir === 0 && JSON.stringify(R[0].rir) === '[]' && R[2].w === '80' && R[4].w === '75', 'reload: done values, the cleared draft and the remaining hints are all kept');
  await page.click('#sesBody .exc[data-x="0"] .setrow[data-s="0"] [data-ok]'); await page.waitForTimeout(1500);
  A = await page.evaluate(() => active.exercises[0].sets[0]);
  ok(A.done && A.w === '60' && A.r === '10' && A.rir === undefined && A.hr === 1 && !A.dx, `set 1 saved without the cleared RIR, half reps 1 kept (rir ${A.rir})`);

  // RIR hidden in Exercise Settings: ticking set 4 (draft RIR 1 from memory) adds no RIR
  await page.evaluate(() => { settings.gx.rir = false; renderSession(); });
  await page.click('#sesBody .exc[data-x="0"] .setrow[data-s="3"] [data-ok]'); await page.waitForTimeout(1500);
  A = await page.evaluate(() => active.exercises[0].sets[3]);
  ok(A.done && A.w === '75' && A.rir === undefined && A.hr === 3, `hidden RIR adds no data (rir ${A.rir}); visible half reps kept (${A.hr})`);
  await page.evaluate(() => { settings.gx.rir = true; });

  // typing into a draft never changes past workouts
  await page.fill('#sesBody .exc[data-x="0"] .setrow[data-s="2"] [data-w]', '100'); await page.dispatchEvent('#sesBody .exc[data-x="0"] .setrow[data-s="2"] [data-w]', 'input');
  ok(await page.evaluate(h => JSON.stringify(sessions) === h, hist0), 'past workouts are unchanged by drafts, edits and ticks');

  // finish: set 3 typed (100 kg) but reps empty and set 5 untouched → neither saved as done; no draft marker saved
  await page.evaluate(() => { active.exercises[0].sets[2].w = ''; saveG('act'); });
  await page.evaluate(() => finishWorkout()); await page.waitForTimeout(800);
  const last = await page.evaluate(() => { const s = sessions[sessions.length - 1]; return s.exercises[0].sets.map(z => ({ w: z.w, r: z.r, rir: z.rir, hr: z.hr, ng: z.ng, dx: z.dx, done: z.done })); });
  ok(last.length === 3 && last.every(z => z.done && z.dx === undefined), `only the 3 ticked sets are saved (${last.map(z => z.w + '×' + z.r).join(', ')}), no draft marker`);

  // next workout: set 1 = the newest completed set 1 (no RIR now). A saved workout keeps only ticked sets, so its 3rd completed set (75×6) is
  // "set 3"; set 4 is not in it, so set 4 falls back to the older workout's set 4 (75×6, RIR 1, half reps 3)
  await page.evaluate(() => { document.querySelectorAll('.ov.open').forEach(o => o.classList.remove('open')); });
  await page.evaluate(t => startSession(t), TPL); await page.waitForTimeout(600); R = await rows();
  // owner 8 Dec 2026: while training regularly each set remembers its BEST (highest estimated strength; ties: newest): set 3 is the 80×5 from
  // 3 days ago (above today's 75×6), and a failure set keeps its failure drop after it; set 4 still comes from the older workout (75×6, RIR 1)
  const L4 = R[R.length - 1];
  ok(R[0].w === '60' && R[1].w === '70' && JSON.stringify(R[1].rir) === '["0"]' && R[2].w === '80' && R[2].r === '5' && L4.w === '75' && JSON.stringify(L4.rir) === '["1"]',
    `next workout remembers the best completed value of each set: ${R.map(z => z.w + '×' + z.r + (z.rir && z.rir.length ? ' RIR ' + z.rir : '')).join(', ')}`);

  // slots: Left / Right rows and drop stages keep their own place
  const sl = await page.evaluate(() => setSlots([{ type: 'W' }, { type: 'N', side: 'L' }, { type: 'N', side: 'R' }, { type: 'D', drop: true, side: 'L' }, { type: 'D', drop: true, side: 'R' }, { type: 'N', side: 'L' }, { type: 'N', side: 'R' }]));
  ok(JSON.stringify(sl) === '["W1","M1L","M1R","M1.1L","M1.1R","M2L","M2R"]', 'slots: warm-up, L / R sides and drop stages each keep their own memory: ' + sl.join(' '));

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall set memory checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
