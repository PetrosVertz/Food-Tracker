// Athlete Rank v0.4 benchmark set (data only; the engine is js/rank-v04.js). Versioned: a season freezes the version it started with.
// Sourced = the four anchor lifts' curves in js/data/rank-bench.js (GymStreak CC BY 4.0 + OpenPowerlifting public domain; sex- and
// body-weight-sensitive). Everything else is PROVISIONAL: a stated ratio to a sourced anchor, or a rep table written for this app,
// with its assumption next to it. No proprietary table and no made-up "observed percentiles": replace a provisional row when real data exists.
const RANK04 = {
  version: '0.4.0', reviewed: '2026-11-22',
  sources: {
    anchors: { name: 'RANK_BENCH 1.0.0 (GymStreak 2026 CC BY 4.0; OpenPowerlifting 2026-11-14, public domain)', file: 'js/data/rank-bench.js', licence: 'CC BY 4.0 / public domain' },
    provisional: { name: 'Food Track v0.4 provisional ratios and rep tables', licence: 'app data', note: 'design values checked against the brief\'s sanity cases; not observed percentiles' },
  },
  // the reference lifter's weight at a rep count, as a share of their reference max (reference side only: the user's sets are never turned into a max).
  // upper = presses, pulls, arm work; lower = squat / hinge / lunge (legs keep a larger share at higher reps). Past 20 reps no further credit.
  repTable: {
    upper: [[1, 1], [2, .95], [3, .93], [4, .9], [5, .87], [6, .85], [7, .83], [8, .8], [9, .77], [10, .75], [12, .7], [15, .65], [20, .58]],
    lower: [[1, 1], [2, .955], [3, .93], [4, .905], [5, .88], [6, .86], [8, .82], [10, .77], [12, .73], [15, .68], [20, .61]],
    // 15 Dec 2026: loaded holds and carries (SECONDS in the reps field): the weight held at a time, as a share of the weight held for 5 s. Past 180 s no further credit. PROVISIONAL.
    timed: [[5, 1], [10, .95], [15, .9], [20, .86], [30, .8], [45, .72], [60, .66], [90, .58], [120, .52], [180, .45]],
  },
  // equipment that competes, and what the others are (reason codes shown on the card: rankNa_*)
  engines: { b: 'barbell', d: 'dumbbell', k: 'kettlebell', w: 'bodyweight' },
  excluded: { m: 'machine_cable', c: 'machine_cable', e: 'other_equipment' },
  // provisional load rows: id → [anchor, factor, table, protocol]; protocol: bar (weight on the bar) · per_hand (each dumbbell / bell; a pair
  // uses the heavier side when they differ) · single (one dumbbell / bell held with both hands, its own weight). factor × the anchor's target.
  load: {
    // barbell presses (bench / ohp anchors)
    bench: ['bench', 1, 'upper', 'bar', 'sourced'], incline_bench: ['bench', .85, 'upper', 'bar'], decline_bench: ['bench', 1, 'upper', 'bar'], floor_press: ['bench', .9, 'upper', 'bar'],
    close_bench: ['bench', .9, 'upper', 'bar'], reverse_grip_bench: ['bench', .9, 'upper', 'bar'], guillotine_press: ['bench', .7, 'upper', 'bar'],
    ohp: ['ohp', 1, 'upper', 'bar', 'sourced'], push_press: ['ohp', 1.2, 'upper', 'bar'], z_press: ['ohp', .85, 'upper', 'bar'],
    // barbell legs (squat / deadlift anchors)
    squat: ['squat', 1, 'lower', 'bar', 'sourced'], front_squat: ['squat', .8, 'lower', 'bar'], zercher: ['squat', .75, 'lower', 'bar'], safety_bar_squat: ['squat', .9, 'lower', 'bar'],
    box_squat: ['squat', .95, 'lower', 'bar'], pause_squat: ['squat', .85, 'lower', 'bar'], hack_squat_bb: ['squat', .7, 'lower', 'bar'], hip_thrust: ['squat', 1.25, 'lower', 'bar'],
    deadlift: ['deadlift', 1, 'lower', 'bar', 'sourced'], sumo_deadlift: ['deadlift', 1, 'lower', 'bar'], trap_bar_dl: ['deadlift', 1.05, 'lower', 'bar'], rack_pull: ['deadlift', 1.15, 'lower', 'bar'],
    deficit_deadlift: ['deadlift', .9, 'lower', 'bar'], snatch_grip_dl: ['deadlift', .8, 'lower', 'bar'], rdl: ['deadlift', .75, 'lower', 'bar'], good_morning: ['deadlift', .5, 'lower', 'bar'], shrug_bb: ['deadlift', .9, 'upper', 'bar'],
    // barbell back and arms (ratios to bench)
    bb_row: ['bench', .8, 'upper', 'bar'], pendlay_row: ['bench', .75, 'upper', 'bar'], underhand_bb_row: ['bench', .8, 'upper', 'bar'], tbar_row: ['bench', .9, 'upper', 'bar'], seal_row: ['bench', .65, 'upper', 'bar'],
    bb_curl: ['bench', .45, 'upper', 'bar'], ez_curl: ['bench', .43, 'upper', 'bar'], ez_preacher: ['bench', .38, 'upper', 'bar'], reverse_curl: ['bench', .33, 'upper', 'bar'], drag_curl: ['bench', .38, 'upper', 'bar'],
    skullcrusher: ['bench', .4, 'upper', 'bar'], jm_press: ['bench', .55, 'upper', 'bar'], ez_overhead: ['bench', .35, 'upper', 'bar'], upright_row: ['bench', .45, 'upper', 'bar'],
    // dumbbells (per hand)
    db_bench: ['bench', .4, 'upper', 'per_hand'], incline_db: ['bench', .34, 'upper', 'per_hand'], decline_db: ['bench', .4, 'upper', 'per_hand'], hex_press: ['bench', .3, 'upper', 'per_hand'],
    db_fly: ['bench', .22, 'upper', 'per_hand'], incline_db_fly: ['bench', .2, 'upper', 'per_hand'], pullover_db: ['bench', .3, 'upper', 'single'],
    db_shoulder: ['ohp', .4, 'upper', 'per_hand'], seated_db_press: ['ohp', .42, 'upper', 'per_hand'], arnold: ['ohp', .35, 'upper', 'per_hand'], single_arm_db_press: ['ohp', .4, 'upper', 'per_hand'],
    lateral_db: ['ohp', .25, 'upper', 'per_hand'], seated_lateral: ['ohp', .23, 'upper', 'per_hand'], front_raise: ['ohp', .28, 'upper', 'per_hand'], reverse_fly: ['ohp', .2, 'upper', 'per_hand'],
    db_row: ['bench', .4, 'upper', 'per_hand'], chest_supported_row: ['bench', .33, 'upper', 'per_hand'], kroc_row: ['bench', .45, 'upper', 'per_hand'], helms_row: ['bench', .33, 'upper', 'per_hand'],
    db_curl: ['bench', .2, 'upper', 'per_hand'], hammer_curl: ['bench', .22, 'upper', 'per_hand'], incline_curl: ['bench', .17, 'upper', 'per_hand'], concentration: ['bench', .17, 'upper', 'per_hand'],
    spider_curl: ['bench', .16, 'upper', 'per_hand'], zottman: ['bench', .18, 'upper', 'per_hand'], db_overhead: ['bench', .35, 'upper', 'single'], kickback: ['bench', .1, 'upper', 'per_hand'],
    tate_press: ['bench', .15, 'upper', 'per_hand'], db_skullcrusher: ['bench', .17, 'upper', 'per_hand'],
    goblet: ['squat', .45, 'lower', 'single'], sumo_squat_db: ['squat', .45, 'lower', 'single'], bulgarian: ['squat', .3, 'lower', 'per_hand'], lunges: ['squat', .3, 'lower', 'per_hand'],
    reverse_lunge: ['squat', .3, 'lower', 'per_hand'], step_up: ['squat', .28, 'lower', 'per_hand'], db_deadlift: ['deadlift', .35, 'lower', 'per_hand'], db_rdl: ['deadlift', .3, 'lower', 'per_hand'],
    single_leg_rdl: ['deadlift', .22, 'lower', 'per_hand'], shrug_db: ['deadlift', .4, 'upper', 'per_hand'],
    // kettlebells (one bell unless named)
    kb_press: ['ohp', .45, 'upper', 'per_hand'], kb_row: ['bench', .4, 'upper', 'per_hand'], kb_deadlift: ['deadlift', .45, 'lower', 'single'], sumo_squat_kb: ['squat', .45, 'lower', 'single'],
    // added 15 Dec 2026 (owner: every barbell, dumbbell, kettlebell and bodyweight exercise has a rank). Same method as the rows above: a stated
    // share of the nearest anchor, set against its closest ranked sibling (named after each group). PROVISIONAL.
    // dumbbell curls (db_curl .2, hammer .22, concentration .17): preacher is the strictest, seated a little stricter than standing
    preacher_db: ['bench', .17, 'upper', 'per_hand'], seated_db_curl: ['bench', .19, 'upper', 'per_hand'], alt_db_curl: ['bench', .2, 'upper', 'per_hand'], cross_body_hammer: ['bench', .21, 'upper', 'per_hand'],
    // dumbbell press and raises (hex press .3, lateral .25, reverse fly .2)
    dumbbell_squeeze_press: ['bench', .3, 'upper', 'per_hand'], lean_lateral: ['ohp', .22, 'upper', 'per_hand'], bent_over_lateral: ['ohp', .2, 'upper', 'per_hand'],
    y_raise: ['ohp', .15, 'upper', 'per_hand'], cuban_press: ['ohp', .15, 'upper', 'per_hand'], lu_raise: ['ohp', .15, 'upper', 'per_hand'],
    // barbell / plate raises and the stiff-leg deadlift (= Romanian deadlift .75); landmine plates on the bar end
    plate_front_raise: ['ohp', .4, 'upper', 'bar'], bb_front_raise: ['ohp', .45, 'upper', 'bar'], stiff_leg: ['deadlift', .75, 'lower', 'bar'], landmine_twist: ['deadlift', .15, 'upper', 'bar'],
    landmine_press: ['ohp', .5, 'upper', 'bar'], hk_landmine_press: ['ohp', .45, 'upper', 'bar'], meadows_row: ['bench', .45, 'upper', 'bar'],
    // wrist work (db curl .2): forearms move far less
    bb_wrist_curl: ['bench', .4, 'upper', 'bar'], wrist_curl: ['bench', .17, 'upper', 'per_hand'], reverse_wrist: ['bench', .12, 'upper', 'per_hand'],
    // dumbbell legs and trunk (bulgarian .3, lunges .3, goblet .45, db rdl .3)
    lateral_lunge: ['squat', .22, 'lower', 'per_hand'], curtsy_lunge: ['squat', .25, 'lower', 'per_hand'], front_foot_split: ['squat', .27, 'lower', 'per_hand'],
    db_hip_thrust: ['squat', .45, 'lower', 'single'], db_calf: ['squat', .3, 'lower', 'single'], jefferson_curl: ['deadlift', .2, 'lower', 'single'], side_bend: ['deadlift', .3, 'lower', 'per_hand'],
    // kettlebells (kb press .45, kb deadlift .45, goblet .45): swings, cleans and snatches on the bell's weight and the reps done
    kb_swing: ['deadlift', .32, 'lower', 'single'], kb_two_hand_swing: ['deadlift', .28, 'lower', 'single'], kb_clean: ['ohp', .5, 'upper', 'per_hand'], kb_snatch: ['ohp', .4, 'upper', 'per_hand'],
    // carries and plate-held grip work (15 Dec 2026, owner: "they can be measured fairly"): carries and the pinch are timed (weight × seconds, `timed` table);
    // the wrist roller is the plate on the rope × roll-ups. Entered weight: per hand (farmer), the one bell (suitcase, kettlebell carry), the plates pinched / on the rope.
    farmer: ['deadlift', .4, 'timed', 'per_hand'], suitcase_carry: ['deadlift', .32, 'timed', 'per_hand'], kb_carry: ['deadlift', .35, 'timed', 'single'],
    plate_pinch: ['deadlift', .18, 'timed', 'bar'], wrist_hold: ['bench', .15, 'timed', 'single'], curl_hold: ['bench', .17, 'timed', 'per_hand'],   /* 0.7.11 #18 tendon holds, PROVISIONAL */ wrist_roller: ['bench', .12, 'upper', 'bar'],
    kb_tgu: ['ohp', .35, 'upper', 'per_hand'], kb_windmill: ['ohp', .3, 'upper', 'per_hand'], kb_halo: ['ohp', .2, 'upper', 'single'], kb_goblet_lunge: ['squat', .3, 'lower', 'single'],
    // library 500, batch 1 (adductors, hamstrings, calves) (PROVISIONAL, set against the closest ranked sibling)
    kb_lateral_lunge: ['squat', 0.25, 'lower', 'single'], landmine_lateral_lunge: ['squat', 0.25, 'lower', 'bar'], kb_cossack: ['squat', 0.2, 'lower', 'single'], kb_rdl: ['deadlift', 0.34, 'lower', 'single'], trap_bar_rdl: ['deadlift', 0.8, 'lower', 'bar'], deficit_rdl: ['deadlift', 0.7, 'lower', 'bar'], snatch_grip_rdl: ['deadlift', 0.65, 'lower', 'bar'], b_stance_rdl: ['deadlift', 0.25, 'lower', 'per_hand'], kb_sl_rdl: ['deadlift', 0.22, 'lower', 'per_hand'], landmine_sl_rdl: ['deadlift', 0.25, 'lower', 'bar'], db_stiff_leg: ['deadlift', 0.3, 'lower', 'per_hand'], db_good_morning: ['deadlift', 0.2, 'lower', 'single'], ssb_good_morning: ['deadlift', 0.5, 'lower', 'bar'], db_leg_curl: ['squat', 0.15, 'lower', 'single'], bb_calf: ['squat', 0.7, 'lower', 'bar'], bb_seated_calf: ['squat', 0.35, 'lower', 'bar'], db_seated_calf: ['squat', 0.15, 'lower', 'per_hand'], tiptoe_walk: ['deadlift', 0.3, 'timed', 'per_hand'], db_tibialis: ['squat', 0.08, 'lower', 'single'],
    // library 500, batch 2 (chest, shoulders, quads, glutes, core, back, arms) (PROVISIONAL, set against the closest ranked sibling)
    single_arm_db_bench: ['bench', 0.38, 'upper', 'per_hand'], db_floor_press: ['bench', 0.38, 'upper', 'per_hand'], kb_floor_press: ['bench', 0.33, 'upper', 'per_hand'], pause_bench: ['bench', 0.9, 'upper', 'bar'], wide_bench: ['bench', 0.95, 'upper', 'bar'], decline_db_fly: ['bench', 0.22, 'upper', 'per_hand'], seated_ohp: ['ohp', 0.9, 'upper', 'bar'], btn_press: ['ohp', 0.85, 'upper', 'bar'], kb_bottoms_up: ['ohp', 0.3, 'upper', 'per_hand'], db_z_press: ['ohp', 0.36, 'upper', 'per_hand'], side_lying_lateral: ['ohp', 0.15, 'upper', 'per_hand'], db_rear_delt_row: ['bench', 0.25, 'upper', 'per_hand'], side_lying_rear_raise: ['ohp', 0.12, 'upper', 'per_hand'], db_ext_rot: ['ohp', 0.08, 'upper', 'per_hand'], db_upright_row: ['bench', 0.2, 'upper', 'per_hand'], scaption: ['ohp', 0.2, 'upper', 'per_hand'], landmine_lateral_raise: ['ohp', 0.2, 'upper', 'bar'], heels_goblet: ['squat', 0.4, 'lower', 'single'], landmine_squat: ['squat', 0.4, 'lower', 'bar'], kb_front_squat: ['squat', 0.25, 'lower', 'per_hand'], db_front_squat: ['squat', 0.25, 'lower', 'per_hand'], db_squat: ['squat', 0.27, 'lower', 'per_hand'], bb_lunge: ['squat', 0.45, 'lower', 'bar'], bb_step_up: ['squat', 0.4, 'lower', 'bar'], lateral_step_up: ['squat', 0.25, 'lower', 'per_hand'], bb_bulgarian: ['squat', 0.55, 'lower', 'bar'], b_stance_thrust: ['squat', 0.8, 'lower', 'bar'], bb_glute_bridge: ['squat', 1.15, 'lower', 'bar'], kb_sumo_dl: ['deadlift', 0.45, 'lower', 'single'], db_sumo_dl: ['deadlift', 0.45, 'lower', 'single'], single_arm_kb_swing: ['deadlift', 0.25, 'lower', 'per_hand'], bb_reverse_lunge: ['squat', 0.45, 'lower', 'bar'], deficit_reverse_lunge: ['squat', 0.27, 'lower', 'per_hand'], renegade_row: ['bench', 0.25, 'upper', 'per_hand'], kb_gorilla_row: ['bench', 0.35, 'upper', 'per_hand'], db_bent_row: ['bench', 0.33, 'upper', 'per_hand'], trap_bar_shrug: ['deadlift', 0.9, 'upper', 'bar'], bb_pullover: ['bench', 0.4, 'upper', 'bar'], incline_hammer: ['bench', 0.16, 'upper', 'per_hand'], kb_curl: ['bench', 0.17, 'upper', 'per_hand'], waiter_curl: ['bench', 0.3, 'upper', 'single'], db_drag_curl: ['bench', 0.17, 'upper', 'per_hand'], hammer_preacher: ['bench', 0.16, 'upper', 'per_hand'], single_db_overhead: ['bench', 0.13, 'upper', 'per_hand'], incline_skull: ['bench', 0.37, 'upper', 'bar'], kb_overhead_ext: ['bench', 0.3, 'upper', 'single'], rolling_db_ext: ['bench', 0.2, 'upper', 'per_hand'], close_floor_press: ['bench', 0.8, 'upper', 'bar'], bb_reverse_wrist: ['bench', 0.25, 'upper', 'bar'], db_wrist_rotation: ['bench', 0.08, 'upper', 'per_hand'], trap_bar_carry: ['deadlift', 0.85, 'timed', 'bar'], finger_curl: ['bench', 0.35, 'upper', 'bar'], db_reverse_curl: ['bench', 0.15, 'upper', 'per_hand'],
  },
  // a female curve the open data does not have: the female bench curve × the male ohp / bench ratio at the same level (provisional)
  derived: { 'ohp:f': { from: 'bench', ratioOf: ['ohp', 'bench'], sex: 'm' } },
  // bodyweight: reps needed for each level (Bronze III … Diamond I) at the reference body weight (m 70 kg, f 60 kg) with no added weight. A heavier lifter
  // needs fewer: reps × (ref / bw)^k. share = the part of body weight moved (for added-weight targets, worked out on the reference side only).
  // Design check (brief): a 70 kg man doing 9 strict pull-ups = mid-Silver (Silver II).
  bw: {
    pullup: { m: [1, 2, 4, 6, 8, 11, 13, 15, 17, 19, 22, 25, 28, 31, 35], f: [1, 2, 3, 4, 5, 6, 8, 9, 11, 13, 15, 17, 19, 22, 25], k: 1, share: 1 },
    dips: { m: [2, 4, 7, 10, 13, 16, 19, 22, 25, 28, 32, 36, 40, 45, 50], f: [1, 2, 3, 5, 7, 9, 11, 13, 15, 17, 20, 23, 26, 30, 34], k: 1, share: .95 },
    pushup: { m: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 57, 64, 72, 80, 90], f: [2, 5, 8, 12, 15, 19, 23, 27, 31, 35, 40, 45, 51, 57, 65], k: .5, share: .65 },
    inverted_row: { m: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 34, 38, 42, 46, 50], f: [2, 4, 6, 8, 10, 12, 15, 18, 21, 24, 27, 30, 34, 38, 42], k: .7, share: .6 },
    // added 15 Dec 2026 (owner: every bodyweight exercise has a rank). PROVISIONAL design values written for this app, like the tables above:
    // core (crunch, sit-up, twist), hang_core (hanging leg / knee raise, ab wheel), leg_bw (pistol-type, one leg), hip_bw (glute bridge,
    // kickbacks, ball curls), ham_bw (Nordic curl), back_ext (back extension, prone raises), calf_bw (calf and tibialis raises),
    // drill (steady conditioning drills: mountain climbers, bear crawls, bird dogs, jumps). Women: × .85 (core / drills / hips / calves) or × .8.
    ...(() => { const f = (a, x) => a.map(v => Math.max(1, Math.round(v * x))), t = (m, x, k, share) => ({ m, f: f(m, x), k, share });
      return {
        core: t([10, 15, 20, 25, 30, 36, 42, 48, 55, 62, 70, 80, 90, 100, 115], .85, .3, .3),
        hang_core: t([1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 23, 26, 30, 35], .8, .8, .35),
        leg_bw: t([1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 21, 24, 27, 30], .8, .7, .8),
        hip_bw: t([10, 15, 20, 25, 30, 36, 42, 48, 55, 62, 70, 80, 90, 100, 115], .85, .3, .5),
        ham_bw: t([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20], .8, .8, .6),
        back_ext: t([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 66, 72, 80], .85, .4, .5),
        calf_bw: t([10, 15, 20, 25, 30, 35, 40, 46, 52, 58, 65, 72, 80, 90, 100], .85, .3, .9),
        drill: t([10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 115, 130, 150], .85, .3, .3),
      }; })(),
  },
  // timed holds (dead hang, plank, ...): a SEPARATE rank on time. Seconds needed for each level (Bronze III … Diamond I) at the reference body weight with no
  // extra weight; a heavier lifter needs less (× (ref / bw)^k). A belt / plate adds kg: share = the part of body weight that is held, ep = how fast
  // time falls as the load rises (a bigger ep = a flatter curve; the same Epley-style conversion the rep tables use, with time in seconds). PROVISIONAL
  // design values written for this app (no published percentile table exists for these holds); replace a row when real data does.
  holdBw: (() => { const f = (a, x) => a.map(v => Math.max(1, Math.round(v * x)));
    const T = { deadhang: [8, 15, 20, 30, 40, 50, 60, 75, 90, 105, 120, 150, 180, 210, 240], flexhang: [3, 5, 8, 12, 16, 20, 25, 30, 36, 42, 50, 60, 70, 80, 90],
      plank: [15, 25, 35, 45, 60, 75, 90, 110, 130, 160, 200, 250, 300, 420, 600], sideplank: [10, 15, 20, 30, 40, 50, 60, 75, 90, 105, 120, 150, 180, 210, 240],
      hollow: [10, 15, 20, 30, 40, 50, 60, 75, 90, 105, 120, 150, 180, 210, 240], lsit: [3, 5, 8, 12, 16, 20, 25, 30, 40, 50, 60, 75, 90, 105, 120],
      wallsit: [20, 30, 45, 60, 75, 90, 110, 130, 150, 180, 210, 240, 300, 360, 420] };
    const P = { deadhang: [.8, .7, 1, 60], flexhang: [.6, 1, 1, 30], plank: [.9, .3, .6, 60], sideplank: [.9, .3, .5, 60], hollow: [.9, .4, .6, 60], lsit: [.8, .8, .8, 45], wallsit: [.9, .2, .5, 60] };
    return Object.fromEntries(Object.keys(T).map(k => [k, { m: T[k], f: f(T[k], P[k][0]), k: P[k][1], share: P[k][2], ep: P[k][3], hold: true }])); })(),
  // hold id → [table, time multiplier] (more time needed when the variation is easier)
  holdVar: { dead_hang: ['deadhang', 1], active_hang: ['deadhang', .7], towel_hang: ['deadhang', .55], flexed_arm_hang: ['flexhang', 1], plank: ['plank', 1], reverse_plank: ['plank', .8],
    side_plank: ['sideplank', 1], hollow_hold: ['hollow', 1], lsit: ['lsit', 1], tuck_lsit: ['lsit', 1.8], wall_sit: ['wallsit', 1],
    // added 15 Dec 2026: the remaining bodyweight holds (PROVISIONAL multipliers against the nearest table)
    superman: ['hollow', 1.2], bear_hold: ['plank', .8], glute_bridge_hold: ['wallsit', 1], copenhagen: ['sideplank', .6],
    // 0.7.11 #18: tendon holds (PROVISIONAL multipliers against the nearest table)
    calf_hold: ['wallsit', 1], ham_bridge_hold: ['wallsit', 1.1],
    // library 500, batch 1 (adductors, hamstrings, calves) (PROVISIONAL)
    adductor_squeeze: ['wallsit', 1], short_copenhagen: ['sideplank', 0.85] },
  // bodyweight variations: [base table, reps multiplier] (more reps needed when easier)
  bwVar: { pullup: ['pullup', 1], chinup: ['pullup', 1.1], wide_pullup: ['pullup', .85], neutral_pullup: ['pullup', 1.05], dips: ['dips', 1], dip_bar_triceps: ['dips', 1],
    pushup: ['pushup', 1], decline_pushup: ['pushup', .85], diamond_pushup: ['pushup', .8], close_pushup: ['pushup', .85], deficit_pushup: ['pushup', .9], incline_pushup: ['pushup', 1.4],
    inverted_row: ['inverted_row', 1],
    // added 15 Dec 2026 (PROVISIONAL): push / dip variations against the push-up and dip tables; everything else against the new tables above
    archer_pushup: ['pushup', .4], pike_pushup: ['pushup', .55], handstand_pushup: ['dips', .5], bench_dips: ['dips', 1.4], bodyweight_tri_ext: ['pushup', .5], svend_press: ['drill', .5],
    crunch: ['core', 1], decline_situp: ['core', .7], reverse_crunch: ['core', .9], v_up: ['core', .6], russian_twist: ['core', 1.3], bicycle_crunch: ['core', 1.3],
    leg_raise: ['hang_core', 1], toes_to_bar: ['hang_core', .9], knee_raise: ['hang_core', 1.6], hanging_knee_raise: ['hang_core', 1.5], dragon_flag: ['hang_core', .5],
    ab_wheel: ['hang_core', 1], ab_wheel_standing: ['hang_core', .3],
    pistol_squat: ['leg_bw', 1], sissy_squat: ['leg_bw', 1.5], cossack: ['leg_bw', 1.3], step_down: ['leg_bw', 1.5],
    glute_bridge: ['hip_bw', 1], frog_pump: ['hip_bw', 1.2], single_leg_hip_thrust: ['hip_bw', .6], donkey_kick: ['hip_bw', 1], fire_hydrant: ['hip_bw', 1],
    swiss_ball_curl: ['hip_bw', .6], slider_curl: ['hip_bw', .5], nordic: ['ham_bw', 1], reverse_nordic: ['ham_bw', 1.5],
    bench_back_ext: ['back_ext', 1], prone_y_raise: ['back_ext', .8],
    bw_calf: ['calf_bw', 1], heel_drop: ['calf_bw', .8], single_leg_calf: ['calf_bw', .6], tibialis: ['calf_bw', 1], calf_jump: ['calf_bw', 1.2],
    mountain_climber: ['drill', 1.5], bear_crawl: ['drill', 1], bird_dog: ['drill', 1], dead_bug: ['drill', 1], plank_shoulder_tap: ['drill', 1.2], jump_squat: ['drill', .8], box_jump: ['drill', .6],
    // library 500, batch 1 (adductors, hamstrings, calves) (PROVISIONAL)
    side_lying_adduction: ['hip_bw', 1], copenhagen_adduction: ['hip_bw', 0.4], slider_lateral_lunge: ['leg_bw', 2], razor_curl: ['ham_bw', 1.3], sl_ball_curl: ['hip_bw', 0.35], ham_walkout: ['hip_bw', 0.5], sl_ham_bridge: ['hip_bw', 0.55], bent_knee_calf: ['calf_bw', 1.1],
    // library 500, batch 2 (chest, shoulders, quads, glutes, core, back, arms) (PROVISIONAL)
    plyo_pushup: ['pushup', 0.5], knee_pushup: ['pushup', 1.6], bw_squat: ['leg_bw', 3], bw_lunge: ['leg_bw', 2.5], jump_lunge: ['drill', 0.8], side_lying_abduction: ['hip_bw', 1], side_plank_leg_raise: ['hip_bw', 0.5], hanging_oblique_raise: ['hang_core', 1.4], lying_leg_raise: ['core', 0.8], flutter_kick: ['drill', 1.2], ball_crunch: ['core', 1], heel_touch: ['core', 1.3], ball_rollout: ['hang_core', 1.6], seated_knee_tuck: ['core', 1.1], spiderman_plank: ['drill', 1], scap_pullup: ['pullup', 3], prone_t_raise: ['back_ext', 1], ball_back_ext: ['back_ext', 1.2] },
  refBw: { m: 70, f: 60 },
  // seasons: two a year, UTC (Jan 1 and Jul 1, 00:00 UTC). A benchmark-only drop at a new season is limited to `protect` levels for an established lifter.
  season: { protect: 2 },
  // ids that look rankable but are not (reason): ballistic / timed / unclear load protocols, and the user's own assisted variants
  // (15 Dec 2026: swings, cleans, snatches, landmine work, wrist curls, carries, the wrist roller and the plate pinch now have load rows above.)
  prOnly: {},
};

