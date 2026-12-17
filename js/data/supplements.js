// Supplements catalogue (owner 17 Dec, #3): the gym supplements people use most, with a typical label dose and what each one needs.
// Plain data, no functions. Read by the Add Supplement window (quick picks, wire/02-food.js QUICK), the Log Food reminder cards and
// Full Breakdown (js/today.js supplement needs). Doses are common label doses, always editable. A supplement never counts toward macros.
//
// Row: [id, English, Greek, dose, unit, usual times (SLOTS in data/foods.js), top (1 = shown first as a quick pick), needs]
// needs (all optional):
//   water   extra water for the day in ml (added to the day's water target while the supplement is on the list)
//   with    how to take it: 'meal' (with a meal), 'carbs' (with a meal that has carbs and protein), 'fat' (with a meal that has some fat),
//           'empty' (on an empty stomach), 'water' (with a big glass of water)
//   carbs   grams of carbs to have with the dose (a pairing tip on the Carbs row, not added to the target)
//   protein grams of protein to have with the dose (a pairing tip on the Protein row, not added to the target)
//   apart   ids it should be kept apart from (a few hours), e.g. iron and calcium
//   late    true = stimulant: not within about 6 hours of bed
// Sources: label doses and the ISSN position stands (creatine 2017, caffeine 2021, beta-alanine 2015, protein 2017, sodium bicarbonate 2021),
// NIH Office of Dietary Supplements fact sheets (vitamin D, iron, zinc, magnesium, calcium, B12, omega-3). Kept short on purpose: the app
// reminds, it does not prescribe.
const SUPP_DATA = [
  // ---- performance ----
  ['creatine', 'Creatine', 'Κρεατίνη', 5, 'g', ['any'], 1, { water: 500, with: 'carbs', carbs: 50, protein: 30 }],
  ['creahcl', 'Creatine HCl', 'Κρεατίνη HCl', 2, 'g', ['any'], 0, { water: 500, with: 'carbs', carbs: 50, protein: 30 }],
  ['caffeine', 'Caffeine', 'Καφεΐνη', 200, 'mg', ['pre'], 1, { water: 250, late: true }],
  ['prewo', 'Pre-Workout', 'Pre-Workout', 1, 'scoops', ['pre'], 1, { water: 300, late: true, with: 'water' }],
  ['betaala', 'Beta-Alanine', 'Βήτα-Αλανίνη', 3.2, 'g', ['any'], 0, { with: 'meal' }],
  ['citrul', 'Citrulline Malate', 'Κιτρουλλίνη', 6, 'g', ['pre'], 0, { water: 250, with: 'water' }],
  ['beet', 'Beetroot / Nitrate', 'Παντζάρι / Νιτρικά', 500, 'mg', ['pre'], 0, {}],
  ['bicarb', 'Sodium Bicarbonate', 'Διττανθρακικό Νάτριο', 20, 'g', ['pre'], 0, { water: 750, with: 'carbs', carbs: 40 }],
  ['hmb', 'HMB', 'HMB', 3, 'g', ['any'], 0, { with: 'meal' }],
  ['betaine', 'Betaine', 'Βεταΐνη', 2.5, 'g', ['pre'], 0, {}],
  ['taurine', 'Taurine', 'Ταυρίνη', 2, 'g', ['pre'], 0, {}],
  ['carnitine', 'L-Carnitine', 'L-Καρνιτίνη', 2, 'g', ['any'], 0, { with: 'carbs', carbs: 40 }],
  // ---- protein and amino acids (log the shake itself as a food for its macros) ----
  ['whey', 'Whey Protein', 'Πρωτεΐνη Whey', 30, 'g', ['post'], 1, { water: 300 }],
  ['casein', 'Casein Protein', 'Πρωτεΐνη Καζεΐνη', 30, 'g', ['bed'], 0, { water: 300 }],
  ['gainer', 'Mass Gainer', 'Mass Gainer', 1, 'scoops', ['post'], 0, { water: 400 }],
  ['eaa', 'EAA', 'EAA', 10, 'g', ['pre'], 0, { water: 300 }],
  ['bcaa', 'BCAA', 'BCAA', 5, 'g', ['pre'], 0, { water: 300 }],
  ['glutamine', 'Glutamine', 'Γλουταμίνη', 5, 'g', ['post'], 0, {}],
  ['collagen', 'Collagen', 'Κολλαγόνο', 10, 'g', ['pre'], 0, { with: 'meal' }],
  // ---- hydration ----
  ['electrolytes', 'Electrolytes', 'Ηλεκτρολύτες', 1, 'scoops', ['pre'], 1, { water: 500, with: 'water' }],
  ['salt', 'Salt Tablets', 'Δισκία Αλατιού', 1, 'tabs', ['pre'], 0, { water: 500, with: 'water' }],
  // ---- vitamins and minerals ----
  ['vitd', 'Vitamin D3', 'Βιταμίνη D3', 2000, 'IU', ['breakfast'], 1, { with: 'fat' }],
  ['vitk2', 'Vitamin K2', 'Βιταμίνη K2', 100, 'mcg', ['breakfast'], 0, { with: 'fat' }],
  ['omega3', 'Omega-3', 'Ωμέγα-3', 1, 'caps', ['dinner'], 1, { with: 'fat' }],
  ['magnesium', 'Magnesium', 'Μαγνήσιο', 300, 'mg', ['bed'], 1, { with: 'meal' }],
  ['zinc', 'Zinc', 'Ψευδάργυρος', 15, 'mg', ['dinner'], 1, { with: 'meal', apart: ['iron', 'calcium'] }],
  ['zma', 'ZMA', 'ZMA', 3, 'caps', ['bed'], 0, { with: 'empty', apart: ['calcium'] }],
  ['multi', 'Multivitamin', 'Πολυβιταμίνη', 1, 'tabs', ['breakfast'], 1, { with: 'meal' }],
  ['vitc', 'Vitamin C', 'Βιταμίνη C', 500, 'mg', ['breakfast'], 1, {}],
  ['b12', 'Vitamin B12', 'Βιταμίνη B12', 500, 'mcg', ['breakfast'], 0, {}],
  ['bcomplex', 'Vitamin B Complex', 'Σύμπλεγμα B', 1, 'tabs', ['breakfast'], 0, { with: 'meal' }],
  ['iron', 'Iron', 'Σίδηρος', 18, 'mg', ['morning'], 0, { with: 'empty', apart: ['calcium', 'zinc', 'caffeine'] }],
  ['calcium', 'Calcium', 'Ασβέστιο', 500, 'mg', ['dinner'], 0, { with: 'meal', apart: ['iron', 'zinc'] }],
  // ---- sleep and stress ----
  ['melatonin', 'Melatonin', 'Μελατονίνη', 1, 'mg', ['bed'], 1, {}],
  ['ashwa', 'Ashwagandha', 'Ασβαγκάντα', 600, 'mg', ['bed'], 1, { with: 'meal' }],
  ['glycine', 'Glycine', 'Γλυκίνη', 3, 'g', ['bed'], 0, {}],
  ['theanine', 'L-Theanine', 'L-Θεανίνη', 200, 'mg', ['bed'], 0, {}],
  ['rhodiola', 'Rhodiola', 'Ροδιόλα', 300, 'mg', ['morning'], 0, { with: 'empty', late: true }],
  ['tartcherry', 'Tart Cherry', 'Ξινό Κεράσι', 500, 'mg', ['bed'], 0, {}],
  // ---- joints and gut ----
  ['glucosamine', 'Glucosamine', 'Γλυκοζαμίνη', 1500, 'mg', ['breakfast'], 0, { with: 'meal' }],
  ['curcumin', 'Turmeric / Curcumin', 'Κουρκουμίνη', 500, 'mg', ['dinner'], 0, { with: 'fat' }],
  ['psyllium', 'Psyllium Fibre', 'Ψύλλιο (Φυτικές Ίνες)', 5, 'g', ['morning'], 0, { water: 500, with: 'water' }],
  ['probiotic', 'Probiotic', 'Προβιοτικά', 1, 'caps', ['breakfast'], 0, { with: 'meal' }],
  ['coq10', 'CoQ10', 'CoQ10', 100, 'mg', ['breakfast'], 0, { with: 'fat' }],
  // ---- other ----
  ['greentea', 'Green Tea Extract', 'Εκχύλισμα Πράσινου Τσαγιού', 500, 'mg', ['breakfast'], 0, { with: 'meal', late: true }],
  ['tongkat', 'Tongkat Ali', 'Tongkat Ali', 400, 'mg', ['morning'], 0, {}],
];
