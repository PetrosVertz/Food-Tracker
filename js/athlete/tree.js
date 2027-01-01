// Athlete Tree (docs/athlete-tree/PLAN.md; owner, 1 Jan 2027): everything the app knows about the person, as branches a coach opens one by one,
// instead of one long sheet sent with every question. Plain code, no AI, read-only: nothing is saved here and nothing is worked out twice — every branch
// reads the module that owns its facts (sessions, RecoveryPlus, CoachCharts, AthleteStyle, AthleteMemory, Away …).
// Food Track · Gym Buddy — plain browser script, after supervisor.js and picture.js.
//
// A branch has four layers (owner: "20 kg is the main one, with the sub info that he used to do 10 and climbed to 20 in 3 weeks"):
//   now     one line, the current value only. Shown for every branch on the Map. Usual recent level, never one odd workout.
//   story   how it got here: start, climb, stalls, breaks, best
//   detail  the records themselves, by date
//   links   other branches that explain it
//
//   Ids: 'progress', 'rank' … and, with a name behind a colon, 'exercise:Bench press', 'muscle:chest', 'workouts:Pull A', 'workouts:2026-11-16'.
//   find(id) → { id, key, arg } | null (exact id or a name close enough)     open(ids, { text, mode }) → { text, ids, chars, missing }
//   map({ skip }) → the Map: one line per branch                             kids(key) → the names a branch can open ('exercise' → the exercises they do)
//   story(exId) → the exercise story as data (also for the graphs)           add(key, node) → one more branch (the other files of the tree)
//   NOT in the tree, on purpose (owner): friends, posts, comments, leaderboards, and any key or password.

