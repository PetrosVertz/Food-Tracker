#!/usr/bin/env node
// Streak flame (owner note 10) in the real app (Playwright). Run: node tools/flame-e2e.js   (also run by check.js --boot)
// Colour + intensity by streak length (5 · 10 · 15 · 20 · 30 · 50 · 100, every 50 to 300, gold at 365 with neon fire inside that changes every 365),
// the number takes the flame's colour (readable in Dark and Light), the flame really moves, Reduce Motion keeps it still, the streak bubble
// does not redraw (restart) the flame when nothing changed, and the frame rate of the streak window at phone speed (printed, not judged).
const path = require('path'), fs = require('fs'), http = require('http');
const root = path.resolve(__dirname, '..');
let pass = 0, fails = 0;
const must = (c, m) => { if(c){ pass++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } };
function serve(){ const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  return new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); }); }
const ses = d => ({ id: 's' + d, date: d, start: d + 'T18:00:00.000Z', vol: 4000, prs: [], exercises: [{ exId: 'bench', sets: [{ w: 80, r: 5, done: true }] }] });
function seed(){ const plan = {}; [1, 2, 4, 6].forEach(d => { plan[d] = { tpl: 'gym' }; }); [3, 5, 0].forEach(d => { plan[d] = { tpl: 'rest' }; });
  return { 'ft.gym.plan': plan, 'ft.gym.sessions': [ses('2026-11-23'), ses('2026-11-25')], 'ft.gym.tpl': [], 'ft.profile.v1': { ach: { v: 1, got: {}, seen: 0 } } }; }
async function open(browser, port, o = {}){
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: o.dpr || 1, reducedMotion: o.still ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage(); await p.clock.setFixedTime(new Date('2026-11-26T12:00:00'));
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if(m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await p.evaluate(([o, sd]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 } }));
    for(const [k, v] of Object.entries(sd)) localStorage.setItem(k, JSON.stringify(v)); }, [o, seed()]);
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500);
  return p; }
