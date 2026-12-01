// Coach chat keywords (owner spec "Coach chat", 1 Dec 2026): 44 terms in 5 colour groups, English + Greek.
// Food Track · Gym Buddy — plain browser script (data + one pure matcher), loaded with the other data files; also require()-able in Node for tests.
// In Coach's replies, up to 4 terms are coloured (the first time each appears); a tap asks Coach what the term means, in the chat (coach.js).
// Colours: theme.css --kw-nut / --kw-sci / --kw-rec / --kw-pos / --kw-warn (Light mode has its own darker values for contrast).
//   nut  nutrition · sci  training science · rec  recovery & health (neutral info) · pos  positive performance · warn  warnings (the problem version)
// COACH_KW = [{ id, cat, en, el }]   id is stable: the keyword answer cache is 'kw:<lang>:<id>' in Store.big (this device only, never in backups).

const COACH_KW = [
  // nutrition
  ['deficit', 'nut', 'calorie deficit', 'θερμιδικό έλλειμμα'], ['surplus', 'nut', 'calorie surplus', 'θερμιδικό πλεόνασμα'],
  ['maint', 'nut', 'maintenance calories', 'θερμίδες συντήρησης'], ['tdee', 'nut', 'TDEE', 'TDEE'], ['bmr', 'nut', 'BMR', 'βασικός μεταβολισμός'],
  ['protein', 'nut', 'protein', 'πρωτεΐνη'], ['carbs', 'nut', 'carbs', 'υδατάνθρακες'], ['fats', 'nut', 'fats', 'λιπαρά'],
  ['fibre', 'nut', 'fibre', 'φυτικές ίνες'], ['refeed', 'nut', 'refeed day', 'ημέρα αναφόρτισης'],
  // training science
  ['hyper', 'sci', 'hypertrophy', 'υπερτροφία'], ['overload', 'sci', 'progressive overload', 'προοδευτική υπερφόρτωση'], ['rir', 'sci', 'RIR', 'RIR'],
  ['rpe', 'sci', 'RPE', 'RPE'], ['tvol', 'sci', 'training volume', 'όγκος προπόνησης'], ['deload', 'sci', 'deload', 'αποφόρτιση'],
  ['mmem', 'sci', 'muscle memory', 'μυϊκή μνήμη'], ['neural', 'sci', 'neural adaptation', 'νευρική προσαρμογή'], ['compound', 'sci', 'compound lift', 'σύνθετη άσκηση'],
  ['recomp', 'sci', 'recomp', 'ανασύνθεση σώματος'],
  // recovery & health
  ['doms', 'rec', 'DOMS', 'μυϊκός πόνος (DOMS)'], ['fatigue', 'rec', 'fatigue', 'κόπωση'], ['sleepq', 'rec', 'sleep quality', 'ποιότητα ύπνου'],
  ['rest', 'rec', 'rest day', 'ημέρα ξεκούρασης'], ['active', 'rec', 'active recovery', 'ενεργητική αποκατάσταση'], ['hydra', 'rec', 'hydration', 'ενυδάτωση'],
  ['stress', 'rec', 'stress', 'στρες'], ['cortisol', 'rec', 'cortisol', 'κορτιζόλη'],
  // positive performance
  ['pr', 'pos', 'PR', 'ρεκόρ (PR)'], ['1rm', 'pos', '1RM', 'μέγιστη επανάληψη'], ['strength', 'pos', 'strength gain', 'αύξηση δύναμης'],
  ['reppr', 'pos', 'rep PR', 'ρεκόρ επαναλήψεων'], ['rankup', 'pos', 'rank up', 'ανέβασμα rank'], ['streak', 'pos', 'streak', 'σερί'],
  ['volpr', 'pos', 'volume PR', 'ρεκόρ όγκου'], ['consist', 'pos', 'consistency', 'συνέπεια'],
  // warnings
  ['xdeficit', 'warn', 'excessive deficit', 'υπερβολικό έλλειμμα'], ['xfatigue', 'warn', 'accumulated fatigue', 'συσσωρευμένη κόπωση'],
  ['mloss', 'warn', 'muscle loss', 'απώλεια μυών'], ['lowprot', 'warn', 'low protein', 'χαμηλή πρωτεΐνη'], ['plateau', 'warn', 'plateau', 'στασιμότητα'],
  ['overtrain', 'warn', 'overtraining', 'υπερπροπόνηση'], ['poorsleep', 'warn', 'poor sleep', 'κακός ύπνος'], ['injury', 'warn', 'injury risk', 'κίνδυνος τραυματισμού'],
].map(([id, cat, en, el]) => ({ id, cat, en, el }));