const AthleteTree = (() => {
  const G = n => { try{ return (0, eval)(n); }catch(e){ return undefined; } }, DAY = 864e5;
  const today = () => { const f = G('todayKey'); return typeof f === 'function' ? f() : new Date().toLocaleDateString('en-CA'); };
  const at = d => new Date(String(d).slice(0, 10) + 'T12:00:00').getTime(), gap = (a, b) => Math.round((at(b) - at(a)) / DAY);
  const ago = d => { const n = gap(d, today()); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 21 ? `${n} days ago` : `${Math.round(n / 7)} weeks ago`; };
  const r1 = v => Math.round(v * 10) / 10, nm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), on = (o, f, ...a) => { const m = G(o); return m && typeof m[f] === 'function' ? m[f](...a) : undefined; };
  const en = id => { const f = G('exById'), x = typeof f === 'function' ? f(id) : null; return (x && x.en) || id; };
  const ses = () => (G('sessions') || []).filter(s => s && s.start && Array.isArray(s.exercises)).slice().sort((a, b) => String(a.start).localeCompare(String(b.start)));
  const sday = s => s.date || String(s.start).slice(0, 10), tool = (n, a) => { const r = on('AthleteTools', 'read', n, a || {}); return typeof r === 'string' ? r : ''; }, pack = (n, ...a) => { const P = (G('GymIntel') || {}).pack; return P && P[n] ? P[n](...a) || '' : ''; }, part = id => on('AthleteContext', 'part', id) || '';
  const first = (s, n) => { const l = String(s || '').split('\n')[0]; if(l.length <= n) return l; const c = l.slice(0, n), i = Math.max(c.lastIndexOf('; '), c.lastIndexOf('. '), c.lastIndexOf(', ')); return (i > n / 2 ? c.slice(0, i) : c) + ' …'; };

  // ---------------------------------------------------------------- one exercise: now, story, detail
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], why = { travel: 'travelling', sick: 'sick', break: 'a break' };
  const BREAK_D = 14, STALL_D = 28;
  const unit = id => { const f = k => { const g = G(k); return typeof g === 'function' && g(id); }; return f('isHold') ? 'hold' : f('gymBwDash') ? 'bw' : 'kg'; };
  const setTx = (id, t) => { const u = unit(id), w = +t.w || 0; return u === 'hold' ? `${w ? w + ' kg ' : ''}${+t.r} s` : w ? `${u === 'bw' && !(G('gymIsAssist') || (() => 0))(id) ? '+' : ''}${w} kg x ${+t.r}${(G('gymIsAssist') || (() => 0))(id) ? ' (help from the machine: less is stronger)' : ''}` : `${+t.r} reps`; };
  let SC = { k: '', m: new Map() };
  function story(id){ const S = G('sessions') || [], z = S[S.length - 1] || {}, k = [S.length, z.id, z.vol, today(), JSON.stringify(on('AthleteState', 'versions') || '')].join('|'); if(SC.k !== k) SC = { k, m: new Map() }; if(SC.m.has(id)) return SC.m.get(id); const v = story_(id); SC.m.set(id, v); return v; }
  function story_(id){ const H = G('exHistory'); if(typeof H !== 'function') return null; const all = H(id) || [], full = all.filter(h => !h.light), L = full.length ? full : all; if(!L.length) return null;
    const u = unit(id), val = h => u === 'hold' || !(h.e1 > 0) ? +h.top.r || 0 : h.e1, v = L.map(val), last = all[all.length - 1];
    // now = the middle one of the last 3 normal workouts (by estimated strength), so one light day or one typo is not "their level"
    let from = Math.max(0, L.length - 3); for(let i = L.length - 1; i > from; i--) if(gap(L[i - 1].date, L[i].date) >= BREAK_D){ from = i; break; }   // after a break only what came after it
    const near = L.slice(from).map((h, i) => ({ h, v: v[from + i] })), two = near.length === 2 && Math.abs(near[1].v / (near[0].v || 1) - 1) > .2, now = near.length < 3 ? near[two ? 0 : near.length - 1].h : near.sort((a, b) => a.v - b.v)[1].h;
    let bi = 0, top = 0, stall = null, since = 0; v.forEach((x, i) => { if(x > top * 1.005){ const d = gap(L[since].date, L[i].date); if(i && i - since >= 4 && d >= STALL_D && !brk(L, since, i) && (!stall || d > stall.days)) stall = { from: L[since].date, to: L[i].date, days: d, n: i - since }; top = x; bi = i; since = i; } });
    const breaks = []; for(let i = 1; i < all.length; i++){ const d = gap(all[i - 1].date, all[i].date); if(d >= BREAK_D) breaks.push({ from: all[i - 1].date, to: all[i].date, days: d, why: reason(all[i - 1].date, all[i].date) }); }
    // the climb: the best set of each month (each quarter for what is older than a year)
    const by = {}, yr = gap(L[0].date, today()) > 365; L.forEach((h, i) => { const old = yr && gap(h.date, today()) > 365, y = h.date.slice(0, 4), m = +h.date.slice(5, 7) - 1, key = old ? `${y} Q${Math.floor(m / 3) + 1}` : `${MON[m]} ${y}`; if(!by[key] || v[i] > by[key].v) by[key] = { v: v[i], t: h.top }; });
    const w0 = +L[0].top.w || 0, wb = +L[bi].top.w || 0, a = { id, unit: u, n: all.length, first: L[0], last, now, best: L[bi], climb: Object.entries(by).map(([k, x]) => ({ k, t: x.t })), stall, breaks, flat: L.length - 1 - bi >= 4 && gap(L[bi].date, today()) >= STALL_D ? { since: L[bi].date, n: L.length - 1 - bi } : null };
    if(u === 'kg' && w0 > 0 && wb > w0){ a.up = Math.round((wb / w0 - 1) * 100); a.weeks = Math.max(1, Math.round(gap(L[0].date, L[bi].date) / 7)); const dbl = L.find(h => +h.top.w >= w0 * 2); if(dbl) a.doubled = { on: dbl.date, weeks: Math.max(1, Math.round(gap(L[0].date, dbl.date) / 7)) }; }
    return a; }
  const brk = (L, a, b) => { for(let i = a + 1; i <= b; i++) if(gap(L[i - 1].date, L[i].date) >= BREAK_D) return true; return false; };
  function reason(a, b){ const e = (on('Away', 'list') || []).find(x => x.from <= b && (x.to || today()) >= a); return e ? why[e.why] || '' : ''; }

  const exNow = id => { const s = story(id); if(!s) return 'never done yet'; const done = s.last.date, same = setTx(id, s.now.top) === setTx(id, s.best.top);
    return `${setTx(id, s.now.top)} is their usual top set now (last done ${done}, ${ago(done)})${same && s.n > 1 ? ', also their best ever' : s.n > 1 ? `; best ever ${setTx(id, s.best.top)} on ${s.best.date}` : ''}`; };
  const exShort = id => { const s = story(id); return s ? `${en(id)} ${setTx(id, s.now.top)}${s.up ? ` (from ${+s.first.top.w} kg)` : ''}` : en(id); };
  const EX = { up: 'training', t: 'Exercise', about: 'one exercise: what they lift now, how they got there, every workout of it, rest, reps, rank, machine settings',
    kids(){ const n = {}, cut = new Date(Date.now() - 180 * DAY).toLocaleDateString('en-CA'); ses().forEach(s => { if(sday(s) >= cut) s.exercises.forEach(x => { if(x && x.exId) n[x.exId] = (n[x.exId] || 0) + 1; }); }); return Object.entries(n).sort((a, b) => b[1] - a[1]).map(x => x[0]); },
    name: en, now: exNow, line(){ const l = EX.kids(); return l.length ? 'usual top set now, where it started: ' + l.slice(0, 24).map(exShort).join('; ') + (l.length > 24 ? `; and ${l.length - 24} more` : '') : 'none done yet'; },
    story(id){ const s = story(id); if(!s) return ''; const o = [`started ${s.first.date} with ${setTx(id, s.first.top)}`];
      if(s.doubled) o.push(`DOUBLED that weight in ${s.doubled.weeks} weeks (by ${s.doubled.on})`); if(s.up) o.push(`best weight is +${s.up}% on the start, reached in ${s.weeks} weeks`);
      if(s.climb.length > 1) o.push(`best set by month: ${s.climb.map(c => `${c.k} ${setTx(id, c.t)}`).join(', ')}`);
      if(s.stall) o.push(`longest time without a new best: ${s.stall.from} to ${s.stall.to} (${s.stall.n} workouts), then it moved again`); if(s.flat) o.push(`no new best since ${s.flat.since} (${s.flat.n} workouts)`);
      s.breaks.slice(-4).forEach(b => o.push(`${b.days} days without it ${b.from} to ${b.to}${b.why ? ` (${b.why})` : ''}`)); return o.join('; ') + '.'; },
    detail(id){ const H = G('exHistory'), all = typeof H === 'function' ? H(id) || [] : [], o = [], s1 = h => `${h.date} ${h.sets.map(z => `${z.w === '' ? '' : +z.w + 'x'}${+z.r}${z.type === 'F' ? 'F' : ''}`).join(' ')}${h.light ? ' (light on purpose)' : ''}`; if(!all.length) return '';
      o.push(`Workouts of it (${all.length} in all, kg x reps, F = to failure), newest first: ${all.slice(-8).reverse().map(s1).join(' | ')}`);
      let v = null; try{ v = (on('AthleteState', 'lifts') || {})[id]; }catch(e){} if(v) o.push(`Usually ${v.sets ? v.sets + ' sets' : ''}${v.reps ? ` of about ${v.reps} reps` : ''}${v.rest ? `, ${Math.floor(v.rest / 60)}:${String(v.rest % 60).padStart(2, '0')} from set to set` : ''}`);
      const c = on('LiveLearn', 'curve', id); if(c && c.by) o.push(`Learned from their own sets (${c.sure}): share of reps kept after a rest of ${Object.entries(c.by).map(([s, p]) => `${s} s ${Math.round(p * 100)}%`).join(', ')}`);
      const f = pack('focus', [id]); if(f){ const p = f.match(/App's progression read: .*/); if(p) o.push(p[0]); }
      try{ const h = story(id), tf = h && G('tierFor')(id, h.best.e1); if(tf && (tf.label || tf.lastLabel)) o.push(tf.label ? `Rank this season: ${tf.label}${tf.next && tf.next.label ? ` (next ${tf.next.label}${tf.next.kg ? `, about +${tf.next.kg} kg` : ''})` : ''}` : `Rank last season: ${tf.lastLabel}`); }catch(e){}
      const g = (G('exGear') || {})[id] || {}; if(Array.isArray(g.pos) && g.pos.length) o.push(`Machine settings they saved: ${g.pos.map(p => `${p.n} ${p.v}`).join(', ')}`); if(g.note) o.push(`Their own note on it: "${String(g.note).slice(0, 200)}"`); if(g.att) o.push(`Attachment they use: ${String(g.att).replace(/_/g, ' ')}`);
      const gl = (on('AthleteState', 'strengthGoals') || []).find(x => x.exId === id); if(gl) o.push(`Goal they set: ${+gl.kg} kg${+gl.reps > 1 ? ` x ${+gl.reps}` : ''}${gl.by ? ` by ${gl.by}` : ''}`);
      const rk = (on('AthleteGuard', 'workoutRisk', [id]) || [])[0]; if(rk) o.push(`CAREFUL: it loads the ${rk.head ? rk.head.replace(/_/g, ' ') : rk.group} they have a problem with`);
      return o.map(x => '- ' + x + (/[.)]$/.test(x) ? '' : '.')).join('\n'); },
    links(id){ const f = G('sbmPrimary'); let k = null; try{ k = ((f && f(id)) || [])[0]; }catch(e){} return [...(k ? ['muscle:' + musName(k)] : []), 'records', 'away']; } };

  // ---------------------------------------------------------------- muscles
  const mus = () => { try{ return G('sbmMuscles')() || []; }catch(e){ return []; } }, musName = k => { const a = ((G('HEADS') || {})[k] || [])[0] || ((G('GROUPS') || {})[k] || [])[0] || k; return String(a); };
  const musKey = m => { if(!m) return null; const M = mus(); return (M.find(x => x.key === m) || M.find(x => x.heads.includes(m)) || {}).key || null; }, heads = k => (mus().find(x => x.key === k) || { heads: [] }).heads;
  const MUS = { up: 'training', t: 'Muscle', about: 'one muscle: its strength trend, sets a week, the exercises that train it, its recovery', kids: () => mus().map(x => x.key), name: musName,
    line(){ const p = on('CoachCharts', 'facts', []) || '', m = p.match(/By muscle: ([^\n]*?)\.(?:\n|$)/); return m ? 'strength change since the start: ' + m[1].replace(/ \(last 4 weeks [^)]*\)/g, '') : ''; },
    now(k){ const p = on('CoachCharts', 'facts', []) || '', m = p.match(new RegExp(musName(k).replace(/[^\w ]/g, '.') + ' ([+-][\\d.]+%(?: \\(last 4 weeks [^)]*\\))?)')); return m ? `strength ${m[1]} since the start` : 'no strength trend yet'; },
    story(k){ const m = mus().find(x => x.key === k); return m ? (on('CoachCharts', 'facts', m.heads.concat([k]), true) || '') : ''; },
    detail(k, o){ return pack('body', heads(k), o && o.mode).split('\n').filter(l => l && !/^(The athlete asks|Food as logged|Sleep \(|How to answer)/.test(l)).map(l => '- ' + l).join('\n'); },
    links: k => { const f = G('sbmPrimary'); return EX.kids().filter(id => { try{ return f(id).includes(k); }catch(e){ return false; } }).slice(0, 3).map(id => 'exercise:' + en(id)).concat(['recovery']); } };

  // ---------------------------------------------------------------- workouts (by name, by day)
  const fullSes = s => `${sday(s)} "${s.name || s.type || 'workout'}", ${s.mins || '?'} min${s.light ? ', light on purpose' : ''}${s.effort10 ? `, they rated the effort ${s.effort10} of 10` : ''}: ` + s.exercises.map(x => `${en(x.exId)} ${(x.sets || []).filter(z => z && z.done && z.type !== 'W').map(z => `${z.w === '' ? '' : +z.w + 'x'}${z.r}${z.type === 'F' ? 'F' : ''}`).join(' ') || 'no sets'}`).join('; ');
  const wNames = () => { const c = {}; ses().forEach(s => { if(s.name) c[s.name] = sday(s); }); return Object.entries(c).sort((a, b) => b[1].localeCompare(a[1])).map(x => x[0]).slice(0, 30); };
  const WO = { up: 'training', t: 'Workouts', about: 'finished workouts with every set; open one by its name or day', kids: wNames, name: x => x,
    line: () => (part('training') || 'no workouts yet').replace(/^Training: /, ''),
    now(a){ if(!a) return WO.line(); const l = ofName(a); return l.length ? `done ${l.length} times, last ${sday(l[l.length - 1])} (${ago(sday(l[l.length - 1]))})` : 'never done'; },
    story(a){ const S = a ? ofName(a) : ses(); if(!S.length) return ''; const by = {}; S.forEach(s => { const k = sday(s).slice(0, 7); by[k] = (by[k] || 0) + 1; }); return `${S.length} workouts since ${sday(S[0])}; by month: ${Object.entries(by).slice(-12).map(([k, n]) => `${k} ${n}`).join(', ')}.`; },
    detail(a){ if(a){ const l = ofName(a).slice(-4).reverse(); return l.map(s => '- ' + fullSes(s)).join('\n'); } const d = pack('debrief'), h = pack('history', 9, 1); return [d, h && 'Before that (sets x top set):\n' + h].filter(Boolean).join('\n'); },
    links: () => ['progress', 'style', 'away'] };
  function ofName(a){ const q = nm(a), S = ses(), dy = String(a).match(/^(\d{4}-\d{2}-\d{2})(?:\.\.(\d{4}-\d{2}-\d{2}))?$/); if(dy) return S.filter(s => sday(s) >= dy[1] && sday(s) <= (dy[2] || dy[1])); return S.filter(s => nm(s.name) === q || (!S.some(x => nm(x.name) === q) && nm(s.name).includes(q))); }

  const prs = () => ses().flatMap(s => (Array.isArray(s.prs) ? s.prs : []).filter(Boolean).map(p => ({ d: sday(s), id: p.exId, t: p.kind === 'w' ? `${r1(+p.w)} kg x ${+p.r || 1}` : p.kind === 'v' ? 'most volume' : p.kind === 't' ? `${+p.v} s` : p.kind })));
  const more = () => on('CoachCharts', 'more') || '', rankTx = () => more().split(/(?=Back from a break:)/)[0].trim(), backTx = () => { const i = more().indexOf('Back from a break:'); return i < 0 ? '' : more().slice(i); };
  const achL = () => { const got = ((G('profile') || {}).ach || {}).got || {}, S = G('S') || {}; return Object.entries(got).filter(x => x[1]).sort((a, b) => String(b[1].d).localeCompare(String(a[1].d))).map(([id, v]) => ({ d: v.d, n: (S['an_' + id] || [String(id).replace(/_/g, ' ')])[0] })); };
  const N = {
    training: { t: 'Training', group: true },
    exercise: EX, muscle: MUS, workouts: WO,
    progress: { up: 'training', t: 'Progress', about: 'strength overall, by muscle, main lifts, and how the comeback goes', now: () => { const m = (on('CoachCharts', 'facts', []) || '').match(/overall .*?(?=\. By muscle)/); return m ? first(m[0], 160) : 'not enough workouts yet'; },
      story: () => backTx(), detail: () => [on('CoachCharts', 'facts', []), pack('progressing')].filter(Boolean).join('\n'), links: () => ['records', 'rank', 'away'] },
    rank: { up: 'training', t: 'Ranks', about: 'the rank of each lift this season', now: () => first(rankTx().replace(/^Ranks (this season|from last season)[^:]*: /, '$1: '), 170) || 'no ranks yet', detail: rankTx, links: () => ['progress'] },
    records: { up: 'training', t: 'Records', about: 'every new best with its day', now: () => { const l = prs(), c = new Date(Date.now() - 30 * DAY).toLocaleDateString('en-CA'); return l.length ? `${l.length} new bests in all, ${l.filter(x => x.d >= c).length} in the last 30 days; the newest: ${en(l[l.length - 1].id)} ${l[l.length - 1].t} on ${l[l.length - 1].d}` : 'none yet'; },
      detail(){ const l = prs(); return l.length ? 'New bests, newest first: ' + l.slice(-40).reverse().map(x => `${x.d} ${en(x.id)} ${x.t}`).join('; ') + '.' : ''; }, links: () => ['progress', 'achievements'] },
    style: { up: 'training', t: 'How They Train', about: 'sets, reps, failure, rests, where the workout hour goes, when they are strongest, how long each workout takes (from the recorder)', now: () => first(((on('AthleteStyle', 'ai', false) || [])[0] || '').replace(/^training style \(their records\): /, ''), 200) || 'not enough workouts yet',
      detail: () => [tool('trainingStyle'), part('learned')].filter(x => x && !/^Not enough/.test(x)).join('\n'), links: () => ['workouts', 'recovery'] },
    plan: { up: 'training', t: 'Plan And Saved Workouts', about: 'the week plan and the saved workouts with what they really do', now: () => part('week') || 'no week plan set', detail: () => [tool('nextWorkoutCheck'), 'Saved workouts (PLANNED sets x reps; "really" = what they actually do: it wins):\n' + pack('saved')].filter(Boolean).join('\n'), links: () => ['equipment', 'recovery'] },
    equipment: { up: 'training', t: 'Equipment', about: 'what they train with, machines they have used, saved machine settings', now: () => pack('equipLine') || 'unknown (assume a normal gym)', detail(){ const g = G('exGear') || {}, l = Object.entries(g).filter(x => x[1] && Array.isArray(x[1].pos) && x[1].pos.length); return [pack('known'), l.length ? 'Machine settings they saved: ' + l.map(([id, x]) => `${en(id)} (${x.pos.map(p => `${p.n} ${p.v}`).join(', ')}${x.note ? `; "${String(x.note).slice(0, 100)}"` : ''})`).join('; ') + '.' : ''].filter(Boolean).join('\n'); } },
    moves: { up: 'training', t: 'Exercises They Can Do', about: 'the exact names of every exercise their equipment allows, for building a workout', now: () => { const s = pack('names'); return s ? `${s.split('; ').length} exercises` : ''; }, detail: () => 'Use these exact names in a workout: ' + pack('names') + '.', links: () => ['equipment'] },
    live: { up: 'training', t: 'The Workout Running Now', about: 'the sets done so far and short-term tiredness', now: () => G('active') ? first(pack('live'), 120) : '', detail: () => G('active') ? [pack('live'), tool('liveFatigue')].filter(Boolean).join('\n') : '', links: () => ['recovery'] },
    achievements: { up: 'training', t: 'Achievements And Streak', about: 'achievements with their day, the workout streak', now: () => { const l = achL(); return `${l.length ? `${l.length} achievements, newest "${l[0].n}" (${l[0].d})` : 'no achievements yet'}. ${tool('streak')}`; }, detail: () => { const l = achL(); return l.length ? 'Achievements: ' + l.map(x => `"${x.n}" ${x.d}`).join('; ') + '.' : ''; } },
  };

  // ---------------------------------------------------------------- finding and opening
  function find(id){ const raw = String(id == null ? '' : id).trim(); if(!raw) return null; const i = raw.indexOf(':'), key0 = nm(i < 0 ? raw : raw.slice(0, i)).replace(/ /g, ''), arg0 = i < 0 ? '' : raw.slice(i + 1).trim(); let key = Object.keys(N).find(k => k.toLowerCase() === key0) || Object.keys(N).find(k => nm(N[k].t).replace(/ /g, '') === key0) || null;
    if(!key){ const q = nm(raw), a = EX.kids().find(x => nm(en(x)) === q) || (q.length >= 4 && (on('GymIntel', 'mentioned', raw) || [])[0]); return a ? { id: 'exercise:' + en(a), key: 'exercise', arg: a } : null; } if(N[key].group) return null; if(!arg0) return N[key].kids && key !== 'workouts' && !N[key].bare ? null : { id: key, key, arg: null };
    if(N[key].arg){ const v = N[key].arg(arg0); return { id: v ? key + ':' + v : key, key, arg: v }; } if(!N[key].kids) return { id: key, key, arg: null }; const a = argOf(key, arg0); return a ? { id: key + ':' + N[key].name(a), key, arg: a } : N[key].bare || key === 'workouts' ? { id: key, key, arg: null } : null; }
  function argOf(key, s){ const q = nm(s), K = N[key], l = K.kids ? K.kids() : []; if(!q) return null; if(key === 'workouts' && /^\d{4}-\d{2}-\d{2}(\.\.\d{4}-\d{2}-\d{2})?$/.test(s)) return s;
    const a = l.find(x => nm(K.name(x)) === q || nm(x) === q) || l.find(x => nm(K.name(x)).includes(q) || q.includes(nm(K.name(x)))); if(a) return a;
    if(key === 'exercise'){ const f = G('exByName'), x = typeof f === 'function' ? f(s) : null; if(x && x.id) return x.id; const m = on('GymIntel', 'mentioned', s) || []; return m[0] || null; } if(key === 'muscle'){ const h = (on('GymIntel', 'muscles', s) || [])[0]; return h ? musKey(h) : null; } return null; }
  const safe = (f, ...a) => { try{ return f ? String(f(...a) || '').trim() : ''; }catch(e){ console.warn('tree', e); return ''; } };
  // one branch in words. The same sentence is never said twice in one opening (distinct, across branches too)
  function one(x, o, seen){ const K = N[x.key], name = x.arg != null && K.name ? `${K.t}: ${K.name(x.arg)}` : K.t, out = []; const add = (h, s) => { const l = s.split('\n').map(z => z.trim()).filter(z => { const k = z.toLowerCase(); if(k.length < 30) return !!k; if(seen.has(k)) return false; seen.add(k); return true; }); if(l.length) out.push((h ? h + ': ' : '') + l.join('\n')); };
    add('Now', safe(K.now, x.arg, o)); add('Story', safe(K.story, x.arg, o)); add('', safe(K.detail, x.arg, o)); if(!out.length) return ''; const lk = K.links ? (() => { try{ return K.links(x.arg) || []; }catch(e){ return []; } })().filter(l => { const f = find(l); return f && safe(N[f.key].now, f.arg); }) : [];
    return `## ${name}\n${out.join('\n')}${lk.length ? `\nConnected: ${lk.join(', ')}` : ''}`; }
  function open(ids, o){ const seen = new Set(), had = new Set(), got = [], missing = [], tx = []; (Array.isArray(ids) ? ids : [ids]).forEach(id => { const x = find(id); if(!x){ missing.push(String(id)); return; } if(had.has(x.id)) return; had.add(x.id); const s = one(x, o || {}, seen); if(!s){ missing.push(x.id); return; } got.push(x.id); tx.push(s); });
    const text = tx.join('\n\n'); return { text, ids: got, missing, chars: text.length }; }
  function map(o){ const skip = new Set((o && o.skip) || []), out = [], keys = Object.keys(N).filter(k => !skip.has(k) && !(o && o.allow && !o.allow.has(k))); Object.keys(N).filter(g => N[g].group).forEach(g => { const l = keys.filter(k => N[k].up === g).map(k => { const K = N[k], s = safe(K.line || K.now); return s ? `- ${k}${K.kids ? ':<name>' : ''} (${K.about}): ${s}` : ''; }).filter(Boolean); if(l.length) out.push(`${N[g].t}\n${l.join('\n')}`); }); return out.join('\n'); }
  const kids = k => N[k] && N[k].kids ? N[k].kids().map(N[k].name) : [], add = (k, n) => { N[k] = n; };
  return { find, open, map, kids, story, add, keys: () => Object.keys(N).filter(k => !N[k].group), setText: setTx, _: { N, safe, first, ago, gap, part, tool, pack, today, nm, on, G, en, r1 } };
})();
