// Athlete Profile part 6 · the visible page (owner, 2026-12-08): Food Library › Athlete Profile (#knows; the old "About You" page grew into it).
// Food Track · Gym Buddy — plain browser script, after thinks.js. Top: "Your Info", the plain facts the user types (age, sex, height, experience,
// where they train, injuries and limits, food rules); weight, goal and training days are shown with where to change them. Below: what the app
// worked out about them (CoachThinks, with Correct It and Not Right). Between them (item 21): What You Told the Coaches (#apMem, drawAiMem in
// wire/08), moved here from Settings › AI. Every change is saved at once through saveProfile() / saveFoodPrefs() — no
// Save button to forget. Never intimate questions (stress, mood): those come only from a watch or band.

const ProfileUI = (() => {
  const T_ = (k, o) => typeof t === 'function' ? t(k, o) : k;
  const E = s => typeof esc === 'function' ? esc(String(s)) : String(s).replace(/[&<>"]/g, '');
  const $id = id => document.getElementById(id);
  const seg = (name, opts, on) => `<div class="seg apseg" role="radiogroup" data-ap="${name}">${opts.map(([v, k]) => `<button type="button" data-v="${v}" role="radio" aria-checked="${on === v}" class="${on === v ? 'on' : ''}">${E(T_(k))}</button>`).join('')}</div>`;

  function shell(){ const el = $id('knowsView'); if(!el) return null;
    if(!$id('apForm')){ el.insertAdjacentHTML('afterbegin', '<section id="apForm" class="apform"></section>'); }   // index.html has it (item 21: with What You Told the Coaches under it)
    if(!$id('knowsThinks')) el.insertAdjacentHTML('beforeend', '<div id="knowsThinks"></div>');
    return el; }
  function render(){ const el = shell(); if(!el || typeof AthleteProfile === 'undefined') return;
    const p = typeof profile !== 'undefined' && profile ? profile : {}, v = AthleteProfile.visible(), f = AthleteProfile.filled();
    const goal = v.goal ? T_({ cut: 'gCut', bulk: 'gBulk', recomp: 'gRecomp' }[v.goal]) : T_('apNotSet');
    const w = v.weightKg ? (typeof bwOut === 'function' ? bwOut(v.weightKg) : v.weightKg) + ' ' + (typeof bwU === 'function' ? bwU() : 'kg') : T_('apNotSet');
    $id('apForm').innerHTML = `<h2 class="thkh">${E(T_('apTitle'))}</h2><p class="hint">${E(T_('apIntro'))}</p>`
      + `<p class="hint apfill">${E(T_('apFilled', { n: f.n, m: f.of }))}</p>`
      + `<h3 class="sect">${E(T_('apYou'))}</h3>`
      + `<label for="apAge">${E(T_('apAge'))}</label><input id="apAge" type="number" inputmode="numeric" min="13" max="100" value="${v.age || ''}" autocomplete="off">`
      + `<label>${E(T_('apSex'))}</label>${seg('sex', [['m', 'suMale'], ['f', 'suFemale']], v.sex)}`
      + `<label for="apH">${E(T_('apHeight'))}</label><input id="apH" ${typeof UN === 'function' && UN().h === 'ft' ? 'type="text" placeholder="5\'10"' : 'type="number" inputmode="decimal" placeholder="cm"'} value="${E(typeof hOut === 'function' ? hOut(p.height) : (p.height || ''))}" autocomplete="off">`
      + `<div class="apro"><span>${E(T_('apWeight'))}</span><b>${E(w)}</b><small>${E(T_('apWeightWhere'))}</small></div>`
      + `<div class="apro"><span>${E(T_('apGoal'))}</span><b>${E(goal)}</b><small>${E(T_('apGoalWhere'))}</small></div>`
      + `<h3 class="sect">${E(T_('apTraining'))}</h3>`
      + `<label>${E(T_('apExp'))}</label>${seg('exp', [['new', 'apExpNew'], ['mid', 'apExpMid'], ['some', 'apExpSome'], ['years', 'apExpYears']], v.experience)}`
      + `<label>${E(T_('apWhere'))}</label>${seg('at', [['gym', 'apAtGym'], ['home', 'apAtHome'], ['both', 'apAtBoth']], v.trainAt)}`
      + `<div class="apro"><span>${E(T_('apDays'))}</span><b>${E(v.trainDays ? T_('apDaysN', { n: v.trainDays }) : T_('apNotSet'))}</b><small>${E(T_('apDaysWhere'))}</small></div>`
      + (typeof Away !== 'undefined' ? `<div class="apro"><span>${E(T_('awTitle'))}</span><button type="button" class="btn small" data-away>${E(T_(Away.now() ? 'awDetails' : 'awSet'))}</button><small>${E(Away.now() ? T_('awOnQ', { d: Away.day(Away.now().from) }) : T_('awProfSub'))}</small></div>` : '')
      + `<label for="apLim">${E(T_('apLimits'))}</label><textarea id="apLim" rows="2" maxlength="200" placeholder="${E(T_('apLimitsPh'))}">${E(v.limits)}</textarea><p class="hint">${E(T_('apLimitsHint'))}</p>`
      + `<h3 class="sect">${E(T_('apFood'))}</h3><div id="apFood">${typeof foodPrefsHtml === 'function' ? foodPrefsHtml(p.foodPrefs) : ''}</div>`;
    if(typeof drawAiMem === 'function') drawAiMem();   // item 21: What You Told the Coaches lives on this page now (one screen for what the app knows)
    if(typeof CoachThinks !== 'undefined') CoachThinks.render();
  }
  const save = () => { if(typeof saveProfile === 'function') saveProfile(); if(typeof AthleteContext !== 'undefined' && AthleteContext._clear) AthleteContext._clear(); };
  const fill = () => { const f = AthleteProfile.filled(), n = document.querySelector('#apForm .apfill'); if(n) n.textContent = T_('apFilled', { n: f.n, m: f.of }); };
  function wire(){ const el = $id('knowsView'); if(!el || el.dataset.apw) return; el.dataset.apw = '1';
    el.addEventListener('click', e => {
      const b = e.target.closest('.apseg button'); if(b){ const box = b.closest('.apseg'), k = box.dataset.ap, val = b.dataset.v, P = profile;
        if(typeof Phone !== 'undefined') Phone.haptic();
        const field = { sex: 'sex', exp: 'expSelf', at: 'trainAt' }[k]; if(!field) return;
        if(P[field] === val) delete P[field]; else P[field] = val;   // tapping the chosen one again clears it
        box.querySelectorAll('button').forEach(x => { const on = x.dataset.v === P[field]; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); });
        save(); fill(); return; }
      const c = e.target.closest('#apFood .fpchips button'); if(c){ c.classList.toggle('on'); if(typeof Phone !== 'undefined') Phone.haptic(); if(typeof saveFoodPrefs === 'function') saveFoodPrefs(readFoodPrefs($id('apFood'))); save(); }
    });
    el.addEventListener('change', e => { const P = profile, id = e.target.id;
      if(id === 'apAge'){ const a = Math.round(+e.target.value); if(a >= 13 && a <= 100) P.age = a; else if(!e.target.value) delete P.age; else { e.target.value = P.age || ''; return; } }
      else if(id === 'apH'){ const cm = typeof hIn === 'function' ? hIn(e.target.value) : +e.target.value; if(cm >= 100 && cm <= 250) P.height = Math.round(cm); else if(!e.target.value) delete P.height; else { e.target.value = typeof hOut === 'function' ? hOut(P.height) : P.height || ''; return; } }
      else if(id === 'apLim'){ const s = e.target.value.replace(/\s+/g, ' ').trim().slice(0, 200); if(s) P.limits = s; else delete P.limits; if(typeof RecoveryPlus !== 'undefined' && RecoveryPlus.invalidate) RecoveryPlus.invalidate(); }
      else if(e.target.closest('#apFood')){ if(typeof saveFoodPrefs === 'function') saveFoodPrefs(readFoodPrefs($id('apFood'))); }
      else return;
      save(); fill(); });
  }
  if(typeof document !== 'undefined') wire();
  return { render, wire };
})();
