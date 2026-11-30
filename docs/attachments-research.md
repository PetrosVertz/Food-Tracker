# Attachments: research pool (muscles per exercise and attachment)

Owner request (2026-11-30): work out the main muscles of each attachment **per exercise** (a wide-grip lat pulldown is not a wide-grip row), check every exercise that takes attachments against studies and other sources, build one pool of information, then apply it in the app.
Owner decisions in the same message: records and strength lines stay as they are (attachments do not change them, for now); tip pill colours confirmed; everything else in the handoff approved.

The app's data lives in `js/data/gym.js` (`ATTACH_KEYS`, `ATT_EX`, `ATT_BOTH`); `tools/attach-test.js` checks it. The table at the end of this file is generated from that data, so the two always agree.

## How the numbers are built (rules)
1. **Per exercise, not per attachment.** Each cable exercise has its own entry. The same bar can mean different things: the Wide Row Bar on a seated row shifts work to the upper back; a wide bar on a lat pulldown barely changes anything.
2. **The default attachment = today's numbers.** Every exercise has a default (the attachment it is built around, for example Rope for Rope Pushdown). Choosing it gives exactly the exercise's current split. Not choosing anything also gives today's split (the app never guesses).
3. **Small shifts only.** The owner asked for a tiny, good-enough shift. The test refuses any attachment that moves more than 22 points of the 100, and refuses a change of the main muscle (one exception allowed: a Wide Row Bar on a seated row may make the upper back the main muscle, which the 2025 study supports).
4. **Shift only with a reason.** Each entry has an evidence code: **S** = EMG or training studies point this way, **M** = grip width / hand angle mechanics (no direct study for cables), **N** = no shift the app can show. When the evidence is weak or mixed, the entry has no shift: the menu still shows the Main Muscle / Also Works labels, and RECOVERY+ stays identical.
5. **The app's muscle map has limits.** Triceps are one muscle in the app (no long / lateral heads) and grip muscles are "forearms". So pushdown variants cannot shift between triceps heads; that difference goes in the how-to text and the coach tips instead (see "Notes for the Form window and the coach").
6. **Fits.** Each exercise lists the attachments that suit it. The coach suggests only those. Any other tile can still be picked by the user; it simply uses the exercise's own split.

## What the research says, by movement

**Lat pulldowns (grip width and hand angle).** Grip width barely changes lat work: equal latissimus, trapezius and infraspinatus activity at 1, 1.5 and 2 times shoulder width (J Strength Cond Res 2014 grip width study). An overhand grip gave a little more lat activity than an underhand one, and width did not matter (Lusk, Hale & Russell 2010). A 2025 comparison of seven pulldown variants found no significant difference in back muscle activation (Buonsenso et al. 2025). Older work found only small changes between variants (Lehman et al. 2004). **Applied:** pulldown shifts are 1 to 5 points. An underhand or EZ grip adds a little biceps; a single handle adds a little lat range.

**Seated cable row (grip width).** The clearest attachment effect found. High-density EMG shows the narrow grip favours the latissimus dorsi, and the wide grip favours the upper, middle and lower trapezius and the shoulders (Padovan et al. 2025, Journal of Human Kinetics). An overhand grip gave more mid-trapezius than a neutral grip in pull-ups (2017 pull-up EMG study), and rows with the elbows out load the upper back more (Stronger by Science review). **Applied:** Wide Row Bar = lats 40 to 30, upper back 35 to 40, rear delts and traps up; Lat Bar a bit less; straight bar in between; EZ adds a little biceps.

**Upright row (grip width).** A wider grip gives more deltoid and trapezius and less biceps (McAllister et al. 2013). **Applied:** Rope and Wide Row Bar = more side delts, less biceps; V-Bar / Close-Grip = more biceps.

**Face pull (rope vs bar).** No EMG study compares the two. The rope lets the hands split, so the shoulder turns outward at the end (rear delts and rotator cuff). A bar turns the move into a high row (coaching sources; the closest EMG analogue is prone horizontal abduction with outward rotation, 2004 shoulder EMG study). **Applied (M):** straight bar = a little less rear delt, a little more upper back.

