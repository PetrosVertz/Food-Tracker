// Food Track · Gym Buddy — plain browser script. Coaches 3.0 B7: optional cycle tracking (private, off by default).
// Saved in the profile as profile.cycle = { on: true|false, starts: ['YYYY-MM-DD', … the last 12 period start days], len: 21-45 (the usual
// length the user typed; the starts' own average wins once there are 3 of them) }. Only the user turns it on (Settings › Body, shown when the
// profile says female) and only the user changes it; Delete Cycle Data removes it all.
// What it is used for, quietly: on the days a period is near or has just started, the coaches are told that weigh-ins can read high from water
// (so they do not treat a jump as fat or change targets because of it) and that energy can be lower; the weight / target check-ins wait.
// On the other days nothing about it is sent anywhere. The coaches never bring it up; it is never shown on About You or in a share.
// AthleteCycle.now() → null or { day, len, phase: 'period' (days 1-5) | 'before' (the last 7 days, and a late period) | 'mid' };
// null when off, not female, damaged, or the last start is too old to say (more than 10 days past the expected next one).
const AthleteCycle = (() => {
  const DAY = 864e5, KEEP = 12;
  const dk = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const today = () => typeof todayKey === 'function' ? todayKey() : dk(new Date());
  const days = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / DAY);
  const P = () => typeof profile !== 'undefined' && profile ? profile : null;
  const T_ = (k, o) => typeof t === 'function' ? t(k, o) : k;
  const okD = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(new Date(d + 'T12:00:00'));
  const save = () => { try{ if(typeof saveProfile === 'function') return saveProfile() !== false; }catch(e){ return false; } return true; };

  function rec(){ const c = (P() || {}).cycle; return c && typeof c === 'object' ? c : null; }
  // the start days that make sense (real dates, not in the future, sorted, at most 12)
  function starts(){ const c = rec(), td = today(); return c && Array.isArray(c.starts) ? [...new Set(c.starts.filter(d => okD(d) && d <= td))].sort().slice(-KEEP) : []; }
  function length(){ const s = starts(), gaps = []; for(let i = 1; i < s.length; i++){ const g = days(s[i - 1], s[i]); if(g >= 18 && g <= 60) gaps.push(g); }
    if(gaps.length >= 2){ const l = gaps.slice(-6), a = Math.round(l.reduce((x, y) => x + y, 0) / l.length); if(a >= 21 && a <= 45) return a; }
    const n = Math.round(+((rec() || {}).len)); return n >= 21 && n <= 45 ? n : 28; }
  function on(){ const p = P(), c = rec(); return !!(p && p.sex === 'f' && c && c.on === true); }
  function now(){ if(!on()) return null; const s = starts(); if(!s.length) return null;
    const len = length(), d = days(s[s.length - 1], today()); if(d < 0 || d > len + 10) return null; const day = d + 1;
    return { day, len, phase: day <= 5 ? 'period' : day >= len - 6 ? 'before' : 'mid' }; }
  // the days the weight / target check-ins wait (a weigh-in can read high from water)
  const quiet = () => { const n = now(); return !!n && n.phase !== 'mid'; };
  // for the coaches: one line on those days only, nothing on the others
  function aiLine(){ const n = now(); if(!n || n.phase === 'mid') return '';
    return `Private (the user turned on cycle tracking; never mention it or ask about it unless they bring it up first): ${n.phase === 'period' ? 'their period started in the last few days' : 'their period is due within about a week'}. `
      + 'Weigh-ins often read 0.5-2 kg higher from water around now: do not treat a jump as fat gain or change targets because of it. Energy can be lower: keep their plan; if they say they feel low, a lighter option is fine.'; }

  // ---- changes (the user's own, from Settings) ----
  function set(fn){ const p = P(); if(!p) return false; const was = p.cycle ? JSON.parse(JSON.stringify(p.cycle)) : undefined;
    p.cycle = Object.assign({ on: false, starts: [] }, p.cycle && typeof p.cycle === 'object' ? p.cycle : {}); if(!Array.isArray(p.cycle.starts)) p.cycle.starts = []; fn(p.cycle);
    if(!save()){ if(was) p.cycle = was; else delete p.cycle; return false; } return true; }
  const setOn = b => set(c => { c.on = !!b; });
  // a start day: within 10 days of the latest one it corrects it, otherwise it is a new one
  function setStart(d){ if(!okD(d) || d > today() || days(d, today()) > 366) return false;
    return set(c => { const s = starts(), last = s[s.length - 1]; let l = s; if(last && Math.abs(days(last, d)) <= 10) l = s.slice(0, -1); c.starts = [...new Set(l.concat([d]))].sort().slice(-KEEP); }); }
  function setLen(n){ n = Math.round(+n); if(!(n >= 21 && n <= 45)) return set(c => { delete c.len; }); return set(c => { c.len = n; }); }
  function del(){ const p = P(); if(!p || !p.cycle) return true; const was = p.cycle; delete p.cycle; if(!save()){ p.cycle = was; return false; } return true; }

  // ---- Settings › Body: the box (only when Female is picked) ----
  const $_ = id => typeof document !== 'undefined' && document.getElementById ? document.getElementById(id) : null;
  function draw(){ const box = $_('cycBox'); if(!box) return; const sx = document.querySelector('#sSex .on'), fem = (sx ? sx.dataset.v : (P() || {}).sex) === 'f';
    box.classList.toggle('hide', !fem); const c = rec(), isOn = !!(c && c.on === true), s = starts();
    $_('cycOn').checked = isOn; $_('cycMore').classList.toggle('hide', !isOn); $_('cycLast').value = s.length ? s[s.length - 1] : ''; $_('cycLast').max = today();
    $_('cycLen').value = c && +c.len >= 21 && +c.len <= 45 ? c.len : ''; $_('cycDel').classList.toggle('hide', !c);
    const n = now(); $_('cycNow').textContent = n ? T_('cycNow', { d: n.day, l: n.len }) : ''; }
  function wire(){ if(!$_('cycBox')) return;
    $_('cycOn').addEventListener('change', e => { if(!setOn(e.target.checked)) e.target.checked = !e.target.checked; draw(); });
    $_('cycLast').addEventListener('change', e => { if(e.target.value && !setStart(e.target.value) && typeof toast === 'function') toast(T_('cycBad'), undefined, undefined, 'date'); draw(); });
    $_('cycLen').addEventListener('change', e => { setLen(e.target.value); draw(); });
    $_('cycToday').addEventListener('click', () => { if(typeof Phone !== 'undefined' && Phone.haptic) Phone.haptic(); if(setStart(today()) && typeof toast === 'function') toast(T_('cycSaved'), undefined, undefined, 'saved'); draw(); });
    $_('cycDel').addEventListener('click', async () => { if(typeof ask === 'function' && !(await ask(T_('cycDelQ'), T_('cycDelYes')))) return; if(del() && typeof toast === 'function') toast(T_('cycDeleted'), undefined, undefined, 'delete'); draw(); });
    document.querySelectorAll('#sSex button').forEach(b => b.addEventListener('click', () => setTimeout(draw, 0))); }
  if(typeof document !== 'undefined' && document.getElementById) wire();
  return { now, on, quiet, aiLine, starts, length, setOn, setStart, setLen, del, draw };
})();
