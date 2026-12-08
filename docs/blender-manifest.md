# Blender production list (Form videos per attachment, spinning attachment models)

Generated from the app data (`ATT_EX` in js/data/gym.js). Owner notes I2, I3 and H22: the Blender work happens later, in a dedicated month; the app works with none of these files present (it shows the photos and line icons until a file is listed).

## How the app finds the files
- Form videos: `form/<exerciseId>/default.webm` (no attachment chosen) and `form/<exerciseId>/<attachmentKey>.webm`, each with a `.png` poster of the same name. When a file is delivered, add its key to `FORM_VIDEOS` in js/gym.js (for example `lat_pulldown: ['default', 'wide']`).
- Attachment models (the tall tile in the Attachments menu): `attach/<key>.webm` (VP9 with alpha) + `attach/<key>.mp4` (Safari) + `attach/<key>.png` (still poster, Reduce Motion). When delivered, add the key to `ATT_MODELS` in js/gym.js.
- Turntable spec: seamless 360 degree loop, 4 to 6 s, 24 or 30 fps, about 512 x 512, transparent background, neutral grey or black material with a light edge highlight that reads on dark and light cards, same visual size for all, each file under about 300 KB. One Blender scene per attachment can also produce the Form renders.
- New files must also be added to the offline list in sw.js (SHELL) by the release branch.
- Reminder (owner, 2026-12-08): the Gym Coach's "Which exercise do you mean?" cards (docs/coaches-v3/PLAN.md, A7) use the form pictures for now; when a Form video is delivered it must show there too.

## Attachment models (10)
- `none` No Attachment
- `rope` Rope
- `vbar` V-Bar
- `straight` Straight Bar
- `ez` EZ Bar
- `lat` Lat Bar
- `single` Single Handle
- `close` Close-Grip Handle
- `ankle` Ankle Strap
- `wide` Wide Row Bar

## Form videos (201 renders: one default per cable exercise + one per attachment that suits it)

| Exercise | id | Renders (default + attachment keys) |
|---|---|---|
| Cable fly | `cable_fly` | default, single, ankle |
| Low-to-high cable fly | `low_cable_fly` | default, single, ankle |
| High-to-low cable fly | `high_cable_fly` | default, single, ankle |
| Cable crossover | `cable_crossover` | default, single, ankle |
| Single-arm cable fly | `single_arm_cable_fly` | default, single, ankle |
| Decline cable fly | `decline_cable_fly` | default, single, ankle |
| Standing cable chest press | `cable_press` | default, single |
| Cable lateral raise | `cable_lateral` | default, single, ankle |
| Behind-the-back cable lateral raise | `btb_cable_lateral` | default, single, ankle |
| Single-arm cable lateral raise | `single_arm_cable_lateral` | default, single, ankle |
| Cable Y-raise | `cable_y_raise` | default, single, ankle |
| Cable rear delt fly | `cable_rear_fly` | default, single, ankle |
| Cable front raise | `cable_front_raise` | default, straight, rope, single, ez |
| Cable upright row | `cable_upright` | default, straight, ez, rope, wide, vbar, close |
| Face pull | `face_pull` | default, rope, straight, single |
| High face pull | `rope_face_pull_high` | default, rope, straight, single |
| Seated cable row | `seated_row` | default, close, vbar, wide, lat, straight, ez, rope |
| Single-arm cable row | `single_arm_cable_row` | default, single, rope |
| Lat pulldown | `lat_pulldown` | default, lat, wide, straight, vbar, close, ez, rope, single |
| Wide-grip pulldown | `wide_pulldown` | default, lat, wide, straight |
| Close-grip pulldown | `close_pulldown` | default, vbar, close, rope, lat, straight, ez |
| Neutral-grip pulldown | `neutral_pulldown` | default, vbar, close, rope |
| Reverse-grip pulldown | `reverse_grip_pulldown` | default, straight, ez, lat |
| Single-arm cable pulldown | `single_pulldown` | default, single, rope |
| Straight-arm pulldown | `straight_arm` | default, straight, rope, lat, ez |
| Kneeling cable lat prayer | `lat_prayer` | default, rope, straight |
| Cable shrug | `cable_shrug` | default, straight, single, rope, vbar |
| Cable curl | `cable_curl` | default, straight, ez, rope, single |
| Bayesian cable curl | `bayesian_curl` | default, single, ankle, rope |
| High cable curl | `high_cable_curl` | default, single, ankle, rope |
| Lying cable curl | `lying_cable_curl` | default, straight, ez, rope |
| Rope hammer curl | `rope_hammer` | default, rope, vbar, single, straight, ez |
| Reverse cable curl | `reverse_cable_curl` | default, straight, ez |
| Cable wrist curl | `cable_wrist_curl` | default, straight, single, ez |
| Triceps pushdown | `pushdown` | default, straight, rope, vbar, ez, single |
| Rope pushdown | `rope_pushdown` | default, rope, straight, vbar, ez |
| Overhead cable extension | `overhead_cable` | default, rope, straight, ez, single |
| Cross-body triceps extension | `cross_body_ext` | default, single, ankle |
| Single-arm cable pushdown | `single_arm_pushdown` | default, single, rope |
| Reverse-grip pushdown | `reverse_pushdown` | default, straight, ez, single |
| Cable crunch | `cable_crunch` | default, rope, straight, vbar |
| Kneeling cable crunch | `kneeling_cable_crunch` | default, rope, straight, vbar |
| Cable oblique crunch | `oblique_cable_crunch` | default, single, rope |
| Cable woodchop | `woodchop` | default, single, rope |
| Pallof press | `pallof` | default, single, vbar, rope |
| Pallof hold | `pallof_hold` | default, single, vbar, rope |
| Cable pull-through | `cable_pullthrough` | default, rope, vbar, straight |
| Cable kickback | `cable_kickback` | default, ankle, single |
| Cable hip abduction | `cable_abduction` | default, ankle, single |
| Cable hip adduction | `cable_adduction` | default, ankle, single |
