#!/usr/bin/env node
// Google sign-in and the shared AI in the real app, with a pretend Google and a pretend server (Playwright). Run: node tools/account-e2e.js [--shots DIR]
// Without SERVER_URL nothing of it exists; with it: sign in, agree, ask, limits in both languages, own key kept, message from the owner, sign out, delete.
const fs = require('fs'), path = require('path'), http = require('http');
const pw = require('playwright');
const root = path.join(__dirname, '..'), shots = (i => i > 0 ? process.argv[i + 1] : null)(process.argv.indexOf('--shots')); let fails = 0;
const ok = (name, good, got) => { if(good) console.log('ok    ' + name); else { fails++; console.log('FAIL  ' + name + (got === undefined ? '' : '  got ' + JSON.stringify(got).slice(0, 400))); } };
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' }, API = 'https://api.food.test', TOKEN = 'ab'.repeat(32);
const jwt = c => ['{"alg":"RS256"}', JSON.stringify(c), 'sig'].map(x => Buffer.from(x).toString('base64url')).join('.');

(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' });
    r.end(p === '/js/data/config.js' && !/nosrv/.test(q.headers.referer || '') ? fs.readFileSync(f, 'utf8').replace(/const SERVER_URL = '[^']*'/, `const SERVER_URL = '${API}'`) : fs.readFileSync(f)); });
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/`, b = await pw.chromium.launch();
  // one phone with its own pretend Google and server
  async function phone(o = {}){
    const cx = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, colorScheme: o.light ? 'light' : 'dark', reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await cx.newPage();
    const s = { calls: [], google: null, ai: null, me: { ready: true, on: true, waiting: false, today: 12, day: 50, month: .34 }, notice: null, answer: 'token', out: false }, errs = []; p.on('pageerror', e => errs.push(e.message));
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, content-type, x-app, x-job, x-api-key, anthropic-version', 'access-control-allow-methods': '*' }, json = (r, body, status = 200) => r.fulfill({ status, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    await cx.route(API + '/**', async r => { const q = r.request(), at = q.method() + ' ' + new URL(q.url()).pathname; if(s.dead) return r.abort(); if(q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      s.calls.push({ at, h: q.headers(), body: q.postData() && JSON.parse(q.postData()) }); const no = (st, code) => json(r, { error: { code } }, st);
      if(at === 'GET /v1/config') return json(r, { google: 'web-id', ai: true });
      if(at === 'POST /v1/auth/signin') return s.refuse ? no(403, s.refuse) : json(r, { token: TOKEN, expiresAt: Date.now() + 1e10, isNew: true, user: { id: 'u1', provider: 'google', name: 'Μαρία' } });
      if(s.out || q.headers()[at.startsWith('POST /ai') ? 'x-api-key' : 'authorization'] !== (at.startsWith('POST /ai') ? '' : 'Bearer ') + TOKEN) return no(401, 'signed_out');
      if(at === 'GET /v1/me') return json(r, { user: { id: 'u1', name: 'Μαρία' }, ai: s.me, notice: s.notice });
      if(at === 'POST /ai/v1/messages') return s.ai ? json(r, { type: 'error', error: { type: 'x', message: 'English server text', code: s.ai[1] } }, s.ai[0]) : json(r, { content: [{ type: 'text', text: '{"reply":"ok"}' }], stop_reason: 'end_turn', usage: { input_tokens: 5, output_tokens: 5 } });
      return json(r, { ok: true }); });
    await cx.route('https://accounts.google.com/**', r => { const q = new URL(r.request().url()).searchParams; s.google = Object.fromEntries(q);
      const a = s.answer === 'token' ? { state: q.get('state'), id_token: jwt({ nonce: q.get('nonce') }) } : s.answer === 'forged' ? { state: 'other', id_token: jwt({}) } : { state: q.get('state'), error: 'access_denied' };
      return r.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(q.get('redirect_uri') + '#' + new URLSearchParams(a))})</script>` }); });
    await cx.addInitScript(d => { if(location.protocol === 'about:' || localStorage.length) return; Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }, { 'ft.ui.v1': { setupDone: true, lang: o.lang || 'en', lastBackup: new Date().toISOString() }, 'ft.profile.v1': { sex: 'f', name: 'T' }, 'ft.settings.v1': { geminiKey: '', model: '', ...(o.settings || {}) }, 'ft.gym.sessions': [] });
    const go = async h => { await p.goto(url + (o.nosrv ? '?nosrv' : '') + (h || '')); await p.waitForFunction(() => typeof Acc !== 'undefined' && typeof pillsBoot !== 'undefined' && document.readyState === 'complete'); await p.waitForTimeout(300); };
    const page = async id => { await p.evaluate(() => openSettings()); await p.waitForTimeout(150); await p.click(`#sMain [data-sp="${id}"]`); await p.waitForTimeout(250); };
    const signIn = async () => { await page('ovSAcc'); const back = p.waitForEvent('framenavigated', { predicate: x => x.url().startsWith(url) && !x.url().startsWith(url + '#settings') }); await p.click('#accBody .gbtn'); await back; await p.waitForLoadState('load'); await p.waitForFunction(() => typeof Acc !== 'undefined' && (document.querySelector('#ovAiOk.open, #ovSAcc.open') || document.querySelector('#toast.show'))); await p.waitForTimeout(400); };
    const ask = () => p.evaluate(() => AIProvider.run({ prompt: 'hi', task: 'coach-gym', json: true }).then(r => ({ ok: r.json.reply }), e => ({ kind: e.kind, said: AI.friendly(e), msg: e.message })));
    return { p, s, errs, go, page, signIn, ask, cx, acc: () => p.evaluate(() => JSON.parse(localStorage.getItem('ft.account.v1') || '{}')), set: () => p.evaluate(() => JSON.parse(localStorage.getItem('ft.settings.v1'))), toast: () => p.evaluate(() => document.getElementById('toastMsg').textContent), shot: n => shots && p.screenshot({ path: path.join(shots, n + '.png') }) };
  }
  const parts = {
    async 'without a server'(){ const f = await phone({ nosrv: true }); await f.go(); await f.p.evaluate(() => openSettings()); await f.p.waitForTimeout(200);
      ok('no server: no Account, no Shared AI, no request', await f.p.evaluate(() => [...document.querySelectorAll('[data-server]')].every(e => e.offsetParent === null) && !Server.on() && !SHELL_SETS.some(x => x.k === 'stAcc')) && !f.s.calls.length && !f.errs.length, { calls: f.s.calls, errs: f.errs });
      await f.page('ovSAI'); ok('no server: Settings › AI is as it was (Claude first, key box, Save)', await f.p.isVisible('#sKey') && await f.p.isVisible('#saveSettings') && !(await f.p.isVisible('#sShared')) && await f.p.evaluate(() => AIProvider.active().id) === 'anthropic'); return f; },
    async 'the whole way'(){ const f = await phone(); await f.go();
      ok('no key and signed out: AI is greyed out, and the way in is not only a key', await f.p.evaluate(() => document.body.classList.contains('noai') && t('needKey') === S.needAny[0] && t('aiKeyGo') === 'Set Up'));
      await f.page('ovSAI'); ok('no key: Settings › AI offers the shared AI first', await f.p.isVisible('#sShared .gbtn') && !(await f.p.isVisible('#sKey'))); await f.shot('ai-signed-out');
      await f.page('ovSAcc'); await f.shot('account-signed-out'); await f.signIn();
      const g = f.s.google; ok('Google gets only what it needs', g.client_id === 'web-id' && g.redirect_uri === url && g.response_type === 'id_token' && g.scope === 'openid profile' && g.nonce.length === 32 && g.state.length === 32 && g.state !== g.nonce, g);
      const si = f.s.calls.find(c => c.at === 'POST /v1/auth/signin'); ok('the server gets the token and the one-time word', si.body.provider === 'google' && si.body.idToken.split('.').length === 3 && si.body.nonce === g.nonce && /^web\/\d/.test(si.h['x-app']), si);
      ok('Google\'s answer is gone from the address', !/token|state/.test(await f.p.evaluate(() => location.href)), await f.p.evaluate(() => location.href));
      let a = await f.acc(); ok('this phone remembers who, and the pending question is gone', a.token === TOKEN && a.name === 'Μαρία' && !a.pending && !a.aiOk, a);
      ok('nothing is used before saying yes', await f.p.isVisible('#ovAiOk.open') && await f.p.evaluate(() => !AI.hasKey() && document.querySelectorAll('#aiOkList li').length === 4)); await f.shot('consent');
      await f.p.click('#ovAiOk [data-acc=agree]'); await f.p.waitForTimeout(500); ok('agreed: the shared AI is in use', await f.p.evaluate(() => AIProvider.active().id === 'shared' && !document.body.classList.contains('noai')) && !!(await f.acc()).aiOk);
      ok('it answers', (await f.ask()).ok === 'ok'); const c = f.s.calls.filter(x => x.at === 'POST /ai/v1/messages').pop();
      ok('the request says which helper, uses the sign-in, and no browser key header', c.h['x-job'] === 'coach-gym' && c.h['x-api-key'] === TOKEN && !c.h['anthropic-dangerous-direct-browser-access'] && c.body.model === 'claude-haiku-5-5', c.h);
      ok('hard jobs use the stronger model', await f.p.evaluate(() => AIProvider.registry.shared.chain({ tier: 'advanced' }).then(x => x.join())) === 'claude-sonnet-5-5,claude-haiku-5-5');
      const n = f.s.calls.length; ok('a web look-up is refused on the phone', (await f.p.evaluate(() => AIProvider.run({ prompt: 'x', search: true }).catch(e => e.nosearch))) === true && f.s.calls.length === n);
      ok('the sign-in is never in a backup', !(await f.p.evaluate(() => JSON.stringify(Store.snapshot()))).includes(TOKEN));
      for(const [st, code, kind, text] of [[429, 'ai_day_limit', 'cap', /for today/], [429, 'ai_month_limit', 'cap', /this month/], [429, 'ai_total_limit', 'cap', /budget/], [403, 'ai_paused', 'cap', /paused/], [403, 'ai_waiting', 'auth', /has to allow/], [403, 'ai_not_allowed', 'auth', /off for your account/], [403, 'blocked', 'auth', /blocked/], [503, 'ai_key', 'auth', /not available/]]){
        f.s.ai = [st, code]; const m = f.s.calls.length, r = await f.ask(); ok('said in plain words, once: ' + code, r.kind === kind && text.test(r.said) && r.said === r.msg && f.s.calls.length === m + 1, r); }
      f.s.ai = null; ok('… and right after a limit it can answer again', (await f.ask()).ok === 'ok');
      await f.page('ovSAcc'); await f.p.waitForTimeout(300); ok('Account shows what is left', /12 of 50 requests today/.test(await f.p.innerText('#accBody')) && /34%/.test(await f.p.innerText('#accBody'))); await f.shot('account');
      await f.page('ovSAI'); ok('Settings › AI: in use, no key box', /Shared AI is in use/.test(await f.p.innerText('#sProvNote')) && !(await f.p.isVisible('#sKey')) && !(await f.p.isVisible('#saveSettings'))); await f.shot('ai-in-use');
      await f.p.click('#sWho [data-v=own]'); await f.p.waitForTimeout(200); ok('My Own Key shows the four providers and changes nothing yet', await f.p.isVisible('#sKey') && await f.p.isVisible('#saveSettings') && (await f.set()).provider === 'shared' && await f.p.locator('#sProv button:visible').count() === 4); await f.shot('ai-own');
      await f.p.click('#sWho [data-v=shared]'); await f.p.waitForTimeout(200); await f.p.evaluate(() => document.getElementById('exStart').click()); await f.p.waitForTimeout(150); ok('the coaches\' long test does not eat the shared AI', /only with your own AI key/.test(await f.p.textContent('#exOut')));
      // the owner's message
      f.s.notice = { en: 'Back at 20:00', el: 'Στις 20:00' }; await f.go(); await f.p.evaluate(() => Acc.update()); await f.p.waitForSelector('#ovNotice.open'); ok('the owner\'s message shows', await f.p.innerText('#noticeMsg') === 'Back at 20:00'); await f.shot('message');
      await f.p.click('#ovNotice [data-close]'); await f.p.waitForTimeout(400); await f.p.evaluate(() => Acc.update()); await f.p.waitForTimeout(400); ok('… once', !(await f.p.isVisible('#ovNotice.open')));
      // signed out by the owner while asking
      f.s.out = true; const r = await f.ask(); ok('signed out by the server: said, and the phone forgets', /signed out/i.test(r.said) && !(await f.acc()).token && await f.p.evaluate(() => !AI.hasKey()), r); return f; },
    async 'with a key of your own'(){ const f = await phone({ settings: { aiKeys: { anthropic: 'sk-mine' }, provider: 'anthropic' } }); await f.go(); await f.signIn();
      ok('own key: it stays in use after signing in', await f.p.evaluate(() => AIProvider.active().id) === 'anthropic' && await f.p.isVisible('#ovSAcc.open') && !(await f.p.isVisible('#ovAiOk.open')), await f.p.evaluate(() => [AIProvider.active().id, [...document.querySelectorAll('.overlay.open')].map(e => e.id), location.hash]));
      await f.p.click('#accBody [data-acc=consent]'); await f.p.waitForTimeout(300); await f.p.click('#ovAiOk [data-acc=agree]'); await f.p.waitForTimeout(400); let s = await f.set(); ok('… until the person picks the shared AI; the key is kept', s.provider === 'shared' && s.aiKeys.anthropic === 'sk-mine', s);
      await f.p.click('#accBody [data-acc=stop]'); await f.p.waitForTimeout(300); s = await f.set(); ok('stop: the own key is back in use', s.provider === 'anthropic' && !(await f.acc()).aiOk && !!(await f.acc()).token, s);
      await f.p.click('#accBody [data-acc=out]'); await f.p.click('#askYes'); await f.p.waitForTimeout(400); ok('sign out: told to the server, forgotten here, the key stays', f.s.calls.some(c => c.at === 'POST /v1/auth/signout') && !(await f.acc()).token && (await f.set()).aiKeys.anthropic === 'sk-mine' && await f.p.isVisible('#accBody .gbtn'));
      await f.signIn(); await f.p.click('#accBody [data-acc=del]'); await f.p.click('#askNo'); await f.p.waitForTimeout(300); const n = f.s.calls.filter(c => c.at === 'DELETE /v1/me').length; await f.p.click('#accBody [data-acc=del]'); await f.p.click('#askYes'); await f.p.waitForTimeout(400);
      ok('delete the account: asks first', n === 0 && f.s.calls.filter(c => c.at === 'DELETE /v1/me').length === 1 && !(await f.acc()).token); return f; },
    async 'picked, but there is no server any more'(){ const f = await phone({ nosrv: true, settings: { geminiKey: 'AIzaMine', provider: 'shared' } }); await f.go();
      ok('the own key takes over by itself', await f.p.evaluate(() => AIProvider.active().id === 'gemini' && AI.hasKey()) && !(await f.set()).provider && !f.s.calls.length); return f; },
    async 'when it goes wrong'(){ const f = await phone(); await f.go(); f.s.answer = 'cancel'; await f.signIn(); ok('cancelled at Google: said, nothing else', /cancelled/.test(await f.toast()) && !(await f.acc()).token && !f.s.calls.some(c => c.at === 'POST /v1/auth/signin'), await f.toast());
      f.s.answer = 'forged'; await f.signIn(); ok('an answer to another question is not used', !f.s.calls.some(c => c.at === 'POST /v1/auth/signin') && !(await f.acc()).token, await f.toast());
      f.s.answer = 'token'; f.s.refuse = 'full'; await f.signIn(); ok('no room for new accounts', /no room/.test(await f.toast()) && !(await f.acc()).token, await f.toast());
      await f.p.goto('about:blank'); await f.go('#state=x&id_token=a.b.c'); ok('a made-up link signs nobody in', !(await f.acc()).token && !/id_token/.test(await f.p.evaluate(() => location.href)));
      f.s.dead = true; await f.page('ovSAcc'); await f.p.click('#accBody .gbtn'); await f.p.waitForTimeout(400); ok('offline: said, still in the app', /No connection/.test(await f.toast()) && f.p.url().startsWith(url), await f.toast()); return f; },
    async 'Greek, light, small phone'(){ const f = await phone({ lang: 'el', light: true, w: 320 }); await f.go(); await f.p.evaluate(() => { ui.theme = 'light'; }); await f.page('ovSAcc'); await f.shot('el-account-signed-out'); await f.signIn(); await f.shot('el-consent');
      const wide = () => f.p.evaluate(() => [...document.querySelectorAll('.overlay.open .sheet, .overlay.open .pop-bd')].some(e => e.scrollWidth > e.clientWidth + 1) || document.documentElement.scrollWidth > innerWidth); ok('Greek 320: the consent fits', !(await wide()));
      await f.p.click('#ovAiOk [data-acc=agree]'); await f.p.waitForTimeout(400); f.s.ai = [429, 'ai_day_limit']; const r = await f.ask(); ok('limits in Greek', /σημερινές ερωτήσεις/.test(r.said), r);
      await f.page('ovSAI'); ok('Greek 320: Settings › AI fits', !(await wide())); await f.shot('el-ai'); await f.page('ovSAcc'); ok('Greek 320: Account fits', !(await wide()) && /12 από 50/.test(await f.p.innerText('#accBody'))); await f.shot('el-account'); return f; },
  };
  await Promise.all(Object.entries(parts).map(async ([n, run]) => { try{ const f = await run(); ok(n + ': no errors', !f.errs.length, f.errs); }catch(e){ ok(n + ': ran to the end', false, String(e.message).slice(0, 500)); } }));
  await b.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
