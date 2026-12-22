#!/usr/bin/env node
// RECOVERY+ in the real app (Playwright): seeds workouts + a plan, opens #gym-rec and checks the page rules, then (with --shots DIR)
// saves phone screenshots. Run: node tools/recovery-e2e.js [--shots DIR] [--root PATH]   (exit 1 = a check failed)
// Rules checked (owner 21 Dec 2026): Recovery Insights score card (Muscle Recovery 40 · Sleep 35 · Food 25; a part with no data is left out),
// a slim Workout Readiness card (most rested saved workout), a plain big body card (front and back side by side); each opens its window (#ovRecIns / #ovRecMu / #ovRecWk); "?" opens the
// Recovery+ help window; the body is the new SVG (no <img>, 21 heads); unknown is never shown as ready; nothing in the saved workouts or plan changes;
// no page errors; 320 / 375 / 390 px fit without sideways scroll; the page scrolls: pills tuck away, the bar shrinks, the feet of the back figure clear the bar.
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const root = path.resolve(arg('--root') || path.join(__dirname, '..')), shots = arg('--shots');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const at = (n, hh) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(hh, 0, 0, 0); return d.toISOString(); };
const S = (k, w, r, o) => Array.from({ length: k }, () => ({ w, r, done: true, ...(o || {}) }));
// a realistic week: legs 2 days ago, push yesterday evening, curls this morning; tomorrow's plan = Push
function seed(sex, withHistory){
  const sessions = withHistory ? [
    { id: 's1', date: day(-9), start: at(-9, 18), end: at(-9, 19), name: 'Pull', mins: 60, vol: 5000, exercises: [{ exId: 'bb_row', sets: S(4, 70, 8) }, { exId: 'lat_pulldown', sets: S(3, 60, 10) }] },
    { id: 's2', date: day(-2), start: at(-2, 17), end: at(-2, 18), name: 'Legs', mins: 70, vol: 9000, exercises: [{ exId: 'squat', sets: S(5, 100, 5, { type: 'F' }) }, { exId: 'rdl', sets: S(3, 90, 8) }, { exId: 'leg_ext', sets: S(3, 50, 12) }] },
    { id: 's3', date: new Date(Date.now() - 31 * 36e5).toISOString().slice(0, 10), start: new Date(Date.now() - 31 * 36e5).toISOString(), end: new Date(Date.now() - 30 * 36e5).toISOString(), name: 'Push', mins: 65, vol: 7000, exercises: [{ exId: 'bench', sets: S(5, 80, 6, { rir: 1 }) }, { exId: 'ohp', sets: S(4, 45, 8) }, { exId: 'lateral_db', sets: S(4, 10, 15) }] },
    // hours ago, not clock times: the result must not depend on when the test runs (yesterday 18:00 was only ~10 h before a 04:00 run)
    { id: 's4', date: new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10), start: new Date(Date.now() - 3 * 36e5).toISOString(), end: new Date(Date.now() - 2 * 36e5).toISOString(), name: 'Arms', mins: 40, vol: 2000, exercises: [{ exId: 'bb_curl', sets: S(5, 30, 10, { type: 'F' }) }] },
  ] : [];
  const tpls = [{ id: 'tpush', name: 'Push Day', type: 'push', exercises: [{ exId: 'bench', sets: 4, reps: '6-8', rest: 150 }, { exId: 'ohp', sets: 3, reps: '8-10', rest: 120 }, { exId: 'rope_pushdown', sets: 3, reps: '12', rest: 60 }] }];
  const wd = new Date(day(1) + 'T12:00:00').getDay(), plan = { [wd]: { tpl: 'tpush', time: '18:00' } };
  return { 'ft.ui.v1': { setupDone: true, lang: 'en', wpAdv: true, lastBackup: new Date().toISOString(), theme: { mode: 'dark', preset: 'lime' } },   // wpAdv: the next-workout card shows only with the Advanced Week Planner
    'ft.profile.v1': { sex, name: 'Test' }, 'ft.gym.sessions': sessions, 'ft.gym.tpl': tpls, 'ft.gym.plan': plan,
    'ft.targets.v1': { goal: 'cut', bw: 80, gym: { k: 2300, p: 160, c: 230, f: 70 }, rest: { k: 2100, p: 160, c: 190, f: 70 } } };
}
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (o) => {
    const page = await browser.newPage({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.dpr || 2, colorScheme: o.theme || 'dark' });
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    const data = seed(o.sex || 'm', o.history !== false); if(o.theme) data['ft.ui.v1'].theme.mode = o.theme; if(o.adv) data['ft.ui.v1'].recAdv = true; if(o.lang) data['ft.ui.v1'].lang = o.lang;
    await page.evaluate(d => { localStorage.clear(); Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }, data);
    await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(400);   // the app starts on its home page
    await page.evaluate(h => { if(typeof SLP_FROM !== 'undefined') SLP_FROM = 0; location.hash = h; }, o.hash || 'gym-rec'); await page.waitForTimeout(700);
    return page;
  };
  const state = page => page.evaluate(() => { const r = RecoveryPlus.compute(), not = RecoveryCore.GROUPS10.filter(g => ['recovering', 'needs_rest'].includes(r.tr.groups[g].state));
    const heads = [...document.querySelectorAll('#recFig svg path[data-h]')].map(p => p.dataset.h), pg = $('pgGym');
    return { not, heads: [...new Set(heads)], img: document.querySelectorAll('#gRecV img').length, cards: [...document.querySelectorAll('#gRecV .rxone>*')].map(e => e.className.split(' ')[0]),
      score: (document.querySelector('#gRecV .rscnt') || {}).textContent || '', wk: (document.querySelector('#gRecV .rxwk') || {}).innerText || '',
      fits: pg.scrollHeight <= pg.clientHeight + 1, overflow: document.documentElement.scrollWidth > innerWidth + 1, ses: localStorage.getItem('ft.gym.sessions'), plan: localStorage.getItem('ft.gym.plan') }; });
  const isOpen = (page, id) => page.evaluate(i => $(i).classList.contains('open'), id);
  if(arg('--picker')){   // only the exercise picker's map (for a pixel compare against main)
    const p = await open({ hash: 'gym', sex: arg('--picker') });
    await p.evaluate(() => { ui.pkMode = 'map'; openExPick(() => {}, {}); }); await p.waitForTimeout(600);
    await p.locator('#ovExPick .sheet').screenshot({ path: path.join(shots, `picker_${arg('--picker')}.png`) }); await p.close(); srv.close(); await browser.close(); return;
  }
  // 1. male, with history, dark: rules
  let p = await open({ sex: 'm' }); let s = await state(p);
  ok(JSON.stringify(s.cards) === '["rxins","rxslp","rxwk","rxbody2"]', `order: Recovery Insights, the sleep question, Workout Readiness, the body (${s.cards.join(', ')})`);
  { const g = await p.evaluate(() => { const b = [...document.querySelectorAll('#recFig svg')].map(x => x.getBoundingClientRect()), m = document.querySelector('#recFig path[data-h="biceps"]').getBoundingClientRect();
      return { n: b.length, h: b.map(x => Math.round(x.height)), side: b.length === 2 && b[1].left >= b[0].right && Math.abs(b[1].top - b[0].top) < 2, w: b.length === 2 ? Math.round(b[1].right - b[0].left) : 0, bw: Math.round(m.width) }; });
    ok(!s.fits && g.n === 2 && g.side && g.w >= 340 && g.h.every(h => h >= 430), `the body is big: front and back side by side, ${g.w} px wide, ${g.h.join(' and ')} px tall (was 290); the page scrolls`); }
  // owner 22 Dec 2026: a press on a white line or a thin gap between muscles opens the nearest muscle (it used to do nothing on a third of the body)
  { await p.evaluate(() => document.querySelector('.rxbody2').scrollIntoView({ block: 'center' })); await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const fig = $('recFig'), D = 'path[data-h]', G = x => x && x.matches(D) && RecoveryCore.GROUP[x.dataset.h], b = fig.getBoundingClientRect(), o = { line: 0, dead: 0, wrong: 0, spot: null };
      for(let y = b.top + 40; y < b.bottom - 30; y += 7) for(let x = b.left + 2; x < b.right; x += 7){ const el = document.elementFromPoint(x, y); if(!fig.contains(el)) continue;
        const p = raPressAt(fig, D, { target: el, clientX: x, clientY: y }, G);
        if(G(el)){ if(p !== el) o.wrong++; continue; }
        const near = [[4, 0], [-4, 0], [0, 4], [0, -4]].map(([a, c]) => G(document.elementFromPoint(x + a, y + c))); if(!near.some(Boolean)) continue; o.line++; if(!p) o.dead++;
        if(near.every(g => g === 'quads')) o.spot = [x, y]; }
      const hd = fig.querySelector('svg').getBoundingClientRect(), hx = hd.left + hd.width / 2, hy = hd.top + 25; o.head = raPressAt(fig, D, { target: document.elementFromPoint(hx, hy), clientX: hx, clientY: hy }, G); return o; });
    ok(r.line > 100 && !r.dead && !r.wrong && !r.head, `no dead spots between muscles: ${r.line} presses on lines and gaps, ${r.dead} did nothing; ${r.wrong} moved off the muscle pressed; the face stays quiet`);
    ok(!!r.spot, 'found a white line on the thigh');
    if(r.spot){ await p.mouse.click(r.spot[0], r.spot[1]); await p.waitForTimeout(700); ok(await isOpen(p, 'ovRecMu') && await p.evaluate(() => REC_MU === 'quads'), 'a real press on a white line of the thigh opens Quads');
      await p.evaluate(() => close('ovRecMu')); await p.waitForTimeout(500); }
    await p.evaluate(() => { $('pgGym').scrollTop = 0; }); await p.waitForTimeout(500); }
  { const pg = p.locator('#pgGym'); await p.mouse.move(195, 600);
    for(let i = 0; i < 12; i++){ await p.mouse.wheel(0, 12); await p.waitForTimeout(30); } await p.waitForTimeout(600);
    const a = await p.evaluate(() => ({ tuck: $('pgGym').classList.contains('pctuck'), bar: $('rail').getBoundingClientRect().height, y: $('pgGym').scrollTop }));
    if(shots) await p.screenshot({ path: path.join(shots, 'rec_m_dark_390_scrolled.png') });
    const keep = await p.evaluate(() => { const y = $('pgGym').scrollTop; renderRecovery(); return Math.abs($('pgGym').scrollTop - y); });
    ok(keep < 2, 'the page keeps its place when it is drawn again');
    await p.waitForTimeout(800);
    const hit = await p.evaluate(() => { const at = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && e.matches('#recFig path[data-h="quads"]'); };   // a 24 px wide spot that is all thigh: a finger, not a pixel
      for(let y = 150; y < 700; y += 6) for(let x = 30; x < 360; x += 6) if([[0, 0], [-12, 0], [12, 0], [0, -12], [0, 12]].every(([a, b]) => at(x + a, y + b))) return [x, y]; return null; });
    ok(!!hit, 'the thigh has a spot at least 24 px wide to press'); if(!hit) throw new Error('no thigh spot');
    await p.mouse.click(hit[0], hit[1]); await p.waitForTimeout(900);
    ok(await isOpen(p, 'ovRecMu') && await p.evaluate(() => REC_MU === 'quads'), 'scrolled down, a real press on the thigh opens the Quads window'); await p.click('#ovRecMu .pbk'); await p.waitForTimeout(600);
    for(let i = 0; i < 12; i++){ await p.mouse.wheel(0, 300); await p.waitForTimeout(40); } await p.waitForTimeout(700);
    const e = await p.evaluate(() => ({ gap: Math.round($('rail').getBoundingClientRect().top - document.querySelector('.rxbody2').getBoundingClientRect().bottom) }));
    if(shots) await p.screenshot({ path: path.join(shots, 'rec_m_dark_390_end.png') });
    await pg.evaluate(x => { x.scrollTop = 0; }); await p.waitForTimeout(700);
    const b = await p.evaluate(() => ({ tuck: $('pgGym').classList.contains('pctuck'), bar: $('rail').getBoundingClientRect().height }));
    ok(a.tuck && !b.tuck, 'scrolling down hides the tab pills, the top brings them back');
    ok(a.bar < b.bar - 4, `scrolling down shrinks the bottom bar (${Math.round(b.bar)} → ${Math.round(a.bar)} px)`);
    ok(e.gap >= 8 && e.gap <= 16, `at the end the body card stops ${e.gap} px above the bar`); }
  ok(s.img === 0 && s.heads.length >= 21, `body is live SVG regions (${s.heads.length} ids incl. skin/hair), no <img>`);
  ok(await p.locator('#gRecV .rxbody2 h3, #gRecV .rxbody2 .rxkey, #gRecV .rxcard, #gRecV .injal, #gRecV .recins').count() === 0, 'the body card has no title or key; no muscle cards, alerts or insight line on the page');
  { const sc = await p.evaluate(() => { const x = recScoreOf(); return { on: x.on, score: x.score, sl: x.P.sl, fd: x.P.fd, tl: x.P.tl, lens: REC_PART.map(k => REC_PMAX[k]).join() }; });
    ok(sc.sl.none && !sc.on.includes('sl'), 'no sleep in the app: the Sleep part is left out (not counted as 0)');
    ok(sc.on.join() === 'tl' && sc.tl.max === 40 && sc.lens === '40,35,25' && sc.score != null && String(sc.score) === s.score.trim(), `the score (${sc.score}) is worked out from the parts that are on (${sc.on.join(', ')}) and shown in the ring`); }
  ok(/Push Day/.test(s.wk) && /Most Rested/i.test(s.wk) && /%/.test(s.wk), 'Workout Readiness names the saved workout with its %: ' + s.wk.replace(/\s+/g, ' ').slice(0, 80));
  const before = { ses: s.ses, plan: s.plan };
  if(shots) await p.screenshot({ path: path.join(shots, 'rec_m_dark_390.png') });
  ok(await p.locator('#recAdvSw').count() === 0, 'no Advanced switch any more');
  // the score window
  await p.click('#gRecV [data-recwin="ins"]'); await p.waitForTimeout(800);
  const ins = await p.evaluate(() => ({ parts: [...document.querySelectorAll('#ovRecInsBd [data-rspart]')].map(e => e.dataset.rspart), say: ($('ovRecInsBd').querySelector('.rssay') || {}).textContent || '', bars: document.querySelectorAll('#ovRecInsBd .rsh').length }));
  ok((await isOpen(p, 'ovRecIns')) && ins.parts.join() === 'tl,sl,fd' && ins.say.length > 10 && ins.bars === 7, `Recovery Insights opens: Muscle Recovery, Sleep, Food, a sentence, 7 days (${ins.say.slice(0, 70)})`);
  ok(/^Still recovering: /.test(ins.say), 'the sentence names the muscles that still recover');
  if(shots) await p.screenshot({ path: path.join(shots, 'rec_m_dark_390_ins.png') });
  await p.click('#ovRecIns .pbk'); await p.waitForTimeout(500);
  // a muscle on the body opens its window: zoomed muscle, state, its parts, workouts that train it
  await p.evaluate(() => document.querySelector('#recFig path[data-h="biceps"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(900);
  const mu = await p.evaluate(() => ({ t: $('ovRecMuT').textContent, zoom: document.querySelectorAll('#ovRecMuBd .rszoom svg').length, heads: [...document.querySelectorAll('#ovRecMuBd .rshr>span:first-child')].map(x => x.textContent),
    chip: ($('ovRecMuBd').querySelector('.rschip') || {}).textContent || '', sure: document.querySelectorAll('#ovRecMuBd .rtsure').length, sel: document.querySelectorAll('#recFig .rxsel path').length, wk: document.querySelectorAll('#ovRecMuBd [data-recwkgo]').length }));
  ok((await isOpen(p, 'ovRecMu')) && /Arms/i.test(mu.t) && mu.zoom === 1 && mu.heads.length === 3 && /Needs Rest|Recovering/.test(mu.chip) && mu.sure === 1 && mu.sel > 0, `a tap on the biceps opens the Arms window (${mu.chip}; ${mu.heads.join(', ')}), the muscle breathes on the body`);
  ok(mu.wk >= 1, 'the muscle window lists the saved workouts that train it');
  { const m = await p.evaluate(() => { const c = document.querySelector('#ovRecMuBd .rszoom'), v = c.querySelector('svg'), st = [...document.querySelectorAll('#ovRecMuBd .rsstats div')];
      return { mask: getComputedStyle(v).maskImage, fill: v.clientWidth >= c.clientWidth - 1 && v.clientHeight >= c.clientHeight - 1, t: st.map(d => d.children[0].textContent), above: st.every(d => d.children[0].getBoundingClientRect().bottom <= d.children[1].getBoundingClientRect().top),
        tall: ['ovRecIns', 'ovRecWk', 'ovRecMu'].every(i => $(i).querySelector('.sheet').classList.contains('pt')) }; });
    ok(m.mask === 'none' && m.fill, 'the muscle picture fills its card edge to edge, no vignette');
    ok(m.t.join() === 'Hard Sets,Last Trained,Recovered' && m.above, 'Hard Sets, Last Trained, Recovered: titles above their boxes');
    ok(m.tall, 'the three RECOVERY+ windows use the tall size'); }
  if(shots) await p.screenshot({ path: path.join(shots, 'rec_m_dark_390_muscle.png') });
  { const g0 = await p.evaluate(() => { const b = document.querySelector('#ovRecMuBd [data-recswap]'); return b ? b.dataset.recswap : null; });
    if(g0){ await p.click(`#ovRecMuBd [data-recswap="${g0}"]`); await p.waitForTimeout(800);
      ok(await p.evaluate(g => REC_MU === g && $('ovRecMuT').textContent === recTC(ML(g)) && $('ovRecMu').classList.contains('open'), g0), `Also Keep An Eye On swaps to ${g0} in the same window`); } }
  // Workouts That Train It → Workout Readiness slides inside the muscle window; a muscle row there slides the muscle back in; Start follows the open row
  await p.evaluate(() => { REC_MU = 'arms'; recWinFill('ovRecMu', true); }); await p.click('#ovRecMuBd [data-recwkgo]'); await p.waitForTimeout(900);
  ok(await p.evaluate(() => $('ovRecWk').classList.contains('open') && $('ovRecWk')._deep === $('ovRecMu') && REC_WK === 'tpush' && !!document.querySelector('#ovRecWkBd .rswr.open') && /Start Push Day/.test($('ovRecWkFt').innerText)),
    'Workouts That Train It opens Workout Readiness inside the same window, that workout open, Start Push Day');
  const rows = await p.evaluate(() => [...document.querySelectorAll('#ovRecWkBd .rswm')].length);
  ok(rows >= 3, `the open workout lists its muscles with bars (${rows})`);
  await p.click('#ovRecWk .pbk'); await p.waitForTimeout(700); await p.click('#ovRecMu .pbk'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => !$('ovRecMu').classList.contains('open') && !$('ovRecWk').classList.contains('open') && REC_SEL === null && !document.querySelector('#recFig .rxsel path')), 'Back closes both; the muscle stops breathing on the body');
  await p.click('#gRecV [data-recwin="wk"]'); await p.waitForTimeout(800);
  ok(await isOpen(p, 'ovRecWk'), 'the Workout Readiness card opens its window');
  if(shots) await p.screenshot({ path: path.join(shots, 'rec_m_dark_390_wk.png') });
  // Engines 1.0 fix 4: the Light Week switch: one tap, 7 days, fewer sets and lighter weights in the next workout, nothing in the saved workouts changed
  { await p.click('#ovRecWkBd [data-lightwk]'); await p.waitForTimeout(400);
    let l = await p.evaluate(() => ({ wk: lightWk(), saved: JSON.parse(localStorage.getItem('ft.profile.v1')).lightWk === todayKey(), on: document.querySelector('#ovRecWkBd [data-lightwk]').classList.contains('on'), tx: document.querySelector('#ovRecWkBd .rxlw').innerText, tag: /Light Week/i.test(document.querySelector('#gRecV .rxwk').innerText) }));
    ok(l.wk && l.wk.day === 1 && l.saved && l.on && /Day 1 of 7/.test(l.tx) && l.tag, 'Light Week: one tap turns it on (Day 1 of 7) and the page says so');
    if(shots) await p.screenshot({ path: path.join(shots, 'rec_m_dark_390_lightweek.png') });
    l = await p.evaluate(() => { const was = suggestFor('bench', '6-8').act, before = JSON.stringify(sessions); startSession(tpls[0]); const x = active.exercises, d = setDrafts(x[0], suggestFor('bench', x[0].reps)); const o = { light: active.light, sets: x.map(e => e.sets.length).join(), w: d.map(z => z.ph.w + 'x' + z.ph.r).join(), xd: d.every(z => !Object.keys(z.xd).length), was, tip: (exTip(x[1]) || {}).text, same: JSON.stringify(sessions) === before };
      active = null; saveG('act'); document.querySelectorAll('#ovSession').forEach(e => e.classList.remove('open')); renderAll(); return o; });
    ok(l.light === true && l.sets === '2,2,2' && /^72\.5x6/.test(l.w) && l.xd && /Light Week/.test(l.tip || '') && l.same, 'Light Week: Push Day starts with 2 sets instead of 4 / 3 / 3 and 72.5 kg instead of 80 ' + JSON.stringify(l));
    await p.evaluate(() => { location.hash = 'gym-rec'; }); await p.waitForTimeout(500); if(!(await isOpen(p, 'ovRecWk'))){ await p.click('#gRecV [data-recwin="wk"]'); await p.waitForTimeout(700); }
    await p.click('#ovRecWkBd [data-lightwk]'); await p.waitForTimeout(400); ok(await p.evaluate(() => !lightWk() && !('lightWk' in JSON.parse(localStorage.getItem('ft.profile.v1')))), 'Light Week: a second tap turns it off again'); }
  await p.click('#ovRecWk .pbk'); await p.waitForTimeout(600);
  // Engines 1.0 fix 19: how long did you sleep: one tap on the page, saved, in the score (hours only, no bedtime made up), Undo; asks again only until answered, and stops by itself
  { const st = () => p.evaluate(() => { const s = recScoreOf().P.sl; return { row: !!document.querySelector('#gRecV .rxslp'), saved: (JSON.parse(localStorage.getItem('ft.sleep.v1') || '{}'))[todayKey()], pts: s.pts, max: s.max, only: s.only, none: !!s.none, tx: ($('gRecV').querySelector('.rslegs') || {}).innerText || '' }; });
    let s = await st(); ok(s.row && s.none && s.saved == null, 'sleep: the question is on the page, nothing assumed');
    if(shots) await p.screenshot({ path: path.join(shots, 'rec_m_dark_390_sleep.png') });
    const box = await p.evaluate(() => [...document.querySelectorAll('#gRecV .rxslc button')].map(b => { const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), cut: b.scrollWidth > b.clientWidth + 1 }; })); ok(box.length === 5 && box.every(b => b.h === 44 && b.w >= 44 && !b.cut), 'sleep: five taps, each at least 44 × 44, no cut words ' + JSON.stringify(box[0]));
    await p.click('#gRecV [data-slp="5.5"]'); await p.waitForTimeout(400); s = await st(); ok(!s.row && s.saved === 5.5 && s.only && s.max === 35 && s.pts === 18 && /Sleep:\s*18\/35/.test(s.tx), 'sleep: one tap (5–6 h) is saved, the question goes away, 18 of 35 points ' + JSON.stringify(s));
    ok(await p.evaluate(() => { const r = athleteSleepRecords()[0], sn = RecoveryPlus.snapshot().support.sleep; return r.hoursOnly && sn && sn.status === 'possible_concern' && sn.confidence === 'low'; }), 'sleep: RECOVERY+ and the coaches read it (one short night, low confidence)');
    await p.click('#gRecV [data-recwin="ins"]'); await p.waitForTimeout(800); const w = await p.evaluate(() => { const c = document.querySelector('#ovRecInsBd [data-rspart="sl"]'); return { on: (c.querySelector('.rxslc .on') || {}).textContent, lines: c.querySelectorAll('.rsline').length, bed: /Bedtime/.test(c.innerText), n: document.querySelectorAll('#ovRecInsBd .rshist .rsh').length }; });
    ok(/5–6 h/.test(w.on) && w.lines === 1 && !w.bed, 'sleep: Recovery Insights shows the choice and the hours, no made-up bedtime'); if(shots){ await p.evaluate(() => document.querySelector('#ovRecInsBd [data-rspart="sl"]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: path.join(shots, 'rec_m_dark_390_sleepins.png') }); }
    await p.click('#ovRecInsBd [data-slp="7.5"]'); await p.waitForTimeout(400); s = await st(); ok(s.saved === 7.5 && s.pts === 35, 'sleep: changed in the window (7–8 h): 35 of 35');
    await p.click('#ovRecInsBd [data-slp="7.5"]'); await p.waitForTimeout(400); s = await st(); ok(s.saved == null && s.none && s.row, 'sleep: the same tap again takes it back'); await p.click('#ovRecIns .pbk'); await p.waitForTimeout(600);
    const away = await p.evaluate(() => { const was = sessions.map(x => [x.start, x.end, x.date]), back = v => v && new Date(+new Date(v) - 42 * 864e5).toISOString();
      sessions.forEach(x => { x.start = back(x.start); x.end = back(x.end); x.date = addDays(x.date, -42); }); RecoveryPlus.invalidate(); renderRecovery(); const v = document.querySelector('#gRecV').innerText.replace(/\s+/g, ' '), sc = recScoreOf(), say = recScoreSay(sc);
      sessions.forEach((x, i) => { [x.start, x.end, x.date] = was[i]; }); RecoveryPlus.invalidate(); renderRecovery(); return { v: v.slice(0, 160), say, tl: sc.P.tl.pts }; });
    ok(away.tl === 40 && /Muscle Recovery: 40\/40/.test(away.v) && /ease back in/.test(away.say), `six weeks without training: Muscle Recovery is 40/40 (never "Off", that word means switched off) and the advice is to ease back in (${JSON.stringify(away)})`);
    ok(await p.evaluate(() => { ui.slpAsk = { n: 4, d: addDays(todayKey(), -1) }; renderRecovery(); const gone = !document.querySelector('#gRecV .rxslp'); delete ui.slpAsk; saveUI(); SLP_FROM = 24; renderRecovery(); const early = !document.querySelector('#gRecV .rxslp'); SLP_FROM = 0; renderRecovery(); return gone && early; }), 'sleep: not asked before 4 in the morning; left alone on 4 days, the page stops asking (it stays in Recovery Insights)'); }
  await p.click('#gRecHelp'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => $('ovRecHelp').classList.contains('open') && document.querySelectorAll('#recHelpBd .radc').length === 5 && document.querySelectorAll('#recHelpBd [data-recopt]').length === 2), '"?" opens the Recovery+ help window with 5 reasons and the food / sleep switches');
  await p.click('#recHelpBd [data-recopt="recNoSleep"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => settings.recNoSleep === true && /switched off/.test($('recHelpBd').innerText) && recScoreOf().P.sl.off), 'Use Sleep Data off: saved, shown as not used, the score leaves sleep out');
  await p.click('#recHelpBd [data-recopt="recNoSleep"]'); await p.waitForTimeout(300);
  await p.click('#recHelpBd [data-recopt="recNoFood"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => recScoreOf().P.fd.off && /Food:\s*Off/.test($('gRecV').innerText)), 'Use Food Data off: the score card shows Food as Off');
  await p.click('#recHelpBd [data-recopt="recNoFood"]'); await p.waitForTimeout(300);
  if(shots) await p.screenshot({ path: path.join(shots, 'rec_m_dark_390_help.png') });
  const s2 = await state(p);
  // Engines 1.0 (owner 21 Dec 2026): the sentence names what really cost the points; the food part reads 3 days; a long break is never "train hard"
  { const say = await p.evaluate(() => { const out = {}, K = JSON.stringify([sessions, dayLog, weights, profile]), D = i => addDays(todayKey(), -i), put = (d, k, p) => { dayLog[d] = [0, 1, 2].map(i => ({ id: d + i, n: 'x', kcal: k / 3, p: p / 3, c: 0, f: 0, t: ['08:00', '13:00', '20:00'][i] })); }, clr = () => { RecoveryPlus.invalidate(); AthleteState._clear(); };
      const keep = sessions, one = (n, id) => ({ id: 'z' + n + id, date: D(n), start: new Date(Date.now() - n * 864e5 - 36e5).toISOString(), end: new Date(Date.now() - n * 864e5).toISOString(), mins: 60, vol: 1, prs: [], exercises: [{ exId: id, sets: [1, 2, 3, 4].map(() => ({ w: 60, r: 10, done: true })) }] });
      const old = [20, 24, 28, 31].map(n => one(n, 'bench')), ate = (l) => { l.forEach(([k, pr], i) => put(D(i + 1), k, pr)); clr(); const s = recScoreOf(); return { say: recScoreSay(s), f: s.P.fd, sc: s.score }; };
      sessions = [...old, one(6, 'bench')].sort((a, b) => a.start < b.start ? -1 : 1);
      out.over = ate([[3200, 170], [3100, 165], [3000, 160]]); out.prot = ate([[2150, 60], [2100, 70], [2100, 65]]); out.few = ate([[1300, 160], [1350, 160], [1300, 165]]); out.p130 = ate([[2100, 130], [2100, 130], [2100, 130]]);
      profile.lightWk = todayKey(); out.light = ate([[2100, 160], [2100, 160], [2100, 160]]); delete profile.lightWk;
      sessions = old; out.off = ate([[2100, 160], [2100, 160], [2100, 160]]);
      delete dayLog[D(1)]; clr(); out.two = recScoreOf().P.fd; delete dayLog[D(2)]; clr(); out.one = recScoreOf().P.fd;
      const o = JSON.parse(K); sessions = keep; Object.keys(dayLog).forEach(k => delete dayLog[k]); Object.assign(dayLog, o[1]); clr(); out.same = JSON.stringify([sessions, dayLog, weights, profile]) === K; return out; });
    ok(say.over.f.pts === 25 && /on track/.test(say.over.say), 'food: eating above the target with enough protein costs nothing and is not told to eat more protein: ' + say.over.say);
    ok(/g of protein a day, 128 g is enough/.test(say.prot.say) && say.prot.f.kp === 10, 'food: too little protein is named: ' + say.prot.say); ok(/kcal a day under your target/.test(say.few.say) && say.few.f.pp === 15, 'food: too few calories are named: ' + say.few.say);
    ok(say.p130.f.pp === 15, 'food: 1.6 g of protein per kg gives the full points (130 g at 80 kg, target 160)'); ok(/Light Week/.test(say.light.say) && !/train hard/.test(say.light.say), 'a Light Week never hears "train hard": ' + say.light.say);
    ok(/After 20 days off, ease back in/.test(say.off.say) && say.off.sc >= 95, 'a long break: rested, but ease back in: ' + say.off.say); ok(say.two.days === 2 && say.one.none && say.same, 'food: two full days of the last three are enough, one old day is not; nothing was changed'); }
  ok(s2.ses === before.ses && s2.plan === before.plan, 'opening RECOVERY+, its windows and its help window changed no workouts or plans');
  await p.close();
  // 2. female, light, 3 widths; Greek once
  for(const [w, th, sx, lang] of [[320, 'light', 'f'], [375, 'dark', 'f'], [390, 'light', 'm'], [390, 'dark', 'f', 'el']]){
    p = await open({ sex: sx, theme: th, w, lang }); s = await state(p);
    ok(!s.overflow, `${sx} ${th} ${w}px${lang ? ' ' + lang : ''}: no sideways scroll`);
    ok(s.cards.length === 4, `${sx} ${th} ${w}px: the three cards and the sleep question`);
    if(shots) await p.screenshot({ path: path.join(shots, `rec_${sx}_${th}_${w}${lang ? '_' + lang : ''}.png`), fullPage: true });
    await p.close(); }
  // a large phone has the least left to scroll: the pills must still tuck away and the bar shrink
  p = await open({ w: 430, h: 932 }); await p.mouse.move(215, 600); { const b0 = await p.evaluate(() => $('rail').getBoundingClientRect().height);
    for(let i = 0; i < 20; i++){ await p.mouse.wheel(0, 12); await p.waitForTimeout(30); } await p.waitForTimeout(600);
    const x = await p.evaluate(() => ({ tuck: $('pgGym').classList.contains('pctuck'), bar: $('rail').getBoundingClientRect().height, y: $('pgGym').scrollTop }));
    ok(x.tuck && x.bar < b0 - 4, `430 x 932: pills tuck away and the bar shrinks (scrolled ${Math.round(x.y)} px)`); } await p.close();
  // 3. no history: honest neutral state, body all unknown (graphite), no "All Muscles Ready"
  p = await open({ sex: 'm', history: false }); s = await state(p);
  const txt = await p.locator('#gRecV').innerText();
  ok(!/All Muscles Ready/.test(txt) && await p.locator('[data-recstart]').count() === 1 && await p.locator('#gRecV [data-recwin="wk"]').count() === 0, 'no history: no all-ready claim, one Start A Workout');
  await p.evaluate(() => document.querySelector('#recFig path[data-h="quads"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(500);
  ok(!(await isOpen(p, 'ovRecMu')), 'no history: a tap on the body opens nothing');
  const fills = await p.evaluate(() => [...new Set([...document.querySelectorAll('#recFig path[data-h]')].map(x => x.getAttribute('fill')))]);
  ok(fills.length === 2, 'no history: every region neutral (one gradient per figure)');
  if(shots) await p.screenshot({ path: path.join(shots, 'rec_m_dark_390_nohistory.png'), fullPage: true });
  await p.close();
  // 4. offline + no Athlete OS: still renders
  p = await open({ sex: 'f' }); await p.context().setOffline(true);
  const offline = await p.evaluate(() => { window.AthleteState = undefined; renderRecovery(); return document.querySelectorAll('#recFig svg').length; });
  ok(offline === 2, 'offline and without Athlete OS: RECOVERY+ renders');
  await p.close();
  // 5. Gym hub mini map uses the new figure
  p = await open({ sex: 'f', hash: 'gym' }); const mini = await p.evaluate(() => !!document.querySelector('#ghRec svg.ra-svg'));
  ok(mini, 'Gym hub recovery mini map uses the RECOVERY+ figure'); await p.close();
  // one snapshot for everyone: the Recovery page, Athlete OS and Gym Coach read the same RECOVERY+ version; a finished workout changes it for all three
  { const q = await open({ sex: 'm' });
    const look = () => q.evaluate(() => { const s = RecoveryPlus.snapshot(), st = AthleteState.get('recovery'), pk = AthleteContext.build(Supervisor.spec('gym'), {}).text;   // item 19: the Gym Coach reads recovery from the one shared sheet
      return { id: s.snapshotId, ver: s.version, until: s.validUntil, at: s.at, st: st.snapshotId, coach: (pk.match(/RECOVERY\+ (r1-[a-z0-9]+)/) || [])[1] || null, chest: s.groups.chest.state, wk: ($('gRecV').querySelector('.rxwk .rxpc') || {}).textContent || '' }; });
    const a = await look();
    ok(a.ver === 'recovery.v1' && a.id && a.st === a.id && a.coach === a.id && a.until > a.at && a.until - a.at <= 10 * 6e4 + 1, `one snapshot (${a.id}): Recovery page, Athlete OS and the Gym Coach packet read the same version; valid for ${Math.round((a.until - a.at) / 6e4)} min`);
    // a finished chest workout, saved the normal way
    await q.evaluate(() => { const now = Date.now(); sessions.push({ id: 'sx', date: todayKey(), start: new Date(now - 50 * 6e4).toISOString(), end: new Date(now - 5 * 6e4).toISOString(), name: 'Chest', mins: 45, vol: 4000,
      exercises: [{ exId: 'bench', sets: Array.from({ length: 6 }, () => ({ w: '80', r: '6', done: true, rir: 1 })) }, { exId: 'incline_db', sets: Array.from({ length: 4 }, () => ({ w: '30', r: '10', done: true })) }] }); saveG('ses'); renderRecovery(); });
    await q.waitForTimeout(300); const b = await look();
    ok(b.id !== a.id && b.st === b.id && b.coach === b.id && b.chest === 'recovering' && b.wk !== a.wk, `after a finished chest workout: new snapshot ${b.id}; Push Day readiness drops (${a.wk} → ${b.wk}), Athlete OS and Gym Coach have ${b.coach}`);
    // time alone: Athlete OS keeps the slice only until validUntil
    const exp = await q.evaluate(u => { AthleteState.get('recovery'); const s0 = AthleteState.stats().builds; AthleteState.get('recovery', u - 1000); const s1 = AthleteState.stats().builds; AthleteState.get('recovery', u + 1000); return [s1 - s0, AthleteState.stats().builds - s1]; }, b.until);
    ok(exp[0] === 0 && exp[1] === 1, 'Athlete OS reuses the recovery slice until validUntil, then reads RECOVERY+ again (time alone can change a muscle state)');
    await q.close(); }
  // item 7: days the app was not opened are rebuilt from the workouts (training only, overall unknown, marked rebuilt)
  { const q = await open({ sex: 'm' });
    const r = await q.evaluate(async () => { await Store.big.ready(); const D = 864e5, at = Date.now() - 3 * D, day = new Date(at).toLocaleDateString('en-CA');
      sessions.push({ id: 'sb', date: day, start: new Date(at - 60 * 6e4).toISOString(), end: new Date(at).toISOString(), name: 'Legs', mins: 60, vol: 9000,
        exercises: [{ exId: 'squat', sets: Array.from({ length: 6 }, () => ({ w: '100', r: '6', done: true, rir: 1 })) }] }); saveG('ses');
      Store.big.list('rechist:').forEach(k => Store.big.del(k)); await new Promise(f => setTimeout(f, 50));
      const n = AthleteRecHist.backfill(), dayOf = i => new Date(Date.now() - i * D).toLocaleDateString('en-CA'), rec = i => Store.big.get('rechist:' + dayOf(i));
      const real = AthleteRecHist.note(RecoveryPlus.snapshot()), again = AthleteRecHist.backfill();
      const first = sessions.map(x => x.date).sort()[0], pre = new Date(new Date(first + 'T12:00:00').getTime() - D).toLocaleDateString('en-CA');
      return { n, d3: rec(3), d2: rec(2), pre: Date.now() - Date.parse(pre) < 29 * D ? Store.big.get('rechist:' + pre) : null, today: real && real.day === dayOf(0) && !real.rebuilt, again, trend: AthleteRecHist.trend() }; });
    ok(r.n >= 3 && r.d3 && r.d3.rebuilt && r.d3.overall === 'unknown' && r.d2 && r.d2.rec.includes('quads') && !r.pre, `item 7: missed days after a workout are rebuilt (${r.n}; 2 days after legs: ${r.d2 && r.d2.rec.join(',')}); nothing before the first workout; overall left unknown`);
    ok(r.today && r.again === 0, 'item 7: today is the real reading; a second run fills nothing again');
    await q.close(); }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + [...new Set(errs)].join(' | ') : ''));
  srv.close(); await browser.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + e.message); process.exit(1); });
