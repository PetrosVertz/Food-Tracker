// Coaches 2.0 step 3 · the late-night "which day?" bubble (owner, 2026-12-01, OWNER_NOTES).
// Food Track · Gym Buddy — plain browser script, after actions.js. Between 00:00 and 05:00 the first food logged for "today" asks:
// "Is this food for…" with two pills, Yesterday (Mon) and Today (Tue), and a back arrow. Back (or a tap outside) cancels: nothing stays logged.
//   • One pill is pre-selected as the likely answer (logged or chatted within the last 2 h → Yesterday; quiet for hours and 04:00–05:00 → Today).
//     It never logs on its own: only a tap on a pill does.
//   • The answer is remembered for that late-night session (later foods follow it without asking) until the user has been away > 2 hours.
//   • Habit: always Today after some hour (3+ answers, no Yesterday) → it stops asking from that hour; always Yesterday at 04:00 (night shift)
//     → the window stretches to 06:00. Settings › AI › Ask Me Again clears what it learned.
//   • Skipped when it is obvious: the diary shown is not today (already viewing yesterday), or an existing entry was edited (not added).
// How it covers EVERY logging path (Quick Add, search, barcode, Fill My Macros, Copy Yesterday, saved meals, Food Coach): it listens to the one
// diary save (Store.onChange 'dayLog', new entries for today) instead of being called by each path. The entries are already saved when it asks;
// Yesterday moves them, Back removes them, so the end state is exactly "logged on that day" or "nothing logged" (one diary save each).
// Saved in profile.lateDay (synced, in backups; "yours win" on import): { s: { pick: 'y' | 't', at, last }, h: { <hour>: { y, t } } }.

