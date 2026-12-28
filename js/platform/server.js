// The Food Track server (server/README.md): Google sign-in, the shared AI and the owner's message. Nothing else is sent: food, workouts and settings stay on the phone.
// Food Track · Gym Buddy — plain browser script (no build step). Off while SERVER_URL (js/data/config.js) is empty: no request, and nothing about it on screen.
// What this phone remembers is Store name 'account' (this phone only, never in a backup): { id, provider, name, token, expiresAt,
//   aiOk: when the person agreed to the shared AI (the server keeps it too), untold: the server does not know yet that they stopped, before: the AI provider used until then, me: the last answer of /v1/me, seen: the last message read,
//   pending: { state, nonce, at } while the person is at Google }
// The screens are in js/account.js.

const Server = (() => {
  const AI_TEXT = 1;   // the version of what the person agrees to (strings.js shC1 …) = CONSENT in server/src/accounts.js: +1 on both when its meaning changes
  const on = () => typeof SERVER_URL === 'string' && !!SERVER_URL, base = () => SERVER_URL.replace(/\/+$/, '');
  const acc = () => Store.load('account', null) || {}, put = p => Store.save('account', { ...acc(), ...p });
  const signedIn = () => on() && !!acc().token, sharedOk = () => signedIn() && !!acc().aiOk;
  const head = () => ({ 'x-app': `${Phone.platform()}/${VERSION}` });
  // an error with a text for the person. code: the server's (src/*.js ApiError), or 'offline'
  const fail = code => { const c = S['srv_' + code] ? code : 'server'; return Object.assign(new Error(t('srv_' + c)), { code: c }); };

  async function call(method, path, body){
    const tok = acc().token; let r, j = null;
    try{ r = await fetchT(base() + path, { method, headers: { ...head(), ...(tok ? { authorization: 'Bearer ' + tok } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }, 15000); }
    catch(e){ throw fail('offline'); }
    try{ j = await r.json(); }catch(e){}
    if(r.ok && j) return j;
    const code = (j && j.error && j.error.code) || 'server'; if(code === 'signed_out' && tok) forget();
    throw fail(code);
  }

  // ---------- Google sign-in: a whole-page trip to Google and back (pop-ups are not reliable in an iPhone Home Screen app) ----------
  const word = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  async function google(){
    const c = await call('GET', '/v1/config'); if(!c.google) throw fail('provider_off');
    const p = { state: word(), nonce: word(), at: Date.now() };
    if(!put({ pending: p })) throw fail('server');   // the phone is full: Store already said so
    Phone.goGoogle({ client: c.google, state: p.state, nonce: p.nonce });
  }
  // coming back: Google puts its answer after the # of the address. It is taken away at once (this file loads before the pages read the address).
  let back = null;
  { const h = location.hash || ''; if(/[#&]state=/.test(h) && /[#&](id_token|error)=/.test(h)){ back = new URLSearchParams(h.slice(1)); history.replaceState(null, '', location.pathname + location.search); } }
  /** after start-up: finishes a sign-in that began before. → null (there was none) or { isNew } */
  async function finish(){
    if(!back || !on()) return null; const b = back, p = acc().pending; back = null; put({ pending: undefined });
    if(b.get('error')) throw fail('cancelled');
    if(!p || b.get('state') !== p.state || Date.now() - p.at > 15 * 60e3) throw fail('bad_token');   // not the answer to a question this phone asked
    return signIn('google', b.get('id_token'), p.nonce);
  }
  /** idToken: from Google's page, or from the phone's own Google / Apple window in the Capacitor app */
  async function signIn(provider, idToken, nonce){
    const r = await call('POST', '/v1/auth/signin', { provider, idToken, nonce });
    Store.save('account', { id: r.user.id, provider, name: r.user.name || null, token: r.token, expiresAt: r.expiresAt });
    await refresh().catch(() => {}); return { isNew: r.isNew };
  }
  /** how much of the shared AI is left, and the owner's message */
  async function refresh(){ if(!signedIn()) return null; if(acc().untold) await tell(false);
    const m = await call('GET', '/v1/me'); if(m.ai && !m.ai.agreed && acc().aiOk) disagree(); put({ me: m, name: m.user.name || acc().name || null }); return m; }

  function forget(){ const a = acc(); Store.save('account', {}); if(settings.provider === 'shared') back2own(a.before); }
  function back2own(id){ if(id) settings.provider = id; else delete settings.provider; Store.save('settings', settings); aiGate(); }
  async function signOut(){ try{ await call('POST', '/v1/auth/signout', {}); }catch(e){} forget(); }   // without a connection the phone still forgets its key
  async function erase(){ await call('DELETE', '/v1/me'); forget(); }
  /** everything the server keeps about this person, as a file to save */
  const mine = async () => new Blob([JSON.stringify(await call('GET', '/v1/me/data'), null, 2)], { type: 'application/json' });

  // ---------- the shared AI (ai-provider.js SharedProvider) ----------
  const tell = async yes => { await call('POST', '/v1/me/consent', yes ? { yes, adult: true, text: AI_TEXT } : { yes }); put({ untold: undefined }); };
  /** the person agreed, and is 18 or older: the server writes it down first, because it answers nobody who has not agreed */
  async function useShared(){ await tell(true); const was = settings.provider; put({ aiOk: acc().aiOk || new Date().toISOString(), before: was === 'shared' ? acc().before : was || '' });
    settings.provider = 'shared'; Store.save('settings', settings); aiGate(); }
  function disagree(){ if(settings.provider === 'shared') back2own(acc().before); put({ aiOk: undefined }); }
  async function stopShared(){ disagree(); put({ untold: true }); await tell(false).catch(() => {}); }   // it stops here at once; without a connection the server hears it at the next start
  // the shared AI is picked but cannot be used here (signed out, or this app has no server): back to the person's own key
  const heal = () => { if(settings.provider === 'shared' && !sharedOk()) back2own(acc().before); };
  // a limit or a pause in the person's own words; every other error goes on unchanged
  function aiProblem(e){ const c = e && e.code; if(!c || !S['srv_' + c]) return e; if(c === 'signed_out') forget(); if(c === 'ai_consent') disagree();
    return aiError(/limit|paused|busy|total|slow|large/.test(c) ? 'cap' : 'auth', t('srv_' + c), { fatal: true, plain: true, code: c, status: e.status }); }

  return { on, signedIn, sharedOk, account: acc, google, finish, signIn, refresh, signOut, erase, mine, useShared, stopShared, heal, aiProblem, ai: { base: () => base() + '/ai', key: () => acc().token || '', head }, seen: x => put({ seen: x }) };
})();
