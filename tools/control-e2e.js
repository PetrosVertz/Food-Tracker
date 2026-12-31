// The control room page (server/public/control) in its demo mode: every page on a phone and a computer, dark and light, and the buttons that matter.
// Then the same page with a password and a pretend server (the demo's data): what is sent, and that nothing typed gets lost.
// Run: node tools/control-e2e.js [chromium path]. No server and no key needed; the server's own side is tested in server/test/server-test.js.
const http = require('http'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const pw = require('playwright');
const root = path.join(__dirname, '..', 'server', 'public'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const CSP = fs.readFileSync(path.join(root, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/)[1];
let fails = 0; const ok = (name, good, got) => { if(good) console.log('ok    ' + name); else { fails++; console.log('FAIL  ' + name + (got === undefined ? '' : '  got ' + JSON.stringify(got).slice(0, 300))); } };

(async () => {
  const { api } = await import(pathToFileURL(path.join(root, 'control', 'demo.js'))), WORD = 'Το δωμάτιο ελέγχου μου 2026', sent = [];
  const pretend = async (q, r) => { let body = ''; for await (const c of q) body += c; const at = q.url.slice('/control/api'.length), say = (status, x) => { r.statusCode = status; r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(x)); };
    if(q.headers.authorization !== 'Bearer ' + encodeURIComponent(WORD)) return say(401, { error: { code: 'wrong_password' } });
    sent.push({ m: q.method, at, body: body && JSON.parse(body) }); try { say(200, await api(q.method, at, body && JSON.parse(body))); } catch(e){ say(400, { error: { code: 'bad_value' } }); } };
  const srv = http.createServer((q, r) => { let p = new URL(q.url, 'http://x').pathname; if(p.startsWith('/control/api/')) return pretend(q, r); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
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
    await pg.waitForSelector('.cal'); ok(t('nobody in the demo is past a limit'), (await api('GET', '/overview?days=30')).users.every(u => u.micros <= u.limits.month + 1000));
    await pg.fill('[name=label]', 'My sister Maria'); await button('Save').click(); await toast('Saved'); ok(t('your own name for somebody, and what they call themselves'), await text('#title') === 'My sister Maria' && /Calls themselves Maria K\./.test(await text('.phead'))); await pg.fill('[name=label]', ''); await button('Save').click(); await pg.locator('#title', { hasText: 'Maria K.' }).waitFor({ timeout: 4000 }).catch(() => {}); ok(t('… taken away again'), await text('#title') === 'Maria K.' && !/Calls themselves/.test(await text('.phead')));
    await pg.fill('[name=aiDay]', '7'); await button('Save').click(); ok(t('her own limit'), await pg.locator('.tiles', { hasText: 'of 7' }).waitFor({ timeout: 4000 }).then(() => true, () => false) && await toast('Saved') === true);
    await button('Give Extra This Month').click(); await pg.click('#ask >> text=$1'); await pg.click('#ask-yes'); ok(t('extra for this month'), await toast('Given') === true && /\$2\.50, with \$1\.00 extra/.test(await text('.tiles')), await text('.tiles'));
    await button('Delete Account').click(); const shut = await pg.isDisabled('#ask-yes'); await pg.fill('#ask-f input', 'DELETE'); await pg.click('#ask-yes'); await toast('The account is deleted'); await pg.waitForTimeout(100);
    ok(t('delete needs the typed word, then goes back to the list'), shut && await text('#title') === 'People' && await pg.locator('.people li').count() === 12);
    // Undo, the safety page, since the last visit
    await nav('activity'); await pg.waitForSelector('.events .small'); await pg.locator('.events li', { hasText: 'aiMonth' }).count(); const undo = pg.locator('.events li', { hasText: /^General: signups|^General: aiOn/ });
    await nav('overview'); await pg.locator('.switch', { hasText: 'New Accounts' }).click(); await toast('Saved'); await nav('activity'); await pg.waitForSelector('text=General: signups → false'); await undo.first().getByRole('button').click(); const said = await toast('Undone'); await nav('overview');
    ok(t('a change is taken back in Activity'), said === true && await pg.locator('.switch', { hasText: 'New Accounts' }).locator('input').isChecked(), said);
    await nav('activity'); await pg.waitForSelector('text=Somebody reported a comment'); await pg.getByRole('button', { name: /^Look:/ }).first().click(); await pg.locator('#ask[open]', { hasText: 'A Reported Comment' }).waitFor(); const words = await text('#ask'); await pg.click('#ask-yes'); ok(t('what was reported: looked at and removed'), /You lift like my grandma/.test(words) && await toast('Removed') === true, words); await nav('overview');
    ok(t('what happened since the last visit'), /Since Your Last Visit/i.test(await text('#view')) && /New people/i.test(await text('#view')));
    await nav('safety'); await pg.waitForSelector('text=Is Everything Locked?'); const openRules = await text('#view .badge'); await pg.locator('.switch', { hasText: 'The App Stays No Doctor' }).click(); await pg.waitForSelector('text=/The App Stays No Doctor[\\s\\S]*Done on/').catch(() => {}); const after = await text('#view .badge');
    ok(t('the list of rules keeps its ticks'), parseInt(after) === parseInt(openRules) - 1 && await pg.locator('.switch', { hasText: 'The App Stays No Doctor' }).locator('input').isChecked(), [openRules, after]);
    { await pg.waitForSelector('text=Let Them In Again'); await button('Let Them In Again').click(); await pg.click('#ask-yes'); ok(t('somebody who was shut out by mistake is let in again'), await toast('They can sign in again') === true && await button('Let Them In Again').waitFor({ state: 'detached', timeout: 4000 }).then(() => true, () => false)); }
    // settings do not get lost
    await nav('settings'); await pg.fill('[name=aiTotal]', '20'); ok(t('settings: the cost in plain words follows'), /can pay in a month is \$20\.00/.test(await text('#view')));
    await nav('ai'); ok(t('leaving without saving asks first'), await text('#ask-t') === 'Leave Without Saving?'); await pg.click('#ask-no'); await pg.waitForTimeout(100); ok(t('… and staying keeps what was typed'), await pg.inputValue('[name=aiTotal]') === '20');
    await button('Save').click(); await toast('Saved'); await nav('ai'); ok(t('the new budget is used'), /of \$20\.00/.test(await text('#view')));
    // find anything
    await pg.keyboard.press('Control+k'); await pg.fill('#fq', 'elen'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100); ok(t('find a person by keyboard'), await text('#title') === 'Eleni P.');
    await pg.goBack(); await pg.waitForTimeout(100); ok(t('the back button works'), await text('#title') === 'AI');
    await nav('server'); await button('Run a Check').click(); await pg.waitForSelector('text=Claude accepts it'); ok(t('run a check'), await pg.locator('#view .state.good', { hasText: 'Works' }).count() === 3);
    await nav('settings'); await pg.locator('.switch', { hasText: 'Tell Me on This Device' }).click(); ok(t('messages to this device can be switched on'), await toast('This device gets messages now') === true && await pg.locator('.switch', { hasText: 'Tell Me on This Device' }).locator('input').isChecked());
    await button('Stop').click(); ok(t('… and another device can be stopped'), await toast('That device gets no more messages') === true && await button('Stop').waitFor({ state: 'detached', timeout: 4000 }).then(() => true, () => false));
    await button(colorScheme === 'dark' ? 'Light' : 'Dark').click(); ok(t('the look can be switched'), await pg.evaluate(() => getComputedStyle(document.documentElement).colorScheme) !== colorScheme);
    ok(t('no errors'), !errs.length, errs); await cx.close();
  };
  // with a password and a server: two windows, one minute going by
  const real = async () => {
    const errs = [], cx = await b.newContext({ viewport: { width: 1100, height: 900 } }), pg = await cx.newPage(), t = n => 'with a server: ' + n; pg.on('pageerror', e => errs.push(e.message)); await pg.clock.install(); await cx.grantPermissions(['notifications'], { origin: new URL(url).origin });
    await pg.addInitScript(() => { let s = null; PushManager.prototype.getSubscription = async () => s; PushManager.prototype.subscribe = async o => { window.asked = o.applicationServerKey.length; return s = { toJSON: () => ({ endpoint: 'https://web.push.apple.com/x', keys: { p256dh: 'pp', auth: 'aa' } }), unsubscribe: async () => { s = null; return true; } }; }; });   // the browser maker's part: not reachable here
    const button = name => pg.locator('#view').getByRole('button', { name, exact: true }).first(), text = s => pg.locator(s).innerText(), changes = () => sent.filter(x => x.m !== 'GET').map(x => x.body), looks = () => sent.filter(x => x.at.startsWith('/overview')).length, soon = () => pg.clock.runFor(300).then(() => new Promise(r => setTimeout(r, 150)));
    await pg.goto(url); await pg.fill('#key', 'Λάθος κωδικός, πολύ μεγάλος'); await pg.keyboard.press('Enter'); await pg.locator('#login-msg', { hasText: /\S/ }).waitFor(); ok(t('a wrong password with Greek letters is called wrong, not "no connection"'), await text('#login-msg') === 'That password is not right.', await text('#login-msg'));
    await pg.fill('#key', WORD); await pg.keyboard.press('Enter'); await pg.waitForSelector('#view .card'); ok(t('a password with Greek letters opens the door'), await pg.isVisible('#room'));
    const n0 = looks(); await pg.clock.runFor(61000); await soon(); ok(t('the page refreshes every minute'), looks() > n0, [n0, looks()]);
    { const calm = async () => { let n = -1; while(n !== looks()){ n = looks(); await soon(); await soon(); await soon(); } return n; };   // the pretend clock runs ahead of the real requests
      await pg.mouse.move(300, 300); await calm(); for(let i = 0; i < 11; i++) await pg.clock.runFor(60e3); const a = await calm(); await pg.clock.runFor(30 * 60e3); const c = await calm(); await pg.mouse.move(320, 310); await calm(); ok(t('nobody there for 10 minutes: it rests, and is fresh again at the first touch'), c === a && looks() === a + 1, [a, c, looks()]); }
    // a note about a person
    const who = (await api('GET', '/overview?days=30')).users.find(u => u.memo === 'My old phone'); await pg.click('#nav [data-page=people]'); await pg.fill('.bar input', 'My old phone');
    { let free; const held = new Promise(r => { free = r; }); await pg.route('**/control/api/users/' + who.id, async r => { await held; await r.continue(); }, { times: 1 }); await pg.click('.people button'); await pg.focus('[name=memo]'); free(); await pg.waitForSelector('.cal'); ok(t('the rest of a person\'s page comes late: the box somebody just tapped stays the same one'), await pg.evaluate(() => document.activeElement.name) === 'memo'); } await soon();
    await pg.fill('[name=memo]', 'My old phone, in the dra'); const n1 = looks(); await pg.clock.runFor(121000); await soon(); ok(t('typing a note is not interrupted by the refresh'), looks() === n1 && await pg.evaluate(() => document.activeElement.name) === 'memo'); await pg.keyboard.type('wer');
    await pg.click('#nav [data-page=people]'); ok(t('leaving with an unsaved note asks first'), await text('#ask-t') === 'Leave Without Saving?'); await pg.click('#ask-no'); await soon(); ok(t('… and staying keeps it'), await pg.inputValue('[name=memo]') === 'My old phone, in the drawer');
    await api('PATCH', '/users/' + who.id, { aiDay: 3 }); sent.length = 0; await button('Save').click(); await soon(); await soon(); let now = (await api('GET', '/overview?days=30')).users.find(u => u.id === who.id);
    ok(t('only the note is sent: a limit changed on the phone meanwhile stays'), JSON.stringify(changes()) === '[{"memo":"My old phone, in the drawer"}]' && now.own.aiDay === 3 && now.memo === 'My old phone, in the drawer', changes()); ok(t('… and shows up here'), await pg.inputValue('[name=aiDay]') === '3');
    // the general settings
    await pg.click('#nav [data-page=settings]'); await pg.fill('[name=aiTotal]', '12'); await api('PATCH', '/settings', { signups: false }); await pg.clock.runFor(3600e3); sent.length = 0; await button('Save').click(); await soon(); await soon(); const s = (await api('GET', '/overview?days=30')).settings;
    ok(t('only the new budget is sent: the door shut on the phone meanwhile stays shut'), JSON.stringify(changes()) === '[{"aiTotal":12000000}]' && s.signups === false && s.aiTotal === 12e6 && !(await pg.isChecked('[name=signups]')), changes());
    await pg.fill('[name=aiTotal]', '13'); await pg.fill('[name=aiTotal]', '12'); sent.length = 0; await button('Save').click(); await soon(); ok(t('nothing really changed: nothing is sent'), changes().length === 0 && !(await pg.isVisible('.savebar')), changes());
    // messages to this phone: asked for, shown, and a tap opens the right page
    ok(t('it can be put on the Home Screen'), await pg.evaluate(async () => { const m = await (await fetch('manifest.webmanifest')).json(), i = await Promise.all(m.icons.map(async x => (await createImageBitmap(await (await fetch(x.src)).blob())).width + 'x')); return m.display === 'standalone' && m.icons.every((x, k) => x.sizes.startsWith(i[k])); }));
    const sw = pg.locator('.switch', { hasText: 'Tell Me on This Device' }); sent.length = 0; await sw.click(); await pg.locator('#toast', { hasText: 'This device gets messages now' }).waitFor(); const b0 = changes()[0];
    ok(t('this device is put on the list, with what a message is locked with'), b0 && b0.endpoint === 'https://web.push.apple.com/x' && b0.p256dh === 'pp' && b0.auth === 'aa' && b0.name.length > 2 && await pg.evaluate(() => window.asked) === 3, b0);
    // this test browser shows no real messages, so what the page's helper (sw.js) asks for is written down instead
    const l = await cx.serviceWorkers()[0].evaluate(async () => { const got = []; self.registration.showNotification = async (title, o) => { got.push([title, o.body, o.tag, o.data.go]); }; self.dispatchEvent(new PushEvent('push', { data: JSON.stringify({ id: 'wait', title: 'Somebody Waits for Your OK', text: 'They have an account, but no AI yet.', go: 'people/waiting' }) })); self.dispatchEvent(new PushEvent('push', { data: 'odd' })); return got; });
    ok(t('a message is shown on the phone, an odd one too'), JSON.stringify(l) === '[["Somebody Waits for Your OK","They have an account, but no AI yet.","wait","people/waiting"],["Control Room","Something needs you.","control","overview"]]', l);
    const shut = await cx.serviceWorkers()[0].evaluate(async () => { let closed = 0; const e = new ExtendableEvent('notificationclick'); e.notification = { close() { closed++; }, data: { go: 'people/waiting' } }; self.dispatchEvent(e); return closed; }); await pg.locator('#title', { hasText: 'People' }).waitFor({ timeout: 5000 }).catch(() => {}); ok(t('… and a tap opens the people who wait'), shut === 1 && await text('#title') === 'People' && /Alex/.test(await text('.people')) && !/Maria/.test(await text('.people')), await text('#title'));
    sent.length = 0; await pg.click('#leave'); await pg.locator('#login').waitFor(); ok(t('signing out here also stops the messages'), sent.some(x => x.m === 'DELETE' && x.at === '/alerts/e1e2e3e4e5e6e7e8') && await pg.evaluate(() => localStorage.getItem('control.tell')) === null, sent.map(x => x.m + x.at));
    ok(t('no errors'), !errs.length, errs); await cx.close();
  };
  try { await Promise.all([run('computer', 1280, 900, 'dark'), run('phone', 360, 740, 'light'), real()]); } catch(e){ ok('the test ran to the end', false, String(e.message).slice(0, 400)); }
  await b.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
