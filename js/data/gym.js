// Built-in gym data: exercises, muscle heads, equipment, workout types.
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

// ---------- muscles: groups → heads (used by the body map, recovery and suggestions) ----------
const GROUPS = {
  chest:['Chest','Στήθος','up','#ff6b8b'], shoulders:['Shoulders','Ώμοι','up','#ffb547'], back:['Back','Πλάτη','up','#5ab0ff'], arms:['Arms','Χέρια','up','#b388ff'], core:['Core','Κορμός','up','#59d38c'],
  quads:['Quads','Τετρακέφαλοι','low','#c6f432'], hamstrings:['Hamstrings','Οπίσθιοι μηριαίοι','low','#4dd0e1'], glutes:['Glutes','Γλουτοί','low','#ff8a65'], adductors:['Adductors','Προσαγωγοί','low','#f48fb1'], calves:['Calves','Γάμπες','low','#9ccc65'],
  cardio:['Cardio','Cardio','cardio','#90a4ae'], other:['Other','Άλλο','up','#8b949c'] };

const HEADS = {
  chest_upper:['Upper chest','Πάνω στήθος','chest'], chest_mid:['Mid chest','Μέσο στήθος','chest'], chest_lower:['Lower chest','Κάτω στήθος','chest'],
  delt_front:['Front delts','Πρόσθιοι δελτοειδείς','shoulders'], delt_side:['Side delts','Πλάγιοι δελτοειδείς','shoulders'], delt_rear:['Rear delts','Οπίσθιοι δελτοειδείς','shoulders'],
  lats:['Lats','Πλατύς ραχιαίος','back'], upper_back:['Upper back','Πάνω πλάτη','back'], traps:['Traps','Τραπεζοειδής','back'], lower_back:['Lower back','Μέση','back'],
  biceps:['Biceps','Δικέφαλοι','arms'], triceps:['Triceps','Τρικέφαλοι','arms'], forearms:['Forearms','Πήχεις','arms'],
  abs:['Abs','Κοιλιακοί','core'], obliques:['Obliques','Πλάγιοι κοιλιακοί','core'],
  quads:['Quads','Τετρακέφαλοι','quads'], hamstrings:['Hamstrings','Οπίσθιοι μηριαίοι','hamstrings'], glutes:['Glutes','Γλουτοί','glutes'], abductors:['Abductors (side glutes)','Απαγωγοί (πλάγιοι γλουτοί)','glutes'],
  adductors:['Adductors','Προσαγωγοί','adductors'], calves:['Calves','Γάμπες','calves'], cardio:['Cardio','Cardio','cardio'] };

const EQUIP = { barbell:['Barbell','Μπάρα'], dumbbell:['Dumbbells','Αλτήρες'], machine:['Machine','Μηχάνημα'], cable:['Cable','Καλώδιο'], bodyweight:['Bodyweight','Σωματικό βάρος'], kettlebell:['Kettlebell','Kettlebell'], band:['Band','Λάστιχο'] };

const LEGACY_HEAD = { chest:'chest_mid', back:'lats', shoulders:'delt_front', side_delts:'delt_side', rear_delts:'delt_rear', biceps:'biceps', triceps:'triceps', quads:'quads', hamstrings:'hamstrings', glutes:'glutes', calves:'calves', abs:'abs', cardio:'cardio' };

const EQ = { b:'barbell', d:'dumbbell', m:'machine', c:'cable', w:'bodyweight', k:'kettlebell', e:'band' };