**Curls (hand angle).** Palms up (straight bar, single handle) gives the most biceps. Neutral (rope, hammer) and palms down give more brachioradialis and front delt (Coratella et al. 2023). Hammer curls bring in more brachialis and brachioradialis (a study by Oliveira et al., seen only in secondary summaries). EZ and straight bars are close to each other (curl variant studies, including a PeerJ 2018 EMG study). **Applied:** rope = biceps down, forearms up (biceps stays the main muscle); EZ = a 2 to 3 point move to the forearms.

**Triceps pushdowns and extensions.** No peer-reviewed EMG study compares rope, straight bar and V-bar. A master's thesis and the Boeckh-Behrens & Buskies (2000) EMG work suggest the rope is slightly more active; bars allow heavier loads (summaries: StrengthLog, Fitness Volt). Arm position matters far more than the attachment: cable extensions with the arm overhead grew the long head about 1.5 times more than the same extension with the arm at the side (Maeo et al. 2022). **Applied:** no shift (the app has one triceps muscle). The rope / overhead long-head difference goes into the how-to and coach text.

**Bench / chest press handles.** Grip width studies on the barbell bench press disagree. A narrower grip adds triceps and front delt in some studies, and the pec-to-triceps ratio barely changes in others (bench press grip width studies 2005, 2021, 2023). Cable chest press and fly handles have no data. **Applied:** no shift.

**Lateral raises (handle vs cuff).** A wrist cuff only takes the grip out. A 2025 study used cuffs on the cable side just to control for grip fatigue, and cable and dumbbell raises grew the side delt equally (Frontiers in Physiology 2025). **Applied:** no shift; the coach may mention the cuff (Ankle Strap on the wrist) for grip or wrist comfort.

**Straight-arm pulldown, lat prayer, crunches, Pallof, woodchop, pull-through, kickbacks, abduction / adduction, shrugs, wrist curls.** No study compares attachments, and the sources only talk about comfort and range (rope = more range and friendlier wrists; ankle strap = the load sits on the leg). **Applied:** no shift.

## Notes for the Form window and the coach (per attachment, English; Greek when the texts are added)
- Rope on pushdowns: split the ends at the bottom and keep the elbows pinned; slightly more triceps activity in limited data; lighter than a bar.
- Straight bar / V-bar on pushdowns: heavier loads, wrists stay fixed (V-bar is easier on the wrists than a straight bar).
- Overhead cable extension: the overhead arm position is what grows the long head (Maeo 2022); rope or bar both fine.
- Wide Row Bar on rows: elbows out, pull to the lower chest, squeeze the shoulder blades: upper back and rear delts.
- Close-Grip / V-Bar on rows: elbows close to the body, pull to the belly: more lats.
- Lat pulldown: the width of the bar matters little; pick what lets you pull fully with the elbows down and back. Palms down is very slightly better for the lats.
- Rope face pull: pull to the forehead and split the hands outward at the end (turn the shoulders out).
- Rope on curls: hammer grip, more forearm (brachioradialis) and brachialis; straight bar or single handle with the palms up for the most biceps.
- Ankle Strap as a wrist cuff on raises and flies: takes the grip out, same shoulder or chest work.

