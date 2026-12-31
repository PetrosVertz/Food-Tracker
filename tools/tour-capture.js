#!/usr/bin/env node
// App tour pictures + outline data (Dec 2026). Run after a screen the tour shows changes: node tools/tour-capture.js
// Opens the real app (its clock fixed to Sunday 20 Dec 2026) with the shared pretend athlete (tools/fixtures/athlete.js), walks to each of the 19 tour screens in English and Greek,
// saves a picture of each (img/tour/<lang>/NN.jpg) and measures every part the tour outlines from the page itself (its box and corner
// roundness, 3 px outside the part), so the outlines always sit on the real parts. Writes js/data/tour.js (TOUR_SHOTS). The words live in
// strings.js (tr_<key>T title, tr_<key> text, trS_<screen> name); the order of screens and parts lives here.
const path = require('path'), fs = require('fs'), http = require('http');
const root = path.resolve(__dirname, '..');
const { athlete, seedInPage } = require('./fixtures/athlete');
const LIVE = ['#fab', '#stSaved', '#stList button >> nth=0'];
const TODAY = ['#rail button[data-tab=today]'], HUB = ['#rail button >> nth=3'];
// [key, part, next-button word key]. A part: a CSS selector (first one on screen), or { sel | pt + closest, union, nth, r (corner), shape: 'c' circle | 'p' pill, pad, cut: [top, bottom], leftOf }
const SCREENS = [
  { n: 'gym', nav: [], stops: [['workouts', '#ghLib'], ['recovery', '#ghRec'], ['progress', '#ghProg'], ['week', '#ghWeek'], ['coach', '#cp-gym'], ['streak', { pt: [30, 54], closest: '.left', pad: 4, shape: 'p' }], ['tabs', '#rail'], ['start', '#fab', 'trN_start']] },
  { n: 'start', nav: ['#fab'], via: '#fab', stops: [['saved', '#stSaved'], ['empty', { sel: '#stBody .pop-pill', nth: 1 }, 'trN_open']] },
  { n: 'live', nav: LIVE, via: '#stSaved', stops: [['exercise', '.exc'], ['newset', { sel: '.exfoot', shape: 'p' }], ['plate', { sel: '.rankic', shape: 'c' }, 'trN_rank']] },
  { n: 'rank', nav: [...LIVE, 'rankic'], via: '.rankic', stops: [['takes', '#tipPop'], ['ranked', { sel: '.rankic', shape: 'c' }]] },
  { n: 'live', nav: LIVE, stops: [['tools', { sel: '.exwbtn', shape: 'c' }, 'trN_wheel']] },
  { n: 'wheel', nav: [...LIVE, 'wheel'], via: '.exwbtn', stops: [['slide', { sel: '.wdisc', shape: 'c' }], ['formswap', { pie: [25.7, 128.6] }], ['lrset', { pie: [-77.1, 25.7] }], ['machine', { pie: [128.6, 282.9] }]] },
  { n: 'live', nav: LIVE, stops: [['time', { sel: '.wclock', r: 10 }], ['gymcoach', { circleOf: '#sesCoach svg', rad: 32 }], ['end', '#sesFinish']] },
  { n: 'rec', nav: ['#ghRec'], stops: [['ready', '.rxins'], ['recwk', '.rxwk'], ['map', { sel: '.rxbody2', cut: [0, 750] }]] },
  { n: 'prog', nav: ['#ghProg'], stops: [['range', { pt: [280, 160], closest: '.seg', shape: 'p' }], ['sbm', '.sbmpick'], ['top', { sel: '#sbmCard', cut: [0, 750] }]] },
  { n: 'log', nav: TODAY, via: '#rail button[data-tab=today]', stops: [['day', '.remind'], ['macros', '.macrocard'], ['breakdown', { sel: '#advBtn', shape: 'p' }, 'trN_adv']] },
  { n: 'adv', nav: [...TODAY, '#advBtn'], via: '#advBtn', stops: [['macros2', { union: ['#advKcal', '#advKcal + *'], pad: 6, r: 16 }], ['elec', { sel: '.elec', pad: 6, r: 16 }], ['suppneed', { sel: '#dSuppNeed', r: 15 }], ['timing', { sel: '.advtiming', pad: 6, r: 18 }]] },
  { n: 'log', nav: TODAY, via: '#ovAdv .pbk', stops: [['logged', { sel: '#dLog', r: 16 }], ['logfood', { sel: '#fab', shape: 'p' }, 'trN_logf']] },
  { n: 'logf', nav: [...TODAY, '#fab'], via: '#fab', stops: [['search', { sel: '.logfX', shape: 'p', leftOf: '#lScanIn' }], ['scan', { sel: '#lScanIn', shape: 'c' }], ['browse', { sel: '#lResults', cut: [150, 'above:.logfX'], pad: 4, r: 20 }]] },
  { n: 'db', nav: ['#rail button[data-tab=food]'], stops: [['foods', '#fhFoods'], ['supps', '#fhSupps'], ['profile', '#fhProf']] },
  { n: 'hub', nav: HUB, via: '#rail button >> nth=3', stops: [['feed', '.hbnone'], ['ach', { sel: '#hbTrophy', shape: 'c' }]] },
  { n: 'hub', nav: [...HUB, '[data-hbtab=boards]'], via: '[data-hbtab=boards]', stops: [['lb', '#lbCar'], ['join', '#lbList']] },
  { n: 'hub', nav: [...HUB, '[data-hbtab=me]'], via: '[data-hbtab=me]', stops: [['share', '#pfShare'], ['myrank', '.pfpr']] },
  { n: 'hub', nav: [...HUB, '[data-hbtab=me]', 'scroll'], via: 'scroll', stops: [['stats', { union: ['statsHead', '.pfstatgrid'], pad: 6, r: 22, cut: [0, 758] }], ['pin', 'statsBtn']] },
  { n: 'set', nav: [...HUB, '#pfGear'], via: '#pfGear', stops: [['backup', '#sBackupNow'], ['body', { text: 'stBody' }], ['foodp', { text: 'stFoodPrefs' }]] }];

