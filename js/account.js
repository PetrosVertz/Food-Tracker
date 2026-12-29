// Account (Settings › Account), the shared AI's part of Settings › AI, its consent window, and the owner's message to everybody.
// Food Track · Gym Buddy — plain browser script (no build step). Everything here is hidden while there is no server (js/platform/server.js Server.on()).

const G_LOGO = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.400 38 47 31.800 47 24.600z"/><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>';

const Acc = (() => {
  const own = () => !!settings.geminiKey || Object.values(settings.aiKeys || {}).some(Boolean) || Object.values(settings.aiBase || {}).some(Boolean);
  const inUse = () => settings.provider === 'shared' && Server.sharedOk();
  const gBtn = () => `<button type="button" class="btn gbtn" data-acc="google">${G_LOGO}<span>${esc(t('accGoogle'))}</span></button>`;
  const offer = () => Server.young() ? `<p class="hint warn">${esc(t('sh18'))}</p>` : `<p class="hint">${esc(t('shOffer'))}</p><div class="actions"><button type="button" class="btn primary" data-acc="consent">${esc(t('shUse'))}</button></div>`;
  // a yes that this phone does not use (a key of your own, or given on another phone) can be taken back too
  const back = () => Server.agreed() ? `<p class="hint">${esc(t('shYes'))}</p><div class="actions"><button type="button" class="btn" data-acc="stop">${esc(t('shBack'))}</button></div>` : '';
  const policy = () => `<p class="hint"><a href="privacy.html?lang=${lang}" target="_blank" rel="noopener">${esc(t('privacyT'))}</a></p>`;
  const say = (k, bad) => toast(t(k), undefined, undefined, bad ? 'warning' : 'saved');

  // how much of the shared AI is left, in one or two lines
  function left(){ const m = Server.account().me, a = m && m.ai; if(!a) return '';
    const why = !a.ready ? 'srv_ai_paused' : a.waiting ? 'srv_ai_waiting' : !a.on ? 'srv_ai_not_allowed' : ''; if(why) return `<p class="hint warn">${esc(t(why))}</p>`;
    const bar = (label, v, max) => `<div class="accuse"><span>${esc(label)}</span><i role="img" aria-label="${esc(label)}"><b style="width:${Math.min(100, Math.round(v / max * 100))}%"></b></i></div>`;
    return bar(t('accDay', { n: a.today, m: a.day }), a.today, a.day || 1) + bar(t('accMonth', { p: Math.round(a.month * 100) }), a.month, 1); }

  function draw(){ const el = $('accBody'); if(!el || !Server.on()) return; const a = Server.account();
    el.innerHTML = !Server.signedIn() ? `<p>${esc(t('accWhy'))}</p>${gBtn()}<p class="hint">${esc(t('accStays'))}</p>${policy()}`
      : `<div class="bodybox accwho"><b>${esc(a.name || t('accNoName'))}</b><small>${esc(t('accWith'))}</small></div>`
        + `<label>${esc(t('provShared'))}</label>${inUse() ? left() + `<div class="actions"><button type="button" class="btn" data-acc="stop">${esc(t('shStop'))}</button></div>` : offer() + back()}`
        + `<p class="hint">${esc(t('accStays'))}</p>${policy()}<div class="actions"><button type="button" class="btn" data-acc="data">${esc(t('accData'))}</button></div><div class="actions"><button type="button" class="btn" data-acc="out">${esc(t('accOut'))}</button><button type="button" class="btn danger" data-acc="del">${esc(t('accDel'))}</button></div>`; }

  // Settings › AI, when Shared AI is the picked provider: no key and no model to fill in
  function drawShared(show){ const el = $('sShared'); if(!el) return; const v = show ? 'shared' : 'own'; setSeg('#sWho', v); $('sWho').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === v)));
    el.classList.toggle('hide', !show); ['sProvBox', 'sOwn', 'sSaveRow'].forEach(id => $(id).classList.toggle('hide', show)); document.querySelector('#ovSAI [data-t=coachModelSub]').textContent = t(show ? 'shCoachM' : 'coachModelSub'); if(!show) return;
    el.innerHTML = !Server.signedIn() ? `<p class="hint">${esc(t('shOffer'))}</p>${gBtn()}`
      : inUse() ? left() + `<div class="actions"><button type="button" class="btn" data-acc="stop">${esc(t('shStop'))}</button></div>`
      : offer(); }

  // everything that may have changed: the rows in Settings, both pages
  function sync(all){ const on = Server.on(); document.querySelectorAll('[data-server]').forEach(e => e.classList.toggle('hide', !on)); if(!on) return; draw(); if(all || SPROV === 'shared') drawAiProv(SPROV); }   // a key being typed for another provider is left alone
  const update = () => Server.refresh().then(() => { sync(); notice(); }).catch(e => { sync(); if(e.code === 'signed_out') toast(e.message, undefined, undefined, 'warning'); });

  function consent(){ $('aiOkList').innerHTML = ['shC1', 'shC2', 'shC3', 'shC5', 'shC4'].map(k => `<li>${esc(t(k))}</li>`).join(''); $('aiOkMore').innerHTML = policy(); open('ovAiOk'); }
  // the owner's message: once per text, and never on top of something the person is doing
  function notice(){ const a = Server.account(), n = a.me && a.me.notice, txt = n && (lang === 'el' ? n.el : n.en); if(!txt || a.seen === n.en + n.el) return;
    if(document.querySelector('.overlay.open') || !ui.setupDone) return; $('noticeMsg').textContent = txt; open('ovNotice'); Server.seen(n.en + n.el); }

  // the profile says under 18 (js/wire/01-core.js saveProfile, start-up): an earlier yes ends here and on the server
  function age(){ if(!Server.on() || !Server.young() || !Server.agreed()) return; Server.stopShared(); if(typeof SPROV !== 'undefined') SPROV = AIProvider.active().id; sync(true); say('sh18', true); }

  const wrong = e => toast(e.message, undefined, undefined, 'warning');
  // an iPhone opens its share sheet only shortly after a tap: when the server took longer, a second tap opens it
  async function saveMine(){ const f = await Server.mine(), name = 'food-track-account.json';
    try{ await Phone.shareFile(f, name); return; }catch(e){ if(e.name !== 'NotAllowedError') throw e; }
    if(await ask(t('accDataOk'), t('accDataSave'))) await Phone.shareFile(f, name).catch(e => { if(e.name === 'AbortError') throw e; Phone.download(f, name); }); }
  async function tap(b){ const what = b.dataset.acc; Phone.haptic();
    if(what === 'google'){ b.disabled = true; try{ await Server.google(); }catch(e){ toast(e.message, undefined, undefined, 'warning'); } b.disabled = false; }
    else if(what === 'consent') consent();
    else if(what === 'agree'){ if(b.disabled) return; b.disabled = true; try{ await Server.useShared(); }catch(e){ wrong(e); return; }finally{ b.disabled = false; } close('ovAiOk'); SPROV = 'shared'; sync(); say('shOn'); update(); }
    else if(what === 'stop'){ const was = inUse(); await Server.stopShared(); SPROV = AIProvider.active().id; sync(true); say(!was ? 'shBackOk' : own() ? 'shOffOwn' : 'shOff'); }
    else if(what === 'data'){ b.disabled = true; try{ await saveMine(); }catch(e){ if(e.name !== 'AbortError') wrong(e); } b.disabled = false; }
    else if(what === 'out'){ if(!(await ask(t('accOutAsk'), t('accOut')))) return; await Server.signOut(); SPROV = AIProvider.active().id; sync(true); say('accOutDone'); }
    else if(what === 'del'){ if(!(await ask(t('accDelAsk') + ' ' + t('accDelStays'), t('accDelYes')))) return; try{ await Server.erase(); SPROV = AIProvider.active().id; sync(true); say('accDelDone'); }catch(e){ sync(); toast(e.message, undefined, undefined, 'warning'); } } }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-acc]'); if(b) tap(b); });

  // Shared AI / My Own Key (Settings › AI). Looking at the other one changes nothing yet: Use Shared AI or Save Settings does.
  function wire(){ $('sWho').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b || (b.dataset.v === 'shared') === (SPROV === 'shared')) return; Phone.haptic();
    if(b.dataset.v === 'shared'){ provKeep(); drawAiProv('shared'); return; }
    const was = settings.provider === 'shared' ? Server.account().before : settings.provider; drawAiProv(was || Object.keys(settings.aiKeys || {}).find(k => settings.aiKeys[k]) || 'gemini'); if(!own()) $('ovSAI').querySelector('details.guide').open = true; }); }

  // start-up (js/wire/08-settings-boot.js, last)
  async function boot(){ wire(); Server.heal(); if(Server.on()) Object.assign(S, { needKey: S.needAny, needKeyFirst: S.needAny, aiErrNoKey: S.needAny, aiNeedKey: S.aiNeedAny, aiKeyGo: S.aiSetIt });   // a key is not the only way any more
    sync(); if(!Server.on()) return;
    try{ const r = await Server.finish(); if(r){ sync(); say('accIn'); if(!own() && !Server.young()) consent(); else { fillSettings(); open('ovSAcc'); } return; } }
    catch(e){ sync(); toast(e.message, undefined, undefined, 'warning'); return; }
    age(); setTimeout(() => { Server.settle(); if(Server.signedIn()) update().then(age); }, 4000); }   // well after start-up
  return { boot, draw, drawShared, sync, update, inUse, age };
})();