## Sources
- Lusk SJ, Hale BD, Russell DM. Grip width and forearm orientation effects on muscle activity during the lat pull-down. J Strength Cond Res 2010. https://pubmed.ncbi.nlm.nih.gov/20543740/
- Lat pulldown grip width EMG study (1, 1.5 and 2 times shoulder width). J Strength Cond Res 2014. https://www.pubmed.gov/24662157/
- Buonsenso A et al. Electromyographic analysis of back muscle activation during lat pulldown: grip variations and forearm orientation. J Funct Morphol Kinesiol 2025. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12452428/
- Lehman GJ et al. Variations in muscle activation levels during traditional latissimus dorsi weight training exercises. Dynamic Medicine 2004. https://pmc.ncbi.nlm.nih.gov/articles/PMC449729
- Padovan et al. High-density surface EMG of prime movers in the narrow vs wide grip seated row. J Hum Kinet 2025. https://jhk.termedia.pl/High-Density-Surface-Electromyography-Excitation-of-Prime-Movers-in-the-Narrow-vs,209550,0,2.html
- Electromyographic analysis of muscle activation during pull-up variations. J Electromyogr Kinesiol 2017. https://pubmed.ncbi.nlm.nih.gov/28011412/
- Stronger by Science, rowing guide. https://www.strongerbyscience.com/rowing/
- McAllister MJ et al. Effect of grip width on electromyographic activity during the upright row. J Strength Cond Res 2013. https://pubmed.ncbi.nlm.nih.gov/22362088/
- EMG of seven shoulder exercises (posterior deltoid, infraspinatus), 2004. https://pubmed.ncbi.nlm.nih.gov/15296366/
- Coratella G et al. Biceps brachii and brachioradialis excitation in biceps curl exercise: different handgrips, different synergy. Sports 2023. https://pubmed.ncbi.nlm.nih.gov/36976950/
- Differences in EMG activity of biceps brachii and brachioradialis in three curl variants. PeerJ 2018. https://pubmed.ncbi.nlm.nih.gov/30013836
- Maeo S et al. Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. Eur J Sport Sci 2022. https://pubmed.ncbi.nlm.nih.gov/35819335/
- StrengthLog, triceps guide (rope vs bar evidence summary). https://www.strengthlog.com/?p=34826
- Bench press grip width and triceps / pectoralis EMG, 2005. https://pubmed.ncbi.nlm.nih.gov/16095407/
- Lateral force and EMG in wide- and narrow-grip bench press, 2023. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10458411/
- Bench press grip width in novice and trained men (EMG), 2021. https://pmc.ncbi.nlm.nih.gov/articles/PMC8296276
- Cable vs dumbbell lateral raise hypertrophy (wrist cuffs used on the cable side), Frontiers in Physiology 2025. https://doaj.org/article/3c93be70ff61469c9cf475fb4f5360ea
- Coaching sources for comfort / range only (no muscle numbers taken from them): BarBend, Athlean-X, Fitness Volt, NASM exercise library.

## Per-exercise table (generated from `ATT_EX`)

