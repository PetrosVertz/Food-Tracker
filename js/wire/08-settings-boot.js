// Wiring that runs at start-up, in order: state, event listeners, first render.
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

// Settings › AI › AI Provider: Gemini (default, the user's free key), Claude, OpenAI, OpenRouter (ai-provider.js adapters). Each keeps its own key and models:
// Gemini in settings.geminiKey / model / modelAdvanced (unchanged, so an upgrade needs nothing), the others in settings.aiKeys[id] / aiModels[id].
// Tapping a provider only shows its fields (typed values are kept per provider while the page is open); Save Settings stores them in that
// provider's slot and makes it the one in use (settings.provider). Nothing ever switches by itself and no request goes to a provider that is not in use.
const PROV_URL = { gemini: KEY_URL, anthropic: 'https://console.anthropic.com/settings/keys', openai: 'https://platform.openai.com/api-keys', openrouter: 'https://openrouter.ai/keys' };
let SPROV = 'gemini', PDRAFT = {};
const PROV_T = { shared: 'provShared', gemini: 'provGemini', anthropic: 'provAnthropic', openai: 'provOpenai', openrouter: 'provOpenrouter' }, provName = id => t(PROV_T[id] || 'provGemini');
const provSaved = id => id === 'gemini' ? { key: settings.geminiKey || '', model: settings.model || '', adv: settings.modelAdvanced || '' }
  : { key: (settings.aiKeys || {})[id] || '', model: ((settings.aiModels || {})[id] || {}).default || '', adv: ((settings.aiModels || {})[id] || {}).advanced || '' };
const provKeep = () => { PDRAFT[SPROV] = { key: $('sKey').value.trim(), model: $('sModel').value.trim(), adv: $('sModelAdv').value.trim() }; };
// id: the provider to show (null = the one in use); fresh: forget typed drafts (the page was just opened)
function drawAiProv(id, fresh){ if(fresh) PDRAFT = {}; const reg = AIProvider.registry, use = AIProvider.active();
  SPROV = reg[id] && (id !== 'shared' || Server.on()) ? id : use.id; const p = reg[SPROV], v = PDRAFT[SPROV] || provSaved(SPROV), nm = provName(SPROV);
  setSeg('#sProv', SPROV); $('sProv').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === SPROV)));
  $('sKeyL').textContent = t('aiKeyFor', { p: nm }); $('sModelL').textContent = t('aiModelFor', { p: nm });
  $('sKey').value = v.key; $('sModel').value = v.model; $('sModelAdv').value = v.adv;
  $('sModel').placeholder = (p.models && p.models.default) || ''; $('sModelAdv').placeholder = (p.models && p.models.advanced) || t('aiModelAdvPh');
  $('sGemOnly').classList.toggle('hide', SPROV !== 'gemini');
  const unm = provName(use.id);
  Acc.drawShared(SPROV === 'shared');
  $('sProvNote').textContent = SPROV === 'shared' ? (Acc.inUse() ? t('aiProvInUse', { p: nm }) : '') : [SPROV === use.id ? t('aiProvInUse', { p: nm }) : t('aiProvSaveToUse', { p: nm, q: unm }), SPROV !== 'gemini' ? t('aiProvPaid', { p: nm }) : '', p.capabilities && !p.capabilities.search ? t('aiProvNoSearch') : ''].filter(Boolean).join(' ');
  fillModelPicks(null); status($('keyStatus'), ''); $('keyStatus').style.color = ''; drawCoachModel(); }
// Coaches 4.0: Settings › AI › Coach Model. Fast (default, owner 15 Dec 2026) = the everyday model, tuned to think harder on deep questions; Smart = the model for hard jobs. Saved at once (device only).
function drawCoachModel(){ const v = settings.coachModel === 'smart' ? 'smart' : 'fast'; setSeg('#sCoachM', v); $('sCoachM').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === v))); }
$('sCoachM').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b) return; Phone.haptic(); if(b.dataset.v === 'smart') settings.coachModel = 'smart'; else delete settings.coachModel; Store.save('settings', settings); drawCoachModel(); });
// after Test Key: the models this key can use, as a pick list under each model box (typing an ID stays possible). Cleared when the provider changes.
function fillModelPicks(list){ ['sModelPick', 'sModelAdvPick'].forEach(id => { const sel = $(id), box = sel && $(sel.dataset.pick); if(!sel || !box) return; sel.classList.toggle('hide', !list || !list.length); if(!list || !list.length){ sel.innerHTML = ''; return; }
  sel.innerHTML = `<option value="">${esc(t('pickModel'))}</option>` + list.map(m => `<option value="${esc(m)}"${m === box.value ? ' selected' : ''}>${esc(m)}</option>`).join(''); }); }
['sModelPick', 'sModelAdvPick'].forEach(id => $(id) && $(id).addEventListener('change', e => { if(e.target.value){ Phone.haptic(); $(e.target.dataset.pick).value = e.target.value; } }));
$('sProv').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b || b.dataset.v === SPROV) return; Phone.haptic(); provKeep(); drawAiProv(b.dataset.v); });
$('getKey').addEventListener('click', () => Phone.openUrl(PROV_URL[SPROV] || KEY_URL));

