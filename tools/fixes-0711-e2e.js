#!/usr/bin/env node
// 0.7.11 batch 1 (docs/fixes-0.7.11.md) in the real app (Playwright): camera / scan button (#1, #5), Reopen pill (#2), Save As New Workout
// leave-out (#7), pull-down close (#8), drum picker (#9), drop stage ticks (#14), drop chain memory (#15), coach from the pill closes to a bubble (#19).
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
  const camBox = () => p.evaluate(() => { const c = document.getElementById('coachCam').getBoundingClientRect(), s = document.getElementById('coachSend').getBoundingClientRect(); return { cb: c.bottom, sb: s.bottom, cw: c.width, sw: s.width }; });
  let g = await camBox(); ok(Math.abs(g.cb - g.sb) < 1.5 && Math.abs(g.cw - g.sw) < 1, '#1 camera button is the twin of Send (same size, same bottom line)');
  await p.evaluate(() => { const t = document.getElementById('coachIn'); t.value = 'long '.repeat(60); t.dispatchEvent(new Event('input')); }); await p.waitForTimeout(250);
  g = await camBox(); ok(Math.abs(g.cb - g.sb) < 1.5, '#5 a long message: camera and Send stay lined up');
  await p.evaluate(() => { const t = document.getElementById('coachIn'); t.value = ''; t.dispatchEvent(new Event('input')); }); await p.waitForTimeout(250);
  const cam = await p.locator('#coachCam').boundingBox(), cx = cam.x + cam.width / 2, cy = cam.y + cam.height / 2;
  await p.mouse.click(cx, cy); await p.waitForTimeout(650);
  ok(await p.evaluate(() => document.getElementById('coachPick').classList.contains('open')), '#1 first press: the two circles come out');
  ok(await p.evaluate(() => new DOMMatrix(getComputedStyle(document.getElementById('coachChips')).transform).m41 > 60), '#1 the quick pills slide right to make room');
  await p.mouse.click(cx, cy); await p.waitForTimeout(450);
  ok(await p.evaluate(() => !document.getElementById('coachPick').classList.contains('open')), '#1 second press folds them back');
  ok(await p.evaluate(() => Math.abs(new DOMMatrix(getComputedStyle(document.getElementById('coachChips')).transform).m41) < 3), '#1 the quick pills slide back');

  // ---- #19: a low saved bubble spot no longer lands it on the pill
  await p.close(); p = await boot({ ui: { coachBub_gym: { s: 'r', y: .95 } } });
  await p.evaluate(() => { location.hash = 'gym'; }); await p.waitForTimeout(600);
  await p.evaluate(() => { AI.hasKey = () => true; aiGate(); document.getElementById('cp-gym').click(); }); await p.waitForTimeout(700);
  await p.evaluate(() => Coach.minimize()); await p.waitForTimeout(800);
  const pos = await p.evaluate(() => { const b = document.getElementById('cb-gym'); return b ? b.getBoundingClientRect().top : -1; });
  ok(pos > 0 && pos < 400, '#19 opened from the pill, closed: a bubble at the top, not on the pill (' + Math.round(pos) + ')');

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

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
