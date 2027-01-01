// Athlete Tree: the app learns which branches a KIND of question needs, and what happened since they last talked (docs/athlete-tree/PLAN.md, step 7).
// Food Track · Gym Buddy — plain browser script, after tree-open.js. Plain code, no AI calls of its own.
//
//   learned(ids, { coach, text, kind, hold }) ← pick() (tree-open.js): the branches to open first, with what was learned for this kind of question
//   heard(coach, { reply, used, asked })      ← Supervisor.ask(), after an answer: which open branches the answer used, which one the coach had to ask for
//   since(coach) → one line: what is new since their last chat ('' = nothing, or they talked a moment ago)
//   lessons() → what was learned, in plain data (Beta profiler report)
//
// The rules (owner, 1 Jan 2027: "I don't want you to refuse information"): it changes only what is open FIRST. Every branch keeps its line on the Map and the
// coach can always open it. A branch the coach had to ask for twice comes along by itself; one that was not used the last 8 times waits on the Map, but only
// after 3 answers in a row proved that it would not have been missed; one request, or one use, brings it back. Every 10th question of a kind opens everything,
// to check. Never learned away: Always Open, what the message names (an exercise, a day, a muscle), the live workout, Away Mode, pain and illness questions.
// 'what they want' (why / what / do) is part of the kind. Saved: Store.big 'tree:learn' = { v: 1, k: { kind: { n, at, sil, b: { branch: { o opened, u used, m asked for, s opened since last used, at } } } } } 
// (counts only, no words of the user; in backups as `treeLearn`, learnImport() adds what this phone lacks), newest 60 kinds. A damaged record reads as empty.