$('aiKnowReset').addEventListener('click', async () => { Phone.haptic(); if(!(await ask(t('aiKnowAsk'), t('aiKnowYes')))) return; Know.reset(); if(typeof GymIntel !== 'undefined') GymIntel.forget(); drawAiMem(); toast(t('aiKnowDone'), undefined, undefined, 'reset'); });   // 0.7.9 ai: Settings › AI
// Athlete OS: what you told the coaches (AthleteMemory), each with when it ends and a delete button; Copy gives you all of it as text.
// Item 21: drawn on Database › Athlete Profile (#apMem in #knowsView), no longer in Settings › AI (which links there).
// Each note can be edited in place (AthleteMemory.edit: the same checks as a note from the chat; its id, kind, topic and end date stay).
let MEM_EDIT = null;   // the id of the note being edited (this page only)
function drawAiMem(){ const el = $('aiMem'); if(!el || typeof AthleteMemory === 'undefined') return;
  const ns = (AthleteMemory.all ? AthleteMemory.all().filter(x => !x.until || x.until > Date.now()).sort((a, b) => b.at - a.at) : AthleteMemory.list()), day = ms => new Date(ms).toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'short' });
  if(MEM_EDIT && !ns.some(x => x.id === MEM_EDIT)) MEM_EDIT = null;
  el.innerHTML = ns.length ? `<ul class="aimem">${ns.map(x => x.id === MEM_EDIT
    ? `<li class="editing"><div class="aimemed"><input type="text" data-memin="${esc(x.id)}" value="${esc(x.text)}" maxlength="160" aria-label="${esc(t('memEditL'))}" enterkeyhint="done" autocomplete="off">`
      + `<div class="actions"><button type="button" class="btn small" data-memcancel>${esc(t('cancel'))}</button><button type="button" class="btn small primary" data-memsave="${esc(x.id)}">${esc(t('save'))}</button></div><div class="status" data-memst></div></div></li>`
    : `<li><span>${esc(x.text)}<small>${esc([t('memSaid', { d: day(x.at) }), x.kind === 'injury' ? (x.open === false ? t('memInjHealed', { d: day(x.closedAt || x.at) }) : t('memInjOpen')) : x.kind === 'preference' ? t('memPref') : x.kind === 'context' ? t('memUntil', { d: day(x.until) }) : t('memKeep')].join(' · '))}</small></span>`
    + `<button type="button" class="aimemx" data-memed="${esc(x.id)}" aria-label="${esc(t('memEditL'))}">${svgIcon('edit', 18, 2)}</button>`
    + `<button type="button" class="aimemx" data-memx="${esc(x.id)}" aria-label="${esc(t('memDel'))}">${svgIcon('trash', 18, 2)}</button></li>`).join('')}</ul>` : `<p class="hint">${esc(t('memNone'))}</p>`;
  const inp = MEM_EDIT && el.querySelector('[data-memin]'); if(inp){ inp.focus(); try{ inp.setSelectionRange(inp.value.length, inp.value.length); }catch(e){} } }
function memSave(id){ const inp = $('aiMem').querySelector('[data-memin]'), st = $('aiMem').querySelector('[data-memst]'); if(!inp) return;
  const txt = inp.value.trim(), say = k => { if(st) status(st, t(k), true); };
  if(!txt){ say('memEditEmpty'); return; }
  if(!AthleteMemory.list().some(x => x.id === id)){ MEM_EDIT = null; drawAiMem(); toast(t('memEditGone'), undefined, undefined, 'delete'); return; }   // deleted (or ended) while it was being edited
  if(!AthleteMemory.edit(id, txt)){ say('memEditBad'); return; }   // refused by the same rules as a note from the chat (instructions, links, too short)
  MEM_EDIT = null; Phone.haptic(); drawAiMem(); toast(t('memEdited'), undefined, undefined, 'saved'); }
$('aiMem').addEventListener('click', e => {
  const ed = e.target.closest('[data-memed]'); if(ed){ Phone.haptic(); MEM_EDIT = ed.dataset.memed; drawAiMem(); return; }
  if(e.target.closest('[data-memcancel]')){ MEM_EDIT = null; drawAiMem(); return; }
  const sv = e.target.closest('[data-memsave]'); if(sv){ memSave(sv.dataset.memsave); return; }
  const b = e.target.closest('[data-memx]'); if(!b) return; Phone.haptic();
  const gone = AthleteMemory.remove(b.dataset.memx); if(MEM_EDIT === b.dataset.memx) MEM_EDIT = null; drawAiMem(); if(gone) toast(t('memDeleted'), t('undo'), () => { AthleteMemory.restore([gone]); drawAiMem(); }, 'delete'); });
$('aiMem').addEventListener('keydown', e => { const i = e.target.closest('[data-memin]'); if(!i) return;
  if(e.key === 'Enter' && !e.isComposing){ e.preventDefault(); memSave(i.dataset.memin); } else if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); MEM_EDIT = null; drawAiMem(); } });
// Coaches 2.0 step 4: Settings › AI › Coach Style — pick a style per coach (Default or one from the library), preview, share code, import a friend's, delete
// Learning 1.0 batch 2: Settings › AI › How Right The App Has Been (the silent scorecard; read only, nothing pushed anywhere else)
function drawScore(){ const el = $('aiScore'); if(!el || typeof AthleteScore === 'undefined') return; let s = null; try{ s = AthleteScore.summary(); }catch(e){ s = null; }
  const r = s && s.recovery, w = s && s.weight, lines = [];
  lines.push(r && r.n >= 3 ? t('scRec', { a: r.right, b: r.n, f: r.fast, s: r.slow }) : t('scRecNone'));
  lines.push(w && w.n >= 3 ? t('scW', { a: w.hit, b: w.n }) : t('scWNone'));
  const L = s && s.live && s.live.curve; if(L && L.n >= 15) lines.push(t(L.on ? 'scRest' : 'scRestOff', { a: fmt(L.now), b: fmt(L.was) }));   // the rest curve's silent test (js/athlete/livelearn.js)
  el.innerHTML = lines.map(x => `<span class="scline">${esc(x)}</span>`).join('<br>'); }