// [id, English, Greek, equipment, movement pattern, "muscle:% ..."] — percentages are rough estimates of how much each muscle does the work
const LIB_RAW = [
 // chest
 ['bench','Bench press','Πιέσεις πάγκου','b','press_h','chest_mid:55 delt_front:20 triceps:25'],
 ['incline_bench','Incline bench press','Πιέσεις επικλινούς','b','press_h','chest_upper:55 delt_front:25 triceps:20'],
 ['decline_bench','Decline bench press','Πιέσεις αρνητικού πάγκου','b','press_h','chest_lower:60 triceps:25 delt_front:15'],
 ['db_bench','Dumbbell bench press','Πιέσεις με αλτήρες','d','press_h','chest_mid:60 delt_front:20 triceps:20'],
 ['incline_db','Incline dumbbell press','Επικλινείς πιέσεις με αλτήρες','d','press_h','chest_upper:60 delt_front:25 triceps:15'],
 ['decline_db','Decline dumbbell press','Αρνητικές πιέσεις με αλτήρες','d','press_h','chest_lower:60 triceps:25 delt_front:15'],
 ['machine_press','Chest press machine','Μηχάνημα πιέσεων στήθους','m','press_h','chest_mid:60 delt_front:20 triceps:20'],
 ['incline_machine','Incline chest press machine','Μηχάνημα επικλινών πιέσεων','m','press_h','chest_upper:60 delt_front:25 triceps:15'],
 ['smith_bench','Smith machine bench press','Πιέσεις στο Smith','m','press_h','chest_mid:55 delt_front:20 triceps:25'],
 ['smith_incline','Smith incline press','Επικλινείς πιέσεις στο Smith','m','press_h','chest_upper:55 delt_front:25 triceps:20'],
 ['floor_press','Floor press','Πιέσεις στο πάτωμα','b','press_h','chest_mid:45 triceps:40 delt_front:15'],
 ['cable_fly','Cable fly','Ανοίγματα στα καλώδια','c','fly','chest_mid:80 delt_front:20'],
 ['low_cable_fly','Low-to-high cable fly','Ανοίγματα καλωδίων από κάτω','c','fly','chest_upper:80 delt_front:20'],
 ['high_cable_fly','High-to-low cable fly','Ανοίγματα καλωδίων από πάνω','c','fly','chest_lower:85 delt_front:15'],
 ['pec_deck','Pec deck','Pec deck','m','fly','chest_mid:85 delt_front:15'],
 ['db_fly','Dumbbell fly','Ανοίγματα με αλτήρες','d','fly','chest_mid:80 delt_front:20'],
 ['incline_db_fly','Incline dumbbell fly','Επικλινή ανοίγματα με αλτήρες','d','fly','chest_upper:80 delt_front:20'],
 ['pushup','Push-up','Κάμψεις','w','pushup','chest_mid:50 triceps:30 delt_front:20'],
 ['decline_pushup','Decline push-up','Κάμψεις με πόδια ψηλά','w','pushup','chest_upper:50 delt_front:30 triceps:20'],
 ['dips','Chest dips','Βυθίσεις στήθους','w','dip','chest_lower:55 triceps:30 delt_front:15'],
 ['machine_dip','Dip machine','Μηχάνημα βυθίσεων','m','dip','chest_lower:45 triceps:45 delt_front:10'],
 ['landmine_press','Landmine press','Πιέσεις landmine','b','press_v','chest_upper:45 delt_front:35 triceps:20'],
 ['svend_press','Plate squeeze press','Πιέσεις με δίσκο (Svend)','w','press_h','chest_mid:70 delt_front:20 triceps:10'],
 ['guillotine_press','Guillotine press','Guillotine πιέσεις','b','press_h','chest_upper:55 delt_front:30 triceps:15'],
 ['deficit_pushup','Deficit push-up','Κάμψεις με βάθος','w','pushup','chest_mid:50 triceps:25 delt_front:25'],
 ['iso_chest_press','Plate-Loaded Chest Press','Πρέσα Στήθους Plate-Loaded','m','press_h','chest_mid:60 delt_front:20 triceps:20'],
 ['iso_incline_press','Plate-Loaded Incline Press','Επικλινής Πρέσα Plate-Loaded','m','press_h','chest_upper:60 delt_front:25 triceps:15'],
 ['cable_press','Standing cable chest press','Πιέσεις στήθους στο καλώδιο','c','press_h','chest_mid:55 delt_front:25 triceps:20'],
 ['cable_crossover','Cable crossover','Σταυροί στα καλώδια','c','fly','chest_mid:75 chest_lower:15 delt_front:10'],
 ['single_arm_cable_fly','Single-arm cable fly','Ανοίγματα καλωδίου με ένα χέρι','c','fly','chest_mid:80 delt_front:20'],
 ['decline_cable_fly','Decline cable fly','Ανοίγματα καλωδίων σε αρνητικό','c','fly','chest_lower:80 delt_front:20'],
 ['pec_deck_single','Single-arm pec deck','Pec deck με ένα χέρι','m','fly','chest_mid:85 delt_front:15'],
 ['incline_pushup','Incline push-up','Κάμψεις με χέρια ψηλά','w','pushup','chest_lower:50 triceps:30 delt_front:20'],
 ['archer_pushup','Archer push-up','Κάμψεις τοξότη','w','pushup','chest_mid:55 triceps:25 delt_front:20'],
 ['band_chest_press','Band chest press','Πιέσεις στήθους με λάστιχο','e','press_h','chest_mid:55 delt_front:20 triceps:25'],
 ['band_chest_fly','Band chest fly','Ανοίγματα στήθους με λάστιχο','e','fly','chest_mid:80 delt_front:20'],
 ['reverse_grip_bench','Reverse-grip bench press','Πιέσεις πάγκου με ανάστροφη λαβή','b','press_h','chest_upper:45 triceps:30 delt_front:25'],
 ['hex_press','Hex press','Hex πιέσεις','d','press_h','chest_mid:65 triceps:20 delt_front:15'],
 ['dumbbell_squeeze_press','Dumbbell squeeze press','Πιέσεις με αλτήρες σφιχτά','d','press_h','chest_mid:65 triceps:20 delt_front:15'],
 // shoulders
 ['ohp','Overhead press','Πιέσεις ώμων με μπάρα','b','press_v','delt_front:55 delt_side:15 triceps:30'],
 ['db_shoulder','Dumbbell shoulder press','Πιέσεις ώμων με αλτήρες','d','press_v','delt_front:55 delt_side:20 triceps:25'],
 ['arnold','Arnold press','Arnold press','d','press_v','delt_front:55 delt_side:25 triceps:20'],
 ['machine_shoulder','Shoulder press machine','Μηχάνημα πιέσεων ώμων','m','press_v','delt_front:55 delt_side:20 triceps:25'],
 ['smith_ohp','Smith shoulder press','Πιέσεις ώμων στο Smith','m','press_v','delt_front:55 delt_side:20 triceps:25'],
 ['push_press','Push press','Push press','b','press_v','delt_front:45 triceps:25 quads:15 delt_side:15'],
 ['z_press','Z press','Z press','b','press_v','delt_front:55 triceps:30 abs:15'],
 ['lateral_db','Lateral raise','Πλάγιες ανυψώσεις','d','raise','delt_side:90 traps:10'],
 ['cable_lateral','Cable lateral raise','Πλάγιες στο καλώδιο','c','raise','delt_side:90 traps:10'],
 ['machine_lateral','Lateral raise machine','Μηχάνημα πλάγιων','m','raise','delt_side:95 traps:5'],
 ['lean_lateral','Lean-away lateral raise','Πλάγιες με κλίση','d','raise','delt_side:95 traps:5'],
 ['upright_row','Upright row','Κατακόρυφη κωπηλατική','b','raise','delt_side:50 traps:40 biceps:10'],
 ['cable_upright','Cable upright row','Κατακόρυφη κωπηλατική (καλώδιο)','c','raise','delt_side:50 traps:40 biceps:10'],
 ['front_raise','Front raise','Μπροστινές ανυψώσεις','d','raise','delt_front:85 chest_upper:15'],
 ['cable_front_raise','Cable front raise','Μπροστινές στο καλώδιο','c','raise','delt_front:85 chest_upper:15'],
 ['face_pull','Face pull','Face pull','c','row','delt_rear:55 upper_back:30 traps:15'],
 ['reverse_fly','Reverse dumbbell fly','Ανάστροφα ανοίγματα','d','raise','delt_rear:70 upper_back:30'],
 ['reverse_pec','Reverse pec deck','Ανάστροφο pec deck','m','raise','delt_rear:75 upper_back:25'],
 ['cable_rear_fly','Cable rear delt fly','Οπίσθιοι στο καλώδιο','c','raise','delt_rear:75 upper_back:25'],
 ['band_pull_apart','Band pull-apart','Ανοίγματα με λάστιχο','e','raise','delt_rear:55 upper_back:45'],
 ['y_raise','Incline Y-raise','Y-raise σε πάγκο','d','raise','traps:50 delt_rear:30 delt_side:20'],
 ['cuban_press','Cuban press','Cuban press','d','raise','delt_rear:40 delt_side:35 delt_front:25'],
 ['lu_raise','Lu raise','Lu raise','d','raise','delt_side:70 delt_front:30'],
 ['cable_y_raise','Cable Y-raise','Y-raise στο καλώδιο','c','raise','delt_rear:40 traps:35 delt_side:25'],
 ['hk_landmine_press','Half-kneeling landmine press','Πιέσεις landmine γονατιστός','b','press_v','delt_front:50 triceps:25 chest_upper:25'],
 ['btb_cable_lateral','Behind-the-back cable lateral raise','Πλάγιες στο καλώδιο πίσω από την πλάτη','c','raise','delt_side:95 traps:5'],
 ['single_arm_cable_lateral','Single-arm cable lateral raise','Πλάγιες καλωδίου με ένα χέρι','c','raise','delt_side:90 traps:10'],
 ['seated_lateral','Seated dumbbell lateral raise','Πλάγιες ανυψώσεις καθιστός','d','raise','delt_side:95 traps:5'],
 ['seated_db_press','Seated dumbbell shoulder press','Πιέσεις ώμων με αλτήρες καθιστός','d','press_v','delt_front:50 delt_side:25 triceps:25'],
 ['single_arm_db_press','Single-arm dumbbell press','Πίεση ώμου με ένα αλτήρα','d','press_v','delt_front:55 delt_side:20 triceps:25'],
 ['kb_press','Kettlebell shoulder press','Πιέσεις ώμων με kettlebell','k','press_v','delt_front:50 delt_side:20 triceps:30'],
 ['band_face_pull','Band face pull','Face pull με λάστιχο','e','row','delt_rear:55 upper_back:30 traps:15'],
 ['rope_face_pull_high','High face pull','Face pull ψηλά','c','row','delt_rear:60 upper_back:25 traps:15'],
 ['prone_y_raise','Prone Y-raise','Y-raise μπρούμυτα','w','raise','traps:50 delt_rear:30 upper_back:20'],
 ['bent_over_lateral','Bent-over lateral raise','Πλάγιες σκυφτός','d','raise','delt_rear:70 upper_back:30'],
 ['band_lateral','Band lateral raise','Πλάγιες ανυψώσεις με λάστιχο','e','raise','delt_side:90 traps:10'],
 ['pike_pushup','Pike push-up','Κάμψεις πάικ','w','pushup','delt_front:55 triceps:30 delt_side:15'],
 ['handstand_pushup','Handstand push-up','Κάμψεις σε στάση χεριών','w','pushup','delt_front:55 triceps:30 traps:15'],
 ['plate_front_raise','Plate front raise','Μπροστινές ανυψώσεις με δίσκο','b','raise','delt_front:85 chest_upper:15'],
 ['bb_front_raise','Barbell front raise','Μπροστινές ανυψώσεις με μπάρα','b','raise','delt_front:85 chest_upper:15'],
 ['machine_rear_delt_single','Single-arm rear delt machine','Οπίσθιοι δελτοειδείς με ένα χέρι','m','raise','delt_rear:75 upper_back:25'],
 // back
 ['deadlift','Deadlift','Άρσεις θανάτου','b','hinge','lower_back:30 glutes:25 hamstrings:30 traps:15'],
 ['sumo_deadlift','Sumo deadlift','Sumo άρσεις θανάτου','b','hinge','glutes:30 quads:25 lower_back:25 adductors:20'],
 ['trap_bar_dl','Trap bar deadlift','Άρσεις με εξάγωνη μπάρα','b','hinge','quads:30 glutes:25 lower_back:25 hamstrings:20'],
 ['rack_pull','Rack pull','Rack pull','b','hinge','lower_back:35 traps:30 glutes:20 hamstrings:15'],
 ['bb_row','Barbell row','Κωπηλατική με μπάρα','b','row','upper_back:35 lats:35 delt_rear:15 biceps:15'],
 ['pendlay_row','Pendlay row','Pendlay row','b','row','upper_back:40 lats:30 delt_rear:15 biceps:15'],
 ['tbar_row','T-bar row','Κωπηλατική T-bar','b','row','upper_back:40 lats:30 delt_rear:15 biceps:15'],
 ['db_row','One-arm dumbbell row','Κωπηλατική με αλτήρα','d','row','lats:50 upper_back:25 biceps:15 delt_rear:10'],
 ['chest_supported_row','Chest-supported row','Κωπηλατική με στήριξη στήθους','d','row','upper_back:45 lats:30 delt_rear:15 biceps:10'],
 ['seal_row','Seal row','Seal row','b','row','upper_back:45 lats:30 delt_rear:15 biceps:10'],
 ['seated_row','Seated cable row','Κωπηλατική καθιστή (καλώδιο)','c','row','lats:40 upper_back:35 biceps:15 delt_rear:10'],
 ['machine_row','Row machine','Μηχάνημα κωπηλατικής','m','row','upper_back:40 lats:35 biceps:15 delt_rear:10'],
 ['meadows_row','Meadows row','Meadows row','b','row','lats:50 upper_back:25 biceps:15 delt_rear:10'],
 ['inverted_row','Inverted row','Ανεστραμμένη κωπηλατική','w','row','upper_back:45 lats:30 biceps:15 delt_rear:10'],
 ['lat_pulldown','Lat pulldown','Έλξεις τροχαλίας','c','pulldown','lats:60 biceps:20 upper_back:15 delt_rear:5'],
 ['close_pulldown','Close-grip pulldown','Έλξεις τροχαλίας κλειστή λαβή','c','pulldown','lats:60 biceps:25 upper_back:15'],
 ['single_pulldown','Single-arm cable pulldown','Έλξεις τροχαλίας με ένα χέρι','c','pulldown','lats:70 biceps:20 upper_back:10'],
 ['straight_arm','Straight-arm pulldown','Έλξεις με τεντωμένα χέρια','c','pullover','lats:90 abs:10'],
 ['pullover_db','Dumbbell pullover','Pullover με αλτήρα','d','pullover','lats:60 chest_mid:30 triceps:10'],
 ['pullup','Pull-up','Έλξεις','w','pulldown','lats:60 biceps:20 upper_back:15 abs:5'],
 ['chinup','Chin-up','Έλξεις ανάποδη λαβή','w','pulldown','lats:50 biceps:35 upper_back:15'],
 ['assisted_pullup','Assisted pull-up machine','Υποβοηθούμενες έλξεις','m','pulldown','lats:60 biceps:20 upper_back:20'],
 ['hyperextension','Back extension','Εκτάσεις μέσης','m','hinge','lower_back:50 glutes:30 hamstrings:20'],
 ['good_morning','Good morning','Good morning','b','hinge','hamstrings:45 lower_back:35 glutes:20'],
 ['superman','Superman','Superman','w','core_stab','lower_back:70 glutes:30'],
 ['shrug_bb','Barbell shrug','Shrugs με μπάρα','b','shrug','traps:100'],
 ['shrug_db','Dumbbell shrug','Shrugs με αλτήρες','d','shrug','traps:100'],
 ['farmer','Farmer’s carry','Μεταφορά αγρότη','d','carry','forearms:35 traps:30 obliques:20 abs:15'],
 ['kroc_row','Kroc row','Kroc row','d','row','lats:45 upper_back:30 biceps:15 delt_rear:10'],
 ['tbar_chest_supported','Chest-supported T-bar row','Κωπηλατική T-bar με στήριξη στήθους','m','row','upper_back:45 lats:30 delt_rear:15 biceps:10'],
 ['single_arm_cable_row','Single-arm cable row','Κωπηλατική καλωδίου με ένα χέρι','c','row','lats:45 upper_back:30 biceps:15 delt_rear:10'],
 ['iso_row','Plate-Loaded Row','Κωπηλατική Plate-Loaded','m','row','upper_back:40 lats:35 biceps:15 delt_rear:10'],
 ['iso_pulldown','Plate-Loaded Pulldown','Κάτω Έλξη Plate-Loaded','m','pulldown','lats:60 biceps:20 upper_back:20'],
 ['wide_pulldown','Wide-grip pulldown','Έλξεις τροχαλίας πλατιά λαβή','c','pulldown','lats:65 upper_back:20 biceps:15'],
 ['reverse_grip_pulldown','Reverse-grip pulldown','Έλξεις τροχαλίας ανάποδη λαβή','c','pulldown','lats:55 biceps:35 upper_back:10'],
 ['neutral_pulldown','Neutral-grip pulldown','Έλξεις τροχαλίας ουδέτερη λαβή','c','pulldown','lats:60 biceps:20 upper_back:20'],
 ['wide_pullup','Wide-grip pull-up','Έλξεις πλατιά λαβή','w','pulldown','lats:65 upper_back:20 biceps:15'],
 ['neutral_pullup','Neutral-grip pull-up','Έλξεις ουδέτερη λαβή','w','pulldown','lats:55 biceps:25 upper_back:20'],
 ['band_pulldown','Band pulldown','Έλξεις με λάστιχο','e','pulldown','lats:60 biceps:20 upper_back:20'],
 ['band_row','Band row','Κωπηλατική με λάστιχο','e','row','upper_back:40 lats:35 biceps:15 delt_rear:10'],
 ['high_row','High row machine','Μηχάνημα ψηλής κωπηλατικής','m','row','upper_back:45 lats:30 delt_rear:15 biceps:10'],
 ['underhand_bb_row','Underhand barbell row','Κωπηλατική με ανάποδη λαβή','b','row','lats:40 upper_back:25 biceps:25 delt_rear:10'],
 ['smith_row','Smith machine row','Κωπηλατική στο Smith','m','row','upper_back:40 lats:35 biceps:15 delt_rear:10'],
 ['helms_row','Helms row','Helms row','d','row','upper_back:45 lats:30 delt_rear:15 biceps:10'],
 ['cable_shrug','Cable shrug','Shrugs στο καλώδιο','c','shrug','traps:100'],
 ['machine_shrug','Shrug machine','Μηχάνημα shrugs','m','shrug','traps:100'],
 ['smith_shrug','Smith machine shrug','Shrugs στο Smith','m','shrug','traps:100'],
 ['deficit_deadlift','Deficit deadlift','Άρσεις θανάτου με βάθος','b','hinge','lower_back:30 hamstrings:30 glutes:25 quads:15'],
 ['snatch_grip_dl','Snatch-grip deadlift','Άρσεις θανάτου με πλατιά λαβή','b','hinge','upper_back:30 hamstrings:30 glutes:25 lower_back:15'],
 ['db_deadlift','Dumbbell deadlift','Άρσεις θανάτου με αλτήρες','d','hinge','glutes:30 hamstrings:30 quads:20 lower_back:20'],
 ['lat_prayer','Kneeling cable lat prayer','Lat prayer στο καλώδιο','c','pullover','lats:90 abs:10'],
 ['machine_pullover','Pullover machine','Μηχάνημα pullover','m','pullover','lats:80 chest_mid:10 triceps:10'],
 ['bench_back_ext','Bench back extension','Εκτάσεις μέσης σε πάγκο','w','hinge','lower_back:55 glutes:25 hamstrings:20'],
 ['bird_dog','Bird dog','Bird dog','w','core_stab','lower_back:40 glutes:35 abs:25'],
 // arms
 ['bb_curl','Barbell curl','Κάμψεις με μπάρα','b','curl','biceps:85 forearms:15'],
 ['ez_curl','EZ-bar curl','Κάμψεις με EZ μπάρα','b','curl','biceps:85 forearms:15'],
 ['db_curl','Dumbbell curl','Κάμψεις με αλτήρες','d','curl','biceps:85 forearms:15'],
 ['hammer_curl','Hammer curl','Σφυριά','d','curl','biceps:55 forearms:45'],
 ['incline_curl','Incline dumbbell curl','Κάμψεις σε επικλινή πάγκο','d','curl','biceps:90 forearms:10'],
 ['concentration','Concentration curl','Κάμψεις συγκέντρωσης','d','curl','biceps:90 forearms:10'],
 ['spider_curl','Spider curl','Spider curl','d','curl','biceps:90 forearms:10'],
 ['cable_curl','Cable curl','Κάμψεις στο καλώδιο','c','curl','biceps:85 forearms:15'],
 ['bayesian_curl','Bayesian cable curl','Bayesian κάμψεις','c','curl','biceps:90 forearms:10'],
 ['rope_hammer','Rope hammer curl','Σφυριά με σχοινί','c','curl','biceps:55 forearms:45'],
 ['preacher','Preacher curl machine','Μηχάνημα Scott','m','curl','biceps:90 forearms:10'],
 ['ez_preacher','EZ-bar preacher curl','Scott με EZ μπάρα','b','curl','biceps:90 forearms:10'],
 ['reverse_curl','Reverse curl','Ανάστροφες κάμψεις','b','curl','forearms:60 biceps:40'],
 ['wrist_curl','Wrist curl','Κάμψεις καρπών','d','curl','forearms:100'],
 ['reverse_wrist','Reverse wrist curl','Ανάστροφες κάμψεις καρπών','d','curl','forearms:100'],
 ['pushdown','Triceps pushdown','Εκτάσεις τρικεφάλων (καλώδιο)','c','ext','triceps:100'],
 ['rope_pushdown','Rope pushdown','Εκτάσεις με σχοινί','c','ext','triceps:100'],
 ['overhead_cable','Overhead cable extension','Εκτάσεις πάνω από το κεφάλι (καλώδιο)','c','ext','triceps:100'],
 ['skullcrusher','Skull crusher','Skull crusher','b','ext','triceps:95 forearms:5'],
 ['db_overhead','Dumbbell overhead extension','Εκτάσεις πάνω από το κεφάλι (αλτήρας)','d','ext','triceps:100'],
 ['kickback','Triceps kickback','Kickback τρικεφάλων','d','ext','triceps:100'],
 ['jm_press','JM press','JM press','b','ext','triceps:80 chest_mid:20'],
 ['close_bench','Close-grip bench press','Πιέσεις κλειστής λαβής','b','press_h','triceps:50 chest_mid:35 delt_front:15'],
 ['tri_machine','Triceps machine','Μηχάνημα τρικεφάλων','m','ext','triceps:100'],
 ['bench_dips','Bench dips','Βυθίσεις σε πάγκο','w','dip','triceps:75 delt_front:15 chest_lower:10'],
 ['diamond_pushup','Diamond push-up','Κάμψεις διαμάντι','w','pushup','triceps:55 chest_mid:30 delt_front:15'],
 ['zottman','Zottman curl','Zottman κάμψεις','d','curl','biceps:60 forearms:40'],
 ['drag_curl','Drag curl','Drag κάμψεις','b','curl','biceps:90 forearms:10'],
 ['cross_body_hammer','Cross-body hammer curl','Σφυριά σταυρωτά','d','curl','biceps:55 forearms:45'],
 ['preacher_db','Dumbbell preacher curl','Scott με αλτήρα','d','curl','biceps:90 forearms:10'],
 ['seated_db_curl','Seated dumbbell curl','Κάμψεις με αλτήρες καθιστός','d','curl','biceps:85 forearms:15'],
 ['alt_db_curl','Alternating dumbbell curl','Εναλλάξ κάμψεις με αλτήρες','d','curl','biceps:85 forearms:15'],
 ['high_cable_curl','High cable curl','Κάμψεις στο ψηλό καλώδιο','c','curl','biceps:90 forearms:10'],
 ['lying_cable_curl','Lying cable curl','Κάμψεις στο καλώδιο ξαπλωτός','c','curl','biceps:90 forearms:10'],
 ['reverse_cable_curl','Reverse cable curl','Ανάστροφες κάμψεις στο καλώδιο','c','curl','forearms:60 biceps:40'],
 ['band_curl','Band curl','Κάμψεις με λάστιχο','e','curl','biceps:85 forearms:15'],
 ['biceps_machine','Biceps curl machine','Μηχάνημα δικεφάλων','m','curl','biceps:90 forearms:10'],
 ['tate_press','Tate press','Tate press','d','ext','triceps:100'],
 ['cross_body_ext','Cross-body triceps extension','Εκτάσεις τρικεφάλων σταυρωτά','c','ext','triceps:100'],
 ['single_arm_pushdown','Single-arm cable pushdown','Εκτάσεις τρικεφάλων με ένα χέρι','c','ext','triceps:100'],
 ['reverse_pushdown','Reverse-grip pushdown','Εκτάσεις τρικεφάλων ανάποδη λαβή','c','ext','triceps:90 forearms:10'],
 ['ez_overhead','EZ-bar overhead extension','Εκτάσεις πάνω από το κεφάλι με EZ','b','ext','triceps:100'],
 ['db_skullcrusher','Dumbbell skull crusher','Skull crusher με αλτήρες','d','ext','triceps:95 forearms:5'],
 ['band_pushdown','Band pushdown','Εκτάσεις τρικεφάλων με λάστιχο','e','ext','triceps:100'],
 ['band_overhead_ext','Band overhead extension','Εκτάσεις πάνω από το κεφάλι με λάστιχο','e','ext','triceps:100'],
 ['smith_close_bench','Smith close-grip bench press','Πιέσεις κλειστής λαβής στο Smith','m','press_h','triceps:55 chest_mid:30 delt_front:15'],
 ['dip_bar_triceps','Triceps dips','Βυθίσεις τρικεφάλων','w','dip','triceps:65 chest_lower:20 delt_front:15'],
 ['close_pushup','Close-grip push-up','Κάμψεις κλειστής λαβής','w','pushup','triceps:50 chest_mid:35 delt_front:15'],
 ['bodyweight_tri_ext','Bodyweight triceps extension','Εκτάσεις τρικεφάλων με το σώμα','w','ext','triceps:100'],
 ['wrist_roller','Wrist roller','Wrist roller','w','curl','forearms:100'],
 ['cable_wrist_curl','Cable wrist curl','Κάμψεις καρπών στο καλώδιο','c','curl','forearms:100'],
 ['bb_wrist_curl','Barbell wrist curl','Κάμψεις καρπών με μπάρα','b','curl','forearms:100'],
 ['plate_pinch','Plate pinch hold','Κράτημα δίσκων με τσίμπημα','w','carry','forearms:80 traps:20'],
 ['dead_hang','Dead hang','Κρέμασμα στο μονόζυγο','w','hang','forearms:50 lats:30 upper_back:20'],
 ['active_hang','Active hang','Ενεργό κρέμασμα','w','hang','lats:40 upper_back:30 forearms:30'],
 ['flexed_arm_hang','Flexed-arm hang','Κρέμασμα με λυγισμένα χέρια','w','hang','biceps:40 lats:30 forearms:30'],
 ['towel_hang','Towel hang','Κρέμασμα με πετσέτα','w','hang','forearms:70 lats:20 upper_back:10'],
 // core
 ['cable_crunch','Cable crunch','Κοιλιακοί στο καλώδιο','c','core_flex','abs:90 obliques:10'],
 ['crunch','Crunch','Κοιλιακοί','w','core_flex','abs:90 obliques:10'],
 ['ab_machine','Ab crunch machine','Μηχάνημα κοιλιακών','m','core_flex','abs:90 obliques:10'],
 ['decline_situp','Decline sit-up','Κοιλιακοί σε αρνητικό πάγκο','w','core_flex','abs:90 obliques:10'],
 ['leg_raise','Hanging leg raise','Ανυψώσεις ποδιών στο μονόζυγο','w','core_flex','abs:85 obliques:15'],
 ['knee_raise','Captain’s chair knee raise','Ανυψώσεις γονάτων','w','core_flex','abs:85 obliques:15'],
 ['ab_wheel','Ab wheel rollout','Ροδάκι κοιλιακών','w','core_stab','abs:80 obliques:10 lats:10'],
 ['plank','Plank','Σανίδα','w','core_stab','abs:70 obliques:30'],
 ['reverse_plank','Reverse plank','Ανάποδη σανίδα','w','core_stab','glutes:40 lower_back:30 hamstrings:30'],
 ['bear_hold','Bear hold','Bear hold','w','core_stab','abs:50 quads:25 delt_front:25'],
 ['tuck_lsit','Tuck L-sit','Tuck L-sit','w','core_stab','abs:70 triceps:20 obliques:10'],
 ['glute_bridge_hold','Glute bridge hold','Κράτημα γέφυρας γλουτών','w','hip','glutes:70 hamstrings:30'],
 ['side_plank','Side plank','Πλάγια σανίδα','w','core_stab','obliques:80 abs:20'],
 ['dead_bug','Dead bug','Dead bug','w','core_stab','abs:85 obliques:15'],
 ['hollow_hold','Hollow hold','Hollow hold','w','core_stab','abs:90 obliques:10'],
 ['dragon_flag','Dragon flag','Dragon flag','w','core_flex','abs:90 obliques:10'],
 ['russian_twist','Russian twist','Ρώσικες περιστροφές','w','core_flex','obliques:70 abs:30'],
 ['woodchop','Cable woodchop','Woodchop στο καλώδιο','c','core_flex','obliques:75 abs:25'],
 ['pallof','Pallof press','Pallof press','c','core_stab','obliques:70 abs:30'],
 ['lsit','L-sit','L-sit','w','core_stab','abs:80 obliques:10 triceps:10'],
 ['hanging_knee_raise','Hanging knee raise','Ανυψώσεις γονάτων στο μονόζυγο','w','core_flex','abs:85 obliques:15'],
 ['toes_to_bar','Toes-to-bar','Toes-to-bar','w','core_flex','abs:80 obliques:10 forearms:10'],
 ['kneeling_cable_crunch','Kneeling cable crunch','Κοιλιακοί στο καλώδιο γονατιστός','c','core_flex','abs:90 obliques:10'],
 ['oblique_cable_crunch','Cable oblique crunch','Πλάγιοι κοιλιακοί στο καλώδιο','c','core_flex','obliques:75 abs:25'],
 ['bicycle_crunch','Bicycle crunch','Ποδηλατάκι κοιλιακών','w','core_flex','abs:55 obliques:45'],
 ['reverse_crunch','Reverse crunch','Ανάποδοι κοιλιακοί','w','core_flex','abs:90 obliques:10'],
 ['mountain_climber','Mountain climber','Mountain climbers','w','core_stab','abs:60 obliques:20 delt_front:20'],
 ['bear_crawl','Bear crawl','Μπέρ κρόουλ','w','core_stab','abs:50 delt_front:30 quads:20'],
 ['pallof_hold','Pallof hold','Pallof κράτημα','c','core_stab','obliques:70 abs:30'],
 ['suitcase_carry','Suitcase carry','Μεταφορά βαλίτσας','d','carry','obliques:45 forearms:30 traps:25'],
 ['landmine_twist','Landmine twist','Landmine περιστροφές','b','core_flex','obliques:70 abs:30'],
 ['side_bend','Dumbbell side bend','Πλάγιες κάμψεις με αλτήρα','d','core_flex','obliques:90 abs:10'],
 ['v_up','V-up','V-up','w','core_flex','abs:90 obliques:10'],
 ['plank_shoulder_tap','Plank shoulder tap','Σανίδα με αγγίγματα ώμων','w','core_stab','abs:55 obliques:30 delt_front:15'],
 ['ab_wheel_standing','Standing ab wheel rollout','Ροδάκι κοιλιακών όρθιος','w','core_stab','abs:80 obliques:10 lats:10'],
 // quads
 ['squat','Back squat','Καθίσματα','b','squat','quads:50 glutes:30 adductors:10 lower_back:10'],
 ['front_squat','Front squat','Μπροστινά καθίσματα','b','squat','quads:65 glutes:20 abs:10 adductors:5'],
 ['zercher','Zercher squat','Zercher καθίσματα','b','squat','quads:55 glutes:25 upper_back:10 abs:10'],
 ['smith_squat','Smith machine squat','Καθίσματα στο Smith','m','squat','quads:60 glutes:30 adductors:10'],
 ['hack_squat','Hack squat','Hack squat','m','squat','quads:75 glutes:20 adductors:5'],
 ['pendulum_squat','Pendulum squat','Pendulum squat','m','squat','quads:80 glutes:15 adductors:5'],
 ['belt_squat','Belt squat','Belt squat','m','squat','quads:65 glutes:30 adductors:5'],
 ['leg_press','Leg press','Πρέσα ποδιών','m','squat','quads:65 glutes:25 adductors:10'],
 ['single_leg_press','Single-leg press','Πρέσα με ένα πόδι','m','squat','quads:65 glutes:30 adductors:5'],
 ['goblet','Goblet squat','Goblet squat','d','squat','quads:60 glutes:25 adductors:10 abs:5'],
 ['sissy_squat','Sissy squat','Sissy squat','w','squat','quads:100'],
 ['spanish_squat','Spanish squat','Ισπανικά καθίσματα','e','squat','quads:85 glutes:15'],
 ['wall_sit','Wall sit','Κάθισμα στον τοίχο','w','squat','quads:85 glutes:15'],
 // 0.7.11 #18 (owner): tendon work — held (isometric) and slow-lowering moves for the tendon under a muscle that trains hard
 ['leg_ext_hold','Leg extension hold','Ισομετρική έκταση ποδιών','m','legext','quads:100'],
 ['calf_hold','Calf raise hold','Ισομετρική ανύψωση γαμπών','w','calf','calves:100'],
 ['heel_drop','Slow heel drop','Αργό κατέβασμα πτέρνας','w','calf','calves:100'],
 ['ham_bridge_hold','Hamstring bridge hold','Ισομετρική γέφυρα οπίσθιων','w','hip','hamstrings:70 glutes:30'],
 ['wrist_hold','Wrist curl hold','Ισομετρική κάμψη καρπών','d','curl','forearms:100'],
 ['curl_hold','Curl hold','Ισομετρική κάμψη δικεφάλων','d','curl','biceps:85 forearms:15'],
 ['ext_rot_hold','Band external rotation hold','Ισομετρική εξωτερική στροφή ώμου με λάστιχο','e','raise','delt_rear:70 upper_back:30'],
 ['bulgarian','Bulgarian split squat','Βουλγάρικα','d','lunge','quads:50 glutes:40 adductors:10'],
 ['lunges','Walking lunges','Προβολές','d','lunge','quads:50 glutes:40 adductors:10'],
 ['reverse_lunge','Reverse lunge','Ανάστροφες προβολές','d','lunge','glutes:45 quads:45 adductors:10'],
 ['step_up','Step-up','Ανεβάσματα σε πάγκο','d','lunge','quads:50 glutes:45 adductors:5'],
 ['leg_ext','Leg extension','Εκτάσεις ποδιών','m','legext','quads:100'],
 ['hack_squat_bb','Barbell hack squat','Hack squat με μπάρα','b','squat','quads:70 glutes:25 adductors:5'],
 ['reverse_hack','Reverse hack squat','Ανάστροφο hack squat','m','squat','glutes:45 quads:40 hamstrings:15'],
 ['safety_bar_squat','Safety bar squat','Καθίσματα με safety bar','b','squat','quads:55 glutes:30 lower_back:15'],
 ['box_squat','Box squat','Καθίσματα σε κουτί','b','squat','glutes:40 quads:35 hamstrings:15 lower_back:10'],
 ['pause_squat','Pause squat','Καθίσματα με παύση','b','squat','quads:50 glutes:30 adductors:10 lower_back:10'],
 ['cossack','Cossack squat','Cossack καθίσματα','w','squat','adductors:35 quads:35 glutes:30'],
 ['step_down','Step-down','Κατεβάσματα από πάγκο','w','lunge','quads:65 glutes:30 calves:5'],
 ['lateral_lunge','Lateral lunge','Πλάγιες προβολές','d','lunge','adductors:35 quads:35 glutes:30'],
 ['curtsy_lunge','Curtsy lunge','Curtsy προβολές','d','lunge','glutes:50 quads:35 adductors:15'],
 ['smith_split_squat','Smith machine split squat','Split squat στο Smith','m','lunge','quads:50 glutes:40 adductors:10'],
 ['front_foot_split','Front-foot elevated split squat','Split squat με ανύψωση μπροστινού ποδιού','d','lunge','quads:55 glutes:40 adductors:5'],
 ['pistol_squat','Pistol squat','Pistol καθίσματα','w','squat','quads:55 glutes:35 adductors:10'],
 ['jump_squat','Jump squat','Καθίσματα με άλμα','w','squat','quads:55 glutes:30 calves:15'],
 ['box_jump','Box jump','Άλματα σε κουτί','w','squat','quads:45 glutes:35 calves:20'],
 ['sled_leg_press_45','45° leg press','Πρέσα ποδιών 45°','m','squat','quads:60 glutes:30 adductors:10'],
 ['horizontal_leg_press','Horizontal leg press','Οριζόντια πρέσα ποδιών','m','squat','quads:60 glutes:30 adductors:10'],
 ['single_leg_ext','Single-leg extension','Έκταση ποδιού με ένα πόδι','m','legext','quads:100'],
 ['reverse_nordic','Reverse Nordic','Ανάστροφο Nordic','w','legext','quads:100'],
 ['jefferson_curl','Jefferson curl','Jefferson curl','d','hinge','hamstrings:45 lower_back:40 glutes:15'],
 ['smith_rdl','Smith machine Romanian deadlift','Ρουμάνικες στο Smith','m','hinge','hamstrings:55 glutes:30 lower_back:15'],
 ['sl_lying_curl','Single-leg lying curl','Κάμψη ποδιού πρηνηδόν με ένα πόδι','m','legcurl','hamstrings:100'],
 ['band_leg_curl','Band leg curl','Κάμψεις ποδιών με λάστιχο','e','legcurl','hamstrings:100'],
 ['swiss_ball_curl','Stability-ball leg curl','Κάμψεις ποδιών με μπάλα','w','legcurl','hamstrings:75 glutes:25'],
 ['slider_curl','Slider leg curl','Κάμψεις ποδιών με sliders','w','legcurl','hamstrings:80 glutes:20'],
 ['single_leg_hip_thrust','Single-leg hip thrust','Hip thrust με ένα πόδι','w','hip','glutes:85 hamstrings:15'],
 ['db_hip_thrust','Dumbbell hip thrust','Hip thrust με αλτήρα','d','hip','glutes:80 hamstrings:20'],
 ['smith_hip_thrust','Smith machine hip thrust','Hip thrust στο Smith','m','hip','glutes:80 hamstrings:20'],
 ['banded_glute_bridge','Banded glute bridge','Γέφυρα γλουτών με λάστιχο','e','hip','glutes:75 abductors:15 hamstrings:10'],
 ['donkey_kick','Donkey kick','Donkey kick','w','hip','glutes:90 hamstrings:10'],
 ['fire_hydrant','Fire hydrant','Fire hydrant','w','hip','abductors:80 glutes:20'],
 ['banded_lateral_walk','Banded lateral walk','Πλάγιο περπάτημα με λάστιχο','e','hip','abductors:70 glutes:30'],
 ['clamshell','Clamshell','Clamshell','e','hip','abductors:80 glutes:20'],
 ['band_hip_abduction','Standing band hip abduction','Απαγωγή ισχίου όρθιος με λάστιχο','e','hip','abductors:100'],
 ['band_adduction','Band hip adduction','Προσαγωγή ισχίου με λάστιχο','e','hip','adductors:100'],
 ['sumo_squat_kb','Sumo kettlebell squat','Sumo καθίσματα με kettlebell','k','squat','quads:40 glutes:35 adductors:25'],
 // hamstrings
 ['rdl','Romanian deadlift','Ρουμάνικες άρσεις','b','hinge','hamstrings:55 glutes:30 lower_back:15'],
 ['db_rdl','Dumbbell Romanian deadlift','Ρουμάνικες με αλτήρες','d','hinge','hamstrings:55 glutes:30 lower_back:15'],
 ['single_leg_rdl','Single-leg RDL','Ρουμάνικες με ένα πόδι','d','hinge','hamstrings:45 glutes:45 lower_back:10'],
 ['stiff_leg','Stiff-leg deadlift','Άρσεις με τεντωμένα πόδια','b','hinge','hamstrings:60 glutes:25 lower_back:15'],
 ['lying_curl','Lying leg curl','Κάμψεις ποδιών πρηνηδόν','m','legcurl','hamstrings:100'],
 ['seated_curl','Seated leg curl','Κάμψεις ποδιών καθιστός','m','legcurl','hamstrings:100'],
 ['standing_curl','Standing single-leg curl','Κάμψεις ποδιού όρθιος','m','legcurl','hamstrings:100'],
 ['nordic','Nordic curl','Nordic curl','w','legcurl','hamstrings:100'],
 ['glute_ham_raise','Glute-ham raise','Glute-ham raise','m','legcurl','hamstrings:70 glutes:20 calves:10'],
 ['cable_pullthrough','Cable pull-through','Cable pull-through','c','hinge','glutes:55 hamstrings:45'],
 ['kb_swing','Kettlebell swing','Αιωρήσεις kettlebell','k','hinge','glutes:45 hamstrings:35 lower_back:20'],
 // glutes
 ['hip_thrust','Barbell hip thrust','Hip thrust με μπάρα','b','hip','glutes:80 hamstrings:20'],
 ['machine_thrust','Hip thrust machine','Μηχάνημα hip thrust','m','hip','glutes:80 hamstrings:20'],
 ['glute_bridge','Glute bridge','Γέφυρα γλουτών','w','hip','glutes:70 hamstrings:30'],
 ['frog_pump','Frog pump','Frog pump','w','hip','glutes:100'],
 ['glute_machine','Glute kickback machine','Μηχάνημα kickback γλουτών','m','hip','glutes:90 hamstrings:10'],
 ['cable_kickback','Cable kickback','Κλωτσιές στο καλώδιο','c','hip','glutes:90 hamstrings:10'],
 ['reverse_hyper','Reverse hyperextension','Ανάστροφες εκτάσεις μέσης','m','hip','glutes:50 hamstrings:30 lower_back:20'],
 ['hip_ext_45','45° hip extension','Εκτάσεις ισχίου 45°','m','hinge','glutes:55 hamstrings:30 lower_back:15'],
 ['abductor','Hip abductor machine','Μηχάνημα απαγωγών','m','hip','abductors:100'],
 ['cable_abduction','Cable hip abduction','Απαγωγή ισχίου στο καλώδιο','c','hip','abductors:100'],
 // adductors
 ['adductor','Hip adductor machine','Μηχάνημα προσαγωγών','m','hip','adductors:100'],
 ['cable_adduction','Cable hip adduction','Προσαγωγή ισχίου στο καλώδιο','c','hip','adductors:100'],
 ['copenhagen','Copenhagen plank','Copenhagen σανίδα','w','core_stab','adductors:70 obliques:30'],
 ['sumo_squat_db','Sumo dumbbell squat','Sumo καθίσματα με αλτήρα','d','squat','quads:40 glutes:35 adductors:25'],
 // calves
 ['standing_calf','Standing calf raise','Γάμπες όρθιος','m','calf','calves:100'],
 ['seated_calf','Seated calf raise','Γάμπες καθιστός','m','calf','calves:100'],
 ['db_calf','Dumbbell calf raise','Γάμπες με αλτήρες','d','calf','calves:100'],
 ['leg_press_calf','Calf press on leg press','Γάμπες στην πρέσα','m','calf','calves:100'],
 ['smith_calf','Smith calf raise','Γάμπες στο Smith','m','calf','calves:100'],
 ['donkey_calf','Donkey calf raise','Donkey γάμπες','m','calf','calves:100'],
 ['tibialis','Tibialis raise','Ανυψώσεις κνήμης (tibialis)','w','calf','calves:100'],
 ['single_leg_calf','Single-leg calf raise','Γάμπες με ένα πόδι','w','calf','calves:100'],
 ['bw_calf','Bodyweight calf raise','Γάμπες με το βάρος του σώματος','w','calf','calves:100'],
 ['smith_seated_calf','Seated calf raise (plate-loaded)','Γάμπες καθιστός plate-loaded','m','calf','calves:100'],
 ['band_calf','Band calf raise','Γάμπες με λάστιχο','e','calf','calves:100'],
 ['calf_jump','Calf jump','Άλματα γάμπας','w','calf','calves:100'],
 // kettlebell
 ['kb_tgu','Turkish get-up','Turkish get-up','k','core_stab','abs:35 delt_front:25 glutes:25 obliques:15'],
 ['kb_snatch','Kettlebell snatch','Snatch με kettlebell','k','hinge','glutes:35 hamstrings:30 delt_front:20 traps:15'],
 ['kb_clean','Kettlebell clean','Clean με kettlebell','k','hinge','glutes:35 hamstrings:30 traps:20 biceps:15'],
 ['kb_windmill','Kettlebell windmill','Windmill με kettlebell','k','core_stab','obliques:50 hamstrings:25 delt_side:25'],
 ['kb_goblet_lunge','Kettlebell goblet lunge','Προβολές με kettlebell','k','lunge','quads:50 glutes:40 adductors:10'],
 ['kb_row','Kettlebell row','Κωπηλατική με kettlebell','k','row','lats:45 upper_back:30 biceps:15 delt_rear:10'],
 ['kb_halo','Kettlebell halo','Halo με kettlebell','k','raise','delt_front:40 delt_side:30 triceps:30'],
 ['kb_deadlift','Kettlebell deadlift','Άρσεις θανάτου με kettlebell','k','hinge','glutes:35 hamstrings:35 lower_back:30'],
 ['kb_carry','Kettlebell carry','Μεταφορά kettlebell','k','carry','forearms:35 traps:30 obliques:20 abs:15'],
 ['kb_two_hand_swing','American kettlebell swing','Αμερικάνικες αιωρήσεις kettlebell','k','hinge','glutes:40 hamstrings:30 delt_front:15 lower_back:15'],
];

