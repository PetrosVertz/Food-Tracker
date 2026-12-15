#!/usr/bin/env node
// Exercise card redesign (owner notes C, C4, H13, H15, H24; mockup docs/handoff-package/mockups/): layout numbers, units inside the boxes, grey 0 for a
// never-done exercise (display only), Half Reps / Negatives pills with - / + (and the wheel on the number), the RIR slider (tap + finger drag with the
// shared drag helper, smooth frames), the tall tick that spans the open rows and shrinks back on a finished set, and Left / Right rows.
// Run: node tools/card-pills-e2e.js [--shots DIR]   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const root = path.join(__dirname, '..'), shots = arg('--shots'), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const S = (id, ex) => ({ id, type: 'N', w: '', r: '', done: false, ...ex });
const act = (exId, sets, ex) => ({ id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date(Date.now() - 6e5).toISOString(), clock0: Date.now() - 6e5, name: 'Push', type: 'push', prs: [],
  exercises: [{ exId, reps: '8', rest: 90, sets, ...ex }] });

(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (a, o) => { o = o || {};
    const page = await browser.newPage({ viewport: { width: o.w || 390, height: o.h || 844 }, colorScheme: o.theme || 'dark', hasTouch: !!o.touch, isMobile: !!o.touch });
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${port}/`);
    await page.evaluate(([a, gx, theme, ses]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: theme } }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.settings.v1', JSON.stringify({ gx })); if(a) localStorage.setItem('ft.gym.active', JSON.stringify(a)); if(ses) localStorage.setItem('ft.gym.sessions', JSON.stringify(ses)); },
      [a, o.gx || { half: true, neg: true, rir: true }, o.theme || 'dark', o.ses]);
    await page.goto(`http://localhost:${port}/?r=1`); await sleep(400);
    if(o.tpl) await page.evaluate(t => startSession(t), o.tpl); else await page.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await sleep(700);
    return page; };
  const saved = p => p.evaluate(() => JSON.parse(localStorage.getItem('ft.gym.active')).exercises[0].sets);
  const geo = p => p.evaluate(() => { const R = e => e ? e.getBoundingClientRect() : null, c = document.querySelector('#sesBody>.exc'), cr = R(c), row = c.querySelector('.setrow');
    const box = row.querySelector('.gymsbox'), box2 = row.querySelectorAll('.gymsbox')[1], hn = row.querySelector('.hn'), rp = row.querySelector('.rirp'), tk = row.querySelector('.sok'), sn = row.querySelector('.snum');
    return { cols: getComputedStyle(row).gridTemplateColumns, pad: getComputedStyle(c).paddingLeft, snL: R(sn).left - cr.left, tkR: cr.right - R(tk).right, boxH: R(box).height,
      gap1: hn ? R(hn).top - R(box).bottom : null, gap2: hn && rp ? R(rp).top - R(hn).bottom : null, hnH: hn ? R(hn).height : null, rpH: rp ? R(rp).height : null,
      rpW: rp ? R(rp).width : null, both: R(box2).right - R(box).left, tkTop: R(tk).top - R(box).top, tkBot: rp ? R(tk).bottom - R(rp).bottom : R(tk).bottom - R(box).bottom,
      units: [...row.querySelectorAll('.gymsbox .un')].map(e => e.textContent), ph: [...row.querySelectorAll('.fld input')].map(e => e.placeholder), head: c.querySelectorAll('.sethead').length,
      cut: [...c.querySelectorAll('.hn .pt')].some(e => e.scrollWidth > e.clientWidth + 1), numCut: [...c.querySelectorAll('.hn .pl b')].some(e => { const b = e.getBoundingClientRect(), pl = e.parentElement.getBoundingClientRect(); return b.left < pl.left - .5 || b.right > pl.right + .5; }), wide: document.documentElement.scrollWidth > innerWidth + 1 }; });

  // 1. layout numbers (mockup, 390 x 844) in dark and Light; a never-done exercise shows a grey 0 Kg / 0 Reps
  for(const theme of ['dark', 'light']){ const p = await open(act('btb_cable_lateral', [S('a'), S('b')]), { theme }), g = await geo(p);
    ok(/^30px \S+ \S+ 48px$/.test(g.cols) && g.pad === '16px' && Math.abs(g.snL - 17) < 1 && Math.abs(g.tkR - 17) < 1, `${theme}: rows 30 | 1fr | 1fr | 48, padding 16, set number and tick 17px from the edges (${g.cols}, ${g.snL}, ${g.tkR})`);
    ok(g.gap1 === 8 && g.gap2 === 8 && g.hnH === 34 && g.rpH === 24 && g.boxH === 38 && Math.abs(g.rpW - g.both) < 1, `${theme}: 8px gaps, pills 34px, RIR 24px and as wide as both boxes`);
    ok(Math.abs(g.tkTop) < 1 && Math.abs(g.tkBot) < 1, `${theme}: the tick spans kg / reps, the pills and RIR`);
    ok(g.units.join() === 'Kg,Reps' && !g.head && g.ph.join() === '0,0' && !g.cut && !g.wide, `${theme}: units inside the boxes, no header, grey 0 / 0, labels not cut, no sideways scroll`);
    if(shots) await p.screenshot({ path: path.join(shots, 'pills-' + theme + '.png') });
    // the grey 0 is only shown: + starts from a sensible number, ticking still asks for values
    await p.click('#sesBody .setrow[data-s="0"] [data-step="r"][data-d="1"]'); await sleep(150); let s = await saved(p);
    ok(+s[0].r > 0, `${theme}: + on a grey 0 starts from a sensible number (${s[0].r} reps), not 1`);
    await p.click('#sesBody .setrow[data-s="1"] [data-ok]'); await sleep(250); s = await saved(p);
    ok(!s[1].done && s[1].w === '' && s[1].r === '', `${theme}: ticking a set with only grey zeros saves nothing and asks for values`);
    await p.close(); }

  // 2. Half Reps / Negatives: - / +, the wheel on the number, keyboard
  { const p = await open(act('bench', [S('a', { w: '60', r: '8' }), S('b')]));
    const pill = (k, d) => `#sesBody .setrow[data-s="0"] [data-sxstep="${k}"][data-d="${d}"]`;
    await p.click(pill('hr', 1)); await p.click(pill('hr', 1)); await p.click(pill('ng', 1)); await sleep(150); let s = await saved(p);
    ok(s[0].hr === 2 && s[0].ng === 1, `+ steps half reps to 2 and negatives to 1 (${s[0].hr}, ${s[0].ng})`);
    const col = await p.evaluate(() => getComputedStyle(document.querySelector('#sesBody .setrow[data-s="0"] [data-sxpick="hr"] b')).color !== getComputedStyle(document.querySelector('#sesBody .setrow[data-s="1"] [data-sxpick="hr"] b')).color);
    ok(col, 'a value you set is drawn in a different colour (theme) than an untouched 0 (grey)');
    await p.click(pill('hr', -1)); await p.click(pill('hr', -1)); await p.click(pill('hr', -1)); await sleep(150); s = await saved(p);
    ok(!('hr' in s[0]), '- back to 0 removes half reps (0 = none, never below 0)');
    await p.click('#sesBody .setrow[data-s="0"] [data-sxpick="ng"]'); await sleep(350);
    ok(await p.evaluate(() => document.getElementById('ovSx').classList.contains('open')), 'tapping the number still opens the 0-30 wheel'); await p.evaluate(() => close('ovSx')); await sleep(300);
    await p.focus('#sesBody .setrow[data-s="0"] [data-sxpick="ng"]'); await p.keyboard.press('ArrowUp'); await sleep(150); s = await saved(p);
    ok(s[0].ng === 2, 'Arrow Up on the number adds one');
    // 3. RIR: tap a number, tap it again to clear; 0 is a real answer
    await p.click('#sesBody .setrow[data-s="0"] [data-rir="3"]'); await sleep(150); s = await saved(p); ok(s[0].rir === 3, 'tapping 3 sets RIR 3');
    await p.click('#sesBody .setrow[data-s="0"] [data-rir="0"]'); await sleep(150); s = await saved(p); ok(s[0].rir === 0, 'tapping 0 records RIR 0 (no reps left), not "none"');
    await p.click('#sesBody .setrow[data-s="0"] [data-rir="0"]'); await sleep(150); s = await saved(p); ok(!('rir' in s[0]), 'tapping the chosen number again clears it');
    // 4. finished set: the pills go, the tick shrinks back to one row, the values stay saved
    await p.click('#sesBody .setrow[data-s="0"] [data-ok]'); await sleep(1500);
    const d = await p.evaluate(() => { const r = document.querySelector('#sesBody .setrow[data-s="0"]'), tk = r.querySelector('.sok').getBoundingClientRect(), b = r.querySelector('.gymsbox').getBoundingClientRect();
      return { pills: r.querySelectorAll('.hn,.rirp').length, h: Math.round(tk.height), bh: Math.round(b.height) }; }); s = await saved(p);
    ok(s[0].done && d.pills === 0 && d.h === d.bh && s[0].ng === 2, 'a finished set shows only its row, the tick shrinks back, negatives stay saved');
    await p.close(); }

  // 5. RIR slide with a finger: follows 1:1 (transform only), lands on the number under the finger, smooth frames
  { const p = await open(act('bench', [S('a', { w: '60', r: '8' })]), { touch: true }), cdp = await p.context().newCDPSession(p);
    const t = await p.evaluate(() => { const r = document.querySelector('#sesBody .rtrack').getBoundingClientRect(); return { l: r.left, w: r.width, y: r.top + r.height / 2 }; });
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await p.evaluate(() => { window.__rec = []; const loop = ts => { if(window.__rec) { __rec.push(ts); requestAnimationFrame(loop); } }; requestAnimationFrame(loop); });
    const x0 = t.l + t.w / 12, x1 = t.l + t.w * 9 / 12; let mid = null; await touch('touchStart', x0, t.y);
    for(let i = 1; i <= 30; i++){ await touch('touchMove', x0 + (x1 - x0) * i / 30, t.y); await sleep(8);
      if(i === 15) mid = await p.evaluate(() => { const k = document.querySelector('#sesBody .rknob'); return { tf: k.style.transform, drag: k.parentElement.classList.contains('drag') }; }); }
    await touch('touchEnd'); await sleep(500);
    const fr = await p.evaluate(() => { const a = __rec; window.__rec = null; return a.slice(1).map((v, i) => v - a[i]); }), s = await saved(p);
    const sorted = fr.slice().sort((a, b) => a - b), p95 = sorted[Math.floor(sorted.length * .95)] || 0;
    ok(mid && /^translateX\(/.test(mid.tf) && mid.drag, 'while sliding the marker follows the finger with a transform only');
    ok(s[0].rir === 4, `let go over 4: RIR 4 saved (${s[0].rir})`);
    ok(p95 < 25, `frames while sliding: p95 ${p95.toFixed(1)} ms (budget 16.7, headless 60 Hz)`);
    await p.close(); }

  // 6. Left / Right rows keep their pills under their own row, no empty row, 8px gaps; 320px wide still fits
  { const p = await open(act('db_curl', [S('l', { side: 'L', pr: 1 }), S('r', { side: 'R', pr: 1 })], { uni: true }));
    const g = await p.evaluate(() => { const R = e => e.getBoundingClientRect(), row = document.querySelector('#sesBody .setrow[data-s="0"]'), x = row.nextElementSibling;
      return { setx: x.classList.contains('setx'), gap: R(x.querySelector('.hn')).top - R(row).bottom, lbl: [...document.querySelectorAll('#sesBody .snum')].map(e => e.textContent) }; });
    ok(g.setx && g.gap === 8 && g.lbl.join() === '1L,1R', `Left / Right: pills under each side's row 8px below it, labels ${g.lbl.join(' ')}`); await p.close(); }
  { const p = await open(act('bench', [S('a')]), { w: 320, h: 568 }), g = await geo(p);
    ok(!g.wide && !g.numCut, '320 x 568: no sideways scroll; the pill numbers are whole (only a label may shorten with an ellipsis, owner C4)'); if(shots) await p.screenshot({ path: path.join(shots, 'pills-320.png') }); await p.close(); }

  // 6b. owner, Dec 2026: each hand is set on its own (Left fills Right until Right is typed; Right never changes Left), with one tick for both hands or not;
  //     L | R off = one row for both hands, Kg of one hand, and a "Both Hands · Kg Per Hand" pill that pops in
  for(const jt of [true, false]){
    const p = await open(act('cable_lateral', [S('l', { side: 'L', pr: 'p1', w: '10', r: '12' }), S('r', { side: 'R', pr: 'p1', w: '10', r: '12' })], { uni: true, jt, cv: { l: 'stack', n: 1, rp: 'side' } }), { gx: { half: true, neg: true, rir: true, uniBoth: jt } });
    const typ = (j, k, v) => p.evaluate(([j, k, v]) => { const el = document.querySelector(`#sesBody .setrow[data-s="${j}"] [data-${k}]`); el.focus(); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, [j, k, v]);
    await typ(0, 'w', '12'); const a = (await saved(p)).map(z => z.w).join(); await typ(1, 'w', '8'); await typ(1, 'r', '9'); await typ(0, 'w', '14'); await typ(0, 'r', '11');
    const b = await saved(p);
    ok(a === '12,12' && b.map(z => z.w).join() === '14,8' && b.map(z => z.r).join() === '11,9', `${jt ? 'one tick' : 'two ticks'}: Left fills Right until Right is typed, then each hand keeps its own Kg / reps (${b.map(z => z.w + 'x' + z.r).join(' ')})`);
    await p.close(); }
  for(const [id, want] of [['cable_lateral', 'Both Hands · Kg Per Hand'], ['smith_split_squat', 'Both Legs · Kg Per Leg']]){
    const p = await open(act(id, [S('a', { w: '10', r: '12', side: 'L', pr: 'q' }), S('b', { w: '10', r: '12', side: 'R', pr: 'q' })], { uni: true }));
    await p.evaluate(() => { const x = active.exercises[0]; cvInit(x); renderSession(); }); await sleep(300);
    await p.evaluate(() => { document.querySelector('#sesBody .exc [data-wheel]').click(); }); await sleep(500);
    await p.evaluate(() => wheelAct('uni')); await sleep(600);   // the wheel's L | R slice (opened by its button above)
    const r = await p.evaluate(() => { const c = document.querySelector('#sesBody .cvchip'), x = active.exercises[0]; return { txt: c ? c.textContent : '', pop: !!c && c.classList.contains('pop'), rows: x.sets.length, vol: Math.round(exVol(x.exId, x.sets.map(z => ({ ...z, done: true })), x.cv)) }; });
    ok(r.rows === 1 && r.txt === want && r.pop, `${id}: L | R off -> one row, pill "${r.txt}" pops in`);
    if(id === 'cable_lateral') ok(r.vol === 240, `10 Kg x 12 on one row counts both hands: ${r.vol} kg (10 x 12 x 2)`);
    await p.close(); }

  // 6c. owner, Dec 2026: a dumbbell lateral raise on one row asks nothing first; the pill says Both Hands, the tick saves, both hands are counted
  { const p = await open(act('lateral_db', [S('a', { w: '10', r: '12' })]));
    await p.evaluate(() => { const x = active.exercises[0]; x.uni = false; cvInit(x); renderSession(); }); await sleep(300);
    const pill = await p.evaluate(() => (document.querySelector('#sesBody .cvchip') || {}).textContent || '');
    await p.click('#sesBody .setrow[data-s="0"] [data-ok]'); await sleep(1500);   // the tick saves after its animation
    const r = await p.evaluate(() => { const x = active.exercises[0]; return { s0: JSON.stringify(x.sets), done: x.sets[0].done, vol: Math.round(exVol(x.exId, x.sets, x.cv)), ask: !!document.getElementById('ovCv').classList.contains('open') }; });
    ok(pill === 'Both Hands · Kg Per Hand' && r.done && !r.ask && r.vol === 240, `dumbbell lateral raise, one row: pill "${pill}", ticked with no question, 10 x 12 counts ${r.vol} kg ${r.done ? "" : r.s0}`); await p.close(); }

  // 7. memory (owner C6.4, H5.2): a set that ended in a Failure Drop last time gets that drop row back by itself, grey, marked FD; nothing typed
  { const d = new Date(Date.now() - 3 * 864e5), D2 = (id, w, r, ex) => ({ id, type: 'N', w: String(w), r: String(r), done: true, at: 1, ...ex });
    const ses = [{ id: 'p1', date: d.toISOString().slice(0, 10), start: d.toISOString(), end: d.toISOString(), mins: 30, name: 'Push', prs: [], exercises: [{ exId: 'bench', reps: '8', rest: 90,
      sets: [D2('a', 80, 8), D2('b', 80, 7, { type: 'F' }), D2('c', 60, 6, { type: 'D', drop: true, fd: true }), D2('e', 45, 5, { type: 'D', drop: true, fd: true })] }] }];
    const p = await open(null, { ses, tpl: { id: 't', name: 'Push', exercises: [{ exId: 'bench', sets: 2, reps: '8', rest: 90 }] } });
    const r = await p.evaluate(() => ({ sets: active.exercises[0].sets.map(s => (s.drop ? (s.fd ? 'FD' : 'D') : s.type) + (s.w || '') + (s.done ? '!' : '')), lbl: [...document.querySelectorAll('#sesBody .snum')].map(e => e.textContent),
      ph: [...document.querySelectorAll('#sesBody .setrow [data-w]')].map(e => e.placeholder) }));
    ok(r.sets.join() === 'N,F,FD,FD' && r.lbl.join() === '1,F,FD,FD' && r.ph.join() === '80,80,60,45', `remembered failure set and its two Failure Drop stages come back as grey drafts: ${r.lbl.join(' ')} (${r.ph.join(', ')} kg hints)`);
    await p.close(); }
  // 8. owner H24: a never-done exercise starts at a grey 0 / 0 even when Gym Coach can estimate a weight (the estimate stays in the tip)
  { const p = await open(act('incline_bench', [S('a')]), { gx: {} }); await p.evaluate(() => { localStorage.setItem('ft.weights.v1', '{}'); });
    const ph = await p.evaluate(() => [...document.querySelectorAll('#sesBody .setrow [data-w], #sesBody .setrow [data-r]')].map(e => e.placeholder).join());
    ok(ph === '0,0', `never done: grey 0 Kg / 0 Reps (${ph})`); await p.close(); }

  // 9. press and hold (owner C5b): the explanation card slides up at the bottom with the part's name; the tap after the hold does nothing else; next tap closes it
  { const p = await open(act('bench', [S('a', { w: '60', r: '8' }), S('b')]), { touch: true }), cdp = await p.context().newCDPSession(p);
    const hold = async (sel, ms) => { const b = await p.locator(sel).first().boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }); await sleep(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(350); };
    await hold('#sesBody .setrow[data-s="0"] [data-ok]', 650);
    let c = await p.evaluate(() => { const e = document.getElementById('lpCard'); if(!e) return null; const r = e.getBoundingClientRect(); return { txt: e.textContent, bottom: innerHeight - r.bottom, on: getComputedStyle(e).opacity }; });
    let S0 = await saved(p);
    ok(c && /Finish Set/.test(c.txt) && c.bottom < 40 && +c.on > .9 && !S0[0].done, `holding the tick: "Finish Set" card at the bottom; the set was not ticked`);
    await hold('#sesBody .exc', 60); c = await p.evaluate(() => !document.getElementById('lpCard')); ok(c, 'the next tap closes it');
    await hold('#sesBody .setrow[data-s="0"] .rirp', 650); c = await p.evaluate(() => (document.getElementById('lpCard') || {}).textContent || ''); ok(/Reps In Reserve/.test(c), 'holding RIR explains Reps In Reserve');
    await p.keyboard.press('Escape'); await sleep(300); await p.close(); }
  // 10. a long set list: blur strip at the bottom only, then at the top once scrolled; no extra gap from the strips
  { const many = Array.from({ length: 9 }, (_, i) => S('m' + i, { w: '60', r: '8' })), p = await open(act('bench', many), { h: 640 });
    const st = () => p.evaluate(() => { const l = document.querySelector('#sesBody .exc>.setlist'); return { sc: l.scrollHeight > l.clientHeight, top: getComputedStyle(l.querySelector('.slfade.top')).opacity, bot: getComputedStyle(l.querySelector('.slfade.bot')).opacity }; });
    await p.evaluate(() => { document.querySelector('#sesBody .exc>.setlist').scrollTop = 0; }); await sleep(350); let a = await st();
    ok(a.sc && a.top === '0' && a.bot === '1', 'a long list: soft strip at the bottom only while there is more below');
    await p.evaluate(() => { const l = document.querySelector('#sesBody .exc>.setlist'); l.scrollTop = l.scrollHeight; }); await sleep(350); a = await st();
    ok(a.top === '1' && a.bot === '0', 'scrolled to the end: strip at the top only');
    const gap = await p.evaluate(() => { const r = [...document.querySelectorAll('#sesBody .setrow')].map(e => e.getBoundingClientRect()); return Math.round(r[1].top - r[0].bottom); });
    ok(gap === 8, `the strips add no gap between sets (${gap}px)`); await p.close(); }

  // 11. Gym Coach tips (owner, tools-wheel round): no tip on the card any more; a dot on the Gym Coach face in the live header (red = sore / back after a break / go lighter,
  //     green = go up, grey = keep steady) and the tip itself waits in the Gym Coach chat, in a box of the same colour; only before the first set is finished
  { const d = n => new Date(Date.now() - n * 864e5), W = (id, n, w, r) => ({ id, date: d(n).toISOString().slice(0, 10), start: d(n).toISOString(), end: d(n).toISOString(), mins: 30, name: 'Push', prs: [],
      exercises: [{ exId: 'bench', reps: '8', rest: 90, sets: [1, 2, 3].map(k => ({ id: id + k, type: 'N', w: String(w), r: String(r), done: true, at: 1, rir: 3 })) }] });
    const kindOf = async (ses, tips = true) => { const p = await open(act('bench', [S('a')]), { ses, gx: { tips } }); await sleep(300);
      const k = await p.evaluate(() => { const b = document.getElementById('sesCoach'), dot = b && b.classList.contains('tipdot') ? b.dataset.tk + ' ' + getComputedStyle(b, '::before').backgroundColor : 'none';
        const card = !!document.querySelector('#sesBody .tippill, #sesBody .exinfo'); if(b && b.classList.contains('tipdot')) gcOpenLive();
        const box = [...document.querySelectorAll('.cmsg.bot .ctext.ctone')].pop(); return { dot, card, box: box ? box.className.split(' ').find(c => c.startsWith('t-')) + ' | ' + box.textContent.trim() : 'none',
          after: !!(b && b.classList.contains('tipdot')), green: getComputedStyle(document.documentElement).getPropertyValue('--t-done').trim() }; });
      await p.close(); return k; };
    const up = await kindOf([W('w1', 9, 60, 8), W('w2', 6, 60, 8), W('w3', 3, 60, 8)]), back = await kindOf([W('w1', 80, 80, 8), W('w2', 75, 80, 8)]), off = await kindOf([W('w1', 9, 60, 8), W('w2', 6, 60, 8), W('w3', 3, 60, 8)], false);
    ok(!up.card && !back.card, 'no tip pill on the card');
    ok(/^progress rgb\(89, 211, 140\)$/.test(up.dot) && /^t-progress \| Ready to go up: try 62\.5 kg for 8 reps$/.test(up.box) && !up.after, `go up: green dot (End Exercise green), green box in the chat "${up.box}", dot gone once read`);
    ok(/^recover rgb/.test(back.dot) && /^t-recover \| Back after a break/.test(back.box), `back after a long break: red dot, red box "${back.box}"`);
    ok(off.dot === 'none' && off.box === 'none', 'Gym Coach Tips switched off: no dot, nothing posted'); }

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(1); });