function drawAiStyle(){ const el = $('aiStyle'); if(!el || typeof Persona === 'undefined') return; const S = Persona.styles();
  const sel = coach => `<label for="sty_${coach}">${esc(t(coach === 'gym' ? 'coachGym' : 'coachFood'))}</label><select id="sty_${coach}" data-sty="${coach}"><option value="">${esc(t('styDefault'))}</option>${S.lib.map(x => `<option value="${esc(x.id)}"${S[coach] === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`
    + `<p class="hint">${esc(S[coach] ? (S.lib.find(x => x.id === S[coach]) || {}).text || '' : t(coach === 'gym' ? 'styDefGym' : 'styDefFood'))}</p>`;
  el.innerHTML = sel('food') + sel('gym')
    + (S.lib.length ? `<ul class="aimem">${S.lib.map(x => `<li><span>${esc(x.name)}<small>${esc(x.text)}</small></span><button type="button" class="aimemx" data-styshare="${esc(x.id)}" aria-label="${esc(t('styShare'))}">${svgIcon('share', 18, 2)}</button><button type="button" class="aimemx" data-styx="${esc(x.id)}" aria-label="${esc(t('memDel'))}">${svgIcon('trash', 18, 2)}</button></li>`).join('')}</ul>` : '')
    + `<label for="styCode">${esc(t('styImportT'))}</label><input id="styCode" type="text" autocomplete="off" placeholder="FS1~…"><div class="status" id="styStatus"></div><div class="actions"><button type="button" class="btn small" id="styImport">${esc(t('styImport'))}</button></div>`;
}
$('aiStyle').addEventListener('change', e => { const s = e.target.closest('[data-sty]'); if(!s) return; Phone.haptic(); Persona.pick(s.dataset.sty, s.value || null); drawAiStyle(); toast(t('stySaved'), undefined, undefined, 'saved'); });
$('aiStyle').addEventListener('click', async e => {
  const sh = e.target.closest('[data-styshare]'); if(sh){ Phone.haptic(); await Phone.copy(Persona.pack(sh.dataset.styshare)); toast(t('styCopied'), undefined, undefined, 'copy'); return; }
  const x = e.target.closest('[data-styx]'); if(x){ Phone.haptic(); Persona.removeStyle(x.dataset.styx); drawAiStyle(); return; }
  if(e.target.closest('#styImport')){ const st = $('styStatus'), r = Persona.unpack($('styCode').value);
    if(r.error){ status(st, t(r.error === 'newer' ? 'styNewer' : r.error === 'bad' && !/^FS\d+~/.test($('styCode').value.trim()) ? 'styBadCode' : 'styRefused'), true); return; }
    if(!(await ask(t('styPreview', { n: r.name, x: r.text }), t('styAdd')))) return;
    Persona.addStyle(r.name, r.text, 'import'); Phone.haptic(); drawAiStyle(); toast(t('styAdded', { n: r.name }), undefined, undefined, 'add'); }
});
chartTouch($('sWBox'));   // the Body Weight graph: touch a point
$('aiMemOpen').addEventListener('click', () => { Phone.haptic(); [...document.querySelectorAll('.overlay.open')].forEach(o => close(o.id)); location.hash = '#knows'; setTimeout(() => { const m = $('apMem'); if(m) m.scrollIntoView({ block: 'start' }); }, 400); });   // item 21: the list moved to Database › Athlete Profile
$('aiMemCopy').addEventListener('click', async () => { Phone.haptic(); await Phone.copy(AthleteMemory.exportAll()); toast(t('memCopied'), undefined, undefined, 'copy'); });
$('lateReset').addEventListener('click', () => { Phone.haptic(); LateDay.reset(); toast(t('lateResetDone'), undefined, undefined, 'rest'); });   // Coaches 2.0: the late-night question forgets the habit it learned
$('fixExport').addEventListener('click', async () => { Phone.haptic(); const f = FixLog.exportFile(); if(!f.count){ toast(t('fxNone'), undefined, undefined, 'empty'); return; }
  try{ const how = await Phone.shareFile(f.blob, f.name); toast(t(how === 'shared' ? 'fxShared' : 'fxSaved', { n: f.count }), undefined, undefined, 'backup'); }catch(e){ if(!e || e.name !== 'AbortError') toast(t('fxFail'), undefined, undefined, 'file-error'); } });   // Corrections For Review: the file goes to the share sheet, nowhere else
$('fixClear').addEventListener('click', async () => { Phone.haptic(); if(!FixLog.info().n){ toast(t('fxNone'), undefined, undefined, 'empty'); return; } if(!(await ask(t('fxAsk'), t('aiuYes')))) return; await FixLog.clear(); FixLog.draw(); toast(t('fxDone'), undefined, undefined, 'delete'); });
$('fixToggle').addEventListener('click', () => { Phone.haptic(); settings.fixLog = FixLog.on() ? false : true; Store.save('settings', settings); FixLog.draw(); });
$('aiuCopy').addEventListener('click', async () => { Phone.haptic(); await Phone.copy(AIUsage.report()); toast(t('aiuCopied'), undefined, undefined, 'copy'); });   // Coaches 4.0: the numbers as plain text to send
$('aiuReset').addEventListener('click', async () => { Phone.haptic(); if(!(await ask(t('aiuAsk'), t('aiuYes')))) return; AIUsage.reset(); AIUsage.draw(); toast(t('aiuDone'), undefined, undefined, 'delete'); });   // Athlete OS step 1: Settings › AI › Usage
$('saveSettings').addEventListener('click', () => { if(SPROV === 'shared') return; const key = $('sKey').value.trim(), model = $('sModel').value.trim(), adv = $('sModelAdv').value.trim();
  if(SPROV === 'gemini'){ if(key !== settings.geminiKey) Store.save('models', null); settings.geminiKey = key; settings.model = model || DEFAULT_MODEL; if(adv) settings.modelAdvanced = adv; else delete settings.modelAdvanced; }
  else { settings.aiKeys = { ...(settings.aiKeys || {}), [SPROV]: key }; const m = { ...(model ? { default: model } : {}), ...(adv ? { advanced: adv } : {}) };
    settings.aiModels = { ...(settings.aiModels || {}) }; if(Object.keys(m).length) settings.aiModels[SPROV] = m; else delete settings.aiModels[SPROV]; }
  settings.provider = SPROV; delete PDRAFT[SPROV];
  if(Store.save('settings', settings)) toast(t('settingsSaved'), undefined, undefined, 'saved'); aiGate(); drawAiProv(SPROV); });

document.querySelectorAll('#sLang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.v)));

$('langBack').addEventListener('click', () => close('ovLang'));   // Back keeps the language the app already uses
document.querySelectorAll('#ovLang [data-lang]').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.lang); close('ovLang'); }));

$('copyClaude').addEventListener('click', async () => {
  if(!foods.length && !meals.length && !supps.length && !fridge.length){ toast(t('nothingCopy'), undefined, undefined, 'empty'); return; }
  const txt = claudeText();
  await Phone.copy(txt); toast(t('copied'), undefined, undefined, 'copy');
});

$('exportJson').addEventListener('click', () => { Phone.download(backupBlob(), `tracker-backup-${todayKey()}.json`); ui.lastBackup = new Date().toISOString(); saveUI(); });

$('importBtn').addEventListener('click', () => { $('importInput').value=''; $('importInput').click(); });

// saved lists changed underneath the screens (Import, the online copy): read them again the way start-up does, then draw
function reloadLists(names){
  const from = { foods: () => { foods = Store.load('foods', []).map(normFood); }, meals: () => { meals = Store.load('meals', []); }, supps: () => { supps = Store.load('supps', []); }, suppLog: () => { suppLog = Store.load('suppLog', {}); },
    fridge: () => { fridge = Store.load('fridge', []); }, groc: () => { groc = Store.load('groc', []); }, dayLog: () => { dayLog = Store.load('dayLog', {}); }, days: () => { days = Store.load('days', {}); }, plans: () => { plans = Store.load('plans', {}); },
    targets: () => { targets = Store.load('targets', null); }, weights: () => { weights = Store.load('weights', {}); }, sleepLog: () => { sleepLog = Store.load('sleepLog', {}); }, combos: () => { combos = Store.load('combos', []); },
    logPhr: () => { logPhr = Store.load('logPhr', {}); }, foodFix: () => { logFix = Store.load('foodFix', {}); }, profile: () => { profile = Store.load('profile', {}); railAvatar(); }, sessions: () => { sessions = Store.load('sessions', []); }, tpls: () => { tpls = Store.load('tpls', []); },
    exCustom: () => { exCustom = cxRestore(Store.load('exCustom', [])); }, gymPlan: () => { gymPlan = Store.load('gymPlan', {}); }, active: () => { active = Store.load('active', null); }, exGear: () => { exGear = Store.load('exGear', {}); }, comeback: () => { comeback = Store.load('comeback', null); },
    muscleFlags: () => { injFlags = Store.load('muscleFlags', []); }, athleteMem: () => { if(typeof AthleteMemory !== 'undefined') AthleteMemory._reset(); } };   // the coaches read their memories again
  names.forEach(n => from[n] && from[n]());
  if(typeof RecoveryPlus !== 'undefined' && RecoveryPlus.invalidate) RecoveryPlus.invalidate();
  renderAll(); if(location.hash === '#profile' && typeof renderProfile === 'function') renderProfile();
}

// Import (V3 hardening): read → check → plan on copies (Backup.plan) → save every changed list at once (Store.saveMany: all or nothing)
// → only then put the new values on screen. A failed save changes nothing, in storage or in memory, and shows no success.
$('importInput').addEventListener('change', async e => {
  const file = e.target.files[0]; if(!file) return;
  let data;
  try{ if(file.size > 25e6) throw new Error('too big'); data = Store.upgradeBackup(JSON.parse(await file.text())); }catch(err){ toast(t('badBackup'), undefined, undefined, 'file-error'); return; }
  let p;
  try{ p = Backup.plan({ foods, meals, supps, suppLog, fridge, groc, dayLog, days, plans, targets, weights, sleepLog, combos, logPhr, foodFix: logFix, profile,
    sessions, tpls, exCustom, gymPlan, active, exGear, streak: Store.load('streak', null), athleteMem: Store.load('athleteMem', null), muscleFlags: injFlags }, data); }catch(err){ console.error('import', err); toast(t('badBackup'), undefined, undefined, 'file-error'); return; }
  if(!p.ok){ toast(t(p.reason === 'tooNew' ? 'backupTooNew' : 'badBackup'), undefined, undefined, 'file-error'); return; }
  if(p.changed.length && !Store.saveMany(Object.fromEntries(p.changed.map(k => [k, p.next[k]])))) return;   // saveMany already said it could not save
  if(Array.isArray(data.rechist) && typeof AthleteRecHist !== 'undefined') AthleteRecHist.importAll(data.rechist);   // part 2: recovery history, days you lack only
  if(data.treeLearn && typeof AthleteTree !== 'undefined' && AthleteTree.learnImport) try{ AthleteTree.learnImport(data.treeLearn); }catch(e){ console.warn('tree import', e); }
  if(Array.isArray(data.chats) && typeof AthleteChats !== 'undefined') AthleteChats.importAll(data.chats).catch(e => console.warn('chat import', e));   // the chat archive goes to the large store (additive)
  reloadLists(p.changed); toast(t('imported', { a: p.added, u: p.updated }), undefined, undefined, 'import'); AchUI.afterImport();   // achievements found in the restored history: one summary
  if(p.activeRestored) setTimeout(checkAbandoned, 1200);   // a restored live workout follows the same "left open" rule as at start-up
});

// ======================= go =======================
applyLang();

hubBoot();   // Refinements: back within 3 minutes of leaving a Gym Buddy section → that section
route();

{ const pr = Store.problems();   // V3 hardening: say once if start-up found an interrupted import or saved data it could not read
  const msg = pr.some(p => p.kind === 'rolledBack') ? 'importUndone' : pr.some(p => /^(corrupt|migration|rollbackFailed)$/.test(p.kind) && !p.again) ? 'dataProblem' : null;
  if(msg) setTimeout(() => toast(t(msg), undefined, undefined, 'file-error'), 900); }

if(!ui.setupDone) openSetup();
else { resumeLive(); setTimeout(checkAbandoned, 1200); }   // Refinement Patch 09 (#8): a live workout opens on start-up, as it was
setTimeout(() => AchUI.afterBoot(), 800);   // achievements: the first time with old history, work out what it already earned (one summary)
// (above) a workout left open for 20+ min ends by itself (4+ exercises) or asks

if('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(()=>{});

window.__ft = { openSetup, searchLocal, usuals, weightTrend, demoMatches, loadFedb, switchTab, calcTargets, backupBlob, get SHOP(){ return SHOP; }, set FEDB(v){ FEDB = v; }, goBack, matchIng, dayTotals, PAIR, GENBY, workKind, groupReadiness, recoveryWarnings, nextSuggestions, exById, EX, stockBadge, suggestFor, warmupFor, strengthChange, planFor, e1rm, goBack, defaultLoc, grocText, guessType, guessPieces, portion, validGTIN, searchLocal, claudeText, GEN, parseRecipe, AI, Store, Phone, Account };

// Settings → Your Body: sex, height, weight; offers to recalculate targets
document.querySelectorAll('#sSex button').forEach(b => b.addEventListener('click', () => setSeg('#sSex', b.dataset.v)));
$('sBodySave').addEventListener('click', async () => {
  const sx = (document.querySelector('#sSex .on') || {}).dataset?.v || null, hh = Math.round(hIn($('sH').value) || 0), w = r1(bwIn(num('sW')));
  if(sx) profile.sex = sx; if(hh > 120 && hh < 230) profile.height = hh;
  { const ag = Math.round(num('sAge') || 0); if(ag >= 13 && ag <= 100) profile.age = ag; else if($('sAge') && $('sAge').value === '') delete profile.age; }   // Coaches 3.0 B2: age (calcTargets uses it)
  saveProfile();
  if(w > 30 && w < 300){ weights[todayKey()] = w; Store.save('weights', weights); if(targets){ targets.bw = w; Store.save('targets', targets); } }
  renderAll(); drawWeigh(true); toast(t('bodySaved'), undefined, undefined, 'saved');   // the Body Weight chart sits on this page (Progress redesign, Dec 2026)
  const bw = w > 30 ? w : latestWeight() || (targets && targets.bw);
  if(bw && await ask(t('recalcQ'), t('recalcYes'), t('recalcNo'))){ const tg = calcTargets(bw, (targets && targets.goal) || 'bulk'); targets = targetsStamp(targets, { ...(targets || {}), ...tg }); Store.save('targets', targets); renderAll(); fillTargets(); toast(t('targetsSaved'), undefined, undefined, 'target'); }   // 20B: the new numbers show in the targets on this page
});
addEventListener('hashchange', () => { if(location.hash === '#settings') fillSettings(); });
$('pfGear').addEventListener('click', () => { Phone.haptic(); go('settings'); });   // 0.7.7: Settings opens from the gear on Profile
$('sBackBtn').addEventListener('click', goBack);
// 0.7.9: profile photo + name (ui.js): Settings › Photo and Name, or a tap on your circle on Profile
$('sPhotoBtn').addEventListener('click', openPhoto);
$('pfBody').addEventListener('click', e => { if(e.target.closest('[data-pfphoto]')){ Phone.haptic(); openPhoto(); } });
$('phCam').addEventListener('click', () => phPick('camera')); $('phLib').addEventListener('click', () => phPick('library'));
$('phCancel').addEventListener('click', phEnd); $('phUse').addEventListener('click', phSave); $('phDel').addEventListener('click', phRemove);
$('phName').addEventListener('change', e => phName(e.target.value));
// 0.7.9.1: place the photo with your fingers, like iPhone Contacts: one finger drags it (shared drag helper), two fingers pinch to
// zoom (1× – 4×) around the point between them, double-tap resets. Past an edge or a zoom limit it gives a little, then springs back
// so the photo always fills the circle. Drawn once per frame; only the photo's transform changes. Mouse wheel zooms on a computer.
{ const c = $('phCirc'), P = new Map(); let pin = null, raf = 0, tap = 0, tapAt = null;
  const im = () => c.querySelector('img'), still = () => { const el = im(); if(el) el.getAnimations().forEach(a => a.cancel()); };
  const rub = (v, lo, hi) => v < lo ? lo + rubber(v - lo, 80) : v > hi ? hi + rubber(v - hi, 80) : v;
  const settle = v => { const p = PCROP, el = im(); if(!p || !el) return; const from = { x: p.x, y: p.y, s: p.z }; phClamp(); phDrawCrop();   // back inside the limits, with a spring
    if(Math.abs(from.x - p.x) + Math.abs(from.y - p.y) + Math.abs(from.s - p.z) * 100 > .5) springTo(el, from, { x: p.x, y: p.y, s: p.z }, v, { damp: 1 }); };
  const pinch = () => { raf = 0; const p = PCROP; if(!p || !pin || P.size < 2) return; const [a, b] = [...P.values()];
    let z = pin.z0 * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / pin.d0; z = z < 1 ? 1 - rubber(1 - z, 2) : z > PH_ZMAX ? PH_ZMAX + rubber(z - PH_ZMAX, 4) : z;
    const mx = (a.x + b.x) / 2 - pin.cx, my = (a.y + b.y) / 2 - pin.cy;   // the point of the photo that was between the fingers stays between them
    p.z = z; p.x = mx - (pin.mx - pin.x0) * z / pin.z0; p.y = my - (pin.my - pin.y0) * z / pin.z0; phDrawCrop(true); };
  c.addEventListener('pointerdown', e => { if(!PCROP) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); try{ c.setPointerCapture(e.pointerId); }catch(x){}
    if(P.size === 2){ const [a, b] = [...P.values()], r = c.getBoundingClientRect(); still();   // read once, at the start of the pinch
      pin = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: PCROP.z, x0: PCROP.x, y0: PCROP.y, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
      pin.mx = (a.x + b.x) / 2 - pin.cx; pin.my = (a.y + b.y) / 2 - pin.cy; tap = 0; return; }
    if(P.size === 1){ if(e.timeStamp - tap < 320 && tapAt && Math.hypot(e.clientX - tapAt.x, e.clientY - tapAt.y) < 30){   // double-tap: back to the start
        tap = 0; still(); const p = PCROP, from = { x: p.x, y: p.y, s: p.z }; p.x = 0; p.y = 0; p.z = 1; phDrawCrop(); springTo(im(), from, { x: 0, y: 0, s: 1 }, null, { damp: 1 }); Phone.haptic(); }
      else { tap = e.timeStamp; tapAt = { x: e.clientX, y: e.clientY }; } } });
  c.addEventListener('pointermove', e => { if(!P.has(e.pointerId)) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if(pin && !raf) raf = requestAnimationFrame(pinch); });
  const up = e => { P.delete(e.pointerId); if(pin && P.size < 2){ pin = null; cancelAnimationFrame(raf); raf = 0; settle(null); } };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  dragger(c, { slop: 3,   // one finger: drag
    item: () => PCROP && !pin ? c : null,
    start: s => { still(); s.px = PCROP.x; s.py = PCROP.y; },
    move: s => { const p = PCROP; if(!p || pin) return; const { mx, my } = phLimits(p.z); p.x = rub(s.px + s.dx, -mx, mx); p.y = rub(s.py + s.dy, -my, my); phDrawCrop(true); },
    end: s => { if(!pin) settle({ x: s.vx, y: s.vy }); },
    multi: () => {} });   // a second finger: the drag stops where it is and the pinch takes over
  c.addEventListener('wheel', e => { if(!PCROP) return; e.preventDefault(); still(); PCROP.z *= Math.exp(-e.deltaY * .002); phDrawCrop(); }, { passive: false }); }
railAvatar();

// 0.7.7 Profile: Share a Workout opens the saved workouts list in Gym Buddy, unfolded (each row has its QR button, gym-qr)
$('pfBody').addEventListener('click', e => { if(!e.target.closest('#pfShare')) return; Phone.haptic(); if(Social.joined()) return Social.shareWin(); switchTab(0, 'gym', 'gym-lib'); });
addEventListener('hashchange', () => setTimeout(syncFab2, 0));

// Backup reminder when the app opens (iPhone can't show anything when a web app closes)
setTimeout(async () => {
  if(!ui.setupDone || ui.bkRemindOff || document.querySelector('.overlay.open')) return;   // Dec 2026: the reminder can be turned off (first setup, Settings › Your Data)
  const hasData = foods.length || Object.keys(dayLog).length || sessions.length; if(!hasData) return;
  if(OnlineCopy.fresh()) return;   // everything it would save is online already
  const last = ui.lastBackup ? new Date(ui.lastBackup).getTime() : 0, days3 = Date.now() - last >= 3 * 864e5;
  if(!days3 || ui.bkAsked === todayKey()) return; ui.bkAsked = todayKey(); saveUI();
  if(await ask(t(last ? 'bkAskOld' : 'bkAskNever', { d: last ? Math.floor((Date.now() - last) / 864e5) : 0 }), t('bkYes'), t('later'))) backupNow();
}, 1500);

// ---------- 0.6.8.2: Settings › Theme ----------
applyTheme(); drawTheme();
$('sThemeBtn').addEventListener('click', () => { drawTheme(); open('ovTheme'); });
$('thMode').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(b) pickMode(b.dataset.v); });
$('thBar').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(b) setTheme({ bar: b.dataset.v }); });   // 0.7.10.7: Status Bar (takes effect at the next launch)
$('thSw').addEventListener('click', e => { const b = e.target.closest('[data-preset]'); if(b) pickPreset(b.dataset.preset); });
$('thLooks').addEventListener('click', e => { const b = e.target.closest('[data-preset]'); if(b) pickPreset(b.dataset.preset); });   // Special Looks (Kyoto Dusk, Moon Haze)
$('thIcons').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(b) setTheme({ icons: b.dataset.v }); });   // Background Icons (normal themes only)

// ---------- 0.6.9: Settings in groups — each row opens its own page ----------
document.addEventListener('click', e => { const r = e.target.closest('[data-sp]'); if(!r) return; if(r.dataset.sp === 'ovSAI') drawScore(); if(r.dataset.sp === 'ovSUnits') drawUnits(); if(r.dataset.sp === 'ovSBody') drawWeigh(true); if(r.dataset.sp === 'ovSTime') drawTimeFmt(); if(r.dataset.sp === 'ovSSpider') drawSpiderRange(); if(r.dataset.sp === 'ovSFood') $('sFoodBody').innerHTML = foodPrefsHtml(profile.foodPrefs); if(r.dataset.sp === 'ovSBeta'){ $('betaTxt').textContent = Profiler.text(); $('betaMsg').textContent = ''; } if(r.dataset.sp === 'ovSAbout') $('sAboutVer').textContent = 'Food Tracker · Gym Buddy · v' + VERSION; if(r.dataset.sp === 'ovSBody' || r.dataset.sp === 'ovSAI') fillSettings(); if(r.dataset.sp === 'ovSAI') aiGuide(); if(r.dataset.sp === 'ovSAcc') Acc.draw(); if((r.dataset.sp === 'ovSAcc' || r.dataset.sp === 'ovSAI') && Server.signedIn()) Acc.update(); open(r.dataset.sp); });
function drawUnits(){ const u = UN(); setSeg('#unW', u.w); setSeg('#unH', u.h); setSeg('#unF', u.f);
  document.querySelectorAll('[data-sp="ovSUnits"] .sv').forEach(s => s.textContent = `${u.w} · ${u.h === 'ft' ? 'ft' : 'cm'} · ${u.f}`); }
[['unW', 'w'], ['unH', 'h'], ['unF', 'f']].forEach(([id, k]) => $(id).addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b) return;
  ui.units = { ...UN(), [k]: b.dataset.v }; saveUI(); drawUnits(); fillSettings(); renderAll(); }));
drawUnits();
// V3: Settings › Customize › Time Format. Saved in ui (device setting); only what is shown changes, never a stored time.
['input', 'change'].forEach(ev => document.addEventListener(ev, e => { const i = e.target; if(i && i.matches && i.matches('.wptime input')){ const sp = i.closest('.wptime').firstElementChild; if(sp !== i) sp.textContent = fmtClock(i.value) || '--:--'; } }));
function drawTimeFmt(){ const m = ui.timeFmt === '12' || ui.timeFmt === '24' ? ui.timeFmt : 'system'; setSeg('#tmF', m);
  $('sTimeVal').textContent = t(m === '12' ? 'tm12' : m === '24' ? 'tm24' : 'tmSys'); }
$('tmF').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b) return; if(b.dataset.v === 'system') delete ui.timeFmt; else ui.timeFmt = b.dataset.v;
  saveUI(); drawTimeFmt(); syncClocks(); renderAll(); });
drawTimeFmt();
// Settings › Customize › Workouts Chart Period: the sets the Workouts spider counts (device setting in ui.ghSets; nothing stored changes)
function drawSpiderRange(){ const m = ghSetsRange(); setSeg('#spR', m); $('sSpiderVal').textContent = t(m === 'all' ? 'ghRangeA' : m === 'year' ? 'spYear' : m === 'week' ? 'spWeek' : 'spMonth'); }
$('spR').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b) return; ui.ghSetsMo = 1; ui.ghSets = b.dataset.v; saveUI(); drawSpiderRange(); renderGymHub(); });
// Dec 2026 (owner): the spider shows monthly sets; a Weekly choice left from the old tile pill moves to Monthly once (a later Weekly pick in Settings stays)
if(!ui.ghSetsMo){ if(ui.ghSets === 'week') ui.ghSets = 'month'; ui.ghSetsMo = 1; saveUI(); }
drawSpiderRange();

// 0.6.9.3: Customize › Use the app for (also asked at first launch)
$('sUse').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b) return; ui.gymFirst = b.dataset.v === 'gym'; delete ui.tabs; saveUI(); applyTabOrder(); toast(t(ui.gymFirst ? 'useGymOn' : 'useBothOn'), undefined, undefined, 'info'); });
// Settings › Tabs › Inventory (Petros): off = the Inventory and Groceries pills and tiles in Food Library are greyed out (Recipes always stay)
$('sKitchen').addEventListener('change', e => { ui.noKitchen = !e.target.checked; if(!ui.noKitchen) delete ui.noKitchen; saveUI(); applyTabOrder(); markRail(tabOf(location.hash.slice(1))); renderAll(); });   // Refinements #4: stock and fridge bits appear or vanish at once
applyTabOrder();

$('sFoodBody').addEventListener('click', e => { const c = e.target.closest('.fpchips button'); if(c){ c.classList.toggle('on'); Phone.haptic(); } });
$('sFoodSave').addEventListener('click', () => { saveFoodPrefs(readFoodPrefs($('sFoodBody'))); toast(t('fpSaved'), undefined, undefined, 'saved'); close('ovSFood'); });

// 0.7.4.3: the shared coach chat (js/coach.js)
Coach.init(); aiGate(); pillsBoot();   // and greys out the AI controls when there is no key

// beta profiler: Settings › User Profile (Beta) › Export (js/profiler.js); it records on its own, the person only exports
$('betaExport').addEventListener('click', async () => { const r = await Profiler.exportFile(); if(r !== 'cancelled') $('betaMsg').textContent = t('betaDone'); });
if(typeof Profiler !== 'undefined') setTimeout(() => Profiler.tickIdle('open'), 8000);   // well after start-up, and only when the phone is idle
// Learning 1.0 batch 5: guided free AI key setup. No key for any provider → Settings › AI shows Gemini (free) with its steps open;
// a pasted Gemini key (AIza…) is tested (and kept, as Test Key does) at once. aiSetup(): a coach's "Set Up Free AI" button.
function aiGuide(){ const any = AI.hasKey() || Object.values(settings.aiKeys || {}).some(Boolean) || !!settings.geminiKey; if(any) return;
  if(Server.on()){ drawAiProv('shared'); return; }   // no key needed: sign in instead
  drawAiProv('gemini'); const d = $('ovSAI').querySelector('details.guide'); if(d) d.open = true; }
{ let pT = 0; $('sKey').addEventListener('input', () => { clearTimeout(pT); const v = $('sKey').value.trim();
    if(SPROV === 'gemini' && /^AIza[\w-]{30,}$/.test(v) && v !== settings.geminiKey) pT = setTimeout(() => $('testKey').click(), 400); }); }
function aiSetup(){ try{ if(typeof Coach !== 'undefined') Coach.minimize(); }catch(e){} document.querySelectorAll('.overlay.open').forEach(o => close(o.id));
  openSettings(); setTimeout(() => { const b = document.querySelector('[data-sp="ovSAI"]'); if(b) b.click(); }, 60); }
// Learning 1.0 batch 5: Settings › AI › Test The Coaches (CoachExam). One run at a time; Stop ends it between questions. The result stays
// on screen until the window closes; nothing is saved.
{ let ctl = null;
  const exDraw = (r, why) => { const el = $('exOut'); if(!el) return; if(!r){ el.innerHTML = why ? esc(why) : ''; return; }
    el.innerHTML = `<b>${esc(r.n < (r.total || r.n) ? t('exStopped', { n: r.n }) + ' ' : '')}${esc(t('exResult', { a: r.ok, b: r.n }))}</b>`
      + (r.fails.length ? `<details class="guide"><summary>${esc(t('exFailsT'))} (${r.fails.length})</summary><ol class="steps">${r.fails.map(f => `<li>${esc(f.q)}<br><small>${esc(f.why)}</small></li>`).join('')}</ol></details>` : '')
      + ((r.trees || []).length ? `<details class="guide"><summary>${esc(t('exTreeT'))}</summary><ol class="steps">${r.trees.map(x => `<li>${esc(x.q)}<br><small>${esc(t('exOpened', { l: x.open.join(', ') || t('exNone') }))}${x.need.length ? '<br>' + esc(t('exNeeded', { l: x.need.join(', ') })) : ''}</small></li>`).join('')}</ol></details>` : ''); };
  $('exStart') && $('exStart').addEventListener('click', async () => { Phone.haptic(); const b = $('exStart');
    if(ctl){ ctl.abort(); return; }
    if(Acc.inUse()){ exDraw(null, t('exOwnKey')); return; }   // a run asks more than one person's share of a day
    if(typeof CoachExam === 'undefined' || !AI.hasKey()){ exDraw(null, t('exNeedKey')); return; }
    ctl = new AbortController(); b.textContent = t('exStop'); exDraw(null, '');
    try{ const r = await CoachExam.run({ signal: ctl.signal, onStep: (i, n) => { const el = $('exOut'); if(el) el.innerHTML = AI.dots(t('exStep', { i: i + 1, n })); } });
      if(r.stop){ exDraw(null, AI.friendly(r.stop)); } else exDraw(r); }
    catch(e){ exDraw(null, AI.friendly(e)); }
    finally{ ctl = null; b.textContent = t('exStart'); } }); }

// the server, last: finishes a Google sign-in that just came back, then asks how much of the shared AI is left (js/account.js). Nothing happens without a server.
Acc.boot();
