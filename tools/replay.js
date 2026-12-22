#!/usr/bin/env node
// A real history lived through again (Engines 1.0 fix 21). Give it a backup file from the app: for every workout, in order, the app is put back to that day and asked for the
// next weight of each exercise; the answer is compared with what was really lifted. Run with --root on an older copy of the app to compare two versions.
// Run: node tools/replay.js <backup.json> [--root PATH] [--last N]      (numbers only are printed; the file is read, never copied, changed or sent anywhere: the page has no network)
//
// fits = that day's best set shows the suggested weight was possible for the reps asked, and not more than 3 reps too easy; heavy / light = it was not
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const file = process.argv[2], root = path.resolve(arg('--root') || path.join(__dirname, '..')), last = +arg('--last') || 400;
if(!file || file.startsWith('--') || !fs.existsSync(file)){ console.log('Give a backup file: node tools/replay.js <backup.json>'); process.exit(1); }
const pw = require('playwright'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
(async () => {
  let data; try{ data = JSON.parse(fs.readFileSync(file, 'utf8')); }catch(e){ console.log('This file cannot be read as a backup.'); process.exit(1); }
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0); await new Promise(r => srv.once('listening', r));
  const port = srv.address().port, browser = await pw.chromium.launch(), ctx = await browser.newContext({ serviceWorkers: 'block' }); await ctx.route(u => u.hostname !== 'localhost', r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${port}/manifest.webmanifest`);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() })); }); await p.goto(`http://localhost:${port}/?r=1`); await p.waitForTimeout(500);
  const out = await p.evaluate(([raw, last]) => {
    const d = Store.upgradeBackup(raw), pl = Backup.plan({ foods: [], meals: [], supps: [], suppLog: {}, fridge: [], groc: [], dayLog: {}, days: {}, plans: {}, targets: null, weights: {}, combos: [], logPhr: {}, foodFix: {}, profile: {}, sessions: [], tpls: [], exCustom: [], gymPlan: {}, active: null }, d);
    if(!pl.ok) return { err: pl.reason }; const n = pl.next, all = n.sessions.slice().sort((a, b) => String(a.start).localeCompare(String(b.start)));
    dayLog = n.dayLog; weights = n.weights; targets = n.targets; profile = n.profile; tpls = n.tpls; exCustom = n.exCustom; gymPlan = n.gymPlan; days = n.days;
    const RD = Date; let off = 0; window.Date = class extends RD{ constructor(...a){ a.length ? super(...a) : super(RD.now() - off); } static now(){ return RD.now() - off; } };
    const T = { workouts: 0, n: 0, fits: 0, heavy: 0, light: 0, inc: 0, missed: 0, acts: {}, err: 0 }, e1 = (w, r) => w * (1 + r / 30), from = Math.max(0, all.length - last), big = [];
    all.forEach((s, i) => { if(i < from || i < 5) return; T.workouts++; sessions = all.slice(0, i); off = RD.now() - Date.parse(s.start); RecoveryPlus.invalidate(); AthleteState._clear(); Store.save('sessions', sessions);
      (s.exercises || []).forEach(x => { const done = (x.sets || []).filter(z => z.done !== false && isMainSet(z) && +z.w > 0 && +z.r > 0); if(!done.length || !/\d/.test(String(x.reps || ''))) return; let q = null; try{ q = suggestFor(x.exId, x.reps); }catch(e){ T.err++; return; }
        if(!q || q.first || q.est || !(+q.w > 0) || (typeof gymIsAssist === 'function' && gymIsAssist(x.exId))) return; const [lo, hi] = repRange(x.reps), best = Math.max(...done.map(z => e1(+z.w, +z.r + (z.rir != null && z.rir !== '' ? +z.rir : 0)))), ask = Math.max(hi, +q.r || 0);
        T.n++; T.acts[q.act] = (T.acts[q.act] || 0) + 1; const can = (best / +q.w - 1) * 30; if(can < lo - 1) T.heavy++; else if(can > ask + 3) T.light++; else T.fits++; if(q.act === 'increase'){ T.inc++; if(can < lo) T.missed++; } big.push(Math.abs(+q.w - Math.max(...done.map(z => +z.w))) / Math.max(...done.map(z => +z.w))); }); });
    window.Date = RD; big.sort((a, b) => a - b); T.offPct = big.length ? Math.round(big[big.length >> 1] * 1000) / 10 : null; return T; }, [data, last]);
  await browser.close(); srv.close(); if(out.err && !out.n){ console.log('Could not read the backup: ' + out.err); process.exit(1); }
  const pc = x => Math.round(x / Math.max(1, out.n) * 1000) / 10 + '%';
  console.log(`${out.workouts} workouts, ${out.n} suggestions\nfits ${pc(out.fits)} · too heavy ${pc(out.heavy)} · too light ${pc(out.light)}\nincreases ${out.inc}, of them not possible that day ${out.missed}\nusual distance from the weight really used ${out.offPct}%\nkinds ${JSON.stringify(out.acts)}${errs.length ? '\npage errors ' + errs.length : ''}`);
})().catch(e => { console.log('crashed: ' + e.message); process.exit(1); });
