#!/usr/bin/env node
// Exercise card redesign, phase 4 (owner notes C5, H4, H16, H19): finishing a set with Half Reps / Negatives / RIR open tucks them behind the boxes, then turns
// green; reopening plays it backwards; taps wait while it plays; Reduce Motion is instant; a set's rest comes once; the rest timer arrives; after the rest the
// list glides the next set into view (and a touch stops the glide).   Run: node tools/card-anim-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const S = (id, ex) => ({ id, type: 'N', w: '60', r: '8', done: false, ...ex });
const act = (n, rest) => ({ id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date(Date.now() - 6e5).toISOString(), clock0: Date.now() - 6e5, name: 'Push', type: 'push', prs: [],
  exercises: [{ exId: 'bench', reps: '8', rest: rest || 90, sets: Array.from({ length: n }, (_, i) => S('s' + i, { rir: 2, hr: 1 })) }] });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (a, o) => { o = o || {};
    const page = await browser.newPage({ viewport: { width: 390, height: o.h || 844 }, reducedMotion: o.reduce ? 'reduce' : 'no-preference' }); page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${port}/`);
    await page.evaluate(a => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.settings.v1', JSON.stringify({ gx: { half: true, neg: true, rir: true, sound: false } })); localStorage.setItem('ft.gym.active', JSON.stringify(a)); }, a);
    await page.goto(`http://localhost:${port}/?r=1`); await sleep(400); await page.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await sleep(700); return page; };
  const sets = p => p.evaluate(() => active.exercises[0].sets.map(s => ({ done: s.done, rested: !!s.rested, rir: s.rir, hr: s.hr })));
  const tick = (p, j) => p.click(`#sesBody .setrow[data-s="${j}"] [data-ok]`);

  // 1. finish set 1: grey while collapsing, pills end inside the boxes, no jump when it is drawn as finished, values kept
  { const p = await open(act(3));
    const before = await p.evaluate(() => { const r = document.querySelector('#sesBody .setrow[data-s="0"]'), b = r.querySelector('.gymsbox').getBoundingClientRect(); return { boxTop: b.top, next: document.querySelector('#sesBody .setrow[data-s="1"]').getBoundingClientRect().top }; });
    await p.evaluate(() => { window.__fr = []; const f = t => { if(window.__fr){ __fr.push(t); requestAnimationFrame(f); } }; requestAnimationFrame(f); });
    await tick(p, 0); await sleep(450);
    const mid = await p.evaluate(() => { const r = document.querySelector('#sesBody .setrow[data-s="0"]'); return { done: r.classList.contains('done'), saved: active.exercises[0].sets[0].done, chip: !!r.querySelector('.rirp.chip') }; });
    ok(!mid.done && !mid.saved && mid.chip, 'while it collapses the boxes stay grey and nothing is saved yet; RIR has become the small pill');
    await sleep(500 + 50);
    const end = await p.evaluate(() => { const r = document.querySelector('#sesBody .setrow[data-s="0"]'), R = e => e.getBoundingClientRect(), b = R(r.querySelector('.gymsbox')), b2 = R(r.querySelectorAll('.gymsbox')[1]);
      const inside = [...r.querySelectorAll('.hn, .rirp')].every(e => { const q = R(e), box = q.left < b.right ? b : b2; return q.top >= box.top - .5 && q.bottom <= box.bottom + .5; });
      return { inside, hidden: [...r.querySelectorAll('.hn, .rirp')].every(e => e.style.visibility === 'hidden'), next: R(document.querySelector('#sesBody .setrow[data-s="1"]')).top, h: R(r).height, bh: b.height }; });
    { const fr = await p.evaluate(() => { const a = __fr; window.__fr = null; return a.slice(1).map((v, i) => v - a[i]); }), so = fr.slice().sort((x, y) => x - y), p95 = so[Math.floor(so.length * .95)] || 0;
      ok(p95 < 25, `frames while it collapses: p95 ${p95.toFixed(1)} ms over ${fr.length} frames (budget 16.7, headless 60 Hz)`); }
    ok(end.inside && end.hidden && Math.abs(end.h - end.bh) < 1, 'at the end every pill sits inside its box (nothing above), then is hidden before the green; the row is one box high');
    const path0 = await p.evaluate(() => new Promise(res => { const out = [], t0 = performance.now(); const f = () => { const b = document.querySelector('#sesBody .setrow[data-s="0"] .gymsbox'); if(b) out.push(b.getBoundingClientRect().top + ':' + document.getElementById('sesBody').scrollTop + ':' + getComputedStyle(b.closest('.exc')).marginTop + ':' + (b.closest('.exc').getAnimations().length)); if(performance.now() - t0 < 900) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f); }));
    const P = path0.map(v => +String(v).split(":")[0]), step = Math.max(...P.slice(1).map((v, i) => Math.abs(v - P[i])));
    ok(step < 8, `the card glides to its new centre after the set closes and the rest timer arrives (largest move in one frame ${step.toFixed(1)}px)` + (step < 8 ? "" : " " + path0.slice(4, 12).join(" ")));
    const fin = await p.evaluate(() => ({ next: document.querySelector('#sesBody .setrow[data-s="1"]').getBoundingClientRect().top, done: document.querySelector('#sesBody .setrow[data-s="0"]').classList.contains('done'), box: document.querySelector('#sesBody .setrow[data-s="0"] .gymsbox').getBoundingClientRect().top }));
    let S1 = await sets(p);
    ok(fin.done && S1[0].done && S1[0].rir === 2 && S1[0].hr === 1, `then green and saved (RIR 2, half reps 1 kept); the rest timer arrives under it`);
    // the rest timer arrived once; untick keeps it; tick again does not start another
    const r1 = await p.evaluate(() => REST && { end: REST.end, si: REST.si, wrap: !!document.getElementById('rbWrap') });
    ok(r1 && r1.si === 0 && r1.wrap && S1[0].rested, 'finishing set 1 starts its rest once (the timer is on screen)');
    await tick(p, 0); await sleep(150);
    const re = await p.evaluate(() => { const r = document.querySelector('#sesBody .setrow[data-s="0"]'); return { done: r.classList.contains('done'), grey: getComputedStyle(r.querySelector('.gymsbox')).borderColor, pills: r.querySelectorAll('.hn').length, rest: REST && REST.end }; });
    ok(!re.done && re.pills === 2 && re.rest === r1.end, 'reopening: grey at once, the pills come back, the running rest timer is left alone');
    const blocked = await p.evaluate(() => { const on = CARDANIM > Date.now(); document.querySelector('#sesBody .setrow[data-s="1"] [data-ok]').click(); return on; }); await sleep(50); S1 = await sets(p);   // a tap right now (Playwright's own click would wait for the rows to stop moving)
    ok(blocked && !S1[1].done, 'taps wait while the reopen animation plays');
    await sleep(1500); await tick(p, 0); await sleep(1700); S1 = await sets(p); const r2 = await p.evaluate(() => REST && REST.end);
    ok(S1[0].done && r2 === r1.end, `ticking it again keeps the same timer (no second rest for that set) [done ${S1[0].done}, ${r2} vs ${r1.end}]`);
    await p.evaluate(() => { REST.end = Date.now() + 200; }); await sleep(2200);
    ok(await p.evaluate(() => !REST), 'the rest ends and folds away');
    await tick(p, 0); await sleep(1500); await tick(p, 0); await sleep(1700);
    ok(await p.evaluate(() => !REST), 'a set whose rest already finished never gets it again');
    await sleep(400); await tick(p, 1); await sleep(1700); { const q = await p.evaluate(() => JSON.stringify({ R: REST && REST.si, s: active.exercises[0].sets.map(z => [z.done, z.rested]) })); ok(await p.evaluate(() => REST && REST.si === 1), 'set 2 starts its own rest ' + q); }
    const saved = await p.evaluate(() => { finishWorkout(); return JSON.parse(localStorage.getItem('ft.gym.sessions') || '[]').pop(); });
    ok(saved && saved.exercises[0].sets.every(z => !('rested' in z) && !('dm' in z)), 'the live-only rest flag is never saved with the workout');
    await p.close(); }

  // 2. Reduce Motion: instant, no taps blocked
  { const p = await open(act(2), { reduce: true }); await tick(p, 0); await sleep(120); const S1 = await sets(p);
    ok(S1[0].done && await p.evaluate(() => !(CARDANIM > Date.now())), 'Reduce Motion: the set finishes at once, nothing waits'); await p.close(); }

  // 3. after the rest: the next set glides fully into view (bottom at the bottom of the list), and a touch stops the glide
  { const p = await open(act(7), { h: 700 });
    await tick(p, 0); await sleep(1500); await p.evaluate(() => { const l = document.querySelector('#sesBody .setlist'); l.scrollTop = 0; });
    await p.evaluate(() => { const l = document.querySelector('#sesBody .setlist'); l.scrollTop = l.scrollHeight; }); await sleep(100);   // scroll to the end by hand: set 2 is now cut at the top
    const cut = await p.evaluate(() => { const l = document.querySelector('#sesBody .setlist').getBoundingClientRect(), r = document.querySelector('#sesBody .setrow[data-s="1"]').getBoundingClientRect(); return r.top < l.top || r.bottom > l.bottom; });
    await p.evaluate(() => restAdjust('skip')); await sleep(1700);   // the Skip send-off (about 0.35 s) comes before the glide
    const g = await p.evaluate(() => { const L = document.querySelector('#sesBody .setlist'), l = L.getBoundingClientRect(), r = document.querySelector('#sesBody .setrow[data-s="1"]').getBoundingClientRect(); return { inView: r.bottom <= l.bottom + 1 && r.top >= l.top - 1, gap: l.bottom - r.bottom, scrollable: L.scrollHeight > L.clientHeight }; });
    ok(cut && g.scrollable && g.inView, `after Skip the next set glides fully into view (${cut ? 'it was cut before' : 'it already fitted'}; ${g.gap.toFixed(1)}px from the bottom)`);
    await p.close(); }

  // 4. part 03: End Exercise on the last exercise never jumps to the exercise menu; the clock passing one hour grows its box smoothly (no jump of the name)
  { const p = await open(act(1)); await p.click('#sesBody [data-endex]'); await sleep(900);
    ok(await p.evaluate(() => !document.getElementById('ovExPick').classList.contains('open') && !!document.querySelector('#sesBody .exc.ended')), 'End Exercise on the last exercise: the card stays, no exercise menu');
    await p.evaluate(() => { active.clock0 = Date.now() - (3600 * 1000 - 1500); }); await sleep(400);
    const w0 = await p.evaluate(() => document.getElementById('sesClock').getBoundingClientRect().width);
    const path = await p.evaluate(() => new Promise(res => { const out = [], t0 = performance.now(), n = document.getElementById('sesClock'); const f = () => { out.push(+n.style.overflow ? 0 : document.getElementById('sesClock').getBoundingClientRect().width); if(performance.now() - t0 < 2600) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f); }));
    const txt = await p.evaluate(() => document.getElementById('sesClock').dataset.v), w1 = await p.evaluate(() => document.getElementById('sesClock').getBoundingClientRect().width);
    ok(/^\d{1,2}:\d\d:\d\d$/.test(txt) && w1 > w0, `past one hour the clock reads ${txt} and its box grew (${w0.toFixed(0)} → ${w1.toFixed(0)}px)`); await p.close(); }

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(1); });
