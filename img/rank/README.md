# Rank plates

15 ranks, low to high: Bronze III, II, I → Silver → Gold → Platinum → Diamond, then Titan (level 15, no division).
III = 5 kg plate, II = 10 kg, I = 25 kg. The kg marks are decoration only; nothing reads them.

- `animated/`: full detail. Use at 36 px and up. Only Division I and Titan move; II and III are still.
- `compact/`: all still, drawn for small slots. Use under 36 px, and when the phone asks for Reduce Motion.
- Files are vectors (viewBox 64×64), served unchanged. Diamond and Titan hold embedded pictures, so they are large: always load them as `<img>`, never inline or in the JS bundle.
- Chosen in one place: `rankSrc()` in `js/gym.js`. Checked by `tools/check.js` (section 13).
