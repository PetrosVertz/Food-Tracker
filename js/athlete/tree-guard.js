// Athlete Tree: the safety nets around opening branches (docs/athlete-tree/PLAN.md, step 9). Plain code, except guess() (one small AI request, only when unsure).
// Food Track · Gym Buddy — plain browser script, after tree-learn.js.
//
//   unusual() → [{ id, why }]   what stands out right now (sleep dropped, a lift fell, weight moved, protein short, back from a trip): opens by itself, at most 2
//   missed(reply, ids, given) → [ids]   the answer speaks about something of theirs whose branch was closed and which nothing it was given backs up:
//     Supervisor.ask() opens it and has the coach answer once more (never a second time)
//   unsure(text, o) → would pick() only be guessing?      guess(text, { coach, chat, signal }) → asks the AI which lines of the Map fit (ids + what they
//     are, no values), kept for the pick() of the same message. No key, offline, slow or an odd answer = the wide default set, as before.
//   title(id) → the branch's name in the app's language (Test The Coaches)

(() => {
  const T = AthleteTree, { N, on: call, G, en, today } = T._, DAY = 864e5, r1 = v => Math.round(v * 10) / 10;
  const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/[’`]/g, "'");
  const avg = l => l.reduce((a, b) => a + b, 0) / l.length, back = n => new Date(Date.now() - n * DAY).toLocaleDateString('en-CA');

  // ---------------------------------------------------------------- 1. what stands out right now
  const LOOK = [
    () => { const L = (call('CoachCharts', 'nights', 21) || []).filter(x => x.d >= back(21)), w = L.filter(x => x.d > back(3)), b = L.filter(x => x.d <= back(3)); if(w.length < 2 || b.length < 5) return null; const a = avg(w.map(x => x.h)), z = avg(b.map(x => x.h)); return z - a >= 1 ? { id: 'sleep', why: `sleep dropped to ${r1(a)} h over the last ${w.length} nights (usually ${r1(z)} h)` } : null; },
    () => { const S = G('sessions') || [], ids = new Map(); S.filter(s => s && s.date >= back(10)).forEach(s => (s.exercises || []).forEach(x => ids.set(x.exId, (ids.get(x.exId) || 0) + 1))); let top = null; if(call('GymIntel', 'lightNow') || (typeof Away !== 'undefined' && call('Away', 'lastTrip') && (call('Away', 'lastTrip').to || '') >= back(14))) return null;
      ids.forEach((n, id) => { const d = call('GymIntel', 'drops', id); if(d && d.level === 'clear' && d.avg <= -.05 && (!top || d.avg < top.avg)) top = { id, avg: d.avg, n: d.n }; }); return top ? { id: 'exercise:' + en(top.id), why: `${en(top.id)} fell about ${Math.abs(Math.round(top.avg * 100))}% in the last workouts` } : null; },
    () => { const W = G('weights') || {}, k = Object.keys(W).filter(d => +W[d] > 30).sort(), z = k[k.length - 1], a = k.filter(d => z && d <= new Date(Date.parse(z) - 7 * DAY).toISOString().slice(0, 10)).pop(); if(!a || z < back(5) || a < back(21)) return null; const c = (+W[z] - +W[a]) / +W[a]; return Math.abs(c) >= .02 ? { id: 'weight', why: `weight moved from ${r1(+W[a])} to ${r1(+W[z])} kg since ${a}` } : null; },
    () => { const L = G('dayLog') || {}; let n = 0, low = 0; for(let i = 1; i <= 6 && n < 4; i++){ const d = back(i); if(!(L[d] || []).length || !call('AthleteState', 'counts', d)) continue; let g = null; try{ g = targetFor(d); }catch(e){} if(!g || !(+g.p > 0)) continue; n++; if(L[d].reduce((s, e) => s + (+e.p || 0), 0) < g.p * .7) low++; } return n >= 3 && low >= 3 ? { id: 'foodhabits', why: `protein well under target on ${low} of the last ${n} full food days` } : null; },
    () => { const t = call('Away', 'lastTrip'); return t && t.to && t.to >= back(7) && t.to < today() ? { id: 'away', why: `back from being away since ${t.to}` } : null; } ];
  let U = null;
  function unusual(){ const k = Math.floor(Date.now() / 6e4) + '|' + (() => { try{ return JSON.stringify(AthleteState.versions()); }catch(e){ return ''; } })(); if(!U || U.k !== k) U = { k, l: LOOK.map(f => { try{ return f(); }catch(e){ return null; } }).filter(Boolean).slice(0, 2) }; return U.l; }

  // ---------------------------------------------------------------- 2. the answer checked against what was open
  // what an answer says about THEM (not advice: "sleep 8 hours" says nothing about their nights) → the branches that would back it up
  const IS = "(?:is|are|was|were|has|have|had|went|looks?|seems?|drop\\w*|fell|rose|climb\\w*|averag\\w*|stay\\w*|keeps?|kept)";
  const SAY = [
    ['sleep', ['recoverydays'], new RegExp(`\\byou(?:'ve| have| were| are|'re)? (?:only |barely |been |just )*(?:slept|sleeping)\\b|\\byour (?:sleep|nights)\\b[^,;]{0,25}\\b${IS}\\b|κοιμηθηκεσ|κοιμασαι|ο υπνοσ σου`)],
    ['weight', ['goals', 'timeline'], new RegExp(`\\byour (?:body ?)?weight\\b[^,;]{0,20}\\b${IS}\\b|\\byou(?:'ve| have)? (?:lost|gained) (?:about |around )?\\d|το βαροσ σου (?:ειναι|εχει|ηταν|ανεβ|επεσ|κατεβ)`)],
    ['foodhabits', ['today', 'diary', 'weeks', 'goals', 'fueling', 'mealrhythm'], new RegExp(`\\byou(?:'ve| have| were| are|'re)? (?:only |barely |been |just )*(?:ate|eaten|eating|under-?eat\\w*)\\b|\\byour (?:protein|calories|intake|eating|carbs)\\b(?! (?:target|goal))[^,;]{0,25}\\b${IS}\\b|εφαγεσ|ετρωγεσ|η πρωτεινη σου`)],
    ['supplements', [], /\byou(?:'ve| have)? (?:only |barely |been |just )*(?:took|taken|taking|missed|skipp\w+) [^,;.]{0,25}\b(?:creatine|vitamin\w*|omega|magnesium|zinc|supplements?)\b|πηρεσ [^,;.]{0,20}(?:κρεατιν|βιταμιν|μαγνησ)/],
    ['recovery', ['recoverydays', 'muscle', 'exercise', 'live'], /\byour [a-z ]{2,20}\b(?:is|are) (?:still |already |fully |not )*(?:recover\w+|ready|fresh|tired)\b|(?:ειναι|ειν') (?:ακομα |ηδη )?(?:ξεκουραστ|κουρασμεν)/] ];
  const num = s => (String(s || '').match(/\d+(?:[.,]\d+)*/g) || []).map(x => x.replace(',', '.')).filter(x => x.replace(/\D/g, '').length >= 2 && !/^20[2-3]\d$/.test(x));
  function missed(reply, ids, given){ const keys = new Set((ids || []).map(i => String(i).split(':')[0])), got = new Set(num(given)), out = [], add = id => { if(!out.includes(id)) out.push(id); }, mine = N.exercise.kids();
    String(reply || '').split(/(?<=[.!?;·])\s+|\n+/).forEach(raw => { const s = fold(raw).trim(); if(s.length < 12 || /\?$/.test(s) || /^(?:if|when|unless|αν|οταν)\b/.test(s)) return; const ns = num(s), backed = ns.length > 0 && ns.every(x => got.has(x));   // every number in it stands in what the coach was given
      if(backed) return;
      SAY.forEach(([id, also, re]) => { if(re.test(s) && !keys.has(id) && !also.some(k => keys.has(k))) add(id); });
      if(/\byour?\b|\bσου\b/.test(s) && !['progress', 'records', 'muscle', 'workouts', 'live', 'plan', 'moves'].some(k => keys.has(k)) && /\b(?:went|going|stuck|dropped|fell|climbed|up|down|best|record|stall\w*|did|lifted|hit)\b|ανεβ|επεσ|κολλησ|εκανεσ|σηκωσ/.test(s)) (call('GymIntel', 'spots', raw) || []).forEach(x => { const b = 'exercise:' + en(x.id); if(mine.includes(x.id) && !(ids || []).includes(b)) add(b); }); });
    return out.slice(0, 3); }

  // ---------------------------------------------------------------- 3. not sure what they mean: a small AI step reads the Map's lines
  let H = null;   // { text, ids, at }
  const held = text => H && H.text === String(text || '') && Date.now() - H.at < 3e5 ? H.ids : null;
  async function guess(text, o){ o = o || {}; const q = String(text || ''); H = null; if(typeof gemini !== 'function' || !T.unsure || !T.unsure(q, o)) return null;
    try{ if(typeof AI !== 'undefined' && AI.hasKey && !AI.hasKey()) return null; const was = T.before ? T.before(o.chat || o.coach) : '', L = T.keys().filter(k => N[k] && !['live', 'moves'].includes(k)).map(k => `${k}${N[k].kids ? ':<name>' : ''} (${N[k].about})`).join('\n');
      const r = await gemini(`Someone wrote to their ${o.coach === 'chef' ? 'food' : 'gym'} coach in a fitness app. Say which records the coach needs to answer well. Pick 2 to 6 ids, the most useful first (how they feel or perform often has to do with how they ate and slept); [] when it is only small talk. The message may have typos or slang, in English, Greek or Greek in Latin letters.\n${was ? `Their message before it: "${was.slice(0, 200)}"\n` : ''}Their message: "${q.slice(0, 400)}"\nRecords:\n${L}\nReturn ONLY JSON: {"branches": ["id", …]}`, null, null, o.signal, { quiet: true, task: 'coach-branches', timeoutMs: 6000, deadlineMs: 6000, retries: 0, maxTokens: 300 });
      const ids = [...new Set((r && Array.isArray(r.branches) ? r.branches : []).slice(0, 8).map(x => T.find(String(x || '').replace(/:<name>$/, ''))).filter(f => f && !N[f.key].group).map(f => f.id))].slice(0, 6); H = { text: q, ids, at: Date.now() }; return ids; }
    catch(e){ return null; } }

  const title = id => { const f = T.find(String(id || '')); if(!f) return String(id || ''); if(f.key === 'exercise' && f.arg) return typeof exName === 'function' ? exName(f.arg) : en(f.arg); if(f.key === 'muscle' && f.arg && typeof ML === 'function') return ML(f.arg); const k = 'trB_' + f.key, s = typeof t === 'function' ? t(k) : k; return (s && s !== k ? s : N[f.key].t) + (f.arg ? ' (' + (f.name || f.arg) + ')' : ''); };
  Object.assign(T, { unusual, missed, guess, held, title, _guard: { set(x){ H = x; }, clear(){ H = null; U = null; } } });
})();
