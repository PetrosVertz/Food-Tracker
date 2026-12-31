// The Food Track server (server/README.md): Google sign-in, the shared AI, the online copy of food and workouts (js/platform/online-copy.js), the Social Hub (js/social.js) and the owner's message.
// Food Track · Gym Buddy — plain browser script (no build step). Off while SERVER_URL (js/data/config.js) is empty: no request, and nothing about it on screen.
// What this phone remembers is Store name 'account' (this phone only, never in a backup): { id, provider, name, token, expiresAt,
//   aiOk: when the person agreed to the shared AI (the server keeps it too), untold: the server does not know yet that they stopped, owed: { id, token } the same after signing out (settle), before: the AI provider used until then, me: the last answer of /v1/me, seen: the last message read,
//   pending: { state, nonce, at } while the person is at Google }
// Settings, keys and chats never leave the phone; food, workouts and body data only after a yes to the online copy. The screens are in js/account.js.

const Server = (() => {
  const AI_TEXT = 1;   // the version of what the person agrees to (strings.js shC1 …) = CONSENT in server/src/accounts.js: +1 on both when its meaning changes
  const COPY_TEXT = 1;   // the same for the online copy (cpC1 …) = COPY there
  const HUB_TEXT = 1;   // the same for the Social Hub (hbC1 …) = HUB in server/src/social.js
  const on = () => typeof SERVER_URL === 'string' && !!SERVER_URL, base = () => SERVER_URL.replace(/\/+$/, '');
  const acc = () => Store.load('account', null) || {}, put = p => Store.save('account', { ...acc(), ...p });
  const young = () => typeof profile !== 'undefined' && +profile.age > 0 && +profile.age < 18;   // the shared AI is for adults (Anthropic's rules for apps, and the law on health data)
  const under16 = () => typeof profile !== 'undefined' && +profile.age > 0 && +profile.age < 16;   // the online copy: 16 is old enough to say yes for oneself everywhere in the EU
  const signedIn = () => on() && !!acc().token, sharedOk = () => signedIn() && !!acc().aiOk && !young();
  /** the server has a yes of this person, given here or on another phone, whatever AI this phone uses now */
  const agreed = () => signedIn() && !acc().untold && !!(acc().aiOk || (acc().me && acc().me.ai && acc().me.ai.agreed));
  const head = () => ({ 'x-app': `${Phone.platform()}/${VERSION}` });
  // an error with a text for the person. code: the server's (src/*.js ApiError), or 'offline'
  // {h}: when the server's new day starts, on this phone's clock
  const words = c => { const d = new Date((Math.floor(Date.now() / 864e5) + 1) * 864e5); return t('srv_' + c, { h: fmtClock(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')) }); };
  const fail = code => { const c = S['srv_' + code] ? code : 'server'; return Object.assign(new Error(words(c)), { code: c }); };

  async function call(method, path, body, tok = acc().token, ms = 15000){
    let r, j = null;
    try{ r = await fetchT(base() + path, { method, headers: { ...head(), ...(tok ? { authorization: 'Bearer ' + tok } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }, ms); }
    catch(e){ throw fail('offline'); }
    try{ j = await r.json(); }catch(e){}
    if(r.ok && j) return j;
    const code = (j && j.error && j.error.code) || 'server'; if(code === 'signed_out' && tok && tok === acc().token) forget('dead');   // not when the answer belongs to an older sign-in
    throw fail(code);
  }

  // ---------- Google sign-in: a whole-page trip to Google and back (pop-ups are not reliable in an iPhone Home Screen app) ----------
  const word = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  let conf = null;   // { google, ai, copy }: what this server offers, asked for once per start
  const config = async () => conf || (conf = await call('GET', '/v1/config'));
  /** why: 'ai' | 'join' | 'acc', where the person came from; finish() gives it back */
  async function google(why){
    const c = await config(); if(!c.google) throw fail('provider_off');
    const p = { state: word(), nonce: word(), at: Date.now(), why };
    if(!put({ pending: p })) throw fail('server');   // the phone is full: Store already said so
    Phone.goGoogle({ client: c.google, state: p.state, nonce: p.nonce });
  }
  // coming back: Google puts its answer after the # of the address. It is taken away at once (this file loads before the pages read the address).
  let back = null;
  { const h = location.hash || ''; if(/[#&]state=/.test(h) && /[#&](id_token|error)=/.test(h)){ back = new URLSearchParams(h.slice(1)); history.replaceState(null, '', location.pathname + location.search); } }
  /** after start-up: finishes a sign-in that began before. → null (there was none) or { isNew, why } */
  async function finish(){
    if(!back || !on()) return null; const b = back, p = acc().pending; back = null; put({ pending: undefined });
    if(b.get('error')) throw fail('cancelled');
    if(!p || b.get('state') !== p.state || Date.now() - p.at > 15 * 60e3) throw fail('bad_token');   // not the answer to a question this phone asked
    return { ...await signIn('google', b.get('id_token'), p.nonce), why: p.why };
  }
  /** idToken: from Google's page, or from the phone's own Google / Apple window in the Capacitor app */
  async function signIn(provider, idToken, nonce){
    const r = await call('POST', '/v1/auth/signin', { provider, idToken, nonce });
    const o = acc().owed; turn++;
    Store.save('account', { id: r.user.id, provider, name: r.user.name || null, token: r.token, expiresAt: r.expiresAt, ...(!o ? {} : o.id === r.user.id ? { untold: true } : { owed: o }) });
    await refresh().catch(() => {}); return { isNew: r.isNew };
  }
  /** how much of the shared AI is left, and the owner's message */
  async function refresh(){ if(!signedIn()) return null; if(acc().untold) await tell(false);
    const tok = acc().token, at = turn, m = await call('GET', '/v1/me'); if(tok !== acc().token || at !== turn) return null;   // asked before a yes, a no or a sign-out: too old to believe
    if(m.ai && !m.ai.agreed && acc().aiOk) disagree(); put({ me: m, name: m.user.name || acc().name || null }); return m; }

  let turn = 0;   // goes up when something about the account changes
  /** how: 'dead' = the server does not know the sign-in any more, 'gone' = the account is deleted. A no the server has not heard stays (settle) */
  function forget(how){ const a = acc(), owed = how === 'gone' ? null : a.untold ? { id: a.id, ...(how === 'dead' ? {} : { token: a.token }) } : a.owed; turn++; Store.save('account', owed ? { owed } : {}); if(settings.provider === 'shared') back2own(a.before); }
  function back2own(id){ if(id) settings.provider = id; else delete settings.provider; Store.save('settings', settings); aiGate(); }
  async function signOut(){ try{ if(acc().untold) await tell(false); await call('POST', '/v1/auth/signout', {}); }catch(e){} forget(); }   // without a connection the phone still forgets its key
  /** after a sign-out without a connection: the old sign-in is used once more, only to say the no and to end itself. Without it, the next sign-in of the same person says it */
  async function settle(){ const o = acc().owed; if(!on() || !o || !o.token) return;
    try{ await call('POST', '/v1/me/consent', { yes: false }, o.token); await call('POST', '/v1/auth/signout', {}, o.token).catch(() => {}); put({ owed: undefined }); }catch(e){ if(e.code === 'signed_out') put({ owed: { id: o.id } }); } }
  async function erase(){ await call('DELETE', '/v1/me'); forget('gone'); }
  /** everything the server keeps about this person, as a file to save: about the account, and every record of the online copy */
  async function mine(){ const d = await call('GET', '/v1/me/data'), savedInTheApp = []; let since = 0, r;
    do { r = await call('GET', '/v1/me/records?since=' + since); savedInTheApp.push(...r.changes); since = r.next; } while(r.more);
    if(d.socialHub) for(const list of ['posts', 'comments', 'fistBumps']){ let after = ''; d.socialHub[list] = []; do { r = await call('GET', `/v1/me/hub?list=${list}${after}`); d.socialHub[list].push(...r.items); after = '&after=' + r.next; } while(r.next); }
    for(const p of (d.socialHub && d.socialHub.posts) || []) if(p.photo) try{ p.photo = 'data:image/jpeg;base64,' + (await hubGet('photo', { id: p.id })).img; }catch(e){ if(e.code !== 'hub_gone') throw e; }
    return new Blob([JSON.stringify({ ...d, savedInTheApp }, null, 2)], { type: 'application/json' }); }

  // ---------- the online copy (js/platform/online-copy.js) ----------
  const copy = {
    pull: since => call('GET', `/v1/sync/pull?since=${since}&schema=${Store.SCHEMA}`),
    push: changes => call('POST', '/v1/sync/push', { schema: Store.SCHEMA, changes }),
    async agree(yes){ const tok = acc().token; turn++; const r = await call('POST', '/v1/me/copy', yes ? { yes, adult: true, text: COPY_TEXT } : { yes }); turn++; if(tok !== acc().token) throw fail('signed_out');
      const me = acc().me; if(me && me.copy) put({ me: { ...me, copy: { ...me.copy, since: r.since } } }); return r; },
  };

  // ---------- the Social Hub (js/social.js). Every answer belongs to the sign-in it was asked with ----------
  const hubDo = (what, body) => call('POST', '/v1/hub/' + what, body, undefined, what === 'post' ? 45000 : 15000),   // a photo takes its time on a slow line
    hubGet = (what, q) => call('GET', '/v1/hub/' + what + (q ? '?' + new URLSearchParams(q) : ''));
  const hubNote = p => { const me = acc().me; if(me) put({ me: { ...me, hub: { open: true, ...me.hub, ...p } } }); };
  const hub = {
    state: () => { const m = acc().me; return (signedIn() && m && m.hub) || null; },   // { open, joined, was, name, code, since }; null: signed out, or a server without the hub
    async join(name){ const tok = acc().token; turn++; const r = await hubDo('join', { name, adult: true, text: HUB_TEXT }); turn++; if(tok !== acc().token) throw fail('signed_out'); hubNote({ joined: true, was: true, ...r }); return r; },
    async leave(){ turn++; await hubDo('leave', {}); turn++; hubNote({ joined: false, was: false, name: undefined, code: undefined }); },
    async rename(name){ turn++; const r = await hubDo('name', { name }); turn++; hubNote(r); return r; },
    out: () => hubNote({ joined: false }),   // the server says this person is not in it (any more)
    do: hubDo, get: hubGet,
    beat: (body, people) => hubDo('beat' + (people === null ? '' : '?people=' + encodeURIComponent(people)), body),   // people: the mark of the list this phone knows, null = not asked for it
  };

  // ---------- the shared AI (ai-provider.js SharedProvider) ----------
  const said = yes => { const me = acc().me; return me && me.ai ? { me: { ...me, ai: { ...me.ai, agreed: yes } } } : {}; };
  const tell = async yes => { const tok = acc().token; turn++; await call('POST', '/v1/me/consent', yes ? { yes, adult: true, text: AI_TEXT } : { yes }); turn++; if(tok !== acc().token) throw fail('signed_out'); put({ untold: undefined, ...said(yes) }); };
  /** the person agreed, and is 18 or older: the server writes it down first, because it answers nobody who has not agreed */
  async function useShared(){ await tell(true); const was = settings.provider; put({ aiOk: acc().aiOk || new Date().toISOString(), before: was === 'shared' ? acc().before : was || '' });
    settings.provider = 'shared'; Store.save('settings', settings); aiGate(); }
  function disagree(){ if(settings.provider === 'shared') back2own(acc().before); put({ aiOk: undefined }); }
  async function stopShared(){ disagree(); put({ untold: true, ...said(false) }); await tell(false).catch(() => {}); }   // it stops here at once; without a connection the server hears it at the next start
  // the shared AI is picked but cannot be used here (signed out, or this app has no server): back to the person's own key
  const heal = () => { if(settings.provider === 'shared' && !sharedOk()) back2own(acc().before); };
  // a limit or a pause in the person's own words; every other error goes on unchanged
  // from: the sign-in the question was asked with (asking). A late answer to an older one changes nothing here
  const asking = () => ({ tok: acc().token, turn });
  function aiProblem(e, from = asking()){ const c = e && e.code, same = from.tok === acc().token; if(!c || !S['srv_' + c]) return e; if(c === 'signed_out' && same) forget('dead'); if(c === 'ai_consent' && same && from.turn === turn) disagree();
    if(c === 'server') return aiError('overloaded', words('server'), { plain: true, code: c, status: e.status, retryAfterMs: e.retryAfterMs });   // a hiccup: worth another try
    return aiError(/limit|paused|busy|total|slow|large|used/.test(c) ? 'cap' : 'auth', words(c), { fatal: true, plain: true, code: c, status: e.status }); }

  /** what the server offers, once it is known */
  const offers = () => conf;
  return { on, signedIn, sharedOk, young, under16, config, offers, copy, hub, agreed, account: acc, google, finish, signIn, refresh, settle, signOut, erase, mine, useShared, stopShared, heal, asking, aiProblem, ai: { base: () => base() + '/ai', key: () => acc().token || '', head }, seen: x => put({ seen: x }) };
})();