const LateDay = (() => {
  const GRACE = 2 * 36e5;
  let open = null, busy = false;
  const P = () => (typeof profile !== 'undefined' && profile) ? profile : null;
  const rec = () => { const p = P(); if(!p) return null; if(!p.lateDay || typeof p.lateDay !== 'object') p.lateDay = { s: null, h: {} }; if(!p.lateDay.h) p.lateDay.h = {}; return p.lateDay; };
  const save = () => { try{ if(typeof saveProfile === 'function') saveProfile(); }catch(e){} };
  const addD = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const wd = d => new Date(d + 'T12:00:00').toLocaleDateString(typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'short' });

  // the window and the habit (pure, for tests): until which hour it asks, and whether this hour is one it learned to skip
  function windowEnd(h){ const y = (h && h[4] && h[4].y) || 0, t_ = (h && h[4] && h[4].t) || 0; return y >= 3 && !t_ ? 6 : 5; }
  function skipFrom(h){ for(let hr = 0; hr < 6; hr++){ if(!(h && h[hr] && (h[hr].y || h[hr].t))) continue; let y = 0, t_ = 0; for(let k = hr; k < 6; k++){ y += (h && h[k] && h[k].y) || 0; t_ += (h && h[k] && h[k].t) || 0; } if(t_ >= 3 && !y) return hr; } return 99; }
  function shouldAsk(now, r){ const d = new Date(now), hr = d.getHours(); r = r || { h: {} };
    if(hr >= windowEnd(r.h) || hr >= skipFrom(r.h)) return false;
    return !(r.s && r.s.last && now - r.s.last <= GRACE); }   // the session's answer still holds
  // the likely answer: something logged or a coach chat in the last 2 h → Yesterday; quiet for hours and 04:00 or later → Today
  function likely(now, lastActive){ const hr = new Date(now).getHours(); if(lastActive && now - lastActive <= GRACE) return 'y'; return hr >= 4 ? 't' : 'y'; }

  function lastActive(now){ let a = 0; const r = rec(); if(r && r.s && r.s.last) a = r.s.last;
    try{ if(typeof AthleteChats !== 'undefined' && Store.big){ ['chef', 'gym'].forEach(id => { const m = Store.big.get('chatmeta:' + id); if(m && m.last > a) a = m.last; }); } }catch(e){}
    return a; }

  // new entries for today were just saved: ask, or follow the session's answer
  function onSave(name, ch, how){
    if(name !== 'dayLog' || how !== 'save' || busy || !ch || !ch.added || !ch.added.length || typeof todayKey !== 'function') return;
    if(typeof navigator !== 'undefined' && navigator.webdriver && !(typeof window !== 'undefined' && window.__lateDayTest)) return;   // automated test browsers (the other e2e tests run at any hour); tools/lateday-e2e.js opts in
    const now = Date.now(), today = todayKey(), r = rec(); if(!r) return;
    const ids = ch.added.map(([k]) => k).filter(k => k.startsWith(today + '/')).map(k => k.slice(today.length + 1)); if(!ids.length) return;
    if(typeof curDay !== 'undefined' && curDay !== today) return;   // viewing another day: obvious
    const hr = new Date(now).getHours(); if(hr >= 6) return;
    if(r.s && r.s.last && now - r.s.last <= GRACE){ r.s.last = now; save(); if(r.s.pick === 'y') setTimeout(() => move(ids, today), 0); return; }   // the session follows its answer
    if(!shouldAsk(now, r)) return;
    if(open){ open.ids.push(...ids); return; }   // more foods while the bubble is up: the same answer for all
    setTimeout(() => show(ids, today, likely(now, lastActive(now))), 0);
  }
  function move(ids, today){
    const L = dayLog[today] || [], es = L.filter(e => ids.includes(e.id)); if(!es.length) return;
    const y = addD(today, -1); busy = true;
    try{ dayLog[today] = L.filter(e => !ids.includes(e.id)); (dayLog[y] = dayLog[y] || []).push(...es); if(!dayLog[today].length) delete dayLog[today]; saveLog(); }finally{ busy = false; }
    try{ renderAll(); }catch(e){}
  }
  function drop(ids, today){ busy = true; try{ dayLog[today] = (dayLog[today] || []).filter(e => !ids.includes(e.id)); if(!dayLog[today].length) delete dayLog[today]; saveLog(); }finally{ busy = false; } try{ renderAll(); }catch(e){} }
  function answer(pick){
    const o = open; if(!o) return; close_(); const r = rec(), now = Date.now(), hr = new Date(now).getHours();
    if(pick === 'back'){ drop(o.ids, o.today); try{ toast(t('ldCancelled'), undefined, undefined, 'remove'); }catch(e){} return; }
    const k = r.h[hr] = r.h[hr] || { y: 0, t: 0 }; k[pick]++;
    r.s = { pick, at: now, last: now }; save();
    if(pick === 'y') move(o.ids, o.today);
    try{ Phone.haptic(); toast(t(pick === 'y' ? 'ldToY' : 'ldToT', { d: wd(pick === 'y' ? addD(o.today, -1) : o.today) }), undefined, undefined, 'calendar'); }catch(e){}
  }
  function show(ids, today, pre){
    if(typeof document === 'undefined') return;
    open = { ids: ids.slice(), today };
    const y = addD(today, -1), el = document.createElement('div'); el.className = 'ldwrap'; el.id = 'lateDay';
    el.innerHTML = `<div class="ldbub" role="dialog" aria-modal="true" aria-labelledby="ldT"><button type="button" class="ldback" data-ld="back" aria-label="${esc(t('back'))}">${svgIcon('back', 20, 2.2)}</button>`
      + `<b id="ldT">${esc(t('ldQ'))}</b><div class="ldpills"><button type="button" class="ldpill${pre === 'y' ? ' on' : ''}" data-ld="y">${esc(t('ldY', { d: wd(y) }))}</button>`
      + `<button type="button" class="ldpill${pre === 't' ? ' on' : ''}" data-ld="t">${esc(t('ldT', { d: wd(today) }))}</button></div></div>`;
    el.addEventListener('click', e => { const b = e.target.closest('[data-ld]'); if(b){ answer(b.dataset.ld); return; } if(!e.target.closest('.ldbub')) answer('back'); });
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
    const f = el.querySelector('.ldpill.on') || el.querySelector('.ldpill'); try{ f.focus({ preventScroll: true }); }catch(e){}
  }
  function close_(){ open = null; const el = document.getElementById('lateDay'); if(el) el.remove(); }
  function reset(){ const p = P(); if(!p) return; delete p.lateDay; save(); }
  if(typeof Store !== 'undefined' && Store.onChange) Store.onChange(onSave);
  return { shouldAsk, likely, windowEnd, skipFrom, reset, isOpen: () => !!open, _answer: answer };
})();