// show a streak of n everywhere: the streak's own numbers are tested in streak-test / streak-e2e; here only the drawing
const fake = (p, n) => p.evaluate(n => { if(!window.__realView) window.__realView = Streak.view; Streak.view = () => Object.assign(window.__realView(), { total: n }); }, n);
const L = c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const shots = process.env.SHOTS || '/tmp';
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch(e) { console.log('skip: no Playwright'); process.exit(process.argv.includes('--strict') ? 1 : 0); }
  const srv = await serve(), port = srv.address().port, browser = await chromium.launch();
  try {
    let p = await open(browser, port);
    // 1. the ladder
    const t = await p.evaluate(() => [0, 1, 4, 5, 9, 10, 15, 20, 30, 50, 100, 150, 200, 250, 300, 364, 365, 730, 1095, 365 * 9].map(n => { const f = flameTier(n); return n + ':' + f.key + f.lv + (f.sig ? '/' + f.sig : '') + (f.year ? '/y' + f.year : '') + '|' + flameCls(n); }));
    must(t.join(' ') === ['0:out0|fl-out', '1:ember0|fl-ember', '4:ember0|fl-ember', '5:ember1|fl-ember', '9:ember1|fl-ember', '10:crimson1|fl-crimson', '15:crimson2|fl-crimson', '20:azure2|fl-azure',
      '30:azure3|fl-azure', '50:violet3|fl-violet', '100:emerald4|fl-emerald', '150:frost4/frost|fl-frost', '200:rose4/beat|fl-rose', '250:uv4/shift|fl-uv', '300:star4/glint|fl-star',
      '364:star4/glint|fl-star', '365:gold5/y1|fl-gold fl-n0', '730:gold5/y2|fl-gold fl-n1', '1095:gold5/y3|fl-gold fl-n2', '3285:gold5/y9|fl-gold fl-n0'].join(' '),
      'out at 0; colour at 10 · 20 · 50 · 100, then every 50 to 300; intensity at 5 · 15 · 30 · 100; gold at 365 with a new neon every year (cycles after 8): ' + t.join(' '));
    // 2. the streak window + bubble, dark and light, at four lengths
    for(const light of [false, true]){
      if(light){ await p.context().close(); p = await open(browser, port, { light: true }); }
      for(const n of [0, 3, 23, 120, 400]){
        await fake(p, n); await p.evaluate(() => { location.hash = '#gym'; }); await p.waitForTimeout(300);
        await p.evaluate(() => { drawStkBubs(); openStreak(); }); await p.waitForTimeout(500);
        const s = await p.evaluate(() => { const b = $('stkBody'), num = b.querySelector('.stkn'), fl = b.querySelector('.flame'), sheet = b.closest('.sheet');
          const layers = []; for(let e = num; e; e = e.parentElement){ const cs = getComputedStyle(e).backgroundColor, c = cs.match(/[\d.]+/g).map(Number); if(c.length === 3) c.push(1); if(/^color\(/.test(cs)) for(let i = 0; i < 3; i++) c[i] *= 255; if(c[3] > 0) layers.push(c); if(c[3] >= 1) break; }
          let mix = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number).slice(0, 3);   // the page colour under everything
          for(const c of layers.reverse()) mix = mix.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); const bg = 'rgb(' + mix.map(Math.round).join(',') + ')';
          const fi = getComputedStyle(fl).getPropertyValue('--fi').trim(), tmp = document.createElement('i'); tmp.style.color = fi; document.body.appendChild(tmp); const want = getComputedStyle(tmp).color; tmp.remove();
          const fill = getComputedStyle(fl.querySelector('.fl-fx .fl-o')).fill;
          const bub = document.querySelector('.stkbub b'), bfl = document.querySelector('.stkbub .flame');
          const one = document.createElement('div'); one.innerHTML = flameIcon(1, 76); const D = e => e.querySelector('.fl-o').getAttribute('d'), off = fl.querySelectorAll('.fl-fx path').length === 1 && D(fl) === D(one) && !!bub && getComputedStyle(bub).display === 'none';
          return { off, cls: fl.className, fg: getComputedStyle(num).color, want, bg, fill, anim: fl.querySelectorAll('animate').length, white: fl.querySelectorAll('.fl-hi,.fl-sh').length, gw: !!fl.querySelector('.fl-gw'), em: fl.querySelectorAll('.fl-em').length,
            ngw: !!fl.querySelector('.fl-ngw'), burst: b.querySelectorAll('.stkburst').length, move: fl.getAnimations({ subtree: true }).length, bubSame: !!(bub && bfl && bub.classList.contains('flnum') && getComputedStyle(bub).color === want),
            defs: document.querySelectorAll('#flDefs').length, h: Math.round(fl.getBoundingClientRect().height), sheetW: sheet ? sheet.getBoundingClientRect().width : 0 }; });
        const r = ratio(s.bg, s.fg), tag = `${light ? 'light' : 'dark'} ${n}`;
        must(s.fg === s.want, `${tag}: the number is the flame's colour (${s.fg})`);
        must(r >= 4.5, `${tag}: the number reads at ${r.toFixed(1)}:1 on its background (${s.bg})`);
        must(n ? /url\("?#flG-/.test(s.fill) : s.fill === 'none' && s.off, `${tag}: ${n ? 'flame painted with its gradient' : 'the empty outline of the streak 1 flame, no 0 beside the small one'} (${s.fill})`);
        if(!n) must(s.anim === 0 && !s.gw && !s.burst && !s.move && s.defs === 1, `${tag}: the fire is out: still, no glow, no sparks (${s.anim} / ${s.gw} / ${s.burst} / ${s.move})`);
        else must(s.anim >= 4 && !s.white && s.gw && s.defs === 1, `${tag}: moving layers, no white shine line on it, a glow behind, shared colours added once (${s.anim} / ${s.gw} / ${s.defs})`);
        must(s.em === (n >= 365 ? 6 : n >= 100 ? 5 : n >= 30 ? 4 : n >= 15 ? 2 : 0) && s.ngw === (n >= 365), `${tag}: embers ${s.em}, neon aura ${s.ngw}`);
        must(s.bubSame, `${tag}: the streak bubble's number takes the flame's colour too`);
        // the number is as tall as the flame and stands in line with it (owner 31 Dec 2026): small bubble + streak window, tops and bottoms within 5 % of the flame's size
        const al = await p.evaluate(() => { const still = document.createElement('style'); still.textContent = ':is(.stkbub,.stkbig),:is(.stkbub,.stkbig) *{animation:none!important}'; document.head.append(still); const res = [['#pgGym .stkbub', 28], ['#stkBody .stkbig', 76]].map(([q, fs]) => { const box = document.querySelector(q), b = box.querySelector('.flnum'), fl = box.querySelector('.flame'); if(getComputedStyle(b).display === 'none') return 0;
          const cs = getComputedStyle(b), c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontStyle} ${cs.fontWeight} 1000px ${cs.fontFamily}`; const dig = c.measureText('1').actualBoundingBoxAscent / 1000 * parseFloat(cs.fontSize);
          const z = document.createElement('span'); z.style.cssText = 'display:inline-block;width:0;height:0'; b.append(z); const base = z.getBoundingClientRect().bottom; z.remove();
          const r = fl.getBoundingClientRect();
          return Math.max(Math.abs(base - (r.bottom - fs * 2 / 80)), Math.abs(base - dig - (r.top + fs * 3 / 80))) / fs; }); still.remove(); return res; });
        must(al.every(x => x < .05), `${tag}: the number is exactly as tall as the flame (off by ${al.map(x => (x * 100).toFixed(1) + ' %').join(' / ')})`);
        must(s.h >= 44, `${tag}: the big flame in the streak window (${s.h} px tall)`);
        await p.screenshot({ path: path.join(shots, `flame-${light ? 'light' : 'dark'}-${n}.png`) });
        await p.evaluate(() => close('ovStreak')); await p.waitForTimeout(350);
      }
    }
    // 3. it moves: the outline changes shape over time
    await fake(p, 120); await p.evaluate(() => openStreak()); await p.waitForTimeout(400);
    const shape = () => p.evaluate(() => { const b = $('stkBody').querySelector('.fl-fx .fl-o').getBBox(); return [b.x, b.y, b.width, b.height].map(v => v.toFixed(2)).join(','); });
    const a = await shape(); await p.waitForTimeout(350); const b = await shape();
    must(a !== b, `the flame changes shape as it moves (${a} → ${b})`);
    const lk = await p.evaluate(() => ['.fl-lk', '.stkburst i'].map(q => $('stkBody').querySelectorAll(q).length).join('/'));
    must(lk === '3/8', 'licks of fire rise off the tips and sparks fly when the window opens (' + lk + ')');
    // 4. the bubble keeps the same flame when nothing changed (its animation does not restart)
    const kept = await p.evaluate(() => { const f = document.querySelector('.stkbub .flame'); if(!f) return 'no bubble'; drawStkBubs(); const g = document.querySelector('.stkbub .flame'); g.__mark = 1; drawStkBubs(); drawStkBubs(); if(g !== document.querySelector('.stkbub .flame')) return false; return document.querySelector('.stkbub .flame').__mark === 1; });
    must(kept === true, 'streak bubble: redrawing with the same streak keeps the same flame (' + kept + ')');
    const up = await p.evaluate(() => { const v = Streak.view, on = () => !!document.querySelector('.stkbub .stkbi.up'), a = on(); Streak.view = () => Object.assign(v(), { total: 121 }); drawStkBubs(); const b = on(); Streak.view = v; drawStkBubs(); return [a, b, on()].join(); });
    must(up === 'false,true,false', 'one workout more: the small flame flares once; not when the number goes down (' + up + ')');
    // the year fire: neon burning inside the gold, its own faster movement; and no flame ever blinks (no animation drops the light of a whole layer suddenly)
    const yr = await p.evaluate(() => { const box = document.createElement('div'); document.body.appendChild(box); const out = [1, 2, 3, 8].map(y => { box.innerHTML = flameIcon(365 * y, 76); const n = box.querySelector('.fl-ne'); return getComputedStyle(n).fill.replace(/"/g, '') + (box.querySelector('.fl-nb') ? '+' : ''); });
      const move = getComputedStyle(box.querySelector('.fl-fw')).animationName; box.innerHTML = flameIcon(300, 76); const other = getComputedStyle(box.querySelector('.fl-fw')).animationName;
      const blink = []; for(const n of [34, 120, 200, 250, 300, 400]){ box.innerHTML = flameIcon(n, 76); for(const a of box.getAnimations({ subtree: true })){ const el = a.effect.target, k = a.effect.getKeyframes(), d = a.effect.getTiming().duration;
        if(el.matches('.fl-lk,.fl-gl')) continue; for(let i = 1; i < k.length; i++) if(k[i].opacity != null && k[i - 1].opacity != null && Math.abs(k[i].opacity - k[i - 1].opacity) > .25 && (k[i].computedOffset - k[i - 1].computedOffset) * d < 150) blink.push(a.animationName); } }
      box.remove(); return { out: out.join(' '), move, other, blink: blink.join() }; });
    must(yr.out === 'url(#flN-0)+ url(#flN-1)+ url(#flN-2)+ url(#flN-7)+' && yr.move === 'flErupt' && yr.other !== yr.move, 'year flames: neon fire inside and between the gold, with their own eruption ' + JSON.stringify(yr));
    must(!yr.blink, 'no flame blinks (' + (yr.blink || 'all light changes are slow') + ')');
    // 5. frame rate of the open streak window at about phone speed (printed only: machines differ)
    const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const fps = await p.evaluate(() => new Promise(res => { const ts = []; const go = t => { ts.push(t); if(t - ts[0] < 3000) requestAnimationFrame(go); else { const d = ts.slice(1).map((x, i) => x - ts[i]); res({ fps: +(d.length / ((ts.at(-1) - ts[0]) / 1000)).toFixed(1), slow: d.filter(x => x > 25).length }); } }; requestAnimationFrame(go); }));
    console.log(`info  streak window at 4x slower CPU: ${fps.fps} frames/s, ${fps.slow} slow frames`);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    // 6. profile picture pill
    await p.evaluate(() => close('ovStreak')); await fake(p, 400); await p.evaluate(() => { location.hash = '#profile'; }); await p.waitForTimeout(800);
    const pill = await p.evaluate(() => { const b = document.querySelector('.pfstpill'); if(!b) return null; const n = b.querySelector('b'), f = b.querySelector('.flame');
      return { num: n.textContent, cls: n.className, mini: f.classList.contains('fl-mini'), neon: !!f.querySelector('.fl-ne'), fg: getComputedStyle(n).color, fi: getComputedStyle(f).getPropertyValue('--fi').trim() }; });
    must(pill && pill.num === '400' && /flnum/.test(pill.cls) && pill.mini && pill.neon, 'profile picture pill: small flame with the neon fire, number in the flame\'s colour ' + JSON.stringify(pill));
    const pb = await p.$('.pfavw'); if(pb) await pb.screenshot({ path: path.join(shots, 'flame-profile-400.png') });
    must(!p.errs.length, 'no page errors ' + p.errs.join(' | '));
    await p.context().close();
    // 7. Reduce Motion: a still flame (no moving layers), same colours
    p = await open(browser, port, { still: true }); await fake(p, 400); await p.evaluate(() => openStreak()); await p.waitForTimeout(400);
    const still = await p.evaluate(() => { const f = $('stkBody').querySelector('.flame'); return { anim: f.querySelectorAll('animate').length, paths: f.querySelectorAll('.fl-fx path').length }; });
    must(still.anim === 0 && still.paths >= 4, `Reduce Motion: the flame stands still (${still.anim} moving layers, ${still.paths} shapes drawn)`);
    must(!p.errs.length, 'no page errors (Reduce Motion) ' + p.errs.join(' | '));
    await p.context().close();
  } catch(e){ fails++; console.log('FAIL  ' + (e && e.stack || e)); }
  await browser.close(); srv.close();
  console.log(`\n${pass} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})();
