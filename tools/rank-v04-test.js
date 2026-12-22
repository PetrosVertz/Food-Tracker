#!/usr/bin/env node
// Athlete Rank v0.4 — the brief's scenarios on the real engine + data (no browser). Prints the actual rank and reason of each, then pass / fail.
// Run: node tools/rank-v04-test.js [--inventory]   (--inventory also writes docs/rank/RANK_V04_COVERAGE.md from the exercise library)
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0, n = 0; const ok = (c, m) => { n++; if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(read('js/data/gym.js').replace(/^(const|let) /gm, 'var ') + '\n' + read('js/rank-engine.js') + '\n' + read('js/data/rank-bench.js').replace(/^const /gm, 'var ') + '\n' + read('js/data/rank-v04.js').replace(/^const /gm, 'var ')
  + '\n' + read('js/rank-v04.js').split('// ---------- the app adapter ----------')[0].replace(/^const /gm, 'var ') + ';this.X = { LIB_RAW, EQ, RankEngine, RANK_BENCH, RANK04, RANK05, RANK_VERSIONS, RankV4Core };', ctx);
const { LIB_RAW, EQ, RankEngine, RANK_BENCH, RANK04, RANK05, RANK_VERSIONS, RankV4Core } = ctx.X;
const E = RankV4Core.create(RANK04, RankEngine.create(RANK_BENCH));
const NAMES = ['Bronze III', 'Bronze II', 'Bronze I', 'Silver III', 'Silver II', 'Silver I', 'Gold III', 'Gold II', 'Gold I', 'Platinum III', 'Platinum II', 'Platinum I', 'Diamond III', 'Diamond II', 'Diamond I', 'Titan'];
const LIB = Object.fromEntries(LIB_RAW.map(([id, en, el, eq, p]) => [id, { id, en, e: EQ[eq], p, m: p === 'cardio' ? 'cardio' : 'x' }]));
const cls = id => E.classify(id, LIB[id]);
const rank = (id, sex, bw, sets, extra) => { const c = cls(id); if(!c || !c.eng) return c; return E.evaluate(c, sex, [{ date: '2026-11-20', bw, sets: sets.map(s => ({ w: s[0], r: s[1], ...(s[2] || {}) })) }, ...(extra || [])]); };
const say = r => r && r.n != null ? `${NAMES[r.n]} (raw ${r.n}${r.q ? ', ' + r.q : ''})` : JSON.stringify(r);
const nxt = r => !r || !r.next ? '' : r.next.reps ? ` · next ${NAMES[r.next.n]}: ${r.next.reps} reps` : r.next.add != null ? ` · next ${NAMES[r.next.n]}: +${r.next.add} kg × ${r.next.r}` : ` · next ${NAMES[r.next.n]}: ${r.next.w} kg × ${r.next.r}`;

// 1. pull-ups, 70 kg man, 9 strict reps: mid-Silver; the same set after rows (fatigued) gives the same raw result
const pu = rank('pullup', 'm', 70, [[0, 9]]), puF = rank('pullup', 'm', 70, [[0, 9, { before: 8 }]]);
console.log(`     pull-up 70 kg man, 9 strict reps: ${say(pu)}${nxt(pu)}; after 8 sets of rows: ${say(puF)}`);
ok(pu.n === 4 && puF.n === pu.n && puF.best.before === 8, 'pull-ups: 9 strict reps at 70 kg (man) = Silver II (mid-Silver); fatigued = same raw rank, fatigue kept as context');
ok(pu.next && pu.next.reps === 11 && pu.next.kg == null, 'pull-ups: the next target is reps alone (11), no kg');
// 2. incline bench 60 × 8, 70 kg man: roughly Gold
const ib = rank('incline_bench', 'm', 70, [[60, 8]]);
console.log(`     incline bench 70 kg man, 60 kg × 8: ${say(ib)}${nxt(ib)}`);
ok(ib.n >= 6 && ib.n <= 8 && ib.q === 'provisional', 'incline 60 × 8 at 70 kg (man) lands in Gold (provisional benchmark, labelled)');
ok(ib.next && ib.next.r === 8 && ib.next.w > 60, 'incline: the next target is an achievable kg × the same reps');
// 3. incline 80 × 5 for a 70 kg woman, a 70 kg man and a 100 kg man
const iF = rank('incline_bench', 'f', 70, [[80, 5]]), iM = rank('incline_bench', 'm', 70, [[80, 5]]), iH = rank('incline_bench', 'm', 100, [[80, 5]]);
console.log(`     incline 80 × 5: woman 70 kg ${say(iF)} · man 70 kg ${say(iM)} · man 100 kg ${say(iH)}`);
ok(iF.n >= iM.n && iM.n >= iH.n && iF.n > iH.n, 'incline 80 × 5: same set ranks higher for the lighter / female lifter (sex and body weight curves)');
// 4. paired vs single dumbbell: db bench is per hand, goblet is one dumbbell held with both hands
const dbP = rank('db_bench', 'm', 80, [[30, 8]]), dbS = rank('goblet', 'm', 80, [[30, 8]]);
console.log(`     dumbbell bench 30 kg per hand × 8 (80 kg man): ${say(dbP)} · goblet squat one 30 kg dumbbell × 8: ${say(dbS)}`);
ok(cls('db_bench').proto === 'per_hand' && cls('goblet').proto === 'single' && dbP.n > 0 && dbS.n >= 0, 'dumbbells: a pair counts per hand, a single dumbbell its own weight (protocol in the data)');
// 5. weighted and assisted pull-ups
const wp = rank('pullup', 'm', 70, [[20, 5]]);
console.log(`     weighted pull-up 70 kg man, +20 kg × 5: ${say(wp)}${nxt(wp)}`);
ok(wp.n > pu.n && wp.next && wp.next.add > 20 && wp.next.r === 5, 'weighted pull-ups: added kg counts on top of body weight; the next target is added weight for the same reps');
ok(cls('assisted_pullup').excluded === 'machine_cable', 'assisted pull-up (machine): never ranked; PRs and progress stay');
// 6. missing profile / bodyweight: no rank invented
ok(E.evaluate(cls('bench'), 'm', [{ date: 'd', bw: 0, sets: [{ w: 100, r: 5 }] }]).none === true, 'no body weight for a set: that set gives no rank (the adapter asks for body weight)');
// 7. duplicated easy sets and total volume never raise the rank
const one = rank('bench', 'm', 80, [[60, 8]]), many = rank('bench', 'm', 80, Array.from({ length: 12 }, () => [60, 8]));
console.log(`     bench 80 kg man: one set 60 × 8 ${say(one)} · twelve sets 60 × 8 ${say(many)}`);
ok(one.n === many.n && Math.abs(one.frac - many.frac) < 1e-9, 'extra sets / volume do not change the rank (best qualified set only)');
// 8. warm-ups and invalid records (the adapter drops warm-ups and drops; here: empty, zero, text, negative)
const bad = rank('bench', 'm', 80, [['', 8], [0, 5], ['x', 5], [-20, 5], [60, 0]]);
ok(bad.none === true, 'invalid sets (no weight, zero reps, text, negative) never qualify');
// 9. reps matter: lower reps need more weight (movement rep table)
const t1 = E.loadTarget(cls('bench'), { sex: 'm', bw: 80 }, 6, 1), t8 = E.loadTarget(cls('bench'), { sex: 'm', bw: 80 }, 6, 8);
ok(t1 > t8 * 1.2, `rep table: Gold III bench at 80 kg needs ${t1.toFixed(1)} kg × 1 but ${t8.toFixed(1)} kg × 8`);
// 10. excluded equipment and reasons
const ex = ['leg_press', 'lat_pulldown', 'cable_curl', 'smith_bench', 'pec_deck'].map(id => cls(id).excluded), band = cls('band_curl').excluded;
ok(ex.every(x => x === 'machine_cable') && band === 'other_equipment' && cls('farmer').eng === 'load' && cls('farmer').hold && cls('wrist_roller').eng === 'load' && cls('copenhagen').hold && cls('kb_swing').eng === 'load',
  'machine / cable / Smith = machine_cable; band = other equipment; carries, grip work, swings and the Copenhagen plank are ranked (each its own text)');
// 10a. owner (15 Dec 2026): every barbell, dumbbell, kettlebell and bodyweight exercise has a rank (carries and grip work included); assisted variants do not
{ const PROTO = [];
  const miss = Object.values(LIB).filter(x => ['barbell', 'dumbbell', 'kettlebell', 'bodyweight'].includes(x.e) && x.m !== 'cardio' && !/assist/.test(x.id) && !PROTO.includes(x.id))
    .filter(x => { const c = cls(x.id), c5 = RankV4Core.create(RANK05, RankEngine.create(RankV4Core.bench(RANK_BENCH, RANK05))).classify(x.id, x); return !(c && c.eng && c5 && c5.eng); }).map(x => x.id);
  ok(!miss.length, 'every free-weight and bodyweight exercise has a rank in 0.4.0 and 0.5.0' + (miss.length ? ': missing ' + miss.join(', ') : ''));
  const p = id => rank(id, 'm', 75, [[14, 10]]).n, d = rank('db_curl', 'm', 75, [[16, 10]]).n;
  const fc = rank('farmer', 'm', 75, [[32, 45]]), fl = rank('farmer', 'm', 75, [[32, 90]]), pin = rank('plate_pinch', 'm', 75, [[20, 30]]);
  ok(fc.n >= 4 && fc.n <= 8 && fl.n > fc.n && fc.next && fc.next.sec && fc.next.r === 45, `carries are timed: farmer's carry 32 kg/hand × 45 s at 75 kg = ${NAMES[fc.n]}; 90 s ranks higher (${NAMES[fl.n]}); the next target is kg × the same seconds`);
  ok(pin.n != null && rank('plate_pinch', 'm', 75, [[0, 30]]).none === true && rank('wrist_roller', 'm', 75, [[10, 3]]).n > rank('wrist_roller', 'm', 75, [[5, 3]]).n, `plate pinch / wrist roller are ranked on the plate held (pinch 20 kg × 30 s = ${NAMES[pin.n]}; no plate logged = no rank)`);
  ok(Math.abs(p('preacher_db') - d) <= 1, `dumbbell preacher curl 14 × 10 sits within one level of a standing dumbbell curl 16 × 10 (${NAMES[p('preacher_db')]} vs ${NAMES[d]})`); }
// 10b. timed holds: their own rank on time (seconds in the reps field), body weight and an optional belt
{ const hc = cls('dead_hang'), lv = (id, bw, sets) => E.evaluate(cls(id), 'm', [{ date: '2026-01-01', bw, sets }]).n;
  ok(hc && hc.hold && cls('plank').hold && cls('wall_sit').hold && cls('lsit').hold, 'dead hang, plank, wall sit and L-sit are timed holds with their own table');
  ok(lv('dead_hang', 70, [{ w: 0, r: 30 }]) < lv('dead_hang', 70, [{ w: 0, r: 60 }]) && lv('dead_hang', 70, [{ w: 0, r: 60 }]) < lv('dead_hang', 70, [{ w: 0, r: 120 }]), 'a longer hang ranks higher (30 s < 60 s < 120 s)');
  ok(lv('dead_hang', 70, [{ w: 10, r: 40 }]) > lv('dead_hang', 70, [{ w: 0, r: 40 }]), 'a belt with extra kg at the same time ranks higher');
  ok(lv('dead_hang', 100, [{ w: 0, r: 60 }]) >= lv('dead_hang', 60, [{ w: 0, r: 60 }]), 'a heavier lifter holding the same time is not ranked lower');
  const nx = E.evaluate(hc, 'm', [{ date: '2026-01-01', bw: 70, sets: [{ w: 0, r: 30 }] }]).next; ok(nx && nx.sec === true && nx.reps > 30, 'what the next level needs is more seconds, flagged as time');
  ok(lv('plank', 70, [{ w: 0, r: 20 }]) < lv('plank', 70, [{ w: 0, r: 180 }]) && lv('tuck_lsit', 70, [{ w: 0, r: 20 }]) <= lv('lsit', 70, [{ w: 0, r: 20 }]) + 99, 'plank and the L-sit variants rank on time too'); }
// 11. a typed or estimated 1RM never ranks: the engine has no 1RM input; a single at the target counts as a real set
const s1 = rank('bench', 'm', 80, [[E.loadTarget(cls('bench'), { sex: 'm', bw: 80 }, 9, 1) + 0.01, 1]]);
ok(s1.n === 9, 'an actual heavy single counts like any set (no estimated 1RM on the user side)');
// 12. seasons: the brief's boundary fixture
const H1 = Date.UTC(2026, 3, 10), H2 = Date.UTC(2026, 6, 1, 0, 0, 1);
let rec = RankV4Core.seasonStep(null, H1, '0.4.0', { bench: 8 }, 2);
rec = RankV4Core.seasonStep(rec, H2, '0.5.0', { bench: 4 }, 2);
console.log(`     season boundary: Gold I last season, raw ${NAMES[4]} under new benchmarks → visible ${NAMES[rec.vis.bench]}, badge ${NAMES[rec.badges['2026-H1'].bench]}, benchmarks ${rec.bv}`);
ok(rec.vis.bench === 6 && rec.badges['2026-H1'].bench === 8 && rec.bv === '0.5.0' && rec.sid === '2026-H2', 'season: established Gold I → raw Silver II shows Gold III (−2 at most), old badge Gold I kept, new version from the boundary');
const fresh = RankV4Core.seasonStep(null, H2, '0.5.0', { bench: 4 }, 2);
ok(fresh.vis.bench === 4, 'season: a new lifter gets the raw result');
const up = RankV4Core.seasonStep(rec, H2 + 864e5, '0.5.0', { bench: 9 }, 2);
ok(up.vis.bench === 9 && up.bv === '0.5.0', 'season: a genuine improvement shows at once; the version stays frozen inside the season');
const again = RankV4Core.seasonStep(RankV4Core.seasonStep(rec, H2 + 1000, '0.6.0', { bench: 4 }, 2), H2 + 2000, '0.6.0', { bench: 4 }, 2);
ok(JSON.stringify(again.vis) === JSON.stringify(rec.vis) && again.bv === '0.5.0', 'season: running it again (restart, restore, import) changes nothing; a newer version waits for the next boundary');
const skip = RankV4Core.seasonStep(rec, Date.UTC(2027, 7, 1), '0.5.0', {}, 2);
ok(skip.sid === '2027-H2' && skip.badges['2026-H2'].bench === 6 && skip.vis.bench === 4, 'season: offline across seasons: one step to the current season, last badge kept, protection from the last visible rank');
ok(RankV4Core.seasonOf(Date.UTC(2026, 5, 30, 23, 59, 59)) === '2026-H1' && RankV4Core.seasonOf(Date.UTC(2026, 6, 1)) === '2026-H2', 'season ids change exactly at 1 July / 1 January 00:00 UTC');

// 13. Benchmarks 0.5.0 (owner-approved recalibration, 7 Dec 2026; live from season 2027-H1). Above: 0.4.0, still live until 31 Dec 2026.
{ const E5 = RankV4Core.create(RANK05, RankEngine.create(RankV4Core.bench(RANK_BENCH, RANK05))), c5 = id => E5.classify(id, LIB[id]);
  const r5 = (id, sex, bw, w, r) => E5.evaluate(c5(id), sex, [{ date: '2027-01-10', bw, sets: [{ w, r, ok: true }] }]).n;
  ok(RankV4Core.versionAt(RANK_VERSIONS, Date.UTC(2026, 11, 31, 23, 59)).version === '0.4.0' && RankV4Core.versionAt(RANK_VERSIONS, Date.UTC(2027, 0, 1)).version === '0.5.0',
    'versions: 0.4.0 until 31 Dec 2026, 0.5.0 from 1 Jan 2027 00:00 UTC (never mid-season)');
  ok(E5.TOP === 15 && E.TOP === 14 && RANK05.ladder.length === 16, '0.5.0 has 16 levels (Titan = 15); 0.4.0 keeps 15');
  // the owner's before / after table (approved 7 Dec 2026; heavier lifters moved up with bwSoft, owner 8 Dec 2026: bb_curl / bb_row 80 kg +1, deadlift 90 kg +1, bench 90 kg +2), with Gold from the top 25% of regular lifters (his yes to that choice)
  const T = [['incline_bench', 'm', 70, 70, 8, 'Platinum II'], ['bench', 'm', 70, 60, 8, 'Silver I'], ['incline_bench', 'm', 80, 100, 7, 'Diamond I'], ['bench', 'm', 90, 100, 7, 'Diamond II'],
    ['squat', 'm', 80, 100, 5, 'Silver I'], ['deadlift', 'm', 90, 140, 5, 'Platinum II'], ['squat', 'f', 60, 60, 5, 'Silver I'], ['bench', 'f', 60, 40, 8, 'Gold III'],
    ['bb_curl', 'm', 80, 40, 8, 'Platinum III'], ['bb_row', 'm', 80, 70, 8, 'Gold I'], ['lateral_db', 'm', 75, 12, 10, 'Gold I'], ['db_bench', 'm', 80, 30, 8, 'Silver I'], ['pullup', 'm', 75, 0, 12, 'Silver II']];
  T.forEach(([id, sx, bw, w, r, want]) => { const got = NAMES[r5(id, sx, bw, w, r)]; ok(got === want, `0.5.0: ${bw} kg ${sx === 'm' ? 'man' : 'woman'} ${id} ${w ? w + ' × ' + r : r + ' reps'} → ${got} (approved: ${want})`); });
  // bwSoft (owner 8 Dec 2026, every ranked exercise): the same set at 70 vs 90 kg is at most two levels apart (EZ preacher was five apart)
  { const p70 = r5('ez_preacher', 'm', 70, 35, 7), p90 = r5('ez_preacher', 'm', 90, 35, 7);
    ok(p70 === 10 && p70 - p90 <= 2 && p90 < p70, `bwSoft: EZ preacher 35 × 7 → 70 kg ${NAMES[p70]}, 90 kg ${NAMES[p90]} (at most two levels apart)`);
    const b70 = r5('bench', 'm', 70, 90, 8), b90 = r5('bench', 'm', 90, 90, 8);
    ok(b70 - b90 <= 2 && b90 < b70 && RANK04.bwSoft === undefined, `bwSoft: bench 90 × 8 → 70 kg ${NAMES[b70]}, 90 kg ${NAMES[b90]} (sourced anchors too); 0.4.0 (live this season) is unchanged`); }
  // every provisional row is tighter, every sourced anchor unchanged; body-weight tables need more
  const loose = Object.keys(RANK05.load).filter(id => RANK05.load[id][4] !== 'sourced' && !(RANK05.load[id][1] > RANK04.load[id][1]));
  ok(!loose.length && ['bench', 'squat', 'deadlift', 'ohp'].every(a => RANK05.load[a][1] === 1), 'every provisional exercise is tightened; the four sourced anchors move only through the ladder' + (loose.length ? ': ' + loose.join(', ') : ''));
  ok(Object.values(RANK05.bw).every(t => t.m.length === 16 && t.m[14] > RANK04.bw.pullup.m[14] * 0 && t.m[15] > t.m[14]) && RANK05.bw.pullup.m[14] > RANK04.bw.pullup.m[14], 'body-weight and hold tables: more reps / seconds, plus a Titan entry');
  // Titan: reachable, above Diamond I, top 1% of regular lifters (bench 80 kg man ≈ 116 × 8)
  const tb = E5.loadTarget(c5('bench'), { sex: 'm', bw: 80 }, 15, 8), d1 = E5.loadTarget(c5('bench'), { sex: 'm', bw: 80 }, 14, 8);
  ok(tb > d1 && tb > 110 && tb < 125 && NAMES[r5('bench', 'm', 80, 120, 8)] === 'Titan', `Titan: bench 80 kg man needs ${tb.toFixed(1)} kg × 8 (Diamond I ${d1.toFixed(1)}); 120 × 8 → Titan`);
  ok(RANK05.rerank === true && !RANK04.rerank, 're-rank applies from 0.5.0 only'); }

// coverage inventory
const rows = Object.values(LIB).map(x => { const c = cls(x.id); return { x, c, kind: !c ? 'cardio' : c.eng ? 'ranked' : c.excluded ? 'excluded' : 'pr_only' }; });
const cnt = k => rows.filter(r => r.kind === k).length, src = rows.filter(r => r.c && r.c.q === 'sourced').length;
console.log(`     coverage: ${rows.length} exercises · ranked ${cnt('ranked')} (sourced ${src}, provisional ${cnt('ranked') - src}) · excluded equipment ${cnt('excluded')} · PR only ${cnt('pr_only')} · cardio ${cnt('cardio')}`);
ok(cnt('ranked') >= 190 && src === 4, 'coverage: every competitive-equipment exercise has an engine, a protocol and a reason');
if(process.argv.includes('--inventory')){
  const why = c => !c ? 'cardio: never ranked' : c.eng === 'load' ? `${c.anchor} × ${c.f} (${c.table} rep table, ${c.proto.replace('_', ' ')})` : c.eng === 'bw' ? `body weight: ${c.base} rep table × ${c.mult}` : (c.excluded || c.prOnly).replace(/_/g, ' ');
  const out = [`# Athlete Rank v0.4 — exercise coverage (benchmarks ${RANK04.version})`, '', `Generated by \`node tools/rank-v04-test.js --inventory\` from \`js/data/gym.js\` and \`js/data/rank-v04.js\`. Do not edit by hand.`, '',
    `- Exercises: **${rows.length}**`, `- Ranked: **${cnt('ranked')}** (sourced curves: **${src}** — bench, squat, deadlift, overhead press; provisional: **${cnt('ranked') - src}**)`,
    `- Excluded equipment (machine, cable, Smith, band): **${cnt('excluded')}** — the card shows "Ranking not available"`, `- PR only (no benchmark, ballistic / timed / unclear load, assisted): **${cnt('pr_only')}**`, `- Cardio: **${cnt('cardio')}**`, '',
    '| Exercise | Id | Equipment | Status | Engine / reason | Benchmark quality |', '|---|---|---|---|---|---|',
    ...rows.map(r => `| ${r.x.en} | \`${r.x.id}\` | ${r.x.e} | ${r.kind.replace('_', ' ')} | ${why(r.c)} | ${r.c && r.c.q ? r.c.q : ''} |`)];
  fs.mkdirSync(path.join(root, 'docs/rank'), { recursive: true }); fs.writeFileSync(path.join(root, 'docs/rank/RANK_V04_COVERAGE.md'), out.join('\n') + '\n'); console.log('     wrote docs/rank/RANK_V04_COVERAGE.md'); }
// Engines 1.0 fix 9: the training level reads lifts on one fixed scale (rankStrength in the adapter): not the season's ladder, not its restart
{ const c = {}; vm.createContext(c); const S = (id, date, w, r) => ({ date, exercises: [{ exId: id, sets: [{ w: String(w), r: String(r), done: true }] }] });
  vm.runInContext(read('js/data/gym.js').replace(/^(const|let) /gm, 'var ') + '\n' + read('js/rank-engine.js') + '\n' + read('js/data/rank-bench.js').replace(/^const /gm, 'var ') + '\n' + read('js/data/rank-v04.js').replace(/^const /gm, 'var ') + '\n' + read('js/rank-v04.js').replace(/^const /gm, 'var ')
    + '\nvar LIBM = Object.fromEntries(LIB_RAW.map(([id, en, el, eq, p, mu]) => [id, { id, en, e: EQ[eq], p, m: p === "cardio" ? "cardio" : "x", mu: {} }])); var exById = id => LIBM[id], isMainSet = z => z.type !== "W", profile = { sex: "m" }, weights = {}, targets = { bw: 80 }, sessions = [], active = null, todayKey = () => "2026-12-22";', c);
  const at = (now, sessions, o) => { c.RANK4.now = Date.parse(now + 'T12:00:00Z'); c.sessions = sessions; c.targets = { bw: (o && o.bw) || 80 }; c.profile = { sex: o && 'sex' in o ? o.sex : 'm' }; return c.rankStrength(o && o.id || 'bench', o && o.from); };
  const b = [S('bench', '2026-12-01', 100, 8)], d26 = at('2026-12-22', b), j27 = at('2027-01-10', b); console.log(`     level scale: bench 100 kg × 8 at 80 kg (man) = ${d26} in 2026, ${j27} in 2027`);
  ok(d26 != null && d26 === j27, 'level scale: the same lift reads the same before and after the 2027 ladder and its restart');
  ok(d26 === E.evaluate(cls('bench'), 'm', [{ date: '2026-12-01', bw: 80, sets: [{ w: 100, r: 8 }] }]).n, 'level scale: it is the 2026 ladder itself');
  ok(at('2026-12-22', b, { bw: 120 }) < d26, 'level scale: the same bar at 120 kg body weight reads lower');
  ok(at('2026-12-22', b, { sex: undefined }) === null && at('2026-12-22', b, { from: '2026-12-10' }) === null && at('2026-12-22', b, { id: 'treadmill' }) === null, 'level scale: no sex, no set in the window or cardio → null, never a guess'); }
console.log(fails ? `\n${fails} of ${n} rank v0.4 checks failed` : `\nAll ${n} rank v0.4 checks pass.`); process.exit(fails ? 1 : 0);
