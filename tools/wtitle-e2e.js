#!/usr/bin/env node
// Refinement #13 + #17 (Playwright, real app): the workout name sits small and faint right above the exercise dots in the bottom card; it never overlaps
// the clock, the dots, the Gym Coach or the buttons; long names scroll slowly (owner rule, 22 Dec 2026); an unnamed workout shows nothing; many exercises (3 / 14 counter) work;
// Greek; and the units inside the kg / reps boxes read Kg and Reps (no Set / Kg / Reps header row since the card redesign, owner H13). Run: node tools/wtitle-e2e.js [--shots DIR]   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const root = path.join(__dirname, '..'), shots = arg('--shots');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const set = i => ({ id: 's' + i, type: 'N', w: '60', r: '8', done: false });
const act = (name, nEx) => ({ id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date(Date.now() - 6e5).toISOString(), clock0: Date.now() - 6e5, name, type: 'push', prs: [],
  exercises: Array.from({ length: nEx }, (_, i) => ({ exId: ['bench', 'ohp', 'squat', 'deadlift'][i % 4], reps: '8', rest: 90, sets: [set(0), set(1)] })) });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (o) => {
    const page = await browser.newPage({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: shots ? 2 : 1, colorScheme: o.theme || 'dark' });
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await page.evaluate(([a, lang]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: lang, lastBackup: new Date().toISOString() }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.active', JSON.stringify(a)); }, [act(o.name, o.n || 3), o.lang || 'en']);
    await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(400);
    await page.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await page.waitForTimeout(700);
    return page; };
  const info = page => page.evaluate(() => { const R = s => { const e = document.querySelector(s); if(!e) return null; const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, w: r.width, h: r.height }; };
    const ti = document.getElementById('sesDkTitle'), cs = getComputedStyle(ti);
    return { txt: ti.textContent, shown: cs.display !== 'none', fs: parseFloat(cs.fontSize), op: +cs.opacity, cut: ti.scrollWidth > ti.clientWidth, ti: R('#sesDkTitle'), dots: R('#sesDots'), clock: R('#sesClock'), coach: R('#sesCoach'), row: R('.dkrow1'), dock: R('#sesDock'),
      hdr: document.getElementById('sesName').textContent, kg: [...document.querySelectorAll('#sesBody .exc:first-child .setrow:first-of-type .gymsbox .un')].map(x => x.textContent.trim()), head: document.querySelectorAll('#sesBody .sethead').length, ph: [...document.querySelectorAll('#sesBody [data-w],#sesBody [data-r]')].slice(0, 2).map(x => x.getAttribute('aria-label')) }; });
  const hit = (a, b) => a && b && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
  for (const [vw, vh] of [[390, 844], [320, 568]]) {
    let p = await open({ name: 'Push Day', w: vw, h: vh }); let g = await info(p);
    ok(g.shown && g.txt === 'Push Day', `${vw}: title "Push Day" shown`);
    ok(g.fs <= 12 && g.op < 1, `${vw}: small (${g.fs}px) and faint (${g.op})`);
    ok(g.ti.b <= g.dots.t + 6 && Math.abs((g.ti.l + g.ti.r) / 2 - (g.dots.l + g.dots.r) / 2) < 3, `${vw}: directly above the dots, same centre`);
    ok(!hit(g.ti, g.clock) && !hit(g.ti, g.coach) && !hit(g.dots, g.clock) && !hit(g.dots, g.coach), `${vw}: no overlap with clock, coach or dots`);
    ok(g.ti.t >= g.row.t - 1 && g.dots.b <= g.row.b + 1, `${vw}: both fit inside the dock row`);
    ok(g.kg[0] === 'Kg' && g.kg[1] === 'Reps' && !g.head, `${vw}: no header row; the boxes read ${g.kg.join('/')}`);
    ok(g.ph.join() === 'Kg,Reps', `${vw}: input labels ${g.ph.join()}`);
    if(vw === 390 && shots) await p.screenshot({ path: path.join(shots, 'title-390.png') }); await p.close(); }
  let p = await open({ name: 'An Extremely Long Workout Name That Cannot Possibly Fit Here', w: 320, h: 568 }); let g = await info(p);
  await p.waitForTimeout(400); const scr = await p.evaluate(() => { const m = document.querySelector('.dktitle .mq.ov .mqi'); return !!m && m.getAnimations().some(a => a.playState === 'running'); });
  ok(scr && g.ti.r <= g.dock.r && g.ti.l >= g.dock.l && !hit(g.ti, g.clock) && !hit(g.ti, g.coach), 'long name: scrolls, stays between clock and coach'); await p.close();
  p = await open({ name: '', n: 3 }); g = await info(p); ok(!g.shown && g.hdr === '', 'unnamed workout: no title, no empty gap'); await p.close();
  p = await open({ name: 'Push Day', n: 14 }); g = await info(p); ok(g.shown && await p.evaluate(() => { const d = document.querySelectorAll('#sesDots .dkdot'); return d.length === 14 && [...d].filter(x => x.classList.contains('on')).length === 1; }) && !hit(g.ti, g.dots), '14 exercises: 14 carousel dots (five in view), one lit, title fine'); await p.close();
  p = await open({ name: 'Push Day', lang: 'el' }); g = await info(p); ok(g.shown && g.kg[1] === 'Επαν.', `Greek: title shown, boxes read ${g.kg.join('/')}`); await p.close();
  p = await open({ name: 'Push Day', theme: 'light' }); g = await info(p); ok(g.shown, 'light theme: title shown'); if(shots) await p.screenshot({ path: path.join(shots, 'title-light.png') }); await p.close();
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close(); srv.close(); console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed.'); process.exit(fails ? 1 : 0);
})();