// CoachKw.find(text, max) → [{ id, cat, start, end }] (sorted by position): the first place each term appears, longest terms first,
// never overlapping, at most `max` (default 4). Matching ignores accents and case (all-caps terms like PR / TDEE / 1RM only match in capitals),
// takes plurals and Greek endings (πρωτεΐνη / πρωτεΐνης / πρωτεΐνες), and only whole words.
const CoachKw = (() => {
  const L = '\\p{L}\\p{N}';
  const fold = c => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ');
  const GR = /[Ͱ-Ͽ]/;
  // one word of a term as a pattern: Greek words drop their ending (2 letters max) and take any short one; English takes s / es
  function word(w, caps){
    if(caps) return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:s|\'s)?';
    const f = fold(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if(GR.test(f) && f.length > 4){ const stem = f.replace(/(ου|ων|ες|ος|ας|ης|α|η|ο|ε|ι|σ)$/, ''); return stem + '\\p{L}{0,3}'; }
    return f + '(?:s|es)?';
  }
  const pats = [];
  COACH_KW.forEach(k => [['en', k.en], ['el', k.el]].forEach(([lg, s]) => {
    const term = s.replace(/\s*\(.*?\)\s*/g, ' ').trim(); if(lg === 'el' && term === k.en) return;   // the same acronym twice
    const caps = /\b[A-Z0-9]*[A-Z][A-Z0-9]*\b/.test(term) && /[A-Z]{2}|\d[A-Z]/.test(term);   // PR, TDEE, 1RM, rep PR: searched with capitals kept
    // in a term with capitals, its ordinary words still take either case for their first letter (Rep PR at the start of a sentence)
    const any = w => { const f = word(w, false), c = f[0]; return /\p{L}/u.test(c) && c.toUpperCase() !== c ? `[${c}${c.toUpperCase()}]` + f.slice(1) : f; };
    const src = term.split(/\s+/).map(w => /^[A-Z0-9]{2,}$/.test(w) ? word(w, true) : caps ? any(w) : word(w, false)).join('\\s+');
    pats.push({ k, len: term.length, caps, re: new RegExp(`(?<![${L}])${src}(?![${L}])`, 'gu') });
  }));
  pats.sort((a, b) => b.len - a.len);
  // the folded text keeps one character per original character (NFD marks dropped), so positions map back 1:1
  function folded(s){ let out = ''; for(const ch of s){ const f = fold(ch); out += f.length === ch.length ? f : ch.length === 1 ? (f[0] || ch) : ch; } return out; }
  // all-caps words in a term stay case-sensitive: the folded text keeps capitals for them
  function capsFold(s){ let out = ''; for(const ch of s){ const f = ch.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ς/g, 'σ'); out += f.length === ch.length ? f : ch; } return out; }
  function find(text, max){
    const s = String(text || ''), lo = folded(s), up = capsFold(s), taken = [], seen = new Set(), out = []; max = max == null ? 4 : max;
    for(const p of pats){ if(seen.has(p.k.id)) continue; p.re.lastIndex = 0; const hay = p.caps ? up : lo; let m;
      while((m = p.re.exec(hay))){ const a = m.index, b = a + m[0].length;
        if(taken.some(([x, y]) => a < y && b > x)) continue;
        taken.push([a, b]); seen.add(p.k.id); out.push({ id: p.k.id, cat: p.k.cat, start: a, end: b }); break; } }
    return out.sort((a, b) => a.start - b.start).slice(0, max);
  }
  const byId = id => COACH_KW.find(k => k.id === id) || null;
  const label = (id, lg) => { const k = byId(id); return k ? (lg === 'el' ? k.el : k.en) : ''; };
  return { find, byId, label, list: () => COACH_KW.slice() };
})();
if(typeof module !== 'undefined') module.exports = { COACH_KW, CoachKw };
