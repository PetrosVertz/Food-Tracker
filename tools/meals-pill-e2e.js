// Owner 24 Dec 2026: Meals › Create a Meal is the floating pill (sinks into the bar on scroll), Check My Foods wears the Food Coach face,
// and full-height windows (Add Supplement) show the grab line and pull down to close.
// Run: node tools/meals-pill-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const url = `http://localhost:${srv.address().port}/`;
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  for(const lang of ['en', 'el']){
    const p = await browser.newPage({ viewport: { width: 375, height: 760 } }); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { window.__libAll = true; });   // Inventory and Shopping are hidden for now (config.js LIB_HIDDEN): on here, to keep them working
    const go = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(700); };
    const scroll = async y => { await p.evaluate(y => $('pgFoods').scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(800); };
    const st = () => p.evaluate(() => { const f = $('fab'), r = f.getBoundingClientRect(), n = document.querySelector('.rail').getBoundingClientRect(), c = [...document.querySelectorAll('#qmList .card')].pop();
      return { hid: f.classList.contains('hide'), txt: f.textContent.trim(), op: +getComputedStyle(f).opacity, over: r.bottom <= n.top + 1, sunk: document.body.classList.contains('pillsunk'), gap: c ? Math.round(n.top - c.getBoundingClientRect().bottom) : null }; });
    await p.goto(url);
    await p.evaluate(l => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, tourDone: true, lang: l, lastBackup: new Date().toISOString() })); localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); }, lang);
    await p.goto(url + '?r=1'); await p.waitForTimeout(900);
    await p.addStyleTag({ content: '#toast{display:none!important}' });   // the streak hint would cover the grab line
    await go('#mymeals');
    await p.evaluate(() => { for(let i = 0; i < 12; i++) meals.push({ id: 'm' + i, name: 'Meal ' + i, quick: true, kcal: 150, protein: 12, carbs: 18, fat: 4, cookedWeight: 400, rawWeight: 400, cookedEstimated: true, ingredients: [], cookedAt: new Date().toISOString() }); saveMeals(); renderAll(); });
    let s = await st(); const word = lang === 'el' ? 'Δημιούργησε Γεύμα' : 'Create a Meal';
    ok(!s.hid && s.txt === word && s.op === 1 && s.over, `${lang}: Meals shows the ${word} pill above the bar`);
    await scroll(200); s = await st(); ok(s.sunk && s.op === 0, `${lang}: scrolling down sinks the pill into the bar`);
    await scroll(99999); s = await st(); ok(s.sunk && s.gap >= 0 && s.gap < 40, `${lang}: at the end the last card rests just above the shrunk bar (${s.gap} px)`);
    await scroll(0); s = await st(); ok(!s.sunk && s.op === 1, `${lang}: back at the top the pill returns`);
    await scroll(200); await go('#supps'); await p.waitForFunction(() => +getComputedStyle($('fab')).opacity === 1, null, { timeout: 5000 }).catch(() => {}); s = await st(); ok(!s.sunk && s.op === 1 && s.txt !== word, `${lang}: another section starts with its own pill showing`);
    // owner: every page with a pill does the same (a tall filler makes each one scroll)
    for(const [h, sel] of [['#foods', '#fab,#fab2'], ['#supps', '#fab'], ['#fridge', '#fab,#fab2'], ['#groc', '#shopDock'], ['#today', '#fab'], ['#gym-lib', '#fab']]){
      await go(h);
      await p.evaluate(() => { document.querySelectorAll('.tfill').forEach(e => e.remove()); const f = document.createElement('div'); f.className = 'tfill'; f.style.cssText = 'height:1500px;flex:none'; navScroller().appendChild(f); });
      const to = y => p.evaluate(y => navScroller().scrollTo({ top: y, behavior: 'instant' }), y);
      const see = v => p.waitForFunction(([sel, v]) => [...document.querySelectorAll(sel)].every(e => !e.classList.contains('hide') && +getComputedStyle(e).opacity === v), [sel, v], { timeout: 4000 }).then(() => true, () => false);
      const a = await see(1);
      if(h === '#groc'){ await p.focus('#gIn'); await to(150); await p.waitForTimeout(300); ok(!(await st()).sunk, `${lang}: Shopping: the bar never sinks while typing in it`); await p.evaluate(() => $('gIn').blur()); }
      await to(300); const b = await see(0), k = (await st()).sunk; await p.waitForTimeout(550); await to(0); const c = await see(1);
      ok(a && b && k && c, `${lang}: ${h}: pills show, sink into the bar on scroll, return at the top (${[a, b, k, c]})`);
    }
    await p.evaluate(() => document.querySelectorAll('.tfill').forEach(e => e.remove()));
    await go('#mymeals'); await p.click('#fab'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => $('ovCook').classList.contains('open') && D.quick === true), `${lang}: the pill opens a new meal`);
    await p.evaluate(() => close('ovCook')); await p.waitForTimeout(500);
    await go('#foods');
    ok(await p.evaluate(() => { const b = $('checkFoodsBtn'), l = b.querySelector('[data-t]'), f = b.querySelector('.aiface .robot'); return !!f && l.textContent === t('chkBtn') && getComputedStyle(b, '::after').content === 'none' && f.getBoundingClientRect().left >= l.getBoundingClientRect().right; }), `${lang}: Check My Foods has the Food Coach face after its words, no AI pill`);
    ok(await p.evaluate(() => [...document.querySelectorAll('.sheet.pop.pf')].every(x => getComputedStyle(x, '::after').content !== 'none' && (x.parentNode.style.display = 'flex', getComputedStyle(x, '::after').display !== 'none') && (x.parentNode.style.display = '', true))), `${lang}: every full-height window has the grab line`);
    await p.evaluate(() => openSuppLib()); await p.waitForTimeout(800);
    const b = await p.evaluate(() => { const r = $('ovSuppLib').querySelector('.sheet').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 10 }; });
    await p.mouse.move(b.x, b.y); await p.mouse.down(); await p.mouse.move(b.x, b.y + 150, { steps: 6 }); await p.mouse.move(b.x, b.y + 420, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(700);
    ok(await p.evaluate(() => !$('ovSuppLib').classList.contains('open')), `${lang}: Add Supplement pulls down by the grab line and closes`);
    await p.close();
  }
  ok(!errs.length, 'no page errors ' + errs.join('|'));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