// Cardio left the app (a possible future Cardio tab): the ids that were removed. Old workouts keep their history; saved presets and the week plan drop them (wire/05).
const CARDIO_GONE = new Set(['ski_erg', 'spin_bike', 'recumbent_bike', 'sled_pull', 'cycling_outdoor', 'hiking', 'walking', 'burpee', 'jumping_jacks', 'sprint_intervals', 'treadmill', 'incline_walk', 'bike', 'assault_bike', 'rower', 'stairs', 'elliptical', 'running', 'jump_rope', 'battle_ropes', 'swimming', 'sled_push']);

// Timed holds: id → seconds that count as ONE rep-equivalent for volume, recovery and progress (the time itself is saved in the set's reps field, as always).
// A hang is easier on the muscles than a plank, so each has its own factor. Everything here shows a time box and a countdown with a ding on the card.
const HOLD = { dead_hang: 8, active_hang: 6, flexed_arm_hang: 3, towel_hang: 6, plank: 10, side_plank: 8, reverse_plank: 8, bear_hold: 8, hollow_hold: 6, lsit: 4, tuck_lsit: 5,
  wall_sit: 8, glute_bridge_hold: 8, copenhagen: 6, pallof_hold: 6, spanish_squat: 6, superman: 5, plate_pinch: 6,
  farmer: 5, suitcase_carry: 5, kb_carry: 5,   // carries are timed (15 Dec 2026): seconds walked
  leg_ext_hold: 6, calf_hold: 6, ham_bridge_hold: 8, wrist_hold: 5, curl_hold: 5, ext_rot_hold: 5 };   // 0.7.11 #18: tendon holds

// 0.7.11 #18 (owner): tendon work per muscle (Strength by Muscle row / Gym hub group key): held and slow-lowering moves that load the tendon
// under that muscle. The first id is the Gym Coach's pick when a muscle's training has grown for months with none of these (GymIntel.tendonNeed).
const TENDON = { quads: ['leg_ext_hold', 'spanish_squat', 'wall_sit', 'reverse_nordic'], hamstrings: ['ham_bridge_hold', 'nordic'], calves: ['calf_hold', 'heel_drop', 'tibialis'],
  forearms: ['wrist_hold', 'plate_pinch', 'dead_hang'], biceps: ['curl_hold'], shoulders: ['ext_rot_hold'], adductors: ['copenhagen'], glutes: ['glute_bridge_hold'] };
const TENDON_IDS = new Set(Object.values(TENDON).flat());
// the moves added for tendon work (0.7.11): hidden from lists while TENDON_ON is off (config.js); the older ones above (Spanish squat, wall sit …) always show
const TENDON_NEW = new Set(['leg_ext_hold', 'calf_hold', 'heel_drop', 'ham_bridge_hold', 'wrist_hold', 'curl_hold', 'ext_rot_hold']);

const REST_BY_PATTERN = { press_h:150, press_v:150, row:120, pulldown:120, squat:180, hinge:180, lunge:120, dip:120, pushup:90, fly:90, pullover:90, curl:90, ext:90, legcurl:90, legext:90, hip:90, raise:60, shrug:60, calf:60, core_flex:60, core_stab:60, carry:90, hang:60 };

// ---------- form cues and common mistakes, by movement type (+ specific notes for the big lifts) ----------
const CUES = {
  press_h:[['Shoulder blades pinched and down, slight arch, feet planted.','Ωμοπλάτες κλειστές και κάτω, ελαφριά καμάρα, πόδια σταθερά.'],['Lower to mid/lower chest, elbows ~45–70° from your body.','Κατέβασε στο μέσο/κάτω στήθος, αγκώνες ~45–70° από το σώμα.'],['Press up and slightly back toward your face.','Σπρώξε προς τα πάνω και λίγο πίσω προς το πρόσωπο.']],
  press_v:[['Squeeze glutes and abs so you don’t lean back.','Σφίξε γλουτούς και κοιλιακούς για να μη γέρνεις πίσω.'],['Bar path straight up; move your head out of the way, then under the bar.','Η μπάρα πάει ευθεία πάνω· κάνε το κεφάλι πίσω και μετά κάτω από την μπάρα.'],['Forearms vertical under the weight.','Πήχεις κάθετοι κάτω από το βάρος.']],
  fly:[['Soft bend in the elbows, fixed through the whole rep.','Ελαφριά κάμψη στους αγκώνες, σταθερή σε όλη την επανάληψη.'],['Think “hug a tree”: stretch wide, squeeze together.','Σκέψου «αγκαλιά δέντρου»: άνοιξε, μετά σφίξε στο κέντρο.']],
  row:[['Brace your back flat; pull with the elbows, not the hands.','Ίσια σφιχτή πλάτη· τράβα με τους αγκώνες, όχι με τα χέρια.'],['Pull to lower ribs/belly, pause and squeeze the shoulder blades.','Τράβα προς κάτω πλευρά/κοιλιά, κράτα και σφίξε τις ωμοπλάτες.']],
  pulldown:[['Chest up, lean back slightly, pull the bar to your upper chest.','Στήθος έξω, ελαφριά κλίση πίσω, φέρε τη μπάρα στο πάνω στήθος.'],['Lead with the elbows down to your sides.','Οδήγησε τους αγκώνες κάτω, στα πλευρά.'],['Full stretch at the top, control on the way up.','Πλήρες τέντωμα πάνω, έλεγχος στην επιστροφή.']],
  pullover:[['Arms almost straight, move only at the shoulders.','Χέρια σχεδόν τεντωμένα, κίνηση μόνο από τους ώμους.'],['Feel the lats stretch, then sweep down to your thighs.','Νιώσε το τέντωμα στους πλατείς, μετά φέρε κάτω στους μηρούς.']],
  curl:[['Elbows pinned at your sides.','Αγκώνες κολλημένοι στα πλευρά.'],['Full stretch at the bottom, squeeze at the top, slow down.','Πλήρες κατέβασμα, σφίξιμο πάνω, αργά κάτω.']],
  ext:[['Keep the upper arms still; only the forearms move.','Οι βραχίονες μένουν ακίνητοι· κινούνται μόνο οι πήχεις.'],['Lock out fully and squeeze the triceps.','Τέντωσε πλήρως και σφίξε τους τρικέφαλους.']],
  raise:[['Lead with the elbows, slight bend, stop around shoulder height.','Οδήγησε με τους αγκώνες, ελαφριά κάμψη, σταμάτα περίπου στο ύψος των ώμων.'],['Light weight, slow lowering, no swinging.','Ελαφρύ βάρος, αργό κατέβασμα, χωρίς φόρα.']],
  squat:[['Feet shoulder-width, knees track over the toes.','Πόδια στο πλάτος των ώμων, γόνατα στην κατεύθυνση των δαχτύλων.'],['Brace your core hard before each rep.','Σφίξε δυνατά τον κορμό πριν από κάθε επανάληψη.'],['Go as deep as you can with a neutral back; drive through mid-foot.','Κατέβα όσο βαθιά μπορείς με ίσια πλάτη· σπρώξε από το μέσο του πέλματος.']],
  hinge:[['Push your hips back; the bar or weight stays close to your legs.','Σπρώξε τη λεκάνη πίσω· το βάρος μένει κοντά στα πόδια.'],['Neutral spine, lats tight, chest proud.','Ουδέτερη σπονδυλική στήλη, σφιχτοί πλατείς, στήθος έξω.'],['Stand up by squeezing the glutes, not leaning back.','Σήκω σφίγγοντας τους γλουτούς, όχι γέρνοντας πίσω.']],
  lunge:[['Long enough step that the front heel stays down.','Αρκετά μεγάλο βήμα ώστε η μπροστινή φτέρνα να μένει κάτω.'],['Torso tall, front knee tracks over the toes.','Κορμός όρθιος, το μπροστινό γόνατο ακολουθεί τα δάχτυλα.']],
  legcurl:[['Hips pressed into the pad.','Λεκάνη κολλημένη στο μαξιλάρι.'],['Curl all the way, slow on the way back.','Λύγισε μέχρι τέρμα, αργά στην επιστροφή.']],
  legext:[['Line the knee up with the machine’s pivot.','Ευθυγράμμισε το γόνατο με τον άξονα του μηχανήματος.'],['Pause at the top, control down.','Κράτα πάνω, ελεγχόμενα κάτω.']],
  hip:[['Chin tucked, ribs down, push through the heels.','Πηγούνι μέσα, πλευρά κάτω, σπρώξε από τις φτέρνες.'],['Squeeze the glutes hard at the top for a second.','Σφίξε δυνατά τους γλουτούς πάνω για ένα δευτερόλεπτο.']],
  calf:[['Full stretch at the bottom, pause.','Πλήρες τέντωμα κάτω, παύση.'],['Rise as high as you can, slow on the way down.','Ανέβα όσο ψηλά μπορείς, αργά κάτω.']],
  core_flex:[['Curl the spine; bring ribs toward hips.','Λύγισε τη σπονδυλική στήλη· φέρε τα πλευρά προς τη λεκάνη.'],['Exhale hard at the top, no yanking the neck or swinging.','Βγάλε δυνατά τον αέρα πάνω, χωρίς τράβηγμα αυχένα ή φόρα.']],
  core_stab:[['Ribs down, glutes squeezed, straight line head to heels.','Πλευρά κάτω, σφιχτοί γλουτοί, ευθεία γραμμή από το κεφάλι ως τις φτέρνες.'],['Breathe slowly; stop when your form breaks.','Ανάπνεε αργά· σταμάτα όταν χαλάει η τεχνική.']],
  shrug:[['Straight up toward your ears, pause at the top.','Ευθεία πάνω προς τα αυτιά, παύση πάνω.'],['Don’t roll the shoulders.','Μη γυρίζεις τους ώμους.']],
  carry:[['Tall posture, shoulders back, short quick steps.','Όρθια στάση, ώμοι πίσω, μικρά γρήγορα βήματα.'],['Grip hard; don’t let the weights swing.','Κράτα σφιχτά· μην αφήνεις τα βάρη να ταλαντεύονται.']],
  dip:[['Lean forward slightly for chest, stay upright for triceps.','Γείρε λίγο μπροστά για στήθος, μείνε όρθιος για τρικέφαλους.'],['Go down until the upper arm is about parallel, shoulders down.','Κατέβα μέχρι ο βραχίονας να είναι περίπου παράλληλος, ώμοι κάτω.']],
  pushup:[['Hands under the shoulders, body in one straight line.','Χέρια κάτω από τους ώμους, σώμα σε ευθεία γραμμή.'],['Chest to the floor, elbows ~45°.','Στήθος ως το πάτωμα, αγκώνες ~45°.']],
  hang:[['Shoulders away from the ears, grip the bar with the whole hand.','Ώμοι μακριά από τα αυτιά, πιάσε τη μπάρα με όλο το χέρι.'],['Breathe slowly; let go the moment the ding sounds.','Ανάπνεε αργά· άφησε μόλις ακούσεις το ding.']],
};