function serve(){ const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
  return new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); }); }

// measured in the page: the part's box, 3 px outside, and its shape (circle, pill or a corner radius)
function measure(spec){
  const vis = e => { if(!e) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 4 && r.height > 4 && cs.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight; };
  const one = s => { if(s === 'statsHead'){ let e = [...document.querySelectorAll('.pfstatgrid')].find(vis); while(e && !e.matches('.pfh')) e = e.previousElementSibling; return e; }   // the Stats title, in any language
    if(s === 'statsBtn'){ const h = one('statsHead'); return h && h.querySelector('button'); }
    return [...document.querySelectorAll(s)].filter(vis)[0]; };
  const S = typeof spec === 'string' ? { sel: spec } : spec; let el, box;
  if(S.pie){ const d = [...document.querySelectorAll('.wdisc')].find(vis).getBoundingClientRect(), cx = d.x + d.width / 2, cy = d.y + d.height / 2, R = d.width / 2;
    const r1 = R + 2.5, r0 = Math.round(R * 0.3676), pts = []; for(let i = 0; i <= 24; i++){ const a = (S.pie[0] + (S.pie[1] - S.pie[0]) * i / 24) * Math.PI / 180; pts.push([cx + r1 * Math.sin(a), cy - r1 * Math.cos(a)], [cx + r0 * Math.sin(a), cy - r0 * Math.cos(a)]); }
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys);
    return { r: [x, y, Math.max(...xs) - x, Math.max(...ys) - y].map(Math.round), sh: { pie: S.pie, c: [Math.round(cx * 10) / 10, Math.round(cy * 10) / 10], r0, r1: Math.round(r1 * 10) / 10 } }; }
  if(S.circleOf){ const b = one(S.circleOf).getBoundingClientRect(), cx = b.x + b.width / 2, cy = b.y + b.height / 2; return { r: [cx - S.rad, cy - S.rad, S.rad * 2, S.rad * 2].map(Math.round), sh: 'c' }; }
  if(S.text){ const w = (window.t ? t(S.text) : S.text).trim(); el = [...document.querySelectorAll('button')].filter(vis).find(b => b.textContent.trim() === w); }
  else if(S.pt){ el = document.elementFromPoint(S.pt[0], S.pt[1]); el = el && (S.closest ? el.closest(S.closest) : el); }
  else if(S.union){ const bs = S.union.map(one).filter(Boolean).map(e => e.getBoundingClientRect()); box = { x: Math.min(...bs.map(b => b.x)), y: Math.min(...bs.map(b => b.y)), r: Math.max(...bs.map(b => b.right)), b: Math.max(...bs.map(b => b.bottom)) }; }
  else el = S.nth ? [...document.querySelectorAll(S.sel)].filter(vis)[S.nth] : one(S.sel);
  if(!box){ if(!el) return null; const b = el.getBoundingClientRect(); box = { x: b.x, y: b.y, r: b.right, b: b.bottom }; }
  if(S.leftOf){ const o = one(S.leftOf); if(o) box.x = Math.max(box.x, o.getBoundingClientRect().right + 2); }
  if(S.cut){ box.y = Math.max(box.y, S.cut[0]); const lo = String(S.cut[1]).startsWith('above:') ? one(S.cut[1].slice(6)).getBoundingClientRect().top - 22 : S.cut[1]; box.b = Math.min(box.b, lo, innerHeight); }
  const pad = S.pad == null ? 3 : S.pad, x = box.x - pad, y = box.y - pad, w = box.r - box.x + pad * 2, h = box.b - box.y + pad * 2;
  let sh = S.shape;
  if(!sh){ const cs = el ? getComputedStyle(el) : null, raw = cs ? cs.borderTopLeftRadius : '0px', rr = /%/.test(raw) ? 9999 : parseFloat(raw) || 0;
    sh = S.r != null ? S.r + pad : rr >= Math.min(w, h) / 2 - pad - 1 ? (Math.abs(w - h) < 4 ? 'c' : 'p') : Math.round(rr + pad); }
  return { r: [x, y, w, h].map(v => Math.round(v)), sh };
}
const center = async (p, sel) => { if(sel === 'scroll') return 'scroll'; const b = await p.locator(sel).first().boundingBox().catch(() => null); return b ? [Math.round(b.x + b.width / 2), Math.round(b.y + b.height / 2)] : null; };

