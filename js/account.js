// Account (Settings › Account), the shared AI's part of Settings › AI, the online copy of food and workouts (js/platform/online-copy.js), the two consent windows,
// the "Connect Your Account" window for people who use the app without an account, and the owner's message to everybody.
// Food Track · Gym Buddy — plain browser script (no build step). Everything here is hidden while there is no server (js/platform/server.js Server.on()).

const G_LOGO = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.400 38 47 31.800 47 24.600z"/><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>';

const Acc = (() => {
  const own = () => !!settings.geminiKey || Object.values(settings.aiKeys || {}).some(Boolean) || Object.values(settings.aiBase || {}).some(Boolean);
  const inUse = () => settings.provider === 'shared' && Server.sharedOk();
  const gBtn = why => `<button type="button" class="btn gbtn" data-acc="google" data-why="${why}">${G_LOGO}<span>${esc(t('accGoogle'))}</span></button>`;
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

  // ---------- the online copy ----------
  const mc = () => { const m = Server.account().me; return (m && m.copy) || null; };
  const copyOffered = () => Server.signedIn() && !OnlineCopy.linked() && !!mc() && mc().open && !Server.under16();
  // one line: how it is going
  function copySays(s){ const when = s.at ? ' ' + t('cpLast', { d: new Date(s.at).toDateString() === new Date().toDateString() ? fmtClock(new Date(s.at).toTimeString().slice(0, 5)) : fmtDate(s.at) }) : '';
    if(!s.open) return [t('cpPaused'), 1]; if(s.wait) return [t('cpWait')]; if(s.prog) return [t('cpProg', s.prog)]; if(s.first && !s.err) return [t('cpFirst')];
    const e = s.err; if(!e) return [t(s.at ? 'cpOk' : 'cpFirst') + when];
    return [t(e === 'offline' ? 'cpOffline' : ['daily_limit', 'copy_busy', 'day_used'].includes(e) ? 'cpDay' : e === 'store_full' ? 'cpFull' : e === 'phone_full' ? 'saveFail' : e === 'sync_off' ? 'cpPaused' : e === 'update_app' ? 'srv_update_app' : 'cpTrouble') + when, 1]; }
  function copyPart(){ const s = OnlineCopy.state(), c = mc(), btn = (what, k, main) => `<div class="actions"><button type="button" class="btn${main ? ' primary' : ''}" data-acc="${what}">${esc(t(k))}</button></div>`, head = `<label>${esc(t('cpT'))}</label>`;
    if(s){ const [txt, bad] = copySays(s); return head + `<p class="hint${bad ? ' warn' : ''}">${esc(txt)}</p>` + (s.before ? `<p class="hint">${esc(t('cpBefore', { d: fmtDate(s.before) }))}</p>${btn('before', 'cpBeforeB')}` : '') + btn('copyoff', 'cpOff'); }
    if(!c || (!c.open && !c.since)) return ''; const off = c.since ? btn('copyoff', 'cpOff') : '';   // a yes given on another phone can be taken back here too
    return head + (Server.under16() ? `<p class="hint warn">${esc(t('cpC6'))}</p>` : !c.open ? `<p class="hint warn">${esc(t('cpPaused'))}</p>` : `<p class="hint">${esc(t(c.since ? 'cpThere' : 'cpOffer'))}</p>${btn('copyask', 'cpOn', true)}`) + off; }
  function copyAsk(){ const c = mc(); $('copyOkList').innerHTML = ['cpC1', 'cpC2', 'cpC3', 'cpC4', 'cpC5', 'cpC6'].map(k => `<li>${esc(t(k))}</li>`).join('');
    $('copyOkTop').innerHTML = OnlineCopy.foreign() ? `<p class="hint warn">${esc(t('cpForeign'))}</p>` : c && c.since ? `<p>${esc(t('cpThere'))}</p>` : ''; $('copyOkMore').innerHTML = policy(); open('ovCopyOk'); }

  // ---------- windows that ask by themselves: right away, after 3 days, after 14 more, then never again (always in Settings › Account) ----------
  const DAYS = [0, 3, 14];
  const due = k => { const a = ui[k] || { n: 0, at: 0 }; return a.n < DAYS.length && Date.now() - a.at >= DAYS[a.n] * 864e5; };
  const typing = () => { const e = document.activeElement; return !!e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName); };
  const free = () => ui.setupDone && !active && !AI.busy() && !typing() && document.visibilityState === 'visible' && !document.querySelector('.overlay.open, .achpop.in');
  // waits up to 3 minutes for a moment when nothing else is going on; go() says whether it still makes sense
  function atRest(go, tries = 60){ if(!go()) return; if(free()){ go(true); return; } if(tries) setTimeout(() => atRest(go, tries - 1), 3000); }
  function askSelf(k, still, show){ if(!due(k)) return; atRest(now => { if(!still()) return false; if(now){ ui[k] = { n: ((ui[k] || {}).n || 0) + 1, at: Date.now() }; saveUI(); show(); } return true; }); }
  const worth = c => !!c && !!c.google && ((c.copy && !Server.under16()) || (c.ai && !Server.young() && !own()));
  const joinSays = c => t(c && c.copy && !Server.under16() ? (c.ai && !Server.young() ? 'joinBoth' : 'joinCopy') : 'accWhy');
  function join(){ $('joinMsg').textContent = joinSays(Server.offers()); $('joinGo').innerHTML = gBtn('join'); open('ovJoin'); }

  function draw(){ const el = $('accBody'); if(!el || !Server.on()) return; const a = Server.account(), stays = () => `<p class="hint">${esc(t(OnlineCopy.linked() ? 'accStaysC' : 'accStays'))}</p>`;
    el.innerHTML = !Server.signedIn() ? `<p>${esc(joinSays(Server.offers()))}</p>${gBtn('acc')}${stays()}${policy()}`
      : `<div class="bodybox accwho"><b>${esc(a.name || t('accNoName'))}</b><small>${esc(t('accWith'))}</small></div>`
        + copyPart() + Social.settingsPart() + `<label>${esc(t('provShared'))}</label>${inUse() ? left() + `<div class="actions"><button type="button" class="btn" data-acc="stop">${esc(t('shStop'))}</button></div>` : offer() + back()}`
        + `${stays()}${policy()}<div class="actions"><button type="button" class="btn" data-acc="data">${esc(t('accData'))}</button></div><div class="actions"><button type="button" class="btn" data-acc="out">${esc(t('accOut'))}</button><button type="button" class="btn danger" data-acc="del">${esc(t('accDel'))}</button></div>`; }

  // Settings › AI, when Shared AI is the picked provider: no key and no model to fill in
  function drawShared(show){ const el = $('sShared'); if(!el) return; const v = show ? 'shared' : 'own'; setSeg('#sWho', v); $('sWho').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === v)));
    el.classList.toggle('hide', !show); ['sProvBox', 'sOwn', 'sSaveRow'].forEach(id => $(id).classList.toggle('hide', show)); document.querySelector('#ovSAI [data-t=coachModelSub]').textContent = t(show ? 'shCoachM' : 'coachModelSub'); if(!show) return;
    el.innerHTML = !Server.signedIn() ? `<p class="hint">${esc(t('shOffer'))}</p>${gBtn('ai')}`
      : inUse() ? left() + `<div class="actions"><button type="button" class="btn" data-acc="stop">${esc(t('shStop'))}</button></div>`
      : offer(); }

  // everything that may have changed: the rows in Settings, both pages
  function sync(all){ const on = Server.on(); document.querySelectorAll('[data-server]').forEach(e => e.classList.toggle('hide', !on)); if(!on) return; Social.sync(); draw(); if(all || SPROV === 'shared') drawAiProv(SPROV); }   // a key being typed for another provider is left alone
  const update = () => Server.refresh().then(m => { if(m) OnlineCopy.heard(m.copy); sync(); notice(); }).catch(e => { sync(); if(e.code === 'signed_out') toast(e.message, undefined, undefined, 'warning'); });

  function consent(){ $('aiOkList').innerHTML = ['shC1', 'shC2', 'shC3', 'shC5', 'shC4'].map(k => `<li>${esc(t(k))}</li>`).join(''); $('aiOkMore').innerHTML = policy(); open('ovAiOk'); }
  // the owner's message: once per text, and never on top of something the person is doing
  function notice(){ const a = Server.account(), n = a.me && a.me.notice, txt = n && (lang === 'el' ? n.el : n.en); if(!txt || a.seen === n.en + n.el) return;
    if(document.querySelector('.overlay.open') || !ui.setupDone) return; $('noticeMsg').textContent = txt; open('ovNotice'); Server.seen(n.en + n.el); }

  // the profile says under 18 (js/wire/01-core.js saveProfile, start-up): an earlier yes ends here and on the server
  function age(){ if(Server.on() && Server.under16() && OnlineCopy.linked()) OnlineCopy.unlink().then(() => { sync(); say('cpC6', true); }, () => {});   // without a connection nothing is copied any more, and the next start says it
    if(!Server.on() || !Server.young() || !Server.agreed()) return; Server.stopShared(); if(typeof SPROV !== 'undefined') SPROV = AIProvider.active().id; sync(true); say('sh18', true); }

  let THEN = false;   // just signed in: after the first of the two consent windows the other one follows
  const wrong = e => toast(e.message, undefined, undefined, 'warning');
  // an iPhone opens its share sheet only shortly after a tap: when the server took longer, a second tap opens it
  async function saveMine(){ const f = await Server.mine(), name = 'food-track-account.json';
    try{ await Phone.shareFile(f, name); return; }catch(e){ if(e.name !== 'NotAllowedError') throw e; }
    if(await ask(t('accDataOk'), t('accDataSave'))) await Phone.shareFile(f, name).catch(e => { if(e.name === 'AbortError') throw e; Phone.download(f, name); }); }
  async function tap(b){ const what = b.dataset.acc; Phone.haptic();
    if(what === 'google'){ b.disabled = true; try{ await Server.google(b.dataset.why); }catch(e){ toast(e.message, undefined, undefined, 'warning'); } b.disabled = false; }
    else if(what === 'consent'){ THEN = false; consent(); }
    else if(what === 'agree'){ if(b.disabled) return; b.disabled = true; try{ await Server.useShared(); }catch(e){ wrong(e); return; }finally{ b.disabled = false; } close('ovAiOk'); SPROV = 'shared'; sync(); say('shOn'); await update(); if(THEN && copyOffered()) copyAsk(); THEN = false; }
    else if(what === 'copyask'){ THEN = false; copyAsk(); }
    else if(what === 'copy'){ if(b.disabled) return; b.disabled = true; try{ await OnlineCopy.link(); }catch(e){ wrong(e); return; }finally{ b.disabled = false; } close('ovCopyOk'); sync(); if(THEN && !own() && !Server.young()) consent(); THEN = false; }
    else if(what === 'copyoff'){ if(!(await ask(t('cpOffAsk'), t('cpOff')))) return; b.disabled = true; try{ await OnlineCopy.unlink(); say('cpOffDone'); }catch(e){ wrong(e); } sync(); }
    else if(what === 'before'){ const f = await OnlineCopy.before(); if(f) await Phone.shareFile(f, 'tracker-before-online-copy.json').catch(e => { if(e.name !== 'AbortError') Phone.download(f, 'tracker-before-online-copy.json'); }); }
    else if(what === 'stop'){ const was = inUse(); await Server.stopShared(); SPROV = AIProvider.active().id; sync(true); say(!was ? 'shBackOk' : own() ? 'shOffOwn' : 'shOff'); }
    else if(what === 'data'){ b.disabled = true; try{ await saveMine(); }catch(e){ if(e.name !== 'AbortError') wrong(e); } b.disabled = false; }
    else if(what === 'out'){ if(!(await ask(t('accOutAsk') + (OnlineCopy.linked() ? ' ' + t('cpOutAsk') : ''), t('accOut')))) return; await Server.signOut(); SPROV = AIProvider.active().id; sync(true); say('accOutDone'); }
    else if(what === 'del'){ if(!(await ask(t('accDelAsk') + ' ' + t('accDelStays'), t('accDelYes')))) return; try{ await Server.erase(); OnlineCopy.drop(); SPROV = AIProvider.active().id; sync(true); say('accDelDone'); }catch(e){ sync(); toast(e.message, undefined, undefined, 'warning'); } } }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-acc]'); if(b) tap(b); });

  // Shared AI / My Own Key (Settings › AI). Looking at the other one changes nothing yet: Use Shared AI or Save Settings does.
  function wire(){ $('sWho').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b || (b.dataset.v === 'shared') === (SPROV === 'shared')) return; Phone.haptic();
    if(b.dataset.v === 'shared'){ provKeep(); drawAiProv('shared'); return; }
    const was = settings.provider === 'shared' ? Server.account().before : settings.provider; drawAiProv(was || Object.keys(settings.aiKeys || {}).find(k => settings.aiKeys[k]) || 'gemini'); if(!own()) $('ovSAI').querySelector('details.guide').open = true; }); }

  // start-up (js/wire/08-settings-boot.js, last)
  async function boot(){ wire(); Server.heal(); Social.boot(); if(Server.on()) Object.assign(S, { needKey: S.needAny, needKeyFirst: S.needAny, aiErrNoKey: S.needAny, aiNeedKey: S.aiNeedAny, aiKeyGo: S.aiSetIt });   // a key is not the only way any more
    OnlineCopy.hooks({ paint: () => { if($('ovSAcc').classList.contains('open')) draw(); }, gone: () => { sync(); say('cpGone', true); }, done: () => say('cpDone'),
      changed: (names, joined) => { reloadLists(names); if(joined) AchUI.afterImport(); },   // joining may bring a whole history: its achievements in one summary
      quiet: () => !active && !AI.busy() && !typing() && !document.querySelector('.overlay.open:not(#ovSAcc):not(#ovJoin):not(#ovCopyOk):not(#ovAiOk):not(#ovNotice)') });
    sync(); if(!Server.on()) return;
    try{ const r = await Server.finish(); if(r){ sync(); say('accIn'); const c = mc(), ai = !own() && !Server.young(); if(c) OnlineCopy.heard(c); if(r.why === 'hub' && Server.hub.state()){ ui.hubTab = 'feed'; saveUI(); location.hash = '#profile'; setTimeout(Social.start, 350); return; } THEN = true;
      if(copyOffered() && !(ai && r.why === 'ai')) copyAsk(); else if(ai) consent(); else { fillSettings(); open('ovSAcc'); } return; } }
    catch(e){ sync(); toast(e.message, undefined, undefined, 'warning'); return; }
    age(); setTimeout(() => { Server.settle(); if(Server.signedIn()) update().then(() => { age(); askSelf('copyAsk', copyOffered, copyAsk); });
      else Server.config().then(c => { sync(); if(worth(c)) askSelf('joinAsk', () => !Server.signedIn(), join); }, () => {}); }, 4000); }   // well after start-up
  return { gBtn, policy, boot, draw, drawShared, sync, update, inUse, age };
})();
