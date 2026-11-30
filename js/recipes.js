// Patch 40 (#69) Recipes 2.0: preset recipes + AI-suggested recipes, one set of rules.
//  - validate(): the AI answer must have a title, 2-20 ingredients with names and amounts, 2-20 steps. Anything else is refused and never saved.
//  - nutrition(): calories and macros are ALWAYS worked out from the food list (the app's own data). Whatever numbers the AI writes are thrown away.
//    An ingredient the food list cannot find is left out and named, so the total is labelled an estimate instead of pretending to be exact.
//  - toMeal(): the saved record is an ordinary `meals` record (the same fields the Cook form saves), so edit / delete / Cook Again / logging all keep working.
const Recipes = (() => {
  const L = () => (typeof lang !== 'undefined' && lang === 'el') ? 1 : 0;
  const clampInt = (v, lo, hi, d) => { v = Math.round(Number(v)); return v >= lo && v <= hi ? v : d; };
  const txt = (v, max) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

  // Preset recipes in the app language, same shape as a validated AI recipe.
  function presets(){
    return PRESET_RECIPES.map(p => ({ id: p.id, title: p.title[L()], servings: p.servings, minutes: p.minutes, preset: true,
      ingredients: p.ing.map(i => ({ name: i[L()], name_en: i[2], grams: i[3], note: null })), steps: p.steps.map(s => s[L()]) }));
  }

  // The structured-answer gate. Returns { ok:true, recipe } or { ok:false, why }.
  function validate(raw){
    if(!raw || typeof raw !== 'object') return { ok: false, why: 'not an object' };
    const title = txt(raw.title, 80); if(!title) return { ok: false, why: 'no title' };
    if(!Array.isArray(raw.ingredients)) return { ok: false, why: 'no ingredients' };
    const ing = [];
    for(const i of raw.ingredients){
      const name = txt(i && i.name, 80), g = Number(i && i.grams);
      if(!name || !(g >= 0.5 && g <= 5000)) return { ok: false, why: 'bad ingredient' };
      ing.push({ name, name_en: txt(i.name_en, 80) || name, grams: Math.round(g * 10) / 10, note: txt(i.note, 80) || null });
    }
    if(ing.length < 2 || ing.length > 20) return { ok: false, why: 'ingredient count' };
    if(!Array.isArray(raw.steps)) return { ok: false, why: 'no steps' };
    const steps = raw.steps.map(s => txt(s, 400)).filter(Boolean);
    if(steps.length < 2 || steps.length > 20 || steps.length !== raw.steps.length) return { ok: false, why: 'bad steps' };
    const minutes = Number(raw.minutes);
    return { ok: true, recipe: { title, servings: clampInt(raw.servings, 1, 12, 1), minutes: minutes >= 1 && minutes <= 600 ? Math.round(minutes) : null, ingredients: ing, steps } };
  }

  // matchIng() will fall back to a single word ("zorblax root" -> some root vegetable). For a recipe that would invent calories, so a match only counts
  // when every word of the ingredient name is found (allowing endings: mince / minced) in the food it found.
  const toks = x => norm(x).split(/[^a-zα-ω0-9]+/).filter(w => w.length > 1);
  const same = (a, b) => a === b || (a.length >= 3 && b.length >= 3 && (a.startsWith(b) || b.startsWith(a)));
  function lookup(i){
    const ref = matchIng([i.name_en, i.name]); if(!ref) return null; const g = ref.type === 'gen' && GENBY[ref.id], have = toks((ref.name || '') + ' ' + (g ? (g.en || '') + ' ' + (g.el || '') : ''));   // the food's English and Greek names, whatever language the app is in
    return [i.name_en, i.name].some(q => { const w = toks(q); return w.length && w.every(x => have.some(h => same(x, h))); }) ? ref : null; }
  const rowsOf = (r, n) => { const k = n / (r.servings || 1);
    return r.ingredients.map(i => ({ name: i.name, note: i.note || null, grams: Math.round(i.grams * k * 10) / 10, ref: lookup(i) })); };

  // Per serving (does not change with the number of servings you cook) + what could not be looked up.
  function nutrition(r, n){
    n = n || r.servings || 1; const rows = rowsOf(r, n), have = rows.filter(x => x.ref), tot = mealTotals(have.map(x => ({ ref: x.ref, grams: x.grams })));
    const per = k => Math.round(tot[k] / n * 10) / 10;
    return { kcal: Math.round(tot.kcal / n), protein: per('protein'), carbs: per('carbs'), fat: per('fat'), total: tot, rows,
      missing: rows.filter(x => !x.ref).map(x => x.name), complete: !!rows.length && have.length === rows.length };
  }

  // A meals record for n servings. Null unless every ingredient is in the food list (otherwise the Cook form lets the person pick the missing ones).
  function toMeal(r, n, source){
    const nu = nutrition(r, n); if(!nu.complete) return null; const now = new Date().toISOString(), raw = nu.total.raw, m = 100 / raw, tot = nu.total;
    return { id: uid(), name: r.title, ingredients: nu.rows.map(x => ({ ref: x.ref, grams: x.grams })), rawWeight: raw, cookedWeight: raw, cookedEstimated: true,
      kcal: Math.round(tot.kcal * m), protein: r1(tot.protein * m), carbs: r1(tot.carbs * m), fat: r1(tot.fat * m), fiber: r1(tot.fib * m), salt: Math.round(tot.na * m / 400 * 100) / 100, potassium: Math.round(tot.k * m),
      total: { kcal: Math.round(tot.kcal), protein: r1(tot.protein), carbs: r1(tot.carbs), fat: r1(tot.fat) },
      recipe: { title: r.title, servings: n, minutes: r.minutes || null, own: false, source: source || 'ai', steps: r.steps.slice(),
        ingredients: nu.rows.map(x => ({ name: x.name, grams: x.grams, note: x.note })) },
      createdAt: now, cookedAt: now, updatedAt: now, timesCooked: 1 };
  }

  // Grams of one serving of a saved recipe (for one-tap logging); 0 when the record has no serving count.
  const servingGrams = m => { const s = m && m.recipe && +m.recipe.servings; return s > 0 && m.cookedWeight > 0 ? m.cookedWeight / s : 0; };

  // Add what is not already in the kitchen to Groceries. Skips anything already on the list (not bought yet). Returns { added, skipped }.
  function shop(r, n){
    let added = 0, skipped = 0;
    rowsOf(r, n).forEach(x => { const k = x.ref && typeof fridgeKeyForRef === 'function' ? fridgeKeyForRef(x.ref) : null, f = k && foods.find(z => z.id === k.foodId);
      if(f && stockOf(f.id) >= x.grams){ skipped++; return; }
      const nm = f ? foodName(f) : x.name;
      if(groc.some(g => !g.done && (f ? g.foodId === f.id : norm(g.name) === norm(nm)))){ skipped++; return; }
      groc.push({ id: uid(), foodId: f ? f.id : null, name: nm, count: f ? (f.usualCount || 1) : 1, size: f ? (f.usualPack || null) : null, unit: f ? f.unit : 'g', why: null, done: false, addedAt: new Date().toISOString() }); added++; });
    if(added) saveGroc();
    return { added, skipped };
  }
  return { presets, validate, nutrition, toMeal, servingGrams, shop };
})();
