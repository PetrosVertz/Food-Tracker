#!/usr/bin/env node
// Refinement Patch 19 (#58) in the real app (Playwright): the workout (template) editor — compact symmetric cards, X top right, Form pill right,
// Sets/Rest as equal centred pills with centred labels, colour-coded muscle/equipment, the weights note once under the title, no Cancel (Back keeps
// the unsaved edits via draft memory), Delete is a 1 s hold like Discard. Short and long templates, 320 px phone, dark + light.
// Run: node tools/tpl-editor-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  for(const scheme of ['dark', 'light']){
    const page = await browser.newPage({ viewport: { width: 320, height: 640 }, colorScheme: scheme });
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    const past = [{ id: 's1', date: day(3), start: day(3) + 'T10:00:00.000Z', end: day(3) + 'T11:00:00.000Z', mins: 60, name: 'Push', type: 'push', tplId: 't1', prs: [], kcal: 200, vol: 100, exercises: [{ exId: 'bench', sets: [{ w: 60, r: 8, done: true }] }] }];
    await page.evaluate(([p, sc]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', theme: sc, lastBackup: new Date().toISOString() }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.sessions', JSON.stringify(p)); }, [past, scheme]);
    await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(1500);
    const hist0 = await page.evaluate(() => JSON.stringify(sessions));
    const ids = await page.evaluate(() => { const gy = EX().filter(x => !isCardio(x.id)).slice(0, 8).map(x => x.id), cd = EX().find(x => isCardio(x.id));
      tpls.push({ id: 't1', name: 'Short', type: 'push', exercises: [{ exId: gy[0], sets: 3, reps: '8', rest: 90 }] },
        { id: 't2', name: 'A Very Long Workout Name That Keeps Going And Going', type: 'full', exercises: gy.map(id => ({ exId: id, sets: 3, reps: '8', rest: 90 })).concat(cd ? [{ exId: cd.id, sets: 1, reps: '20', rest: 60 }] : []) });
      saveG('tpl'); renderAll(); return gy; });
    await page.evaluate(() => openTpl(tpls.find(x => x.id === 't2'))); await page.waitForTimeout(600);
    const g = await page.evaluate(() => { const r = e => e.getBoundingClientRect(), sh = r(document.querySelector('#ovTpl .sheet')), c = document.querySelector('#tpList .tpcard'), cr = r(c),
        x = r(c.querySelector('.tprm')), f = r(c.querySelector('.formb')), meta = c.querySelector('.exmeta'), st = [...c.querySelectorAll('.tps')], sr = st.map(r), lb = st.map(s => r(s.querySelector('small'))), pill = st.map(s => r(s.querySelector('.stepper'))),
        cs = getComputedStyle(c.querySelector('.stepper')), spans = [...meta.querySelectorAll('span')].map(s => getComputedStyle(s).color);
      return { shW: sh.width, cardCount: document.querySelectorAll('#tpList .tpcard').length, xTop: x.top - cr.top, xRight: cr.right - x.right, fRight: cr.right - f.right, fLeft: f.left,
        mid: [sr[0].width, sr[1].width], lbC: lb.map((l, i) => Math.abs((l.left + l.width / 2) - (pill[i].left + pill[i].width / 2))), radius: parseFloat(cs.borderTopLeftRadius), h: pill[0].height,
        symL: sr[0].left - cr.left, symR: cr.right - sr[1].right, spans, noteCount: document.querySelectorAll('#tpList .tpkg, #tpList [data-t="tpKgNote"]').length, topNote: getComputedStyle(document.getElementById('tpKgNote')).display,
        noteTop: r(document.getElementById('tpKgNote')).top, titleBot: r(document.getElementById('tpTitle')).bottom, nameTop: r(document.getElementById('tpName')).top,
        cancel: [...document.querySelectorAll('#ovTpl .actions button')].map(b => b.textContent.trim()), over: document.documentElement.scrollWidth > 321 }; });
    ok(g.cardCount >= 6, `[${scheme}] long template renders all its cards (${g.cardCount})`);
    ok(g.xTop <= 12 && g.xRight <= 14, `[${scheme}] X sits in the card's top-right corner`);
    ok(g.fRight <= 16, `[${scheme}] Form pill is on the right`);
    ok(Math.abs(g.mid[0] - g.mid[1]) <= 1 && Math.abs(g.symL - g.symR) <= 1, `[${scheme}] Sets and Rest columns are equal and the card is left/right symmetric (${g.mid} ${g.symL} ${g.symR})`);
    ok(g.lbC.every(d => d <= 1.5), `[${scheme}] Sets and Rest labels are centred over their pills`);
    ok(g.radius >= g.h / 2 - 1, `[${scheme}] steppers are pill-shaped`);
    ok(g.spans.length === 2 && g.spans[0] !== g.spans[1], `[${scheme}] muscle and equipment are colour coded`);
    ok(g.noteCount === 0 && g.topNote !== 'none' && g.noteTop >= g.titleBot, `[${scheme}] the weights note appears once, just under the title, not on cards`);
    ok(!g.cancel.some(t => /cancel/i.test(t)), `[${scheme}] no Cancel button (${g.cancel.join(' / ')})`);
    ok(!g.over, `[${scheme}] no sideways scroll at 320 px`);
    const ft = await page.evaluate(() => { $('tpDel').classList.remove('hide'); const d = $('tpDel').getBoundingClientRect(), v = $('tpSave').getBoundingClientRect(); return [d.width, v.width, d.height, v.height, d.top, v.top]; });
    ok(Math.abs(ft[0] - ft[1]) <= 1 && Math.abs(ft[2] - ft[3]) <= 1 && Math.abs(ft[4] - ft[5]) <= 1, `[${scheme}] Hold to Delete and Save are the same size, side by side (${ft.map(Math.round)})`);
    // unit labels: cardio shows Min, not Rest
    ok(await page.evaluate(() => { const c = [...document.querySelectorAll('#tpList .tpcard')].pop(); return !isCardio(TP.exercises[TP.exercises.length - 1].exId) || /min/i.test(c.querySelector('.tpsteps').innerText); }), `[${scheme}] cardio card keeps its Min label`);
    // steppers still edit
    await page.click('#tpList .tpcard:first-child [data-su]'); await page.click('#tpList .tpcard:first-child [data-rsu]');
    ok(await page.evaluate(() => TP.exercises[0].sets === 4 && TP.exercises[0].rest === 120), `[${scheme}] Sets and Rest steppers still change the values`);
    // X removes
    const n0 = await page.evaluate(() => TP.exercises.length); await page.click('#tpList .tpcard[data-i="' + (n0 - 1) + '"] [data-rm]');
    ok(await page.evaluate(n => TP.exercises.length === n - 1, n0), `[${scheme}] X removes the exercise`);
    // Back keeps unsaved edits (draft memory), nothing saved yet
    const saved = await page.evaluate(() => JSON.stringify(tpls.find(x => x.id === 't2')));
    await page.click('#ovTpl .tphead [data-close]'); await page.waitForTimeout(400);
    ok(await page.evaluate(() => !document.getElementById('ovTpl').classList.contains('open')), `[${scheme}] Back closes the editor`);
    ok(await page.evaluate(s => JSON.stringify(tpls.find(x => x.id === 't2')) === s, saved), `[${scheme}] Back saves nothing`);
    await page.evaluate(() => openTpl(tpls.find(x => x.id === 't2'))); await page.waitForTimeout(500);
    ok(await page.evaluate(n => TP.exercises.length === n - 1 && TP.exercises[0].sets === 4, n0), `[${scheme}] reopening brings the unsaved edits back (draft memory)`);
    // short template: compact
    await page.evaluate(() => { close('ovTpl'); openTpl(tpls.find(x => x.id === 't1')); }); await page.waitForTimeout(500);
    ok(await page.evaluate(() => { const s = document.querySelector('#ovTpl .sheet').getBoundingClientRect(); return s.height <= innerHeight; }), `[${scheme}] short template fits the screen`);
    // Delete: 1 s hold, early release does nothing
    const hold = async ms => { const b = await page.locator('#tpDel').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); await page.waitForTimeout(500); };
    ok(await page.evaluate(() => document.getElementById('tpDel').classList.contains('holdbtn')), `[${scheme}] Delete uses the shared hold button`);
    await hold(400); ok(await page.evaluate(() => tpls.some(x => x.id === 't1') && document.getElementById('ovTpl').classList.contains('open')), `[${scheme}] a quick press deletes nothing`);
    await hold(1300); ok(await page.evaluate(() => !tpls.some(x => x.id === 't1') && !document.getElementById('ovTpl').classList.contains('open')), `[${scheme}] holding 1 s deletes the template and closes`);
    ok(await page.evaluate(h => JSON.stringify(sessions) === h, hist0), `[${scheme}] past workouts untouched`);
    // new workout: no Delete, Save still works
    await page.evaluate(() => openTpl(null)); await page.waitForTimeout(400);
    ok(await page.evaluate(() => document.getElementById('tpDel').classList.contains('hide')), `[${scheme}] a new workout has no Delete`);
    await page.close();
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