const MISTAKES = {
  press_h:[['Bouncing the bar off the chest.','Αναπήδηση της μπάρας στο στήθος.'],['Elbows flared to 90°, which stresses the shoulders.','Αγκώνες ανοιχτοί στις 90°, που επιβαρύνουν τους ώμους.'],['Butt lifting off the bench.','Η λεκάνη σηκώνεται από τον πάγκο.']],
  press_v:[['Leaning back into a standing incline press.','Γέρνεις πίσω και γίνεται επικλινής πίεση όρθιος.'],['Pressing in front of the face instead of overhead.','Σπρώχνεις μπροστά από το πρόσωπο αντί για πάνω από το κεφάλι.']],
  fly:[['Turning it into a press by bending the elbows more.','Το κάνεις πίεση λυγίζοντας περισσότερο τους αγκώνες.'],['Stretching too deep with heavy weight.','Πολύ βαθύ τέντωμα με βαρύ βάρος.']],
  row:[['Using momentum and jerking the torso.','Φόρα και τίναγμα του κορμού.'],['Rounding the lower back.','Καμπούριασμα της μέσης.'],['Shrugging instead of pulling with the back.','Σηκώνεις τους ώμους αντί να τραβάς με την πλάτη.']],
  pulldown:[['Leaning way back and turning it into a row.','Γέρνεις πολύ πίσω και γίνεται κωπηλατική.'],['Pulling behind the neck.','Τράβηγμα πίσω από τον αυχένα.'],['Short range: not letting the arms straighten.','Μισή κίνηση: δεν αφήνεις τα χέρια να τεντώσουν.']],
  pullover:[['Bending the elbows so the triceps take over.','Λυγίζεις τους αγκώνες και δουλεύουν οι τρικέφαλοι.']],
  curl:[['Swinging the body to lift the weight.','Κούνημα του σώματος για να ανέβει το βάρος.'],['Elbows drifting forward.','Οι αγκώνες φεύγουν μπροστά.']],
  ext:[['Elbows flaring out or moving.','Οι αγκώνες ανοίγουν ή κινούνται.'],['Half reps without a full lockout.','Μισές επαναλήψεις χωρίς πλήρες τέντωμα.']],
  raise:[['Too heavy: shrugging and swinging.','Πολύ βαρύ: σηκώνεις ώμους και παίρνεις φόρα.'],['Raising far above shoulder height.','Ανεβάζεις πολύ πάνω από το ύψος των ώμων.']],
  squat:[['Knees caving inward.','Τα γόνατα πέφτουν προς τα μέσα.'],['Heels lifting.','Οι φτέρνες σηκώνονται.'],['Hips shooting up first (good-morning squat).','Η λεκάνη ανεβαίνει πρώτη (good morning).']],
  hinge:[['Rounding the lower back.','Καμπούριασμα της μέσης.'],['Squatting it down instead of hinging.','Το κάνεις κάθισμα αντί για άρθρωση στο ισχίο.'],['Hyperextending the back at the top.','Υπερέκταση της μέσης στο τέλος.']],
  lunge:[['Front knee caving in.','Το μπροστινό γόνατο πέφτει μέσα.'],['Too short a step, heel lifts.','Πολύ μικρό βήμα, σηκώνεται η φτέρνα.']],
  legcurl:[['Hips lifting off the pad.','Η λεκάνη σηκώνεται από το μαξιλάρι.'],['Letting the weight drop.','Αφήνεις το βάρος να πέσει.']],
  legext:[['Kicking the weight up with momentum.','Κλωτσάς το βάρος με φόρα.']],
  hip:[['Arching the lower back instead of using the glutes.','Καμάρα στη μέση αντί για δουλειά των γλουτών.'],['Pushing through the toes.','Σπρώχνεις με τα δάχτυλα.']],
  calf:[['Bouncing with short reps.','Αναπηδήσεις με μισές επαναλήψεις.']],
  core_flex:[['Pulling on your neck.','Τραβάς τον αυχένα.'],['Swinging the legs (hip flexors do the work).','Κουνάς τα πόδια (δουλεύουν οι καμπτήρες ισχίου).']],
  core_stab:[['Hips sagging or piking.','Η λεκάνη πέφτει ή σηκώνεται πολύ.'],['Holding your breath.','Κρατάς την αναπνοή.']],
  shrug:[['Rolling the shoulders.','Περιστροφή των ώμων.'],['Bending the elbows.','Λύγισμα των αγκώνων.']],
  carry:[['Leaning to one side.','Γέρνεις στο πλάι.']],
  dip:[['Going too deep with shoulders rolling forward.','Πολύ βαθιά, με τους ώμους να γέρνουν μπροστά.'],['Shrugging up to the ears.','Ώμοι μέχρι τα αυτιά.']],
  pushup:[['Hips sagging.','Η λεκάνη πέφτει.'],['Half reps.','Μισές επαναλήψεις.']],
  hang:[['Letting go early or swinging.','Άφημα νωρίς ή αιώρηση.'],['Shrugging into the ears.','Ώμοι μέχρι τα αυτιά.']],
};

const SPECIFIC = {
  bench:['Unrack with straight arms, then set your shoulder blades before you lower.','Ξεκρέμασε με τεντωμένα χέρια και μετά κλείδωσε τις ωμοπλάτες πριν κατεβάσεις.'],
  squat:['Bar on the upper back (not the neck). Use safety pins when training heavy.','Μπάρα στο πάνω μέρος της πλάτης (όχι στον αυχένα). Βάλε ασφάλειες όταν πας βαριά.'],
  deadlift:['Bar over mid-foot, shins touch the bar, pull the slack out before you lift.','Μπάρα πάνω από το μέσο του πέλματος, κνήμες στη μπάρα, «τέντωσε» τη μπάρα πριν σηκώσεις.'],
  rdl:['Knees soft and fixed; stop when the hamstrings are fully stretched, usually around mid-shin.','Γόνατα ελαφρώς λυγισμένα και σταθερά· σταμάτα όταν τεντώσουν οι οπίσθιοι, συνήθως στη μέση της κνήμης.'],
  ohp:['Start with the bar on your front delts, grip just outside the shoulders.','Ξεκίνα με τη μπάρα στους πρόσθιους δελτοειδείς, λαβή λίγο έξω από τους ώμους.'],
  pullup:['Start from a dead hang; chin over the bar without kicking.','Ξεκίνα από πλήρες κρέμασμα· πηγούνι πάνω από τη μπάρα χωρίς κλωτσιές.'],
  leg_press:['Don’t lock your knees at the top, and don’t let your lower back round off the pad at the bottom.','Μην κλειδώνεις τα γόνατα πάνω και μην αφήνεις τη μέση να ξεκολλάει κάτω.'],
  hip_thrust:['Bench under the shoulder blades; shins vertical at the top.','Πάγκος κάτω από τις ωμοπλάτες· κνήμες κάθετες στο πάνω σημείο.'],
  lateral_db:['Tilt slightly forward and raise the dumbbells out to the sides, pinkies level with thumbs.','Γείρε λίγο μπροστά και σήκωσε τους αλτήρες στα πλάγια, μικρό δάχτυλο στο ύψος του αντίχειρα.'],
  bb_row:['Torso around 30–45°, keep it still for the whole set.','Κορμός περίπου 30–45°, ακίνητος σε όλο το σετ.'],
  lat_pulldown:['Thighs locked under the pad, grip a bit wider than the shoulders.','Μηροί κλειδωμένοι κάτω από το μαξιλάρι, λαβή λίγο πιο ανοιχτή από τους ώμους.'],
  bulgarian:['Most of the weight on the front leg; lean forward a bit for more glutes.','Το μεγαλύτερο βάρος στο μπροστινό πόδι· γείρε λίγο μπροστά για περισσότερους γλουτούς.'],
  dips:['Stop if you feel a pinch at the front of the shoulder.','Σταμάτα αν νιώσεις τσίμπημα μπροστά στον ώμο.'],
  skullcrusher:['Lower toward the forehead or just behind the head; elbows point up.','Κατέβασε προς το μέτωπο ή λίγο πίσω από το κεφάλι· αγκώνες προς τα πάνω.'],
  face_pull:['Pull the rope toward your eyes and spread the ends apart.','Τράβα το σχοινί προς τα μάτια και άνοιξε τις άκρες.'],
};

