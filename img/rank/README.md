# Rank plates

15 ranks, low to high: Bronze III, II, I → Silver → Gold → Platinum → Diamond, then Titan.
III = 5 kg plate, II = 10 kg, I = 25 kg, then rank up to the next metal.

Plates 2.0 (owner decisions, 20 Dec 2026), built on Petros's own plates (Rank-Plates.html): his shapes, lettering and colours, new materials.

- `large/`: full detail, from 36 px up. `small/`: still and clean (metal, rim, groove, hub; Diamond keeps its crystal), under 36 px.
- Files are vectors (viewBox 64×64), shown as `<img>` by `rankIcon()` in js/gym.js. Same paths and names as before.
- Materials: Bronze plain (III and II a little dirty), Silver brushed, Gold with the turned grooves of the old Silver plate,
  Platinum with the engraving (guilloché, vine, rosette), Diamond = his crystal photo with a frosted outer band so "KG" reads.
  No glow behind any plate.
- Motion (inside each file, CSS): only the I plates of each metal and every Diamond plate move (slow reflection, shine sweep,
  sparkle; Diamond: white and cyan shine, facet glints, a spark around the rim). III and II metal plates are still.
  Everything stops with Reduce Motion.
- Titan: Petros's Atlas. `large/titan.svg` is his spinning Earth, made lighter with the same look (tools/rank-plates/titan-lite.py);
  `small/titan.svg` is his still version.
- Hover (exercise card plate): 1.03 and a little brighter (css/workout.css). Rank Up: the coin spin, then a ring, three shine passes
  and stars; Titan has its own entrance (old plate slides left, Titan in from the right with fire behind). See js/rank-fx.js.
- To change a plate, edit `tools/rank-plates/gen.js` and run `node tools/rank-plates/gen.js` (writes the 30 plate files;
  `--check` only compares). Do not edit the plate files by hand.
- Ids are prefixed per file, so any mix can also be inlined on one page.
