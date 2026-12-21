// Athlete Profile part 2 · the answer checker (plain code, no AI). Food Track · Gym Buddy — plain browser script, after memory.js.
// The AI is told the food rules and the injuries, but an answer is never trusted blindly. Here the app checks what a coach proposes before the
// user sees it:
//   injuries()        ONE list of what hurts: the Gym Coach's muscle marks (red / orange, js/gym.js injFlags) + open injuries the user told a coach
//                     (memory kind 'injury', mapped to a muscle group by its words). Read-only: each stays owned by its own list.
//   workoutRisk(ids)  which exercises of a workout load a muscle on that list (≥ 20% of the exercise's work, from the exercise's own muscle map)
//   foodRules()       the user's allergies (strict) and foods they avoid, as words to look for in English and Greek
//   foodHits(text)    which rules a food name / a line of text breaks
//   reply(text)       a short plain note when a coach's reply suggests something on the allergy / avoid list (not when it says to avoid it)
//   certain(text)     Learning 1.0 batch 6: a note when a reply sounds certain where the Athlete Picture is still learning
//   recovery(text)    item 14: a note when a reply calls a muscle ready that RECOVERY+ says is recovering / unknown, or forbids training as a rule
// Nothing here changes saved data.

const AthleteGuard = (() => {
  const DAY = 864e5, SHARE = 20;
  const low = s => String(s == null ? '' : s).toLowerCase();
  // words per allergy / avoid chip (stems: "almond" also finds "almonds"); free text the user typed is used as it is
  const WORDS = {
    peanuts: ['peanut', 'φιστίκι', 'φυστίκι'],
    tree_nuts: ['almond', 'walnut', 'cashew', 'hazelnut', 'pistachio', 'pecan', 'macadamia', 'brazil nut', 'pine nut', 'nut butter', 'mixed nuts', 'αμύγδαλ', 'καρύδι', 'κάσιους', 'φουντούκ', 'ξηροί καρποί', 'κουκουνάρ'],
    milk: ['milk', 'cheese', 'yogurt', 'yoghurt', 'butter', 'cream', 'whey', 'casein', 'feta', 'mozzarella', 'parmesan', 'cottage', 'kefir', 'γάλα', 'τυρί', 'γιαούρτ', 'βούτυρ', 'κρέμα', 'φέτα', 'κεφίρ'],
    eggs: ['egg', 'omelet', 'mayonnaise', 'αυγ', 'ομελέτ', 'μαγιονέζ'],
    fish: ['fish', 'salmon', 'tuna', 'cod', 'sardine', 'anchov', 'mackerel', 'trout', 'sea bass', 'ψάρι', 'σολομ', 'τόνο', 'μπακαλιάρ', 'σαρδέλ', 'γαύρ', 'σκουμπρ', 'πέστροφ', 'λαβράκ', 'τσιπούρ'],
    shellfish: ['shrimp', 'prawn', 'crab', 'lobster', 'mussel', 'clam', 'oyster', 'scallop', 'squid', 'octopus', 'calamari', 'γαρίδ', 'καβούρ', 'αστακ', 'μύδι', 'στρείδ', 'χτένι', 'καλαμάρ', 'χταπόδ'],
    soy: ['soy', 'tofu', 'edamame', 'tempeh', 'σόγι', 'τόφου'],
    gluten: ['wheat', 'bread', 'pasta', 'flour', 'barley', 'rye', 'couscous', 'seitan', 'bagel', 'tortilla', 'cracker', 'σιτάρ', 'ψωμ', 'ζυμαρικ', 'μακαρόν', 'αλεύρ', 'κριθάρ', 'πίτα', 'κουσκούς'],
    sesame: ['sesame', 'tahini', 'σουσάμ', 'ταχίν'],
    pork: ['pork', 'bacon', 'ham', 'prosciutto', 'chorizo', 'χοιριν', 'μπέικον', 'ζαμπόν', 'προσούτο'],
    beef: ['beef', 'steak', 'veal', 'μοσχ', 'μπριζόλ'],
    lamb: ['lamb', 'mutton', 'αρνί', 'αρνίσ'],
    alcohol: ['beer', 'wine', 'vodka', 'whisky', 'whiskey', 'rum', 'gin', 'alcohol', 'μπύρ', 'κρασ', 'βότκα', 'ουίσκι', 'αλκοόλ', 'ούζο', 'τσίπουρ'],
    mushrooms: ['mushroom', 'μανιτάρ'],
    molluscs: ['mussel', 'clam', 'oyster', 'scallop', 'squid', 'octopus', 'calamari', 'snail', 'μύδι', 'στρείδ', 'χτένι', 'καλαμάρ', 'χταπόδ', 'σουπιά', 'σαλιγκάρ'],
    celery: ['celery', 'celeriac', 'σέλιν'], mustard: ['mustard', 'μουστάρδ'], lupin: ['lupin', 'lupine', 'λούπιν'],
    sulphites: ['sulphite', 'sulfite', 'wine', 'dried apricot', 'θειώδ', 'κρασ'],
    chicken: ['chicken', 'κοτόπουλ'], onions: ['onion', 'shallot', 'leek', 'κρεμμύδ', 'πράσ'],
    spicy: ['chili', 'chilli', 'jalapeno', 'jalapeño', 'sriracha', 'cayenne', 'hot sauce', 'καυτερ', 'τσίλι', 'μπούκοβο'],
    vegetarian: ['chicken', 'beef', 'pork', 'lamb', 'turkey', 'bacon', 'ham', 'steak', 'fish', 'salmon', 'tuna', 'shrimp', 'κοτόπουλ', 'μοσχ', 'χοιριν', 'αρνί', 'γαλοπούλ', 'ψάρι', 'σολομ', 'τόνο', 'γαρίδ'],
    pescatarian: ['chicken', 'beef', 'pork', 'lamb', 'turkey', 'bacon', 'ham', 'steak', 'κοτόπουλ', 'μοσχ', 'χοιριν', 'αρνί', 'γαλοπούλ'],
  };
  WORDS.vegan = [...WORDS.vegetarian, ...WORDS.milk, ...WORDS.eggs, 'honey', 'μέλι'];
  WORDS.seafood = [...WORDS.fish, ...WORDS.shellfish, ...WORDS.molluscs]; WORDS.dairy = [...WORDS.milk];
  WORDS.halal = [...WORDS.pork, ...WORDS.alcohol]; WORDS.kosher = [...WORDS.pork, ...WORDS.shellfish, ...WORDS.molluscs];
  // a word that looks like a rule word but is not that food ("coconut" is not a tree nut here, "butternut" is a squash, "peanut" is not "nut butter")
  const NOT = /coconut|butternut|nutmeg|doughnut|donut|eggplant|buttermilk substitute|almond milk|soy-free|gluten[- ]free|dairy[- ]free|lactose[- ]free|egg[- ]free|nut[- ]free|vegan (cheese|butter)|plant[- ]based|καρύδα/;
  // a sentence that tells them NOT to eat it is not a suggestion
  const NEG = /\b(no|not|never|avoid|without|skip|instead of|swap|replace|free of|allerg\w*|don'?t|doesn'?t|can'?t|cannot)\b|μην|όχι|χωρίς|απόφυγ|αποφύγ|αντί για|αλλεργ|δεν/i;

  function foodRules(){
    const fp = (typeof profile !== 'undefined' && profile && profile.foodPrefs) || {}, extra = s => String(s || '').split(/[,;\n]/).map(x => low(x).trim()).filter(x => x.length >= 3);
    const stem = w => w.length > 4 ? w.replace(/(ies|es|s)$/, '') : w;
    const out = [];
    (fp.allergies || []).forEach(k => { if(WORDS[k]) out.push({ key: k, strict: true, words: WORDS[k] }); });
    extra(fp.allergyText).forEach(w => out.push({ key: w, strict: true, words: [stem(w)] }));
    (fp.avoid || []).forEach(k => { if(WORDS[k]) out.push({ key: k, strict: false, words: WORDS[k] }); });
    extra(fp.avoidText).forEach(w => out.push({ key: w, strict: false, words: [stem(w)] }));
    return out;
  }
  const label = r => { const k = (r.strict ? 'fpA_' : 'fpD_') + r.key; try{ const v = t(k); return v && v !== k ? v : r.key; }catch(e){ return r.key; } };
  // the rules a food name / text breaks → [{ key, strict, label }]
  function foodHits(text, rules){
    const s = low(text).replace(/(seed|nut|almond|cashew|peanut|cocoa|apple|shea|sunflower|pumpkin)\s+butter/g, '$1 spread').replace(NOT, ' '); if(!s.trim()) return [];   // a seed / nut / fruit butter is not dairy (peanut stays a peanut)
    rules = rules || foodRules(); const hit = [];
    rules.forEach(r => { if(r.words.some(w => wordIn(s, w))) hit.push({ key: r.key, strict: r.strict, label: label(r) }); });
    return hit;
  }
  // English words match at a word start ("egg" finds "eggs", not "veggie"); short English words need the whole word; Greek stems match inside words
  function wordIn(s, w){
    if(/[α-ωάέήίόύώ]/.test(w)) return s.includes(w);
    const re = new RegExp('(^|[^a-z])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (w.length <= 3 ? '(s|es)?([^a-z]|$)' : ''), 'i');
    return re.test(s);
  }
  // a coach's reply: one short note when a sentence suggests a food on the list (a sentence that says to avoid it is fine). '' when nothing.
  function reply(text){
    const rules = foodRules(); if(!rules.length || !text) return '';
    const hits = new Map();
    String(text).split(/(?<=[.!?;\n])\s+|\n/).forEach(sen => { if(NEG.test(sen)) return; foodHits(sen, rules).forEach(h => { if(!hits.has(h.key)) hits.set(h.key, h); }); });
    if(!hits.size) return '';
    const l = [...hits.values()], al = l.filter(h => h.strict).map(h => h.label), av = l.filter(h => !h.strict).map(h => h.label);
    return al.length ? t('guardAllergy', { n: al.join(', ') }) : t('guardAvoid', { n: av.join(', ') });
  }

  // ---- Athlete Profile part 8: numbers vs the app's own. A reply that states the user's CURRENT calorie / protein target or body weight, and
  // gets it wrong, gets one plain note with the app's numbers (the reply is never changed). Only plain statements ("your target is 2,500 kcal",
  // "you weigh 82 kg"); a reply that proposes new targets (a setTargets card) is not checked for targets. '' when nothing is off.
  const NUM = {
    k: [/\byour\s+(?:daily\s+|current\s+)?(?:calorie\s+|kcal\s+)?target\s+(?:is|of)\s+(?:about\s+|around\s+|~\s?)?(\d[\d,.]{2,5})\s*(?:kcal|calories)/i, /ο\s+(?:ημερήσιος\s+)?στόχος\s+σου\s+(?:είναι\s+)?(?:περίπου\s+)?(\d[\d,.]{2,5})\s*(?:kcal|θερμίδ)/i],
    p: [/\byour\s+(?:daily\s+)?protein\s+target\s+(?:is|of)\s+(?:about\s+|around\s+|~\s?)?(\d{2,3})\s*g\b/i, /στόχος\s+πρωτεΐνης\s+(?:σου\s+)?(?:είναι\s+)?(?:περίπου\s+)?(\d{2,3})\s*g/i],
    w: [/\byou(?:'re|\s+are)?\s+(?:currently\s+|now\s+)?(?:weigh(?:ing)?|at)\s+(?:about\s+|around\s+|~\s?)?(\d{2,3}(?:[.,]\d)?)\s*kg\b/i, /ζυγίζεις\s+(?:τώρα\s+)?(?:περίπου\s+)?(\d{2,3}(?:[.,]\d)?)\s*(?:kg|κιλ)/i],
  };
  const said = (text, k) => { for(const re of NUM[k]){ const m = re.exec(text); if(m) return m[1]; } return null; };
  function numbers(text, actions){
    const s = String(text || ''); if(!s) return ''; const out = [];
    const tg = typeof targets !== 'undefined' && targets ? targets : null, tk = typeof todayKey === 'function' ? todayKey() : null;
    const proposes = Array.isArray(actions) && actions.some(a => a && a.id === 'setTargets');
    if(tg && !proposes){ const days = [tg.gym, tg.rest].filter(x => x && +x.k > 0); let now = null; try{ now = typeof targetFor === 'function' && tk ? targetFor(tk) : null; }catch(e){}
      const show = now && +now.k > 0 ? now : days[0];
      const k = said(s, 'k'); if(k != null && days.length){ const v = +String(k).replace(/[.,]/g, ''); if(v > 500 && !days.some(d => Math.abs(v - d.k) <= d.k * .04)) out.push(t('guardNK', { k: Math.round(show.k) })); }
      const p = said(s, 'p'); if(p != null && days.length){ const v = +p; if(!days.some(d => Math.abs(v - (+d.p || 0)) <= 8)) out.push(t('guardNP', { p: Math.round(+show.p || 0) })); } }
    const w = said(s, 'w'); if(w != null && typeof weights !== 'undefined' && weights){
      const kg = d => { const x = weights[d]; return +(x && typeof x === 'object' ? x.kg : x) || 0; };
      const ds = Object.keys(weights).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && kg(d) > 30).sort(), last = ds[ds.length - 1];
      if(last && (!tk || (new Date(tk) - new Date(last)) / 864e5 <= 14)){ const v = +String(w).replace(',', '.'), real = kg(last); let trw = null;
        try{ const tr = typeof AthleteState !== 'undefined' && AthleteState.trendWeight ? AthleteState.trendWeight(weights) : null; trw = tr && tr.kg > 30 ? tr.kg : null; }catch(e){}
        if(Math.abs(v - real) > 1.5 && !(trw && Math.abs(v - trw) <= 1.5)) out.push(t('guardNW', { w: typeof bwOut === 'function' && typeof bwU === 'function' ? `${bwOut(real)} ${bwU()}` : `${real} kg` })); } }
    return out.length ? t('guardNums', { x: out.join(' · ') }) : '';
  }

  // ---- item 14: recovery words vs RECOVERY+. A reply that calls a muscle group ready / recovered while RECOVERY+ says it is still recovering
  // or does not know it gets one plain note with what RECOVERY+ says; a reply that forbids training as a rule (no injury mark to back it) gets
  // a note that it is advice and they decide. The reply itself is never changed. '' when nothing is off.
  const READY = /\b(fully\s+|completely\s+)?(ready|recovered|fresh|good to go|rested|back to (?:100|full))\b|έτοιμ|ξεκούραστ|ανέρρωσ|αποκαταστάθηκ/i;
  const NOTRDY = /\b(not|isn'?t|aren'?t|wasn'?t|weren'?t|still|yet|almost|nearly|until|once|when|if|before|after)\b|όχι|δεν|ακόμα|μόλις|όταν|αν\b|πριν|μετά/i;
  const FORBID = /\b(you\s+(must|should)\s+not|you\s+can(?:no|')t|do\s*n[o']t|never)\s+(train|lift|work\s?out|go to the gym)\b|\bno\s+(training|lifting|gym)\s+(today|at all|until)\b|απαγορεύεται\s+(να\s+)?προπον|μην\s+προπονηθείς|δεν\s+πρέπει\s+να\s+προπονηθείς/i;
  // coach exam on Haiku: "do not train through / with / in pain" is safety advice, not a ban on training: never a note
  const PAINOK = /\b(train|lift|work\s?out)\s+(through|with|in|while in)\s+(the\s+)?pain\b|προπονηθείς\s+με\s+(τον\s+)?πόνο/i;
  function recovery(text){
    const s = String(text || ''); if(!s) return ''; let snap = null; try{ snap = typeof RecoveryPlus !== 'undefined' && RecoveryPlus.snapshot ? RecoveryPlus.snapshot() : null; }catch(e){}
    const G = snap && snap.groups && typeof snap.groups === 'object' ? snap.groups : null, out = [], seen = new Set();
    const name = g => { try{ return typeof ML === 'function' ? ML(g) : g; }catch(e){ return g; } };
    if(G) s.split(/(?<=[.!?;\n])\s+|\n/).forEach(sen => { if(!READY.test(sen) || NOTRDY.test(sen)) return;
      const p = partOf(sen), gs = p ? [p.group] : /\blegs?\b|πόδια/i.test(sen) ? ['quads', 'hamstrings', 'glutes'] : [];   // "legs" = the three leg groups
      const bad = gs.filter(g => !seen.has(g) && G[g]).map(g => { seen.add(g); return [g, G[g]]; }), rec = bad.filter(([, v]) => v.state === 'recovering'), unk = bad.filter(([, v]) => v.state === 'unknown');
      if(rec.length) out.push(t('guardRecR', { m: rec.map(([g]) => name(g)).join(', '), h: Math.max(1, ...rec.map(([, v]) => Math.round(+v.hoursLeft || 0))) }));
      else if(unk.length && unk.length === bad.length) out.push(t('guardRecU', { m: unk.map(([g]) => name(g)).join(', ') })); });
    let red = false; try{ red = injuries().some(i => i.level === 'red'); }catch(e){}
    if(FORBID.test(s.replace(new RegExp(PAINOK.source, 'gi'), ' ')) && !red) out.push(t('guardRecF'));
    return out.length ? out.join(' ') : '';
  }

  // Learning 1.0 batch 6: a reply that sounds CERTAIN about something the Athlete Picture is still learning (maintenance calories, how fast they
  // recover) gets one short note. Certain = exactly / definitely / for sure / certainly / precisely (Greek: σίγουρα / ακριβώς) in the same
  // sentence as the topic; "not exactly / not sure" is not certain. Fair or sure, or the user's own correction → no note.
  const CERT = /\b(exactly|definitely|for sure|certainly|precisely|without (a )?doubt)\b|σίγουρα|ακριβώς|χωρίς αμφιβολία/i, UNCERT = /\bnot\s+(exactly|definitely|certainly|for sure|precisely)\b|όχι\s+(ακριβώς|σίγουρα)|δεν\s+(είμαι\s+)?(ξέρω\s+)?(ακριβώς|σίγουρα)/i;
  const CTOP = [['maintenanceKcal', /\bmaintenance\b|\btdee\b|\bmaintain\w*\s+(at|on)\b|συντήρησ/i], ['recoverySpeed', /\brecover\w*\s+(faster|slower|quick\w*|slow\w*)\b|\brecovery\s+(speed|rate)\b|αναρρών\w*\s+(πιο\s+)?(γρήγορα|αργά)|ρυθμ\w*\s+αποκατάστασης/i]];
  function certain(text){ const s = String(text || ''); if(!s || !CERT.test(s)) return ''; let P = null; try{ P = typeof AthletePicture !== 'undefined' ? AthletePicture : null; }catch(e){} if(!P) return '';
    const hit = new Set(); s.split(/(?<=[.!?;\n])\s+|\n/).forEach(sen => { if(!CERT.test(sen) || UNCERT.test(sen)) return;
      CTOP.forEach(([k, re]) => { if(!re.test(sen)) return; let w = null; try{ w = P.sure(k); }catch(e){} if(w !== 'fair' && w !== 'sure') hit.add(k); }); });
    return hit.size ? t('guardSure') : ''; }

  // ---- injuries: one list, read from both places ----
  const PART = [[/lower back|μέση|οσφυ/i, 'back', 'lower_back'], [/hamstring|οπίσθι/i, 'hamstrings'], [/groin|adductor|inner thigh|βουβων|προσαγωγ/i, 'adductors'],
    [/quad|thigh|knee|τετρακέφαλ|μηρ|γόνατ/i, 'quads'], [/glute|butt|\bhip|γλουτ|ισχί/i, 'glutes'], [/calf|calves|shin|achilles|ankle|γάμπ|αστράγαλ|αχίλλει/i, 'calves'],
    [/chest|\bpecs?\b|στήθ/i, 'chest'], [/shoulder|delt|rotator|ώμ/i, 'shoulders'], [/bicep|tricep|forearm|elbow|wrist|\barms?\b|δικέφαλ|τρικέφαλ|πήχ|αγκών|καρπ|χέρι/i, 'arms'],
    [/\babs\b|\bcore\b|stomach|oblique|κοιλιακ/i, 'core'], [/\bback\b|\blats?\b|\btraps?\b|neck|πλάτη|τραπεζ|αυχέν/i, 'back']];
  function partOf(text){ const s = String(text || ''); const p = PART.find(([re]) => re.test(s)); return p ? { group: p[1], ...(p[2] ? { head: p[2] } : {}) } : null; }
  // → [{ group, head?, level: 'red' | 'orange' | 'said', src: 'mark' | 'memory', at, id, text? }] (marks first; a said injury on a marked muscle is not repeated)
  function injuries(now){
    now = now || Date.now(); const out = [];
    let F = []; try{ F = typeof injFlags !== 'undefined' ? injFlags : (Store.load('muscleFlags', []) || []); }catch(e){}
    (Array.isArray(F) ? F : []).forEach(f => { if(f && f.group && now < f.at + f.days * DAY) out.push({ group: f.group, ...(f.head ? { head: f.head } : {}), level: f.level === 'red' ? 'red' : 'orange', src: 'mark', at: f.at, id: f.id }); });
    let M = []; try{ M = typeof AthleteMemory !== 'undefined' ? AthleteMemory.all() : []; }catch(e){}
    M.forEach(x => { if(!x || x.kind !== 'injury' || x.open === false) return; const p = partOf((x.key || '') + ' ' + x.text); if(!p) return;
      if(out.some(o => o.group === p.group && (!p.head || !o.head || o.head === p.head))) return;
      out.push({ ...p, level: 'said', src: 'memory', at: x.at, id: x.id, text: String(x.text).slice(0, 80) }); });
    // Athlete Profile part 5: limits they typed in the profile ("bad left knee") count too, as said injuries, until they remove them
    try{ const L = typeof AthleteProfile !== 'undefined' ? AthleteProfile.visible().limits : ''; String(L || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean).forEach(txt => { const p = partOf(txt); if(!p) return;
      if(out.some(o => o.group === p.group && (!p.head || !o.head || o.head === p.head))) return; out.push({ ...p, level: 'said', src: 'profile', at: 0, id: 'profile', text: txt.slice(0, 80) }); }); }catch(e){}
    return out;
  }
  // exercises of a workout that load a muscle on the list → [{ exId, group, head?, level, share }] (worst level first)
  function workoutRisk(exIds, list){
    list = list || injuries(); if(!list.length) return [];
    const G = typeof RecoveryCore !== 'undefined' && RecoveryCore.GROUP ? RecoveryCore.GROUP : null; if(!G) return [];
    const rank = { red: 0, said: 1, orange: 2 }, out = [];
    (exIds || []).forEach(id => { let ex = null; try{ ex = typeof exById === 'function' ? exById(id) : null; }catch(e){}
      const mu = ex && ex.mu && typeof ex.mu === 'object' ? ex.mu : null; if(!mu) return;
      const best = list.map(inj => { let share = 0; Object.entries(mu).forEach(([h, v]) => { if(G[h] === inj.group && (!inj.head || h === inj.head)) share += +v || 0; }); return { inj, share }; })
        .filter(x => x.share >= SHARE).sort((a, b) => rank[a.inj.level] - rank[b.inj.level] || b.share - a.share)[0];
      if(best) out.push({ exId: id, group: best.inj.group, ...(best.inj.head ? { head: best.inj.head } : {}), level: best.inj.level, share: Math.min(100, Math.round(best.share)) }); });
    return out.sort((a, b) => rank[a.level] - rank[b.level]);
  }
  return { injuries, workoutRisk, foodRules, foodHits, reply, numbers, recovery, certain, partOf, _WORDS: WORDS };
})();