// ---------- other names (0.7.5): gym slang, big-brand machine names (Matrix, Technogym, Life Fitness, Hammer Strength, Cybex, Panatta, Gym80) and Greek names lifters use ----------
// id → "name | name | …". Search matches any of them and shows the matched one as "also: …". One exercise, many names — never a second exercise.
const ALSO_RAW = {
  bench:'flat bench | barbell chest press | bb bench | πρέσα πάγκου | πιέσεις στήθους | στήθος με μπάρα',
  incline_bench:'incline press | incline bb press | επικλινής πάγκος | πάνω στήθος με μπάρα',
  decline_bench:'decline press | αρνητικός πάγκος | κάτω στήθος με μπάρα',
  db_bench:'flat dumbbell press | db press | db bench | πιέσεις στήθους με αλτήρες',
  incline_db:'incline db press | incline dumbbell bench | επικλινής πάγκος με αλτήρες',
  decline_db:'decline db press',
  machine_press:'chest press | vertical chest press | seated chest press | converging chest press | πρέσα στήθους μηχάνημα',
  incline_machine:'incline chest press | incline press machine | επικλινής πρέσα μηχάνημα',
  smith_bench:'smith bench | smith flat press | πάγκος στο smith',
  smith_incline:'smith incline bench | incline smith machine',
  floor_press:'πιέσεις από το πάτωμα',
  cable_fly:'cable chest fly | cable flye | cable flies | ανοίγματα στήθους καλώδιο',
  low_cable_fly:'low cable fly | cable fly low to high | upward cable fly | ανοίγματα από κάτω προς τα πάνω',
  high_cable_fly:'high cable fly | cable fly high to low | downward cable fly',
  pec_deck:'machine fly | pec fly | chest fly machine | butterfly | butterfly machine | πεκ ντεκ | πεταλούδα',
  db_fly:'dumbbell flye | dumbbell flies | db fly | flat fly | ανοίγματα στήθους',
  incline_db_fly:'incline fly | incline flies | incline db fly',
  pushup:'push up | pushup | press-up | floor push-up | κάμψεις | κάμψεις στήθους | πους απ',
  decline_pushup:'feet-elevated push-up | decline pushup',
  dips:'parallel bar dips | dip | βυθίσεις | βυθίσεις στις παράλληλες',
  machine_dip:'seated dip machine | assisted dip | seated dip | βυθίσεις μηχάνημα',
  landmine_press:'landmine chest press | one-arm landmine press',
  svend_press:'svend press | plate press | plate squeeze | πίεση με δίσκο',
  guillotine_press:'neck press | guillotine bench press',
  deficit_pushup:'push-up on plates | elevated push-up | deficit pushup',
  iso_chest_press:'iso-lateral chest press | iso lateral chest press | plate-loaded chest press | hammer strength chest press | iso lateral bench press | wide chest press | πρέσα στήθους plate loaded',
  iso_incline_press:'iso-lateral incline press | iso lateral incline press | hammer strength incline press | plate-loaded incline press | iso lateral incline',
  cable_press:'cable chest press | standing chest press | one-arm cable press',
  cable_crossover:'cable cross | cable flye crossover | crossover | σταυρωτά καλώδια',
  single_arm_cable_fly:'one-arm cable fly | single cable fly',
  decline_cable_fly:'decline cable flye',
  pec_deck_single:'one-arm pec deck | unilateral pec fly',
  incline_pushup:'hands-elevated push-up | incline pushup | knee-friendly push-up',
  archer_pushup:'archer pushup | wide archer push-up',
  band_chest_press:'resistance band chest press | elastic band press',
  band_chest_fly:'resistance band fly | band fly',
  reverse_grip_bench:'reverse bench press | underhand bench press',
  hex_press:'db squeeze press | neutral-grip db press | hex db press',
  dumbbell_squeeze_press:'db squeeze press | squeeze press | close-grip db press',
  ohp:'ohp | overhead barbell press | military press | standing press | overhead barbell press | shoulder press barbell | πρέσα ώμων όρθιος | στρατιωτική πίεση',
  db_shoulder:'dumbbell press | db shoulder press | db ohp | shoulder press | πρέσα ώμων με αλτήρες',
  arnold:'arnold dumbbell press | arnold shoulder press',
  machine_shoulder:'overhead press machine | seated shoulder press | shoulder press | πρέσα ώμων μηχάνημα',
  smith_ohp:'smith overhead press | smith machine shoulder press',
  push_press:'barbell push press',
  z_press:'seated barbell press | floor seated press',
  lateral_db:'side raise | lateral raises | side lateral raise | db lateral raise | side delt raise | πλάγιες ώμων | πλάγιες',
  cable_lateral:'cable side raise | cable side lateral',
  machine_lateral:'lateral raise machine | side delt machine | delt machine | πλάγιες μηχάνημα',
  lean_lateral:'lean away lateral | leaning lateral raise',
  upright_row:'barbell upright row | ez upright row',
  cable_upright:'cable upright',
  front_raise:'front delt raise | db front raise | dumbbell front raise',
  cable_front_raise:'cable front delt raise',
  face_pull:'rope face pull | cable face pull | facepull | rear delt rope pull',
  reverse_fly:'rear delt fly | rear delt raise | bent-over reverse fly | db rear delt fly | rear fly',
  reverse_pec:'rear delt machine | reverse fly machine | rear delt fly machine | reverse pec fly | rear delt',
  cable_rear_fly:'cable reverse fly | cable rear fly | cable rear delt raise',
  band_pull_apart:'band pullapart | resistance band pull apart',
  y_raise:'incline y raise | chest-supported y raise',
  cuban_press:'cuban rotation | cuban raise',
  lu_raise:'lu xiaojun raise | lu lateral raise',
  cable_y_raise:'cable y raise',
  hk_landmine_press:'half kneeling landmine | kneeling landmine press',
  btb_cable_lateral:'behind back cable lateral | behind the back lateral raise',
  single_arm_cable_lateral:'one-arm cable lateral raise',
  seated_lateral:'seated side raise',
  seated_db_press:'seated db shoulder press | seated dumbbell press',
  single_arm_db_press:'one-arm db press | single arm shoulder press',
  kb_press:'kettlebell overhead press | kb overhead press',
  band_face_pull:'resistance band face pull',
  rope_face_pull_high:'high cable face pull | high rope pull',
  prone_y_raise:'prone y | y raise on bench',
  bent_over_lateral:'bent over raise | rear delt raise bent over',
  band_lateral:'resistance band lateral raise',
  pike_pushup:'pike push up | pike pushup',
  handstand_pushup:'hspu | wall handstand push-up | handstand push up',
  plate_front_raise:'plate raise',
  bb_front_raise:'barbell front delt raise',
  machine_rear_delt_single:'one-arm reverse pec deck | unilateral rear delt',
  deadlift:'conventional deadlift | dl | barbell deadlift | νεκρή άρση | άρση νεκρού',
  sumo_deadlift:'sumo dl | wide-stance deadlift',
  trap_bar_dl:'hex bar deadlift | trap bar dl | hex deadlift',
  rack_pull:'block pull | partial deadlift',
  bb_row:'bent-over row | bent over barbell row | barbell bent over row | bb row | κωπηλατική με μπάρα | κωπηλατική σκυφτός',
  pendlay_row:'dead-stop row | barbell row from floor',
  tbar_row:'t bar row | landmine row | t-bar | κωπηλατική t bar',
  db_row:'single-arm dumbbell row | one arm row | db row | dumbbell row | κωπηλατική με αλτήρα | κωπηλατική με ένα χέρι',
  chest_supported_row:'incline bench row | chest supported db row | prone row | κωπηλατική με στήριξη',
  seal_row:'prone barbell row | bench barbell row',
  seated_row:'cable row | low row cable | seated row | low pulley row | κωπηλατική καθιστή | κωπηλατική τροχαλία',
  machine_row:'low row | seated row machine | row | seated machine row | horizontal row | hammer strength row | κωπηλατική μηχάνημα | κωπηλατικη',
  meadows_row:'meadow row | landmine meadows row',
  inverted_row:'bodyweight row | australian pull-up | ring row | trx row | ανάποδη κωπηλατική',
  lat_pulldown:'pulldown | pulldown machine | lat pull down | cable pulldown | wide pulldown | high pulley | πλάτη τροχαλία | έλξεις τροχαλίας',
  close_pulldown:'close grip pulldown | v-bar pulldown | narrow pulldown',
  single_pulldown:'one-arm pulldown | single arm lat pulldown',
  straight_arm:'straight arm pushdown | lat pushdown | cable pullover | stiff-arm pulldown',
  pullover_db:'db pullover | dumbbell pull over | πουλόβερ',
  pullup:'pull up | pullups | pull-ups | wide pull-up | overhand pull-up | έλξεις | έλξεις στο μονόζυγο | μονόζυγο',
  chinup:'chin up | chinups | underhand pull-up | supinated pull-up | έλξεις υπινισμός',
  assisted_pullup:'assisted pull up | gravitron | assisted chin-up | assisted dip machine | υποβοηθούμενο μονόζυγο',
  hyperextension:'back extension | roman chair | 45 degree back extension | hyper | back raise | extension bench | εκτάσεις πλάτης',
  good_morning:'barbell good morning | goodmorning',
  superman:'back raise floor | prone back extension',
  shrug_bb:'bb shrug | barbell shrugs | traps shrug | τραπεζοειδείς | ώμοι με μπάρα',
  shrug_db:'db shrug | dumbbell shrugs',
  farmer:'farmer walk | farmers carry | farmer’s walk | farmer walk | περπάτημα αγρότη',
  kroc_row:'kroc rows | heavy dumbbell row',
  tbar_chest_supported:'chest supported t bar | supported t-bar row | machine t-bar row',
  single_arm_cable_row:'one-arm cable row | unilateral cable row',
  iso_row:'iso-lateral row | plate-loaded row | hammer strength row | iso lateral row | iso-lateral low row | wide row',
  iso_pulldown:'iso-lateral pulldown | hammer strength pulldown | plate-loaded pulldown | iso lateral pulldown | iso lateral lat pulldown',
  wide_pulldown:'wide grip pulldown | wide lat pulldown',
  reverse_grip_pulldown:'underhand pulldown | supinated pulldown | reverse pulldown',
  neutral_pulldown:'neutral grip pulldown | parallel-grip pulldown | v-handle pulldown',
  wide_pullup:'wide grip pull up | wide pull up',
  neutral_pullup:'neutral grip pull up | hammer grip pull-up | parallel grip pull-up',
  band_pulldown:'resistance band pulldown | band lat pulldown',
  band_row:'resistance band row | seated band row',
  high_row:'high pulley row | iso high row | diverging high row',
  underhand_bb_row:'reverse grip barbell row | yates row | underhand row',
  smith_row:'smith bent-over row | smith barbell row',
  helms_row:'chest-supported incline row | helm row',
  cable_shrug:'cable shrugs',
  machine_shrug:'shrug machine | smith shrug machine',
  smith_shrug:'smith shrugs',
  deficit_deadlift:'deadlift off plates | deficit dl',
  snatch_grip_dl:'snatch grip deadlift | wide-grip deadlift',
  db_deadlift:'db deadlift | dumbbell dl',
  lat_prayer:'lat prayer | kneeling lat pushdown | prayer pulldown',
  machine_pullover:'pullover machine | nautilus pullover | lat pullover machine',
  bench_back_ext:'bench back extension | glute-ham bench extension',
  bird_dog:'bird-dog | quadruped opposite arm leg raise',
  bb_curl:'barbell biceps curl | bb curl | straight bar curl | curl | κάμψεις δικεφάλων | δικέφαλα με μπάρα',
  ez_curl:'ez curl | ez bar curl | curl bar curl | κάμψεις με ζιγκ ζαγκ',
  db_curl:'dumbbell biceps curl | db curl | biceps curl | standing dumbbell curl | δικέφαλα με αλτήρες',
  hammer_curl:'db hammer curl | neutral grip curl | hammer curls | σφυράκια',
  incline_curl:'incline db curl | incline bench curl',
  concentration:'concentration curls | seated one-arm curl',
  spider_curl:'spider curls | prone incline curl',
  cable_curl:'cable biceps curl | standing cable curl | low cable curl',
  bayesian_curl:'bayesian curl | behind-the-body cable curl | bayesian biceps curl',
  rope_hammer:'cable hammer curl | rope curl',
  preacher:'preacher curl | scott curl | biceps machine | scott machine | μηχάνημα δικεφάλων',
  ez_preacher:'ez preacher | scott curl ez bar | preacher bench curl | scott με μπάρα',
  reverse_curl:'reverse barbell curl | reverse ez curl | pronated curl',
  wrist_curl:'forearm curl | db wrist curl | seated wrist curl | πήχεις',
  reverse_wrist:'reverse forearm curl | wrist extension | wrist extensions',
  pushdown:'tricep pushdown | triceps pushdown | cable pushdown | pressdown | tricep extension | τρικέφαλα καλώδιο | τρικέφαλα τροχαλία',
  rope_pushdown:'rope tricep pushdown | triceps rope | rope extension',
  overhead_cable:'overhead triceps extension cable | cable overhead tricep extension | french press cable',
  skullcrusher:'skull crushers | lying triceps extension | lying tricep extension | ez bar skullcrusher | french press | nose breaker | τρικέφαλα ξαπλωτός',
  db_overhead:'overhead dumbbell extension | db overhead triceps extension | french press dumbbell | one-arm overhead extension',
  kickback:'tricep kickback | triceps kick back | db kickback',
  jm_press:'jm press | smith jm press',
  close_bench:'close grip bench | cgbp | close-grip bench | narrow grip bench',
  tri_machine:'triceps extension machine | seated dip machine | tricep press machine | τρικέφαλα μηχάνημα',
  bench_dips:'tricep dips bench | bench dip | chair dips | dips on bench',
  diamond_pushup:'diamond push up | triangle push-up',
  zottman:'zottman curls',
  drag_curl:'drag curls | bar drag curl',
  cross_body_hammer:'cross body hammer curl | across-body hammer curl | pinwheel curl',
  preacher_db:'one-arm preacher curl | db preacher | single-arm preacher',
  seated_db_curl:'seated curl | seated dumbbell biceps curl',
  alt_db_curl:'alternating curl | alternate dumbbell curl | alternating biceps curl',
  high_cable_curl:'double biceps cable curl | cable double biceps | crossover curl',
  lying_cable_curl:'cable lying curl | supine cable curl',
  reverse_cable_curl:'cable reverse curl',
  band_curl:'resistance band curl | elastic curl',
  biceps_machine:'biceps curl machine | arm curl machine | seated biceps curl machine',
  tate_press:'tate press | elbows-out triceps extension',
  cross_body_ext:'cross body triceps extension | cable cross body extension | cross-body cable extension',
  single_arm_pushdown:'one-arm pushdown | single arm tricep pushdown | unilateral pushdown',
  reverse_pushdown:'underhand pushdown | reverse grip tricep pushdown',
  ez_overhead:'ez bar french press | ez overhead triceps extension | seated french press',
  db_skullcrusher:'db skull crusher | db lying triceps extension',
  band_pushdown:'resistance band pushdown | band tricep extension',
  band_overhead_ext:'resistance band overhead extension',
  smith_close_bench:'smith close grip press',
  dip_bar_triceps:'tricep dips | upright dips | parallel bar triceps dips',
  close_pushup:'close grip push up | narrow push-up',
  bodyweight_tri_ext:'bodyweight skullcrusher | tricep extension bar | bodyweight triceps press',
  wrist_roller:'forearm roller | wrist roll',
  cable_wrist_curl:'cable forearm curl',
  bb_wrist_curl:'barbell forearm curl | behind-the-back wrist curl',
  plate_pinch:'plate pinch | pinch grip hold | pinch hold',
  dead_hang:'bar hang | hang | passive hang | κρέμασμα',
  active_hang:'scapular hang | scap hang | shoulder hang | bar hang active',
  flexed_arm_hang:'chin over bar hold | chin-up hold | top pull-up hold | flexed hang',
  towel_hang:'towel grip hang | towel dead hang | grip hang',
  reverse_plank:'reverse bridge | table top hold | back plank',
  bear_hold:'bear plank | quadruped hold | knee hover plank',
  tuck_lsit:'tucked l sit | tuck sit | knee tuck hold',
  glute_bridge_hold:'bridge hold | isometric bridge | hip bridge hold',
  cable_crunch:'rope crunch | cable ab crunch | kneeling crunch | κοιλιακοί καλώδιο',
  crunch:'sit-up | ab crunch | floor crunch | σούπερ κοιλιακοί | κοιλιακοί στο πάτωμα',
  ab_machine:'abdominal crunch machine | seated crunch machine | ab machine | κοιλιακοί μηχάνημα',
  decline_situp:'decline sit up | weighted sit-up | decline crunch',
  leg_raise:'hanging leg raises | leg raises | hanging leg lift | ανυψώσεις ποδιών',
  knee_raise:'vertical knee raise | captain chair | roman chair knee raise | vkr | power tower knee raise',
  ab_wheel:'ab roller | ab wheel | rollout | ab rollout | wheel rollout | ροδάκι | τροχός κοιλιακών',
  plank:'front plank | forearm plank | planks | σανίδα',
  side_plank:'lateral plank | side bridge | πλάγια σανίδα',
  dead_bug:'deadbug | dead bugs',
  hollow_hold:'hollow body hold | hollow body | hollow rock',
  dragon_flag:'dragon flags | bruce lee flag',
  russian_twist:'russian twists | seated twist | medicine ball twist',
  woodchop:'cable wood chop | wood chopper | cable chop | high-to-low chop | woodchopper',
  pallof:'pallof | anti-rotation press | cable pallof | pallof press',
  lsit:'l sit | l-sit hold | parallel bar l-sit',
  hanging_knee_raise:'hanging knee raises | knee tuck hanging | hanging knee tuck',
  toes_to_bar:'toes to bar | ttb | toe to bar',
  kneeling_cable_crunch:'kneeling rope crunch | cable crunch kneeling',
  oblique_cable_crunch:'side cable crunch | oblique crunch',
  bicycle_crunch:'bicycle crunches | bicycle kicks | bicycle',
  reverse_crunch:'reverse crunches | hip raise crunch',
  mountain_climber:'mountain climbers | climbers',
  bear_crawl:'bear crawl | crawl',
  pallof_hold:'pallof isometric | pallof static hold',
  suitcase_carry:'suitcase carries | one-hand carry | single-arm carry | one-arm farmer carry',
  landmine_twist:'landmine rotation | barbell twist | landmine rotations',
  side_bend:'weighted side bend | dumbbell side bends | side bends | oblique side bend',
  v_up:'v up | v-ups | jackknife | jack knife',
  plank_shoulder_tap:'plank taps | plank tap | shoulder taps',
  ab_wheel_standing:'standing rollout | standing ab roller',
  squat:'barbell squat | back squat | bb squat | high bar squat | low bar squat | squats | καθίσματα | βαθύ κάθισμα | σκουάτ',
  front_squat:'front squats | barbell front squat | clean grip front squat | μπροστινό σκουάτ',
  zercher:'zercher squats | elbow squat',
  smith_squat:'smith squat | smith machine squats | σκουάτ στο smith',
  hack_squat:'hack squat machine | machine hack squat | hack | νίκλα | hack σκουάτ',
  pendulum_squat:'power squat | pendulum | squat machine pendulum | panatta pendulum | pendulum σκουάτ',
  belt_squat:'belt squat machine | lever belt squat | hips belt squat',
  leg_press:'machine leg press | seated leg press | 45 degree leg press | leg press 45 | πρέσα ποδιών | πρέσα',
  single_leg_press:'one-leg press | unilateral leg press | single leg leg press',
  goblet:'goblet squats | db goblet squat | kettlebell goblet squat',
  sissy_squat:'sissy squats | sissy squat machine',
  spanish_squat:'spanish squats | band squat | knee extension squat',
  wall_sit:'wall sits | wall squat',
  leg_ext_hold:'isometric leg extension | leg extension iso hold | patellar tendon hold | ισομετρικές εκτάσεις',
  calf_hold:'isometric calf raise | calf iso hold | achilles hold | ισομετρικές γάμπες',
  heel_drop:'eccentric heel drop | alfredson heel drop | slow calf lowering | eccentric calf raise',
  ham_bridge_hold:'isometric hamstring bridge | hamstring iso bridge | single leg bridge hold',
  wrist_hold:'isometric wrist curl | wrist flexor hold | forearm iso hold',
  curl_hold:'isometric curl | biceps iso hold | 90 degree curl hold',
  ext_rot_hold:'isometric external rotation | rotator cuff hold | band er hold | external rotation iso',
  bulgarian:'bss | bulgarian split squats | rear-foot elevated split squat | rfess | split squat | split squats | βουλγαρικά',
  lunges:'walking lunge | lunge | db lunge | forward lunge | προβολές | προβολή | βηματισμοί',
  reverse_lunge:'backward lunge | reverse lunges | back lunge | οπισθοβολές',
  step_up:'step ups | stepups | box step-up | ανεβάσματα',
  leg_ext:'quad extension | leg extensions | knee extension | seated leg extension | extension machine | quads machine | εκτάσεις τετρακεφάλων | έκταση ποδιών',
  hack_squat_bb:'barbell hack squats | reverse barbell hack squat',
  reverse_hack:'reverse hack | reverse hack squat machine',
  safety_bar_squat:'ssb squat | safety squat bar | yoke bar squat',
  box_squat:'box squats | squat to box',
  pause_squat:'paused squat | pause squats | squat with pause',
  cossack:'cossack squats | side-to-side squat | lateral squat',
  step_down:'step downs | eccentric step down | heel tap step-down | lateral step down',
  lateral_lunge:'side lunge | side lunges | lateral lunges',
  curtsy_lunge:'curtsey lunge | curtsy lunges',
  smith_split_squat:'smith split squat | smith bulgarian',
  front_foot_split:'ffess | front foot elevated split squat | heel elevated split squat',
  pistol_squat:'pistol squats | single-leg squat | one-leg squat',
  jump_squat:'jump squats | squat jump | squat jumps',
  box_jump:'box jumps | jump onto box | plyo box jump',
  sled_leg_press_45:'45 degree leg press | angled leg press | incline leg press | sled leg press | πρέσα 45',
  horizontal_leg_press:'seated horizontal leg press | horizontal press | leg press horizontal | οριζόντια πρέσα',
  single_leg_ext:'one-leg extension | single leg extension | unilateral leg extension',
  reverse_nordic:'reverse nordics | nordic quad stretch | reverse nordic curl',
  jefferson_curl:'jefferson curls | weighted spinal flexion',
  smith_rdl:'smith machine rdl | smith stiff-leg deadlift',
  sl_lying_curl:'one-leg lying curl | single-leg hamstring curl',
  band_leg_curl:'resistance band leg curl | band hamstring curl',
  swiss_ball_curl:'stability ball curl | swiss ball hamstring curl | exercise ball leg curl | fitball curl',
  slider_curl:'slider hamstring curl | towel leg curl | sliding leg curl',
  single_leg_hip_thrust:'one-leg hip thrust | single leg glute bridge thrust | unilateral hip thrust',
  db_hip_thrust:'db hip thrust | dumbbell glute bridge | dumbbell hip thrust',
  smith_hip_thrust:'smith hip thrust | smith machine glute bridge',
  banded_glute_bridge:'band glute bridge | glute bridge with band | resistance band hip bridge',
  donkey_kick:'donkey kicks | quadruped kick back | glute kickback on all fours',
  fire_hydrant:'fire hydrants | hip abduction on all fours | quadruped hip abduction',
  banded_lateral_walk:'band walk | monster walk | banded side step | lateral band walk | crab walk',
  clamshell:'clamshells | band clamshell | side-lying clamshell',
  band_hip_abduction:'band abduction | standing hip abduction band',
  band_adduction:'band adduction | resistance band adduction | standing hip adduction band',
  sumo_squat_kb:'kettlebell sumo squat | kb sumo squat',
  rdl:'rdl | romanian dl | barbell rdl | barbell romanian deadlift | romanian | stiff-leg rdl | ρουμάνικη | ρουμάνικες | ρουμάνικη άρση',
  db_rdl:'db rdl | dumbbell rdl | db romanian deadlift',
  single_leg_rdl:'single leg rdl | one-leg rdl | sl rdl | unilateral rdl | rdl on one leg',
  stiff_leg:'stiff legged deadlift | sldl | stiff-leg dl | straight-leg deadlift',
  lying_curl:'leg curl | prone leg curl | lying hamstring curl | hamstring curl machine | ham curl | κάμψεις οπίσθιων',
  seated_curl:'seated hamstring curl | seated leg curl machine | leg curl seated | κάθιστες κάμψεις ποδιών',
  standing_curl:'standing leg curl | one-leg standing curl | standing hamstring curl',
  nordic:'nordic hamstring curl | nordic ham curl | nordics | nordic hamstring',
  glute_ham_raise:'ghr | glute ham raise | glute ham developer | ghd | gh raise',
  cable_pullthrough:'pull through | cable pull through | rope pull-through | cable hip hinge',
  kb_swing:'kb swing | kettlebell swings | russian kettlebell swing | russian swing | αιώρηση kettlebell',
  hip_thrust:'barbell hip thrust | hip thrusts | glute thrust | bb hip thrust | hip thrust bar | χιπ θραστ | ώθηση ισχίου',
  machine_thrust:'hip thrust machine | glute drive | glute bridge machine | glute drive machine',
  glute_bridge:'glute bridges | hip bridge | bridge | bridges | floor bridge | γέφυρα',
  frog_pump:'frog pumps | frog glute bridge | frog bridge',
  glute_machine:'glute kickback | kickback machine | standing glute machine | glute extension machine | glute press | μηχάνημα γλουτών',
  cable_kickback:'cable glute kickback | cable kick back | ankle strap kickback | kickback cable | γλουτοί καλώδιο',
  reverse_hyper:'reverse hyper | reverse hyperextensions | reverse hyper machine',
  hip_ext_45:'45 degree hip extension | 45 degree hyperextension | 45° back extension | 45 back extension | glute hyper | glute hyperextension',
  abductor:'hip abduction | abduction machine | outer thigh | outer thigh machine | abductors | seated abduction | hip abduction machine | εξωτερικός μηρός | απαγωγείς',
  cable_abduction:'cable abduction | standing cable abduction | cable leg abduction',
  adductor:'hip adduction | adduction machine | inner thigh | inner thigh machine | adductors | seated adduction | hip adduction machine | εσωτερικός μηρός | προσαγωγείς',
  cable_adduction:'cable adduction | standing cable adduction | cable leg adduction',
  copenhagen:'copenhagen adduction | copenhagen side plank | copenhagen',
  sumo_squat_db:'db sumo squat | dumbbell sumo squat | plié squat | plie squat | sumo squat',
  standing_calf:'calf raise | calf raises | standing calf machine | calf machine | standing calves | calves | γάμπες | γάμπες όρθιος',
  seated_calf:'seated calf | seated calf machine | seated calves | soleus raise | γάμπες καθιστός',
  db_calf:'db calf raise | single-leg dumbbell calf raise | dumbbell calf',
  leg_press_calf:'leg press calf raise | calf press | leg press calves | calf raise leg press',
  smith_calf:'smith machine calf raise | smith calves',
  donkey_calf:'donkey calf raises | donkey calves | donkey calf machine',
  tibialis:'tibialis raise | tib raise | tibialis anterior | tib bar | shin raise | anterior tibialis',
  single_leg_calf:'one-leg calf raise | single leg calf raise | single-leg standing calf raise',
  bw_calf:'bodyweight calf raise | calf raise on step | stair calf raise',
  smith_seated_calf:'plate-loaded seated calf | seated calf raise plate loaded',
  band_calf:'resistance band calf raise | band calf',
  calf_jump:'calf jumps | pogo jumps | pogo hops | ankle hops',
  kb_tgu:'turkish getup | tgu | kettlebell turkish get up | turkish get up',
  kb_snatch:'kb snatch | kettlebell snatches | one-arm kettlebell snatch',
  kb_clean:'kb clean | kettlebell cleans | kettlebell power clean',
  kb_windmill:'kb windmill | kettlebell windmills | windmill',
  kb_goblet_lunge:'kettlebell lunge | kb goblet lunge | kb lunge',
  kb_row:'kb row | kettlebell bent-over row | single-arm kettlebell row',
  kb_halo:'kb halo | kettlebell halos | halo',
  kb_deadlift:'kb deadlift | kettlebell dl | sumo kettlebell deadlift',
  kb_carry:'kb carry | kettlebell farmer carry | kettlebell walk',
  kb_two_hand_swing:'american swing | overhead kettlebell swing | kb american swing',
};
const ALSO = Object.fromEntries(Object.entries(ALSO_RAW).map(([k, v]) => [k, v.split('|').map(s => s.trim()).filter(Boolean)]));

