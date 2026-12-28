// The control room page (server/public/control) in its demo mode: every page on a phone and a computer, dark and light, and the buttons that matter.
// Run: node tools/control-e2e.js [chromium path]. No server and no key needed; the server's own side is tested in server/test/server-test.js.
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright');
const root = path.join(__dirname, '..', 'server', 'public'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const CSP = fs.readFileSync(path.join(root, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/)[1];
let fails = 0; const ok = (name, good, got) => { if(good) console.log('ok    ' + name); else { fails++; console.log('FAIL  ' + name + (got === undefined ? '' : '  got ' + JSON.stringify(got).slice(0, 300))); } };

(async () => {
  const srv = http.createServer((q, r) => { let p = new URL(q.url, 'http://x').pathname; if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if(!f.startsWith(root) || !fs.existsSync(f)){ r.statusCode = 404; return r.end('{}'); } r.setHeader('content-type', TYPE[path.extname(f)] || 'text/plain'); r.setHeader('content-security-policy', CSP); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/control/`;
  const b = await pw.chromium.launch(process.argv[2] && fs.existsSync(process.argv[2]) ? { executablePath: process.argv[2] } : {});
  const run = async (label, width, height, colorScheme) => {
    const errs = [], cx = await b.newContext({ viewport: { width, height }, colorScheme, acceptDownloads: true }), pg = await cx.newPage(), t = n => `${label}: ${n}`;
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if(m.type() === 'error') errs.push(m.text()); });
    const nav = id => pg.click(`#nav [data-page=${id}]`), text = s => pg.locator(s).innerText(), toast = async s => { try { await pg.locator('#toast.show').and(pg.getByText(s, { exact: true })).waitFor({ timeout: 4000 }); return true; } catch(e){ return text('#toast'); } };   // never waitForFunction: older Playwright versions run it as text, which the page's own security rules forbid
    const button = (name, within = '#view') => pg.locator(within).getByRole('button', { name, exact: true }).first();
    await pg.goto(url); ok(t('without a server or password: the door is shut'), await pg.isVisible('#login') && !(await pg.isVisible('#room')));
    await pg.goto(url + '?demo'); await pg.waitForSelector('#view .card');
    ok(t('the demo says that it is one'), await pg.isVisible('#demo'));
    for(const id of ['overview', 'people', 'ai', 'activity', 'server', 'safety', 'settings']){
      await nav(id); await pg.waitForTimeout(250);
      const x = await pg.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, cards: document.querySelectorAll('#view .card').length, odd: /undefined|NaN|\[object|null/.test(document.getElementById('view').innerText), loading: /Loading/.test(document.getElementById('view').innerText),
        small: [...document.querySelectorAll('#view button, #nav button')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 24).map(e => e.textContent).filter(s => s) }));
      ok(t(id + ' opens, fits and is filled in'), x.over <= 0 && x.cards > 0 && !x.odd && !x.loading, x);
    }
    // the list of things to do shrinks when they are done
    await nav('overview'); const n0 = +(await text('#nav em:not([hidden])')); await button('Allow the AI').click(); ok(t('a waiting person is let in with one tap'), await toast('Alex can use the AI') === true && +(await text('#nav em:not([hidden])')) === n0 - 1);
    await pg.locator('.switch', { hasText: 'Shared AI' }).click(); await pg.click('#ask >> text=8 Hours'); await pg.click('#ask-yes'); ok(t('pause the AI for 8 hours'), await toast('The AI is paused') === true && /The AI is paused/.test(await text('#view')));
    await button('End Pause').click(); ok(t('… and end the pause'), await toast('The AI is on') === true && !/The AI is paused/.test(await text('#view')));
    await button('90 Days').click(); await pg.waitForTimeout(300); ok(t('90 days'), /in 90 days/.test(await text('#view')));
    await pg.locator('.chart svg').first().focus(); await pg.keyboard.press('ArrowLeft'); ok(t('a chart tells its days by keyboard'), /Fast model \$/.test(await text('#tip')));
    // people
    await nav('people'); await pg.locator('.chips button', { hasText: 'At a Limit' }).click(); const lim = await pg.locator('.people li').count(); await pg.locator('.chips button', { hasText: 'All' }).click(); ok(t('people can be filtered'), lim > 0 && lim < await pg.locator('.people li').count(), lim);
    const [file] = await Promise.all([pg.waitForEvent('download'), button('Save as File').click()]); const csv = fs.readFileSync(await file.path(), 'utf8'); ok(t('people as a file'), csv.split('\n').length === 14 && /Maria K\./.test(csv), csv.slice(0, 200));
    await pg.fill('.bar input', 'sister'); await pg.click('.people button'); ok(t('a person is found by your note about them'), await text('#title') === 'Maria K.');
    await pg.waitForSelector('.cal'); await pg.fill('[name=aiDay]', '7'); await button('Save').click(); ok(t('her own limit'), await toast('Saved') === true && /of 7/.test(await text('.tiles')));
    await button('Give Extra This Month').click(); await pg.click('#ask >> text=$1'); await pg.click('#ask-yes'); ok(t('extra for this month'), await toast('Given') === true && /\$2\.50, with \$1\.00 extra/.test(await text('.tiles')), await text('.tiles'));
    await button('Delete Account').click(); const shut = await pg.isDisabled('#ask-yes'); await pg.fill('#ask-f input', 'DELETE'); await pg.click('#ask-yes'); await toast('The account is deleted'); await pg.waitForTimeout(100);
    ok(t('delete needs the typed word, then goes back to the list'), shut && await text('#title') === 'People' && await pg.locator('.people li').count() === 12);
    // Undo, the safety page, since the last visit
    await nav('activity'); await pg.waitForSelector('.events .small'); await pg.locator('.events li', { hasText: 'aiMonth' }).count(); const undo = pg.locator('.events li', { hasText: /^General: signups|^General: aiOn/ });
    await nav('overview'); await pg.locator('.switch', { hasText: 'New Accounts' }).click(); await toast('Saved'); await nav('activity'); await pg.waitForSelector('text=General: signups → false'); await undo.first().getByRole('button').click(); const said = await toast('Undone'); await nav('overview');
    ok(t('a change is taken back in Activity'), said === true && await pg.locator('.switch', { hasText: 'New Accounts' }).locator('input').isChecked(), said);
    ok(t('what happened since the last visit'), /Since Your Last Visit/i.test(await text('#view')) && /New people/i.test(await text('#view')));
    await nav('safety'); await pg.waitForSelector('text=Is Everything Locked?'); const openRules = await text('#view .badge'); await pg.locator('.switch', { hasText: 'The App Stays No Doctor' }).click(); await pg.waitForSelector('text=/The App Stays No Doctor[\\s\\S]*Done on/').catch(() => {}); const after = await text('#view .badge');
    ok(t('the list of rules keeps its ticks'), parseInt(after) === parseInt(openRules) - 1 && await pg.locator('.switch', { hasText: 'The App Stays No Doctor' }).locator('input').isChecked(), [openRules, after]);
    // settings do not get lost
    await nav('settings'); await pg.fill('[name=aiTotal]', '20'); ok(t('settings: the cost in plain words follows'), /can pay in a month is \$20\.00/.test(await text('#view')));
    await nav('ai'); ok(t('leaving without saving asks first'), await text('#ask-t') === 'Leave Without Saving?'); await pg.click('#ask-no'); await pg.waitForTimeout(100); ok(t('… and staying keeps what was typed'), await pg.inputValue('[name=aiTotal]') === '20');
    await button('Save').click(); await toast('Saved'); await nav('ai'); ok(t('the new budget is used'), /of \$20\.00/.test(await text('#view')));
    // find anything
    await pg.keyboard.press('Control+k'); await pg.fill('#fq', 'elen'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100); ok(t('find a person by keyboard'), await text('#title') === 'Eleni P.');
    await pg.goBack(); await pg.waitForTimeout(100); ok(t('the back button works'), await text('#title') === 'AI');
    await nav('server'); await button('Run a Check').click(); await pg.waitForSelector('text=Claude accepts it'); ok(t('run a check'), await pg.locator('#view .state.good', { hasText: 'Works' }).count() === 3);
    await nav('settings'); await button(colorScheme === 'dark' ? 'Light' : 'Dark').click(); ok(t('the look can be switched'), await pg.evaluate(() => getComputedStyle(document.documentElement).colorScheme) !== colorScheme);
    ok(t('no errors'), !errs.length, errs); await cx.close();
  };
  try { await Promise.all([run('computer', 1280, 900, 'dark'), run('phone', 360, 740, 'light')]); } catch(e){ ok('the test ran to the end', false, String(e.message).slice(0, 400)); }
  await b.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