// ---------- Benchmarks 0.5.0: the recalibration the owner approved on 7 Dec 2026 (live from season 2027-H1, 1 Jan 2027 00:00 UTC) ----------
// 1. Who you are compared with: REGULAR LIFTERS, taken as the stronger half of the GymStreak app users (a design choice: the app data also holds
//    beginners and people who stopped after a few weeks). The owner's ladder in regular-lifter terms, turned into the source's percentile
//    (app = 50 + regular / 2): Bronze = the beginners' half · Silver = regular lifters up to the top 25% · Gold = top 25-15% · Platinum = top
//    15-7.5% · Diamond = top 7.5-1% · Titan = the top 1% (a new 16th level). `ladder` = where each level starts (0-100, the source's percentile).
// 2. Every provisional row tightened: factors × 1.05, × 1.12 for the rows that were too easy (curls, raises, triceps, rows, Romanian deadlifts,
//    dumbbell presses); body-weight reps and hold times × 1.1; Titan reps / seconds = Diamond I × 1.2. The four sourced anchors change only
//    through the ladder. 3. Re-rank: an exercise ranked last season waits for a set this season; only this season's sets count.
const RANK05 = (() => {
  const D = JSON.parse(JSON.stringify(RANK04));
  const TIGHT = ['bb_curl', 'ez_curl', 'ez_preacher', 'reverse_curl', 'drag_curl', 'db_curl', 'hammer_curl', 'incline_curl', 'concentration', 'spider_curl', 'zottman',
    'lateral_db', 'seated_lateral', 'front_raise', 'reverse_fly', 'upright_row', 'skullcrusher', 'db_skullcrusher', 'ez_overhead', 'db_overhead', 'kickback', 'tate_press', 'jm_press',
    'bb_row', 'pendlay_row', 'underhand_bb_row', 'tbar_row', 'seal_row', 'db_row', 'chest_supported_row', 'kroc_row', 'helms_row', 'kb_row',
    'rdl', 'db_rdl', 'single_leg_rdl', 'good_morning', 'db_bench', 'incline_db', 'decline_db',
    // rows added 15 Dec 2026 in the same families (curls, raises, rows, Romanian-type hinges, dumbbell presses)
    'preacher_db', 'seated_db_curl', 'alt_db_curl', 'cross_body_hammer', 'lean_lateral', 'bent_over_lateral', 'y_raise', 'cuban_press', 'lu_raise',
    'plate_front_raise', 'bb_front_raise', 'meadows_row', 'stiff_leg', 'dumbbell_squeeze_press', 'wrist_roller',
    // library 500, batch 2 (chest, shoulders, quads, glutes, core, back, arms) (Romanian-type hinges)
    'single_arm_db_bench', 'db_floor_press', 'side_lying_lateral', 'db_rear_delt_row', 'side_lying_rear_raise', 'db_upright_row', 'scaption', 'renegade_row', 'kb_gorilla_row', 'db_bent_row', 'incline_hammer', 'db_drag_curl', 'hammer_preacher', 'single_db_overhead', 'incline_skull', 'kb_overhead_ext', 'rolling_db_ext', 'db_reverse_curl',
    // library 500, batch 1 (adductors, hamstrings, calves) (Romanian-type hinges)
    'kb_rdl', 'trap_bar_rdl', 'deficit_rdl', 'snatch_grip_rdl', 'b_stance_rdl', 'kb_sl_rdl', 'landmine_sl_rdl', 'db_stiff_leg', 'db_good_morning', 'ssb_good_morning'];
  Object.entries(D.load).forEach(([id, l]) => { if(l[4] !== 'sourced') l[1] = Math.round(l[1] * (TIGHT.includes(id) ? 1.12 : 1.05) * 1000) / 1000; });
  const more = a => { const b = a.map(v => Math.ceil(v * 1.1)); return [...b, Math.ceil(b[14] * 1.2)]; };
  [D.bw, D.holdBw].forEach(T => Object.values(T).forEach(t => { t.m = more(t.m); t.f = more(t.f); }));
  // 4. (owner 8 Dec 2026) Body weight matters less on every ranked load exercise: bwSoft.k = 0.5 around refBw (see RankV4Core loadTarget).
  return Object.assign(D, { version: '0.5.0', reviewed: '2026-12-08', bwSoft: { k: .5 }, from: '2027-H1', top: 15, rerank: true, tightened: TIGHT,
    ladder: [0, 20, 35, 50, 62.5, 75, 87.5, 89.17, 90.83, 92.5, 93.75, 95, 96.25, 97.33, 98.42, 99.5] });
})();
// the versions in order; the one in force is the last whose `from` season has started (a version never changes inside a season)
const RANK_VERSIONS = [RANK04, RANK05];