// ---------- Refinements change 16: the exercise search (js/exsearch.js) reads these two tables ----------
// ALSO above = names that mean the EXACT same exercise. EX_NEAR = CLOSE neighbours only: a different exercise people confuse with it or
// swap for it. When a search finds the exercise on the left, the ones on the right come up right after the direct matches. Two-way, so each
// pair is written once. Add a line to extend it: 'id': 'id id id'.
const EX_NEAR_RAW = {
  pullup: 'chinup neutral_pullup wide_pullup assisted_pullup lat_pulldown',
  chinup: 'reverse_grip_pulldown neutral_pullup',
  lat_pulldown: 'wide_pulldown close_pulldown neutral_pulldown iso_pulldown',
  pec_deck: 'cable_fly db_fly cable_crossover pec_deck_single',
  cable_fly: 'cable_crossover low_cable_fly high_cable_fly',
  rdl: 'stiff_leg db_rdl smith_rdl good_morning single_leg_rdl',
  deadlift: 'sumo_deadlift trap_bar_dl rdl',
  skullcrusher: 'db_skullcrusher ez_overhead overhead_cable jm_press',
  pushdown: 'rope_pushdown single_arm_pushdown',
  bench: 'db_bench smith_bench machine_press close_bench',
  incline_bench: 'incline_db smith_incline incline_machine',
  ohp: 'db_shoulder machine_shoulder smith_ohp push_press',
  squat: 'front_squat smith_squat hack_squat safety_bar_squat',
  leg_press: 'hack_squat sled_leg_press_45 horizontal_leg_press',
  bb_row: 'pendlay_row tbar_row db_row smith_row',
  seated_row: 'machine_row single_arm_cable_row',
  lateral_db: 'cable_lateral machine_lateral seated_lateral',
  reverse_pec: 'reverse_fly cable_rear_fly face_pull',
  hip_thrust: 'glute_bridge machine_thrust smith_hip_thrust',
  lying_curl: 'seated_curl standing_curl',
  bb_curl: 'ez_curl db_curl cable_curl',
  hammer_curl: 'rope_hammer cross_body_hammer',
  dips: 'dip_bar_triceps machine_dip bench_dips',
  crunch: 'cable_crunch ab_machine',
  leg_raise: 'hanging_knee_raise knee_raise toes_to_bar',
  standing_calf: 'seated_calf leg_press_calf smith_calf',
  bulgarian: 'smith_split_squat lunges reverse_lunge',
};
// short or other spellings of single words, read the same on both sides of a search (what you type and every name)
const EX_WORDS = { db: 'dumbbell', dbs: 'dumbbell', dumbell: 'dumbbell', dumbel: 'dumbbell', bb: 'barbell', kb: 'kettlebell', ez: 'ez', ext: 'extension', exts: 'extension',
  tri: 'tricep', tris: 'tricep', bi: 'bicep', bis: 'bicep', flye: 'fly', delt: 'deltoid', delts: 'deltoid', lat: 'lat', lats: 'lat', ham: 'hamstring', hammy: 'hamstring', quad: 'quad',
  glute: 'glute', calve: 'calf', pec: 'pec', pecs: 'pec', chinup: 'chinup', situp: 'situp', ohp: 'ohp', rdl: 'rdl', sldl: 'stiff', bss: 'bss',
  αλτηρεσ: 'αλτηρα', αλτηρασ: 'αλτηρα', αλτηρα: 'αλτηρα', μπαρα: 'μπαρα', καλωδιο: 'καλωδιο', καλωδια: 'καλωδιο', μηχανημα: 'μηχανημα', μηχανηματα: 'μηχανημα' };

const GKEY = { custom: 'exCustom', tpl: 'tpls', plan: 'gymPlan', ses: 'sessions', act: 'active', cb: 'comeback' };   // short names → Store names

// Needs Rest / Recovering / Ready are always red / yellow / green (0.6.9, whatever the accent); read from the CSS variables
// so Light mode gets its own shades.
const cssVar = (n, fb) => { try{ return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || fb; }catch(e){ return fb; } };
const REC_COL = { get ok(){ return cssVar('--t-done', '#59d38c'); }, get mid(){ return cssVar('--t-mid', '#e8b04a'); }, get low(){ return cssVar('--t-sore', '#ff6b5c'); } };

// ---------- anatomical body figure (front + back), drawn as real muscle shapes, mirrored left/right ----------
const HEAD_COL = { chest_upper:'#ff8fab', chest_mid:'#ff5c8a', chest_lower:'#d63a6a', delt_front:'#ffc46b', delt_side:'#ffa53a', delt_rear:'#e07b00',
  traps:'#8fd0ff', upper_back:'#4aa3ff', lats:'#2f7fe0', lower_back:'#2a62b8', biceps:'#c9a6ff', triceps:'#9b6dff', forearms:'#7a55d6',
  abs:'#7be3a3', obliques:'#3fc77d', quads:'#d4f53c', hamstrings:'#4dd0e1', glutes:'#ff8a65', abductors:'#ffb199', adductors:'#f48fb1', calves:'#9ccc65', cardio:'#90a4ae' };

const ANAT_HEAD_GROUP = { chest_upper:'chest', chest_mid:'chest', chest_lower:'chest', delt_front:'shoulders', delt_side:'shoulders', delt_rear:'shoulders',
  traps:'back', upper_back:'back', lats:'back', lower_back:'back', biceps:'arms', triceps:'arms', forearms:'arms', abs:'core', obliques:'core',
  quads:'quads', hamstrings:'hamstrings', glutes:'glutes', abductors:'glutes', adductors:'adductors', calves:'calves' };

// left half only (x < 100); the right half is mirrored
const ANAT_SKIN = [
  'M100 74 L76.6 76 C59.4 78 45.3 84 37.2 96 C30.2 108 33.2 122 41.4 132 C42.4 150 52.9 170 65.4 188 C66.4 198 72 206 75.2 212 L100 216 Z',
  'M44.8 96 C33.8 104 26.3 120 29.3 136 C30.7 152 33.6 172 37.4 190 C32.9 208 27.7 224 27.8 236 C31.3 246 40.6 250 50.3 246 C54.6 234 60.3 216 64.4 200 C66.9 180 66.3 160 65.2 140 C63.4 120 58.4 104 44.8 96 Z',
  'M76 206 C61.6 230 56.3 262 58.6 296 C61 314 66.1 330 65.8 346 C66.4 370 70.5 394 75.6 410 L91.9 412 C92.7 396 93.3 372 93 350 C94.7 330 95.6 312 95.4 298 C96.5 276 97.7 252 98.9 230 L100 216 Z' ];

const ANAT_SKIN_ELL = [[37.9, 254, 9.7, 13], [83, 417, 11.6, 6]];

const ANAT = {
  f: [
    ['traps', 'M100 66 C93.5 68 84.2 72 71.3 78 C78.1 80 85.4 80 92.8 78 C96.5 76 98.9 74 100 72 Z'],
    ['delt_side', 'M68.4 80 C52.9 82 40.1 90 36.6 104 C35.7 114 39.9 122 47.2 128 C49.5 116 53.3 104 59.9 94 C62.6 88 65.2 84 68.4 80 Z'],
    ['delt_front', 'M70.8 80 C62.7 86 54.7 98 52.2 112 C49.8 120 50.3 126 50.8 130 C60.4 128 64.4 120 67.8 110 C72.3 100 77.5 90 82.6 84 C79.1 81 75.7 80 70.8 80 Z'],
    ['chest_upper', 'M100 80 C92.7 80 85.3 81 82.6 84 C77.5 90 72.3 98 70.1 106 C79.9 102 89.9 100 100 100 Z'],
    ['chest_mid', 'M100 100 C89.9 100 79.9 102 70.1 106 C68 114 68.4 120 71.1 126 C80.8 128 90.4 128 100 126 Z'],
    ['chest_lower', 'M100 126 C90.4 128 80.8 128 71.1 126 C74 132 81.4 138 90.8 140 C95.4 140 98.8 139 100 138 Z'],
    ['triceps', 'M47.2 128 C40.5 136 39.3 150 42.9 164 C46.3 172 50 176 56 178 C52.1 166 48.6 150 51.5 134 Z'],
    ['biceps', 'M54.1 130 C49 138 48.6 150 51.2 162 C53.4 172 58.8 178 64.7 178 C66.2 170 66.2 158 65.5 146 C65 138 63 132 57.1 128 Z'],
    ['forearms', 'M55.1 180 C48.1 190 41.8 206 35.9 222 C33.1 232 37.4 238 43.8 240 C51.1 228 59.7 212 64.6 198 C66.2 190 66.5 184 64.9 180 Z'],
    ['lats', 'M71.2 128 C67.3 136 66.2 146 68.4 156 C71.5 154 75.5 150 77.4 146 C77 140 76.5 134 75 130 Z'],
    ['obliques', 'M75.1 132 C77.1 142 77.9 152 74.3 160 C73.1 170 74.4 182 78.5 192 C82.2 198 86.1 202 88 204 L86.4 144 C83.8 138 80 134 75.1 132 Z'],
    ['abs', 'M86.9 143 Q86.8 141 89.1 141 L98.9 141 L98.9 156 L87.5 156 Z'],
    ['abs', 'M87.6 158 L98.9 158 L99 173 L88.3 173 Z'],
    ['abs', 'M88.3 175 L99 175 L99 189 L88.8 189 Z'],
    ['abs', 'M88.8 191 L99 191 L99 214 C94.8 214 90.9 208 88.6 200 Z'],
    ['abductors', 'M76.4 196 C70.1 204 65.6 214 62.7 224 C67.8 220 72.9 214 77.8 208 C80.1 204 81.2 200 80.3 196 Z'],
    ['quads', 'M62.4 226 C56.3 246 54 268 56.3 292 C59.7 304 65.3 314 70.1 318 C67.8 296 70.1 270 74.7 246 C75.8 236 75.4 228 72 220 Z'],
    ['quads', 'M79.8 208 C73.2 228 72.4 256 74.7 282 C77 296 82.1 304 86.6 306 C89.7 288 90.8 262 88.5 236 C88.1 222 85.5 212 79.8 208 Z'],
    ['quads', 'M86.2 276 C81.6 288 82 302 86.9 312 C91.4 316 95.6 312 96.6 304 C96.5 294 93.1 284 86.2 276 Z'],
    ['adductors', 'M89.6 214 C86.7 226 88.5 242 92 256 C94.2 264 96.5 270 97.7 272 L98.9 222 C96.8 218 93.7 215 89.6 214 Z'],
    ['calves', 'M69.3 330 C60.9 348 62.1 372 67.4 396 C70 402 75.3 404 78.2 400 C79.2 378 77.9 354 78.4 334 Z'],
    ['calves', 'M84.4 326 C78.7 342 78.3 362 82.6 382 C86.1 388 92.5 388 94.6 382 C96.6 362 95.5 342 92.7 328 Z'],
  ],
  b: [
    ['upper_back', 'M91.2 104 C84.9 96 77.5 90 70 92 C64.7 100 63.5 110 65.9 120 C75.8 124 85.5 126 95.2 128 Z'],
    ['traps', 'M100 60 C93.7 64 84.6 70 68.9 78 C75.2 84 85 92 91.2 104 C95.1 112 98.8 120 100 124 Z'],
    ['delt_rear', 'M68.4 80 C52.9 82 40.1 90 36.6 104 C37.4 114 43.3 122 50.3 126 C52.7 114 55.3 102 64.9 94 C70 90 75.1 86 80.1 84 C76.7 81 73.2 80 68.4 80 Z'],
    ['lats', 'M66 122 C65.8 136 66.9 152 72.9 168 C78.1 180 86.4 188 94.1 192 L96.8 164 C96.7 152 96.5 140 95.2 130 C85.6 128 75.9 126 66 122 Z'],
    ['lower_back', 'M93.8 172 C92.1 182 92.1 194 94 204 L100 207 L100 142 C97.8 152 95.7 162 93.8 172 Z'],
    ['triceps', 'M50.3 126 C41.8 134 40.4 148 45.3 162 C49.1 172 56 178 62.9 178 C64.8 166 64.9 152 63.8 140 C62 132 57.1 128 50.3 126 Z'],
    ['forearms', 'M55.1 180 C48.1 190 41.8 206 35.9 222 C33.1 232 37.4 238 43.8 240 C51.1 228 59.7 212 64.6 198 C66.2 190 66.5 184 64.9 180 Z'],
    ['abductors', 'M78.3 196 C72.2 202 69.4 210 70.2 218 C77.1 214 85.8 208 92 204 C88.1 199 84.2 196 78.3 196 Z'],
    ['glutes', 'M70.5 216 C63.9 230 65.5 248 74.7 258 C83.9 264 95.4 262 100 256 L100 208 C93.9 208 83.7 210 70.5 216 Z'],
    ['hamstrings', 'M65.5 262 C60.9 282 61.9 304 68.4 322 C72.7 328 77.1 326 78.6 318 C78.4 300 78.2 282 75.8 266 Z'],
    ['hamstrings', 'M78.2 264 C78.2 284 80.9 304 85.1 320 C89.6 326 93.7 324 95.7 316 C95.4 298 94.2 280 92 266 Z'],
    ['calves', 'M72.2 332 C65.8 346 65.7 362 71.3 376 C76.1 382 82.6 382 84.6 376 C84 362 84 346 82.7 334 Z'],
    ['calves', 'M85 332 C83.9 348 84.1 364 86.8 378 C91.4 384 95.7 382 97.8 376 C98.9 362 97.7 346 93.5 334 Z'],
    ['calves', 'M73.8 380 C74.4 390 79.2 400 85.7 406 C89.8 408 93.8 404 95.8 396 C95.7 390 94.6 384 92.4 380 Z'],
  ],
};

// muscle-fibre detail lines, purely decorative
const ANAT_FIBRES = {
  f: 'M97.5 88 C90 89 82.5 92 77.4 98 M97.5 110 C87.6 110 79 112 73 116 M96.3 120 C87.8 121 79.3 121 73.3 122 M60.1 88 C57.3 96 56 104 55.5 112 M82.6 222 C79.3 244 79.3 266 81.6 290 M65.5 240 C63.2 258 63.2 276 65.5 296 M55.8 140 C56.2 150 58.2 160 61.5 170',
  b: 'M88.5 140 C84.4 150 82.8 160 83.6 172 M76.3 132 C75 144 76.1 156 79.2 168 M87.1 220 C79.9 228 74.7 238 74.7 248 M67.8 274 C66.7 290 67.7 306 71.1 318 M86.2 274 C86.2 290 87.7 304 90.3 316 M52.2 98 C50.5 104 49 112 48.1 120',
};

// ---------- workout types ----------

const BRO = [['chest','wChest'],['back','wBack'],['shoulders','wShoulders'],['arms','wArms'],['core','wCore'],['glutes','wGlutes']];

// which muscle heads each workout type is about (for "What next?")
const TYPE_HEADS = {
  push: ['chest_upper','chest_mid','chest_lower','delt_front','delt_side','triceps'], pull: ['lats','upper_back','traps','delt_rear','biceps','forearms'],
  chest: ['chest_upper','chest_mid','chest_lower'], back: ['lats','upper_back','traps','lower_back'], shoulders: ['delt_front','delt_side','delt_rear'],
  arms: ['biceps','triceps','forearms'], core: ['abs','obliques'], glutes: ['glutes','abductors','hamstrings'] };

// ---------- Gym Buddy hub ----------
const GSEC = { 'gym-week': 'plan', 'gym-lib': 'tpl', 'gym-prog': 'prog', 'gym-rec': 'rec' };

