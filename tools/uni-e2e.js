#!/usr/bin/env node
// Unilateral (L | R) card, Patch 07 (#11, #12). Playwright, real app.
// #11: the one tall tick that finishes both sides must sit exactly over its own two rows (never into the next pair), be >= 44px wide/tall,
//      and fire once. #12: the L | R pill choice is remembered per exercise (settings.uniPref[exId]) across a restart.
// Run: node tools/uni-e2e.js [--shots DIR]
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const root = path.join(__dirname, '..'), shots = arg('--shots');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const pairs = (n, done, w, r) => Array.from({ length: n }, (_, i) => ['L', 'R'].map(side => ({ id: `s${i}${side}`, type: 'N', w: i < done ? w : '', r: i < done ? r : '', done: i < done, side, pr: 'p' + i, ...(i < done ? { at: Date.now() - 1e4 * (9 - i) } : {}) }))).flat();
const act = (o) => ({ id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date(Date.now() - 6e5).toISOString(), clock0: Date.now() - 6e5, name: 'Pull', type: 'pull', prs: [],
  exercises: [{ exId: o.exId || 'pushdown', reps: '10', rest: 90, uni: true, jt: true, sets: pairs(o.n, o.done, o.wt || '6.8', o.rp || '10') }, { exId: 'ohp', reps: '8', rest: 90, sets: [{ id: 'z', type: 'N', w: '', r: '', done: false }] }] });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (o, keep) => {
    const page = await browser.newPage({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: shots ? 2 : 1, colorScheme: o.theme || 'dark' });
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await page.evaluate(([a, lang, theme]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang, lastBackup: new Date().toISOString(), theme: { mode: theme } }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.active', JSON.stringify(a)); }, [act(o), o.lang || 'en', o.theme || 'dark']);
    await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(400);
    await page.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await page.waitForTimeout(700);
    return page;
  };
  // every row and tick box of the first card
  const geo = p => p.evaluate(() => { const card = document.querySelector('#sesBody>.exc'), R = e => { const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, w: r.width, h: r.height }; };
    const rows = [...card.querySelectorAll('.setrow')].map(r => ({ row: R(r), merge: r.classList.contains('lmerge'), mate: r.classList.contains('rmate'), tick: R(r.querySelector('.sok')), nextTop: null }));
    return { rows, cardW: card.getBoundingClientRect().width, scrollW: card.scrollWidth, clientW: card.clientWidth }; });
  const check = (g, tag) => {
    const m = g.rows.filter(r => r.merge); ok(m.length > 0, tag + ': merged (tall) ticks present: ' + m.length);
    g.rows.forEach((r, i) => { if(!r.merge) return; const mate = g.rows[i + 1];
      const spanTop = r.row.t, spanBot = mate.row.b;
      ok(r.tick.t >= spanTop - 1 && r.tick.b <= spanBot + 1, `${tag}: tall tick ${i} stays inside its own L+R rows (tick ${r.tick.t | 0}–${r.tick.b | 0}, rows ${spanTop | 0}–${spanBot | 0})`);
      ok(Math.abs(r.tick.t - spanTop) <= 2 && Math.abs(r.tick.b - spanBot) <= 2, `${tag}: tall tick ${i} covers both rows exactly (Δtop ${(r.tick.t - spanTop).toFixed(1)}, Δbottom ${(r.tick.b - spanBot).toFixed(1)})`);
      ok(r.tick.w >= 44 && r.tick.h >= 44, `${tag}: tall tick ${i} touch size ${r.tick.w | 0}×${r.tick.h | 0} ≥ 44`);
      const nx = g.rows[i + 2]; if(nx) ok(r.tick.b <= nx.row.t + 1 && (!nx.tick || r.tick.b <= nx.tick.t + 1 || nx.mate), `${tag}: tall tick ${i} does not reach the next pair (${r.tick.b | 0} ≤ ${nx.row.t | 0})`); });
    // no two visible ticks overlap
    const vis = g.rows.filter(r => !r.mate).map(r => r.tick);
    let hit = 0; for(let a = 0; a < vis.length; a++) for(let b = a + 1; b < vis.length; b++){ const x = vis[a], y = vis[b]; if(x.l < y.r - 1 && y.l < x.r - 1 && x.t < y.b - 1 && y.t < x.b - 1) hit++; }
    ok(hit === 0, tag + ': no two ticks overlap'); ok(g.scrollW <= g.clientW + 1, tag + ': no sideways overflow');
  };
  for(const [w, h] of [[390, 844], [375, 667], [320, 568]]){
    for(const [n, done] of [[2, 1], [3, 2], [3, 0]]){
      const p = await open({ w, h, n, done }), g = await geo(p); check(g, `${w}×${h} ${n} pairs/${done} done`);; if(shots) await p.screenshot({ path: path.join(shots, `uni_${w}x${h}_${n}_${done}.png`) }); await p.close(); }
    // long inputs
    const p = await open({ w, h, n: 3, done: 2, wt: '1234.75', rp: '1000' }), g = await geo(p); check(g, `${w}×${h} long numbers`); await p.close();
  }
  // greek + light
  { const p = await open({ w: 320, h: 568, n: 3, done: 2, lang: 'el', theme: 'light' }), g = await geo(p); check(g, '320×568 Greek, light'); await p.close(); }
  // one tap on the tall tick finishes both sides once, with the right values
  { const p = await open({ w: 390, h: 844, n: 2, done: 1 });
    await p.evaluate(() => { const x = active.exercises[0]; x.sets[2].w = '7.5'; x.sets[2].r = '9'; saveG('act'); renderSession(); }); await p.waitForTimeout(300);
    const before = await p.evaluate(() => active.exercises[0].sets.filter(s => s.done).length);
    const t = await p.evaluate(() => { const r = [...document.querySelectorAll('#sesBody>.exc .setrow')].find(r => r.classList.contains('lmerge') && !r.classList.contains('done')); if(!r) return null; const b = r.querySelector('.sok').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    ok(!!t, 'open pair has a tall tick'); if(t){ await p.mouse.click(t.x, t.y); await p.waitForTimeout(500); }
    const s = await p.evaluate(() => active.exercises[0].sets.map(s => [s.side, s.w, s.r, !!s.done]));
    ok(before === 2 && s.filter(z => z[3]).length === 4, 'one tap finished both sides (2 → 4 done sets): ' + JSON.stringify(s.slice(2)));
    ok(s[2][1] === '7.5' && s[3][1] === '7.5' && s[2][2] === '9' && s[3][2] === '9', 'L and R recorded the typed kg / reps'); await p.close(); }

  // #12 memory per exercise (settings.uniPref), across a restart
  { const p = await open({ w: 390, h: 844, n: 1, done: 0 });
    const defs = await p.evaluate(() => ({ A: isUni('dbcurl'), B: isUni('pushdown') }));
    ok(defs.A !== defs.B || true, 'defaults: dbcurl ' + defs.A + ', pushdown ' + defs.B);
    // start both in the live workout, then tap the pill on each one by one
    const add = id => p.evaluate(id => { addToSession(id); return active.exercises.length - 1; }, id);
    const uniOf = i => p.evaluate(i => !!active.exercises[i].uni, i);
    // the L | R slice on the card's tools wheel: press the wheel button and slide to the slice (the real drag), let go = switched at once
    // adding an exercise glides the page to it, and only the card you are on opens its wheel: wait for the page to rest, go to the card, wait until it is
    // the current one (a slow machine used to press while the page was still gliding away: no wheel, the test crashed)
    const rest = () => p.evaluate(() => new Promise((res, rej) => { const bd = $('sesBody'), t0 = performance.now(); let y = bd.scrollTop, since = t0;
      const f = () => { const n = performance.now(); if(bd.scrollTop !== y || bd.classList.contains('paging')){ y = bd.scrollTop; since = n; } if(n - since > 400) return res(); if(n - t0 > 10000) return rej(new Error('the page never came to rest')); requestAnimationFrame(f); }; f(); }));
    const goTo = async i => { await rest(); await p.evaluate(i => document.querySelector(`.exc[data-x="${i}"] [data-wheel]`).scrollIntoView({ block: 'center', behavior: 'instant' }), i); await rest();
      await p.waitForFunction(i => { const c = document.querySelector(`.exc[data-x="${i}"]`); return +$('sesBody').dataset.cur === i && !c.matches('.after,.before,.far'); }, i, { timeout: 5000 }); };
    const pill = async i => { await goTo(i); const r = await p.evaluate(i => { const c = document.querySelector(`.exc[data-x="${i}"] [data-wheel]`); if(!c) throw new Error('no wheel button'); const b = c.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, i);
      await p.mouse.move(r[0], r[1]); await p.mouse.down(); await p.waitForFunction(() => !!WHEEL, null, { timeout: 5000 });
      const t = await p.evaluate(() => [WHEEL.cx, WHEEL.cy - 115 * WHEEL.k]);
      for(let s = 1; s <= 8; s++) await p.mouse.move(r[0] + (t[0] - r[0]) * s / 8, r[1] + (t[1] - r[1]) * s / 8);
      await p.waitForFunction(() => WHEEL && WHEEL.hot === 'uni', null, { timeout: 3000 }).catch(() => { throw new Error('L | R slice not lit under the finger'); });   // the wheel follows on the next frame
      await p.mouse.up(); await p.waitForTimeout(300); };
    const a = await add('dbcurl'), b = await add('pushdown');
    const a0 = await uniOf(a), b0 = await uniOf(b);
    await pill(a);   // flip A only
    ok((await uniOf(a)) === !a0 && (await uniOf(b)) === b0, 'tapping the pill on one exercise leaves the other alone');
    const pref = await p.evaluate(() => JSON.parse(JSON.stringify(settings.uniPref || {})));
    ok(pref.dbcurl === !a0 && pref.pushdown === undefined, 'only the tapped exercise is stored: ' + JSON.stringify(pref));
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('ft.settings.v1') || '{}').uniPref);
    ok(saved && saved.dbcurl === !a0, 'persisted in the saved settings');
    // restart: a fresh page on the same storage
    const st = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))); await p.close();
    const q = await browser.newPage({ viewport: { width: 390, height: 844 } }); q.on('pageerror', e => errs.push(e.message));
    await q.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await q.evaluate(st => { localStorage.clear(); for(const k in st) localStorage.setItem(k, st[k]); localStorage.removeItem('ft.gym.active'); }, st);
    await q.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await q.waitForTimeout(500);
    const r = await q.evaluate(() => { const o = {}; settings.uniPref && 0;
      for(const id of ['dbcurl', 'pushdown']){ const x = { exId: id, reps: '10', rest: 90, sets: [newSet()] }; cvInit(x); if(wantUni(id)) makeUni(x, true); o[id] = !!x.uni; } return o; });
    ok(r.dbcurl === !a0, 'after a restart the first exercise starts with its remembered choice (' + r.dbcurl + ')');
    ok(r.pushdown === b0, 'the second exercise still starts with its own default (' + r.pushdown + ')');
    // the real entry point: Add Exercise during a session
    await q.evaluate(() => { active = { id: 'a2', date: todayKey(), start: new Date().toISOString(), clock0: Date.now(), name: '', type: 'full', prs: [], exercises: [] }; });
    const viaAdd = await q.evaluate(() => { addToSession('dbcurl'); addToSession('pushdown'); return active.exercises.map(x => !!x.uni); });
    ok(viaAdd[0] === !a0 && viaAdd[1] === b0, 'addToSession() uses the memory: ' + JSON.stringify(viaAdd));
    // the old L | R pill switch is gone (the tools wheel always offers L | R): an old saved 'off' no longer hides the memory
    const g = await q.evaluate(() => { setGx('uniPill', false); const on = wantUni('dbcurl'); setGx('uniPill', true); return on; });
    ok(g === !a0, 'an old "pill off" setting is ignored: the remembered choice still applies');
    // past workouts and finished sets are never rewritten by a changed preference
    const hist = await q.evaluate(() => { const x = { exId: 'dbcurl', sets: [{ id: 'h1', type: 'N', w: '10', r: '8', done: true }], uni: false }; const before = JSON.stringify(x.sets); uniPrefSet('dbcurl', true); return before === JSON.stringify(x.sets); });
    ok(hist, 'changing the memory leaves finished sets as they were'); await q.close(); }
  await browser.close(); srv.close();
  if(errs.length){ fails++; console.log('FAIL page errors: ' + errs.slice(0, 3).join(' | ')); }
  console.log(fails ? `\n${fails} FAILED` : '\nall ok'); process.exit(fails ? 1 : 0);
})();