(() => {
  const T = AthleteTree, { N, part, safe, on: call, G, today } = T._, KEY = 'tree:learn', ADD = 2, DROP = 8, PROOF = 3, FULL = 10, KINDS = 60, DAY = 864e5, P = {};
  const big = () => (typeof Store !== 'undefined' && Store.big) ? Store.big : null, obj = x => !!x && typeof x === 'object' && !Array.isArray(x), n0 = v => +v > 0 && isFinite(+v) ? Math.floor(+v) : 0;
  function load(){ const b = big(); return clean(b ? b.get(KEY) : null); }
  function clean(m){ const out = {}; if(!obj(m) || m.v !== 1 || !obj(m.k)) return out;
    Object.entries(m.k).slice(0, 300).forEach(([k, x]) => { if(k.length > 80 || !obj(x) || !obj(x.b)) return; const B = {}; Object.entries(x.b).forEach(([id, r]) => { if(N[id] && !N[id].group && obj(r)) B[id] = { o: n0(r.o), u: n0(r.u), m: n0(r.m), s: n0(r.s), at: n0(r.at) }; }); out[k] = { n: n0(x.n), at: n0(x.at), sil: n0(x.sil), b: B }; }); return out; }
  function save(K){ const b = big(); if(!b) return; const ks = Object.keys(K).sort((x, y) => K[y].at - K[x].at).slice(0, KINDS), k = {}; ks.forEach(x => { k[x] = K[x]; }); try{ const p = b.put(KEY, { v: 1, k }); if(p && p.catch) p.catch(() => {}); }catch(e){} }
  // never learned away. A branch with a name on it (exercise:Bench press) was asked for
  const SAFE = new Set(['live', 'away', 'notes', 'flags', 'moves']), may = id => !id.includes(':') && !SAFE.has(id);
  function learned(ids, o){ o = o || {}; const coach = o.coach === 'chef' ? 'chef' : 'gym', kind = coach + ':' + (o.kind || 'any'); delete P[coach]; if(!o.kind) return ids;
    const x = load()[kind] || { n: 0, sil: 0, b: {} }, now = Date.now(), full = x.n % FULL === FULL - 1;
    if(o.left){ P[coach] = { kind, ids: ids.slice(), less: [], act: false, at: now, left: o.left }; return ids; }   // they said the last answer missed: everything wide, and what was closed then is learned
    const plus = Object.keys(x.b).filter(id => may(id) && !ids.includes(id) && x.b[id].m >= ADD && x.b[id].s < DROP && now - x.b[id].at < 90 * DAY).slice(0, 4);
    let less = o.hold ? [] : ids.filter(id => may(id) && !(o.keep || []).includes(id) && x.b[id] && x.b[id].s >= DROP); if(ids.length - less.length < 3) less = ids.length > 3 ? less.slice(3 - ids.length) : [];   // at least three, the first ones stay
    const act = less.length > 0 && !full && x.sil >= PROOF, out = (act ? ids.filter(id => !less.includes(id)) : ids).concat(plus); P[coach] = { kind, ids: out.slice(), less, act, at: now }; return out; }
  // which open branches does this answer rest on? what the coach names, and the numbers in it that only stand in that branch's text
  const nums = s => new Set((String(s || '').match(/\d+(?:[.,:]\d+)*/g) || []).map(x => x.replace(',', '.')).filter(x => x.replace(/\D/g, '').length >= 2 && !/^20[2-3]\d$/.test(x)));
  const key = id => { const f = T.find(String(id || '')); return f ? f.key : null; };
  function heard(c, o){ const coach = c === 'chef' ? 'chef' : 'gym', p = P[coach]; delete P[coach]; o = o || {}; const say = String(o.reply || ''); if(!p || Date.now() - p.at > 3e5 || say.length < 40) return null;
    const K = load(), x = K[p.kind] || (K[p.kind] = { n: 0, at: 0, sil: 0, b: {} }), now = Date.now(), R = id => x.b[id] || (x.b[id] = { o: 0, u: 0, m: 0, s: 0, at: 0 }), named = new Set((Array.isArray(o.used) ? o.used : []).slice(0, 20).map(key).filter(Boolean)), asked = [...new Set((o.asked || []).map(key).filter(Boolean))], rn = nums(say);
    const B_ = rn.size ? p.ids.filter(may).map(id => { let tx = ''; try{ tx = T.open([id], { text: '' }).text; }catch(e){} return [id, nums(tx)]; }) : [];
    // what the coach names counts first. The numbers are the backup: none named = one number that stands there; some named = two numbers that stand ONLY there
    const used = p.ids.filter(may).filter(id => { if(named.has(id)) return true; const bn = (B_.find(z => z[0] === id) || [])[1]; if(!bn) return false; let hit = 0; rn.forEach(v => { if(bn.has(v) && (!named.size || !B_.some(z => z[0] !== id && z[1].has(v)))) hit++; }); return hit >= (named.size ? 2 : 1); });
    x.n++; x.at = now; p.ids.filter(may).forEach(id => { const r = R(id); r.o++; r.at = now; if(used.includes(id)){ r.u++; r.s = 0; } else r.s++; });
    asked.filter(id => may(id) && !p.ids.includes(id)).forEach(id => { const r = R(id); r.m++; r.s = 0; r.at = now; });
    if(p.left){ Object.values(x.b).forEach(r => { r.s = 0; }); x.sil = 0; used.filter(id => !p.left.includes(id)).forEach(id => { const r = R(id); r.m = Math.max(ADD, r.m + 1); }); }   // the answer before missed: nothing waits any more, and what this one needed comes along from now on
    if(p.less.length){ const missed = p.less.some(id => asked.includes(id) || (!p.act && used.includes(id))); x.sil = missed ? 0 : Math.min(PROOF, x.sil + 1); }   // would it have been missed? then it has to prove itself again
    save(K); return { kind: p.kind, used, asked, waited: p.act ? p.less : [] }; }
  // a backup brings what was learned to a new phone: kinds this phone does not know, or knows from fewer questions. Never anything else
  function learnImport(m){ const K = load(), I = clean(m); let n = 0; Object.keys(I).forEach(k => { if(I[k].n > 0 && (!K[k] || K[k].n < I[k].n)){ K[k] = I[k]; n++; } }); if(n) save(K); return n; }
  function lessons(){ const K = load(); return Object.keys(K).sort((a, b) => K[b].n - K[a].n).map(k => ({ question: k, times: K[k].n, comesAlong: Object.keys(K[k].b).filter(id => K[k].b[id].m >= ADD && K[k].b[id].s < DROP), waitsOnTheMap: K[k].sil >= PROOF ? Object.keys(K[k].b).filter(id => may(id) && K[k].b[id].s >= DROP) : [], branches: K[k].b })); }

  // ---------------------------------------------------------------- since their last chat (with either coach): the app's own records, nothing saved
  const GAP = 3 * 36e5, dk = ms => new Date(ms).toLocaleDateString('en-CA'), r1 = v => Math.round(v * 10) / 10;
  function lastTalk(now){ let at = 0; (call('AthleteChats', 'records') || []).forEach(r => r.msgs.forEach(m => { if(m.who === 'me' && +m.at > at && +m.at < now - 6e4) at = +m.at; })); return at; }
  function since(){ const now = Date.now(), at = lastTalk(now); if(!at || now - at < GAP || now - at > 60 * DAY) return ''; const d0 = dk(at), td = today(), out = [], S = G('sessions') || [], W = G('weights') || {}, L = G('dayLog') || {};
    const ses = S.filter(s => s && s.start && Date.parse(s.start) > at).sort((a, b) => a.start.localeCompare(b.start)); if(ses.length) out.push(`${ses.length} workout${ses.length > 1 ? 's' : ''} (${ses.slice(-4).map(s => `${s.name || 'workout'} ${s.date}`).join(', ')}${ses.length > 4 ? ', …' : ''})`);
    const pr = new Map(); ses.forEach(s => (s.prs || []).forEach(p => { if(p && p.kind === 'w' && +p.w > 0) pr.set(p.exId, p); })); if(pr.size) out.push(`new best: ${[...pr.values()].slice(0, 3).map(p => `${T._.en(p.exId)} ${p.w} kg x ${p.r || 1}`).join(', ')}`);
    // the weight only over a week or more: from one day to the next it is mostly water
    const ds = Object.keys(W).filter(d => +W[d] > 30).sort(), a = ds.filter(d => d <= d0).pop(), z = ds[ds.length - 1]; if(a && z > d0 && (Date.parse(z) - Date.parse(a)) / DAY >= 7) out.push(`weight ${r1(+W[a])} → ${r1(+W[z])} kg`);
    let n = 0, hit = 0; Object.keys(L).forEach(d => { if(d <= d0 || d >= td || !call('AthleteState', 'counts', d)) return; let tg = null; try{ tg = targetFor(d); }catch(e){} if(!tg || !(+tg.p > 0)) return; n++; if((L[d] || []).reduce((s, e) => s + (+e.p || 0), 0) >= tg.p * .9) hit++; }); if(n) out.push(`protein reached on ${hit} of ${n} full food day${n > 1 ? 's' : ''}`);
    const sl = (call('CoachCharts', 'nights', 14) || []).filter(x => x.d > d0); if(sl.length) out.push(`sleep ${r1(sl.reduce((s, x) => s + x.h, 0) / sl.length)} h${sl.length > 1 ? ` on average over ${sl.length} nights` : ' last night logged'}`);
    (call('Away', 'list') || []).forEach(w => { if(w.from > d0) out.push(`away from ${w.from}${w.to ? ' to ' + w.to : ''} (${w.why || 'trip'})`); else if(w.to && w.to >= d0 && w.to < td) out.push(`back since ${w.to} (${w.why || 'trip'})`); });
    if(!out.length) return ''; const gap = Math.round((new Date(td + 'T12:00:00') - new Date(d0 + 'T12:00:00')) / DAY);
    return `Since you two last talked (${gap === 0 ? 'earlier today' : gap === 1 ? 'yesterday' : gap + ' days ago'}, ${d0}): ${out.join('; ')}. Use it like a coach who has been paying attention: at most ONE of these, in a few words, only in your first answer and only when it fits; never as a list.`; }
  Object.assign(T, { learned, heard, lessons, since, learnImport, _learn: { load, save, KEY, P } });
})();
