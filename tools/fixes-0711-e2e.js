#!/usr/bin/env node
// 0.7.11 batches 1 + 2 (docs/fixes-0.7.11.md) in the real app (Playwright): camera / scan button (#1, #5), Reopen pill (#2), Save As New Workout
// leave-out (#7), pull-down close (#8), drum picker (#9), drop stage ticks (#14), drop chain memory (#15), coach from the pill closes back into the pill, a moved bubble stays (#19); Skip Exercise (#3), Left/Right chain (#10), Start Workout vs Week Planner (#6).
// Run: node tools/fixes-0711-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const S = (w, r, o) => ({ id: Math.random().toString(36).slice(2), type: 'N', w: String(w), r: String(r), done: true, ...o });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const boot = async (o = {}) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.on('pageerror', e => errs.push(e.message));
    if(o.tendon) await page.addInitScript(() => { window.__tendonOn = true; });   // #18 is built but hidden (config.js TENDON_ON); its tests switch it on
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await page.evaluate(o => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), ...(o.ui || {}) }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' }));
      if(o.active) localStorage.setItem('ft.gym.active', JSON.stringify(o.active)); if(o.sessions) localStorage.setItem('ft.gym.sessions', JSON.stringify(o.sessions)); }, o);
    await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(500);
    if(o.active) { await page.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await page.waitForTimeout(500); }
    return page;
  };
  const act = ex => ({ id: 'a1', date: day(0), start: new Date(Date.now() - 6e5).toISOString(), clock0: Date.now() - 6e5, name: 'Push', type: 'push', prs: [], exercises: ex });

  // ---- #1 #5: the camera / scan button
  let p = await boot();
  await p.evaluate(() => { AI.hasKey = () => true; aiGate(); document.getElementById('cp-chef').click(); }); await p.waitForTimeout(700);
  const camBox = () => p.evaluate(() => { const c = document.getElementById('coachCam').getBoundingClientRect(), s = document.getElementById('coachSend').getBoundingClientRect(), b = document.getElementById('coachIn').closest('.cbox').getBoundingClientRect(); return { cb: c.bottom, sb: s.bottom, cw: c.width, sw: s.width, mid: Math.abs((c.top + c.bottom) / 2 - (b.top + b.bottom) / 2), inb: c.top >= b.top - 1 && c.bottom <= b.bottom + 1 }; });
  let g = await camBox(); ok(Math.abs(g.cb - g.sb) < 1.5 && Math.abs(g.cw - g.sw) < 1, '#1 camera button is the twin of Send (same size, same bottom line)');
  await p.evaluate(() => { const t = document.getElementById('coachIn'); t.value = 'long '.repeat(60); t.dispatchEvent(new Event('input')); }); await p.waitForTimeout(250);
  g = await camBox(); ok(g.mid < 1.5 && g.inb, '#5 a long message: the camera stays inside the box, centred on it (owner 15 Dec: in-box camera)');
  await p.evaluate(() => { const t = document.getElementById('coachIn'); t.value = ''; t.dispatchEvent(new Event('input')); }); await p.waitForTimeout(250);
  const cam = await p.locator('#coachCam').boundingBox(), cx = cam.x + cam.width / 2, cy = cam.y + cam.height / 2;
  await p.mouse.click(cx, cy); await p.waitForTimeout(650);
  ok(await p.evaluate(() => document.getElementById('coachPick').classList.contains('open')), '#1 first press: the two circles come out');
  ok(await p.evaluate(() => new DOMMatrix(getComputedStyle(document.getElementById('coachChips')).transform).m41 > 60), '#1 the quick pills slide right to make room');
  await p.mouse.click(cx, cy); await p.waitForTimeout(450);
  ok(await p.evaluate(() => !document.getElementById('coachPick').classList.contains('open')), '#1 second press folds them back');
  ok(await p.evaluate(() => Math.abs(new DOMMatrix(getComputedStyle(document.getElementById('coachChips')).transform).m41) < 3), '#1 the quick pills slide back');

  // ---- #19, changed by the owner on 22 Dec 2026: opened from the pill, closing goes back into the pill; only moving the bubble itself (also out of its open chat) makes it stay a bubble
  for(const [id, pg] of [['chef', 'today'], ['gym', 'gym']]){
    await p.close(); p = await boot(); await p.evaluate(pg => { location.hash = pg; AI.hasKey = () => true; aiGate(); }, pg); await p.addStyleTag({ content: '#toast{display:none!important}' });   // a passing notice may lie over the bubble
    await p.waitForTimeout(900);
    const st = () => p.evaluate(id => { const b = document.getElementById('cb-' + id), pl = document.getElementById('cp-' + id), r = b && b.getBoundingClientRect();
      return { b: r && { x: r.left + r.width / 2, y: r.top + r.height / 2 }, n: document.querySelectorAll('.coachbub').length, pill: !pl.classList.contains('hide') && pl.getClientRects().length > 0 && +getComputedStyle(pl).opacity > .95, open: document.getElementById('ovCoach').classList.contains('open') }; }, id);
    const drag = async (x, y) => { const v = await st(); await p.mouse.move(v.b.x, v.b.y); await p.mouse.down(); await p.mouse.move(v.b.x - 6, v.b.y + 14, { steps: 3 }); await p.mouse.move(x, y, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(900); };
    for(const how of ['back arrow', 'bubble tap']){
      await p.click('#cp-' + id); await p.waitForTimeout(700); let v = await st(); ok(v.open && v.b && !v.pill, `#19 ${id}: the pill opens the chat as a bubble`);
      if(how === 'bubble tap') await p.mouse.click(v.b.x, v.b.y);
      else await p.click('#coachBack');
      await p.waitForTimeout(1200); v = await st(); ok(!v.open && !v.n && v.pill, `#19 ${id}: closed (${how}): back in its pill, no bubble left`); }
    // the bubble itself moved while its chat is open: the chat closes, the bubble follows the finger and stays
    await p.click('#cp-' + id); await p.waitForTimeout(700); const o = await st(); await p.mouse.move(o.b.x, o.b.y); await p.mouse.down(); await p.mouse.move(o.b.x - 6, o.b.y + 14, { steps: 3 }); await p.mouse.move(70, 420, { steps: 12 }); await p.waitForTimeout(400);
    const m = await st(); ok(!m.open && m.b && Math.hypot(m.b.x - 70, m.b.y - 420) < 4, `#19 ${id}: pulled out of its chat: the chat closes, the bubble is under the finger`);
    await p.mouse.up(); await p.waitForTimeout(900); const a = await st(); ok(a.b && !a.open && !a.pill && a.b.x < 60 && Math.abs(a.b.y - 420) < 4, `#19 ${id}: moved: it stays a bubble where it was left`);
    await p.mouse.click(a.b.x, a.b.y); await p.waitForTimeout(700); ok((await st()).open, `#19 ${id}: the moved bubble opens its chat`);
    await p.click('#coachBack'); await p.waitForTimeout(1000); const z = await st(); ok(!z.open && z.b && !z.pill && Math.hypot(z.b.x - a.b.x, z.b.y - a.b.y) < 3, `#19 ${id}: closed again: still a bubble, in the same place`);
    await p.click('#cb-' + id); await p.waitForTimeout(700); await drag(300, 800); const q = await st(); ok(!q.n && q.pill && !q.open, `#19 ${id}: pulled from its chat onto the pill's spot: back in its pill`); }
  // the chat led to a page without the pill: no bubble left behind, the pill is back on its own page
  await p.close(); p = await boot(); await p.evaluate(() => { location.hash = 'today'; AI.hasKey = () => true; aiGate(); }); await p.waitForTimeout(700);
  await p.click('#cp-chef'); await p.waitForTimeout(700); await p.evaluate(() => { Coach.minimize(); location.hash = 'gym'; }); await p.waitForTimeout(1000);
  ok(await p.evaluate(() => !document.querySelector('.coachbub')), '#19 closed onto another page: no bubble left behind');
  await p.evaluate(() => { location.hash = 'today'; }); await p.waitForTimeout(1000); ok(await p.evaluate(() => !document.getElementById('cp-chef').classList.contains('hide')), '#19 the pill waits on its own page');

  // ---- #7: Save As New Workout, a change left out
  await p.close(); p = await boot();
  const tp = await p.evaluate(() => { const ids = LIB.slice(0, 6).map(e => e.id); tpls.push({ id: 'tp1', name: 'Push', type: 'push', exercises: ids.slice(0, 3).map(id => ({ exId: id, sets: 3, reps: '8', rest: 90 })) });
    const S = n => Array.from({ length: n }, () => ({ id: uid(), type: 'N', w: '50', r: '8', done: true }));
    askSaveTpl({ id: 's1', tplId: 'tp1', name: 'Push', exercises: [{ exId: ids[0], reps: '8', rest: 90, sets: S(4) }, { exId: ids[3], reps: '10', rest: 60, sets: S(3) }, { exId: ids[4], reps: '12', rest: 60, sets: S(2) }, { exId: ids[5], reps: '12', rest: 60, sets: S(2) }] });
    const bs = document.querySelectorAll('#svChg [data-svc]'); bs[0].click(); bs[2].click(); bs[1].click(); bs[1].click();
    const off = [...bs].map(b => b.classList.contains('off')); document.getElementById('svSave').click(); return { ids, off, got: tpls[tpls.length - 1].exercises.map(e => e.exId) }; });
  ok(tp.off.join() === 'true,false,true', '#7 tapped changes grey out, tapping again keeps a change');
  ok(tp.got.join() === [tp.ids[0], tp.ids[1], tp.ids[4]].join(), '#7 left-out swap keeps the old exercise, left-out addition is not saved');
  ok(await p.evaluate(() => !sessions.some(s => 'off' in s || 'tp' in s)), '#7 nothing of the window is saved on a workout');

  // ---- #8: pulled down, it keeps going and never jumps back up
  await p.evaluate(() => { askSaveTpl({ id: 's2', name: 'X', exercises: [{ exId: LIB[0].id, reps: '8', rest: 90, sets: [{ id: 'q', type: 'N', w: '5', r: '5', done: true }] }] }); }); await p.waitForTimeout(500);
  const hd = await p.locator('#ovSaveTpl .pop-hd').boundingBox(), hx = hd.x + hd.width / 2, hy = hd.y + hd.height / 2;
  await p.mouse.move(hx, hy); await p.mouse.down(); for(let i = 1; i <= 10; i++){ await p.mouse.move(hx, hy + i * 25); await p.waitForTimeout(16); } await p.mouse.up();
  const ys = []; for(let i = 0; i < 6; i++){ ys.push(await p.evaluate(() => { const sh = document.querySelector('#ovSaveTpl>.sheet'); return getComputedStyle(sh).display === 'none' || !document.getElementById('ovSaveTpl').matches('.open,.closing') ? null : new DOMMatrix(getComputedStyle(sh).transform).m42; })); await p.waitForTimeout(30); }
  const seen = ys.filter(v => v != null); ok(seen.length && seen.every((v, i) => v >= 200 && (!i || v >= seen[i - 1] - .5)), '#8 pulled down: moves on down from the finger, never back up (' + seen.map(Math.round).join(' ') + ')');
  await p.waitForTimeout(300); ok(await p.evaluate(() => !document.getElementById('ovSaveTpl').matches('.open,.closing,.pulled') && !document.querySelector('#ovSaveTpl>.sheet').style.transform), '#8 closed and tidy afterwards');

  // ---- #9: drum picker
  await p.close(); p = await boot({ active: act([{ exId: 'bench', reps: '8', rest: 90, sets: [S(60, 8, { done: false })] }]) });
  await p.evaluate(() => openSx(active.exercises[0], 0, 'ng')); await p.waitForTimeout(450);
  const wb = await p.locator('#sxWheel').boundingBox(), wx = wb.x + wb.width / 2, wy = wb.y + wb.height / 2;
  await p.mouse.move(wx, wy + 50); await p.mouse.down(); for(let i = 1; i <= 5; i++){ await p.mouse.move(wx, wy + 50 - i * 20); await p.waitForTimeout(14); } await p.mouse.up();
  const ps = []; for(let i = 0; i < 18; i++){ ps.push(await p.evaluate(() => document.getElementById('sxWheel')._drum.pos)); await p.waitForTimeout(50); }
  const fin = ps[ps.length - 1]; ok(Number.isInteger(fin) && fin >= 3 && fin <= 10, '#9 a flick carries a few numbers and rests exactly on one (' + fin + ')');
  ok(ps.every((v, i) => !i || v >= ps[i - 1] - 1e-6), '#9 it slows down smoothly, never jumps back');
  await p.evaluate(() => document.querySelector('#sxWheel [data-dn="2"]').click()); await p.waitForTimeout(700); await p.evaluate(() => document.getElementById('sxDone').click()); await p.waitForTimeout(200);
  ok(await p.evaluate(() => active.exercises[0].sets[0].ng) === 2, '#9 tap a number, Done: saved');

  // ---- #2 #14: drop stages tick together, Reopen pill
  await p.close(); p = await boot({ active: act([{ exId: 'bench', reps: '8', rest: 90, t0: Date.now() - 5e5, sets: [S(60, 8, { type: 'D', done: false }), S(50, 8, { type: 'D', drop: true, done: false }), S(40, 8, { type: 'D', drop: true, done: false })] }, { exId: 'ohp', reps: '8', rest: 90, sets: [S(30, 8, { done: false })] }]) });
  await p.evaluate(() => document.querySelector('#sesBody>.exc:first-child .setrow[data-s="2"] [data-ok]').click()); await p.waitForTimeout(700);
  ok(await p.evaluate(() => active.exercises[0].sets.slice(0, 3).every(s => s.done)), '#14 ticking the last drop stage ticks the stages above and its set');
  await p.evaluate(() => { active.exercises[0].ended = true; renderSession(); }); await p.waitForTimeout(300);
  const rp = await p.evaluate(() => { const c = document.querySelector('#sesBody>.exc:first-child'), b = c.querySelector('[data-reopen]'), n = c.querySelector('.exname'); return b ? { pill: b.classList.contains('reopenpill'), above: b.getBoundingClientRect().bottom <= n.getBoundingClientRect().top + 2, foot: !c.querySelector('.exdone [data-reopen]') } : null; });
  ok(rp && rp.pill && rp.above && rp.foot, '#2 Reopen is a pill above the title, the bottom line keeps only the totals');
  await p.evaluate(() => document.querySelector('#sesBody>.exc:first-child [data-reopen]').click()); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !active.exercises[0].ended), '#2 the pill reopens it');

  // ---- #15: a drop chain is remembered whole, from one workout
  await p.close();
  const A = { id: 'sA', date: day(3), start: day(3) + 'T10:00:00Z', end: day(3) + 'T11:00:00Z', name: 'Push', exercises: [{ exId: 'bench', reps: '8', rest: 90, sets: [S(60, 8, { type: 'D' }), S(50, 6, { type: 'D', drop: true }), S(40, 6, { type: 'D', drop: true })] }] };
  const B = { id: 'sB', date: day(1), start: day(1) + 'T10:00:00Z', end: day(1) + 'T11:00:00Z', name: 'Push', exercises: [{ exId: 'bench', reps: '8', rest: 90, sets: [S(55, 8, { type: 'D' }), S(52, 8, { type: 'D', drop: true }), S(30, 5, { type: 'D', drop: true })] }] };
  p = await boot({ sessions: [A, B], active: act([{ exId: 'bench', reps: '8', rest: 90, sets: [S('', '', { done: false, w: '', r: '' })] }]) });
  const mem = await p.evaluate(() => { const x = active.exercises[0]; memTypes(x, x.sets); return { n: x.sets.filter(s => s.drop).length, m: setMemory(x, active.id) }; });
  ok(mem.n === 2, '#15 both remembered drop stages show at once (' + mem.n + ')');
  ok(mem.m['M1.1'] && mem.m['M1.1'].w === '50' && mem.m['M1.2'].w === '40', '#15 the stages come from the same workout as the set (50, 40)');

  // ---- Batch 2 #3: Skip Exercise while untouched, End Exercise once anything is typed or ticked; 3 skips in a row -> a swap nudge
  await p.close();
  const past = [3, 2, 1].map(n => ({ id: 'p' + n, date: day(n * 2), start: day(n * 2) + 'T10:00:00Z', end: day(n * 2) + 'T11:00:00Z', name: 'Push', prs: [], skips: ['ohp'], exercises: [{ exId: 'bench', reps: '8', rest: 90, sets: [S(60, 8)] }] }));
  p = await boot({ sessions: past, active: act([{ exId: 'bench', reps: '8', rest: 90, sets: [S('', '', { done: false })] }, { exId: 'ohp', reps: '8', rest: 90, sets: [S('', '', { done: false }), S('', '', { done: false })] }]) });
  const lbl = i => p.evaluate(i => document.querySelector(`#sesBody .exc[data-x="${i}"] [data-endex]`).textContent.trim(), i);
  ok(await lbl(0) === 'Skip Exercise', '#3 untouched exercise: Skip Exercise');
  await p.locator('#sesBody .exc[data-x="0"] [data-w]').first().fill('60'); await p.waitForTimeout(120);
  ok(await lbl(0) === 'End Exercise', '#3 typing a number turns it into End Exercise');
  await p.locator('#sesBody .exc[data-x="0"] [data-w]').first().fill(''); await p.waitForTimeout(120);
  ok(await lbl(0) === 'Skip Exercise', '#3 clearing it turns it back into Skip Exercise');
  ok(await p.evaluate(() => GymIntel.skipRun('ohp', active.id)) === 3, '#3 three skips in a row are counted');
  await p.evaluate(() => gcNudgeCheck());
  const nd = await p.evaluate(() => GC_NUDGE && { op: GC_NUDGE.op && GC_NUDGE.op.type, text: t(GC_NUDGE.text[0], GC_NUDGE.text[1]) });
  ok(nd && nd.op === 'swap' && /skipped/i.test(nd.text), '#3 the coach offers a swap after 3 skips' + (nd ? ' (' + nd.text + ')' : ''));
  await p.evaluate(() => { document.activeElement.blur(); document.querySelector('#sesBody .exc[data-x="1"] [data-endex]').click(); }); await p.waitForTimeout(400);
  ok(await p.evaluate(() => { const x = active.exercises[1], c = document.querySelector('#sesBody .exc[data-x="1"]'); return x.ended && x.skipped && !!c.querySelector('.exdone.skp') && !!c.querySelector('[data-reopen]'); }), '#3 the card shows Skipped with a Reopen pill');
  await p.locator('#sesBody .exc[data-x="0"] [data-w]').first().fill('60'); await p.evaluate(() => { active.exercises[0].sets[0].r = '8'; });
  await p.evaluate(() => finishWorkout()); await p.waitForTimeout(300);
  ok(await p.evaluate(() => JSON.stringify(sessions[sessions.length - 1].skips)) === '["ohp"]', '#3 the saved workout remembers the skip');
  ok(await p.evaluate(() => (AthleteState.habits().skips || []).some(s => s.exId === 'ohp' || s.id === 'ohp' || s === 'ohp')), '#3 the athlete profile sees the habit');

  // ---- Batch 2 #10: a chain between each Left/Right pair, linked fills both sides, unlinked keeps them apart, and it is remembered
  await p.close();
  const uni = { exId: 'lateral_db', reps: '12', rest: 60, uni: true, sets: [S('', '', { done: false, side: 'L', pr: 'p1' }), S('', '', { done: false, side: 'R', pr: 'p1' }), S('', '', { done: false, side: 'L', pr: 'p2' }), S('', '', { done: false, side: 'R', pr: 'p2' })] };
  p = await boot({ active: act([uni]) });
  ok(await p.evaluate(() => document.querySelectorAll('#sesBody [data-lrlink]').length) === 2, '#10 one chain per Left/Right pair');
  await p.evaluate(() => document.querySelectorAll('#sesBody [data-lrlink]')[1].click()); await p.waitForTimeout(200);
  ok(await p.evaluate(() => !document.querySelectorAll('#sesBody [data-lrlink]')[1].classList.contains('on') && document.querySelectorAll('#sesBody [data-lrlink]')[0].classList.contains('on')), '#10 a tap unlinks only that pair');
  const ws = p.locator('#sesBody .setrow [data-w]'); await ws.nth(0).fill('12'); await ws.nth(2).fill('10'); await p.waitForTimeout(120);
  ok(await p.evaluate(() => active.exercises[0].sets.map(s => s.w).join(',')) === '12,12,10,', '#10 linked pair fills both sides, unlinked pair keeps them apart');
  await p.evaluate(() => { active.exercises[0].sets.forEach(s => { s.w = s.w || '9'; s.r = '12'; s.done = true; }); finishWorkout(); }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => { const x = { exId: 'lateral_db', reps: '12', rest: 60, uni: true, sets: [newSet(), newSet(), newSet(), newSet()] }; ['L', 'R', 'L', 'R'].forEach((sd, i) => { x.sets[i].side = sd; x.sets[i].pr = 'q' + (i >> 1); }); memTypes(x, x.sets); return [x.sets[0].ul, x.sets[2].ul].join(','); }) === ',1', '#10 next time the second pair starts unlinked (remembered)');

  await p.close(); p = await boot({ active: act([JSON.parse(JSON.stringify(uni))]) });
  await p.evaluate(() => { active.exercises[0].sets.forEach(s => { s.w = '10'; s.r = '12'; }); renderSession(); document.querySelectorAll('#sesBody [data-lrlink]')[1].click(); const k = () => document.querySelectorAll('#sesBody .setrow [data-ok]'); k()[0].click(); if(!active.exercises[0].sets[1].done) k()[1].click(); k()[2].click(); if(!active.exercises[0].sets[3].done) k()[3].click(); });
  const lrf = await p.evaluate(() => Promise.resolve().then(() => [...document.querySelectorAll('#sesBody [data-lrlink]')].slice(0, 2).map(c => c.classList.contains('fin') ? 'fin' : c.classList.contains('gone') ? 'gone' : 'live').join(',')));
  ok(lrf === 'fin,gone', '#10 finished: a linked pair keeps only a plain grey chain, an unlinked pair shows nothing (' + lrf + ')');

  // ---- Batch 2 #6: Start Workout never sits over the Week Planner, and the planner is never cut on a small phone
  await p.close(); p = await browser.newPage({ viewport: { width: 375, height: 667 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${port}/`); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() })); localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); });
  await p.goto(`http://localhost:${port}/?r=1`); await p.waitForTimeout(500); await p.evaluate(() => switchTab(1, 'gym')); await p.waitForTimeout(1200);
  const wk = await p.evaluate(() => { const w = document.getElementById('ghWeek'); return w.scrollHeight <= w.clientHeight + 1; });
  ok(wk, '#6 small phone: the Week Planner shows whole (title not cut)');
  await p.evaluate(() => new Promise(r => { const b = document.body; b.classList.add('pillsunk'); setTimeout(() => { b.classList.remove('pillsunk'); setTimeout(() => { renderGymHub(); setTimeout(r, 900); }, 60); }, 700); }));
  const ov = await p.evaluate(() => document.getElementById('gBento').getBoundingClientRect().bottom - document.getElementById('fab').getBoundingClientRect().top);
  ok(ov < 0, '#6 drawn while the pill slides back in: the tiles still end above Start Workout (' + Math.round(ov) + ' px)');

  // ---- Batch 4 #12: an exercise you know counts fully; a new one's early jump counts only part of the way
  await p.close();
  const one = (id, d, ex) => ({ id, date: day(d), start: day(d) + 'T10:00:00Z', end: day(d) + 'T11:00:00Z', name: 'W', prs: [], exercises: ex });
  const legs = [8, 6].map((d, i) => one('L' + i, d, [{ exId: 'leg_ext', reps: '10', sets: [S([40, 60][i], 10)] }]));
  p = await boot({ sessions: legs, ui: {} }); await p.evaluate(() => { settings.sbmPeriod = 0; });
  const q = await p.evaluate(() => sbmStat(sbmMuscles().find(m => m.key === 'quads')).pct);
  ok(Math.abs(q - ((Math.exp(.36 * Math.log(60 / 40)) - 1) * 100)) < .01 && q < 20, '#12 a new exercise: 40 → 60 kg the second time moves quads only about a third of the way (+' + q.toFixed(1) + '%, not +50%)');
  ok(await p.evaluate(() => sbmFam(1) < sbmFam(3) && sbmFam(3) < sbmFam(5) && sbmFam(5) === 1 && sbmFam(9) === 1), '#12 its share grows each time and is full from the 6th workout');

  // ---- Batch 4 #13: set memory from a workout where the exercise sat at a similar spot (fresh or tired)
  await p.close();
  const filler = n => ({ exId: 'cable_fly', reps: '12', sets: Array.from({ length: n }, () => S(20, 12)) });
  const fresh = one('F1', 9, [{ exId: 'ohp', reps: '8', sets: [S(50, 8), S(50, 8)] }]), tired = one('T1', 4, [filler(15), { exId: 'ohp', reps: '8', sets: [S(42, 8), S(40, 8)] }]);
  const plan = (n, done) => ({ exId: 'cable_fly', reps: '12', sets: Array.from({ length: n }, () => S(20, 12, { done })) });
  p = await boot({ sessions: [fresh, tired], active: act([{ exId: 'ohp', reps: '8', rest: 90, sets: [S('', '', { done: false }), S('', '', { done: false })] }]) });
  let mm = await p.evaluate(() => setMemory(active.exercises[0], active.id));
  ok(mm.M1 && mm.M1.w === '50', '#13 first in the workout (fresh): memory comes from the fresh workout (' + (mm.M1 && mm.M1.w) + ' kg)');
  await p.close(); p = await boot({ sessions: [fresh, tired], active: act([plan(14, false), { exId: 'ohp', reps: '8', rest: 90, sets: [S('', '', { done: false }), S('', '', { done: false })] }]) });
  mm = await p.evaluate(() => setMemory(active.exercises[1], active.id));
  ok(mm.M1 && mm.M1.w === '42' && mm.M2.w === '40', '#13 after 14 sets (tired): memory comes from the tired workout (' + (mm.M1 && mm.M1.w) + ' / ' + (mm.M2 && mm.M2.w) + ' kg)');
  ok(await p.evaluate(() => exTired(sessions.find(s => s.id === 'T1'), 1) > 5 && exTired(sessions.find(s => s.id === 'F1'), 0) === 0), '#13 tiredness is read from the saved workout (after 15 sets, and first)');

  // ---- Batch 4 #16: the same lift done tired counts a little more in Strength by Muscle
  await p.close();
  const sh = [one('S1', 9, [{ exId: 'leg_ext', reps: '10', sets: [S(60, 10)] }]), one('S2', 3, [filler(20), { exId: 'leg_ext', reps: '10', sets: [S(58, 10)] }])];
  p = await boot({ sessions: sh }); await p.evaluate(() => { settings.sbmPeriod = 0; });
  const t16 = await p.evaluate(() => ({ pct: sbmStat(sbmMuscles().find(m => m.key === 'quads')).pct, f: tiredFactor(exTired(sessions.find(s => s.id === 'S2'), 1)), f0: tiredFactor(0), cap: tiredFactor(99) }));
  ok(t16.f0 === 1 && t16.cap === 1.06 && t16.f > 1.005 && t16.f < 1.025, '#16 leg extensions after 20 chest sets get only a small credit (only the clock): ×' + t16.f.toFixed(3) + ' (' + t16.pct.toFixed(1) + '%)');

  // ---- Batch 4 #17: best single set + total volume in the Strength by Muscle window, also per exercise
  await p.close();
  const v17 = [one('V1', 6, [{ exId: 'bench', reps: '8', sets: [S(80, 8), S(85, 5), S(20, 10, { type: 'W' })] }]), one('V2', 2, [{ exId: 'bench', reps: '8', sets: [S(82.5, 8), S(100, 1, { done: false })] }, { exId: 'cable_fly', reps: '12', sets: [S(15, 12)] }])];
  p = await boot({ sessions: v17 }); await p.evaluate(() => { settings.sbmPeriod = 0; renderProgress(); openSbm('chest'); }); await p.waitForTimeout(400);
  const x17 = await p.evaluate(() => { const st = sbmStat(sbmMuscles().find(m => m.key === 'chest')), xs = sbmExtra(st); return { best: xs.best && xs.best.w + 'x' + xs.best.r, vol: xs.vol, bench: xs.per.bench.vol, txt: document.getElementById('sbmBody').innerText }; });
  ok(x17.best === '82.5x8', '#17 best set = the strongest completed set (82.5 × 8 beats 85 × 5; the unticked 100 × 1 and the warm-up are out): ' + x17.best);
  ok(x17.bench === 80 * 8 + 85 * 5 + 82.5 * 8 && x17.vol === x17.bench + 15 * 12, '#17 total volume = kg × reps of the completed working sets (' + x17.vol + ' kg), each exercise its own');
  // Progress redesign (Dec 2026): each exercise's own best set moved from the muscle window to its exercise window (tap the exercise)
  const ex17 = await p.evaluate(async () => { SBM.list = [{ m: sbmMuscles().find(m => m.key === 'chest') }]; SBM.cur = 'chest'; SBM.ex = []; openSbmEx('bench'); await new Promise(r => setTimeout(r, 400)); return document.getElementById('sbmExBody').innerText; });   // (under 10 workouts the page itself stays locked, so the muscle is set here)
  ok(/Best Set/.test(x17.txt) && /Total Volume/.test(x17.txt) && /82\.5 kg × 8/.test(x17.txt) && /Best/.test(ex17) && /82\.5 kg × 8/.test(ex17), '#17 both boxes show in the muscle window, and the exercise window shows its own best set (' + ex17.replace(/\s+/g, ' ').trim().slice(0, 90) + ')');

  // ---- Batch 4 #18: tendon work: new held / slow-lowering moves with a tag on the card, and the Gym Coach offers one when a muscle's
  // training has grown for months with none
  await p.close();
  const quadDay = (id, d, n) => one(id, d, [{ exId: 'leg_ext', reps: '10', sets: Array.from({ length: n }, () => S(50, 10)) }]);
  const grow = [...Array.from({ length: 6 }, (_, i) => quadDay('o' + i, 100 + i * 10, 3)), ...Array.from({ length: 10 }, (_, i) => quadDay('n' + i, 4 + i * 7, 5))];
  p = await boot({ sessions: grow, active: act([{ exId: 'leg_ext', reps: '10', rest: 90, sets: [S('', '', { done: false }), S('', '', { done: false })] }, { exId: 'calf_hold', reps: '30', rest: 60, sets: [S(0, 30)] }]) });
  const hid = await p.evaluate(() => ({ on: TENDON_ON, inList: EX().some(x => TENDON_NEW.has(x.id)), old: EX().some(x => x.id === 'spanish_squat'), name: exById('calf_hold').en, need: GymIntel.tendonNeed(active), tag: /Tendon Work/.test(document.getElementById('sesBody').innerText) }));
  ok(!hid.on && !hid.inList && hid.old && hid.name === 'Calf raise hold' && hid.need === null && !hid.tag, '#18 hidden for now (owner): the new tendon moves are in no list, no tag, no coach offer; a saved one still reads by its name');
  await p.close(); p = await boot({ tendon: true, sessions: grow, active: act([{ exId: 'leg_ext', reps: '10', rest: 90, sets: [S('', '', { done: false })] }]) });
  const tn = await p.evaluate(() => { const r = GymIntel.tendonNeed(active); gcNudgeCheck(); return { r, nd: GC_NUDGE && { kind: GC_NUDGE.kind, op: GC_NUDGE.op, text: t(GC_NUDGE.text[0], GC_NUDGE.text[1]) } }; });
  ok(tn.r && tn.r.g === 'quads' && tn.r.to === 'leg_ext_hold', '#18 quad training grew (' + (tn.r && tn.r.l0) + ' → ' + (tn.r && tn.r.l1) + ' sets) with no tendon work: the coach picks the Leg Extension Hold');
  ok(tn.nd && tn.nd.kind === 'tendon' && tn.nd.op.type === 'add' && /tendon/i.test(tn.nd.text), '#18 the coach offers it: ' + (tn.nd && tn.nd.text));
  await p.evaluate(() => GymIntel.applyOp(GC_NUDGE.op, active) && renderSession()); await p.waitForTimeout(300);
  ok(await p.evaluate(() => { const c = [...document.querySelectorAll('#sesBody .exc')].pop(); return active.exercises[1].exId === 'leg_ext_hold' && /Tendon Work/.test(c.innerText) && isHold('leg_ext_hold'); }), '#18 Apply adds it as a timed hold, its card tagged Tendon Work');
  const some = [...grow, one('t1', 3, [{ exId: 'spanish_squat', reps: '30', sets: [S(0, 40), S(0, 40), S(0, 40)] }])];
  await p.close(); p = await boot({ tendon: true, sessions: some, active: act([{ exId: 'leg_ext', reps: '10', rest: 90, sets: [S('', '', { done: false })] }]) });
  ok(await p.evaluate(() => GymIntel.tendonNeed(active) === null), '#18 with some tendon work done lately: no suggestion');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