(async () => {
  const { chromium } = require('playwright'); const srv = await serve(), port = srv.address().port, browser = await chromium.launch();
  const out = {}; let bad = 0;
  await Promise.all(['en', 'el'].map(async L => {   // both languages side by side
    fs.mkdirSync(path.join(root, 'img/tour', L), { recursive: true }); out[L] = [];
    for(let i = 0; i < SCREENS.length; i++){ const S = SCREENS[i];
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => r.abort());
      const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.clock.setFixedTime(new Date('2026-12-20T15:00:00'));   // a fixed Sunday (a rest day): Start Workout opens its sheet and the pictures never change with the date
      await p.goto(`http://localhost:${port}/`); await p.evaluate(L => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: L, gymFirst: true, lastBackup: new Date().toISOString(), tourSeen: 1 })); }, L);
      await p.goto(`http://localhost:${port}/?r=1`); await p.waitForTimeout(400);
      const today = await p.evaluate(() => todayKey()); await p.evaluate(seedInPage, athlete(today));
      await p.goto(`http://localhost:${port}/?r=2`); await p.waitForTimeout(1200);
      await p.addStyleTag({ content: '#toast,.toast,#achPop{display:none!important}' }); await p.evaluate(() => { const t = document.getElementById('toastMsg'); if(t) t.parentElement.style.display = 'none'; });
      const nav = S.nav, last = SCREENS[i + 1];
      for(const g0 of nav){ const g = g0;
        if(g === 'rankic' || g === 'wheel'){ const b = await p.locator(g === 'rankic' ? '.rankic' : '.exwbtn').first().boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }
        else if(g === 'scroll') await p.evaluate(() => { let s = document.getElementById('pfBody'); while(s && s.scrollHeight <= s.clientHeight + 5) s = s.parentElement; if(s) s.scrollTop = 520; });
        else await p.click(g, { force: true });
        await p.waitForTimeout(1150); }
      await p.waitForTimeout(500);
      const stops = []; for(const [k, spec, nx] of S.stops){ const m = await p.evaluate(measure, spec); if(!m){ bad++; console.log(`FAIL  ${L} ${i} ${S.n}: ${k} not found`); continue; } stops.push([...m.r, m.sh, k, nx || 0]); }
      const nextVia = last && last.via ? await center(p, last.via) : null;
      const file = `img/tour/${L}/${String(i).padStart(2, '0')}.jpg`;
      await p.screenshot({ path: path.join(root, file), type: 'jpeg', quality: 72 });
      out[L].push({ n: S.n, img: file, stops, next: nextVia });
      console.log(`ok    ${L} ${String(i).padStart(2)} ${S.n}: ${stops.length} parts${errs.length ? '  page error: ' + errs[0] : ''}`); if(errs.length) bad++;
      await ctx.close(); } }));
  // the tap the finger shows to reach a screen is measured on the screen before it
  for(const L in out) out[L].forEach((s, i) => { s.via = i ? out[L][i - 1].next : null; }), out[L].forEach(s => delete s.next);
  const js = `// Food Track · Gym Buddy — the app tour's pictures and outlines, made by tools/tour-capture.js (do not edit by hand: run it again).\n// One list per language; each screen: n (name key trS_<n>), img, via ([x, y] where the finger taps to reach it, 'scroll', or null),\n// stops: [x, y, w, h, shape (corner radius | 'c' circle | 'p' pill | { pie }), key (tr_<key>T / tr_<key>), next-button word key or 0]. 390 × 844 points.\nconst TOUR_SHOTS = ${JSON.stringify(out)};\n`;
  fs.writeFileSync(path.join(root, 'js/data/tour.js'), js);
  await browser.close(); srv.close();
  console.log(bad ? `${bad} check(s) failed` : 'All checks passed'); process.exit(bad ? 1 : 0);
})();