// ---------- exercise picker: real body figure, muscle colours, equipment bubbles ----------
const EQ_COL = { barbell:'#ff5c5c', dumbbell:'#5ab0ff', machine:'#b388ff', cable:'#4dd0e1', bodyweight:'#59d38c', kettlebell:'#ffb547', band:'#f48fb1' };
// 0.7.4.0.5: one of the colours above (or HEAD_COL, superset colours) used as TEXT. Dark mode keeps it; Light mode gets a darker
// shade of the same hue that reads at ≥ 4.5:1 on the light page (#e2e3e6, so white cards pass too).
const GYM_INK = new Map();
function gymInk(hex){
  if(!hex || document.documentElement.getAttribute('data-theme') !== 'light' || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  if(GYM_INK.has(hex)) return GYM_INK.get(hex);
  const ch = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  let k = 1, c = ch; while(k > .05 && (.7712 + .05) / (lum(c) + .05) < 4.6){ k -= .02; c = ch.map(v => Math.round(v * k)); }
  const out = '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); GYM_INK.set(hex, out); return out;
}

const EQ_ORDER = ['barbell','dumbbell','machine','cable','bodyweight','kettlebell','band'];

const EQ_ICON = {   // 0.7.9.3: line drawings from the icon sheet (24 grid, 1.5 stroke)
  barbell: '<path d="M.5 12h23"/><rect x="4.2" y="4.5" width="2.2" height="15" rx="1"/><rect x="1.6" y="7.5" width="2" height="9" rx="1"/><rect x="17.6" y="4.5" width="2.2" height="15" rx="1"/><rect x="20.4" y="7.5" width="2" height="9" rx="1"/>',
  dumbbell: '<g transform="rotate(-45 12 12)"><path d="M8.6 12h6.8"/><rect x="4" y="6.5" width="4.6" height="11" rx="2"/><rect x="15.4" y="6.5" width="4.6" height="11" rx="2"/></g>',
  machine: '<path d="M5 2v20M19 2v20M2 22h20"/><path d="M3 8.5h18"/><rect x="1" y="6" width="2" height="5" rx=".8"/><rect x="21" y="6" width="2" height="5" rx=".8"/><rect x="8" y="16" width="8" height="2.4" rx="1.1"/><path d="M9.6 18.4V22M14.4 18.4V22"/>',
  cable: '<path d="M5 3v19"/><path d="M5 3h8.5"/><circle cx="15.8" cy="5.3" r="2.3"/><path d="M5 8h3M5 11.5h3M5 15h3"/><path d="M15.8 7.6V16"/><path d="M12.8 16.5h6l-3 4.8z"/>',
  bodyweight: '<circle cx="20.4" cy="11.4" r="2.1"/><path d="M2.8 19.6L16.6 14.6"/><path d="M16.6 14.6L14.8 18l2.6 2.8"/><path d="M1 21.4h22"/>',
  kettlebell: '<path d="M8.6 8.6C7.6 4 9.6 2.6 12 2.6s4.4 1.4 3.4 6"/><circle cx="12" cy="14.5" r="7"/><path d="M8.2 14.5a4 4 0 0 1 1.6-3.2"/>',
  band: '<path d="M12 12C9.5 8 5 6.5 3.5 9.5 2.2 12.5 4.5 16.5 8 16c2-.4 3-2 4-4 1-2 2-3.6 4-4 3.5-.5 5.8 3.5 4.5 6.5C19 17.5 14.5 16 12 12z"/>' };

const SYN = { db: 'dumbbell', dumbbells: 'dumbbell', bb: 'barbell', ohp: 'overhead press', 'pull-up': 'pullup', 'pull-ups': 'pullup', 'chin-up': 'chinup', pullups: 'pullup', rdl: 'romanian deadlift', 'push-up': 'pushup', 'push-ups': 'pushup', pushups: 'pushup', 'sit-up': 'situp', flyes: 'fly', flye: 'fly', flies: 'fly', raises: 'raise', curls: 'curl', presses: 'press', rows: 'row', extensions: 'extension', 'skull': 'skullcrusher', lunges: 'lunge', squats: 'squat', dips: 'dip', 'kickbacks': 'kickback', 'pulldown': 'pulldown', 'pull-down': 'pulldown' };

const EQ_FE = { barbell: 'barbell', dumbbell: 'dumbbell', machine: 'machine', cable: 'cable', bodyweight: 'body only', kettlebell: 'kettlebells', band: 'bands' };

// ---------- Form photos: hand-picked free-exercise-db photo per exercise (null = no photo is better than a wrong one) ----------
// exerciseId: 'fedbId' (checked by eye against the photos), or null when nothing in the photo set is the same movement.
const FORM_PICK = {
  // chest
  bench: 'Barbell_Bench_Press_-_Medium_Grip',
  incline_bench: 'Barbell_Incline_Bench_Press_-_Medium_Grip',
  decline_bench: 'Decline_Barbell_Bench_Press',
  db_bench: 'Dumbbell_Bench_Press',
  incline_db: 'Incline_Dumbbell_Press',
  decline_db: 'Decline_Dumbbell_Bench_Press',
  machine_press: 'Machine_Bench_Press',
  incline_machine: 'Leverage_Incline_Chest_Press',
  smith_bench: 'Smith_Machine_Bench_Press',
  cable_fly: null,
  pec_deck: 'Butterfly',
  db_fly: 'Dumbbell_Flyes',
  incline_db_fly: 'Incline_Dumbbell_Flyes',
  pushup: 'Pushups',
  dips: 'Dips_-_Chest_Version',
  // shoulders and deadlifts
  ohp: 'Standing_Military_Press',
  db_shoulder: 'Dumbbell_Shoulder_Press',
  arnold: 'Arnold_Dumbbell_Press',
  machine_shoulder: 'Machine_Shoulder_Military_Press',
  smith_ohp: 'Smith_Machine_Overhead_Shoulder_Press',
  lateral_db: 'Side_Lateral_Raise',
  cable_lateral: null,
  face_pull: 'Face_Pull',
  upright_row: 'Upright_Barbell_Row',
  front_raise: 'Front_Two-Dumbbell_Raise',
  reverse_fly: 'Reverse_Flyes',
  reverse_pec: 'Reverse_Machine_Flyes',
  deadlift: 'Barbell_Deadlift',
  sumo_deadlift: 'Sumo_Deadlift',
  trap_bar_dl: 'Trap_Bar_Deadlift',
  // arms
  bb_curl: 'Barbell_Curl',
  ez_curl: 'EZ-Bar_Curl',
  db_curl: 'Dumbbell_Bicep_Curl',
  hammer_curl: 'Hammer_Curls',
  incline_curl: 'Incline_Dumbbell_Curl',
  concentration: 'Concentration_Curls',
  spider_curl: null,
  cable_curl: 'Standing_Biceps_Cable_Curl',
  preacher: 'Machine_Preacher_Curls',
  ez_preacher: 'Preacher_Curl',
  rope_hammer: 'Cable_Hammer_Curls_-_Rope_Attachment',
  pushdown: 'Triceps_Pushdown',
  rope_pushdown: 'Triceps_Pushdown_-_Rope_Attachment',
  overhead_cable: 'Triceps_Overhead_Extension_with_Rope',
  db_overhead: 'Standing_Dumbbell_Triceps_Extension',
  tri_machine: 'Machine_Triceps_Extension',
  // back and traps
  bb_row: 'Bent_Over_Barbell_Row',
  pendlay_row: null,
  tbar_row: 'T-Bar_Row_with_Handle',
  db_row: 'One-Arm_Dumbbell_Row',
  chest_supported_row: 'Dumbbell_Incline_Row',
  seated_row: 'Seated_Cable_Rows',
  machine_row: 'Leverage_Iso_Row',
  inverted_row: 'Inverted_Row',
  lat_pulldown: 'Wide-Grip_Lat_Pulldown',
  close_pulldown: 'Close-Grip_Front_Lat_Pulldown',
  straight_arm: 'Straight-Arm_Pulldown',
  pullup: 'Pullups',
  chinup: null,
  hyperextension: 'Hyperextensions_Back_Extensions',
  shrug_bb: 'Barbell_Shrug',
  shrug_db: 'Dumbbell_Shrug',
  // legs and glutes
  squat: 'Barbell_Full_Squat',
  front_squat: 'Front_Barbell_Squat',
  smith_squat: 'Smith_Machine_Squat',
  hack_squat: 'Hack_Squat',
  leg_press: 'Leg_Press',
  goblet: null,
  bulgarian: 'Split_Squat_with_Dumbbells',
  lunges: null,
  reverse_lunge: 'Dumbbell_Rear_Lunge',
  leg_ext: 'Leg_Extensions',
  rdl: 'Romanian_Deadlift',
  stiff_leg: 'Stiff-Legged_Barbell_Deadlift',
  lying_curl: 'Lying_Leg_Curls',
  seated_curl: 'Seated_Leg_Curl',
  hip_thrust: 'Barbell_Hip_Thrust',
  cable_pullthrough: 'Pull_Through',
};

// ---------- 0.7.7 tiers: strength standards (estimated 1RM ÷ body weight) ----------
// Source: Strength Level (strengthlevel.com) published standards — Beginner, Novice, Intermediate, Advanced, Elite —
// as body-weight ratios, rounded to the nearest 0.05. Pull-ups count body weight + any added weight (so 1.0 = one clean rep).
// Only these lifts and the close variants in TIER_VARIANT get tiers; every other exercise shows none (no sensible standard).
const TIER_STD = {
  //            Beginner Novice Intermediate Advanced Elite
  bench:      { m: [0.50, 0.75, 1.25, 1.75, 2.00], f: [0.25, 0.50, 0.75, 1.00, 1.50] },
  ohp:        { m: [0.35, 0.55, 0.80, 1.05, 1.35], f: [0.20, 0.35, 0.50, 0.75, 1.00] },
  pullup:     { m: [1.00, 1.15, 1.35, 1.60, 1.85], f: [0.75, 1.00, 1.15, 1.35, 1.60] },
  bb_row:     { m: [0.50, 0.75, 1.00, 1.50, 1.75], f: [0.25, 0.40, 0.65, 0.90, 1.20] },
  squat:      { m: [0.75, 1.25, 1.50, 2.25, 2.75], f: [0.50, 0.75, 1.25, 1.50, 2.00] },
  rdl:        { m: [0.75, 1.00, 1.50, 2.00, 2.50], f: [0.50, 0.75, 1.00, 1.50, 2.00] },
  hip_thrust: { m: [0.50, 1.00, 1.50, 2.25, 3.00], f: [0.50, 1.00, 1.50, 2.00, 2.75] },
  bb_curl:    { m: [0.20, 0.40, 0.60, 0.85, 1.15], f: [0.10, 0.20, 0.40, 0.60, 0.85] },
  deadlift:   { m: [1.00, 1.50, 2.00, 2.50, 3.00], f: [0.50, 1.00, 1.25, 1.75, 2.50] },
  // 0.7.9: more common lifts (same source, rounded; dumbbell lifts = one dumbbell, as the app logs them)
  db_bench:         { m: [0.20, 0.35, 0.50, 0.75, 1.00], f: [0.10, 0.20, 0.30, 0.45, 0.60] },
  machine_press:    { m: [0.50, 0.75, 1.10, 1.50, 2.00], f: [0.20, 0.40, 0.60, 0.90, 1.25] },
  db_shoulder:      { m: [0.15, 0.25, 0.40, 0.55, 0.75], f: [0.10, 0.15, 0.25, 0.35, 0.50] },
  machine_shoulder: { m: [0.30, 0.50, 0.75, 1.05, 1.40], f: [0.15, 0.30, 0.45, 0.65, 0.90] },
  lat_pulldown:     { m: [0.50, 0.75, 1.00, 1.25, 1.50], f: [0.30, 0.45, 0.65, 0.85, 1.10] },
  seated_row:       { m: [0.50, 0.70, 1.00, 1.35, 1.75], f: [0.30, 0.45, 0.65, 0.90, 1.20] },
  db_row:           { m: [0.20, 0.40, 0.60, 0.85, 1.10], f: [0.10, 0.20, 0.35, 0.50, 0.70] },
  leg_press:        { m: [1.00, 2.00, 3.00, 4.25, 5.50], f: [0.50, 1.25, 2.00, 3.00, 4.00] },
  leg_ext:          { m: [0.50, 0.75, 1.10, 1.50, 2.00], f: [0.25, 0.50, 0.75, 1.10, 1.50] },
  lying_curl:       { m: [0.40, 0.60, 0.85, 1.15, 1.50], f: [0.20, 0.40, 0.60, 0.85, 1.15] },
  db_curl:          { m: [0.10, 0.15, 0.25, 0.40, 0.50], f: [0.05, 0.10, 0.15, 0.25, 0.35] },
  pushdown:         { m: [0.25, 0.40, 0.60, 0.85, 1.15], f: [0.15, 0.25, 0.40, 0.55, 0.75] },
};
// close variants: [the lift whose standard they use, how strong they are next to it] (e.g. incline bench ≈ 85 % of flat bench)
const TIER_VARIANT = {
  smith_bench: ['bench', 1], close_bench: ['bench', 0.9], incline_bench: ['bench', 0.85],
  smith_ohp: ['ohp', 1],
  chinup: ['pullup', 1], neutral_pullup: ['pullup', 1], wide_pullup: ['pullup', 0.95],
  pendlay_row: ['bb_row', 0.95], underhand_bb_row: ['bb_row', 1], smith_row: ['bb_row', 1],
  front_squat: ['squat', 0.85], smith_squat: ['squat', 1], box_squat: ['squat', 1], pause_squat: ['squat', 0.9], safety_bar_squat: ['squat', 0.95], hack_squat_bb: ['squat', 0.8],
  stiff_leg: ['rdl', 1], smith_rdl: ['rdl', 1],
  smith_hip_thrust: ['hip_thrust', 1],
  ez_curl: ['bb_curl', 1],
  sumo_deadlift: ['deadlift', 1], trap_bar_dl: ['deadlift', 1.05],
  // 0.7.9
  floor_press: ['bench', 0.9], smith_close_bench: ['bench', 0.9], z_press: ['ohp', 0.85],
  incline_db: ['db_bench', 0.85], decline_db: ['db_bench', 1],
  incline_machine: ['machine_press', 0.85], iso_chest_press: ['machine_press', 1], iso_incline_press: ['machine_press', 0.85],
  seated_db_press: ['db_shoulder', 1], arnold: ['db_shoulder', 0.9],
  close_pulldown: ['lat_pulldown', 1], wide_pulldown: ['lat_pulldown', 0.95], neutral_pulldown: ['lat_pulldown', 1], reverse_grip_pulldown: ['lat_pulldown', 1], iso_pulldown: ['lat_pulldown', 1],
  machine_row: ['seated_row', 1], iso_row: ['seated_row', 1], tbar_row: ['bb_row', 1],
  sled_leg_press_45: ['leg_press', 1], horizontal_leg_press: ['leg_press', 0.85], hack_squat: ['squat', 0.9],
  seated_curl: ['lying_curl', 1],
  machine_thrust: ['hip_thrust', 1],
  alt_db_curl: ['db_curl', 1], seated_db_curl: ['db_curl', 1], hammer_curl: ['db_curl', 1.05], incline_curl: ['db_curl', 0.8],
  rope_pushdown: ['pushdown', 0.9],
};
// tiers low → high; each has levels 3 → 1 (Bronze 3 lowest, Diamond 1 highest). Colours live in workout.css (--tier-*).
const TIERS = ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'titan'];   // titan: one level (n 15), benchmarks 0.5.0 on

// ---------- 0.7.10 rank rating: the one place for the rank maths (pure: no app state, tools/check.js tests it) ----------
// One rating per exercise, in "standard units" (estimated 1RM ÷ body weight at the reference body weight, the same scale as TIER_STD).
// Input: one summary per workout with this lift { ago: days ago, e1s: [estimated 1RM of each finished normal set, 12 reps or fewer],
// vol: kg moved (sets × reps × kg) }; body { bw, sex }; std = tierStd(exId) → { s: TIER_STD row, k: variant strength }.
const RANK = {
  wPeak: 0.60, wWork: 0.25, wVol: 0.15,   // the mix: peak strength, working strength (top 3 sets), volume
  bwExp: 0.67,                              // body weight rescales every part as bw^0.67 (strength grows with muscle size, like the powerlifting formulas)
  refBw: { m: 80, f: 60 },                  // the body weight where TIER_STD's ratios hold exactly; lighter lifters need a bit more per kg, heavier a bit less
  weeks: 12,                                // the window: your best sets of the last 12 weeks count in full
  fade: 0.01, fadeMin: 0.75,                // older sets still count, 1 % less per week past the window, never below 75 % (a long break lowers it slowly)
  refVol: 24,                               // the "normal training" behind a standard: 4 sets × 8 reps at 75 % of your 1RM = 24 × 1RM of volume
  refWork: 0.95,                            // … and its top 3 sets each worth 95 % of your best 1RM (8 reps at 75 %)
  confirm: 0.05,                            // a peak from one lucky workout counts at most 5 % above your best from any other workout
  diaCap: 0.15,                             // Diamond's band above Elite: as wide as Advanced→Elite, but at most 15 % of Elite
};
// kg → standard units for this body weight: divide by bw^0.67 (scaled so the reference body weight is unchanged), times the variant strength
const rankUnit = (body, std) => std.k / (Math.pow(body.bw, RANK.bwExp) * Math.pow(RANK.refBw[body.sex], 1 - RANK.bwExp));
// the three parts in kg, best of each across your workouts (older ones faded): peak 1RM, average of the top 3 sets of your best workout, most volume
function rankParts(list){ let P = 0, P2 = 0, W = 0, V = 0;
  (list || []).forEach(s => { const a = Math.max(0, (+s.ago || 0) / 7 - RANK.weeks), f = Math.max(RANK.fadeMin, 1 - RANK.fade * a);
    const top = (s.e1s || []).filter(v => v > 0).sort((x, y) => y - x);
    if(top.length){ const p = top[0] * f; if(p > P){ P2 = P; P = p; } else if(p > P2) P2 = p; }
    W = Math.max(W, ((top[0] || 0) + (top[1] || 0) + (top[2] || 0)) / 3 * f);   // missing sets count as 0: one lone set is only a third of this part
    V = Math.max(V, (+s.vol || 0) * f); });
  // a lucky day: the peak counts at most 5 % above your best from any other workout (it counts in full once a second workout confirms it)
  if(P2 > 0) P = Math.min(P, P2 * (1 + RANK.confirm));
  return { P, W, V }; }
// the rating from the parts (kg) → standard units
function rankScore(parts, body, std){ const u = rankUnit(body, std), mid = std.s[body.sex][2];
  const p = parts.P * u, w = Math.min(parts.W * u, p);
  // volume: square root (double the volume → +41 % of this part), scaled so normal training at Intermediate equals your strength, never above your peak
  const v = Math.min(p, Math.sqrt(parts.V * u * mid / RANK.refVol));
  return RANK.wPeak * p + RANK.wWork * w + RANK.wVol * v; }
// the parts of someone with this estimated 1RM (kg) who trains normally (4 × 8 at 75 %): the yardstick the levels are built on
const rankRefParts = e1 => ({ P: e1, W: e1 * RANK.refWork, V: e1 * RANK.refVol });
// the 15 level starts as ratings: Bronze 3 at 0, then each tier's band (Beginner→Novice … Elite→Diamond top) in thirds, where a band edge
// is the rating of a normal trainee whose 1RM sits exactly on that standard
function rankSteps(body, std){ const r = std.s[body.sex], u = rankUnit(body, std), out = [];
  const at = ratio => rankScore(rankRefParts(ratio / u), body, std);
  for(let i = 0; i < 5; i++){ const lo = r[i], hi = i < 4 ? r[i + 1] : r[4] + Math.min(r[4] - r[3], r[4] * RANK.diaCap);
    for(let j = 0; j < 3; j++) out.push(i + j ? at(lo + (hi - lo) * j / 3) : 0); }
  return out; }
// level 0 (Bronze 3) … 14 (Diamond 1) for a rating
const rankLevel = (score, steps) => { let n = 0; while(n < 14 && score >= steps[n + 1] - 1e-9) n++; return n; };
// how far along the current level (0…1) and the kg of estimated 1RM still needed for the next one (all your sets that much heavier)
function rankGap(parts, body, std){ const steps = rankSteps(body, std), sc = rankScore(parts, body, std), n = rankLevel(sc, steps);
  if(n >= 14) return { n, frac: 1, kg: 0 };
  const lo = steps[n], hi = steps[n + 1], grow = f => rankScore({ P: parts.P * f, W: parts.W * f, V: parts.V * f }, body, std);
  let a = 1, b = 2; while(grow(b) < hi && b < 64) b *= 2;
  for(let i = 0; i < 40; i++){ const m = (a + b) / 2; if(grow(m) >= hi) b = m; else a = m; }
  return { n, frac: Math.max(0, Math.min(1, (sc - lo) / (hi - lo))), kg: (b - 1) * parts.P }; }

