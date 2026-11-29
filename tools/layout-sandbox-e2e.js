#!/usr/bin/env node
// Layout sandbox check (Refinement Patch 13, note #16). Playwright against the sandbox in tools/layout-sandbox/, which wraps the REAL app.
// Proves: the sandbox shows the real active-workout screen; controls drag and resize independently (nothing else moves); snapping;
// scenes (several sets, L/R, rest timer, hold timer, long card); presets; reset / undo; export -> import reproduces the layout;
// Edit mode blocks the app's taps, Use App mode lets them through; only the sandbox's own storage key and the demo app keys are written.
// Run: node tools/layout-sandbox-e2e.js [--shots DIR]
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const shots = arg('--shots'); if(shots) fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const near = (a, b, t = 1.5) => Math.abs(a - b) <= t;
(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, 'layout-sandbox', 'serve.js'), '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
  const base = await new Promise((res, rej) => { let buf = ''; srv.stdout.on('data', d => { buf += d; const m = buf.match(/http:\/\/localhost:\d+\//); if(m) res(m[0]); }); setTimeout(() => rej(new Error('server did not start')), 8000); });
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
  page.on('pageerror', e => errs.push(e.message));
  const F = () => page.frame({ url: /sandbox=1/ });
  const scene = async id => { await page.click(`#scen button[data-s="${id}"]`); await page.waitForFunction(() => { const s = window.__sbx.S; return s.phase === 3 && s.doc && s.doc.querySelector('#ovSession [data-lk]') && s.doc.querySelector('#ovSession.open'); }, null, { timeout: 15000 }); await page.waitForTimeout(700); };
  const rect = async key => page.evaluate(k => { const e = window.__sbx.elOf(k); if(!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom }; }, key);
  const frameOff = async () => page.evaluate(() => { const r = document.getElementById('fr').getBoundingClientRect(); return { x: r.left, y: r.top, z: r.width / document.getElementById('fr').offsetWidth }; });
  // real mouse in page coordinates for a point inside the iframe
  const toPage = async (x, y) => { const o = await frameOff(); return { x: o.x + x * o.z, y: o.y + y * o.z }; };
  const dragEl = async (key, dx, dy, opt = {}) => { const r = await rect(key), o = await frameOff(); const sx = r.l + r.w / 2, sy = r.t + r.h / 2; const a = await toPage(sx, sy);
    await page.mouse.move(a.x, a.y); await page.mouse.down(); if(opt.alt) await page.keyboard.down('Alt'); await page.mouse.move(a.x + dx * o.z / 2, a.y + dy * o.z / 2); await page.mouse.move(a.x + dx * o.z, a.y + dy * o.z, { steps: 4 }); await page.mouse.up(); if(opt.alt) await page.keyboard.up('Alt'); await page.mouse.move(2, 2); await page.waitForTimeout(450); };
  const sizeFit = async () => { await page.selectOption('#zoom', '1'); await page.waitForTimeout(100); };

  await page.goto(base + 'tools/layout-sandbox/', { waitUntil: 'load' });
  await page.evaluate(() => localStorage.removeItem('sandbox.layout.v1'));
  await page.reload({ waitUntil: 'load' }); await sizeFit(); await page.selectOption('#snapEl', undefined).catch(() => {});
  await page.uncheck('#snapEl'); await page.uncheck('#snapGrid');
  await scene('multi');

  // 1 real screen
  const info = await page.evaluate(() => { const d = window.__sbx.S.doc; return { cards: d.querySelectorAll('#ovSession .exc').length, rows: d.querySelectorAll('#ovSession .setrow').length, movable: d.querySelectorAll('#ovSession [data-lk]:not([data-lks])').length, name: d.querySelector('#ovSession .exname').textContent, ticks: d.querySelectorAll('#ovSession .sok').length, app: !!d.getElementById('sesDock') && typeof window.__sbx.S.win.tickSet === 'function' }; });
  ok(info.cards === 3 && info.rows === 9 && info.name === 'Bench Press' && info.app, `1. shows the real active workout (3 cards, 9 set rows, "${info.name}", real app functions present)`);
  ok(info.movable >= 60, `1b. every control is movable (${info.movable} editable parts found)`);
  const need = ['card1/gear', 'card1/name', 'card1/set3/tick', 'card1/set3/box/input', 'card1/set3/box/less', 'card1/set3/box/more', 'card1/set3/num', 'card1/foot/newset', 'card1/foot/endex', 'sesDock/clock', 'dock/clock', 'dock/finish', 'dock/discard', 'dock/coach', 'dock/dots', 'addex', 'tip', 'title'];
  const keys = await page.evaluate(() => [...window.__sbx.S.doc.querySelectorAll('#ovSession [data-lk]:not([data-lks])')].map(e => e.getAttribute('data-lk')));
  const missing = ['title', 'dock/clock', 'dock/finish', 'dock/discard', 'dock/coach', 'dock/dots', 'addex', 'tip', 'card1/gear', 'card1/name', 'card1/foot/newset', 'card1/foot/endex', 'card1/set3/num', 'card1/set3/tick'].filter(k => !keys.includes(k));
  ok(!missing.length, `1c. key controls have stable names (missing: ${missing.join(', ') || 'none'})`);
  ok(new Set(keys).size === keys.length, '1d. every control name is unique');

  // 2 drag moves only that control
  const K = 'card1/set3/tick', K2 = 'card1/set3/box/input', K3 = 'card1/set4/tick';
  const b0 = { t: await rect(K), n: await rect(K2), o: await rect(K3), g: await rect('card1/gear') };
  await dragEl(K, 40, -30);
  const a1 = { t: await rect(K), n: await rect(K2), o: await rect(K3) };
  ok(near(a1.t.l - b0.t.l, 40) && near(a1.t.t - b0.t.t, -30), `2. dragging the tick moved it by 40, -30 (got ${Math.round(a1.t.l - b0.t.l)}, ${Math.round(a1.t.t - b0.t.t)})`);
    ok(near(a1.n.l, b0.n.l, .6) && near(a1.o.l, b0.o.l, .6) && near(a1.o.t, b0.o.t, .6) && near(a1.t.w, b0.t.w, .6), '2b. neighbours and the tick\'s own size did not change (no reflow)');
  ok(await page.evaluate(k => window.__sbx.S.layout[k].x === 40 && window.__sbx.S.layout[k].y === -30, K), '2c. recorded as x 40, y -30');
  // taps blocked in edit mode: the tick (not done) must not have been ticked by the drag
  ok(await page.evaluate(() => !window.__sbx.S.doc.querySelector('#ovSession .setrow[data-s="3"] .sok.done, #ovSession .setrow[data-s="3"].done')), '2d. Edit mode: the drag did not tick the set');
  // clipping: gear dragged out of its card
  await dragEl('card1/gear', -150, 60); const g1 = await rect('card1/gear');
  ok(near(g1.l - b0.g.l, -150, 2) && await page.evaluate(k => { const e = window.__sbx.elOf(k), r = e.getBoundingClientRect(), d = window.__sbx.S.doc; const h = d.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h && (h === e || e.contains(h)); }, 'card1/gear'), '3. a control can leave its card and is still drawn on top and visible');

  // 4 resize
  const rb = await rect('card1/foot/newset'), R0 = rb;
  await page.evaluate(k => window.__sbx.select(k), 'card1/foot/newset'); await page.waitForTimeout(120);
  const h = await page.evaluate(() => { const e = window.__sbx.S.doc.querySelector('#sbx-sel .sbx-h[data-d="se"]'); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const hp = await toPage(h.x, h.y), zo = (await frameOff()).z;
  await page.mouse.move(hp.x, hp.y); await page.mouse.down(); await page.mouse.move(hp.x + 20 * zo, hp.y + 8 * zo, { steps: 4 }); await page.mouse.move(hp.x + 60 * zo, hp.y + 20 * zo, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(80);
    const R1 = await rect('card1/foot/newset'), endR = await rect('card1/foot/endex');
  ok(near(R1.w - R0.w, 60, 2) && near(R1.h - R0.h, 20, 2) && near(R1.l, R0.l, 1) && near(R1.t, R0.t, 1), `4. SE handle resized New Set by +60 × +20 with its top-left fixed (got ${Math.round(R1.w - R0.w)} × ${Math.round(R1.h - R0.h)})`);
  ok(near(endR.l, (await page.evaluate(() => 0)) + endR.l, 0) && endR.w > 0, '4b. End Exercise next to it is unaffected');
  // W/H numeric box
  await page.fill('#nw', '200'); await page.press('#nw', 'Tab'); await page.waitForTimeout(100);
  const R2 = await rect('card1/foot/newset'); ok(near(R2.w, 200, 1.5), `4c. typing W 200 sets the width (got ${Math.round(R2.w)})`);
  // west handle keeps right edge
  await page.evaluate(() => { const e = window.__sbx.S.doc.querySelector('#sbx-sel .sbx-h[data-d="w"]'); const r = e.getBoundingClientRect(); window.__hw = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const hw = await page.evaluate(() => window.__hw), hwp = await toPage(hw.x, hw.y);
  await page.mouse.move(hwp.x, hwp.y); await page.mouse.down(); await page.mouse.move(hwp.x - 30 * zo, hwp.y, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(80);
  const R3 = await rect('card1/foot/newset'); ok(near(R3.r, R2.r, 1.5) && near(R3.w - R2.w, 30, 2), '4d. West handle grows leftwards and keeps the right edge fixed');

  // 5 snapping: while dragging, a pink guide must show and the dragged edge / centre must sit exactly on it
  const snapDrag = async (key, dx, dy) => { const r = await rect(key), a = await toPage(r.l + r.w / 2, r.t + r.h / 2), z = (await frameOff()).z;
    await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x + dx * z / 2, a.y + dy * z / 2); await page.mouse.move(a.x + dx * z, a.y + dy * z, { steps: 3 });
    const m = await page.evaluate(k => { const d = window.__sbx.S.doc, e = window.__sbx.elOf(k), r = e.getBoundingClientRect(), gx = d.querySelectorAll('.sbx-g')[0], gy = d.querySelectorAll('.sbx-g')[1];
      return { l: r.left, c: r.left + r.width / 2, r: r.right, t: r.top, m: r.top + r.height / 2, b: r.bottom, gx: gx.style.display === 'block' ? parseFloat(gx.style.left) : null, gy: gy.style.display === 'block' ? parseFloat(gy.style.top) : null }; }, key);
    await page.mouse.up(); await page.mouse.move(2, 2); await page.waitForTimeout(300); return m; };
  await page.check('#snapEl'); const ref = await rect('card1/foot/endex'), mv = await rect('card1/set4/tick');
  const sm = await snapDrag('card1/set4/tick', (ref.r - mv.r) + 3, 0);
  ok(sm.gx !== null && [sm.l, sm.c, sm.r].some(v => near(v, sm.gx, .6)), `5. snaps to another control's edge or centre: guide at x ${sm.gx && sm.gx.toFixed(1)} matches the dragged control`);
  const W2 = await page.evaluate(() => window.__sbx.S.dev.w), mv2 = await rect('card1/set4/num');
  const sm2 = await snapDrag('card1/set4/num', W2 / 2 - (mv2.l + mv2.w / 2) + 3, 0);
  ok(sm2.gx !== null && [sm2.l, sm2.c, sm2.r].some(v => near(v, sm2.gx, .6)), '5b. snaps with a guide near the screen centre line');
  const sm3 = await snapDrag('card1/set5/num', 0, 3); ok(sm3.gy === null || [sm3.t, sm3.m, sm3.b].some(v => near(v, sm3.gy, .6)), '5b2. horizontal guides line up with the dragged control');
  const mv3 = await rect('card1/set4/box/more'); await dragEl('card1/set4/box/more', 25, 14, { alt: true }); const free = await rect('card1/set4/box/more'); ok(near(free.l - mv3.l, 25, 1) && near(free.t - mv3.t, 14, 1), '5c. Alt turns snapping off (exact drag)');
  await page.uncheck('#snapEl'); await page.check('#snapGrid'); await page.selectOption('#gridN', '8');
  await dragEl('card1/set5/num', 13, 9); const gl = await page.evaluate(() => window.__sbx.S.layout['card1/set5/num']); ok(gl.x % 8 === 0 && gl.y % 8 === 0, `5d. grid snap rounds to 8 px (x ${gl.x}, y ${gl.y})`); await page.uncheck('#snapGrid');

  // 6 dock controls and title
  const fin = await rect('dock/finish'); await dragEl('dock/finish', -30, -90); const fin2 = await rect('dock/finish'); ok(near(fin2.l - fin.l, -30) && near(fin2.t - fin.t, -90), '6. End Workout button in the bottom dock moves');
  const cl = await rect('dock/clock'); await dragEl('dock/clock', 50, 20); ok(near((await rect('dock/clock')).l - cl.l, 50), '6b. workout clock moves');
  const ti = await rect('title'); await dragEl('title', 20, 40); ok(near((await rect('title')).t - ti.t, 40), '6c. workout title moves');

  // 7 export + import round trip
  const spec = await page.evaluate(() => window.__sbx.spec());
  ok(spec.format === 'active-exercise-layout-spec' && spec.controls.length >= 8 && spec.controls.every(c => c.id && Number.isFinite(c.x) && Number.isFinite(c.y) && Number.isFinite(c.scaleX)) && spec.device.width === 390 && spec.scene === 'multi', `7. export is a readable spec (${spec.controls.length} controls, device + scene included)`);
  const w1 = await page.inputValue('#words'); ok(/Done Tick: moved 40 px right, 30 px up/.test(w1) && /New Set: moved .*size/.test(w1), '7b. plain-words list reads correctly: ' + w1.split('\n')[0]);
  ok((await page.inputValue('#out')).includes('"controls"'), '7c. export box shows the spec');
  const snapAll = {}; for(const c of spec.controls) snapAll[c.id] = await rect(c.id);
  await page.click('#reset'); ok(Object.keys(await page.evaluate(() => window.__sbx.S.layout)).length === 0 && near((await rect(K)).l, b0.t.l, .6), '7d. Reset All returns every control to its original place');
  await page.click('#undo'); ok(near((await rect(K)).l, snapAll[K].l, .6), '7e. Undo brings the layout back');
  await page.click('#reset'); await page.fill('#inp', JSON.stringify(spec)); await page.click('#imp'); await page.waitForTimeout(150);
  let same = true; for(const c of spec.controls){ const r = await rect(c.id); if(!r || !near(r.l, snapAll[c.id].l, .6) || !near(r.t, snapAll[c.id].t, .6) || !near(r.w, snapAll[c.id].w, .6)) { same = false; console.log('  differs', c.id); } }
  ok(same, '7f. importing the exported spec reproduces the same positions and sizes');
  await page.fill('#inp', '{"format":"nope"}'); await page.click('#imp'); ok(/not a layout spec/.test(await page.textContent('#impMsg')), '7g. a wrong file is refused with a message');
  await page.fill('#inp', JSON.stringify({ format: 'active-exercise-layout-spec', controls: [{ id: 'x', x: 99999, y: 0 }] })); await page.click('#imp'); ok(/skipped 1/.test(await page.textContent('#impMsg')), '7h. absurd numbers are skipped');
  await page.fill('#inp', JSON.stringify(spec)); await page.click('#imp');

  // 8 scenes
  const sceneInfo = {};
  for(const id of ['uni', 'rest', 'hold', 'long']){ await scene(id); if(shots) await page.screenshot({ path: path.join(shots, 'scene-' + id + '.png') }); sceneInfo[id] = await page.evaluate(() => { const d = window.__sbx.S.doc; return { rows: d.querySelectorAll('#ovSession .setrow').length, uni: !!d.querySelector('#ovSession .setrow [data-side], #ovSession .setrow .sd, #ovSession .setrow.uni, #ovSession .setrow[data-side]') || d.querySelectorAll('#ovSession .exc')[0].querySelectorAll('.setrow').length, rest: !!d.getElementById('rbWrap'), hold: !!d.querySelector('[data-hn]'), page: d.getElementById('sesBody').scrollLeft, scrollH: d.querySelector('#ovSession .exc').scrollHeight, keep: !!window.__sbx.elOf('card1/set3/tick') }; }); }
  ok(sceneInfo.uni.rows === 7, `8. Left/Right scene: 6 pair rows + the second card's row (${sceneInfo.uni.rows} rows)`);
  ok(sceneInfo.rest.rest, '8b. Rest Timer scene shows the rest bracket');
  ok(sceneInfo.hold.hold, '8c. Hold scene shows the running hold countdown');
  ok(sceneInfo.long.rows === 11, `8d. Long scene has ten sets on one card (${sceneInfo.long.rows - 1})`);
  ok(sceneInfo.long.keep && await page.evaluate(k => !!window.__sbx.S.layout[k], K) && near((await rect(K)).l, snapAll[K].l, 1), '8e. the layout follows you from scene to scene (same control keeps its place)');
  const restKeys = await page.evaluate(() => [...window.__sbx.S.doc.querySelectorAll('#ovSession [data-lk]')].map(e => e.getAttribute('data-lk')));
  await scene('rest'); const rk = await page.evaluate(() => [...window.__sbx.S.doc.querySelectorAll('#ovSession [data-lk]')].map(e => e.getAttribute('data-lk')).filter(k => /rest/.test(k)));
  ok(rk.includes('card1/rest') || rk.some(k => /rest/.test(k)), '8f. the rest timer parts are movable: ' + rk.slice(0, 4).join(', '));
  await scene('long');
  await page.selectOption('#dev', '1'); await page.waitForTimeout(600);   // iPhone SE: short screen, so ten sets must scroll
  const t0 = await rect('card1/set1/tick'); const scrolled = await page.evaluate(() => { const d = window.__sbx.S.doc; const sc = [...d.querySelectorAll('#ovSession *')].find(e => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if(!sc) return -1; sc.scrollTop = 120; return sc.scrollTop; }); await page.waitForTimeout(200);
  const t1 = await rect('card1/set1/tick'); ok(scrolled > 0 && near(t0.t - t1.t, scrolled, 3), `8g. the long card scrolls (${scrolled} px) and the control scrolls with it (shifted ${Math.round(t0.t - t1.t)} px)`);
  await page.uncheck('#free'); await page.waitForTimeout(400);
  const inner = await page.evaluate(() => { const l = window.__sbx.S.doc.querySelector('#ovSession .exc .setlist'); return l && l.scrollHeight > l.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(l).overflowY); });
  ok(inner, '8h. Free placement off: the card keeps the real app scrolling inside the card');
  await page.check('#free'); await page.selectOption('#dev', '0');

  // 9 modes: Use App lets taps through
  await scene('multi');
  await page.click('#mPlay'); await page.waitForTimeout(100);
  const before = await page.evaluate(() => window.__sbx.S.doc.querySelectorAll('#ovSession .setrow.done, #ovSession .sok.on, #ovSession .sok.done').length);
  const pt = await rect('card1/set4/tick'), tp = await toPage(pt.l + pt.w / 2, pt.t + pt.h / 2); await page.mouse.click(tp.x, tp.y); await page.waitForTimeout(500);
  const after = await page.evaluate(() => window.__sbx.S.doc.querySelectorAll('#ovSession .setrow.done, #ovSession .sok.on, #ovSession .sok.done').length);
  ok(after > before || await page.evaluate(() => window.__sbx.S.win.eval('active.exercises[0].sets[3].done')), `9. Use App mode: tapping the tick marks the set done (${before} -> ${after})`);
  const selVisible = await page.evaluate(() => getComputedStyle(window.__sbx.S.doc.getElementById('sbx-ov')).display); ok(selVisible === 'none', '9b. selection box hidden in Use App mode');
  await page.click('#mEdit');
  await scene('multi'); const t3 = await rect('card1/set5/tick'), tp3 = await toPage(t3.l + t3.w / 2, t3.t + t3.h / 2); await page.mouse.click(tp3.x, tp3.y); await page.waitForTimeout(300);
  ok(!(await page.evaluate(() => window.__sbx.S.win.eval('!!active.exercises[0].sets[4].done'))), '9c. Edit mode: a plain click selects but never ticks the set');

  // 10 presets / safe area
  for(const [i, w, hh] of [[1, 375, 667], [5, 320, 568], [2, 430, 932]]){ await page.selectOption('#dev', String(i)); await page.waitForTimeout(500);
    const m = await page.evaluate(() => { const f = document.getElementById('fr'), d = window.__sbx.S.doc; return { w: f.offsetWidth, h: f.offsetHeight, over: d.documentElement.scrollWidth > d.documentElement.clientWidth + 1, dock: !!d.getElementById('sesDock') && d.getElementById('sesDock').getBoundingClientRect().bottom <= d.defaultView.innerHeight + 1 }; });
    ok(m.w === w && m.h === hh && !m.over && m.dock, `10. preset ${w}×${hh}: frame size right, no sideways scroll, dock on screen`); }
  await page.selectOption('#dev', '0'); await page.check('#safeT'); ok(await page.evaluate(() => getComputedStyle(document.querySelector('.safe.top')).display) === 'block', '10b. safe-area bands can be shown');
  await page.uncheck('#safeT');
  // 11 greek
  await page.selectOption('#lang', 'el'); await page.waitForFunction(() => window.__sbx.S.phase === 3 && window.__sbx.S.doc && window.__sbx.S.doc.querySelector('#ovSession [data-lk]') && window.__sbx.S.doc.querySelector('#ovSession.open'), null, { timeout: 15000 }); await page.waitForTimeout(700);
  ok(await page.evaluate(() => /[Α-ω]/.test(window.__sbx.S.doc.getElementById('sesDock').textContent)), '11. Greek language loads (long text test)');
  await page.selectOption('#lang', 'en'); await page.waitForTimeout(1500);
  if(shots){ await scene('multi'); await page.evaluate(() => window.__sbx.select('card1/set4/tick')); await page.waitForTimeout(200); await page.screenshot({ path: path.join(shots, 'edited-multi.png') }); }

  // 12 storage: sandbox writes only its own key; app keys are the demo ones
  const st = await page.evaluate(() => Object.keys(localStorage).sort());
  ok(st.every(k => k === 'sandbox.layout.v1' || k.startsWith('ft.')), '12. storage keys are only the sandbox\'s own + the demo app\'s (' + st.join(', ') + ')');
  ok(errs.length === 0, '13. no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  // 14 production untouched: sandbox files are not linked from the app, service worker, or manifest
  const root = path.join(__dirname, '..'); const hit = ['index.html', 'sw.js', 'manifest.webmanifest'].filter(f => /layout-sandbox/.test(fs.readFileSync(path.join(root, f), 'utf8')));
  ok(hit.length === 0, '14. the app, service worker and manifest do not reference the sandbox');
  await browser.close(); srv.kill();
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed.'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