| Exercise | Default (today) | Fits | Evidence | Default muscles | Attachment shifts (hidden split) |
|---|---|---|---|---|---|
| Cable fly `cable_fly` | Single Handle | Single Handle, No Attachment, Ankle Strap | N | Main: Mid chest; Also: Front delts (chest_mid 80, delt_front 20) | none |
| Low-to-high cable fly `low_cable_fly` | Single Handle | Single Handle, No Attachment, Ankle Strap | N | Main: Upper chest; Also: Front delts (chest_upper 80, delt_front 20) | none |
| High-to-low cable fly `high_cable_fly` | Single Handle | Single Handle, No Attachment, Ankle Strap | N | Main: Lower chest; Also: Front delts (chest_lower 85, delt_front 15) | none |
| Cable crossover `cable_crossover` | Single Handle | Single Handle, No Attachment, Ankle Strap | N | Main: Mid chest; Also: Lower chest, Front delts (chest_mid 75, chest_lower 15, delt_front 10) | none |
| Single-arm cable fly `single_arm_cable_fly` | Single Handle | Single Handle, No Attachment, Ankle Strap | N | Main: Mid chest; Also: Front delts (chest_mid 80, delt_front 20) | none |
| Decline cable fly `decline_cable_fly` | Single Handle | Single Handle, No Attachment, Ankle Strap | N | Main: Lower chest; Also: Front delts (chest_lower 80, delt_front 20) | none |
| Standing cable chest press `cable_press` | Single Handle | Single Handle, No Attachment | N | Main: Mid chest; Also: Front delts, Triceps (chest_mid 55, delt_front 25, triceps 20) | none |
| Cable lateral raise `cable_lateral` | Single Handle | Single Handle, No Attachment, Ankle Strap | N | Main: Side delts; Also: Traps (delt_side 90, traps 10) | none |
| Behind-the-back cable lateral raise `btb_cable_lateral` | Single Handle | Single Handle, No Attachment, Ankle Strap | N | Main: Side delts; Also: Traps (delt_side 95, traps 5) | none |
| Single-arm cable lateral raise `single_arm_cable_lateral` | Single Handle | Single Handle, No Attachment, Ankle Strap | N | Main: Side delts; Also: Traps (delt_side 90, traps 10) | none |
| Cable Y-raise `cable_y_raise` | Single Handle | Single Handle, No Attachment, Ankle Strap | N | Main: Rear delts; Also: Traps, Side delts (delt_rear 40, traps 35, delt_side 25) | none |
| Cable rear delt fly `cable_rear_fly` | No Attachment | No Attachment, Single Handle, Ankle Strap | N | Main: Rear delts; Also: Upper back (delt_rear 75, upper_back 25) | none |
| Cable front raise `cable_front_raise` | Straight Bar | Straight Bar, Rope, Single Handle, EZ Bar | N | Main: Front delts; Also: Upper chest (delt_front 85, chest_upper 15) | none |
| Cable upright row `cable_upright` | Straight Bar | Straight Bar, EZ Bar, Rope, Wide Row Bar, V-Bar, Close-Grip Handle | S | Main: Side delts; Also: Traps, Biceps (delt_side 50, traps 40, biceps 10) | **Rope**: delt_side 55, traps 40, biceps 5 (Main: Side delts; Also: Traps, Biceps)<br>**Wide Row Bar**: delt_side 55, traps 40, biceps 5 (Main: Side delts; Also: Traps, Biceps)<br>**V-Bar**: delt_side 45, traps 40, biceps 15 (Main: Side delts; Also: Traps, Biceps)<br>**Close-Grip Handle**: delt_side 45, traps 40, biceps 15 (Main: Side delts; Also: Traps, Biceps) |
| Face pull `face_pull` | Rope | Rope, Straight Bar, Single Handle | M | Main: Rear delts; Also: Upper back, Traps (delt_rear 55, upper_back 30, traps 15) | **Straight Bar**: delt_rear 50, upper_back 35, traps 15 (Main: Rear delts; Also: Upper back, Traps) |
| High face pull `rope_face_pull_high` | Rope | Rope, Straight Bar, Single Handle | M | Main: Rear delts; Also: Upper back, Traps (delt_rear 60, upper_back 25, traps 15) | **Straight Bar**: delt_rear 55, upper_back 30, traps 15 (Main: Rear delts; Also: Upper back, Traps) |
| Seated cable row `seated_row` | Close-Grip Handle | Close-Grip Handle, V-Bar, Wide Row Bar, Lat Bar, Straight Bar, EZ Bar, Rope | S | Main: Lats; Also: Upper back, Biceps, Rear delts (lats 40, upper_back 35, biceps 15, delt_rear 10) | **Wide Row Bar**: lats 30, upper_back 40, biceps 12, delt_rear 13, traps 5 (Main: Upper back; Also: Lats, Rear delts, Biceps, Traps)<br>**Lat Bar**: lats 33, upper_back 38, biceps 13, delt_rear 12, traps 4 (Main: Upper back; Also: Lats, Biceps, Rear delts)<br>**Straight Bar**: lats 36, upper_back 37, biceps 14, delt_rear 13 (Main: Upper back; Also: Lats, Biceps, Rear delts)<br>**EZ Bar**: lats 40, upper_back 33, biceps 17, delt_rear 10 (Main: Lats; Also: Upper back, Biceps, Rear delts)<br>**Rope**: lats 37, upper_back 36, biceps 15, delt_rear 12 (Main: Lats; Also: Upper back, Biceps, Rear delts) |
| Single-arm cable row `single_arm_cable_row` | Single Handle | Single Handle, No Attachment, Rope | N | Main: Lats; Also: Upper back, Biceps, Rear delts (lats 45, upper_back 30, biceps 15, delt_rear 10) | none |
| Lat pulldown `lat_pulldown` | Lat Bar | Lat Bar, Wide Row Bar, Straight Bar, V-Bar, Close-Grip Handle, EZ Bar, Rope, Single Handle | S | Main: Lats; Also: Biceps, Upper back, Rear delts (lats 60, biceps 20, upper_back 15, delt_rear 5) | **Wide Row Bar**: lats 60, upper_back 18, biceps 17, delt_rear 5 (Main: Lats; Also: Upper back, Biceps, Rear delts)<br>**Straight Bar**: lats 60, biceps 21, upper_back 14, delt_rear 5 (Main: Lats; Also: Biceps, Upper back, Rear delts)<br>**V-Bar**: lats 58, biceps 22, upper_back 15, delt_rear 5 (Main: Lats; Also: Biceps, Upper back, Rear delts)<br>**Close-Grip Handle**: lats 58, biceps 22, upper_back 15, delt_rear 5 (Main: Lats; Also: Biceps, Upper back, Rear delts)<br>**EZ Bar**: lats 57, biceps 24, upper_back 14, delt_rear 5 (Main: Lats; Also: Biceps, Upper back, Rear delts)<br>**Rope**: lats 58, biceps 21, upper_back 16, delt_rear 5 (Main: Lats; Also: Biceps, Upper back, Rear delts)<br>**Single Handle**: lats 65, biceps 20, upper_back 12, delt_rear 3 (Main: Lats; Also: Biceps, Upper back) |
| Wide-grip pulldown `wide_pulldown` | Lat Bar | Lat Bar, Wide Row Bar, Straight Bar | S | Main: Lats; Also: Upper back, Biceps (lats 65, upper_back 20, biceps 15) | **Straight Bar**: lats 63, upper_back 18, biceps 19 (Main: Lats; Also: Biceps, Upper back) |
| Close-grip pulldown `close_pulldown` | V-Bar | V-Bar, Close-Grip Handle, Rope, Lat Bar, Straight Bar, EZ Bar | S | Main: Lats; Also: Biceps, Upper back (lats 60, biceps 25, upper_back 15) | **Lat Bar**: lats 62, biceps 20, upper_back 18 (Main: Lats; Also: Biceps, Upper back)<br>**Straight Bar**: lats 61, biceps 22, upper_back 17 (Main: Lats; Also: Biceps, Upper back)<br>**EZ Bar**: lats 58, biceps 27, upper_back 15 (Main: Lats; Also: Biceps, Upper back) |
| Neutral-grip pulldown `neutral_pulldown` | V-Bar | V-Bar, Close-Grip Handle, Rope | N | Main: Lats; Also: Biceps, Upper back (lats 60, biceps 20, upper_back 20) | none |
| Reverse-grip pulldown `reverse_grip_pulldown` | Straight Bar | Straight Bar, EZ Bar, Lat Bar | S | Main: Lats; Also: Biceps, Upper back (lats 55, biceps 35, upper_back 10) | **EZ Bar**: lats 56, biceps 34, upper_back 10 (Main: Lats; Also: Biceps, Upper back) |
| Single-arm cable pulldown `single_pulldown` | Single Handle | Single Handle, No Attachment, Rope | N | Main: Lats; Also: Biceps, Upper back (lats 70, biceps 20, upper_back 10) | none |
| Straight-arm pulldown `straight_arm` | Straight Bar | Straight Bar, Rope, Lat Bar, EZ Bar | N | Main: Lats; Also: Abs (lats 90, abs 10) | none |
| Kneeling cable lat prayer `lat_prayer` | Rope | Rope, Straight Bar | N | Main: Lats; Also: Abs (lats 90, abs 10) | none |
| Cable shrug `cable_shrug` | Straight Bar | Straight Bar, Single Handle, Rope, V-Bar | N | Main: Traps (traps 100) | none |
| Cable curl `cable_curl` | Straight Bar | Straight Bar, EZ Bar, Rope, Single Handle | S | Main: Biceps; Also: Forearms (biceps 85, forearms 15) | **EZ Bar**: biceps 83, forearms 17 (Main: Biceps; Also: Forearms)<br>**Rope**: biceps 65, forearms 35 (Main: Biceps; Also: Forearms) |
| Bayesian cable curl `bayesian_curl` | Single Handle | Single Handle, Ankle Strap, Rope | S | Main: Biceps; Also: Forearms (biceps 90, forearms 10) | **Rope**: biceps 70, forearms 30 (Main: Biceps; Also: Forearms) |
| High cable curl `high_cable_curl` | Single Handle | Single Handle, Ankle Strap, Rope | S | Main: Biceps; Also: Forearms (biceps 90, forearms 10) | **Rope**: biceps 70, forearms 30 (Main: Biceps; Also: Forearms) |
| Lying cable curl `lying_cable_curl` | Straight Bar | Straight Bar, EZ Bar, Rope | S | Main: Biceps; Also: Forearms (biceps 90, forearms 10) | **EZ Bar**: biceps 88, forearms 12 (Main: Biceps; Also: Forearms)<br>**Rope**: biceps 68, forearms 32 (Main: Biceps; Also: Forearms) |
| Rope hammer curl `rope_hammer` | Rope | Rope, V-Bar, Single Handle, Straight Bar, EZ Bar | S | Main: Biceps; Also: Forearms (biceps 55, forearms 45) | **Straight Bar**: biceps 70, forearms 30 (Main: Biceps; Also: Forearms)<br>**EZ Bar**: biceps 68, forearms 32 (Main: Biceps; Also: Forearms) |
| Reverse cable curl `reverse_cable_curl` | Straight Bar | Straight Bar, EZ Bar | M | Main: Forearms; Also: Biceps (forearms 60, biceps 40) | **EZ Bar**: forearms 57, biceps 43 (Main: Forearms; Also: Biceps) |
| Cable wrist curl `cable_wrist_curl` | Straight Bar | Straight Bar, Single Handle, EZ Bar | N | Main: Forearms (forearms 100) | none |
| Triceps pushdown `pushdown` | Straight Bar | Straight Bar, Rope, V-Bar, EZ Bar, Single Handle | N | Main: Triceps (triceps 100) | none |
| Rope pushdown `rope_pushdown` | Rope | Rope, Straight Bar, V-Bar, EZ Bar | N | Main: Triceps (triceps 100) | none |
| Overhead cable extension `overhead_cable` | Rope | Rope, Straight Bar, EZ Bar, Single Handle | N | Main: Triceps (triceps 100) | none |
| Cross-body triceps extension `cross_body_ext` | Single Handle | Single Handle, No Attachment, Ankle Strap | N | Main: Triceps (triceps 100) | none |
| Single-arm cable pushdown `single_arm_pushdown` | Single Handle | Single Handle, No Attachment, Rope | N | Main: Triceps (triceps 100) | none |
| Reverse-grip pushdown `reverse_pushdown` | Straight Bar | Straight Bar, EZ Bar, Single Handle | N | Main: Triceps; Also: Forearms (triceps 90, forearms 10) | none |
| Cable crunch `cable_crunch` | Rope | Rope, Straight Bar, V-Bar | N | Main: Abs; Also: Obliques (abs 90, obliques 10) | none |
| Kneeling cable crunch `kneeling_cable_crunch` | Rope | Rope, Straight Bar, V-Bar | N | Main: Abs; Also: Obliques (abs 90, obliques 10) | none |
| Cable oblique crunch `oblique_cable_crunch` | Single Handle | Single Handle, Rope | N | Main: Obliques; Also: Abs (obliques 75, abs 25) | none |
| Cable woodchop `woodchop` | Single Handle | Single Handle, Rope | N | Main: Obliques; Also: Abs (obliques 75, abs 25) | none |
| Pallof press `pallof` | Single Handle | Single Handle, V-Bar, Rope | N | Main: Obliques; Also: Abs (obliques 70, abs 30) | none |
| Pallof hold `pallof_hold` | Single Handle | Single Handle, V-Bar, Rope | N | Main: Obliques; Also: Abs (obliques 70, abs 30) | none |
| Cable pull-through `cable_pullthrough` | Rope | Rope, V-Bar, Straight Bar | N | Main: Glutes; Also: Hamstrings (glutes 55, hamstrings 45) | none |
| Cable kickback `cable_kickback` | Ankle Strap | Ankle Strap, Single Handle | N | Main: Glutes; Also: Hamstrings (glutes 90, hamstrings 10) | none |
| Cable hip abduction `cable_abduction` | Ankle Strap | Ankle Strap, Single Handle | N | Main: Abductors (side glutes) (abductors 100) | none |
| Cable hip adduction `cable_adduction` | Ankle Strap | Ankle Strap, Single Handle | N | Main: Adductors (adductors 100) | none |
