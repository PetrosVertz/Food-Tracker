"""Credibility gate for built-in foods: a food enters the app only if every rule below passes.

Numbers come straight from the official USDA archive (per 100 g edible portion). Rules:
 1 complete: kcal, protein, fat, carbohydrate (and fibre, see below) are present
 2 physically possible: nothing negative, macros <= 100 g, macros + water <= 103 g, fibre <= carbs, kcal <= 900
 3 adds up: stated kcal sits inside the range the macros predict (4/4/9 kcal per g, fibre 0-2 kcal per g, alcohol 7), +-15% and 8 kcal
 4 parts fit the whole: saturated fat <= fat, sugar <= carbs, sodium / potassium not absurd
 5 fits its type: a vegetable is not 400 kcal, an oil is not 20% fat, meat / fish / eggs carry protein
Fibre may be missing only for foods that have none worth counting (meat, fish, eggs, dairy, oils, rice, pasta, bread).
"""
KEYS = {1008: "kcal", 1003: "protein", 1004: "fat", 1005: "tc", 1079: "fiber", 1093: "sodium", 1092: "potassium",
        2000: "sugar", 1258: "satFat", 1051: "water", 1018: "alcohol"}
NO_FIBRE_OK = ('meat', 'fish', 'eggs', 'dairy', 'oils', 'rice', 'pasta', 'bread')
ENVELOPE = {'veg': [('kcal', 0, 160)], 'fruit': [('kcal', 0, 350)], 'legumes': [('kcal', 0, 420)], 'nuts': [('kcal', 100, 720)],
            'oils': [('kcal', 0, 900)], 'meat': [('protein', 4, None)], 'fish': [('protein', 4, None)], 'eggs': [('protein', 4, None)],
            'dairy': [('kcal', 0, 760)], 'bread': [('kcal', 0, 560)], 'rice': [('kcal', 0, 420)], 'pasta': [('kcal', 0, 520)]}

def gate(n, cat):
    """Return the list of reasons a food fails (empty list = credible). `n` holds the per-100 g nutrients, `cat` the app category."""
    n = dict(n)
    if 'fiber' not in n and cat in NO_FIBRE_OK:
        n['fiber'] = 0.0
    why = ['missing ' + k for k in ('kcal', 'protein', 'fat', 'tc', 'fiber') if k not in n]
    if why:
        return why
    p, c, fa, fi, k = n['protein'], n['tc'], n['fat'], n['fiber'], n['kcal']
    if min(p, c, fa, fi, k) < 0: why.append('negative')
    if p + c + fa > 100.5: why.append('macros > 100 g')
    if p + c + fa + n.get('water', 0) > 103: why.append('macros + water > 103 g')
    if fi > c + 0.01: why.append('fibre > carbs')
    est = 4 * p + 4 * (c - fi) + 9 * fa + 2 * fi + 7 * n.get('alcohol', 0)
    if k > 900: why.append('kcal > 900')
    elif not (min(est, est + 2 * fi) * 0.85 - 8 <= k <= max(est, est + 2 * fi) * 1.15 + 8): why.append(f'kcal {k:.0f} vs macros {est:.0f}')
    if n.get('satFat', 0) > fa + 0.5: why.append('satFat > fat')
    if n.get('sugar', 0) > c + 0.5: why.append('sugar > carbs')
    if n.get('sodium', 0) > 40000: why.append('sodium absurd')
    if n.get('potassium', 0) > 20000: why.append('potassium absurd')
    for field, lo, hi in ENVELOPE.get(cat, []):
        v = n.get(field, 0)
        if (lo is not None and v < lo) or (hi is not None and v > hi): why.append(f'{cat} {field}={v:.0f} outside {lo}-{hi}')
    return why