// Attachments for cable exercises (owner notes I, H14, H22; research pool: docs/attachments-research.md). Data only: nothing reads it until the
// Attachments menu and RECOVERY+ parts are built. Rules: an attachment never changes a rank; "not set" (no saved key) always means today's numbers.
// ATTACH_KEYS: the tiles in menu order ('none' = No Attachment, an explicit choice; it is not the same as "not set").
const ATTACH_KEYS = ['none', 'rope', 'vbar', 'straight', 'ez', 'lat', 'single', 'close', 'ankle', 'wide', 'angl', 'angm', 'angs', 'angc', 'neut'];   // 15 tiles; the last five are the black angled bars (3 widths) and handles (item 7, Dec 2026)
// ATT_EX[exerciseId] = [default, fits, shifts, evidence]
//   default   the attachment the exercise is built around: choosing it gives exactly the exercise's own split (LIB_RAW), no shift
//   fits      attachments that suit this exercise, from the most used to the least used (the attachment dial shows them in this order; the coach
//             may suggest only these); any other tile = the exercise's own split, no shift
//   shifts    { key: 'muscle:% ...' } the hidden split for that attachment (same heads, sums to 100; small, good-enough estimates, owner reviewed: no)
//   evidence  'S' = based on EMG / training studies · 'M' = based on grip angle / width mechanics · 'E' = estimates only (see ATT_EST) ·
//             'N' = no shift our muscle heads can show
const ATT_EX = {
 // chest: handles, a plain cable end or a wrist cuff do not change who does the work
 cable_fly:['single','single none ankle',{ none:'chest_mid:78 delt_front:18 forearms:4', ankle:'chest_mid:83 delt_front:17' },'E'], low_cable_fly:['single','single none ankle',{ none:'chest_upper:78 delt_front:18 forearms:4', ankle:'chest_upper:83 delt_front:17' },'E'], high_cable_fly:['single','single none ankle',{ none:'chest_lower:83 delt_front:13 forearms:4', ankle:'chest_lower:88 delt_front:12' },'E'],
 cable_crossover:['single','single none ankle',{ none:'chest_mid:73 chest_lower:15 delt_front:8 forearms:4', ankle:'chest_mid:78 chest_lower:15 delt_front:7' },'E'], single_arm_cable_fly:['single','single none ankle',{ none:'chest_mid:78 delt_front:18 forearms:4', ankle:'chest_mid:83 delt_front:17' },'E'], decline_cable_fly:['single','single none ankle',{ none:'chest_lower:78 delt_front:18 forearms:4', ankle:'chest_lower:83 delt_front:17' },'E'],
 cable_press:['single','single none',{ none:'chest_mid:53 delt_front:24 triceps:19 forearms:4' },'E'],
 // shoulders
 cable_lateral:['single','single none ankle',{ none:'delt_side:87 traps:9 forearms:4', ankle:'delt_side:93 traps:7' },'E'], btb_cable_lateral:['single','single none ankle',{ none:'delt_side:92 traps:4 forearms:4', ankle:'delt_side:97 traps:3' },'E'], single_arm_cable_lateral:['single','single none ankle',{ none:'delt_side:87 traps:9 forearms:4', ankle:'delt_side:93 traps:7' },'E'],
 cable_y_raise:['single','single none ankle',{ none:'delt_rear:39 traps:34 delt_side:23 forearms:4', ankle:'delt_rear:42 traps:32 delt_side:26' },'E'], cable_rear_fly:['none','none single ankle',{ single:'delt_rear:72 upper_back:28', ankle:'delt_rear:79 upper_back:21' },'E'],
 cable_front_raise:['straight','straight rope single ez',{ rope:'delt_front:83 chest_upper:12 forearms:5', single:'delt_front:87 chest_upper:13', ez:'delt_front:86 chest_upper:14' },'E'],
 cable_upright:['straight','straight rope ez vbar wide close',{ rope:'delt_side:55 traps:40 biceps:5', wide:'delt_side:55 traps:40 biceps:5', vbar:'delt_side:45 traps:40 biceps:15', close:'delt_side:45 traps:40 biceps:15', ez:'delt_side:48 traps:41 biceps:11' },'S'],
 face_pull:['rope','rope straight single',{ straight:'delt_rear:50 upper_back:35 traps:15', single:'delt_rear:58 upper_back:28 traps:14' },'M'],
 rope_face_pull_high:['rope','rope straight single',{ straight:'delt_rear:55 upper_back:30 traps:15', single:'delt_rear:63 upper_back:23 traps:14' },'M'],
 // back: rows shift with grip width (wide = upper back / traps, close = lats); pulldowns barely shift with width
 seated_row:['close','close vbar wide straight rope lat angm angs angc neut ez',{ wide:'lats:30 upper_back:40 biceps:12 delt_rear:13 traps:5', lat:'lats:33 upper_back:38 biceps:13 delt_rear:12 traps:4', straight:'lats:36 upper_back:37 biceps:14 delt_rear:13', ez:'lats:40 upper_back:33 biceps:17 delt_rear:10', rope:'lats:37 upper_back:36 biceps:15 delt_rear:12', vbar:'lats:41 upper_back:34 biceps:15 delt_rear:10', angm:'lats:38 upper_back:37 biceps:14 delt_rear:11', angs:'lats:41 upper_back:34 biceps:16 delt_rear:9', angc:'lats:41 upper_back:33 biceps:16 delt_rear:10', neut:'lats:39 upper_back:36 biceps:15 delt_rear:10' },'S'],
 single_arm_cable_row:['single','single none rope',{ none:'lats:44 upper_back:29 biceps:14 delt_rear:9 forearms:4', rope:'lats:43 upper_back:31 biceps:14 delt_rear:8 forearms:4' },'E'],
 lat_pulldown:['lat','lat close vbar wide straight angl angm single rope ez',{ wide:'lats:60 upper_back:18 biceps:17 delt_rear:5', straight:'lats:60 biceps:21 upper_back:14 delt_rear:5', vbar:'lats:58 biceps:22 upper_back:15 delt_rear:5', close:'lats:58 biceps:22 upper_back:15 delt_rear:5', ez:'lats:57 biceps:24 upper_back:14 delt_rear:5', rope:'lats:58 biceps:21 upper_back:16 delt_rear:5', single:'lats:65 biceps:20 upper_back:12 delt_rear:3', angl:'lats:61 biceps:18 upper_back:16 delt_rear:5', angm:'lats:60 biceps:21 upper_back:14 delt_rear:5' },'S'],
 wide_pulldown:['lat','lat wide straight angl angm',{ straight:'lats:63 upper_back:18 biceps:19', wide:'lats:63 upper_back:22 biceps:15', angl:'lats:66 upper_back:19 biceps:15', angm:'lats:65 upper_back:18 biceps:17' },'S'],
 close_pulldown:['vbar','vbar close neut angc lat straight rope ez angs',{ lat:'lats:62 biceps:20 upper_back:18', straight:'lats:61 biceps:22 upper_back:17', ez:'lats:58 biceps:27 upper_back:15', close:'lats:61 biceps:24 upper_back:15', neut:'lats:61 biceps:23 upper_back:16', angc:'lats:62 biceps:24 upper_back:14', rope:'lats:58 biceps:24 upper_back:15 forearms:3', angs:'lats:60 biceps:24 upper_back:16' },'S'],
 neutral_pulldown:['vbar','vbar close neut angc rope',{ close:'lats:61 biceps:20 upper_back:19', neut:'lats:60 biceps:19 upper_back:21', angc:'lats:61 biceps:19 upper_back:20', rope:'lats:58 biceps:20 upper_back:19 forearms:3' },'E'],
 reverse_grip_pulldown:['straight','straight ez lat',{ ez:'lats:56 biceps:34 upper_back:10', lat:'lats:58 biceps:31 upper_back:11' },'S'],
 single_pulldown:['single','single none rope',{ none:'lats:68 biceps:19 upper_back:9 forearms:4', rope:'lats:68 biceps:20 upper_back:9 forearms:3' },'E'],
 straight_arm:['straight','straight rope lat ez',{ rope:'lats:88 abs:7 triceps:5', lat:'lats:91 abs:9', ez:'lats:89 abs:9 triceps:2' },'E'], lat_prayer:['rope','rope straight',{ straight:'lats:91 abs:9' },'E'],
 cable_shrug:['straight','straight single rope vbar',{ single:'traps:96 forearms:4', rope:'traps:95 forearms:5', vbar:'traps:97 forearms:3' },'E'],
 // arms: hand angle moves curl work between biceps and forearm flexors; triceps heads are one muscle in the app, so no shift there
 cable_curl:['straight','straight ez rope single',{ ez:'biceps:83 forearms:17', rope:'biceps:65 forearms:35', single:'biceps:87 forearms:13' },'S'],
 bayesian_curl:['single','single ankle rope',{ rope:'biceps:70 forearms:30', ankle:'biceps:94 forearms:6' },'S'],
 high_cable_curl:['single','single ankle rope',{ rope:'biceps:70 forearms:30', ankle:'biceps:94 forearms:6' },'S'],
 lying_cable_curl:['straight','straight ez rope',{ ez:'biceps:88 forearms:12', rope:'biceps:68 forearms:32' },'S'],
 rope_hammer:['rope','rope single vbar straight ez',{ straight:'biceps:70 forearms:30', ez:'biceps:68 forearms:32', single:'biceps:58 forearms:42', vbar:'biceps:56 forearms:44' },'S'],
 reverse_cable_curl:['straight','straight ez',{ ez:'forearms:57 biceps:43' },'M'],
 cable_wrist_curl:['straight','straight single ez',{},'N'],
 pushdown:['straight','straight vbar rope ez single',{ vbar:'triceps:98 forearms:2', rope:'triceps:96 forearms:4', ez:'triceps:98 forearms:2', single:'triceps:96 forearms:4' },'E'], rope_pushdown:['rope','rope straight vbar ez',{ straight:'triceps:97 forearms:3', vbar:'triceps:98 forearms:2', ez:'triceps:98 forearms:2' },'E'],
 overhead_cable:['rope','rope straight ez single',{ straight:'triceps:97 forearms:3', ez:'triceps:98 forearms:2', single:'triceps:96 forearms:4' },'E'], cross_body_ext:['single','single none ankle',{ none:'triceps:96 forearms:4' },'E'],
 single_arm_pushdown:['single','single none rope',{ none:'triceps:96 forearms:4', rope:'triceps:96 forearms:4' },'E'], reverse_pushdown:['straight','straight ez single',{ ez:'triceps:92 forearms:8', single:'triceps:91 forearms:9' },'E'],
 // core
 cable_crunch:['rope','rope straight vbar',{ straight:'abs:92 obliques:8', vbar:'abs:91 obliques:9' },'E'], kneeling_cable_crunch:['rope','rope straight vbar',{ straight:'abs:92 obliques:8', vbar:'abs:91 obliques:9' },'E'], oblique_cable_crunch:['single','single rope',{ rope:'obliques:72 abs:28' },'E'],
 woodchop:['single','single rope',{ rope:'obliques:73 abs:27' },'E'], pallof:['single','single vbar rope',{ vbar:'obliques:68 abs:32', rope:'obliques:69 abs:31' },'E'], pallof_hold:['single','single vbar rope',{ vbar:'obliques:68 abs:32', rope:'obliques:69 abs:31' },'E'],
 // legs
 cable_pullthrough:['rope','rope vbar straight',{ vbar:'glutes:56 hamstrings:44', straight:'glutes:54 hamstrings:46' },'E'], cable_kickback:['ankle','ankle single',{ single:'glutes:88 hamstrings:12' },'E'],
 cable_abduction:['ankle','ankle single',{},'N'], cable_adduction:['ankle','ankle single',{},'N'] };
// ATT_EST: the shifts that are the app's own small estimates, not from studies or clear mechanics (owner, Dec 2026: every tile shows its muscles with
// up / down arrows on the attachment dial). Mostly grip (a bare cable end or a rope = a bit more forearm; a wrist cuff = none) and hand width / angle.
// Owner reviewed: no. Only exercises with one muscle in the app and no grip change stay without a shift (wrist curl, hip abduction / adduction, cuff on a cross-body extension).
const ATT_EST = new Set(`cable_fly.none cable_fly.ankle low_cable_fly.none low_cable_fly.ankle high_cable_fly.none high_cable_fly.ankle cable_crossover.none
cable_crossover.ankle single_arm_cable_fly.none single_arm_cable_fly.ankle decline_cable_fly.none decline_cable_fly.ankle cable_press.none
cable_lateral.none cable_lateral.ankle btb_cable_lateral.none btb_cable_lateral.ankle single_arm_cable_lateral.none single_arm_cable_lateral.ankle
cable_y_raise.none cable_y_raise.ankle cable_rear_fly.single cable_rear_fly.ankle cable_front_raise.rope cable_front_raise.single cable_front_raise.ez
cable_upright.ez face_pull.single rope_face_pull_high.single seated_row.vbar seated_row.angm seated_row.angs seated_row.angc seated_row.neut
single_arm_cable_row.none single_arm_cable_row.rope lat_pulldown.angl lat_pulldown.angm wide_pulldown.wide wide_pulldown.angl wide_pulldown.angm
close_pulldown.close close_pulldown.neut close_pulldown.angc close_pulldown.rope close_pulldown.angs neutral_pulldown.close neutral_pulldown.neut
neutral_pulldown.angc neutral_pulldown.rope reverse_grip_pulldown.lat single_pulldown.none single_pulldown.rope straight_arm.rope straight_arm.lat
straight_arm.ez lat_prayer.straight cable_shrug.single cable_shrug.rope cable_shrug.vbar cable_curl.single bayesian_curl.ankle high_cable_curl.ankle
rope_hammer.single rope_hammer.vbar pushdown.vbar pushdown.rope pushdown.ez pushdown.single rope_pushdown.straight rope_pushdown.vbar rope_pushdown.ez
overhead_cable.straight overhead_cable.ez overhead_cable.single cross_body_ext.none single_arm_pushdown.none single_arm_pushdown.rope
reverse_pushdown.ez reverse_pushdown.single cable_crunch.straight cable_crunch.vbar kneeling_cable_crunch.straight kneeling_cable_crunch.vbar
oblique_cable_crunch.rope woodchop.rope pallof.vbar pallof.rope pallof_hold.vbar pallof_hold.rope cable_pullthrough.vbar cable_pullthrough.straight
cable_kickback.single`.split(/\s+/));
// exercises that show both the Attachment and the Machine Position icon (owner H22)
const ATT_BOTH = ['lat_pulldown', 'seated_row'];
// Machine Position (handoff part 04, owner G2 / H11): the position names (strings mp_<key>) and which ones a kind of machine suggests first (by movement pattern)
const MP_ALL = ['seat_height', 'seat_distance', 'seat_angle', 'back_pad', 'backrest_angle', 'chest_pad', 'thigh_pad', 'knee_pad', 'shin_pad', 'foot_plate', 'foot_position', 'handle_height', 'handle_width', 'handle_start', 'arm_pad', 'elbow_pad', 'shoulder_pad', 'start_position', 'pulley_height', 'bar_height', 'safety_stops', 'bench_angle'];
const MP_REC = { press_h: ['seat_height', 'handle_start', 'back_pad'], press_v: ['seat_height', 'handle_start', 'back_pad'], dip: ['seat_height', 'handle_width', 'start_position'], fly: ['seat_height', 'arm_pad', 'start_position'],
  legext: ['back_pad', 'shin_pad', 'knee_pad', 'start_position'], legcurl: ['back_pad', 'thigh_pad', 'shin_pad', 'start_position'], row: ['seat_height', 'chest_pad', 'foot_plate', 'handle_height'],
  pulldown: ['seat_height', 'thigh_pad', 'handle_width'], squat: ['back_pad', 'seat_distance', 'foot_position', 'safety_stops'], lunge: ['bar_height', 'safety_stops', 'foot_position'],
  calf: ['shoulder_pad', 'foot_position', 'safety_stops'], hip: ['back_pad', 'foot_position', 'start_position'], hinge: ['thigh_pad', 'foot_plate', 'bench_angle'], curl: ['seat_height', 'arm_pad', 'elbow_pad'],
  ext: ['seat_height', 'arm_pad', 'elbow_pad'], raise: ['seat_height', 'handle_height', 'chest_pad'], shrug: ['handle_height', 'foot_position'], pullover: ['seat_height', 'elbow_pad', 'start_position'], core_flex: ['seat_height', 'chest_pad', 'foot_position'] };

// the attachment line icons (48 x 48, stroke 1.6, from the owner-approved mockup docs/prototypes/attachments-mockup; tiles draw them tilted -38 degrees)
const ATT_ICON = {
 none: "<path d=\"M24 4a6 6 0 0 1 6 6v6H18v-6a6 6 0 0 1 6-6z\" fill=\"currentColor\" fill-opacity=\".16\"/><rect x=\"15\" y=\"16\" width=\"18\" height=\"6\" rx=\"2\"/><path d=\"M24 22v6\"/><path d=\"M17 36a7 7 0 0 1 14 0 7 7 0 0 1-14 0z\" fill=\"currentColor\" fill-opacity=\".16\"/><circle cx=\"24\" cy=\"36\" r=\"2\"/>",
 rope: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v6\"/><rect x=\"19\" y=\"15\" width=\"10\" height=\"7\" rx=\"2\" fill=\"currentColor\" fill-opacity=\".16\"/><path d=\"M22 22C12 26 13 34 15 43M26 22C36 26 35 34 33 43\"/><path d=\"M19 27l4-1M17 32l4-1M15 37l4-1M29 26l4 1M31 31l4 1M32 36l3 1\" opacity=\".55\"/><circle cx=\"15\" cy=\"44\" r=\"2.6\" fill=\"currentColor\" fill-opacity=\".3\"/><circle cx=\"33\" cy=\"44\" r=\"2.6\" fill=\"currentColor\" fill-opacity=\".3\"/>",
 vbar: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v7\"/><path d=\"M24 16L8 30M24 16l16 14\"/><path d=\"M8 30h32\" opacity=\".5\"/><path d=\"M6 36l8-8M42 36l-8-8\" stroke-width=\"6\" opacity=\".3\"/><path d=\"M6 36l8-8M42 36l-8-8\"/><path d=\"M10 32l2 2M13 29l2 2M38 32l-2 2M35 29l-2 2\" opacity=\".6\"/>",
 straight: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v6M24 15L13 27M24 15l11 12\"/><rect x=\"4\" y=\"27\" width=\"40\" height=\"7\" rx=\"3.5\" fill=\"currentColor\" fill-opacity=\".16\"/><path d=\"M11 27v7M15 27v7M33 27v7M37 27v7\" opacity=\".55\"/>",
 ez: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v6M24 15L14 27M24 15l10 12\"/><path d=\"M4 31h8l4-5 4 10 4-10 4 5h16\" stroke-width=\"4.5\" opacity=\".3\"/><path d=\"M4 31h8l4-5 4 10 4-10 4 5h16\"/>",
 lat: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v6M24 15L8 26M24 15l16 11\"/><path d=\"M3 38c2-9 8-12 14-12h14c6 0 12 3 14 12\" stroke-width=\"5\" opacity=\".3\"/><path d=\"M3 38c2-9 8-12 14-12h14c6 0 12 3 14 12\"/><circle cx=\"3.5\" cy=\"39\" r=\"1.6\"/><circle cx=\"44.5\" cy=\"39\" r=\"1.6\"/>",
 single: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v7\"/><rect x=\"19\" y=\"16\" width=\"10\" height=\"5\" rx=\"2\" fill=\"currentColor\" fill-opacity=\".16\"/><path d=\"M13 25h22a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V28a3 3 0 0 1 3-3z\" fill=\"currentColor\" fill-opacity=\".1\"/><rect x=\"15\" y=\"29\" width=\"18\" height=\"10\" rx=\"5\"/><path d=\"M19 29v10M24 29v10M29 29v10\" opacity=\".45\"/>",
 close: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v6\"/><path d=\"M24 15L9 44h30z\" fill=\"currentColor\" fill-opacity=\".1\"/><path d=\"M24 15L9 44M24 15l15 29\"/><rect x=\"14\" y=\"33\" width=\"20\" height=\"5\" rx=\"2.5\" fill=\"currentColor\" fill-opacity=\".3\"/><path d=\"M18 33v5M24 33v5M30 33v5\" opacity=\".5\"/><path d=\"M9 44h30\"/>",
 ankle: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v6\"/><path d=\"M19 15h10v5H19z\" fill=\"currentColor\" fill-opacity=\".16\"/><rect x=\"9\" y=\"22\" width=\"30\" height=\"20\" rx=\"10\" fill=\"currentColor\" fill-opacity=\".1\"/><rect x=\"13\" y=\"26\" width=\"22\" height=\"12\" rx=\"6\"/><rect x=\"29\" y=\"30\" width=\"7\" height=\"8\" rx=\"1.5\" fill=\"currentColor\" fill-opacity=\".3\"/><path d=\"M31.5 30v8\" opacity=\".6\"/><path d=\"M13 32h6\" opacity=\".5\"/>",
 wide: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v6M24 15L12 26M24 15l12 11\"/><path d=\"M4 31h40\" stroke-width=\"5\" opacity=\".3\"/><path d=\"M4 31h40\"/><path d=\"M4 31l-1.5 6M44 31l1.5 6\" stroke-width=\"3.2\"/><path d=\"M9 31v-0M14 28.5v5M34 28.5v5\" opacity=\".55\"/>",
 angl: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v5\"/><path d=\"M2 31L24 14l22 17\" stroke-width=\"5\" opacity=\".3\"/><path d=\"M2 31L24 14l22 17\"/><path d=\"M2 31v8M46 31v8\" stroke-width=\"3.4\"/>",
 angm: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v5\"/><path d=\"M11 27L24 14l13 13\" stroke-width=\"5\" opacity=\".3\"/><path d=\"M11 27L24 14l13 13\"/><path d=\"M11 27v8M37 27v8\" stroke-width=\"3.4\"/>",
 angs: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v5\"/><path d=\"M17 23L24 14l7 9\" stroke-width=\"5\" opacity=\".3\"/><path d=\"M17 23L24 14l7 9\"/><path d=\"M17 23v8M31 23v8\" stroke-width=\"3.4\"/>",
 angc: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v6\"/><path d=\"M24 15L15 27M24 15l9 12\"/><rect x=\"9\" y=\"27\" width=\"8\" height=\"14\" rx=\"4\" fill=\"currentColor\" fill-opacity=\".18\" transform=\"rotate(-18 13 34)\"/><rect x=\"31\" y=\"27\" width=\"8\" height=\"14\" rx=\"4\" fill=\"currentColor\" fill-opacity=\".18\" transform=\"rotate(18 35 34)\"/>",
 neut: "<circle cx=\"24\" cy=\"6\" r=\"3\"/><path d=\"M24 9v6\"/><path d=\"M24 15H16v6M24 15h8v6\"/><rect x=\"12\" y=\"21\" width=\"8\" height=\"20\" rx=\"4\" fill=\"currentColor\" fill-opacity=\".18\"/><rect x=\"28\" y=\"21\" width=\"8\" height=\"20\" rx=\"4\" fill=\"currentColor\" fill-opacity=\".18\"/>" };
