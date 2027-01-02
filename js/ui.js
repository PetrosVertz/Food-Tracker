// ---------- icons (canvas Phones.dc.html): line icons, stroke = currentColor ----------
const ICON = {
  link: '<rect x="8.5" y="2.5" width="7" height="11" rx="3.5"/><rect x="8.5" y="10.5" width="7" height="11" rx="3.5"/>',   // 0.7.11 #10: Left / Right linked (two chain links, one through the other)
  unlink: '<rect x="8.5" y="1.5" width="7" height="8.5" rx="3.5"/><rect x="8.5" y="14" width="7" height="8.5" rx="3.5"/><path d="M4.5 12h2.5M17 12h2.5"/>',   // 0.7.11 #10: unlinked (the links apart)
  qmark: '<path d="M8 8a3.5 3 0 0 1 3.5-3h1a3.5 3 0 0 1 3.5 3 3 3 0 0 1-2 3 3 4 0 0 0-2 4M12 19v.01"/>',   // Coach chat: a keyword question bubble (tabler question-mark, no circle)
  today: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
  gym: '<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>',
  food: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  fridge: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 10h12M9 6v1M9 13v3"/>',
  wheel: '<circle cx="12" cy="12" r="10.6" stroke-opacity=".45"/><circle cx="12" cy="12" r="9.4"/><circle cx="12" cy="12" r="4.6"/><path d="M10.00 7.86L7.92 3.53M14.00 7.86L16.08 3.53M16.48 10.98L21.16 9.91M15.60 14.87L19.35 17.86M12.00 16.60L12.00 21.40M8.40 14.87L4.65 17.86M7.52 10.98L2.84 9.91"/><circle cx="17.47" cy="7.64" r=".5" fill="currentColor" stroke="none"/><circle cx="18.82" cy="13.56" r=".5" fill="currentColor" stroke="none"/><circle cx="15.04" cy="18.31" r=".5" fill="currentColor" stroke="none"/><circle cx="8.96" cy="18.31" r=".5" fill="currentColor" stroke="none"/><circle cx="5.18" cy="13.56" r=".5" fill="currentColor" stroke="none"/><circle cx="6.53" cy="7.64" r=".5" fill="currentColor" stroke="none"/><path d="M9.74 5.37A7 7 0 0 1 14.26 5.37" style="stroke:var(--t-accent-ink,var(--t-accent))" stroke-width="2.2"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',   // the exercise card's tools wheel button: rings, 7 spokes (one per slice), one lit slice in the accent (draw at stroke 1.1)
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',   // 0.6.9.3: a real gear (the rays looked like a sun)
  workouts: '<g transform="rotate(-45 12 12)"><path d="M7.5 12h9"/><rect x="4" y="7.5" width="3.5" height="9" rx="1"/><rect x="16.5" y="7.5" width="3.5" height="9" rx="1"/><path d="M2 10.5v3M22 10.5v3"/></g>',
  progress: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/><path d="M15 8h4v4"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M7.5 14h.01M12 14h.01M16.5 14h.01M7.5 17.5h.01M12 17.5h.01"/>',
  bolt: '<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>',
  dial: '<circle cx="12" cy="12" r="5.6"/><path d="M12 12l2.6-2.9"/><path d="M5.21 18.79h.01M2.40 12.00h.01M5.21 5.21h.01M12.00 2.40h.01M18.79 5.21h.01M21.60 12.00h.01M18.79 18.79h.01" stroke-width="2.6"/>',
  capsule: '<g transform="rotate(-45 12 12)"><rect x="3" y="8" width="18" height="8" rx="4"/><path d="M12 8v8"/></g>',
  cartridge: '<path d="M5 3.5A1.5 1.5 0 0 1 6.5 2h11A1.5 1.5 0 0 1 19 3.5V18l-2 2v2H7v-2l-2-2z"/><rect x="8" y="5.5" width="8" height="7" rx="1"/><path d="M9.5 18.5v1.5M12 18.5v1.5M14.5 18.5v1.5"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M9 20h6M10 17h4"/>',   // the Leaderboard Attempt trophy (gym.js ICO_TROPHY)
  swap: '<path d="M4 9a7 7 0 0 1 12-3l3 3M20 15a7 7 0 0 1-12 3l-3-3M19 4v5h-5M5 20v-5h5"/>',   // Swap Exercise (gym.js ICO_SWAP)
  emptywk: '<rect x="4.5" y="4" width="15" height="16" rx="3.5" stroke-dasharray="3 2.6"/><path d="M12 9.5v5M9.5 12h5"/>',
  machpos: '<path d="M5 4l2.5 9H15M10.5 13v6M7 19h7M19 6v7M16.8 8.2L19 6l2.2 2.2M16.8 10.8L19 13l2.2-2.2"/>', attach: '<path stroke-width="1.85" d="M12 2v4.2M9.6 8.6a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0ZM12 11v2M2 18.5L6.9 13.6Q7.5 13 8.4 13H15.6Q16.5 13 17.1 13.6L22 18.5"/><path stroke-width="3.6" d="M2.4 18.1 5.3 15.2M18.7 15.2 21.6 18.1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  plusCircle: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.5v7M8.5 12h7"/>', minusCircle: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12h7"/>',   // What Changed rows (Save As New Workout)
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  podium: '<path d="M3 20h18M8.5 20v-8h7v8M3 20v-5h5.5M15.5 20v-3H21v3"/><path d="M12 4.2l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2L9.1 6.3l2-.3z"/>',
  flagw: '<path d="M5.4 21.2V3" stroke-width="1.9"/><path d="M5.6 4.2 L6.5 4.5 L7.3 4.7 L8.2 4.7 L9.1 4.6 L9.1 7.8 L8.2 7.9 L7.3 7.8 L6.5 7.6 L5.6 7.3Z M12.6 3.2 L13.5 2.8 L14.4 2.6 L15.2 2.5 L16.1 2.5 L16.1 5.6 L15.2 5.6 L14.4 5.7 L13.5 6.0 L12.6 6.3Z M9.1 7.8 L10.0 7.5 L10.9 7.2 L11.7 6.8 L12.6 6.3 L12.6 9.5 L11.7 9.9 L10.9 10.3 L10.0 10.7 L9.1 10.9Z M16.1 5.6 L17.0 5.8 L17.9 6.1 L18.7 6.5 L19.6 6.9 L19.6 10.1 L18.7 9.7 L17.9 9.3 L17.0 8.9 L16.1 8.8Z M5.6 10.4 L6.5 10.7 L7.3 11.0 L8.2 11.0 L9.1 10.9 L9.1 14.0 L8.2 14.1 L7.3 14.1 L6.5 13.9 L5.6 13.6Z M12.6 9.5 L13.5 9.1 L14.4 8.8 L15.2 8.7 L16.1 8.8 L16.1 11.9 L15.2 11.9 L14.4 12.0 L13.5 12.2 L12.6 12.6Z" fill="currentColor" stroke="none"/><path d="M5.6 4.2 L6.5 4.5 L7.3 4.7 L8.2 4.7 L9.1 4.6 L10.0 4.4 L10.9 4.1 L11.7 3.6 L12.6 3.2 L13.5 2.8 L14.4 2.6 L15.2 2.5 L16.1 2.5 L17.0 2.7 L17.9 3.0 L18.7 3.4 L19.6 3.8 L19.6 13.2 L18.7 12.8 L17.9 12.4 L17.0 12.1 L16.1 11.9 L15.2 11.9 L14.4 12.0 L13.5 12.2 L12.6 12.6 L11.7 13.0 L10.9 13.5 L10.0 13.8 L9.1 14.0 L8.2 14.1 L7.3 14.1 L6.5 13.9 L5.6 13.6Z" stroke-width="1.5"/>',
  chart: '<path d="M5 20v-6M12 20V5M19 20v-9"/>',
  knob: '<circle cx="12" cy="12" r="6.1"/><path d="M13.03 10.77L14.83 8.63"/><path d="M4.93 19.07A10 10 0 1 1 19.07 19.07"/>',   // Dec 2026 (owner): Today's Daily Targets knob, line style: a dial with tick marks (fine-tune your macros)
  sunrise: '<path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 3v6M4.9 10.9l1.4 1.4M2 18h2M20 18h2M17.7 12.3l1.4-1.4M22 22H2M8.5 6.5L12 3l3.5 3.5"/>',   // Dec 2026: Carb and Protein Timing, the start of the day
  moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/>',   // Dec 2026: Carb and Protein Timing, the end of the day
  fuelup: '<rect x="2.5" y="7" width="16.5" height="10" rx="2.5"/><path d="M21.5 10.5v3"/><path d="M11.8 8.8L9 12.4h3.6l-1.2 2.8"/>',   // Pre-Workout: a battery charging
  refill: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4v4h-4"/><path d="M12 9v6M9 12h6"/>',   // Post-Workout: a circular arrow with a plus
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  gauge: '<path d="M4 17a8 8 0 0 1 16 0"/><path d="M12 17l3.6-5"/><path d="M4 17h2M18 17h2"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  medal: '<circle cx="12" cy="15" r="5"/><path d="M8.7 11.2L6 3h4l2 5M15.3 11.2L18 3h-4l-2 5"/><path d="M12 13v4"/>',
  warn: '<path d="M10.3 3.9L2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4M12 17h.01"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',   // circle with an exclamation mark: an important note (Plates + Bar Weight)
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  again: '<path d="M4 9a7 7 0 0 1 12-3l3 3M20 15a7 7 0 0 1-12 3l-3-3M19 4v5h-5M5 20v-5h5"/>',
  scale: '<rect x="3" y="3.5" width="18" height="17" rx="4"/><path d="M7.5 9.5a6 6 0 0 1 9 0"/><path d="M12 10.5l1.6-2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 9v6M12 9v6M16 9v6"/>',
  camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M6.5 13.5h.01M17.5 13.5h.01M9.5 14h5"/>',
  cart: '<path d="M3 4h2.2l2.3 11h10.6l2-8H6.4"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="16.5" cy="19.5" r="1.4"/>',   // Petros: Groceries in the Food Library hub
  bag: '<path d="M5 8h14l-1 12.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20.5z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',   // Refinements #4: Food Library hub
  bowl: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 21h8M9 7c0-1.5 1-2 1-3.5M14 7c0-1.5 1-2 1-3.5"/>',
  pot: '<path d="M4 11h16v4.5a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 15.5z"/><path d="M2 11h2M20 11h2M8.5 11a3.5 1.5 0 0 1 7 0"/><path d="M10 3.5c-.8.8-.8 1.7 0 2.5s.8 1.7 0 2.5M14 3.5c-.8.8-.8 1.7 0 2.5s.8 1.7 0 2.5"/>',
  skip: '<path d="M5 5.5l9 6.5-9 6.5z"/><path d="M18.5 5v14"/>',   // owner 2026-12-15: the rest timer's Skip
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M6 9l6 6 6-6"/>',
  // 0.7.4.0.5: shared line icons for every branch (they replace the old text glyphs)
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/>',
  edit: '<path d="M4 20h4L19.2 8.8a2.1 2.1 0 0 0-3-3L5 17v3zM14.5 7.5l3 3"/>',
  flagchk: '<path d="M5 21V4M5 4h14v10H5"/><path fill="currentColor" stroke="none" d="M5 4h3.5v5H5zM12 4h3.5v5H12zM8.5 9H12v5H8.5zM15.5 9H19v5h-3.5z"/>',   // a chequered flag (End Workout)
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5L18 7M10 11v6M14 11v6"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  starOn: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="M7.5 4.8v14.4a.8.8 0 0 0 1.2.7l11.3-7.2a.8.8 0 0 0 0-1.4L8.7 4.1a.8.8 0 0 0-1.2.7z"/>',
  snow: '<path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.5 4l2.5 2.5L14.5 4M9.5 20l2.5-2.5 2.5 2.5M4 10.4l3.4.9-.9 3.4M20 13.6l-3.4-.9.9-3.4M4 13.6l3.4-.9-.9-3.4M20 10.4l-3.4.9.9 3.4"/>',
  // 0.7.7 Profile: you, friends, share, streak flame
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5L5 19.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5a8 8 0 0 1 16 0"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M15.5 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
  share: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/>',
  flame: '<path d="M12 21.5c-4 0-7-2.8-7-6.6 0-3 1.8-5 3.3-6.6.4 1.6 1.2 2.7 2.4 3.3C10.4 8 11.6 4.8 14.2 2.5c.3 3 1.6 4.8 3 6.6 1.2 1.6 1.8 3.4 1.8 5.4 0 4-3 7-7 7z"/><path d="M12 21.5c-1.7 0-3-1.3-3-3 0-1.8 1.5-3 2.4-4.3.5 1.2 1.3 1.9 2.2 2.3.8.4 1.4 1.2 1.4 2.1 0 1.6-1.3 2.9-3 2.9z"/>',
  // Refinements #8: small chevrons (Workout Done rank row, Social Hub lift menu)
  chevR: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>', arrowUp: '<path d="M12 20V5M6 11l6-6 6 6"/>', chevD: '<path d="M5.5 9.5L12 16l6.5-6.5"/>',
  // owner 20 Dec 2026: the new Supplements page and its Library / info / add windows (approved mock-up mockups/supps-new.html)
  drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  dish: '<path d="M3 15h18M5 15a7 7 0 0 1 14 0M12 6V5M2 19h20"/>', apart: '<path d="M7 7l-4 5 4 5M17 7l4 5-4 5M3 12h7M14 12h7"/>', bang: '<path d="M12 4v11M12 20h.01"/>',
  scoop: '<path d="M3 10h12v2a6 6 0 0 1-12 0z"/><path d="M15 11l6-2"/>', jar: '<rect x="6" y="3" width="12" height="4" rx="1.5"/><path d="M7 7h10l1 3v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-9z"/><path d="M9 13h6"/>',
  tab: '<circle cx="12" cy="12" r="8"/><path d="M7 17L17 7"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9V16h5v-.2c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3z"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
};
const svgIcon = (k, size, sw) => `<svg width="${size || 22}" height="${size || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
// ---------- coloured icons (owner 20 Dec 2026): the food-icon style (colour fill, dark outline, white shine) for a few page tiles and titles ----------
// colorIcon(k, size) → an <img> (self-contained SVG, so the gradients never clash and it works offline). Unknown key → ''. Mock-up: docs/mockups/colour-icons.html
const CICON = {
  barbell: `<defs><clipPath id="c0"><path d="M2.2 13.4H29.8A1.6 1.6 0 0 1 31.400000000000002 15V17A1.6 1.6 0 0 1 29.8 18.6H2.2A1.6 1.6 0 0 1 0.6 17V15A1.6 1.6 0 0 1 2.2 13.4Z"/></clipPath><linearGradient id="g1" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c5cddd"/><stop offset="1" stop-color="#737c97"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#2a0838" stop-opacity="0"/><stop offset="1" stop-color="#2a0838" stop-opacity=".42"/></linearGradient><clipPath id="c2"><path d="M5.7 7.6H7.700000000000001A2.1 2.1 0 0 1 9.8 9.7V22.299999999999997A2.1 2.1 0 0 1 7.700000000000001 24.4H5.7A2.1 2.1 0 0 1 3.6 22.299999999999997V9.7A2.1 2.1 0 0 1 5.7 7.6Z"/></clipPath><linearGradient id="g3" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#9ca4e6"/><stop offset=".45" stop-color="#5468ea"/><stop offset="1" stop-color="#4b4ab3"/></linearGradient><clipPath id="c4"><path d="M24.3 7.6H26.299999999999997A2.1 2.1 0 0 1 28.4 9.7V22.299999999999997A2.1 2.1 0 0 1 26.299999999999997 24.4H24.3A2.1 2.1 0 0 1 22.2 22.299999999999997V9.7A2.1 2.1 0 0 1 24.3 7.6Z"/></clipPath><linearGradient id="g5" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#9ca4e6"/><stop offset=".45" stop-color="#5468ea"/><stop offset="1" stop-color="#4b4ab3"/></linearGradient></defs><g transform="rotate(-45 16 16)"><path fill="url(#g1)" d="M2.2 13.4H29.8A1.6 1.6 0 0 1 31.400000000000002 15V17A1.6 1.6 0 0 1 29.8 18.6H2.2A1.6 1.6 0 0 1 0.6 17V15A1.6 1.6 0 0 1 2.2 13.4Z"/><g clip-path="url(#c0)"><path fill="none" stroke="url(#r)" stroke-width="3" d="M2.2 13.4H29.8A1.6 1.6 0 0 1 31.400000000000002 15V17A1.6 1.6 0 0 1 29.8 18.6H2.2A1.6 1.6 0 0 1 0.6 17V15A1.6 1.6 0 0 1 2.2 13.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.5" d="M2.2 13.4H29.8A1.6 1.6 0 0 1 31.400000000000002 15V17A1.6 1.6 0 0 1 29.8 18.6H2.2A1.6 1.6 0 0 1 0.6 17V15A1.6 1.6 0 0 1 2.2 13.4Z"/><path fill="none" stroke="#6d7590" stroke-width="0.8" d="M13.2 14.4V17.6M15.1 14.4V17.6M16.9 14.4V17.6M18.8 14.4V17.6"/><path fill="url(#g3)" d="M5.7 7.6H7.700000000000001A2.1 2.1 0 0 1 9.8 9.7V22.299999999999997A2.1 2.1 0 0 1 7.700000000000001 24.4H5.7A2.1 2.1 0 0 1 3.6 22.299999999999997V9.7A2.1 2.1 0 0 1 5.7 7.6Z"/><g clip-path="url(#c2)"><path fill="none" stroke="url(#r)" stroke-width="3.15" d="M5.7 7.6H7.700000000000001A2.1 2.1 0 0 1 9.8 9.7V22.299999999999997A2.1 2.1 0 0 1 7.700000000000001 24.4H5.7A2.1 2.1 0 0 1 3.6 22.299999999999997V9.7A2.1 2.1 0 0 1 5.7 7.6Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.65" d="M5.7 7.6H7.700000000000001A2.1 2.1 0 0 1 9.8 9.7V22.299999999999997A2.1 2.1 0 0 1 7.700000000000001 24.4H5.7A2.1 2.1 0 0 1 3.6 22.299999999999997V9.7A2.1 2.1 0 0 1 5.7 7.6Z"/><path fill="url(#g5)" d="M24.3 7.6H26.299999999999997A2.1 2.1 0 0 1 28.4 9.7V22.299999999999997A2.1 2.1 0 0 1 26.299999999999997 24.4H24.3A2.1 2.1 0 0 1 22.2 22.299999999999997V9.7A2.1 2.1 0 0 1 24.3 7.6Z"/><g clip-path="url(#c4)"><path fill="none" stroke="url(#r)" stroke-width="3.15" d="M24.3 7.6H26.299999999999997A2.1 2.1 0 0 1 28.4 9.7V22.299999999999997A2.1 2.1 0 0 1 26.299999999999997 24.4H24.3A2.1 2.1 0 0 1 22.2 22.299999999999997V9.7A2.1 2.1 0 0 1 24.3 7.6Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.65" d="M24.3 7.6H26.299999999999997A2.1 2.1 0 0 1 28.4 9.7V22.299999999999997A2.1 2.1 0 0 1 26.299999999999997 24.4H24.3A2.1 2.1 0 0 1 22.2 22.299999999999997V9.7A2.1 2.1 0 0 1 24.3 7.6Z"/><path fill="none" stroke="#2f3da8" stroke-width="1.1" opacity="0.8" d="M8 9.4V22.6M26.6 9.4V22.6"/><path fill="none" stroke="#fffdf3" stroke-width="1.5" d="M5.7 10.2V15.4M24.3 10.2V15.4"/></g>`,
  bed: `<defs><clipPath id="c0"><path d="M24.8 2.8A4.2 4.2 0 1 0 29.6 8.4A3.5 3.5 0 0 1 24.8 2.8Z"/></clipPath><linearGradient id="g1" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffe589"/><stop offset=".45" stop-color="#ffd84a"/><stop offset="1" stop-color="#bc9449"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#2a0838" stop-opacity="0"/><stop offset="1" stop-color="#2a0838" stop-opacity=".42"/></linearGradient><clipPath id="c2"><path d="M27.099999999999998 16H27.7A1.7 1.7 0 0 1 29.4 17.7V27.3A1.7 1.7 0 0 1 27.7 29H27.099999999999998A1.7 1.7 0 0 1 25.4 27.3V17.7A1.7 1.7 0 0 1 27.099999999999998 16Z"/></clipPath><linearGradient id="g3" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#d6ab81"/><stop offset=".45" stop-color="#b8743c"/><stop offset="1" stop-color="#8d5240"/></linearGradient><clipPath id="c4"><path d="M7.4 20.4H25.6A1.4 1.4 0 0 1 27 21.799999999999997V24A1.4 1.4 0 0 1 25.6 25.4H7.4A1.4 1.4 0 0 1 6 24V21.799999999999997A1.4 1.4 0 0 1 7.4 20.4Z"/></clipPath><linearGradient id="g5" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ddb283"/><stop offset=".45" stop-color="#c4803f"/><stop offset="1" stop-color="#955a42"/></linearGradient><clipPath id="c6"><path d="M8.8 16.2H24.2A1.8 1.8 0 0 1 26 18V19.4A1.8 1.8 0 0 1 24.2 21.2H8.8A1.8 1.8 0 0 1 7 19.4V18A1.8 1.8 0 0 1 8.8 16.2Z"/></clipPath><linearGradient id="g7" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#f3f1f8"/><stop offset="1" stop-color="#b9b3cc"/></linearGradient><clipPath id="c8"><path d="M8.4 16.4Q7.6 11.8 11 11.8H13.6Q16 12 15.4 16.4Z"/></clipPath><linearGradient id="g9" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#f3f1f8"/><stop offset="1" stop-color="#b9b3cc"/></linearGradient><clipPath id="c10"><path d="M14.2 21.4Q13 15 17 13.4H24.4Q27 13.8 26.8 17V21.4Z"/></clipPath><linearGradient id="g11" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#abb2e9"/><stop offset=".45" stop-color="#6f80f0"/><stop offset="1" stop-color="#5d5ab7"/></linearGradient><clipPath id="c12"><path d="M4.9 8H6.1A2.1 2.1 0 0 1 8.2 10.1V26.9A2.1 2.1 0 0 1 6.1 29H4.9A2.1 2.1 0 0 1 2.8 26.9V10.1A2.1 2.1 0 0 1 4.9 8Z"/></clipPath><linearGradient id="g13" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ddb283"/><stop offset=".45" stop-color="#c4803f"/><stop offset="1" stop-color="#955a42"/></linearGradient></defs><path fill="url(#g1)" d="M24.8 2.8A4.2 4.2 0 1 0 29.6 8.4A3.5 3.5 0 0 1 24.8 2.8Z"/><g clip-path="url(#c0)"><path fill="none" stroke="url(#r)" stroke-width="2.8" d="M24.8 2.8A4.2 4.2 0 1 0 29.6 8.4A3.5 3.5 0 0 1 24.8 2.8Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.3" d="M24.8 2.8A4.2 4.2 0 1 0 29.6 8.4A3.5 3.5 0 0 1 24.8 2.8Z"/><path fill="url(#g3)" d="M27.099999999999998 16H27.7A1.7 1.7 0 0 1 29.4 17.7V27.3A1.7 1.7 0 0 1 27.7 29H27.099999999999998A1.7 1.7 0 0 1 25.4 27.3V17.7A1.7 1.7 0 0 1 27.099999999999998 16Z"/><g clip-path="url(#c2)"><path fill="none" stroke="url(#r)" stroke-width="3" d="M27.099999999999998 16H27.7A1.7 1.7 0 0 1 29.4 17.7V27.3A1.7 1.7 0 0 1 27.7 29H27.099999999999998A1.7 1.7 0 0 1 25.4 27.3V17.7A1.7 1.7 0 0 1 27.099999999999998 16Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.5" d="M27.099999999999998 16H27.7A1.7 1.7 0 0 1 29.4 17.7V27.3A1.7 1.7 0 0 1 27.7 29H27.099999999999998A1.7 1.7 0 0 1 25.4 27.3V17.7A1.7 1.7 0 0 1 27.099999999999998 16Z"/><path fill="url(#g5)" d="M7.4 20.4H25.6A1.4 1.4 0 0 1 27 21.799999999999997V24A1.4 1.4 0 0 1 25.6 25.4H7.4A1.4 1.4 0 0 1 6 24V21.799999999999997A1.4 1.4 0 0 1 7.4 20.4Z"/><g clip-path="url(#c4)"><path fill="none" stroke="url(#r)" stroke-width="3.1" d="M7.4 20.4H25.6A1.4 1.4 0 0 1 27 21.799999999999997V24A1.4 1.4 0 0 1 25.6 25.4H7.4A1.4 1.4 0 0 1 6 24V21.799999999999997A1.4 1.4 0 0 1 7.4 20.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.6" d="M7.4 20.4H25.6A1.4 1.4 0 0 1 27 21.799999999999997V24A1.4 1.4 0 0 1 25.6 25.4H7.4A1.4 1.4 0 0 1 6 24V21.799999999999997A1.4 1.4 0 0 1 7.4 20.4Z"/><path fill="url(#g7)" d="M8.8 16.2H24.2A1.8 1.8 0 0 1 26 18V19.4A1.8 1.8 0 0 1 24.2 21.2H8.8A1.8 1.8 0 0 1 7 19.4V18A1.8 1.8 0 0 1 8.8 16.2Z"/><g clip-path="url(#c6)"><path fill="none" stroke="url(#r)" stroke-width="3" d="M8.8 16.2H24.2A1.8 1.8 0 0 1 26 18V19.4A1.8 1.8 0 0 1 24.2 21.2H8.8A1.8 1.8 0 0 1 7 19.4V18A1.8 1.8 0 0 1 8.8 16.2Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.5" d="M8.8 16.2H24.2A1.8 1.8 0 0 1 26 18V19.4A1.8 1.8 0 0 1 24.2 21.2H8.8A1.8 1.8 0 0 1 7 19.4V18A1.8 1.8 0 0 1 8.8 16.2Z"/><path fill="url(#g9)" d="M8.4 16.4Q7.6 11.8 11 11.8H13.6Q16 12 15.4 16.4Z"/><g clip-path="url(#c8)"><path fill="none" stroke="url(#r)" stroke-width="3" d="M8.4 16.4Q7.6 11.8 11 11.8H13.6Q16 12 15.4 16.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.5" d="M8.4 16.4Q7.6 11.8 11 11.8H13.6Q16 12 15.4 16.4Z"/><path fill="url(#g11)" d="M14.2 21.4Q13 15 17 13.4H24.4Q27 13.8 26.8 17V21.4Z"/><g clip-path="url(#c10)"><path fill="#dfe4ff" d="M13 12H18.6Q16.8 16.6 18.4 22H13Z"/><path fill="none" stroke="#4656c4" stroke-width="1" d="M22 14.6Q21 18 22 21"/><path fill="none" stroke="url(#r)" stroke-width="3.1" d="M14.2 21.4Q13 15 17 13.4H24.4Q27 13.8 26.8 17V21.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.6" d="M14.2 21.4Q13 15 17 13.4H24.4Q27 13.8 26.8 17V21.4Z"/><path fill="url(#g13)" d="M4.9 8H6.1A2.1 2.1 0 0 1 8.2 10.1V26.9A2.1 2.1 0 0 1 6.1 29H4.9A2.1 2.1 0 0 1 2.8 26.9V10.1A2.1 2.1 0 0 1 4.9 8Z"/><g clip-path="url(#c12)"><path fill="none" stroke="url(#r)" stroke-width="3.1" d="M4.9 8H6.1A2.1 2.1 0 0 1 8.2 10.1V26.9A2.1 2.1 0 0 1 6.1 29H4.9A2.1 2.1 0 0 1 2.8 26.9V10.1A2.1 2.1 0 0 1 4.9 8Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.6" d="M4.9 8H6.1A2.1 2.1 0 0 1 8.2 10.1V26.9A2.1 2.1 0 0 1 6.1 29H4.9A2.1 2.1 0 0 1 2.8 26.9V10.1A2.1 2.1 0 0 1 4.9 8Z"/><path fill="none" stroke="#fffdf3" stroke-width="1.5" d="M5 11V15.2"/>`,
  progress: `<defs><linearGradient id="pf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe03c" stop-opacity=".7"/><stop offset="1" stop-color="#7fe03c" stop-opacity=".06"/></linearGradient></defs><path fill="url(#pf)" d="M8 26V20.6L13.6 15L17.8 19L25.4 10.4V26Z"/><path fill="none" stroke="#251e32" stroke-width="4.6" d="M4.6 4V27.4H28"/><path fill="none" stroke="#c5cddd" stroke-width="2.2" d="M4.6 4V27.4H28"/><path fill="none" stroke="#fff" stroke-width="0.8" d="M4.2 4.4V22M9 27H25"/><path fill="none" stroke="#251e32" stroke-width="5" d="M9 20.4L14.2 15L18.4 19L26.4 10.2M20.4 9.4H27V16"/><path fill="none" stroke="#6fd12c" stroke-width="2.9" d="M9 20.4L14.2 15L18.4 19L26.4 10.2M20.4 9.4H27V16"/><path fill="none" stroke="#dcffa6" stroke-width="1" d="M8.8 19.8L14.1 14.4L18.3 18.4L25.4 10.4M20.8 8.9H26.6"/>`,
  calendar: `<defs><clipPath id="c0"><path d="M7.8 6.2H24.2A4 4 0 0 1 28.2 10.2V25A4 4 0 0 1 24.2 29H7.8A4 4 0 0 1 3.8 25V10.2A4 4 0 0 1 7.8 6.2Z"/></clipPath><linearGradient id="g1" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#f3f1f8"/><stop offset="1" stop-color="#b9b3cc"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#2a0838" stop-opacity="0"/><stop offset="1" stop-color="#2a0838" stop-opacity=".42"/></linearGradient><clipPath id="c2"><path d="M3.8 13.4V10.2Q3.8 6.2 7.8 6.2H24.2Q28.2 6.2 28.2 10.2V13.4Z"/></clipPath><linearGradient id="g3" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#f69081"/><stop offset=".45" stop-color="#f0463c"/><stop offset="1" stop-color="#b23440"/></linearGradient><clipPath id="c4"><path d="M10.7 2.4H10.7A1.5 1.5 0 0 1 12.2 3.9V7.9A1.5 1.5 0 0 1 10.7 9.4H10.7A1.5 1.5 0 0 1 9.2 7.9V3.9A1.5 1.5 0 0 1 10.7 2.4Z"/></clipPath><linearGradient id="g5" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c5cddd"/><stop offset="1" stop-color="#737c97"/></linearGradient><clipPath id="c6"><path d="M21.3 2.4H21.3A1.5 1.5 0 0 1 22.8 3.9V7.9A1.5 1.5 0 0 1 21.3 9.4H21.3A1.5 1.5 0 0 1 19.8 7.9V3.9A1.5 1.5 0 0 1 21.3 2.4Z"/></clipPath><linearGradient id="g7" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c5cddd"/><stop offset="1" stop-color="#737c97"/></linearGradient><clipPath id="c8"><path d="M9.2 16.4H10.8A1.2 1.2 0 0 1 12 17.599999999999998V19.2A1.2 1.2 0 0 1 10.8 20.4H9.2A1.2 1.2 0 0 1 8 19.2V17.599999999999998A1.2 1.2 0 0 1 9.2 16.4Z"/></clipPath><linearGradient id="g9" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#b4e279"/><stop offset=".45" stop-color="#7ed32e"/><stop offset="1" stop-color="#679137"/></linearGradient><clipPath id="c10"><path d="M15.2 16.4H16.8A1.2 1.2 0 0 1 18 17.599999999999998V19.2A1.2 1.2 0 0 1 16.8 20.4H15.2A1.2 1.2 0 0 1 14 19.2V17.599999999999998A1.2 1.2 0 0 1 15.2 16.4Z"/></clipPath><linearGradient id="g11" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffd479"/><stop offset=".45" stop-color="#ffbb2e"/><stop offset="1" stop-color="#bc8137"/></linearGradient><clipPath id="c12"><path d="M21.2 16.4H22.8A1.2 1.2 0 0 1 24 17.599999999999998V19.2A1.2 1.2 0 0 1 22.8 20.4H21.2A1.2 1.2 0 0 1 20 19.2V17.599999999999998A1.2 1.2 0 0 1 21.2 16.4Z"/></clipPath><linearGradient id="g13" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#a5ade8"/><stop offset=".45" stop-color="#6478ee"/><stop offset="1" stop-color="#5655b6"/></linearGradient><clipPath id="c14"><path d="M9.2 22.2H10.8A1.2 1.2 0 0 1 12 23.4V25A1.2 1.2 0 0 1 10.8 26.2H9.2A1.2 1.2 0 0 1 8 25V23.4A1.2 1.2 0 0 1 9.2 22.2Z"/></clipPath><linearGradient id="g15" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#a5ade8"/><stop offset=".45" stop-color="#6478ee"/><stop offset="1" stop-color="#5655b6"/></linearGradient><clipPath id="c16"><path d="M15.2 22.2H16.8A1.2 1.2 0 0 1 18 23.4V25A1.2 1.2 0 0 1 16.8 26.2H15.2A1.2 1.2 0 0 1 14 25V23.4A1.2 1.2 0 0 1 15.2 22.2Z"/></clipPath><linearGradient id="g17" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#b4e279"/><stop offset=".45" stop-color="#7ed32e"/><stop offset="1" stop-color="#679137"/></linearGradient></defs><path fill="url(#g1)" d="M7.8 6.2H24.2A4 4 0 0 1 28.2 10.2V25A4 4 0 0 1 24.2 29H7.8A4 4 0 0 1 3.8 25V10.2A4 4 0 0 1 7.8 6.2Z"/><g clip-path="url(#c0)"><path fill="none" stroke="url(#r)" stroke-width="3.15" d="M7.8 6.2H24.2A4 4 0 0 1 28.2 10.2V25A4 4 0 0 1 24.2 29H7.8A4 4 0 0 1 3.8 25V10.2A4 4 0 0 1 7.8 6.2Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.65" d="M7.8 6.2H24.2A4 4 0 0 1 28.2 10.2V25A4 4 0 0 1 24.2 29H7.8A4 4 0 0 1 3.8 25V10.2A4 4 0 0 1 7.8 6.2Z"/><path fill="url(#g3)" d="M3.8 13.4V10.2Q3.8 6.2 7.8 6.2H24.2Q28.2 6.2 28.2 10.2V13.4Z"/><g clip-path="url(#c2)"><path fill="none" stroke="url(#r)" stroke-width="3.1" d="M3.8 13.4V10.2Q3.8 6.2 7.8 6.2H24.2Q28.2 6.2 28.2 10.2V13.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.6" d="M3.8 13.4V10.2Q3.8 6.2 7.8 6.2H24.2Q28.2 6.2 28.2 10.2V13.4Z"/><path fill="url(#g5)" d="M10.7 2.4H10.7A1.5 1.5 0 0 1 12.2 3.9V7.9A1.5 1.5 0 0 1 10.7 9.4H10.7A1.5 1.5 0 0 1 9.2 7.9V3.9A1.5 1.5 0 0 1 10.7 2.4Z"/><g clip-path="url(#c4)"><path fill="none" stroke="url(#r)" stroke-width="2.2" d="M10.7 2.4H10.7A1.5 1.5 0 0 1 12.2 3.9V7.9A1.5 1.5 0 0 1 10.7 9.4H10.7A1.5 1.5 0 0 1 9.2 7.9V3.9A1.5 1.5 0 0 1 10.7 2.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.3" d="M10.7 2.4H10.7A1.5 1.5 0 0 1 12.2 3.9V7.9A1.5 1.5 0 0 1 10.7 9.4H10.7A1.5 1.5 0 0 1 9.2 7.9V3.9A1.5 1.5 0 0 1 10.7 2.4Z"/><path fill="url(#g7)" d="M21.3 2.4H21.3A1.5 1.5 0 0 1 22.8 3.9V7.9A1.5 1.5 0 0 1 21.3 9.4H21.3A1.5 1.5 0 0 1 19.8 7.9V3.9A1.5 1.5 0 0 1 21.3 2.4Z"/><g clip-path="url(#c6)"><path fill="none" stroke="url(#r)" stroke-width="2.2" d="M21.3 2.4H21.3A1.5 1.5 0 0 1 22.8 3.9V7.9A1.5 1.5 0 0 1 21.3 9.4H21.3A1.5 1.5 0 0 1 19.8 7.9V3.9A1.5 1.5 0 0 1 21.3 2.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.3" d="M21.3 2.4H21.3A1.5 1.5 0 0 1 22.8 3.9V7.9A1.5 1.5 0 0 1 21.3 9.4H21.3A1.5 1.5 0 0 1 19.8 7.9V3.9A1.5 1.5 0 0 1 21.3 2.4Z"/><path fill="url(#g9)" d="M9.2 16.4H10.8A1.2 1.2 0 0 1 12 17.599999999999998V19.2A1.2 1.2 0 0 1 10.8 20.4H9.2A1.2 1.2 0 0 1 8 19.2V17.599999999999998A1.2 1.2 0 0 1 9.2 16.4Z"/><g clip-path="url(#c8)"><path fill="none" stroke="url(#r)" stroke-width="1.8" d="M9.2 16.4H10.8A1.2 1.2 0 0 1 12 17.599999999999998V19.2A1.2 1.2 0 0 1 10.8 20.4H9.2A1.2 1.2 0 0 1 8 19.2V17.599999999999998A1.2 1.2 0 0 1 9.2 16.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1" d="M9.2 16.4H10.8A1.2 1.2 0 0 1 12 17.599999999999998V19.2A1.2 1.2 0 0 1 10.8 20.4H9.2A1.2 1.2 0 0 1 8 19.2V17.599999999999998A1.2 1.2 0 0 1 9.2 16.4Z"/><path fill="url(#g11)" d="M15.2 16.4H16.8A1.2 1.2 0 0 1 18 17.599999999999998V19.2A1.2 1.2 0 0 1 16.8 20.4H15.2A1.2 1.2 0 0 1 14 19.2V17.599999999999998A1.2 1.2 0 0 1 15.2 16.4Z"/><g clip-path="url(#c10)"><path fill="none" stroke="url(#r)" stroke-width="1.8" d="M15.2 16.4H16.8A1.2 1.2 0 0 1 18 17.599999999999998V19.2A1.2 1.2 0 0 1 16.8 20.4H15.2A1.2 1.2 0 0 1 14 19.2V17.599999999999998A1.2 1.2 0 0 1 15.2 16.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1" d="M15.2 16.4H16.8A1.2 1.2 0 0 1 18 17.599999999999998V19.2A1.2 1.2 0 0 1 16.8 20.4H15.2A1.2 1.2 0 0 1 14 19.2V17.599999999999998A1.2 1.2 0 0 1 15.2 16.4Z"/><path fill="url(#g13)" d="M21.2 16.4H22.8A1.2 1.2 0 0 1 24 17.599999999999998V19.2A1.2 1.2 0 0 1 22.8 20.4H21.2A1.2 1.2 0 0 1 20 19.2V17.599999999999998A1.2 1.2 0 0 1 21.2 16.4Z"/><g clip-path="url(#c12)"><path fill="none" stroke="url(#r)" stroke-width="1.8" d="M21.2 16.4H22.8A1.2 1.2 0 0 1 24 17.599999999999998V19.2A1.2 1.2 0 0 1 22.8 20.4H21.2A1.2 1.2 0 0 1 20 19.2V17.599999999999998A1.2 1.2 0 0 1 21.2 16.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1" d="M21.2 16.4H22.8A1.2 1.2 0 0 1 24 17.599999999999998V19.2A1.2 1.2 0 0 1 22.8 20.4H21.2A1.2 1.2 0 0 1 20 19.2V17.599999999999998A1.2 1.2 0 0 1 21.2 16.4Z"/><path fill="url(#g15)" d="M9.2 22.2H10.8A1.2 1.2 0 0 1 12 23.4V25A1.2 1.2 0 0 1 10.8 26.2H9.2A1.2 1.2 0 0 1 8 25V23.4A1.2 1.2 0 0 1 9.2 22.2Z"/><g clip-path="url(#c14)"><path fill="none" stroke="url(#r)" stroke-width="1.8" d="M9.2 22.2H10.8A1.2 1.2 0 0 1 12 23.4V25A1.2 1.2 0 0 1 10.8 26.2H9.2A1.2 1.2 0 0 1 8 25V23.4A1.2 1.2 0 0 1 9.2 22.2Z"/></g><path fill="none" stroke="#251e32" stroke-width="1" d="M9.2 22.2H10.8A1.2 1.2 0 0 1 12 23.4V25A1.2 1.2 0 0 1 10.8 26.2H9.2A1.2 1.2 0 0 1 8 25V23.4A1.2 1.2 0 0 1 9.2 22.2Z"/><path fill="url(#g17)" d="M15.2 22.2H16.8A1.2 1.2 0 0 1 18 23.4V25A1.2 1.2 0 0 1 16.8 26.2H15.2A1.2 1.2 0 0 1 14 25V23.4A1.2 1.2 0 0 1 15.2 22.2Z"/><g clip-path="url(#c16)"><path fill="none" stroke="url(#r)" stroke-width="1.8" d="M15.2 22.2H16.8A1.2 1.2 0 0 1 18 23.4V25A1.2 1.2 0 0 1 16.8 26.2H15.2A1.2 1.2 0 0 1 14 25V23.4A1.2 1.2 0 0 1 15.2 22.2Z"/></g><path fill="none" stroke="#251e32" stroke-width="1" d="M15.2 22.2H16.8A1.2 1.2 0 0 1 18 23.4V25A1.2 1.2 0 0 1 16.8 26.2H15.2A1.2 1.2 0 0 1 14 25V23.4A1.2 1.2 0 0 1 15.2 22.2Z"/><path fill="#b9b3cc" opacity="0.7" d="M21.2 22.2H22.8A1.2 1.2 0 0 1 24 23.4V25A1.2 1.2 0 0 1 22.8 26.2H21.2A1.2 1.2 0 0 1 20 25V23.4A1.2 1.2 0 0 1 21.2 22.2Z"/><path fill="none" stroke="#fffdf3" stroke-width="1.3" d="M6.4 10.4Q6.5 9 7.6 8.8"/>`,
  // owner: just the yellow and the black, no shine
  bolt: `<path fill="#ffd43b" stroke="#251e32" stroke-width="1.7" d="M17.3 2.7L6 18H14.7L13.3 29.3L26 13.6H16.8Z"/>`,
  // owner 21 Dec: Foods = a woven basket with a milk carton, an apple and a carrot (same style as the food30 icons; replaced the paper grocery bag)
  groceries: `<linearGradient id="m" x1="0%" y1="0%" x2="38%" y2="100%"><stop offset="0" stop-color="#ffffff"/><stop offset=".44" stop-color="#f1f6fd"/><stop offset="1" stop-color="#c3d2e4"/></linearGradient><linearGradient id="n" x1="0%" y1="0%" x2="38%" y2="100%"><stop offset="0" stop-color="#c9dcf0"/><stop offset=".44" stop-color="#a9c1dc"/><stop offset="1" stop-color="#8199b8"/></linearGradient><linearGradient id="u" x1="0%" y1="0%" x2="38%" y2="100%"><stop offset="0" stop-color="#8fdcff"/><stop offset=".44" stop-color="#36a9f0"/><stop offset="1" stop-color="#1f78c4"/></linearGradient><linearGradient id="a" x1="0%" y1="0%" x2="38%" y2="100%"><stop offset="0" stop-color="#ff9a9c"/><stop offset=".44" stop-color="#f93e50"/><stop offset="1" stop-color="#b3203f"/></linearGradient><linearGradient id="c" x1="0%" y1="0%" x2="38%" y2="100%"><stop offset="0" stop-color="#ffc48a"/><stop offset=".44" stop-color="#ff9130"/><stop offset="1" stop-color="#d4601a"/></linearGradient><linearGradient id="l" x1="0%" y1="0%" x2="38%" y2="100%"><stop offset="0" stop-color="#b9f29a"/><stop offset=".44" stop-color="#6fd64c"/><stop offset="1" stop-color="#3a9440"/></linearGradient><linearGradient id="b" x1="0%" y1="0%" x2="38%" y2="100%"><stop offset="0" stop-color="#f6c98a"/><stop offset=".44" stop-color="#d5934a"/><stop offset="1" stop-color="#96592a"/></linearGradient><linearGradient id="t" x1="0%" y1="0%" x2="38%" y2="100%"><stop offset="0" stop-color="#ffe6b8"/><stop offset=".44" stop-color="#eeb566"/><stop offset="1" stop-color="#b87734"/></linearGradient><path fill="none" stroke="#251e32" stroke-width="4.4" d="M5.2 15.6C5.2 -1 26.8 -1 26.8 15.6"/><path fill="none" stroke="#c98440" stroke-width="2.2" d="M5.2 15.6C5.2 -1 26.8 -1 26.8 15.6"/><path fill="none" stroke="#ffdca4" stroke-width="0.9" d="M5.6 11.4C6.8 6.2 10.4 3.6 14.6 3.1"/><g transform="translate(3.4 4.2) scale(.8)"><path fill="url(#m)" stroke="#251e32" stroke-width="1.4" d="M5.8 16V7.8L7.6 4.6H13.6L15.4 7.8V16Z"/><path fill="url(#n)" d="M12.4 7.8H15V16H12.4Z"/><path fill="url(#u)" stroke="#251e32" stroke-width="1.3" d="M5.8 7.8L7.6 4.6H13.6L15.4 7.8Z"/><path fill="url(#u)" stroke="#251e32" stroke-width="1.2" d="M7.4 2.4H13.8V4.6H7.4Z"/><path fill="none" stroke="#fffdf3" stroke-width="1.2" d="M8 9.8V11.8"/></g><g transform="translate(3.2 3.6) scale(.84)"><g transform="translate(23 12) rotate(24)"><path fill="url(#l)" stroke="#251e32" stroke-width="1.3" d="M-.4 -4.4C-4.6 -6 -4.2 -9.4 -2.2 -9.6C-1.8 -11.6 1.4 -11.8 1.7 -9.6C4 -9.6 4.2 -6 .4 -4.4Z"/><path fill="none" stroke="#2f7d38" stroke-width="0.9" d="M0 -5V-8.6"/><path fill="url(#c)" stroke="#251e32" stroke-width="1.4" d="M-3.4 -2.6Q-3 -4.9 0 -4.9T3.4 -2.6L2.2 6H-2.2Z"/><path fill="none" stroke="#b8480f" stroke-width="1" d="M1.2 -1.4H3M-2.6 1.2H-1"/><path fill="none" stroke="#fffdf3" stroke-width="1.2" d="M-1.7 -2.6V-1.2"/></g></g><g transform="translate(2.2 3.2) scale(.84)"><path fill="none" stroke="#251e32" stroke-width="2.6" d="M17.2 9.6Q17.2 7.6 18.4 6.6"/><path fill="none" stroke="#a06a3e" stroke-width="1.2" d="M17.2 9.6Q17.2 7.6 18.4 6.6"/><path fill="url(#a)" stroke="#251e32" stroke-width="1.4" d="M17.2 9.8C13.4 7.8 10.9 10.6 11.6 14Q12.2 17.6 14.6 18.6H19.8Q22.2 17.6 22.8 14C23.5 10.6 21 7.8 17.2 9.8Z"/><path fill="none" stroke="#ffe3e0" stroke-width="1.4" d="M13.7 13Q13.8 11.5 15 11.2"/></g><path fill="url(#b)" stroke="#251e32" stroke-width="1.6" d="M4.4 17H27.6L25.8 27.6Q25.4 30 23 30H9Q6.6 30 6.2 27.6Z"/><clipPath id="k"><path d="M5.3 17H26.7L25 27.4Q24.7 29.2 23 29.2H9Q7.3 29.2 7 27.4Z"/></clipPath><g clip-path="url(#k)"><path fill="none" stroke="#7d4720" stroke-width="2.1" d="M5.3 20.4h2.3M10.0 20.4h2.3M14.7 20.4h2.3M19.4 20.4h2.3M24.1 20.4h2.3M3.0 23.4h2.3M7.7 23.4h2.3M12.4 23.4h2.3M17.1 23.4h2.3M21.8 23.4h2.3M26.4 23.4h2.3M5.3 26.4h2.3M10.0 26.4h2.3M14.7 26.4h2.3M19.4 26.4h2.3M24.1 26.4h2.3" transform="translate(0 .5)"/><path fill="none" stroke="#ffd899" stroke-width="1.3" d="M5.3 20.4h2.3M10.0 20.4h2.3M14.7 20.4h2.3M19.4 20.4h2.3M24.1 20.4h2.3M3.0 23.4h2.3M7.7 23.4h2.3M12.4 23.4h2.3M17.1 23.4h2.3M21.8 23.4h2.3M26.4 23.4h2.3M5.3 26.4h2.3M10.0 26.4h2.3M14.7 26.4h2.3M19.4 26.4h2.3M24.1 26.4h2.3"/></g><path fill="none" stroke="#251e32" stroke-width="1.6" d="M4.4 17H27.6L25.8 27.6Q25.4 30 23 30H9Q6.6 30 6.2 27.6Z"/><rect x="2.6" y="14.4" width="26.8" height="4.2" rx="2.1" fill="url(#t)" stroke="#251e32" stroke-width="1.5"/><path fill="none" stroke="#c07f3a" stroke-width="1" d="M9.2 15.4L8 17.6M14.2 15.4L13 17.6M19.2 15.4L18 17.6M24.2 15.4L23 17.6"/><path fill="none" stroke="#fffaf0" stroke-width="1" d="M5 15.9H6.6"/>`,
  // owner 21 Dec: Athlete Profile = the Gym bodyweight figure (img/icons/equip/*/bodyweight.svg, 24 grid scaled to 32) in black, a barbell overhead;
  // a faint white edge under the figure keeps it readable on the dark tiles (it disappears on white)
  lifter: `<defs><clipPath id="c0"><path d="M3.3 7.25H5.6L6.6 10.1L9.65 11.6L8.7 14.65L4.9 11.95Q4.5 11.6 4.4 11.1Z"/></clipPath><linearGradient id="g1" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#8f88a6"/><stop offset=".45" stop-color="#3c3550"/><stop offset="1" stop-color="#17131f"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#2a0838" stop-opacity="0"/><stop offset="1" stop-color="#2a0838" stop-opacity=".42"/></linearGradient><clipPath id="c2"><path d="M3.3 7.25H5.6L6.6 10.1L9.65 11.6L8.7 14.65L4.9 11.95Q4.5 11.6 4.4 11.1Z"/></clipPath><linearGradient id="g3" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#8f88a6"/><stop offset=".45" stop-color="#3c3550"/><stop offset="1" stop-color="#17131f"/></linearGradient><clipPath id="c4"><path d="M8.2 11.2Q12 12 15.8 11.2L16 14Q15.6 16 14.3 18.1L14.2 20.7Q14.2 21.3 13.6 21.3H10.4Q9.8 21.3 9.8 20.7L9.7 18.1Q8.4 16 8 14Z"/></clipPath><linearGradient id="g5" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#8f88a6"/><stop offset=".45" stop-color="#3c3550"/><stop offset="1" stop-color="#17131f"/></linearGradient><clipPath id="c6"><path d="M9.68 8.35A2.32 2.32 0 1 1 14.32 8.35A2.32 2.32 0 1 1 9.68 8.35Z"/></clipPath><linearGradient id="g7" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#8f88a6"/><stop offset=".45" stop-color="#3c3550"/><stop offset="1" stop-color="#17131f"/></linearGradient><clipPath id="c8"><path d="M2.1 6.1H29.9A1.1 1.1 0 0 1 31 7.199999999999999V7.6A1.1 1.1 0 0 1 29.9 8.7H2.1A1.1 1.1 0 0 1 1 7.6V7.199999999999999A1.1 1.1 0 0 1 2.1 6.1Z"/></clipPath><linearGradient id="g9" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c5cddd"/><stop offset="1" stop-color="#737c97"/></linearGradient><clipPath id="c10"><path d="M3.9000000000000004 2.4H4.9A1.3 1.3 0 0 1 6.2 3.7V11.1A1.3 1.3 0 0 1 4.9 12.4H3.9000000000000004A1.3 1.3 0 0 1 2.6 11.1V3.7A1.3 1.3 0 0 1 3.9000000000000004 2.4Z"/></clipPath><linearGradient id="g11" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#f98f8a"/><stop offset=".45" stop-color="#f5444c"/><stop offset="1" stop-color="#b5324b"/></linearGradient><clipPath id="c12"><path d="M27.1 2.4H28.1A1.3 1.3 0 0 1 29.400000000000002 3.7V11.1A1.3 1.3 0 0 1 28.1 12.4H27.1A1.3 1.3 0 0 1 25.8 11.1V3.7A1.3 1.3 0 0 1 27.1 2.4Z"/></clipPath><linearGradient id="g13" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#f98f8a"/><stop offset=".45" stop-color="#f5444c"/><stop offset="1" stop-color="#b5324b"/></linearGradient><clipPath id="c14"><path d="M7.5 5.1H8.1A0.9 0.9 0 0 1 9 6V8.799999999999999A0.9 0.9 0 0 1 8.1 9.7H7.5A0.9 0.9 0 0 1 6.6 8.799999999999999V6A0.9 0.9 0 0 1 7.5 5.1Z"/></clipPath><linearGradient id="g15" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#8f88a6"/><stop offset=".45" stop-color="#3c3550"/><stop offset="1" stop-color="#17131f"/></linearGradient><clipPath id="c16"><path d="M23.9 5.1H24.5A0.9 0.9 0 0 1 25.4 6V8.799999999999999A0.9 0.9 0 0 1 24.5 9.7H23.9A0.9 0.9 0 0 1 23 8.799999999999999V6A0.9 0.9 0 0 1 23.9 5.1Z"/></clipPath><linearGradient id="g17" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#8f88a6"/><stop offset=".45" stop-color="#3c3550"/><stop offset="1" stop-color="#17131f"/></linearGradient></defs><g transform="translate(16 1.6) scale(1.1 1.333) translate(-12 0)"><g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.2"><path d="M3.3 7.25H5.6L6.6 10.1L9.65 11.6L8.7 14.65L4.9 11.95Q4.5 11.6 4.4 11.1Z"/><path transform="translate(24 0) scale(-1 1)" d="M3.3 7.25H5.6L6.6 10.1L9.65 11.6L8.7 14.65L4.9 11.95Q4.5 11.6 4.4 11.1Z"/><path d="M8.2 11.2Q12 12 15.8 11.2L16 14Q15.6 16 14.3 18.1L14.2 20.7Q14.2 21.3 13.6 21.3H10.4Q9.8 21.3 9.8 20.7L9.7 18.1Q8.4 16 8 14Z"/><path d="M9.68 8.35A2.32 2.32 0 1 1 14.32 8.35A2.32 2.32 0 1 1 9.68 8.35Z"/></g><path fill="url(#g1)" d="M3.3 7.25H5.6L6.6 10.1L9.65 11.6L8.7 14.65L4.9 11.95Q4.5 11.6 4.4 11.1Z"/><g clip-path="url(#c0)"><path fill="none" stroke="url(#r)" stroke-width="1.75" d="M3.3 7.25H5.6L6.6 10.1L9.65 11.6L8.7 14.65L4.9 11.95Q4.5 11.6 4.4 11.1Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.05" d="M3.3 7.25H5.6L6.6 10.1L9.65 11.6L8.7 14.65L4.9 11.95Q4.5 11.6 4.4 11.1Z"/><g transform="translate(24 0) scale(-1 1)"><path fill="url(#g3)" d="M3.3 7.25H5.6L6.6 10.1L9.65 11.6L8.7 14.65L4.9 11.95Q4.5 11.6 4.4 11.1Z"/><g clip-path="url(#c2)"><path fill="none" stroke="url(#r)" stroke-width="1.75" d="M3.3 7.25H5.6L6.6 10.1L9.65 11.6L8.7 14.65L4.9 11.95Q4.5 11.6 4.4 11.1Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.05" d="M3.3 7.25H5.6L6.6 10.1L9.65 11.6L8.7 14.65L4.9 11.95Q4.5 11.6 4.4 11.1Z"/></g><path fill="url(#g5)" d="M8.2 11.2Q12 12 15.8 11.2L16 14Q15.6 16 14.3 18.1L14.2 20.7Q14.2 21.3 13.6 21.3H10.4Q9.8 21.3 9.8 20.7L9.7 18.1Q8.4 16 8 14Z"/><g clip-path="url(#c4)"><path fill="none" stroke="url(#r)" stroke-width="1.85" d="M8.2 11.2Q12 12 15.8 11.2L16 14Q15.6 16 14.3 18.1L14.2 20.7Q14.2 21.3 13.6 21.3H10.4Q9.8 21.3 9.8 20.7L9.7 18.1Q8.4 16 8 14Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.05" d="M8.2 11.2Q12 12 15.8 11.2L16 14Q15.6 16 14.3 18.1L14.2 20.7Q14.2 21.3 13.6 21.3H10.4Q9.8 21.3 9.8 20.7L9.7 18.1Q8.4 16 8 14Z"/><path fill="url(#g7)" d="M9.68 8.35A2.32 2.32 0 1 1 14.32 8.35A2.32 2.32 0 1 1 9.68 8.35Z"/><g clip-path="url(#c6)"><path fill="none" stroke="url(#r)" stroke-width="1.75" d="M9.68 8.35A2.32 2.32 0 1 1 14.32 8.35A2.32 2.32 0 1 1 9.68 8.35Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.05" d="M9.68 8.35A2.32 2.32 0 1 1 14.32 8.35A2.32 2.32 0 1 1 9.68 8.35Z"/><path fill="none" stroke="#0f0c16" stroke-width="0.6" opacity="0.75" d="M12 12.6V18.6M9 14.3Q10.5 15.4 12 14.5Q13.5 15.4 15 14.3"/><path fill="none" stroke="#a9a2c0" stroke-width="0.5" opacity="0.9" d="M9.2 13Q10.4 12.8 11.2 13.1M13 13.1Q13.9 12.9 14.8 13"/></g><path fill="url(#g9)" d="M2.1 6.1H29.9A1.1 1.1 0 0 1 31 7.199999999999999V7.6A1.1 1.1 0 0 1 29.9 8.7H2.1A1.1 1.1 0 0 1 1 7.6V7.199999999999999A1.1 1.1 0 0 1 2.1 6.1Z"/><g clip-path="url(#c8)"><path fill="none" stroke="url(#r)" stroke-width="2.1" d="M2.1 6.1H29.9A1.1 1.1 0 0 1 31 7.199999999999999V7.6A1.1 1.1 0 0 1 29.9 8.7H2.1A1.1 1.1 0 0 1 1 7.6V7.199999999999999A1.1 1.1 0 0 1 2.1 6.1Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.3" d="M2.1 6.1H29.9A1.1 1.1 0 0 1 31 7.199999999999999V7.6A1.1 1.1 0 0 1 29.9 8.7H2.1A1.1 1.1 0 0 1 1 7.6V7.199999999999999A1.1 1.1 0 0 1 2.1 6.1Z"/><path fill="url(#g11)" d="M3.9000000000000004 2.4H4.9A1.3 1.3 0 0 1 6.2 3.7V11.1A1.3 1.3 0 0 1 4.9 12.4H3.9000000000000004A1.3 1.3 0 0 1 2.6 11.1V3.7A1.3 1.3 0 0 1 3.9000000000000004 2.4Z"/><g clip-path="url(#c10)"><path fill="none" stroke="url(#r)" stroke-width="2.9" d="M3.9000000000000004 2.4H4.9A1.3 1.3 0 0 1 6.2 3.7V11.1A1.3 1.3 0 0 1 4.9 12.4H3.9000000000000004A1.3 1.3 0 0 1 2.6 11.1V3.7A1.3 1.3 0 0 1 3.9000000000000004 2.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.4" d="M3.9000000000000004 2.4H4.9A1.3 1.3 0 0 1 6.2 3.7V11.1A1.3 1.3 0 0 1 4.9 12.4H3.9000000000000004A1.3 1.3 0 0 1 2.6 11.1V3.7A1.3 1.3 0 0 1 3.9000000000000004 2.4Z"/><path fill="url(#g13)" d="M27.1 2.4H28.1A1.3 1.3 0 0 1 29.400000000000002 3.7V11.1A1.3 1.3 0 0 1 28.1 12.4H27.1A1.3 1.3 0 0 1 25.8 11.1V3.7A1.3 1.3 0 0 1 27.1 2.4Z"/><g clip-path="url(#c12)"><path fill="none" stroke="url(#r)" stroke-width="2.9" d="M27.1 2.4H28.1A1.3 1.3 0 0 1 29.400000000000002 3.7V11.1A1.3 1.3 0 0 1 28.1 12.4H27.1A1.3 1.3 0 0 1 25.8 11.1V3.7A1.3 1.3 0 0 1 27.1 2.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.4" d="M27.1 2.4H28.1A1.3 1.3 0 0 1 29.400000000000002 3.7V11.1A1.3 1.3 0 0 1 28.1 12.4H27.1A1.3 1.3 0 0 1 25.8 11.1V3.7A1.3 1.3 0 0 1 27.1 2.4Z"/><path fill="url(#g15)" d="M7.5 5.1H8.1A0.9 0.9 0 0 1 9 6V8.799999999999999A0.9 0.9 0 0 1 8.1 9.7H7.5A0.9 0.9 0 0 1 6.6 8.799999999999999V6A0.9 0.9 0 0 1 7.5 5.1Z"/><g clip-path="url(#c14)"><path fill="none" stroke="url(#r)" stroke-width="1.8" d="M7.5 5.1H8.1A0.9 0.9 0 0 1 9 6V8.799999999999999A0.9 0.9 0 0 1 8.1 9.7H7.5A0.9 0.9 0 0 1 6.6 8.799999999999999V6A0.9 0.9 0 0 1 7.5 5.1Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.1" d="M7.5 5.1H8.1A0.9 0.9 0 0 1 9 6V8.799999999999999A0.9 0.9 0 0 1 8.1 9.7H7.5A0.9 0.9 0 0 1 6.6 8.799999999999999V6A0.9 0.9 0 0 1 7.5 5.1Z"/><path fill="url(#g17)" d="M23.9 5.1H24.5A0.9 0.9 0 0 1 25.4 6V8.799999999999999A0.9 0.9 0 0 1 24.5 9.7H23.9A0.9 0.9 0 0 1 23 8.799999999999999V6A0.9 0.9 0 0 1 23.9 5.1Z"/><g clip-path="url(#c16)"><path fill="none" stroke="url(#r)" stroke-width="1.8" d="M23.9 5.1H24.5A0.9 0.9 0 0 1 25.4 6V8.799999999999999A0.9 0.9 0 0 1 24.5 9.7H23.9A0.9 0.9 0 0 1 23 8.799999999999999V6A0.9 0.9 0 0 1 23.9 5.1Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.1" d="M23.9 5.1H24.5A0.9 0.9 0 0 1 25.4 6V8.799999999999999A0.9 0.9 0 0 1 24.5 9.7H23.9A0.9 0.9 0 0 1 23 8.799999999999999V6A0.9 0.9 0 0 1 23.9 5.1Z"/>`,
  bowl: `<defs><clipPath id="c0"><path d="M4.8 15Q6.4 10.6 10.8 11.4Q15.2 8.4 19.8 11Q25.2 9.8 27.2 15Z"/></clipPath><linearGradient id="g1" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#a2df86"/><stop offset=".45" stop-color="#5fce45"/><stop offset="1" stop-color="#528d46"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#2a0838" stop-opacity="0"/><stop offset="1" stop-color="#2a0838" stop-opacity=".42"/></linearGradient><clipPath id="c2"><path d="M13.3 12.8A2.3 2.3 0 1 1 17.9 12.8A2.3 2.3 0 1 1 13.3 12.8Z"/></clipPath><linearGradient id="g3" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#f78982"/><stop offset=".45" stop-color="#f23a3e"/><stop offset="1" stop-color="#b32c41"/></linearGradient><clipPath id="c4"><path d="M11 25.6H21V27.6Q21 29.2 19.4 29.2H12.6Q11 29.2 11 27.6Z"/></clipPath><linearGradient id="g5" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#e9b26e"/><stop offset=".45" stop-color="#d9801c"/><stop offset="1" stop-color="#a35a2b"/></linearGradient><clipPath id="c6"><path d="M3 14.8H29A13 12 0 0 1 3 14.8Z"/></clipPath><linearGradient id="g7" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffc676"/><stop offset=".45" stop-color="#ffa42a"/><stop offset="1" stop-color="#bc7234"/></linearGradient></defs><path fill="none" stroke="#b6b1c8" stroke-width="1.9" d="M12.6 8.6c0-2 1.6-2.7 1.6-4.9M18.4 8.6c0-2 1.6-2.7 1.6-4.9"/><path fill="url(#g1)" d="M4.8 15Q6.4 10.6 10.8 11.4Q15.2 8.4 19.8 11Q25.2 9.8 27.2 15Z"/><g clip-path="url(#c0)"><path fill="none" stroke="#2c8a3a" stroke-width="1.1" d="M9 13.8Q10 12.6 11.6 12.8M20.6 13.4Q22 12.2 23.8 13"/><path fill="none" stroke="url(#r)" stroke-width="3" d="M4.8 15Q6.4 10.6 10.8 11.4Q15.2 8.4 19.8 11Q25.2 9.8 27.2 15Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.5" d="M4.8 15Q6.4 10.6 10.8 11.4Q15.2 8.4 19.8 11Q25.2 9.8 27.2 15Z"/><path fill="url(#g3)" d="M13.3 12.8A2.3 2.3 0 1 1 17.9 12.8A2.3 2.3 0 1 1 13.3 12.8Z"/><g clip-path="url(#c2)"><path fill="none" stroke="url(#r)" stroke-width="2.1" d="M13.3 12.8A2.3 2.3 0 1 1 17.9 12.8A2.3 2.3 0 1 1 13.3 12.8Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.2" d="M13.3 12.8A2.3 2.3 0 1 1 17.9 12.8A2.3 2.3 0 1 1 13.3 12.8Z"/><path fill="url(#g5)" d="M11 25.6H21V27.6Q21 29.2 19.4 29.2H12.6Q11 29.2 11 27.6Z"/><g clip-path="url(#c4)"><path fill="none" stroke="url(#r)" stroke-width="2.9" d="M11 25.6H21V27.6Q21 29.2 19.4 29.2H12.6Q11 29.2 11 27.6Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.4" d="M11 25.6H21V27.6Q21 29.2 19.4 29.2H12.6Q11 29.2 11 27.6Z"/><path fill="url(#g7)" d="M3 14.8H29A13 12 0 0 1 3 14.8Z"/><g clip-path="url(#c6)"><path fill="#fff0c0" opacity="0.65" d="M2 16.4H30V17.9H2Z"/><path fill="#a83f16" opacity="0.42" d="M30 17Q24 25.6 9 24L13 28H22Z"/><path fill="none" stroke="url(#r)" stroke-width="3.15" d="M3 14.8H29A13 12 0 0 1 3 14.8Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.65" d="M3 14.8H29A13 12 0 0 1 3 14.8Z"/><path fill="none" stroke="#fffdf3" stroke-width="1.8" d="M7 19.6Q8 22 10.4 23.6"/>`,
  // the app's own supplement pill (img/icons/food/caps.svg, the red 'own' half as on the Supplements page)
  caps: `<defs><linearGradient id="g0" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#fd8c98"/><stop offset=".45" stop-color="#fb3f63"/><stop offset="1" stop-color="#b92f5a"/></linearGradient><clipPath id="c1"><path d="M9 10A7 7 0 0 1 23 10V22A7 7 0 0 1 9 22Z"/></clipPath><linearGradient id="g2" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#fff3de"/><stop offset="1" stop-color="#c9b4bc"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#2a0838" stop-opacity="0"/><stop offset="1" stop-color="#2a0838" stop-opacity=".42"/></linearGradient></defs><g transform="rotate(42 16 16)"><path fill="url(#g2)" d="M9 10A7 7 0 0 1 23 10V22A7 7 0 0 1 9 22Z"/><g clip-path="url(#c1)"><path fill="url(#g0)" d="M8 16V2H24V16Z"/><path fill="#5a1450" opacity="0.26" d="M19.6 2Q21.4 27 10.4 27Q20 34 24 22V6Z"/><path fill="none" stroke="url(#r)" stroke-width="3.15" d="M9 10A7 7 0 0 1 23 10V22A7 7 0 0 1 9 22Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.65" d="M9 10A7 7 0 0 1 23 10V22A7 7 0 0 1 9 22Z"/><path fill="none" stroke="#251e32" stroke-width="1.35" d="M9 16H23"/><path fill="none" stroke="#fffdf3" stroke-width="1.9" d="M12 11.4Q11.8 8.2 14.2 7"/><path fill="none" stroke="#fff" stroke-width="1.3" opacity="0.9" d="M12 19V22.4"/></g>`,
  medal: `<defs><clipPath id="c0"><path d="M24.8 2.8H18.8L13.8 13.6L19.6 15.8Z"/></clipPath><linearGradient id="g1" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#f18a86"/><stop offset=".45" stop-color="#e63c44"/><stop offset="1" stop-color="#ac2d45"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#2a0838" stop-opacity="0"/><stop offset="1" stop-color="#2a0838" stop-opacity=".42"/></linearGradient><clipPath id="c2"><path d="M7.2 2.8H13.2L18.2 13.6L12.4 15.8Z"/></clipPath><linearGradient id="g3" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#a2abe9"/><stop offset=".45" stop-color="#5f74f0"/><stop offset="1" stop-color="#5252b7"/></linearGradient><clipPath id="c4"><path d="M8 20.8A8 8 0 1 1 24 20.8A8 8 0 1 1 8 20.8Z"/></clipPath><linearGradient id="g5" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#fff3ae"/><stop offset=".45" stop-color="#f8c332"/><stop offset="1" stop-color="#c07a10"/></linearGradient><linearGradient id="g6" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#f5b524"/><stop offset=".45" stop-color="#ffd75a"/><stop offset="1" stop-color="#ffeaa0"/></linearGradient><clipPath id="c7"><path d="M16 16.6L17.25 19.5L20.4 19.8L18 21.9L18.7 25L16 23.35L13.3 25L14 21.9L11.6 19.8L14.75 19.5Z"/></clipPath><linearGradient id="g8" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#fff3b0"/><stop offset="1" stop-color="#f0b030"/></linearGradient></defs><path fill="url(#g1)" d="M24.8 2.8H18.8L13.8 13.6L19.6 15.8Z"/><g clip-path="url(#c0)"><path fill="none" stroke="#ffd0cc" stroke-width="1.2" d="M21.8 2L16.6 15"/><path fill="none" stroke="url(#r)" stroke-width="3" d="M24.8 2.8H18.8L13.8 13.6L19.6 15.8Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.5" d="M24.8 2.8H18.8L13.8 13.6L19.6 15.8Z"/><path fill="url(#g3)" d="M7.2 2.8H13.2L18.2 13.6L12.4 15.8Z"/><g clip-path="url(#c2)"><path fill="none" stroke="#d5dcff" stroke-width="1.2" d="M10.2 2L15.4 15"/><path fill="none" stroke="url(#r)" stroke-width="3" d="M7.2 2.8H13.2L18.2 13.6L12.4 15.8Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.5" d="M7.2 2.8H13.2L18.2 13.6L12.4 15.8Z"/><path fill="url(#g5)" d="M8 20.8A8 8 0 1 1 24 20.8A8 8 0 1 1 8 20.8Z"/><g clip-path="url(#c4)"><path fill="#a8620c" opacity="0.55" d="M10.2 20.8A5.8 5.8 0 1 1 21.8 20.8A5.8 5.8 0 1 1 10.2 20.8Z"/><path fill="none" stroke="url(#r)" stroke-width="3.15" d="M8 20.8A8 8 0 1 1 24 20.8A8 8 0 1 1 8 20.8Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.65" d="M8 20.8A8 8 0 1 1 24 20.8A8 8 0 1 1 8 20.8Z"/><path fill="url(#g6)" d="M10.8 21A5.2 5.2 0 1 1 21.2 21A5.2 5.2 0 1 1 10.8 21Z"/><path fill="url(#g8)" d="M16 16.6L17.25 19.5L20.4 19.8L18 21.9L18.7 25L16 23.35L13.3 25L14 21.9L11.6 19.8L14.75 19.5Z"/><g clip-path="url(#c7)"><path fill="none" stroke="url(#r)" stroke-width="1.5" d="M16 16.6L17.25 19.5L20.4 19.8L18 21.9L18.7 25L16 23.35L13.3 25L14 21.9L11.6 19.8L14.75 19.5Z"/></g><path fill="none" stroke="#251e32" stroke-width="0.9" d="M16 16.6L17.25 19.5L20.4 19.8L18 21.9L18.7 25L16 23.35L13.3 25L14 21.9L11.6 19.8L14.75 19.5Z"/><path fill="none" stroke="#fffdf3" stroke-width="1.5" d="M10.2 18.6Q11 16.2 13 15.1"/>`,
  podium: `<defs><clipPath id="c0"><path d="M16 1.6L17.9 5.9L22.5 6.3L19 9.4L20.1 14L16 11.5L11.9 14L13 9.4L9.5 6.3L14.1 5.9Z"/></clipPath><linearGradient id="g1" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#fff3ae"/><stop offset=".45" stop-color="#f8c332"/><stop offset="1" stop-color="#c07a10"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#2a0838" stop-opacity="0"/><stop offset="1" stop-color="#2a0838" stop-opacity=".42"/></linearGradient><clipPath id="c2"><path d="M2.8 20.6Q2.8 19 4.4 19H12V29H4.4Q2.8 29 2.8 27.4Z"/></clipPath><linearGradient id="g3" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c5cddd"/><stop offset="1" stop-color="#737c97"/></linearGradient><clipPath id="c4"><path d="M20 22H27.6Q29.2 22 29.2 23.6V27.4Q29.2 29 27.6 29H20Z"/></clipPath><linearGradient id="g5" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#e6ae80"/><stop offset=".45" stop-color="#d47a3a"/><stop offset="1" stop-color="#a0563f"/></linearGradient><clipPath id="c6"><path d="M11 17.6Q11 15.8 12.8 15.8H19.2Q21 15.8 21 17.6V29H11Z"/></clipPath><linearGradient id="g7" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#fff3ae"/><stop offset=".45" stop-color="#f8c332"/><stop offset="1" stop-color="#c07a10"/></linearGradient></defs><path fill="url(#g1)" d="M16 1.6L17.9 5.9L22.5 6.3L19 9.4L20.1 14L16 11.5L11.9 14L13 9.4L9.5 6.3L14.1 5.9Z"/><g clip-path="url(#c0)"><path fill="none" stroke="url(#r)" stroke-width="2.5" d="M16 1.6L17.9 5.9L22.5 6.3L19 9.4L20.1 14L16 11.5L11.9 14L13 9.4L9.5 6.3L14.1 5.9Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.4" d="M16 1.6L17.9 5.9L22.5 6.3L19 9.4L20.1 14L16 11.5L11.9 14L13 9.4L9.5 6.3L14.1 5.9Z"/><path fill="url(#g3)" d="M2.8 20.6Q2.8 19 4.4 19H12V29H4.4Q2.8 29 2.8 27.4Z"/><g clip-path="url(#c2)"><path fill="none" stroke="url(#r)" stroke-width="3.1" d="M2.8 20.6Q2.8 19 4.4 19H12V29H4.4Q2.8 29 2.8 27.4Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.6" d="M2.8 20.6Q2.8 19 4.4 19H12V29H4.4Q2.8 29 2.8 27.4Z"/><path fill="url(#g5)" d="M20 22H27.6Q29.2 22 29.2 23.6V27.4Q29.2 29 27.6 29H20Z"/><g clip-path="url(#c4)"><path fill="none" stroke="url(#r)" stroke-width="3.1" d="M20 22H27.6Q29.2 22 29.2 23.6V27.4Q29.2 29 27.6 29H20Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.6" d="M20 22H27.6Q29.2 22 29.2 23.6V27.4Q29.2 29 27.6 29H20Z"/><path fill="url(#g7)" d="M11 17.6Q11 15.8 12.8 15.8H19.2Q21 15.8 21 17.6V29H11Z"/><g clip-path="url(#c6)"><path fill="none" stroke="url(#r)" stroke-width="3.1" d="M11 17.6Q11 15.8 12.8 15.8H19.2Q21 15.8 21 17.6V29H11Z"/></g><path fill="none" stroke="#251e32" stroke-width="1.6" d="M11 17.6Q11 15.8 12.8 15.8H19.2Q21 15.8 21 17.6V29H11Z"/><path fill="none" stroke="#8f5408" stroke-width="1.6" d="M14.8 20.2L16.3 19.2V25"/><path fill="none" stroke="#fffdf3" stroke-width="1.4" d="M5.2 21.8V24"/>`
};
const CICON_URI = {};
const colorIcon = (k, size) => { if(!CICON[k]) return ''; const s = size || 22;
  const u = CICON_URI[k] || (CICON_URI[k] = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" stroke-linecap="round" stroke-linejoin="round">${CICON[k]}</svg>`));
  return `<img class="cicon" src="${u}" width="${s}" height="${s}" alt="" aria-hidden="true" decoding="async">`; };

/* seven-segment timer face (Patch 14, #15): one helper for the workout clock and the rest timer. Unlit segments sit faint behind every digit,
   lit ones take the theme colour (black in Light). Pure SVG, no font; setDigits() redraws only when the text changes. */
const SEGP = { a:'1.1,.95 2.05,0 7.95,0 8.9,.95 7.95,1.9 2.05,1.9', b:'9.05,1.1 10,2.05 10,7.95 9.05,8.9 8.1,7.95 8.1,2.05', c:'9.05,9.15 10,10.1 10,16 9.05,16.95 8.1,16 8.1,10.1',
  d:'1.1,17.05 2.05,16.1 7.95,16.1 8.9,17.05 7.95,18 2.05,18', e:'.95,9.15 1.9,10.1 1.9,16 .95,16.95 0,16 0,10.1', f:'.95,1.1 1.9,2.05 1.9,7.95 .95,8.9 0,7.95 0,2.05', g:'1.1,9 2.05,8.05 7.95,8.05 8.9,9 7.95,9.95 2.05,9.95' };
const SEGD = { 0:'abcdef', 1:'bc', 2:'abdeg', 3:'abcdg', 4:'bcfg', 5:'acdfg', 6:'acdefg', 7:'abc', 8:'abcdefg', 9:'abcdfg' };
function segSvg(text){
  let x = 0, o = '';
  for(const c of String(text).replace(/^(\d):/, '0$1:')){   // a clock: the first group always has two digits (8:15 → 08:15, 1:05:09 → 01:05:09)
    if(c === ':'){ o += `<rect class="sgo" x="${x + 1.2}" y="5.2" width="1.8" height="1.8"/><rect class="sgo" x="${x + 1.2}" y="11" width="1.8" height="1.8"/>`; x += 4.2; continue; }
    const lit = SEGD[c] || '';
    for(const k in SEGP) o += `<polygon class="${lit.includes(k) ? 'sgo' : 'sgf'}" points="${SEGP[k]}" transform="translate(${x} 0)"/>`;
    x += 11.4; }
  return `<svg class="sg7" viewBox="0 0 ${(x - 1).toFixed(1)} 18" aria-hidden="true">${o}</svg>`; }
function setDigits(el, text){ if(!el || el.dataset.v === text) return; const was = el.dataset.v || ''; el.dataset.v = text; el.setAttribute('aria-label', text);
  // owner H5.5: the workout clock passing one hour (59:59 -> 01:00:00): the box eases wider while the old digits stay put and the new hour digits
  // slide in from the box's left edge (transform only, clipped by the box; no fade); 760 ms. Other clocks and Reduce Motion simply redraw.
  const grow = el.id === 'sesClock' && was && text.length > was.length && el.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const w0 = grow ? el.getBoundingClientRect().width : 0, row = grow && el.closest('.dkrow1'), sib = row ? [...row.children].filter(c => !c.contains(el)) : [], x0 = sib.map(c => c.getBoundingClientRect().left);
  el.innerHTML = segSvg(text); if(!grow) return;
  const w1 = el.getBoundingClientRect().width, d = w1 - w0, svg = el.firstElementChild, E = 'cubic-bezier(.32,0,.12,1)'; if(d <= 0 || !svg) return;
  el.style.overflow = 'hidden';
  el.animate([{ clipPath: `inset(0 ${d}px 0 0 round 11px)` }, { clipPath: 'inset(0 0 0 0 round 11px)' }], { duration: 760, easing: E });
  // whatever sits beside it and was pushed over (the workout name and dots) glides there instead of jumping; things that did not move stay still
  sib.forEach((c, i) => { const dx = x0[i] - c.getBoundingClientRect().left; if(Math.abs(dx) > .5) c.animate([{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }], { duration: 760, easing: E }); });
  svg.animate([{ transform: `translateX(${-d}px)` }, { transform: 'translateX(0)' }], { duration: 760, easing: E }).onfinish = () => { el.style.overflow = ''; }; }
const BACK_SVG = svgIcon('back', 28, 2.4);   // every back control is this plain arrow (no box)

// ---------- sliding pills (canvas Main.dc.html): every selector has one knob that glides to the chosen button ----------
// Works for main pills (.mpill), secondary pills (.seg) and the bottom bar (.rail, 52×44 bubble). Whatever code toggles
// .on on a button, the knob follows: one observer watches class changes and re-rendered selectors.
// ---------- Settings › Customize › Units (0.6.9): body weight kg/lb, height cm/ft-in, food g/oz. Everything is stored metric;
// only what you see and type changes. (Lifting weights stay in kg for now.)
const UN = () => ({ w: 'kg', h: 'cm', f: 'g', ...((typeof ui === 'object' && ui && ui.units) || {}) });
const LB = 2.20462, OZ = 28.3495;
// V3: ONE formatter for every time you read. Stored times stay "HH:MM" (nothing saved changes); only what is shown does.
// ui.timeFmt (device setting, Settings › Customize › Time Format): 'system' (default: the phone's own 12 / 24 hour choice) | '12' | '24'.
function clock24(){ const m = (typeof ui === 'object' && ui && ui.timeFmt); if(m === '24') return true; if(m === '12') return false;
  let hc; try{ hc = new Intl.DateTimeFormat([], { hour: 'numeric' }).resolvedOptions().hourCycle; }catch(e){} return hc === 'h23' || hc === 'h24'; }
function fmtClock(v){ const m = /^(\d{1,2}):(\d{2})/.exec(v || ''); if(!m) return ''; const h24 = clock24();
  return new Date(2000, 0, 1, +m[1], +m[2]).toLocaleTimeString(lang === 'el' ? 'el-GR' : h24 ? 'en-GB' : 'en-US', { hour: h24 ? '2-digit' : 'numeric', minute: '2-digit', hourCycle: h24 ? 'h23' : 'h12' }); }
function syncClocks(){ document.querySelectorAll('.wptime input').forEach(i => { const sp = i.closest('.wptime').firstElementChild; if(sp && sp !== i) sp.textContent = fmtClock(i.value) || '--:--'; }); }
const bwU = () => UN().w === 'lb' ? 'lb' : 'kg';
const bwOut = kg => kg == null || kg === '' ? '' : UN().w === 'lb' ? Math.round(+kg * LB * 10) / 10 : Math.round(+kg * 10) / 10;
const bwIn = v => UN().w === 'lb' ? +v / LB : +v;
const hOut = cm => { if(!cm) return ''; if(UN().h !== 'ft') return cm; const inch = Math.round(cm / 2.54); return `${Math.floor(inch / 12)}'${inch % 12}`; };
const hIn = v => { if(UN().h !== 'ft') return +v; const m = String(v).match(/(\d+)\D+(\d+)/); if(m) return (+m[1] * 12 + +m[2]) * 2.54; const n = +v; return n > 0 && n < 9 ? n * 12 * 2.54 : n * 2.54; };

// ---------- Settings › Theme (canvas ThemeMenu.dc.html): Dark / Light / Automatic + nine accent presets on one neutral grey base ----------
// [id, name, dark accent, dark text-on-accent, light accent, light text-on-accent, light accent-as-text (≥ 4.5:1 on the Light page)]. A device setting (ui.theme), not synced.
// Special Looks (Petros, 8 Dec 2026): ten more entries carry [7] = their one fixed look ('dark' / 'light', Dark / Light / Automatic don't apply) and [8] = the strings key
// of their name. They also change the page, card and line colours (theme.css :root[data-look]) and draw their own slow gradient haze behind the pages (#bgfx).
const THEMES = [
  ['lime', 'Lime', '#c8f53a', '#0f1113', '#8cbb0d', '#0f1113', '#476300'], ['ocean', 'Ocean', '#40d9e6', '#061316', '#087f8c', '#ffffff', '#095f69'],
  ['sunset', 'Sunset', '#ff9150', '#1a0d06', '#ea6a2a', '#1a0d06', '#a3400d'], ['violet', 'Violet', '#b8a1ff', '#120d22', '#7355ea', '#ffffff', '#5a3fd0'],
  ['mono', 'Mono', '#f1f3f5', '#0a0a0b', '#1d1f22', '#f4f4f5', '#1d1f22'], ['red', 'Racing Red', '#ff5454', '#1a0606', '#d42a2a', '#ffffff', '#ad1d1d'],
  ['gold', 'Gold', '#f5c750', '#1a1306', '#c28d08', '#1a1306', '#7b5700'], ['mint', 'Mint', '#5ce8b4', '#04170f', '#14a572', '#04170f', '#096946'],
  ['pink', 'Soft Pink', '#ff9fc8', '#2a0a18', '#cf3c7f', '#ffffff', '#a3255c'],
  // Special Looks: [7] fixed look, [8] name key, [9] page colour (phone status bar tint)
  ['kyoto', 'Kyoto Dusk', '#ff9a52', '#1a0d06', '#ea6a2a', '#1a0d06', '#a3400d', 'dark', 'thKyoto', '#0a1029'],
  ['moon', 'Moon Haze', '#cfd8e8', '#10141b', '#3b4a63', '#ffffff', '#34425a', 'light', 'thMoon', '#d8dce4'],
  ['plum', 'Plum Ember', '#5fd0d6', '#061a1c', '#0f7f88', '#ffffff', '#0b5f66', 'dark', 'thPlum', '#1a0a16'],
  ['lowtide', 'Low Tide', '#7fd6dc', '#06191b', '#0e6f7a', '#ffffff', '#0b5b64', 'light', 'thLowTide', '#dce9e7'],
  ['aurora', 'Aurora Field', '#7ee59a', '#05180c', '#1e9a4c', '#ffffff', '#127a3a', 'dark', 'thAurora', '#06110d'],
  ['lantern', 'Lantern Dusk', '#f5c66e', '#1a1306', '#b8861c', '#1a1306', '#7b5700', 'dark', 'thLantern', '#141626'],
  ['carbon', 'Carbon Fibre', '#9fdcff', '#07151d', '#1d6f96', '#ffffff', '#15587a', 'dark', 'thCarbon', '#0b0c0e'],
  ['topo', 'Summit Lines', '#ff9b7a', '#1f0b04', '#c4471f', '#ffffff', '#862c0c', 'dark', 'thTopo', '#07171c'],
  ['space', 'Deep Space', '#c3adff', '#130c26', '#7355ea', '#ffffff', '#5a3fd0', 'dark', 'thSpace', '#080714'],
  ['dunes', 'Sand Dunes', '#7fd0a2', '#06170d', '#2f6b4a', '#ffffff', '#2a5f42', 'light', 'thDunes', '#ebe4d8'] ];
const THEME_WARM = ['sunset', 'red', 'gold', 'pink', 'kyoto', 'lantern', 'topo'];   // "Ready" muscles use green in these so they don't look like "Sore"
// owner 31 Dec 2026: four looks left the app (Red Horizon, Shrine Gate, Kelp Forest, Persimmon Haze). A phone or backup that still has one saved shows the closest look
// that stayed; the saved value itself is left alone. index.html carries the same map for the first paint.
const THEME_GONE = { horizon: 'plum', shrine: 'plum', kelp: 'aurora', persimmon: 'dunes' };
const themeName = p => p[8] ? t(p[8]) : p[1];
function themeNow(){ const th = (typeof ui === 'object' && ui && ui.theme) || {}, mode = ['dark', 'light', 'auto'].includes(th.mode) ? th.mode : 'auto', p = THEMES.find(x => x[0] === (THEME_GONE[th.preset] || th.preset)) || THEMES[0];
  return { mode, p, fixed: !!p[7], icons: !p[7] && th.icons !== 'off', look: p[7] || (mode === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : mode) }; }
// 0.7.9.2: the icon on the selected-tab marker uses whichever of the theme's text-on-accent, white or near-black reads best (≥ 4.5:1) on the accent
const lumHex = c => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(parseInt(c.slice(1, 3), 16)) + .7152 * f(parseInt(c.slice(3, 5), 16)) + .0722 * f(parseInt(c.slice(5, 7), 16)); };
const contrastHex = (a, b) => { const x = lumHex(a), y = lumHex(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
function bestOn(acc){ return contrastHex(acc, '#000000') >= contrastHex(acc, '#ffffff') ? '#000000' : '#ffffff'; }   // letters on a coloured button: pure black or pure white, whichever reads better
// Background behind the pages (#bgfx, one fixed layer under everything, pointer-events none, transform-only motion, paused with the app in the background and
// with Reduce Motion): the normal themes get faint line icons that float up in about 40 s (owner 31 Dec 2026: 3.5 times faster than before; Settings › Theme ›
// Background Icons, on unless turned off); a Special Look gets its own still colour haze and its texture, which drifts while a stronger wave of it rolls through (.bgtex, .bgwave), never the icons.
const BGFX_IC = ['band', 'barbell', 'bench', 'bodyweight', 'boxing-glove', 'bread', 'cable', 'caps', 'dairy', 'drink', 'dumbbell', 'fish', 'fruit', 'gym-bag', 'heart-rate', 'kettlebell', 'machine', 'mat', 'meal', 'meat', 'nuts', 'oil', 'plate', 'pull-up-rings', 'rice', 'rope', 'scale', 'shaker', 'shoe', 'stopwatch', 'sweets', 'timer', 'treadmill', 'trophy', 'veg'];
function bgfxIcons(){ let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }, out = [], N = 30;   // Icon kit v2.0: the 35 grey icons at random spots, each drifting up and turning once, forever
  const ks = BGFX_IC.slice(); for(let i = ks.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [ks[i], ks[j]] = [ks[j], ks[i]]; }
  for(let i = 0; i < N; i++){ const k = ks[i % ks.length], sz = Math.round(30 + rnd() * 22), up = Math.round(32 + rnd() * 20), ro = Math.round(40 + rnd() * 34), ys = Math.round(rnd() * 100);
    out.push(`<span style="left:${(rnd() * 94).toFixed(1)}%;--ys:${ys}vh;animation-duration:${up}s;animation-delay:-${Math.round(rnd() * up)}s"><img src="img/bg/gray/${k}.svg" width="${sz}" height="${sz}" alt="" decoding="async" style="animation-duration:${ro}s;animation-delay:-${Math.round(rnd() * ro)}s;animation-direction:${rnd() < .5 ? 'normal' : 'reverse'}"></span>`); }
  return out.join(''); }
function applyBgfx(kind){ let el = document.getElementById('bgfx'); const r = document.documentElement;
  r.classList.toggle('bgfx', !!kind); if(!kind){ if(el) el.remove(); sesBgfx(null); return; }
  if(!el){ el = document.createElement('div'); el.id = 'bgfx'; el.setAttribute('aria-hidden', 'true'); document.body.prepend(el); }
  if(el.dataset.k === kind) return; el.dataset.k = kind; el.className = kind === 'icons' ? 'bgicons' : 'bglook';
  el.innerHTML = kind === 'icons' ? bgfxIcons() : '<i class="bgh h1"></i><i class="bgh h2"></i><i class="bgh h3"></i><i class="bgtex"><b></b></i><i class="bgwave"><b></b></i>'; sesBgfx(el); }
// owner 21 Dec 2026, glass exercise cards: the live workout window is solid (so pulling it down shows the page under it), so it carries its own still copy of the
// background (.sesbg, first child of the window, under everything in it); the exercise cards and timer card are see-through glass over it (css/workout.css). Held still: no drift
// behind the cards while you train, nothing redrawn every frame.
function sesBgfx(src){ const sh = document.querySelector('#ovSession>.sheet'); if(!sh) return; let m = sh.querySelector(':scope>.sesbg');
  if(!src){ if(m) m.remove(); return; }
  if(!m){ m = document.createElement('div'); m.setAttribute('aria-hidden', 'true'); sh.prepend(m); }
  if(m.dataset.k === src.dataset.k) return; m.dataset.k = src.dataset.k; m.className = 'sesbg ' + src.className; m.innerHTML = src.innerHTML; }
function applyTheme(){
  const { p, look, fixed, icons } = themeNow(), L = look === 'light', mono = p[0] === 'mono', r = document.documentElement, set = (k, v) => r.style.setProperty(k, v);
  r.setAttribute('data-theme', look); document.querySelectorAll('img[data-eqi]').forEach(im => { const u = 'img/icons/equip/' + (look === 'light' ? 'light' : 'dark') + '/' + im.dataset.eqi + '.svg'; if(im.getAttribute('src') !== u) im.setAttribute('src', u); }); if(fixed) r.setAttribute('data-look', p[0]); else r.removeAttribute('data-look');
  set('--t-accent', L ? p[4] : p[2]); set('--t-on', L ? p[5] : p[3]); set('--t-knob-on', bestOn(L ? p[4] : p[2])); set('--t-accent-ink', L ? p[6] : p[2]);
  set('--t-accent-hi', p[2]);                                                   // owner 2026-12-15: the bright shade, for the coaches' glowing visor eyes (dark glass in both looks)
  set('--t-toast-act', L ? (mono ? '#ffffff' : p[2]) : p[6]);              // toast is near-black in Light (bright accent), near-white in Dark (dark ink)
  set('--t-mp-text', mono ? (L ? '#ffffff' : '#0a0a0b') : p[2]);                 // the main pill keeps the bright accent (on black in Light)
  set('--t-mp-stroke', !L && !mono ? '1.2px #0b0d0f' : '0');
  set('--t-ready', THEME_WARM.includes(p[0]) ? 'var(--t-done)' : 'var(--t-accent)');
  const m = document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content', p[9] || (L ? '#e2e3e6' : '#000000'));
  if(document.body) applyBgfx(fixed ? p[0] : icons ? 'icons' : '');
  pillsAll && pillsAll();
}
function drawTheme(){
  const { mode, p, look, fixed, icons } = themeNow(), L = look === 'light';
  setSeg('#thMode', fixed ? '' : mode); $('thNote').textContent = fixed ? t('thFixedNote', { n: themeName(p) }) : t(mode === 'auto' ? 'thAutoNote' : 'thLightNote');
  setSeg('#thBar', ((typeof ui === 'object' && ui && ui.theme) || {}).bar === 'solid' ? 'solid' : 'clear');   // 0.7.10.7: read at start-up by index.html
  $('thSw').innerHTML = THEMES.filter(x => !x[7]).map(x => `<button type="button" data-preset="${x[0]}" class="${x[0] === p[0] ? 'on' : ''}" style="--sw:${L ? x[4] : x[2]}" aria-label="${x[1]}" aria-pressed="${x[0] === p[0]}"><i></i><span>${x[1]}</span></button>`).join('');
  $('thLooks').innerHTML = THEMES.filter(x => x[7]).map(x => `<button type="button" data-preset="${x[0]}" class="lk-${x[0]}${x[7] === 'light' ? ' lt' : ''}${x[0] === p[0] ? ' on' : ''}" aria-pressed="${x[0] === p[0]}"><span>${esc(themeName(x))}</span></button>`).join('');
  document.querySelectorAll('#ovTheme .thic').forEach(e => e.classList.toggle('hide', fixed)); setSeg('#thIcons', icons ? 'on' : 'off');
  const v = $('sThemeVal'); if(v) v.textContent = fixed ? themeName(p) : `${t({ dark: 'thDark', light: 'thLight', auto: 'thAuto' }[mode])} · ${p[1]}`;
}
// ---------- 0.6.9.3: what the app is used for — "mainly gym work" puts Gym Buddy first (nothing is hidden) ----------
// Petros: Inventory (the old Fridge) and Groceries live in the Food Library, as two pills of its carousel; there is no Kitchen tab.
// Settings › Tabs › Inventory off (ui.noKitchen, the same saved switch as before): the two pills and hub tiles stay, greyed out, and
// nothing opens them; the app and the AI see an empty fridge, as before. Recipes always live in Food Library.
const kitchenOn = () => !ui.noKitchen;
// The user's own order (ui.tabs, set by holding the bar: railSort() below) wins over the Settings choice. A broken or old list is repaired
// when read: unknown names are left out, missing tabs go to the end.
function tabOrder(){
  const def = ui.gymFirst ? ['gym', 'today', 'food', 'profile'] : ['today', 'gym', 'food', 'profile'], own = Array.isArray(ui.tabs) ? ui.tabs : [];
  return [...new Set([...own.filter(k => def.includes(k)), ...def])]; }
function drawTabs(){
  TABS.splice(0, TABS.length, ...tabOrder());
  const bar = $('rail'); if(bar) TABS.forEach(k => { const b = bar.querySelector(`[data-tab="${k}"]`); if(b) bar.append(b); });
  if($('sUse')) setSeg('#sUse', ui.tabs ? '' : ui.gymFirst ? 'gym' : 'both');   // an order of your own: neither choice is lit
}
function applyTabOrder(){
  drawTabs();
  if($('sKitchen')){ $('sKitchen').checked = kitchenOn();   // the switch for My Fridge + Shopping: not shown while both are hidden (config.js LIB_HIDDEN)
    const off = !libShown('fridge') && !libShown('groc'), row = $('sKitchen').closest('label'); if(row){ row.classList.toggle('hide', off); const h = row.nextElementSibling; if(h && h.dataset.t === 'kitchenSwSub') h.classList.toggle('hide', off); } }
  if(typeof FOOD_CAR === 'object' && FOOD_CAR.refresh) FOOD_CAR.refresh();
  if(typeof renderFoodHub === 'function' && $('fhFoods')) renderFoodHub();
  if(typeof pillsAll === 'function') pillsAll();
}
const fabBtn = (icon, label) => `<span class="fabic">${svgIcon(icon, 18, 2.4)}</span>${esc(label)}`;   // main button: line icon before the text
const homeHash = () => '#' + TAB_ROOT[TABS[0]];
function setTheme(ch){ ui.theme = { ...(ui.theme || {}), ...ch }; saveUI(); applyTheme(); drawTheme(); if(location.hash.slice(1) === 'gym-rec' && typeof renderRecovery === 'function') renderRecovery(); }
// Special Looks: picking one remembers the colour theme you had (ui.theme.prev); tapping Dark / Light / Automatic while on one goes back to that colour
function pickPreset(id){ const { p, fixed } = themeNow(), to = THEMES.find(x => x[0] === id); if(!to) return; setTheme(to[7] && !fixed ? { preset: id, prev: p[0] } : { preset: id }); }
function pickMode(mode){ const th = ui.theme || {}; setTheme(themeNow().fixed ? { mode, preset: (THEMES.find(x => x[0] === th.prev && !x[7]) || THEMES[0])[0] } : { mode }); }
try{ matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if(themeNow().mode === 'auto') setTheme({}); }); }catch(e){}

// 0.7.4.0.5: every .ibtn (info button) shows the info line icon in a round chip (layout.css .ibtn); a leftover text glyph is replaced
function ibtnFill(root){ (root.matches && root.matches('.ibtn') ? [root] : []).concat([...(root.querySelectorAll ? root.querySelectorAll('.ibtn') : [])])
  .forEach(b => { if(!b.querySelector('svg')) b.innerHTML = svgIcon('info', 18); }); }
document.addEventListener('DOMContentLoaded', () => ibtnFill(document));

// Low Power Mode (owner 24 Dec 2026): the drifting background (60 slow animations, about 7 px a second) holds still while something scrolls or is dragged, too
// briefly to notice, so the scroll gets the phone's whole frame budget (theme.css #bgfx.hold)
function bgHold(){ const b = $('bgfx'); if(!b) return; if(!bgHold.tm) b.classList.add('hold'); clearTimeout(bgHold.tm); bgHold.tm = setTimeout(() => { bgHold.tm = 0; const e = $('bgfx'); if(e) e.classList.remove('hold'); }, 250); }
document.addEventListener('scroll', bgHold, { capture: true, passive: true });
// 0.7.9: pages and windows get .scrolled once their content moves, so the pinned back arrow shows its round backing (theme.css)
document.addEventListener('scroll', e => { const el = e.target; if(el.nodeType === 1 && el.matches('section.page,.overlay .sheet')) el.classList.toggle('scrolled', el.scrollTop > 6); }, { capture: true, passive: true });

// Owner 21 Dec 2026: the tab pills at the top tuck away while you scroll down and come back as soon as you scroll up a little, at the top,
// or when you tap the title. Pages: the pinned pill carousel (section.page > .pcar) and its frosted top (.pctuck on the page). Windows: the
// .pop-tabs row over a scrolling .pop-bd (.tuck on the row). The exercise menu: Upper | All | Lower (.tuck on .pkreg, js/expick.js). One class flip per change, the slide is css/motion.css (transform + opacity only).
// A twitch does nothing: down needs PT_DOWN px in a row, up PT_UP px; the bounce at the end of a list never counts as scrolling up.
const PT_TOP = 56, PT_DOWN = 10, PT_UP = 28, ptLast = new WeakMap();
function pillTuckHost(sc){
  if(sc.matches('section.page:not(.bentopg)')){ const car = sc.querySelector(':scope>.pcar'); return car && !car.classList.contains('hide') ? [sc, 'pctuck'] : null; }
  if(sc.classList.contains('pop-bd')){ const tb = sc.previousElementSibling; return tb && tb.classList.contains('pop-tabs') ? [tb, 'tuck'] : null; }
  if(sc.id === 'pkBody' && typeof pkTuckHost === 'function') return pkTuckHost();   // the exercise menu's Upper | All | Lower (js/expick.js)
  return null; }
function ptSet(h, on){ if(h[0].classList.contains(h[1]) === on) return; h[0].classList.toggle(h[1], on); if(h[2]) h[2](on); }   // h[2]: the owner re-measures (exercise menu frost)
function pillTuck(sc, on){ const h = pillTuckHost(sc); if(h) ptSet(h, on); else if(!on) sc.classList.remove('pctuck'); }
document.addEventListener('scroll', e => { const sc = e.target; if(sc.nodeType !== 1) return;
  const h = pillTuckHost(sc); if(!h){ if(sc.classList.contains('pctuck')) sc.classList.remove('pctuck'); return; }
  const y = sc.scrollTop, max = sc.scrollHeight - sc.clientHeight, st = ptLast.get(sc) || { y, run: 0 }, dy = y - st.y, prev = st.y; st.y = y; ptLast.set(sc, st);
  const [el, cls] = h, tucked = el.classList.contains(cls);
  if(y <= PT_TOP){ st.run = 0; if(tucked) ptSet(h, false); return; }
  if(y >= max - 2 || prev > max){ st.run = 0; return; }   // at the end, or bouncing back from it
  if(!dy) return; if(Math.sign(dy) !== Math.sign(st.run)) st.run = 0; st.run += dy;
  if(!tucked && st.run > PT_DOWN && !el.contains(document.activeElement)) ptSet(h, true);
  else if(tucked && st.run < -PT_UP) ptSet(h, false); }, { capture: true, passive: true });
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('section.page>header h1,.pop-hd .pop-t,#pkBar h2'); if(!t) return;   // a tap on the title brings the pills back
  const sc = t.closest('#ovExPick') ? $('pkBody') : t.closest('section.page') || (t.closest('.sheet') && t.closest('.sheet').querySelector(':scope>.pop-bd')); if(sc) pillTuck(sc, false); });
document.addEventListener('focusin', e => { const p = e.target.closest && e.target.closest('.pcar,.pop-tabs,#ovExPick .pkreg'); if(!p) return;   // moving to the pills with a keyboard shows them
  const sc = p.classList.contains('pkreg') ? $('pkBody') : p.parentElement.matches('section.page') ? p.parentElement : p.nextElementSibling; if(sc) pillTuck(sc, false); });

const PILL_SEL = '.mpill,.seg,.rail';
const RAIL_KNOB = 44;   // the bottom bar's selected-tab circle (theme.css .rail>.knob; the profile photo is 36 px inside it)
// 0.8 performance: the knob moves with transform only. Its size is written only when it really changes (equal columns: once), never
// animated; position and size are cached, so a repeat call writes nothing. will-change is on only while it glides, and the bottom bar's
// blur is paused under its knob while it slides (.rail.sliding). Taps (class changes) reposition at once, in the next frame; resizes are debounced.
function pillSync(el){
  let k = el.querySelector(':scope > .knob'), fresh = false;
  if(!k){ k = document.createElement('i'); k.className = 'knob'; k.setAttribute('aria-hidden', 'true'); el.prepend(k); fresh = true; pillRO && pillRO.observe(el); }
  const b = el.querySelector(':scope > button.on');
  if(!b || !b.offsetWidth){ if(k.dataset.shown){ k.style.opacity = 0; k.dataset.shown = ''; } return; }
  const rail = el.classList.contains('rail');   // 0.7.9.1: the bottom bar's marker is the same 44 px circle on every tab (icons and the photo), so it never resizes while it slides
  const w = rail ? RAIL_KNOB : b.offsetWidth, hh = rail ? RAIL_KNOB : b.offsetHeight,
    x = b.offsetLeft + (b.offsetWidth - w) / 2, y = b.offsetTop + (b.offsetHeight - hh) / 2, jump = fresh || !k.dataset.shown;
  const key = `${x}|${y}`, size = `${w}|${hh}`;
  if(!jump && k._at === key && k._sz === size) return;   // nothing moved: no writes
  if(jump) k.style.transition = 'none';
  if(k._sz !== size){ k.style.width = w + 'px'; k.style.height = hh + 'px'; k._sz = size; }
  if(k._at !== key){ if(!jump && k._at !== undefined && !matchMedia('(prefers-reduced-motion: reduce)').matches){ k.style.willChange = 'transform'; if(rail) el.classList.add('sliding');
      clearTimeout(k._mv); k._mv = setTimeout(() => { k.style.willChange = ''; el.classList.remove('sliding'); }, 420); }
    k.style.transform = `translate3d(${x}px,${y}px,0)`; k._at = key; }
  if(!k.dataset.shown){ k.style.opacity = 1; k.dataset.shown = '1'; }
  if(jump){ void k.offsetWidth; k.style.transition = ''; }
}
const pillRO = typeof ResizeObserver === 'function' ? new ResizeObserver(es => es.forEach(e => pillLater(e.target))) : null;
let pillQ = new Set(), pillRaf = 0, pillRz = new Set(), pillRzT = 0;
function pillQueue(el){ pillQ.add(el); if(!pillRaf) pillRaf = requestAnimationFrame(() => { pillRaf = 0; const q = [...pillQ]; pillQ.clear(); q.forEach(e => e.isConnected && pillSync(e)); }); }
// a size change: the knob is put right once things settle (a selector that just appeared, with no knob shown yet, is put right at once)
function pillLater(el){ const k = el.querySelector(':scope > .knob'); if(!k || !k.dataset.shown){ pillQueue(el); return; }
  pillRz.add(el); clearTimeout(pillRzT); pillRzT = setTimeout(() => { const q = [...pillRz]; pillRz.clear(); q.forEach(pillQueue); }, 120); }
function pillsAll(){ document.querySelectorAll(PILL_SEL).forEach(pillQueue); }
new MutationObserver(recs => { for(const r of recs){
    const t = r.target; if(t.nodeType !== 1) continue;
    if(r.type === 'attributes'){ if(t.matches(PILL_SEL)) pillQueue(t); else if(t.parentElement && t.parentElement.matches(PILL_SEL)) pillQueue(t.parentElement); continue; }   // a hidden selector that appears is caught by the ResizeObserver
    if(t.matches(PILL_SEL)) pillQueue(t);
    r.addedNodes.forEach(n => { if(n.nodeType !== 1) return; ibtnFill(n); if(n.matches(PILL_SEL)) pillQueue(n); n.querySelectorAll && n.querySelectorAll(PILL_SEL).forEach(pillQueue); });
  } }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
addEventListener('resize', () => document.querySelectorAll(PILL_SEL).forEach(pillLater)); document.addEventListener('DOMContentLoaded', pillsAll); if(document.fonts) document.fonts.ready.then(pillsAll);


// App shell: navigation, tabs, launcher, sheets, toasts, setup, settings, backup, motion, haptics, in-app pickers. (functions only)
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

function applyLang(){
  document.documentElement.lang = lang;
  // 0.7.1: a ✨ in a label becomes the "AI" badge after the text
  document.querySelectorAll('[data-t]').forEach(el => { const s = t(el.dataset.t); if(s.includes('✨')) el.innerHTML = AI.label(s); else el.textContent = s; });
  document.querySelectorAll('[data-th]').forEach(el => el.innerHTML = AI.label(t(el.dataset.th), true));
  document.querySelectorAll('[data-face]').forEach(el => { if(!el.firstChild) el.outerHTML = AI.face(el.dataset.face); });   // 0.7.9.1: a chat button's robot face (AI.face)
  document.querySelectorAll('[data-tp]').forEach(el => el.placeholder = t(el.dataset.tp).replace(/✨\s?/g, ''));
  document.querySelectorAll('[data-ta]').forEach(el => el.setAttribute('aria-label', t(el.dataset.ta).replace(/\u2728\s?/g, '')));   // 0.7.4.0.5: translated aria-labels
  setSeg('#sLang', lang);
}

// The small icon on the left says which part of the app the message comes from: four icons, one per main page.
// My Food Log (a bowl), Gym (a dumbbell), the Food Library with Inventory and Groceries (a fridge), the Social Hub and Settings (a person).
// A message from the live workout window is always a Gym one. A caller can still name an icon: toast(msg, label, undo, 'strength') (a name from js/toast-icons.js; old line-icon names still work).
function toastKind(){
  const ov = document.getElementById('ovSession');
  if(ov && ov.classList.contains('open')) return 'gym';
  const tab = tabOf(location.hash.replace('#', ''));
  return tab === 'gym' ? 'gym' : tab === 'food' ? 'fridge' : tab === 'profile' ? 'user' : 'bowl';
}
function toast(msg, actLabel, act, kind){
  const ic = $('toastIc'), named = typeof toastIcon === 'function' && typeof kind === 'string' && Object.hasOwn(toastIcons, kind);
  if(named){   // a named notification icon (js/toast-icons.js): fresh trusted SVG every render, in the colour set that suits the toast's own background
    const fg = (getComputedStyle($('toast')).color.match(/[\d.]+/g) || []).slice(0, 3).map(Number);   // the toast's surface is frosted (theme.css). Its text is the opposite of it, so dark text = light surface
    ic.innerHTML = toastIcon(kind, fg.length === 3 && (0.2126 * fg[0] + 0.7152 * fg[1] + 0.0722 * fg[2]) < 128);
  } else ic.innerHTML = svgIcon(ICON[kind] ? kind : toastKind(), 18, 2);
  ic.classList.toggle('ft', named);
  $('toastMsg').textContent = msg; const b = $('toastAct');
  if(actLabel){ b.textContent = actLabel; b.classList.remove('hide'); b.onclick = () => { $('toast').classList.remove('show'); act(); }; }
  else { b.classList.add('hide'); b.onclick = null; }
  // a message with an Undo pill (every remove / delete) comes in and goes out slowly and stays longer, so there is time to change your mind
  $('toast').classList.toggle('slow', !!actLabel); $('toast').classList.add('show'); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), actLabel ? 9000 : 4200);
}

// Swipe the pop-up up (towards the top edge) to send it away at once. Uses the shared drag helper: follows the finger 1:1 with transform only, springs on release.
function toastSwipe(){
  const el = document.getElementById('toast'); if(!el) return; const imp = (p, v) => el.style.setProperty(p, v, 'important');
  const clear = () => { el.style.removeProperty('transform'); el.style.removeProperty('transition'); el.style.removeProperty('opacity'); };
  const pos = y => `translateX(-50%) translateY(${y.toFixed(1)}px)`;
  let h = 80;
  dragger(el, {
    axis: 'y', slop: 6,
    claim: (dx, dy) => dy < 0 && el.classList.contains('show'),
    start: () => { h = el.offsetHeight + 24; clearTimeout(toastTimer); imp('transition', 'none'); el.style.willChange = 'transform'; },
    move: s => imp('transform', pos(s.dy <= 0 ? s.dy : rubber(s.dy, 60))),
    end: (s, ok) => { el.style.willChange = ''; const dy = Math.min(0, s.dy);
      if(ok && (-dy > h * .4 || (s.vy < -.4 && -dy > 12))){
        el.classList.remove('show'); imp('opacity', '0');
        const ms = Math.max(110, Math.min(220, (h + 60 + dy) / Math.max(.8, -s.vy) ));   // a quick flick leaves quicker
        el.animate([{ transform: pos(dy) }, { transform: pos(-(h + 60)) }], { duration: ms, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished.then(clear, clear); return; }
      const a = el.animate([{ transform: pos(dy) }, { transform: pos(0) }], { duration: 340, easing: 'cubic-bezier(.22,1.2,.36,1)' });   // springs back
      clear(); toastTimer = setTimeout(() => el.classList.remove('show'), 2600); } });
}
toastSwipe();

// ---------- 0.7.4.3 no AI key: every AI control is greyed out; tapping one says a key is needed, with a button to Settings › AI ----------
// An AI control = a button / label / link that carries the AI badge (class="aiafter", AI.badge(), .aib) or is a coach pill / bubble (a robot face).
// Every one of them has a way to do the job without AI, so nothing else changes (see docs/ai-optional-0.7.4.3.md).
const AI_CTL = '.aiafter,.coachpill,.coachbub,[data-ai]';
function aiGate(){ document.body.classList.toggle('noai', !AI.hasKey()); }
function aiCtl(el){ const c = el && el.closest && el.closest('button,label,a,[role="button"]'); if(!c || c.closest('#ovSAI,#ovSetup,#toast')) return null;
  return c.matches(AI_CTL) || c.querySelector('.aiafter,.aibadge,.aib') ? c : null; }
function aiNeedKey(){ Phone.haptic(); toast(t('aiNeedKey'), t('aiKeyGo'), () => { openSettings(); setTimeout(() => { fillSettings(); open('ovSAI'); }, 360); }, 'key'); }
document.addEventListener('click', e => { if(AI.hasKey() || !aiCtl(e.target)) return; e.preventDefault(); e.stopImmediatePropagation(); aiNeedKey(); }, true);

// Refinements #4: moving around inside the app never adds a browser history step, so the iPhone's swipe from the left edge has
// nothing to go back to (the app's own back arrow keeps its own list, NAV)
function go(h){ if(location.hash === '#' + h) route(); else location.replace('#' + h); }

// ---------- cooking: choose first, then the details ----------
function cookStep(main){ $('cookStart').classList.toggle('hide', main); $('cookMain').classList.toggle('hide', !main); }

function navTo(h){ if(location.hash.slice(1) === h){ route(); return; } navMode = true; location.replace('#' + h); }

function goBack(){
  const opens = [...document.querySelectorAll('.overlay.open')].filter(o => o.id !== 'ovLang').sort((a, b) => (+b.style.zIndex || 0) - (+a.style.zIndex || 0));
  if(opens.length){
    const top = opens[0].id;
    if(top === 'ovExPick' && pkBack()) return;   // V27: Back first clears a search, then closes (js/expick.js)
    if(top === 'ovExCreate' && cxBack()) return;
    if(top === 'ovExSet' && exSetBack()) return;   // Exercise Settings: Back leaves an open section first, then closes (js/gym.js)   // the creator: steps back out of a multi-select first (js/excreate.js)
    if(top === 'ovCoach'){ Coach.minimize(); return; }   // 0.7.4.3: Back shrinks the coach chat into its robot bubble
    if(top === 'ovSession'){ close('ovSession'); renderAll(); } else close(top); return;
  }
  // 0.5.9: back never leaves the current tab. A sub-page goes to the page it came from inside the same tab, else to the tab's main page.
  const h = location.hash.slice(1), tab = tabOf(h), root = TAB_ROOT[tab];
  if(h === root) return;
  const prev = NAVI > 0 ? NAV[NAVI - 1] : null;
  if(prev && prev !== h && tabOf(prev) === tab){ NAVI--; navTo(prev); return; }
  NAV = [root]; NAVI = 0; navTo(root);
}

// ---------- tabs: My Food Log → Gym → Food Library → Kitchen, switched from the side strip or a short pull past the end ----------
let navKeepScroll = false, SWITCHING = false;
function markRail(tab){ const rail = $('rail'); if(!rail) return; rail.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); }
function tabTarget(tab){ if(tab === 'today'){ curDay = todayKey(); return 'today'; }
  if(HUB_TABS.includes(tab)) return TAB_ROOT[tab];   // the hub rule: a hub tab always opens on its hub
  const last = ui['lastIn_' + tab]; return last && tabOf(last) === tab ? last : TAB_ROOT[tab]; }

// ---------- Refinements: the hub rule, one rule for every tab that opens on a hub (change 7) ----------
// 1. Leaving a hub tab and coming back lands on the hub (tabTarget above). 2. Pressing a tab from inside a section goes to that
// tab's hub (the bottom bar, wire/09). 3. Leaving the app inside a section and coming back within the draft time (Draft, js/draft.js,
// the same 3 minutes as the windows) shows the same section at the same scroll place; later, the hub. The timer starts on leaving.
const HUB_TABS = ['gym', 'food'];   // tabs whose main page is a hub of sections (Refinements #4: the Food Library too)
const hubSec = h => { const tab = tabOf(h); return HUB_TABS.includes(tab) && h !== TAB_ROOT[tab]; };
function hubLeave(){   // the app is going to the background or closing
  const h = location.hash.slice(1), pg = document.querySelector('section.page:not(.hide)');
  if(hubSec(h)) Draft.put('hub', { h, y: pg ? Math.round(pg.scrollTop) : 0 }); else Draft.clear('hub'); }
function hubReturn(){   // back from the background: past the draft time, a section goes back to its hub (not under an open window)
  const h = location.hash.slice(1); if(!hubSec(h) || Draft.get('hub') || document.querySelector('.overlay.open')) return;
  NAV = [TAB_ROOT[tabOf(h)]]; NAVI = 0; history.replaceState(null, '', '#' + TAB_ROOT[tabOf(h)]); route(); }
function hubBoot(){   // a fresh start: within the draft time, open the section that was left, at the same place
  const d = Draft.get('hub'); if(!d || !hubSec(d.h)) return;
  history.replaceState(null, '', '#' + d.h); NAV = [TAB_ROOT[tabOf(d.h)], d.h]; NAVI = 1;
  if(d.y) setTimeout(() => { const pg = document.querySelector('section.page:not(.hide)'); if(pg && location.hash.slice(1) === d.h) pg.scrollTop = d.y; }, 80); }
// ---------- the action pills above the bottom bar (main button, scan button, coach pill) when they change ----------
// 0.7.9.1: copies of the old pills drop out of view together (so their text never changes mid-way), then the new pills rise
// together as one unit: same curve, same time, no stagger, no overshoot (~300 ms down, ~350 ms up with a soft settle).
// Transform and opacity only, nothing moves in the layout while it is visible. A new change mid-way carries on from where the
// pills are: copies still dropping keep dropping; pills still rising drop from their current height. A tab switch starts at
// once; a change inside a tab (Fridge → Groceries, Store-Bought → Supplements) first checks whether the pills really changed, so
// identical pills never blink. With Reduce Motion they just swap.
const PILL_ACTS = '#fab2,#fab,.coachpill', PILL_OUT = 300, PILL_IN = 350, PILL_DROP = 96, PILL_EASE = 'cubic-bezier(.4,0,.2,1)';
const pillShown = el => !el.classList.contains('hide') && el.getClientRects().length && getComputedStyle(el).display !== 'none';
const pillsNow = () => [...document.querySelectorAll(PILL_ACTS)].filter(el => !el.classList.contains('pillghost') && pillShown(el)).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
const pillSig = els => els.map(el => { const r = el.getBoundingClientRect(); return `${el.id}|${el.textContent.trim()}|${Math.round(r.left)}|${Math.round(r.width)}`; }).join(';');
const pillReduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate;
// pills rising from below into place (`els` defaults to every pill showing now; dy/op0 = where a rise cut short carries on from)
function pillsIn(els, dy = PILL_DROP, op0 = 0){
  const all = [...document.querySelectorAll(PILL_ACTS)].filter(el => !el.classList.contains('pillghost'));
  all.forEach(el => { el.getAnimations().forEach(a => a.cancel()); el.style.transition = 'none'; });   // no CSS fade of their own on the way back
  document.body.classList.remove('pillswap');
  (els || pillsNow()).forEach(el => { const op = getComputedStyle(el).opacity;   // a greyed-out AI pill keeps its dimmed look
    el.style.willChange = 'transform,opacity';
    el.animate([{ transform: `translate3d(0,${dy}px,0)`, opacity: Math.min(op0, op) }, { transform: 'translate3d(0,0,0)', opacity: op }],
      { duration: Math.max(120, PILL_IN * dy / PILL_DROP), easing: PILL_EASE, fill: 'backwards' }).finished.then(() => { el.style.willChange = ''; navClearSoon(); }, () => {}); });   // the page end is measured again with the pills in place (navClear skips them while hidden at start-up)
  requestAnimationFrame(() => all.forEach(el => el.style.transition = ''));
}
function pillSwap(soft){
  if(pillReduce()) return;
  // copies already on their way down: let them carry on; the new pills rise when they are out of sight
  if(pillSwap.out && document.querySelector('.pillghost')) return;
  clearTimeout(pillSwap.t); cancelAnimationFrame(pillSwap.f); document.querySelectorAll('.pillghost').forEach(g => g.remove());
  const olds = pillsNow(), sig0 = pillSig(olds), now = olds.map(el => [el.getBoundingClientRect(), getComputedStyle(el).opacity]);   // where they are right now (a rise may be under way)
  olds.forEach(el => el.getAnimations().forEach(a => a.cancel()));
  const ghosts = olds.map((el, i) => { const r = el.getBoundingClientRect(), [r0, op] = now[i], cs = getComputedStyle(el), g = el.cloneNode(true);
    g.removeAttribute('id'); g.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); g.classList.add('pillghost'); g.setAttribute('aria-hidden', 'true'); g.tabIndex = -1;
    const pin = { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', right: 'auto', bottom: 'auto', margin: '0', 'z-index': cs.zIndex };
    Object.entries(pin).forEach(([k, v]) => g.style.setProperty(k, v, 'important'));   // geometry beats the pills' own !important rules; transform and opacity stay free to animate
    const dy = Math.max(0, Math.min(PILL_DROP, r0.top - r.top));
    Object.assign(g.style, { transform: `translate3d(0,${dy}px,0)`, transition: 'none', animation: 'none', opacity: op, willChange: 'transform,opacity' }); g._dy = dy; document.body.appendChild(g); return g; });
  document.body.classList.add('pillswap');   // the real pills wait out of sight while the page changes under them
  const out = () => { pillSwap.out = true;
    const left = ghosts.length ? 1 - ghosts[0]._dy / PILL_DROP : 1, dur = Math.max(120, PILL_OUT * left);   // all copies are at the same height, so they move as one
    ghosts.forEach(g => g.animate([{ transform: g.style.transform, opacity: g.style.opacity }, { transform: `translate3d(0,${PILL_DROP}px,0)`, opacity: 0 }],
      { duration: dur, easing: PILL_EASE, fill: 'forwards' }));
    pillSwap.t = setTimeout(() => { pillSwap.out = false; ghosts.forEach(g => g.remove()); pillsIn(); }, dur + 10); };
  if(!soft){ out(); return; }
  // inside a tab: wait two frames (the page and the coach pill have been placed), then only animate if something changed
  pillSwap.f = requestAnimationFrame(() => { pillSwap.f = requestAnimationFrame(() => {
    if(pillSig(pillsNow()) === sig0){ const g0 = ghosts[0]; ghosts.forEach(g => g.remove()); document.body.classList.remove('pillswap');
      if(g0 && g0._dy > .5) pillsIn(olds, g0._dy, +g0.style.opacity); return; }   // nothing changed: a rise that was under way just finishes
    out(); }); });
}
// start-up: the pills rise once everything (fonts, coach pill) is in place, so the main button never visibly jumps aside
function pillsBoot(){ if(pillReduce()) return; document.body.classList.add('pillswap');
  let last = '', n = 0;   // rise only when the pills have stopped moving (same place and text twice in a row), 1.5 s at most
  const check = () => { const sg = pillSig(pillsNow()); if((sg === last && sg) || ++n > 12){ requestAnimationFrame(() => pillsIn()); return; } last = sg; setTimeout(check, 120); };
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 600))]).then(() => setTimeout(check, 420)); }   // the coach pill places itself ~300 ms after start (coach.js)

// 0.7.9.4: one calm slide, transform only, no fade, no old-page copy. The new page is fully solid from the first frame (.pgnew: solid page colour)
// and slides in 28 px; what its edge uncovers is the plain page colour, never the old page. 320 ms, the same ease as the bottom bar's circle.
// Reduce Motion = a plain swap. A tap during the motion is remembered and played right after, so the circle and the page stay in step.
const TAB_EASE = 'cubic-bezier(.45,0,.2,1)', TAB_MS = 320;
function switchTab(dir, toTab, to){   // to: open this page of the tab instead of its usual one
  const h = location.hash.slice(1), cur = tabOf(h), i = tabIdx(cur);
  const tab = toTab || TABS[i + dir]; if(!tab || tab === cur) return;
  if(SWITCHING){ switchTab.next = tab; return; }
  if(!dir) dir = tabIdx(tab) > i ? 1 : -1;
  document.querySelectorAll('.pghost').forEach(g => g.remove()); document.querySelectorAll('.pgnew').forEach(g => g.classList.remove('pgnew'));
  const pg = document.querySelector('section.page:not(.hide)'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!pg || !pg.animate || reduce){ const tg = to || tabTarget(tab); if(location.hash.slice(1) === tg) route(); else location.replace('#' + tg); return; }
  SWITCHING = true; switchTab.next = null; pillSwap();
  const target = to || tabTarget(tab); let np = null, finished = false, tm = 0;
  const done = () => { if(finished) return; finished = true; clearTimeout(tm); removeEventListener('hashchange', run);
    document.querySelectorAll('.pgnew').forEach(g => g.classList.remove('pgnew')); SWITCHING = false;
    const nx = switchTab.next; switchTab.next = null; if(nx) switchTab(0, nx); };
  function run(){ if(finished || np) return; np = document.querySelector('section.page:not(.hide)');
    if(!np){ done(); return; }
    np.classList.add('pgnew');   // solid from this very frame, before the slide starts
    const a = np.animate([{ transform: `translate3d(${dir * 28}px,0,0)` }, { transform: 'translate3d(0,0,0)' }], { duration: TAB_MS, easing: TAB_EASE });
    a.onfinish = a.oncancel = done; tm = setTimeout(done, TAB_MS + 60); }
  if(location.hash.slice(1) === target){ route(); run(); }
  else { addEventListener('hashchange', run, { once: true }); location.replace('#' + target); }   // 0.6.5: replace, not push — the phone's back never jumps tabs; the page swaps on hashchange, then it moves
}

// 0.8: the hub home pages (Food Library, Gym Buddy) are bento grids that fill the screen between the header and the bottom bar.
// The title is centred with today's date under it and the streak bubble on the left; inside a section the header is as before.
const hubDate = () => new Date().toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
function hubHead(pg, dateId, on){ const p = $(pg); if(!p) return; p.classList.toggle('bentopg', on);
  const d = $(dateId); if(d){ d.classList.toggle('hide', !on); if(on) d.textContent = hubDate(); }
  const b = p.querySelector('header .stkbub'); if(b) b.classList.toggle('hide', !on);
  const hd = p.querySelector('header'), h1 = hd && hd.querySelector('h1'); if(hd) hd.classList.toggle('longtitle', on && !!h1 && h1.textContent.length > 14); }
// 1 Dec (owner): the hub homes are locked, they never scroll. Rows are minmax(0, …fr) so tiles shrink to fit; this only clears the old unlock class.
function bentoFit(pg){ pg = $(pg); if(pg) pg.classList.remove('bentofree'); }   // 1 Dec (owner): the hub homes never unlock; the tiles shrink instead (css .fbento / .gbento rows are minmax(0, …))
addEventListener('resize', () => { clearTimeout(bentoFit.tm); bentoFit.tm = setTimeout(() => { bentoFit('pgFoods', 'fBento'); bentoFit('pgGym', 'gBento'); }, 150); });
// 0.8 performance: looping work stops when it cannot be seen. App in the background: every CSS animation pauses (html.appbg);
// an element scrolled out of view gets .offscr (its animations pause; JS loops check it). Only transform / opacity animate anyway.
document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('appbg', document.hidden));
const offscrIO = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('offscr', !e.isIntersecting))) : null;
function pauseOffscreen(el){ if(el && offscrIO && !el._io){ el._io = 1; offscrIO.observe(el); } }
// only write when the markup really changed (no rebuild, no lost state such as a running slide or scroll)
function setHTML(el, html){ if(!el || el._h === html) return false; el.innerHTML = html; el._h = html; return true; }
// tiles rise in one after another (opacity + a small lift, 60 ms apart); Reduce Motion: they are simply there
function bentoRise(box){ if(!box || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  [...box.children].forEach((el, i) => { if(el.animate && !el.classList.contains('hide')) el.animate([{ opacity: 0, transform: 'translate3d(0,14px,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 420, delay: i * 60, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'backwards' }); }); }

// ---------- owner 17 Dec: numbers that count, bars that fill and empty ----------
// numParse: the first number in a text and what is around it ("+12.4%", "1,280", "1.280", "45 g"); a separator followed by exactly 3 digits groups thousands
function numParse(s){ const m = String(s).match(/-?\d[\d.,]*/); if(!m) return null; const raw = m[0].replace(/[.,]$/, ''), ls = Math.max(raw.lastIndexOf('.'), raw.lastIndexOf(','));
  const dec = ls > -1 && raw.length - ls - 1 !== 3 ? raw.length - ls - 1 : 0, ds = dec ? raw[ls] : '', ip = dec ? raw.slice(0, ls) : raw, gs = (ip.match(/[.,]/) || [''])[0];
  return { pre: s.slice(0, m.index), post: s.slice(m.index + raw.length), v: parseFloat(ip.replace(/[.,]/g, '') + (dec ? '.' + raw.slice(ls + 1) : '')), dec, ds, gs }; }
function numFmt(v, p){ const neg = v < 0, s = Math.abs(v).toFixed(p.dec), [i, d] = s.split('.');
  return (neg && +s ? '-' : '') + (p.gs ? i.replace(/\B(?=(\d{3})+(?!\d))/g, p.gs) : i) + (d ? p.ds + d : ''); }
// countUp: the element's number (its first text) counts from `from` to what it says now, easing out; the text ends exactly as it was written.
// Reduce Motion, no number or nothing to count: it is left as it is
function countUp(el, from, ms, delay){ const node = el && (el.nodeType === 3 ? el : [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.data))); if(!node) return;
  const p = numParse(node.data); if(!p || from == null || isNaN(from) || Math.abs(from - p.v) < 1e-9 || reducedMotion()) return;
  const end = node.data, t0 = performance.now() + (delay || 0); cancelAnimationFrame(node._cu);
  const step = now => { if(!node.isConnected) return; const k = Math.max(0, Math.min(1, (now - t0) / ms));
    node.data = k >= 1 ? end : p.pre + numFmt(from + (p.v - from) * (1 - (1 - k) ** 3), p) + p.post; if(k < 1) node._cu = requestAnimationFrame(step); };
  node.data = p.pre + numFmt(from, p) + p.post; node._cu = requestAnimationFrame(step); }
// Bars (.hbar / .mbar rows and the big calorie number): barsKeep(root) before a redraw remembers each bar's length, numbers and state; barsPlay(root, kept)
// after it slides each bar from where it was (mid-slide too) to its new length, counts its numbers along, runs a short shine on the tip
// (bright growing, dark shrinking) and only then lets a bar turn green / red. Only width and clip-path move; no layout reads.
const BAR_MS = 1000, BAR_EASE = 'cubic-bezier(.33,1,.68,1)', BAR_ST = ['hit', 'soft', 'red'];
const barKey = (b, i) => { const r = b.closest('.mrow'), l = r && r.querySelector(':scope>small'); return l ? l.textContent : 'b' + i; };
const barNums = b => { const r = b.closest('.mrow'); return r ? [...r.querySelectorAll('.hbar em b, :scope>span:last-child>b')] : []; };
function barNow(fill){ const tw = fill._tw, to = parseFloat(fill.style.width) || 0; if(!tw) return to;
  const k = Math.min(1, (performance.now() - tw.t0) / BAR_MS); return tw.a + (to - tw.a) * (1 - (1 - k) ** 3); }
function barsKeep(root){ if(!root) return null; const kept = {};
  root.querySelectorAll('.hbar,.mbar').forEach((b, i) => { const fill = b.querySelector(':scope>i'), pj = b.querySelector('.hproj'); if(!fill) return;
    kept[barKey(b, i)] = { w: barNow(fill), pj: pj ? barNow(pj) : 0, n: barNums(b).map(x => { const p = numParse(x.textContent); return p && p.v; }), st: BAR_ST.filter(s => b.closest('.mrow').classList.contains(s)) }; });
  root.querySelectorAll('.kcnum').forEach((k, i) => { const p = numParse(k.firstChild ? k.firstChild.textContent : ''); kept['kc' + i] = { kc: p && p.v, col: k.style.color }; });
  return kept; }
function barsPlay(root, kept){ if(!root || !kept || reducedMotion()) return; const o = { duration: BAR_MS, easing: BAR_EASE };
  root.querySelectorAll('.hbar,.mbar').forEach((b, i) => { const was = kept[barKey(b, i)], fill = b.querySelector(':scope>i'); if(!was || !fill) return;
    const to = parseFloat(fill.style.width) || 0, row = b.closest('.mrow');
    if(Math.abs(to - was.w) > .05){ fill._tw = { a: was.w, t0: performance.now() }; fill.animate([{ width: was.w + '%' }, { width: to + '%' }], o);
      const inv = b.querySelector('em.inv'); if(inv) inv.animate([{ clipPath: `inset(0 ${100 - was.w}% 0 0)` }, { clipPath: `inset(0 ${100 - to}% 0 0)` }], o);
      b.classList.add(to > was.w ? 'bgrow' : 'bshrink');
      const st = BAR_ST.filter(s => row.classList.contains(s)); if(st.join() !== was.st.join()){ row.classList.remove(...st); row.classList.add(...was.st);
        setTimeout(() => { row.classList.remove(...was.st); row.classList.add(...st); }, BAR_MS * .85); } }
    const pj = b.querySelector('.hproj'); if(pj){ const pt = parseFloat(pj.style.width) || 0; if(Math.abs(pt - (was.pj || was.w)) > .05){ pj._tw = { a: was.pj || was.w, t0: performance.now() }; pj.animate([{ width: (was.pj || was.w) + '%' }, { width: pt + '%' }], o); } }
    barNums(b).forEach((x, j) => countUp(x, was.n[j], BAR_MS)); });
  root.querySelectorAll('.kcnum').forEach((k, i) => { const was = kept['kc' + i]; if(!was) return; countUp(k, was.kc, BAR_MS);
    if(was.col && was.col !== k.style.color){ const col = k.style.color; k.style.color = was.col; setTimeout(() => { k.style.color = col; }, BAR_MS * .85); } }); }
// the same, around one redraw: barsRedraw(el, () => el.innerHTML = …)
function barsRedraw(root, draw){ const kept = barsKeep(root); draw(); barsPlay(root, kept); }

// owner 22 Dec 2026: the day each page was last opened on this phone (ui.seen = { from: the first day watched, p: { <page>: day } }), so a
// coach only points at a page that is not used (AthleteCheckins, PAGES). Never sent anywhere, not in backups.
function pageSeen(h){ const d = todayKey(); if(!ui.seen || !ui.seen.p) ui.seen = { from: d, p: {} }; ui.seen.p[h] = d; }
function route(){
  let h = location.hash.slice(1);
  if(!h || h === 'start' || h === 'home'){ history.replaceState(null, '', h === 'home' ? '#foods' : homeHash()); }
  h = location.hash.replace('#','');   // re-read: an old start / home link was just switched
  if(h.startsWith('gym-') && !GSEC[h]){ h = 'gym'; history.replaceState(null, '', '#gym'); }   // a Gym section that no longer exists (an old #gym-partner link, a saved last page): the Gym hub
  { const prev = route.last; route.last = h; if(prev && prev !== h && !SWITCHING && tabOf(prev) === tabOf(h)) pillSwap(true); }   // 0.7.9: pills changing inside a tab glide too
  if(!libShown(h)){ h = 'food'; history.replaceState(null, '', '#food'); }   // a hidden Food Library section (config.js LIB_HIDDEN): the hub
  const kit = kitchenOn();
  if(!kit && (h === 'fridge' || h === 'groc')){ h = 'food'; history.replaceState(null, '', '#food'); }   // Inventory is off: nothing opens it (the Food Library hub)
  const kv = kit && ['fridge', 'groc'].includes(h) ? h : '';   // Petros: Inventory (#fridge) and Groceries (#groc) are Food Library sections
  if(typeof Profiler !== 'undefined' && Profiler.page) Profiler.page(h);   // the Beta profiler counts which pages are used (on this phone only)
  const page = kv ? 'foods' : h === 'foods' || h === 'meals' || h === 'mymeals' || h === 'supps' || h === 'knows' ? 'foods' : h.startsWith('gym') ? 'gym' : ['today','settings','profile'].includes(h) ? h : 'foods';
  [['pgFoods','foods'],['pgSupps','supps'],['pgToday','today'],['pgGym','gym'],['pgSettings','settings'],['pgProfile','profile']].forEach(([id, p]) => $(id) && $(id).classList.toggle('hide', page !== p));
  { const shown = document.querySelector('section.page:not(.hide):not(.pghost)');   // 0.7.9.2: a page that newly appears fades in with a small rise (a tab switch runs its own cross-fade)
    if(shown && route.shown !== shown && !SWITCHING && shown.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) shown.animate([{ opacity: 0, transform: 'translate3d(0,6px,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 300, easing: TAB_EASE });
    route.shown = shown; }
  const tab = h === 'meals' ? 'meals' : h === 'mymeals' ? 'mymeals' : h === 'supps' ? 'supps' : h === 'knows' ? 'knows' : kv || 'store';   // Coaches 3.0 B4: #knows = What Your Coach Thinks Of You   // five Food Library sections (Inventory, Groceries since Petros' change)
  const fhub = page === 'foods' && !['foods', 'meals', 'mymeals', 'supps', 'knows'].includes(h) && !kv;   // Refinements #4: the Food Library opens on its hub
  $('fridgeView').classList.toggle('hide', fhub || tab !== 'fridge'); $('pgGroc').classList.toggle('hide', fhub || tab !== 'groc');
  { const sd = $('shopDock'); if(sd){ const on = !fhub && tab === 'groc' && page === 'foods'; sd.classList.toggle('hide', !on); if(on) shopDockInit(); else $('gSugg').innerHTML = ''; } }   // Patch 35
  $('fHub').classList.toggle('hide', !fhub); $('fTabs').classList.toggle('hide', fhub); $('backBtn').classList.toggle('hide', fhub);
  $('pgFoods').querySelector('header h1').textContent = t(fhub ? 'tabFood' : { store: 'tabStore', mymeals: 'tabMyMeals', meals: 'tabMeals', supps: 'tabSupps', knows: 'tabKnows', fridge: 'tFridge', groc: 'tGroc' }[tab]);
  hubHead('pgFoods', 'fDate', fhub);   // 0.8: bento home = centred title, date under it, streak bubble on the left; no floating buttons
  $('fScanBtn').classList.toggle('hide', fhub || !!kv || h === 'knows');   // not on the Database home (owner 22 Dec); the barcode button is for Store-Bought foods; Inventory has its own scan button
  { const fresh = fhub && !route.fhub; route.fhub = fhub; if(fhub) renderFoodHub(fresh); else if(page === 'foods' && typeof FOOD_CAR === 'object') FOOD_CAR.set(h); }
  $('storeView').classList.toggle('hide', fhub || tab !== 'store');
  $('myMealsView').classList.toggle('hide', fhub || tab !== 'mymeals');
  $('mealsView').classList.toggle('hide', fhub || tab !== 'meals');
  $('foodSupps').classList.toggle('hide', fhub || tab !== 'supps');
  { const kn = $('knowsView'); if(kn){ kn.classList.toggle('hide', fhub || tab !== 'knows'); if(!fhub && tab === 'knows') (typeof ProfileUI !== 'undefined' ? ProfileUI : CoachThinks).render(); } }
  if(fhub) bentoFit('pgFoods', 'fBento');   // 0.8: measured once the other sections are hidden
  const ft = tabOf(h); markRail(ft);
  ui['lastIn_' + ft] = h; pageSeen(h); saveUI();
  const fab = $('fab');
  fab.classList.toggle('hide', (page === 'foods' && (fhub || tab === 'meals' || tab === 'groc' || tab === 'knows')) || page === 'settings' || page === 'profile' || (page === 'gym' && !!GSEC[h] && GSEC[h] !== 'tpl'));
  { const fl = page === 'today' ? t('logFab') : tab === 'fridge' && !fhub ? t('fridgeFab') : tab === 'supps' ? t('addSuppFab') : tab === 'mymeals' && !fhub ? t('mealNewOpt') : t('addFoodFab');
    fab.innerHTML = fabBtn('plus', fl); }   // Log Food gets the plus too (1 Dec, owner)
  fab.dataset.action = ['today','gym'].includes(page) ? page : fhub ? 'store' : tab;
  fab.removeAttribute('aria-label');   // Patch 01 (#57): only the short Create button below carries its own full name
  if(h === 'gym-lib'){ fab.dataset.action = 'gymlib'; fab.innerHTML = fabBtn('plus', t('createShort')); fab.setAttribute('aria-label', t('createWorkout')); }   // "+ Create" (full name for screen readers) so it and the Gym Coach pill fit the bottom bar's width
  else if(page === 'gym') { if(active) fab.textContent = t('resume', { m: Math.floor(sesMs() / 60000) }); else fab.innerHTML = fabBtn('play', t('startWk')); }
  // a section change inside the same page (a pill or a page swipe: Gym sections, Food Library sections) redraws only that page; any other move redraws
  // everything as before. Measured: renderAll() was ~19 ms of a ~25 ms section change at 4× CPU slowdown, the frame the swipe lands on.
  const same = route.page === page && !!route.page; route.page = page;
  if(!same){ document.querySelectorAll('section.page.pctuck').forEach(p => p.classList.remove('pctuck')); document.body.classList.remove('pillsunk'); const ds = $('dScroll'); if(ds && page === 'today' && !navKeepScroll) ds.scrollTop = 0; }   // Patch 01 (#35): a new page never inherits the collapsed bar / sunk pills or the old list offset, even when no hashchange fired (go() to the same hash, direct route())
  if(same && page === 'gym'){ renderGym(); renderTodayRec(); syncFab2(); }
  else if(same && page === 'foods'){ render(); renderMeals(); renderQuickMeals(); renderSupps(); if(kv === 'fridge') renderFridge(); else if(kv === 'groc') renderGroc(); syncFab2(); }
  else renderAll();
  if(page === 'profile' && typeof renderProfile === 'function') renderProfile();
  const pg = document.querySelector('section.page:not(.hide)'); if(pg && !navKeepScroll) pg.scrollTop = 0;
}

// ---------- Refinements: the rotating pill carousel on top of a hub's sections (like the iPhone camera mode picker) ----------
// One shared component (Gym Buddy now, the Food Library next). The chosen pill always sits in the middle under a still highlight
// (the .mpill knob look); the row is a native scroll-snap strip, so swiping or tapping glides another pill into the middle.
// All pills are as wide as the longest label (measured when labels or the width change, never while moving), so every pill's
// place is known in advance and a frame only reads scrollLeft and writes transform + opacity. A disabled pill (Coming Soon)
// can be seen but never chosen. Reduce Motion: instant jumps, no scaling.
//   const c = pillCarousel(el, { items: [{ key, label: () => text, soon: true?, off: () => bool? }], onPick: key => … })
//   off: greyed out and never chosen while it returns true (no Coming Soon line); c.refresh() after it changes
//   c.set(key)   show this pill in the middle without calling onPick (when the page is drawn)
//   page: { area, views }  (Refinements #4) swiping the page sideways moves to the next or previous pill, like flipping photos:
//   the section follows the finger 1:1 (shared drag helper), then slides out while the next one slides in. views() = what is showing.
const CAR_GAP = 4, CAR_FADE = .6, CAR_SHRINK = .1, CAR_TURN = 38, CAR_PERSP = 360;   // neighbours: opacity down to .4, scale down to .9, turned away CAR_TURN degrees like the side of a wheel
function carFade(els){   // the content under the carousel: a light cross fade, never from blank
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  els.forEach(el => el && el.animate && el.animate(reduce ? [{ opacity: .6 }, { opacity: 1 }] : [{ opacity: .35, transform: 'translate3d(0,4px,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: reduce ? 120 : 240, easing: 'cubic-bezier(.3,1.3,.6,1)' }));
}
// Endless (Refinements #4, Petros): the pills are drawn three times in a row and the row always rests on the middle copy; after it
// settles on a copy to the left or right it jumps (unseen: same labels in the same places) back to the middle, so it never runs out.
// Petros: a real carousel. While the finger moves, the next section is already there, riding next to the current one: it comes in
// from the right (swipe left) or the left (swipe right) at the same speed, so there is never an empty page. Let go past the line (or
// flick) and both glide on together with the finger's speed; short of it, both spring back. Only transform changes while moving.
// page.viewsFor(key) = the elements of that section (in page order), page.prep(key) draws one that is not drawn in the background.
function swipePages(page, car, stepTo, pills){
  const NO = 'input,textarea,select,button.stepper,.pcar,.swipebox [data-id],.swipebox .exc,.swipebox .tpcard,.swipebox .card[data-tp],.swipebox .gitem2,.mxr,[data-noswipe],svg.anat,.anatomy';
  let w = 0, vs = [], nb = null, nbDir = 0, top0 = 0;   // nb: the neighbour section being shown { dir, els }
  page.area.style.touchAction = 'pan-y';   // sideways is ours: the phone never starts its own pan (which cancelled the swipe or made the page wobble); rows that scroll sideways inside still do
  if(getComputedStyle(page.area).position === 'static') page.area.style.position = 'relative';   // the neighbour is placed inside the page
  const sideScroll = t => { for(let e = t; e && e !== page.area; e = e.parentElement){ if(e.scrollWidth > e.clientWidth + 2){ const ox = getComputedStyle(e).overflowX; if(ox === 'auto' || ox === 'scroll') return true; } } return false; };
  // Petros (premium swipe): the pages ease back a little while they travel (deepest halfway, full size again when they land), each one
  // around the middle of the screen, so the stacked parts of a section stay joined. Transform only: nothing is measured while the finger moves.
  const DEPTH = .04, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cy = 0;   // the middle of the screen, in the page's own coordinates (read once when a drag starts)
  const sc = dx => still() || !w ? 1 : 1 - DEPTH * Math.sin(Math.PI * Math.min(1, Math.abs(dx) / w));
  const orig = (v, top) => { v.style.transformOrigin = `50% ${(cy - top).toFixed(1)}px`; };
  const put = (els, x, k) => els.forEach(v => { v.style.transform = `translate3d(${x.toFixed(1)}px,0,0) scale(${k.toFixed(4)})`; });
  function hideNb(){ if(!nb) return; nb.els.forEach(v => { v.getAnimations().forEach(a => a.cancel()); v.classList.add('hide'); ['position', 'top', 'left', 'width', 'transform', 'transformOrigin', 'willChange', 'zIndex', 'margin'].forEach(k => { v.style[k] = ''; }); }); nb = null; nbDir = 0; }
  function showNb(dir){   // the section on that side, drawn and laid next to the current one (same top, same width)
    if(nbDir === dir) return; hideNb(); const key = pills.peek(dir); if(!key || !page.viewsFor) return;
    const els = page.viewsFor(key).filter(Boolean); if(!els.length || els.some(v => vs.includes(v))) return;
    try{ if(page.prep) page.prep(key); }catch(e){}
    const c = vs[0], st = page.area.scrollTop; top0 = c.offsetTop;
    let y = top0 + Math.max(0, st - top0);   // scrolled down: the neighbour starts at the top of the screen
    els.forEach(v => { v.classList.remove('hide'); Object.assign(v.style, { position: 'absolute', top: y + 'px', left: c.offsetLeft + 'px', width: c.offsetWidth + 'px', margin: '0', zIndex: '1', willChange: 'transform' }); orig(v, y); y += v.offsetHeight; });
    nb = { dir, els }; nbDir = dir; }
  dragger(page.area, { axis: 'x', slop: 12,
    item: e => car.classList.contains('hide') || document.querySelector('.overlay.open') || e.target.closest(NO) || sideScroll(e.target) ? null : page.area,
    start: () => { w = page.area.clientWidth || 360; cy = page.area.scrollTop + page.area.clientHeight / 2; hideNb(); vs = page.views();
      vs.forEach(v => { v.getAnimations().forEach(a => a.cancel()); v.style.willChange = 'transform'; orig(v, v.offsetTop); }); },
    move: s => { const d = s.dx < 0 ? 1 : -1; if(Math.abs(s.dx) > 2) showNb(d); const k = sc(s.dx);
      put(vs, s.dx, k); if(nb) put(nb.els, s.dx + nb.dir * w, k); pills.drag(-s.dx / w); },
    end: (s, ok) => { const dx = s.dx, dir = dx < 0 ? 1 : -1;
      const clear = v => { v.style.transform = ''; v.style.opacity = ''; v.style.willChange = ''; }, k0 = sc(dx);
      const plain = v => { v.style.transformOrigin = ''; };   // once its spring is over
      const go = ok && !!nb && nb.dir === dir && (Math.abs(dx) > w * .28 || (Math.abs(s.vx) > .45 && Math.abs(dx) > 40 && Math.sign(s.vx) === Math.sign(dx)));
      const spring = { k: 210, damp: 1, fill: 'forwards' };   // one spring for both, so they stay joined
      if(!go){ pills.back(); const n0 = nb; vs.forEach(v => { clear(v); const a = springTo(v, { x: dx, s: k0 }, { x: 0 }, { x: s.vx }, { k: 260, damp: 1 }); a.onfinish = () => plain(v); });
        if(n0){ let a = null; n0.els.forEach(v => { v.style.transform = ''; a = springTo(v, { x: dx + n0.dir * w, s: k0 }, { x: n0.dir * w }, { x: s.vx }, { k: 260, damp: 1, fill: 'forwards' }); });
          if(a) a.onfinish = () => { if(nb === n0) hideNb(); }; else hideNb(); }
        return; }
      pills.lead(dir); const n0 = nb, old = vs; let last = null;
      old.forEach(v => { clear(v); springTo(v, { x: dx, s: k0 }, { x: -dir * w }, { x: s.vx }, spring); });
      n0.els.forEach(v => { v.style.transform = ''; last = springTo(v, { x: dx + dir * w, s: k0 }, { x: 0 }, { x: s.vx }, spring); });
      let done = false; const land = () => { if(done) return; done = true;
        if(nb !== n0){ old.forEach(v => { v.getAnimations().forEach(a => a.cancel()); if(!vs.includes(v)) plain(v); }); return; }   // a new drag took over
        navKeepScroll = true;
        if(!stepTo(dir)){ pills.back(); old.forEach(v => { v.getAnimations().forEach(a => a.cancel()); plain(v); }); hideNb(); navKeepScroll = false; return; }
        navKeepScroll = false;
        n0.els.forEach(v => { v.getAnimations().forEach(a => a.cancel()); ['position', 'top', 'left', 'width', 'transform', 'transformOrigin', 'willChange', 'zIndex', 'margin'].forEach(k => { v.style[k] = ''; }); });
        nb = null; nbDir = 0; old.forEach(v => { v.getAnimations().forEach(a => a.cancel()); plain(v); });
        page.area.scrollTop = Math.min(page.area.scrollTop, top0); };   // the new section stays exactly where it was on screen (scrolled down: its top at the top)
      if(last) last.onfinish = land; else land(); setTimeout(land, 900); } });
}
function pillCarousel(el, { items, onPick, page }){
  const n = items.length, R = 3;
  el.classList.add('pcar'); el.setAttribute('role', 'tablist');
  el.innerHTML = `<span class="pcknob" aria-hidden="true"></span><div class="pcrow"><i class="pcsp"></i>${Array.from({ length: n * R }, (_, i) => { const it = items[i % n], mid = i >= n && i < 2 * n;
    return `<button type="button" role="tab" data-car="${esc(it.key)}" data-i="${i}"${it.soon ? ' class="soon" aria-disabled="true"' : ''}${mid ? '' : ' tabindex="-1" aria-hidden="true"'}><span class="pcf"><b></b>${it.soon ? '<small></small>' : ''}</span></button>`; }).join('')}<i class="pcsp"></i></div>`;
  const row = el.querySelector('.pcrow'), btns = [...row.querySelectorAll('button')], faces = btns.map(b => b.firstChild), itm = i => items[i % n];
  const dis = i => { const it = itm(i); return !!(it.soon || (it.off && it.off())); };   // can be seen, never chosen   // faces: what turns and fades (the buttons stay square, so the snap reads true boxes)
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const head = page && page.area.querySelector('header h1');   // the page title: it names the pill in the highlight
  let shown = -1, leadI = -1;   // shown: the pill drawn as chosen (and named in the title) while the page swipe pushes the strip; leadI: the one a released swipe is going to
  let cur = -1, near = -1, step = 0, w = 0, labels = '', raf = 0, settleT = 0, jumping = false, gliding = false, hold = false;   // hold: this pill's own tap / swipe is picking, so set() must not jump the strip (the glide does the moving)
  // Petros: while the page under the pills is swiped, the pills turn with it like a wheel (the chosen label slides out of the highlight while
  // the next slides in). off = how far the strip is pushed past its scroll spot sl. While pushed, the strip's scroll snap is off (with snap
  // on, the browser re-snapped every frame and cancelled the push: the pills shook in place instead of following the finger).
  // Where the browser can tie an animation to a scroll position (iOS 26+, Chrome; class .pcnat), the turn and fade of every pill are done
  // by the browser itself, in step with the scroll at the screen's full frame rate: the push then really scrolls the strip, and a glide is
  // the browser's own smooth scroll. Elsewhere frame() draws each pill (transform), and a glide is sampled keyframes; both run off the
  // main thread, so drawing the new section never stalls them.
  const NAT = !!(window.CSS && CSS.supports('animation-timeline', 'view(inline)') && CSS.supports('animation-range', 'cover 0% cover 100%'));
  if(NAT) el.classList.add('pcnat');
  const nat = () => NAT && !reduce();
  let off = 0, pushed = false, sl = 0, sld = null;   // sld: the glide running now { from, to, t0, ms, done, tm }
  function push(){ if(pushed) return; pushed = true; sl = row.scrollLeft; row.style.scrollSnapType = 'none'; }
  function unpush(){ pushed = false; row.style.scrollSnapType = ''; }   // after the last frame(): the snap must see the strip at rest
  const ease = p => 1 - Math.pow(1 - p, 3);
  function stopSlide(){ if(!sld) return null; const s = sld; sld = null; clearTimeout(s.tm);   // freeze where it is now
    if(nat()){ off = row.scrollLeft - sl; row.scrollLeft = sl + off; }   // writing the spot stops the smooth scroll
    else { off = s.from + (s.to - s.from) * ease(Math.min(1, (performance.now() - s.t0) / s.ms)); frame(); faces.forEach(b => b.getAnimations().forEach(a => a.cancel())); }
    return s; }
  function endSlide(s){ if(sld !== s) return; sld = null; clearTimeout(s.tm); off = s.to;
    if(nat()) row.scrollLeft = sl + off; else { frame(); faces.forEach(b => b.getAnimations().forEach(a => a.cancel())); } if(s.done) s.done(); }   // .pcnat: never cancel (that would stop the browser's own turn)
  function dragOff(f){ if(!step) return; const s = stopSlide(); if(s && s.done) s.done();   // a new drag during a glide: finish that change first
    leadI = -1; push(); off = Math.max(-step, Math.min(step, f * step)); if(nat()) row.scrollLeft = sl + off; frame(); }
  function slideOff(to, ms, done){ if(!step){ if(done) done(); return; } stopSlide(); push(); const from = off;
    if(reduce() || Math.abs(to - from) < .5){ off = to; if(nat()) row.scrollLeft = sl + off; frame(); if(done) done(); return; }
    const s = sld = { from, to, t0: performance.now(), ms, done };
    if(nat()){ row.scrollTo({ left: sl + to, behavior: 'smooth' }); s.tm = setTimeout(() => endSlide(s), ms + 450); return; }   // ends on arrival (scroll handler); the timer is a safety net
    const N = Math.max(4, Math.round(ms / 16)), keys = btns.map(() => []);
    for(let k = 0; k <= N; k++){ const o = from + (to - from) * ease(k / N); btns.forEach((b, i) => { const [tf, op] = look(i, sl + o, o, false); keys[i].push({ transform: tf, opacity: op }); }); }
    faces.forEach((b, i) => b.animate(keys[i], { duration: ms, easing: 'linear', fill: 'forwards' }));
    s.tm = setTimeout(() => endSlide(s), ms); }
  function sliding(to){ return sld && Math.abs(sld.to - to) < .5 ? sld : null; }
  function measure(){   // only when labels or the width changed (never during a scroll)
    const txt = items.map(it => it.label()).join('|'), rw = row.clientWidth; if(!rw) return false;
    if(txt === labels && rw === w) return true;
    labels = txt; w = rw;
    btns.forEach((b, i) => { b.querySelector('b').textContent = itm(i).label(); const sm = b.querySelector('small'); if(sm) sm.textContent = t('carSoon'); });
    el.classList.add('meas'); const pw = Math.min(Math.ceil(Math.max(...btns.slice(n, 2 * n).map(b => b.scrollWidth))) + 12, Math.round(rw * (el.classList.contains('lbcar') ? .9 : .62))); el.classList.remove('meas');
    el.style.setProperty('--pw', pw + 'px'); step = pw + CAR_GAP; el.style.setProperty('--pr', (1.5 * step).toFixed(1) + 'px'); return true;
  }
  function look(i, x, o, red){   // pill i's transform + opacity when the strip is at x, pushed by o
    const d = Math.max(-1.5, Math.min(1.5, (i * step - x) / step)), a = Math.min(1, Math.abs(d)), tx = `translate3d(${(-o).toFixed(2)}px,0,0) `;
    return [red ? tx : `${tx}perspective(${CAR_PERSP}px) rotateY(${(d * CAR_TURN).toFixed(2)}deg) scale(${(1 - CAR_SHRINK * a).toFixed(4)})`,
      ((1 - CAR_FADE * a) * (dis(i) ? .5 : 1)).toFixed(3)]; }
  function frame(){ raf = 0; if(!step) return;
    const x = pushed ? sl + off : row.scrollLeft, red = reduce();   // pushed: no layout read while the finger moves
    if(!nat()) faces.forEach((f, i) => { const [tf, op] = look(i, x, off, red); f.style.transform = tf; f.style.opacity = op; });
    const k = Math.max(0, Math.min(btns.length - 1, Math.round(x / step)));
    if(k !== near){ if(near !== -1 && !jumping) Phone.haptic(); near = k; }   // a light tick each time a new pill reaches the middle
    if(pushed) show(leadI >= 0 ? leadI : dis(k) ? cur : k);   // Petros: while the page is swiped the highlight and the title follow the finger (they waited for the page to land)
    else if(cur >= 0 && !gliding && !jumping && !dis(k)) show(k);   // the strip itself swiped: the same (it waited for the strip to stop); a tap's glide keeps its target
  }
  function show(i){ if(i < 0 || i === shown) return; shown = i; btns.forEach((b, j) => b.classList.toggle('on', j === i)); if(head) head.textContent = itm(i).label(); }   // looks only: cur and the route change on landing
  function mark(i){ cur = shown = i; leadI = -1; btns.forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-selected', String(j === i)); }); }
  function centre(i, smooth){ if(!step) return; show(i); const sm = smooth && !reduce(); gliding = sm; row.style.scrollSnapType = sm ? 'none' : ''; row.scrollTo({ left: i * step, behavior: sm ? 'smooth' : 'auto' }); if(!sm) frame(); }
  function wrap(){   // back to the same pill in the middle copy, without any visible change
    if(cur < 0 || (cur >= n && cur < 2 * n) || !step) return; const j = n + cur % n;
    jumping = true; near = j; mark(j); row.scrollLeft = j * step; frame(); setTimeout(() => { jumping = false; }, 60); }
  const fade = () => { if(page) carFade(page.views()); };
  function pick(i){ if(i < 0 || dis(i)) { centre(cur, true); return; }
    if(i === cur) return; const same = cur >= 0 && cur % n === i % n; mark(i); if(!same){ hold = true; try{ onPick(itm(i).key); } finally{ hold = false; } fade(); } }
  function settle(){ clearTimeout(settleT); if(pushed) return; jumping = gliding = false; row.style.scrollSnapType = ''; if(!step) return; pick(Math.max(0, Math.min(btns.length - 1, Math.round(row.scrollLeft / step)))); if(!gliding){ wrap(); trim(); } }
  function trim(){   // the browser's snap reads the tilted pill's box and can stop a few px short: nudge the resting strip onto the exact spot
    if(cur < 0 || !step || pushed || sld) return; const e = cur * step - row.scrollLeft;
    if(Math.abs(e) > .5 && Math.abs(e) < step / 2){ row.style.scrollSnapType = 'none'; row.scrollLeft = cur * step; frame(); requestAnimationFrame(() => { row.style.scrollSnapType = ''; }); } }
  row.addEventListener('scroll', () => { if(!raf) raf = requestAnimationFrame(frame); clearTimeout(settleT);
    if(pushed){ if(sld && nat() && Math.abs(row.scrollLeft - sl - sld.to) < 1) endSlide(sld); return; }   // pushed by the page swipe: it picks, not the strip
    settleT = setTimeout(settle, 140); }, { passive: true });
  row.addEventListener('scrollend', () => { if(pushed){ if(sld && nat()) endSlide(sld); return; } if(step && Math.abs(row.scrollLeft / step - Math.round(row.scrollLeft / step)) * step < 2) settle(); });   // only once it rests on a pill
  row.addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; const i = +b.dataset.i;
    if(dis(i)){ Phone.haptic(); return; }
    if(i === cur) return; Phone.haptic(); const same = cur >= 0 && cur % n === i % n; mark(i); if(!same){ hold = true; try{ onPick(itm(i).key); } finally{ hold = false; } fade(); } centre(i, true); });
  function nextI(dir){ if(cur < 0) return -1; let i = cur;   // the next (1) or previous (-1) pill that can be chosen, round the loop; -1 if there is none
    for(let k = 0; k < n; k++){ i = (i + dir + 3 * n) % (3 * n); if(!dis(i)) break; }
    return i % n === cur % n ? -1 : i; }
  function stepTo(dir){   // move to nextI(dir); false if there is none
    const i = nextI(dir); if(i < 0) return false;
    const from = cur, was = pushed; mark(i); hold = true; try{ onPick(itm(i).key); } finally{ hold = false; }
    if(!was){ centre(i, true); return true; }
    const land = () => { if(near !== i) Phone.haptic(); off = 0; jumping = true; near = i; row.scrollLeft = sl = i * step; frame(); unpush(); setTimeout(() => { jumping = false; wrap(); }, 60); };
    const s = sliding((i - from) * step); if(s) s.done = land; else slideOff((i - from) * step, 240, land);   // the glide started on release carries on, one move
    return true; }
  function peek(dir){ const i = nextI(dir); return i < 0 ? null : itm(i).key; }   // the section a swipe that way would open
  if(page) swipePages(page, el, stepTo, { peek, drag: dragOff, back: () => { leadI = -1; slideOff(0, 260, () => { off = 0; frame(); unpush(); show(cur); }); },
    lead: dir => { leadI = nextI(dir); if(pushed) show(leadI); slideOff(dir * step, 380); } });   // lead: the new name shows the moment the finger lets go   // in step with the page glide (Petros: smoother)
  if(window.ResizeObserver) new ResizeObserver(() => { if(cur >= 0 && measure()) centre(cur, false); }).observe(el);
  function refresh(){ btns.forEach((b, i) => { const d = dis(i), off = d && !itm(i).soon; b.classList.toggle('off', off); if(d) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); }); frame(); }
  refresh();
  return {
    refresh,
    set(key){ const k = items.findIndex(it => it.key === key); if(k < 0) return;
      const i = cur >= 0 && cur % n === k ? cur : n + k;   // keep the copy it is on (a tap's glide may still be on its way there)
      if(!measure()) { mark(i); return; }
      if(hold){ if(i !== cur) mark(i); return; }
      if(i === cur && gliding) return;
      if(i !== cur) mark(i);
      if(Math.abs(row.scrollLeft - i * step) > 1){ jumping = true; near = i; centre(i, false); setTimeout(() => { jumping = false; }, 60); } else frame(); }
  };
}

// ---------- Food Preferences (setup step + Settings): allergies and foods you don't eat, saved in profile.foodPrefs (optional field) ----------
// the 14 allergens food labels must name (EU), and diets + foods people leave out; 'alcohol' is no longer offered (owner, Dec 2026)
// but a saved one still shows and stays (FP_AVOID_OLD)
const FP_ALLERGY = ['peanuts', 'tree_nuts', 'milk', 'eggs', 'fish', 'shellfish', 'molluscs', 'soy', 'gluten', 'sesame', 'celery', 'mustard', 'lupin', 'sulphites'];
const FP_AVOID = ['vegetarian', 'vegan', 'pescatarian', 'halal', 'kosher', 'pork', 'beef', 'lamb', 'chicken', 'seafood', 'dairy', 'mushrooms', 'onions', 'spicy'], FP_AVOID_OLD = ['alcohol'];
function foodPrefsHtml(fp){
  fp = fp || {}; const extra = x => String(x || '').split(/[,;\n]/).map(v => v.trim()).filter(Boolean);
  const chips = (list, pre, on, typed, side) => `<div class="tchips fpchips" data-fpside="${side}">${list.map(k => `<button type="button" data-fp="${k}" class="${(on || []).includes(k) ? 'on' : ''}">${esc(t(pre + k))}</button>`).join('')}${typed.map(x => `<button type="button" data-fpx class="on">${esc(x)}</button>`).join('')}</div>`;
  // "Type It In": a small pill next to the label opens a field; Add puts the word in as a chip (saved in allergyText / avoidText, as before)
  const head = (side, key) => `<div class="fphd"><label>${t(key)}</label><button type="button" class="fptype" data-fptype="${side}">${svgIcon('search', 14, 2.4)}<span>${t('fpType')}</span></button></div>
    <div class="fpadd hide" data-fpadd="${side}"><input autocomplete="off" enterkeyhint="done" aria-label="${esc(t('fpType'))}" placeholder="${esc(t('fpTypePh'))}"><button type="button" class="btn primary" data-fpaddgo="${side}">${t('fpAdd')}</button></div>`;
  const avoid = [...FP_AVOID, ...FP_AVOID_OLD.filter(k => (fp.avoid || []).includes(k))];
  return `<p class="sub">${t('fpSub')}</p>${head('a', 'fpAllergies')}${chips(FP_ALLERGY, 'fpA_', fp.allergies, extra(fp.allergyText), 'a')}
    <div class="fpwarn">${svgIcon('warn', 16, 2.2)}<span>${t('fpWarn')}</span></div>
    ${head('d', 'fpAvoid')}${chips(avoid, 'fpD_', fp.avoid, extra(fp.avoidText), 'd')}`;
}
// Type It In → Add: one more chip, already on; a word already there is just switched on
function foodPrefsAdd(root, side){ const box = root.querySelector(`[data-fpadd="${side}"]`), inp = box && box.querySelector('input'); if(!inp) return false;
  const w = inp.value.trim().replace(/[,;]/g, ' ').slice(0, 40); inp.value = ''; if(!w) return false;
  const list = root.querySelector(`.fpchips[data-fpside="${side}"]`), have = [...list.querySelectorAll('button')].find(b => b.textContent.trim().toLowerCase() === w.toLowerCase());
  if(have) have.classList.add('on'); else list.insertAdjacentHTML('beforeend', `<button type="button" data-fpx class="on">${esc(w)}</button>`);
  return true; }
function readFoodPrefs(root){
  const on = side => [...root.querySelectorAll(`.fpchips[data-fpside="${side}"] button.on[data-fp]`)].map(b => b.dataset.fp).filter(k => (side === 'a' ? FP_ALLERGY : [...FP_AVOID, ...FP_AVOID_OLD]).includes(k));
  const typed = side => { const w = [...root.querySelectorAll(`.fpchips[data-fpside="${side}"] button.on[data-fpx]`)].map(b => b.textContent.trim());
    const box = root.querySelector(`[data-fpadd="${side}"] input`), left = box && box.value.trim(); if(left) w.push(left.replace(/[,;]/g, ' ')); return w.join(', '); };
  return { allergies: on('a'), allergyText: typed('a'), avoid: on('d'), avoidText: typed('d') };
}
function saveFoodPrefs(fp){ if(fp.allergies.length || fp.allergyText || fp.avoid.length || fp.avoidText) profile.foodPrefs = fp; else delete profile.foodPrefs; saveProfile(); }

// ---------- First setup (Dec 2026, owner-approved Version 2 mock-up): full-screen pages after the app opens the first time.
// Welcome → General (language, theme, units, time, backup reminder) → About You (sex, age, height, weight, goal) → Your Training
// (days, time of day, level) → Your Food (allergies, foods you don't eat) → the app tour (js/tour.js) → Opening Gym Buddy.
// Every page has Skip: a skipped page saves nothing (a new user keeps the usual settings; a re-run keeps what they had). Gym Buddy is
// always the first tab and My Food Log the second (owner). Everything is saved when the food page is left, before the tour starts.
const SU_PAGES = ['general', 'you', 'train', 'food'], SU_TOD = { morning: '08:00', midday: '13:00', evening: '18:00' };
function suTod(v){ const h = +String(v || '18').slice(0, 2); return h < 11 ? 'morning' : h < 16 ? 'midday' : 'evening'; }
function openSetup(){
  const tg = targets || {}, gymDays = Object.entries(gymPlan).filter(([, p]) => p && p.tpl && p.tpl !== 'rest').map(([wd]) => +wd);
  SUP = { step: 'start', dir: 'r', skipped: [], sex: profile.sex || null, age: profile.age || '', h: profile.height || '', bw: tg.bw || latestWeight() || '', goal: tg.goal || 'bulk',
    gym: new Set(gymDays.length ? gymDays : [1, 3, 5]), tod: suTod(profile.gymTime), exp: profile.expSelf || null, fp: profile.foodPrefs || null, bk: !ui.bkRemindOff,
    look: { lang, theme: ui.theme ? { ...ui.theme } : null, units: ui.units ? { ...ui.units } : null, timeFmt: ui.timeFmt } };
  drawSetup(); open('ovSetup');
}
function suSeg(attr, opts, on){ return `<div class="seg su-seg">${opts.map(([v, l]) => `<button type="button" data-${attr}="${v}" class="${v === on ? 'on' : ''}" aria-pressed="${v === on}">${esc(l)}</button>`).join('')}</div>`; }
function suCards(attr, list, on){ return list.map(([v, ti, sub], i) => `<button type="button" class="su-card su-rise${v === on ? ' on' : ''}" style="animation-delay:${(0.1 + i * 0.06).toFixed(2)}s" data-${attr}="${v}" aria-pressed="${v === on}"><b>${esc(ti)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</button>`).join(''); }
function suKcalText(){ const bw = +SUP.bw; if(!(bw > 30)) return `<span>${t('su2KcalNeed')}</span>`;
  const tg = calcTargets(bw, SUP.goal, SUP.sex, +SUP.h); return `<span>${t('su2Kcal')}</span><b>${tg.gym.k.toLocaleString()} / ${tg.rest.k.toLocaleString()} kcal</b>`; }
function drawSetup(){
  const st = SUP.step, box = $('suBody'), enter = SUP.dir === 'l' ? 'su-inL' : 'su-inR';
  if(st === 'start'){
    box.innerHTML = `<div class="su-start"><img src="icon-192.png" alt="" class="su-logo"><h1 class="su-rise" style="animation-delay:.12s">${esc(t('su2Welcome'))}</h1>
      <p class="su-rise" style="animation-delay:.2s">${esc(t('su2Thanks'))}</p><p class="su-rise" style="animation-delay:.28s">${esc(t('su2Quick'))}</p>
      <div class="su-grow"></div><button type="button" class="btn primary su-go su-rise" style="animation-delay:.42s" data-sunav="next">${esc(t('su2Start'))}</button><p class="su-note">${esc(t('su2SkipNote'))}</p></div>`;
    return; }
  if(st === 'done'){
    const names = SUP.skipped.map(k => t('su2P_' + k)), txt = names.length ? t('su2DoneSkip', { x: names.join(', ') }) : t('su2DoneAll');
    box.innerHTML = `<div class="su-done"><div class="su-tick"><i class="su-ring"></i><span class="su-pop">${svgIcon('check', 44, 2.4)}</span></div><h1 class="su-rise" style="animation-delay:.25s">${esc(t('su2DoneT'))}</h1><p class="su-rise" style="animation-delay:.35s">${esc(txt)}</p></div>`;
    return; }
  const n = SU_PAGES.indexOf(st) + 1, wd = WD(), wf = t('wdFull').split(' ');
  let h = '';
  if(st === 'general'){ const th = themeNow(), u = UN(), tf = ui.timeFmt === '12' || ui.timeFmt === '24' ? ui.timeFmt : 'system';
    h = `<h2>${esc(t('su2GenT'))}</h2><p class="su-sub">${esc(t('su2GenSub'))}</p><span class="su-lbl">${esc(t('su2Lang'))}</span>
      <div class="su-two">${[['en', 'English'], ['el', 'Ελληνικά']].map(([v, l]) => `<button type="button" class="su-card su-lang${lang === v ? ' on' : ''}" data-sulang="${v}" aria-pressed="${lang === v}"><b>${l}</b></button>`).join('')}</div>
      <span class="su-lbl">${esc(t('su2Look'))}</span>
      <div class="su-row"><div><b>${esc(t('themeT'))}</b><span>${esc(t('su2ThemeSub'))}</span></div>${suSeg('suth', [['auto', t('su2Auto')], ['light', t('thLight')], ['dark', t('thDark')]], th.fixed ? null : ((ui.theme || {}).mode || 'auto'))}</div>
      <div class="su-row"><div><b>${esc(t('su2Units'))}</b><span>${esc(t('su2UnitsSub'))}</span></div>${suSeg('suun', [['metric', t('su2Metric')], ['imperial', t('su2Imperial')]], u.w === 'lb' ? 'imperial' : 'metric')}</div>
      <div class="su-row"><div><b>${esc(t('su2Time'))}</b><span>${esc(t('su2TimeSub'))}</span></div>${suSeg('sutf', [['system', t('su2Auto')], ['24', '24h'], ['12', '12h']], tf)}</div>
      <div class="su-row"><div><b>${esc(t('su2Bk'))}</b><span>${esc(t('su2BkSub'))}</span></div><button type="button" class="su-sw${SUP.bk ? ' on' : ''}" data-subk role="switch" aria-checked="${SUP.bk}" aria-label="${esc(t('su2Bk'))}"><i></i></button></div>`; }
  if(st === 'you'){
    const goals = [['bulk', t('su2G_bulk'), t('su2Gs_bulk')], ['cut', t('su2G_cut'), t('su2Gs_cut')], ['recomp', t('su2G_recomp'), t('su2Gs_recomp')]];
    h = `<h2>${esc(t('su2YouT'))}</h2><p class="su-sub">${esc(t('su2YouSub'))}</p><span class="su-lbl">${esc(t('su2Sex'))}</span>
      <div class="su-two">${[['m', t('suMale')], ['f', t('suFemale')]].map(([v, l]) => `<button type="button" class="su-chip${SUP.sex === v ? ' on' : ''}" data-susex="${v}" aria-pressed="${SUP.sex === v}">${esc(l)}</button>`).join('')}</div>
      <div class="su-three"><div><label class="su-lbl" for="suAge">${esc(t('su2Age'))}</label><input id="suAge" class="su-num" type="number" inputmode="numeric" value="${esc(SUP.age || '')}" placeholder="25"></div>
      <div><label class="su-lbl" for="suH">${esc(t('suHeight'))} · ${UN().h === 'ft' ? 'ft/in' : 'cm'}</label><input id="suH" class="su-num" ${UN().h === 'ft' ? 'type="text" inputmode="text"' : 'type="number" inputmode="numeric"'} value="${esc(hOut(SUP.h))}" placeholder="${UN().h === 'ft' ? '5\'10' : '178'}"></div>
      <div><label class="su-lbl" for="suBw">${esc(t('su2W'))} · ${bwU()}</label><input id="suBw" class="su-num" type="number" inputmode="decimal" step="any" value="${esc(bwOut(SUP.bw))}" placeholder="${bwU() === 'lb' ? '165' : '75'}"></div></div>
      <span class="su-lbl">${esc(t('su2Goal'))}</span><div class="su-list">${suCards('sugoal', goals, SUP.goal)}</div>
      <div class="su-kcal" id="suKcal">${suKcalText()}</div>`; }
  if(st === 'train'){ const cnt = SUP.gym.size;
    h = `<h2>${esc(t('su2TrT'))}</h2><p class="su-sub">${esc(t('su2TrSub'))}</p><span class="su-lbl">${esc(t('su2Days'))}</span>
      <div class="su-days">${WD1().map(d => `<button type="button" data-sugym="${d}" class="${SUP.gym.has(d) ? 'on' : ''}" aria-pressed="${SUP.gym.has(d)}" aria-label="${esc(wf[d])}">${esc(wd[d].slice(0, lang === 'el' ? 2 : 1))}</button>`).join('')}</div>
      <p class="su-count">${esc(cnt ? t(cnt === 1 ? 'su2Day1' : 'su2DaysN', { n: cnt }) : t('su2Day0'))}</p>
      <span class="su-lbl">${esc(t('su2When'))}</span><div class="su-three">${['morning', 'midday', 'evening'].map(v => `<button type="button" class="su-chip${SUP.tod === v ? ' on' : ''}" data-sutod="${v}" aria-pressed="${SUP.tod === v}">${esc(t('su2T_' + v))}</button>`).join('')}</div>
      <span class="su-lbl">${esc(t('su2Exp'))}</span><div class="su-list">${suCards('suexp', ['new', 'mid', 'some', 'years'].map(v => [v, t('su2E_' + v), t('su2Es_' + v)]), SUP.exp)}</div>`; }
  if(st === 'food'){ const fp = SUP.fp || {}, none = !(fp.allergies || []).length && !(fp.avoid || []).length && !fp.allergyText && !fp.avoidText;
    h = `<h2>${esc(t('su2FoodT'))}</h2><p class="su-sub">${esc(t('su2FoodSub'))}</p><button type="button" class="su-card su-all${none ? ' on' : ''}" data-suall aria-pressed="${none}"><b>${esc(t('su2EatAll'))}</b></button>
      <div class="su-fp">${foodPrefsHtml(fp)}</div>`; }
  box.innerHTML = `<div class="su-top"><button type="button" class="pbk" data-sunav="back" data-ta="back" aria-label="${esc(t('back'))}">${svgIcon('back', 22, 2.2)}</button><span class="su-pg">${esc(t('su2Page', { n, m: SU_PAGES.length + 1 }))}</span><span class="su-sp"></span></div>
    <div class="su-bars">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>
    <div class="su-bd scrl"><div class="${enter}">${h}</div></div>
    <div class="su-ft"><button type="button" class="btn su-skip" data-sunav="skip">${esc(t('su2Skip'))}</button><button type="button" class="btn primary" data-sunav="next">${esc(t('su2Continue'))}</button></div>`;
}
function readSetup(){ const v = id => $(id) ? $(id).value.trim() : null;
  if($('suBw')){ const w = v('suBw'); SUP.bw = w ? Math.round(bwIn(w) * 10) / 10 : ''; }
  if($('suH')){ const x = v('suH'); SUP.h = x ? Math.round(hIn(x)) : ''; }
  if($('suAge')){ const a = Math.round(+v('suAge')); SUP.age = a >= 13 && a <= 100 ? a : ''; }
  if(SUP.step === 'food' && $('suBody').querySelector('.su-fp')) SUP.fp = readFoodPrefs($('suBody').querySelector('.su-fp')); }

// Engines 1.0 fix 11: how far under maintenance a cut goes, on average over the week, for THIS body: about 0.6% of body weight a week (7,700 kcal a kg), never
// more than 20% under maintenance. The one rule, for new targets (calcTargets) and the "your targets could change" card (js/athlete/checkins.js).
// Targets already saved never change by it on their own: only a new setup, or a recalculation the person accepts
const cutOff = (bw, maint) => Math.min(bw * .006 * 7700 / 7, maint * .2);
const CUT_GYM = 114;   // rest days sit 200 under gym days; with about 3 gym days a week a gym day is this much over the week's average
function calcTargets(bw, goal, sex, hcm){
  sex = sex || profile.sex; hcm = hcm || profile.height;
  if(sex && hcm > 120){   // 0.6.2: from sex + height + weight, lightly active + training; Coaches 3.0 B2: your age when given (else ~25 assumed)
    const age = +profile.age >= 13 && +profile.age <= 100 ? +profile.age : 25, maint = (10 * bw + 6.25 * hcm - 5 * age + (sex === 'f' ? -161 : 5)) * 1.5, gymK = maint + { bulk: 250, recomp: 0, cut: CUT_GYM - cutOff(bw, maint) }[goal];
    const prot = Math.round(bw * (goal === 'cut' ? 2.2 : 2) / 5) * 5, fpk = sex === 'f' ? .1 : 0;
    const mk = (k, fatPerKg) => { const f = Math.round(bw * fatPerKg / 5) * 5, kk = Math.round(k / 50) * 50; return { k: kk, p: prot, f, c: Math.max(0, Math.round((kk - prot * 4 - f * 9) / 4 / 5) * 5) }; };
    return { goal, bw, sex, h: hcm, gym: mk(gymK, .9 + fpk), rest: mk(gymK - (goal === 'cut' ? 200 : 250), 1 + fpk) };
  }
  const kg = { bulk: 36, recomp: 33, cut: 33 - (cutOff(bw, bw * 33) - CUT_GYM) / bw }[goal], prot = Math.round(bw * (goal === 'cut' ? 2.2 : 2) / 5) * 5;
  const mk = (k, fatPerKg) => { const f = Math.round(bw * fatPerKg / 5) * 5, kk = Math.round(k / 50) * 50; return { k: kk, p: prot, f, c: Math.max(0, Math.round((kk - prot * 4 - f * 9) / 4 / 5) * 5) }; };
  return { goal, bw, gym: mk(bw * kg, .9), rest: mk(bw * kg - (goal === 'cut' ? 200 : 250), 1) };
}

// Skip: this page saves nothing; the General page also goes back to how it was when the setup opened
function suSkipPage(){ const st = SUP.step; if(!SUP.skipped.includes(st)) SUP.skipped.push(st);
  if(st === 'general'){ const L = SUP.look; if(L.theme) ui.theme = { ...L.theme }; if(L.units) ui.units = { ...L.units }; else delete ui.units;
    if(L.timeFmt) ui.timeFmt = L.timeFmt; else delete ui.timeFmt; SUP.bk = !ui.bkRemindOff; saveUI(); applyTheme(); if(lang !== L.lang) setLang(L.lang); renderAll(); } }
function suMove(d){ const i = SU_PAGES.indexOf(SUP.step);
  if(d < 0){ if(i <= 0){ SUP.dir = 'l'; SUP.step = 'start'; } else { SUP.dir = 'l'; SUP.step = SU_PAGES[i - 1]; } drawSetup(); return; }
  if(SUP.step === 'start'){ SUP.dir = 'r'; SUP.step = SU_PAGES[0]; drawSetup(); return; }
  if(i < SU_PAGES.length - 1){ SUP.dir = 'r'; SUP.step = SU_PAGES[i + 1]; drawSetup(); return; }
  finishSetup(); }
function finishSetup(){
  const sk = k => SUP.skipped.includes(k);
  if(!sk('general')){ if(SUP.bk) delete ui.bkRemindOff; else ui.bkRemindOff = true; }
  if(!sk('you')){ if(SUP.sex) profile.sex = SUP.sex; if(SUP.h > 120 && SUP.h < 240) profile.height = SUP.h; if(SUP.age) profile.age = SUP.age;
    if(SUP.bw > 30){ if(!Object.keys(weights || {}).length){ weights[todayKey()] = SUP.bw; Store.save('weights', weights); }
      const tg = calcTargets(+SUP.bw, SUP.goal, SUP.sex, +SUP.h), gAt = targets && targets.goal === tg.goal && targets.goalAt ? targets.goalAt : todayKey(); targets = targetsStamp(targets, { ...(targets || {}), ...tg, goalAt: gAt }); Store.save('targets', targets); } }   // goalAt: RECOVERY+ judges food only since the goal's last change
  if(!sk('train')){ if(SUP.exp) profile.expSelf = SUP.exp; profile.gymTime = SU_TOD[SUP.tod] || '18:00';
    WD1().forEach(d => { const p = { ...(gymPlan[d] || {}) };
      if(SUP.gym.has(d)){ if(!p.tpl || p.tpl === 'rest') p.tpl = 'gym'; p.time = p.time || profile.gymTime; } else if(p.tpl === 'gym') delete p.tpl;
      if(p.tpl || p.work) gymPlan[d] = p; else delete gymPlan[d]; });
    saveG('plan'); }
  if(!sk('food') && SUP.fp) saveFoodPrefs(SUP.fp);
  ui.gymFirst = true; applyTabOrder(); ui.setupDone = true; ui.lang = lang; saveUI(); saveProfile(); renderAll(); go('gym');
  // the tour, then Opening Gym Buddy (Reduce Motion: the tour still runs; it only moves less)
  Tour.start(() => { SUP.step = 'done'; drawSetup(); setTimeout(() => { if($('ovSetup').classList.contains('open')) close('ovSetup'); }, 1700); });
}

// ---------- weekly backup, one tap to the share sheet (iCloud Drive / Files) ----------
function backupBlob(){ return new Blob([JSON.stringify(Store.snapshot(), null, 2)], { type: 'application/json' }); }

async function backupNow(){
  const name = `tracker-backup-${todayKey()}.json`, blob = backupBlob();   // 0.7.3: the date is in the file name
  try{ await Phone.shareFile(blob, name);
    ui.lastBackup = new Date().toISOString(); saveUI(); toast(t('bkDone'), undefined, undefined, 'backup'); shellBkLast(); renderAll();
  }catch(e){ if(e && e.name !== 'AbortError') toast(e.message || 'backup', undefined, undefined, 'file-error'); }
}

function ask(msg, yes, no){
  return new Promise(res => { ASK = res; $('askMsg').textContent = msg; $('askYes').textContent = yes || t('ok_'); $('askNo').textContent = no || t('cancel'); open('ovAsk'); });
}

function syncSel(s){ const b = s.nextElementSibling; if(b && b.classList.contains('selbtn')) b.firstChild.textContent = selLabel(s); }

function enhanceSel(s){
  if(s.dataset.enh) { syncSel(s); return; } s.dataset.enh = '1'; s.classList.add('nsel');
  const b = document.createElement('button'); b.type = 'button'; b.className = 'selbtn'; b.innerHTML = `<span></span><i>${svgIcon('down', 18, 2.2)}</i>`; b.firstChild.textContent = selLabel(s);
  if(s.style.flex) b.style.flex = s.style.flex;
  s.after(b);
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); PICKSEL = s;
    const lbl = s.id && document.querySelector(`label[for="${s.id}"]`);
    $('pickT').textContent = (lbl && lbl.textContent.trim()) || t('pickT');   // never an empty title
    $('pickList').innerHTML = [...s.options].map((o, i) => `<button class="pickopt ${i === s.selectedIndex ? 'on' : ''}" data-pi="${i}" ${o.disabled ? 'disabled' : ''}>${esc(o.textContent)}${i === s.selectedIndex ? `<b>${svgIcon('check', 18, 2.4)}</b>` : ''}</button>`).join('');
    open('ovPick'); });
}

// ---------- numbers: comma or point both work (Greek keyboards type a comma) ----------
function fixNum(inp){
  if(inp.type !== 'number' || inp.dataset.nfix) return; inp.dataset.nfix = '1';
  const im = inp.getAttribute('inputmode'); inp.type = 'text'; inp.setAttribute('inputmode', im === 'numeric' ? 'numeric' : 'decimal'); inp.setAttribute('autocomplete', 'off');
}


// ---------- animations: sheets slide in/out, new rows fade in, removed rows fade out ----------
function close(id){ AI.noteClose(id); const el = $(id); if(!el) return; const was = el.classList.contains('open'); if(was) Draft.closed(id);
  const pose = was && el._ra && !reducedMotion() ? sheetPose(el) : null; if(el._ra){ el._ra.stop(); el._ra = null; if(!pose) el.classList.remove('reopen'); }   // closed again while still gliding in: carry on from where it is
  if(id === 'ovAsk' && ASK){ const r = ASK; ASK = null; r(false); }   // pulled down or Back: a question closed without an answer is a No
  const deepBack = was ? stackOut(el) : false;   // two windows at once (stackIn below): bring the one behind forward, or slide back out of a deeper page
  el.classList.remove('open'); if(id === 'ovScan'){ stopScan(); shopScanClosed(); } if(id === 'ovSession') keepAwake(false); if(id === 'ovExPick') $('pkBulb').classList.add('hide'); if(id === 'ovExPick' && was && typeof gymEmptyBack === 'function') gymEmptyBack(); if(id === 'ovCoach' && was) Coach.closed();
  // body.ovopen stays on until the 200 ms close animation ends, so a sliding-out sheet never passes under the title bar
  const sync = () => document.body.classList.toggle('ovopen', !!document.querySelector('.overlay.open,.overlay.closing'));
  stripSync();
  // the exit is the window's kind in the motion set (css/motion.css, docs/popup-redesign/RULES.md); a window pulled off screen by the finger has already left
  if(deepBack){ el.classList.add('closing'); clearTimeout(el._ct); el._ct = setTimeout(() => { el.classList.remove('closing', 'deep', 'deepmove'); sync(); }, deepBack); }
  else if(was && !el._pulled && !matchMedia('(prefers-reduced-motion: reduce)').matches){ el.classList.add('closing'); if(pose) glide(el, pose, exitPose(el), outMs(), 'cubic-bezier(.4,0,1,1)'); clearTimeout(el._ct);
    el._ct = setTimeout(() => { if(el._ra){ el._ra.stop(); el._ra = null; } el.classList.remove('closing', 'reopen', 'deephide', 'deep'); sync(); }, outMs()); }
  else el.classList.remove('deephide', 'deep');
  const pulledUnder = el._pulled && el._pullUnder; el._pulled = false; el._pullUnder = null; sync();
  if(pulledUnder && pulledUnder.classList.contains('open')){ pulledUnder._pulled = true; close(pulledUnder.id); } }   // a deeper page pulled down takes its whole window with it

// ---------- two windows at once (owner, Dec 2026; docs/popup-redesign/RULES.md rule 14) ----------
// A pop-up opened from inside another pop-up either slides in INSIDE it (a deeper step of the same thing: its page comes in from the right in the same
// glass frame, which glides to the new height; Back slides it out), or, for a separate window (POP_SEPARATE: a question, a scanner, a celebration),
// the one behind steps back (smaller, darker, round corners) and only one dark layer stays. Pulling the front window down moves the one behind with the finger.
// Only transform, clip-path and opacity move (css/motion.css kinds 6 and 7).
const POP_SEPARATE = '#ovAsk,#ovLang,#ovScan,#ovAch,#ovAchList,#ovRank,#ovStreak,#ovSummary';
function popUnder(el){ return [...document.querySelectorAll('.overlay.open.popov')].filter(o => o !== el && o.id !== 'ovLang')
  .sort((a, b) => (+b.style.zIndex || 0) - (+a.style.zIndex || 0))[0] || null; }
function stackIn(el, under){ if(!under) return;
  if(el.matches(POP_SEPARATE)){ el._sb = under; el.classList.add('ontop'); stepBack(under, true); return; }
  el._deep = under; under._deepKid = el; el.classList.add('deep'); [under, el].forEach(o => { const x = o.querySelector(':scope>.sheet'); if(x) x.classList.add('settled'); });
  slideInside(under, el, 1, () => under.classList.add('deephide')); }
function stepBack(ov, on){ const sh = ov.querySelector(':scope>.sheet'); if(!sh) return;
  if(on && !sh._dim){ const d = sh._dim = document.createElement('div'); d.className = 'popdim'; d.setAttribute('aria-hidden', 'true'); sh.appendChild(d); }
  clearTimeout(ov._sbT); ov.classList.remove('sbdrag'); ov.style.removeProperty('--sbp');
  if(on){ sh.classList.add('settled'); ov.classList.add('sbk', 'stepback'); return; }
  ov.classList.remove('stepback'); ov._sbT = setTimeout(() => ov.classList.remove('sbk'), 400); }
// el is closing: undo what stackIn did. Returns how long a slide back out of a deeper page takes (ms), or 0.
function stackOut(el){
  if(el._sb){ const sb = el._sb; el._sb = null; el.classList.remove('ontop'); if(sb.classList.contains('open')) stepBack(sb, false); }
  el.classList.remove('stepback', 'sbk', 'sbdrag'); el.style.removeProperty('--sbp');
  document.querySelectorAll('.overlay.ontop').forEach(o => { if(o._sb === el){ o._sb = null; o.classList.remove('ontop'); } });   // its question stays, with its own dim again
  const kid = el._deepKid; el._deepKid = null;
  if(kid){ kid._deep = null;
    if(kid._slide && kid._slide.dir < 0){ stopSlide(kid); el.classList.add('deephide'); kid.classList.remove('deepmove'); clearTimeout(kid._ct);   // closed together (Save): the page on show leaves with the window
      kid._ct = setTimeout(() => { kid.classList.remove('closing', 'deep'); }, outMs()); }
    else if(kid.classList.contains('open')){ const ks = kid.querySelector(':scope>.sheet'); const fresh = !!kid._slide; stopSlide(kid); if(fresh && ks) ks.classList.remove('settled'); kid.classList.remove('deep'); el.classList.add('deephide'); } }   // (just opened: it rises in as usual)   // the window under a deeper page closed by itself: the page stays as a window of its own
  const par = el._deep; el._deep = null; if(!par) return 0; par._deepKid = null;
  if(!par.classList.contains('open')){ el.classList.remove('deep'); return 0; }
  if(el._pulled){ el._pullUnder = par; return 0; }
  par.classList.remove('deephide'); const sh = el.querySelector(':scope>.sheet'); if(sh) sh.classList.add('settled');
  if(reducedMotion()) return 0;
  el.classList.add('deepmove'); slideInside(el, par, -1); return 300; }
function stopSlide(ov){ const sl = ov && ov._slide; if(!sl) return; sl.anims.forEach(a => a.cancel()); sl.ghost.remove();
  [sl.from, sl.to].forEach(o => { o._slide = null; o.classList.remove('deepmove'); const sh = o.querySelector(':scope>.sheet'); if(sh) sh.classList.remove('glassoff'); }); }
// from's page leaves and to's page arrives inside one glass frame. dir 1: deeper (from the right), -1: back (from the left)
function slideInside(from, to, dir, done){ stopSlide(from); stopSlide(to);
  const fsh = from.querySelector(':scope>.sheet'), tsh = to.querySelector(':scope>.sheet'), low = dir > 0 ? from : to, lsh = low.querySelector(':scope>.sheet');
  if(reducedMotion() || !fsh || !tsh || !lsh){ if(done) done(); return; }
  const W = lsh.offsetWidth, hf = fsh.offsetHeight, ht = tsh.offsetHeight, H = Math.max(hf, ht), R = getComputedStyle(lsh).borderTopLeftRadius || '30px';
  const bottom = lsh.offsetTop + lsh.offsetHeight, cs = getComputedStyle(lsh), g = document.createElement('div'); g.className = 'popghost';
  Object.assign(g.style, { left: lsh.offsetLeft + 'px', top: (bottom - H) + 'px', width: W + 'px', height: H + 'px', borderRadius: `${R} ${R} 0 0`, backgroundColor: cs.backgroundColor,
    backdropFilter: cs.backdropFilter, webkitBackdropFilter: cs.webkitBackdropFilter || cs.backdropFilter, boxShadow: cs.boxShadow, borderTop: cs.borderTop });
  low.insertBefore(g, lsh);   // in the lower window, under both pages: neither page is blurred by the frame
  const ms = dir > 0 ? 440 : 300, ease = dir > 0 ? 'cubic-bezier(.32,.72,0,1)' : 'cubic-bezier(.22,1,.36,1)', o = { duration: ms, easing: ease, fill: 'forwards' };
  const ins = (t, r, l) => `inset(${t}px ${r}px 0px ${l}px round ${R} ${R} 0px 0px)`, out = dir > 0 ? -W : W;
  fsh.classList.add('glassoff'); tsh.classList.add('glassoff'); from.classList.add('deepmove'); to.classList.add('deepmove');
  const anims = [
    g.animate([{ clipPath: ins(H - hf, 0, 0) }, { clipPath: ins(H - ht, 0, 0) }], o),
    fsh.animate([{ transform: 'translate3d(0,0,0)', clipPath: ins(0, 0, 0) }, { transform: `translate3d(${out}px,0,0)`, clipPath: ins(Math.max(0, hf - ht), dir < 0 ? W : 0, dir > 0 ? W : 0) }], o),
    tsh.animate([{ transform: `translate3d(${-out}px,0,0)`, clipPath: ins(Math.max(0, ht - hf), dir > 0 ? W : 0, dir < 0 ? W : 0) }, { transform: 'translate3d(0,0,0)', clipPath: ins(0, 0, 0) }], o)];
  const sl = { from, to, dir, anims, ghost: g }; from._slide = to._slide = sl;
  anims[0].onfinish = () => { if(from._slide !== sl) return; if(done) done(); stopSlide(from); }; }

// windows that are NOT flagged as pop-ups: full-screen pages (POP_FULL) and windows with their own motion (POP_OWN: the coach chat grows out of its bubble,
// the exercise picker is pulled up by the finger, the rank banner, the live workout)
const POP_FULL = '.setpage,.formpage,.themepage,.session,.pksheet,.wqsheet,.rcptsheet,.cxsheet,.supage,.tourpage', POP_OWN = '#ovCoach,#ovRankFx,#ovSession,#ovExPick';
// motion set: how long a window takes to leave (one number for every kind, css --m-out-ms) and where each kind leaves to
const outMs = () => +getComputedStyle(document.documentElement).getPropertyValue('--m-out-ms') || 260;
function exitPose(el){ const sh = el.querySelector(':scope>.sheet');
  if(sh && (sh.classList.contains('pop') || sh.classList.contains('pksheet') || el.classList.contains('popany'))) return { tf: 'translate3d(0,100%,0)', op: '1', bo: '0' };
  if(el.classList.contains('searchy')) return { tf: 'translate3d(0,-10px,0)', op: '0', bo: '0' };
  return { tf: 'translate3d(0,48px,0)', op: '0', bo: '0' }; }

// 0.7.10.7: the solid strip under the clock (body::before, theme.css) matches what is under it: the page, the page dimmed behind a floating window, or a full-screen window
function stripSync(){ const top = [...document.querySelectorAll('.overlay.open')].sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0)).pop();
  const full = top && (top.matches('#ovSummary,#ovRankFx.rkup') || !!top.querySelector(':scope>.sheet:is(.setpage,.formpage,.themepage,.session,.pksheet,.wqsheet,.rcptsheet)'));
  document.body.dataset.strip = !top ? '' : !full ? 'dim' : top.id === 'ovWkQR' ? 'paper' : ''; }

// 0.7.10.7: once a window has finished sliding / growing in, its animation is dropped (.settled, theme.css). An ended animation that still
// holds its last frame keeps the window on its own layer, and iPhone draws the text on such a layer softly (the chat window grew from scale .2 and stayed "scale 1")
// V3: a window that is told to open while it is still sliding out glides back from where it is (transform + opacity only, no jump), and one that
// is already open is left alone (restarting its slide made it flicker). Nothing here touches the window's contents, timers or scroll.
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the graph window's motion (owner, 22 Dec 2026: look B "Deep Glass", "a nice flowing animation", no glow on the last dot) ----------
// graphFlow(root, t0): every svg[data-gf] in root draws itself in one flowing move: the line runs left to right with its end dot riding the tip,
// the colour under it washes in behind the tip with a soft edge, points light up as the line passes them, bars rise one after another like a wave with their numbers
// on top. The svg is written in its finished state (Reduce Motion, no script, a redraw = simply there). t0 = when the move began, so a graph that is
// redrawn half way (the chat redraws while words come in) goes on from where it was.
// Markup: .gf-s one series (.gf-a its fill, .gf-r its line(s), .gf-l the path the dot follows, .gf-tip the dot) · .gf-pt a point · .gf-bar a bar,
// .gf-n its number (same order) · .gf-late comes in at the end
const GF_MS = 1700, GF_WAIT = 180, GF_LINE = .8, GF_SOFT = 90, gfEase = p => p * p * (3 - 2 * p), gf01 = v => Math.max(0, Math.min(1, v)); let gfId = 0;
function graphFlow(root, t0){ if(!root || reducedMotion()) return; const at = t0 || performance.now();
  if(performance.now() - at < GF_WAIT + GF_MS) root.querySelectorAll('svg[data-gf]').forEach(s => gfRun(s, at)); }
function gfRun(svg, at){
  if(svg._gfEnd) svg._gfEnd();
  const all = c => [...svg.querySelectorAll(c)], num = (e, k) => +e.getAttribute(k), NS = 'http://www.w3.org/2000/svg', undo = [];
  const S = all('.gf-s').map(g => { const ln = g.querySelector('.gf-l'), tip = g.querySelector('.gf-tip'), len = ln.getTotalLength(), n = 160, X = [], Y = [];
    for(let i = 0; i <= n; i++){ const q = ln.getPointAtLength(len * i / n); X.push(q.x); Y.push(q.y); }
    const mk = (tag, o, up) => { const e = document.createElementNS(NS, tag); Object.entries(o).forEach(([k, v]) => e.setAttribute(k, v)); up.appendChild(e); return e; }, box = { x: X[0] - 12, y: -60, height: 400, width: 0 };
    const put = (c, tag, at) => { const el = g.querySelector(c); if(!el) return null; const id = 'gfc' + (++gfId), w = mk(tag, { id }, g); el.setAttribute(at, `url(#${id})`); undo.push(() => { el.removeAttribute(at); w.remove(); }); return w; };
    const cp = put('.gf-r', 'clipPath', 'clip-path'), r = cp && mk('rect', box, cp), mask = put('.gf-a', 'mask', 'mask'); let a = null;
    if(mask){ Object.entries({ maskUnits: 'userSpaceOnUse', x: -100, y: -60, width: 700, height: 400 }).forEach(([k, v]) => mask.setAttribute(k, v)); const gr = mk('linearGradient', { id: mask.id + 'g' }, mask);
      mk('stop', { offset: 0, 'stop-color': '#fff' }, gr); mk('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, gr); a = [mk('rect', { ...box, fill: '#fff' }, mask), mk('rect', { ...box, width: GF_SOFT, fill: `url(#${gr.id})` }, mask)]; }
    if(tip){ const cx = tip.getAttribute('cx'), cy = tip.getAttribute('cy'); undo.push(() => { tip.setAttribute('cx', cx); tip.setAttribute('cy', cy); }); }
    return { X, Y, tip, a, r, k: 0 }; });
  const fade = e => { undo.push(() => { e.style.opacity = ''; }); return e; };
  const pts = all('.gf-pt').map(e => [fade(e), num(e, 'cx')]), late = all('.gf-late').map(fade), nums = all('.gf-n').map(fade);
  const bars = all('.gf-bar').map((e, i) => { const y = num(e, 'y'), h = num(e, 'height'), t = nums[i]; undo.push(() => { e.setAttribute('y', y); e.setAttribute('height', h); if(t) t.removeAttribute('transform'); }); return { e, y, h, t }; });
  const x0 = Math.min(...S.map(s => s.X[0])), x1 = Math.max(...S.map(s => s.X[s.X.length - 1])), gap = .42 / Math.max(1, bars.length - 1);
  const end = () => { undo.forEach(f => f()); svg._gfEnd = null; }; let live = true; svg._gfEnd = () => { live = false; end(); };
  const draw = p => {
    const x = x0 + (x1 - x0) * gfEase(gf01(p / GF_LINE)), more = GF_SOFT * gfEase(gf01((p - GF_LINE) / (1 - GF_LINE)));   // the fill's soft edge ends at the tip, then fills up
    S.forEach(s => { const n = s.X.length - 1, tx = Math.max(s.X[0], Math.min(s.X[n], x)); while(s.k < n - 1 && s.X[s.k + 1] < tx) s.k++;
      const a = s.X[s.k], b = s.X[s.k + 1], ty = s.Y[s.k] + (s.Y[s.k + 1] - s.Y[s.k]) * (b > a ? gf01((tx - a) / (b - a)) : 0);
      if(s.r) s.r.setAttribute('width', tx - s.X[0] + 12); if(s.a){ const e = tx - GF_SOFT + more; s.a[0].setAttribute('width', Math.max(0, e - s.X[0] + 12)); s.a[1].setAttribute('x', e); } if(s.tip){ s.tip.setAttribute('cx', tx); s.tip.setAttribute('cy', ty); } });
    pts.forEach(([e, px]) => { e.style.opacity = gf01((x - px) / 16); }); late.forEach(e => { e.style.opacity = gf01((p - .8) / .2); });
    bars.forEach((b, i) => { const g = 1 - (1 - gf01((p / .9 - i * gap) / .58)) ** 3, h = Math.max(.01, b.h * g); b.e.setAttribute('y', b.y + b.h - h); b.e.setAttribute('height', h);
      if(b.t){ b.t.setAttribute('transform', `translate(0 ${(b.h - h).toFixed(2)})`); b.t.style.opacity = gf01(g * 1.6 - .3); } }); };
  const step = now => { if(!live) return; if(!svg.isConnected){ live = false; return; } const p = (now - at - GF_WAIT) / GF_MS; if(p >= 1){ live = false; end(); return; } draw(gf01(p)); requestAnimationFrame(step); };
  step(performance.now()); }
// ---------- touching a graph (Athlete Tree step 6) ----------
// A graph with points carries them in data-ix: [[x, y, value, when, day?], …] in its own units, inside a .gwix box with a .scrub mark and a .sbmtip.
// chartTouch(box, pick): a tap shows the nearest point's value and day, a sideways drag runs along the points with the finger (the shared dragger; a
// drag up or down still scrolls). The point stays shown. pick(svg, point) hears it, null when it is cleared. Layout is read once, when the finger goes down.
function chartAt(svg, i){ const P = svg._ix || (svg._ix = JSON.parse(svg.dataset.ix)), q = P[i], g = svg.querySelector('.scrub'), box = svg.closest('.gwix'), tip = box && box.querySelector('.sbmtip'); if(!q || !g || !tip) return null;
  const b = svg.viewBox.baseVal, l = g.querySelector('.sl'), c = g.querySelector('.sd'); if(svg._gfEnd) svg._gfEnd(); l.setAttribute('x1', q[0]); l.setAttribute('x2', q[0]); c.setAttribute('cx', q[0]); c.setAttribute('cy', q[1]); g.style.opacity = 1;
  tip.innerHTML = `<b>${esc(q[2])}</b><span>${esc(q[3])}</span>`; tip.style.opacity = 1; const x = q[0] / b.width * 100;
  box.style.setProperty('--ix', x.toFixed(2) + 'cqw'); svg._i = i; return q; }
function chartTouch(box, pick){ let r = null;
  const at = (svg, cx) => { const P = svg._ix || (svg._ix = JSON.parse(svg.dataset.ix)), x = (cx - r.left) / r.width * svg.viewBox.baseVal.width; let i = 0; P.forEach((q, k) => { if(Math.abs(q[0] - x) < Math.abs(P[i][0] - x)) i = k; });
    if(svg._i === i) return; const q = chartAt(svg, i); if(q){ Phone.haptic(); if(pick) pick(svg, q); } };
  dragger(box, { axis: 'x', slop: 5, item: e => e.target.closest('svg[data-ix]'), start: s => { r = s.it.getBoundingClientRect(); at(s.it, s.x); }, move: s => at(s.it, s.x) });
  box.addEventListener('click', e => { const s = e.target.closest('svg[data-ix]'); if(s){ r = s.getBoundingClientRect(); at(s, e.clientX); } }); }
function sheetPose(el){ const sh = el.querySelector(':scope>.sheet'); if(!sh) return null; const c = getComputedStyle(sh); return { sh, tf: c.transform, op: c.opacity, bo: getComputedStyle(el, '::before').opacity }; }
function glide(el, p, to, ms, ease, done){
  el.classList.add('reopen');   // motion.css: the CSS slide steps aside while this one runs
  const a = p.sh.animate([{ transform: p.tf, opacity: p.op }, { transform: to.tf, opacity: to.op }], { duration: ms, easing: ease, fill: 'forwards' });
  let b = null; try{ b = el.animate([{ opacity: p.bo }, { opacity: to.bo }], { duration: ms, easing: ease, fill: 'forwards', pseudoElement: '::before' }); }catch(e){}
  const ra = el._ra = { a, stop(){ a.cancel(); if(b) b.cancel(); } };
  if(done) a.onfinish = () => { if(el._ra === ra){ ra.stop(); el._ra = null; done(); } }; }
// V3: shared sliding pill rows (.chips): the browser scrolls them natively (touch + trackpad). A mouse wheel turns the row sideways, and a mouse can drag it;
// a drag never counts as a tap on a pill. Rows that do not overflow are left alone, so the page still scrolls normally over them.
(function(){ let d = null;
  addEventListener('wheel', e => { const r = e.target.closest && e.target.closest('.chips'); if(!r || e.ctrlKey || r.scrollWidth <= r.clientWidth + 1) return;
    if(e.deltaX || !(e.deltaMode === 1 || (Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY)))) return;   // trackpads already send real sideways movement
    const max = r.scrollWidth - r.clientWidth, to = r.scrollLeft + (e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY); if((to <= 0 && r.scrollLeft <= 0) || (to >= max && r.scrollLeft >= max)) return;   // at the end: let the page scroll
    e.preventDefault(); r.scrollLeft = to; }, { passive: false });
  addEventListener('pointerdown', e => { const r = e.pointerType === 'mouse' && e.button === 0 && e.target.closest && e.target.closest('.chips'); if(r && r.scrollWidth > r.clientWidth + 1) d = { r, x: e.clientX, l: r.scrollLeft, moved: false }; });
  // the finger's place is only stored on each move and written once per frame; a cancelled pointer (window lost, alert) ends the drag
  let raf = 0; const draw = () => { raf = 0; if(d && d.moved) d.r.scrollLeft = d.l - d.dx; };
  addEventListener('pointermove', e => { if(!d) return; d.dx = e.clientX - d.x; if(!d.moved && Math.abs(d.dx) > 5) d.moved = true; if(d.moved && !raf) raf = requestAnimationFrame(draw); });
  addEventListener('pointerup', () => { if(d && d.moved){ draw(); const r = d.r; r._noTap = true; setTimeout(() => { r._noTap = false; }, 0); } d = null; });
  addEventListener('pointercancel', () => { cancelAnimationFrame(raf); raf = 0; d = null; });
  addEventListener('click', e => { const r = e.target.closest && e.target.closest('.chips'); if(r && r._noTap){ e.stopPropagation(); e.preventDefault(); } }, true);
})();
function settle(el){ const sh = el.querySelector(':scope>.sheet'); if(!sh) return; sh.classList.remove('settled');
  const done = e => { if(e.target !== sh) return; sh.removeEventListener('animationend', done); if(el.classList.contains('open')) sh.classList.add('settled'); };
  sh.addEventListener('animationend', done); }

// loading rows (grey bars that shimmer) and the centred empty state, as in the approved designs
const skRows = n => Array.from({ length: n }, () => '<div class="skr"><div class="sk sk1"></div><div class="sk2"><div class="sk" style="height:14px;width:62%"></div><div class="sk" style="height:11px;width:38%"></div></div></div>').join('');
const emptyState = (icon, title, sub) => `<div class="pop-empty"><span class="pe-ic">${svgIcon(icon, 26, 2)}</span><b>${esc(title)}</b><span>${esc(sub)}</span></div>`;
// pull a pop window down by its top (grab line / title bar) to take it off: follows the finger 1:1 with transform, the dim behind lightens with it;
// on release it leaves at the finger's speed (no jump back, no second exit) or springs home
function popPull(sh, onClose){ if(sh._pp) return; sh._pp = 1; const ov = sh.parentNode; let h = 0, sb = null, dp = null;   // onClose: a window with its own way out (Log Food's Back) leaves the same way
  dragger(sh, { axis: 'y', slop: 6, item: e => e.target.closest('.pop-hd,.pop-grab') || (e.clientY - sh.getBoundingClientRect().top < 22 ? sh : null), claim: () => true,
    start: () => { h = sh.offsetHeight || 1; stopSlide(ov); sh.getAnimations().forEach(a => a.cancel()); sh.style.transition = 'none'; sh.style.willChange = 'transform'; ov.classList.add('pulling');
      // two windows at once: the window stepped back behind this one (or, under a deeper page, its window's dim) follows the finger
      sb = ov._sb && ov._sb.classList.contains('open') ? ov._sb : null; dp = ov._deep && ov._deep.classList.contains('open') ? ov._deep : null;
      if(sb) sb.classList.add('sbdrag'); if(dp) dp.classList.add('pulling'); },
    // down: 1:1 with the finger; up: it gives a little and less and less (at most ~24 px), the sheet's own colour fills under it
    move: st => { const dy = st.dy >= 0 ? st.dy : -Math.min(24, -rubber(st.dy, 160) * .5); sh.style.transform = `translate3d(0,${dy.toFixed(1)}px,0)`; const p = Math.min(1, Math.max(0, dy) / h);
      ov.style.setProperty('--po', (1 - p).toFixed(3)); if(sb) sb.style.setProperty('--sbp', p.toFixed(3)); if(dp) dp.style.setProperty('--po', (1 - p).toFixed(3)); },
    end: (st, ok) => { const up = st.dy < 0, dy = up ? -Math.min(24, -rubber(st.dy, 160) * .5) : st.dy; sh.style.willChange = ''; sh.style.transform = ''; sh.style.transition = '';
      if(ok && (dy > h * .28 || (st.vy > .5 && dy > 30))){
        const ms = Math.max(140, Math.min(300, (h - dy) / Math.max(st.vy, 1.2)));   // carry the finger's speed: a flick leaves fast, a slow drag a little slower
        const a = sh.animate([{ transform: `translate3d(0,${dy}px,0)` }, { transform: `translate3d(0,${h}px,0)` }], { duration: ms, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' });
        let b = null, b2 = null; try{ b = ov.animate([{ opacity: Math.max(0, 1 - dy / h) }, { opacity: 0 }], { duration: ms, fill: 'forwards', pseudoElement: '::before' }); }catch(e){}
        if(dp) try{ b2 = dp.animate([{ opacity: Math.max(0, 1 - dy / h) }, { opacity: 0 }], { duration: ms, fill: 'forwards', pseudoElement: '::before' }); }catch(e){}
        if(sb){ sb.classList.remove('sbdrag'); sb.style.setProperty('--sbp', '1'); }   // the window behind finishes coming forward as this one leaves
        a.onfinish = () => { ov._pulled = true; ov.classList.add('pulled'); if(dp) dp.classList.add('pulled'); if(onClose) onClose(); else close(ov.id); ov.classList.remove('pulling'); ov.style.removeProperty('--po');
          if(dp){ dp.classList.remove('pulling'); dp.style.removeProperty('--po'); }
          requestAnimationFrame(() => { a.cancel(); if(b) b.cancel(); if(b2) b2.cancel(); ov.classList.remove('pulled'); if(dp) dp.classList.remove('pulled'); }); };
        return; }
      ov.style.removeProperty('--po'); if(sb){ sb.classList.remove('sbdrag'); sb.style.removeProperty('--sbp'); } if(dp){ dp.classList.remove('pulling'); dp.style.removeProperty('--po'); }
      if(!dy){ ov.classList.remove('pulling'); return; }
      const sp = springTo(sh, { y: dy }, { y: 0 }, { y: up ? 0 : st.vy }), done = () => ov.classList.remove('pulling');   // keeps the fill under it until it is home
      sp.finished.then(done, done); } }); }

function open(id){
  if(AI.holdOpen(id)) return;   // an AI answer is landing: the window waits behind the AI bubble
  const el = $(id), live = el.classList.contains('open'), pose = !live && el.classList.contains('closing') && !reducedMotion() ? sheetPose(el) : null;
  if(el._ra){ el._ra.stop(); el._ra = null; }
  stopSlide(el); const under = live || pose ? null : popUnder(el); el.classList.remove('deep', 'deephide', 'deepmove', 'ontop');
  el.classList.remove('closing'); clearTimeout(el._ct); el.style.zIndex = ++zTop; if(!live){ Draft.opened(id); if(typeof Profiler !== 'undefined' && Profiler.win) Profiler.win(id); } el.classList.add('open'); document.body.classList.add('ovopen'); stripSync();
  if(pose){ const sh = pose.sh; sh.classList.remove('settled'); glide(el, pose, { tf: 'none', op: '1', bo: '1' }, 260, 'cubic-bezier(.22,1,.36,1)', () => { sh.classList.add('settled'); el.classList.remove('reopen'); }); }
  else { el.classList.remove('reopen'); if(!live) settle(el); }
  // search windows sit in the top two thirds at a fixed size (the list drops down under the box); short ones float in the middle at a steady size
  if(el.querySelector(':scope>.sheet.pop')){ el.classList.remove('center', 'searchy'); el.classList.add('popov'); const psh = el.querySelector(':scope>.sheet.pop'); psh.querySelectorAll('.pbk:empty').forEach(b => { b.innerHTML = svgIcon('back', 22, 2.2); }); psh.querySelectorAll(':scope>.pop-tabs.tuck').forEach(b => b.classList.remove('tuck')); popFit(psh); psh._h = 0; popWatch(psh); popPull(psh); stackIn(el, under); requestAnimationFrame(() => { popFit(psh); psh._h = psh.offsetHeight; }); return; }   // pop-up redesign windows keep their own fixed size, docked at the bottom
  const searchy = !!el.querySelector('input[type=search],input.search,#exSearch,#iSearch,#lSearch,#fSearch2'); el.classList.toggle('searchy', searchy);
  // every other pop-up window is flagged as a pop-up too (docs/popup-redesign/RULES.md): docked at the bottom, rises in, pulled down to close, a little see-through.
  // Full-screen pages and the windows with their own motion (POP_OWN) are left as they are.
  const osh = el.querySelector(':scope>.sheet'); if(osh && !el.matches(POP_OWN) && !osh.matches(POP_FULL)){ el.classList.remove('center'); el.classList.add('popov', 'popany'); osh._h = 0; popPull(osh); popWatch(osh); stackIn(el, under); requestAnimationFrame(() => { osh._h = osh.offsetHeight; }); return; }
  if(searchy){ el.classList.remove('center'); return; }
  if(id === 'ovSession' || id === 'ovAsk' || id === 'ovCoach') return;   // 0.7.9.2: the coach chat places itself (coach.js lay)
  requestAnimationFrame(() => { const sh = el.querySelector('.sheet'); if(!sh) return; el.classList.add('measure'); const hgt = sh.offsetHeight; el.classList.remove('measure');
    el.classList.toggle('center', hgt < (window.innerHeight || 700) * .7); });
}

// ======================= settings + data =======================
// 0.7.7: Settings is a page inside the Profile tab (the gear at the top right of Profile); Back returns to Profile
function fillSettings(){ if(typeof drawAiProv === 'function') drawAiProv(null, true); if(typeof drawWeigh === 'function') drawWeigh();   /* Body Weight chart in Settings › Your Body (Dec 2026) */ setSeg('#sLang', lang); status($('keyStatus'), ''); $('keyStatus').style.color = '';
  $('keySteps').innerHTML = KEY_STEPS[lang === 'el' ? 'el' : 'en'].map(x => `<li>${x}</li>`).join('');
  setSeg('#sSex', profile.sex || ''); $('sH').type = UN().h === 'ft' ? 'text' : 'number'; $('sH').placeholder = UN().h === 'ft' ? `5'10` : 'cm'; $('sH').value = hOut(profile.height); if($('sAge')) $('sAge').value = +profile.age > 0 ? profile.age : ''; $('sW').placeholder = bwU(); $('sW').value = bwOut(latestWeight() || (targets && targets.bw) || ''); AIUsage.draw(); if(typeof FixLog !== 'undefined') FixLog.draw(); if(typeof drawAiMem === 'function') drawAiMem(); if(typeof drawAiStyle === 'function') drawAiStyle(); if(typeof AthleteCycle !== 'undefined') AthleteCycle.draw(); fillTargets(); }
function openSettings(){ document.querySelectorAll('.overlay.open').forEach(o => close(o.id)); fillSettings(); const h = location.hash.slice(1); if(h === 'settings') return;
  if(tabOf(h) === 'profile') go('settings'); else { ui.lastIn_profile = 'settings'; saveUI(); switchTab(0, 'profile'); } }

// ---------- 0.7.9: profile photo + name (Settings › Photo and Name, or tap your circle on Profile) ----------
// Camera or photo library through Phone.pickPhoto; drag and zoom it inside the circle; saved as a 192 px JPEG in profile.photo (synced, in backups).
const PH_PX = 192, PH_BOX = 200;
let PCROP = null;   // while placing a new photo: { img, w, h, x, y, z }
const pfPhoto = () => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(profile.photo || '') ? profile.photo : '';
const pfInitial = () => ((profile.name || Account.current().name || '').trim().charAt(0) || '').toUpperCase();
function avatarHtml(){ const p = pfPhoto(), i = pfInitial(); return p ? `<img class="avimg" src="${p}" alt="">` : i ? `<b class="avini">${esc(i)}</b>` : ''; }
function railAvatar(){ const r = document.querySelector('#rail [data-tab="profile"] .ri'); if(!r) return;
  r.innerHTML = avatarHtml() || svgIcon('user', 22, 2); const rl = $('rail'); if(rl) pillQueue(rl); }
// 0.7.9.1: the photo is sized once so it just fills the circle (z = 1); pinching (1× – 4×) and dragging only change its transform.
// x / y = how far its centre sits from the circle's centre. It always covers the circle: no empty edges.
const PH_ZMAX = 4;
const phBase = () => PH_BOX / Math.min(PCROP.w, PCROP.h);
function phCover(){ return phBase() * PCROP.z; }
function phLimits(z){ const c = PCROP, s = phBase() * z; return { mx: Math.max(0, (c.w * s - PH_BOX) / 2), my: Math.max(0, (c.h * s - PH_BOX) / 2) }; }
function phClamp(){ const c = PCROP; c.z = Math.max(1, Math.min(PH_ZMAX, c.z)); const { mx, my } = phLimits(c.z);
  c.x = Math.max(-mx, Math.min(mx, c.x)); c.y = Math.max(-my, Math.min(my, c.y)); }
function phDrawCrop(free){ const c = PCROP, im = $('phCirc').querySelector('img'); if(!c || !im) return; if(!free) phClamp();   // free: mid-gesture, edges rubber-band
  im.style.transform = `translate3d(${c.x.toFixed(2)}px,${c.y.toFixed(2)}px,0) scale(${c.z.toFixed(4)})`; }
function phSizeImg(){ const c = PCROP, s = phBase(), w = c.w * s, h = c.h * s;   // once per photo: the only layout change
  Object.assign(c.img.style, { width: w + 'px', height: h + 'px', marginLeft: -w / 2 + 'px', marginTop: -h / 2 + 'px' }); }
function drawPhoto(){
  const crop = !!PCROP, circ = $('phCirc'); circ.classList.toggle('cropping', crop);
  if(crop){ circ.innerHTML = ''; circ.appendChild(PCROP.img); PCROP.img.className = 'phimg'; phSizeImg(); phDrawCrop(); }
  else circ.innerHTML = avatarHtml() || svgIcon('user', 72, 1.6);
  $('phHint').classList.toggle('hide', !crop); $('phCropBtns').classList.toggle('hide', !crop);
  $('phBtns').classList.toggle('hide', crop); $('phDel').classList.toggle('hide', crop || !pfPhoto());
  $('phCam').innerHTML = `${svgIcon('camera', 18, 2)}<span>${esc(t('phTake'))}</span>`; $('phLib').innerHTML = `${svgIcon('image', 18, 2)}<span>${esc(t('phChoose'))}</span>`;
  $('phName').value = profile.name || ''; if(typeof Social !== 'undefined') Social.drawAuto();
}
function openPhoto(){ PCROP = null; drawPhoto(); open('ovSProfile'); }
async function phPick(src){
  const f = await Phone.pickPhoto(src); if(!f) return;
  const url = URL.createObjectURL(f), img = new Image(); img.alt = ''; img.draggable = false;
  img.onload = () => { PCROP = { img, url, w: img.naturalWidth, h: img.naturalHeight, x: 0, y: 0, z: 1 }; drawPhoto(); };
  img.onerror = () => { URL.revokeObjectURL(url); toast(t('phBad'), undefined, undefined, 'photo-error'); }; img.src = url;
}
function phEnd(){ if(PCROP) URL.revokeObjectURL(PCROP.url); PCROP = null; drawPhoto(); }
function phSave(){
  const c = PCROP; if(!c) return; phClamp(); const s = phCover(), k = PH_PX / PH_BOX, cv = document.createElement('canvas'); cv.width = cv.height = PH_PX;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, PH_PX, PH_PX); ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c.img, (PH_BOX / 2 + c.x - c.w * s / 2) * k, (PH_BOX / 2 + c.y - c.h * s / 2) * k, c.w * s * k, c.h * s * k);
  profile.photo = cv.toDataURL('image/jpeg', .82); saveProfile(); phEnd(); railAvatar(); if(typeof renderProfile === 'function') renderProfile(); Phone.haptic(); toast(t('phSaved'), undefined, undefined, 'photo');
}
function phRemove(){ delete profile.photo; saveProfile(); drawPhoto(); railAvatar(); if(typeof renderProfile === 'function') renderProfile(); }
function phName(v){ v = (v || '').trim().slice(0, 40); if(v) profile.name = v; else delete profile.name; saveProfile(); drawPhoto(); railAvatar(); if(typeof renderProfile === 'function') renderProfile(); }

function setLang(l){ lang = l; ui.lang = l; saveUI(); applyLang(); route(); }

function tabIdx(tab){ return TABS.indexOf(tab); }   // where a tab sits on the bar now

// swipe right-to-left past 1/3 (or a quick flick) to delete: finger on a phone, mouse drag on a computer. 0.7.9.1: on the shared
// drag helper: the row follows the finger 1:1, then carries on out with the finger's speed or springs back home
function makeSwipeDelete(box, itemSel, onDelete, opts){
  opts = opts || ({ '.exc': { skip: '.setrow,.rbwrap,.sethead,.newset,.endex2,.adddrop,.exdone,.expills,.attdial' }, '.setrow': { buttons: true } })[itemSel] || {};
  const ok = t => !t.closest(opts.buttons ? 'input,textarea,select' : 'input,textarea,select,button,.stepper,.sbox') && !(opts.skip && t.closest(opts.skip));
  let w = 0;
  dragger(box, { axis: 'x', slop: 10,
    item: e => { const c = e.target.closest(itemSel); return c && box.contains(c) && ok(e.target) ? c : null; },
    claim: dx => dx < 0 && !document.body.classList.contains('sorting'),
    start: s => { const c = s.it; w = c.offsetWidth || 300; s.ready = false; c.getAnimations().forEach(a => a.cancel()); c.classList.add('swiping'); c.style.transition = 'none'; c.style.willChange = 'transform'; },
    move: s => { const c = s.it, dx = s.dx <= 0 ? s.dx : rubber(s.dx, 60), pr = Math.min(1, Math.max(0, -dx) / (w / 3));
      c.style.transform = `translate3d(${dx.toFixed(1)}px,0,0)`; c.style.setProperty('--sw', pr.toFixed(3));
      if((pr >= 1) !== s.ready){ s.ready = pr >= 1; c.classList.toggle('swready', s.ready); if(s.ready) Phone.haptic(); } },
    end: (s, fine) => { const c = s.it, dx = s.dx <= 0 ? s.dx : rubber(s.dx, 60); c.style.transform = ''; c.style.willChange = '';
      if(fine && (-dx >= w / 3 || (s.vx < -.6 && -dx > 40))){ c.style.setProperty('--sw', 1); c.classList.add('swready');
        springTo(c, { x: dx }, { x: -w * 1.1 }, { x: Math.min(s.vx, -.9) }, { k: 260, damp: 1, fill: 'forwards', op: [1, 0] }); setTimeout(() => onDelete(c), 190); return; }
      c.style.setProperty('--sw', 0); c.classList.remove('swready');
      springTo(c, { x: dx }, { x: 0 }, { x: s.vx }).finished.then(() => { c.style.transition = ''; c.classList.remove('swiping'); }, () => {}); } });
  box.classList.add('swipebox');
}

// ---------- 0.7.9.1: ONE drag helper for everything you move with a finger ----------
// Robot bubbles + the trash circle (AI.drag), swipe-to-delete rows (makeSwipeDelete),
// reordering exercise cards (makeSortable), the profile photo crop. Pointer events with pointer capture; the finger's position is
// only stored on pointermove and drawn once per frame (requestAnimationFrame); layout is read at the start, never during the move.
// A drag that has been claimed blocks the page's scroll (non-passive touchmove), so iPhone never takes it over half-way.
//   dragger(el, o) → { busy() }
//     o.item(e)     the element being dragged (for a list: e.target.closest(row)); null = not a drag here. Default: el
//     o.axis        'x' | 'y' | 'xy': which way a move must go to become a drag (the other way stays a page scroll). Default 'xy'
//     o.claim(dx, dy, s) optional finer test once the finger has moved `slop` px (e.g. only leftwards); false = let it go
//     o.hold        ms to press still before the drag starts (long press; moving first = a scroll). Default 0
//     o.slop        px before a move counts. Default 8
//     o.start(s)    the drag begins (s.it = the element, s.x0/y0 = where the finger went down)
//     o.move(s)     once per frame: s.dx / s.dy = how far the finger has moved (1:1), s.x / s.y = where it is
//     o.end(s, ok)  let go: s.vx / s.vy = the finger's speed (px per ms); ok = false when the phone cancelled the touch
//     o.multi(e)    a second finger touched down (pinch): the drag gives way
function dragger(el, o){
  o = o || {}; const axis = o.axis || 'xy', slop = o.slop ?? 8; let s = null, raf = 0, tm = 0;
  const frame = () => { raf = 0; if(s && s.on && o.move){ bgHold(); o.move(s); } };
  const track = e => { const now = e.timeStamp || performance.now(), dt = now - s.t;
    if(dt > 0){ const k = Math.min(1, dt / 32); s.vx += ((e.clientX - s.x) / dt - s.vx) * k; s.vy += ((e.clientY - s.y) / dt - s.vy) * k; }   // smoothed finger speed
    s.x = e.clientX; s.y = e.clientY; s.t = now; s.dx = s.x - s.x0; s.dy = s.y - s.y0; };
  const begin = () => { s.on = true; try{ el.setPointerCapture(s.id); }catch(x){} if(o.start) o.start(s); if(!raf) raf = requestAnimationFrame(frame); };
  el.addEventListener('pointerdown', e => {
    if(s || (e.pointerType === 'mouse' && e.button > 0) || !e.isPrimary) return;
    const it = o.item ? o.item(e) : el; if(!it) return;
    s = { it, id: e.pointerId, type: e.pointerType, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, dx: 0, dy: 0, vx: 0, vy: 0, t: e.timeStamp || performance.now(), on: false, held: !o.hold };
    if(o.hold) tm = setTimeout(() => { tm = 0; if(s && !s.on){ s.held = true; begin(); } }, o.hold);
  });
  el.addEventListener('pointerdown', e => { if(s && !e.isPrimary && o.multi){ const was = s; finish(was, false); o.multi(e); } });
  el.addEventListener('pointermove', e => { if(!s || e.pointerId !== s.id) return; track(e);
    if(!s.on){ const ax = Math.abs(s.dx), ay = Math.abs(s.dy); if(Math.max(ax, ay) < slop) return;
      if(!s.held){ s = null; clearTimeout(tm); return; }   // moved before the long press: a scroll
      const way = axis === 'x' ? ax > ay * 1.2 : axis === 'y' ? ay > ax * 1.2 : true;
      if(!way || (o.claim && !o.claim(s.dx, s.dy, s))){ s = null; return; }
      begin(); }
    if(e.cancelable) e.preventDefault(); if(!raf) raf = requestAnimationFrame(frame); });
  const finish = (was, ok) => { s = null; clearTimeout(tm); cancelAnimationFrame(raf); raf = 0; if(!was.on) return;
    if(performance.now() - was.t > 80){ was.vx = 0; was.vy = 0; }   // the finger stopped before letting go: no fling
    if(o.move) o.move(was); if(o.end) o.end(was, ok);
    if(ok){ const eat = ev => { ev.stopImmediatePropagation(); ev.preventDefault(); }; el.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', eat, true), 60); } };   // no tap on what you just let go
  el.addEventListener('pointerup', e => { if(s && e.pointerId === s.id) finish(s, true); });
  el.addEventListener('pointercancel', e => { if(s && e.pointerId === s.id) finish(s, false); });
  el.addEventListener('touchmove', e => { if(s && (s.on || (s.held && o.hold)) && e.cancelable) e.preventDefault(); }, { passive: false });   // a claimed drag: the page doesn't scroll
  el.addEventListener('contextmenu', e => { if(s && o.hold) e.preventDefault(); });
  return { busy: () => !!(s && s.on) };
}
// ---------- the bottom bar's tabs can be moved, like iPhone apps (owner, 31 Dec 2026) ----------
// Hold a tab for RAIL_HOLD ms: the tabs shake and the held one is picked up; it follows the finger 1:1 and the others step aside. While they
// shake any tab can be dragged at once (no hold). A tap anywhere but on the tabs, a page change or leaving the app
// ends it; that tap does nothing else. A tap on a tab while they shake does nothing.
// Saved in ui.tabs (left → right) as each tab lands. The app opens on the first tab. The selected-tab circle travels with its tab.
const RAIL_HOLD = 2000, RAIL_SLOP = 24;   // ms; px the thumb may drift while holding
function railSort(){
  const bar = $('rail'); let on = false, d = null, eat = false, dropAt = 0, first0 = '';
  const kids = () => [...bar.querySelectorAll(':scope>[data-tab]')], T = (x, y, s) => `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)${s ? ` scale(${s})` : ''}`;
  const enter = () => { on = true; unpress(); first0 = TABS[0]; bar.classList.add('edit'); document.body.classList.remove('pillsunk'); toast(t('navEdit'), undefined, undefined, 'info'); };
  const leave = () => { if(!on) return; if(d && d.land) d.land(); on = false; bar.classList.remove('edit');
    if(TABS[0] !== first0) toast(t('navFirst', { n: bar.querySelector(`[data-tab="${TABS[0]}"] .sr`).textContent }), undefined, undefined, 'info'); };
  // put the tabs down in the order they are now: same frame as the redraw, so nothing jumps
  const land = (c, save) => { if(d !== c) return; d = null; const k = c.knob;
    [c.it, k].forEach(e => e && e.getAnimations().forEach(a => a.id === 'rail' && a.cancel())); c.list.forEach(e => { e.style.transform = ''; e.style.transition = 'none'; }); c.it.classList.remove('lift');
    if(save && c.to !== c.from){ const o = c.list.map(e => e.dataset.tab); o.splice(c.to, 0, o.splice(c.from, 1)[0]);
      delete ui.tabs; if(o.join() !== tabOrder().join()) ui.tabs = o; saveUI(); drawTabs(); }
    if(k){ k.style.transition = 'none'; k._at = undefined; pillSync(bar); }
    void bar.offsetWidth; c.list.forEach(e => { e.style.transition = ''; }); if(k) k.style.transition = ''; };
  const o = {
    start: s => { if(!on) enter(); const list = kids(), it = s.it, from = list.indexOf(it), r = it.getBoundingClientRect(), w = it.offsetWidth, left = (innerWidth - bar.offsetWidth) / 2 + bar.clientLeft;
      // the shrunk bar grows back as it is picked up: measured from its full size, so the tab stays under the finger
      const y0 = bar.offsetTop + bar.clientTop + it.offsetTop + it.offsetHeight / 2, sel = list.findIndex(e => e.classList.contains('on')), knob = bar.querySelector(':scope>.knob'), xs = list.map(e => e.offsetLeft);
      d = { it, list, from, to: from, w, xs, sel, knob: sel > -1 ? knob : null, kx: sel > -1 ? xs[sel] + (w - RAIL_KNOB) / 2 : 0, ky: (bar.clientHeight - RAIL_KNOB) / 2,
        ox: r.left + r.width / 2 - (left + xs[from] + w / 2), oy: r.top + r.height / 2 - y0, x: 0, y: 0 };
      it.classList.add('lift'); if(d.knob && sel === from) d.knob.style.transition = 'none'; Phone.haptic(); },
    move: s => { const c = d; if(!c) return; c.x = s.dx + c.ox; c.y = s.dy + c.oy;
      c.it.style.transform = T(c.x, c.y, 1.12); if(c.knob && c.sel === c.from) c.knob.style.transform = T(c.kx + c.x, c.ky + c.y, 1.12);
      const to = Math.max(0, Math.min(c.list.length - 1, Math.round((c.xs[c.from] + c.x - c.xs[0]) / c.w))); if(to === c.to) return; c.to = to; Phone.haptic();
      c.list.forEach((e, i) => { if(i === c.from) return; const sh = i > c.from && i <= to ? -c.w : i < c.from && i >= to ? c.w : 0; e.style.transform = sh ? T(sh, 0) : ''; if(c.knob && i === c.sel) c.knob.style.transform = T(c.kx + sh, c.ky); }); },
    end: (s, ok) => { const c = d; if(!c) return; dropAt = performance.now();
      if(!ok){ c.to = c.from; c.list.forEach((e, i) => { if(i !== c.from) e.style.transform = ''; }); if(c.knob && c.sel !== c.from) c.knob.style.transform = T(c.kx, c.ky); }   // the phone took the touch: everything goes home
      const dx = (c.to - c.from) * c.w, v = { x: s.vx, y: s.vy }, fly = (e, x, y) => { const a = springTo(e, { x: x + c.x, y: y + c.y, s: 1.12 }, { x: x + dx, y, s: 1 }, v, { damp: 1, fill: 'forwards' }); a.id = 'rail'; return a; };
      if(c.knob && c.sel === c.from) fly(c.knob, c.kx, c.ky);
      c.land = () => land(c, ok); fly(c.it, 0, 0).finished.then(c.land, () => {}); } };
  const pick = e => { if(d){ if(!d.land) return null; d.land(); } return e.target.closest('#rail>[data-tab]'); };
  dragger(bar, { ...o, hold: RAIL_HOLD, slop: RAIL_SLOP, item: e => on ? null : pick(e) });
  dragger(bar, { ...o, slop: 5, item: e => on ? pick(e) : null });
  // the held icon grows during the 2 seconds, so you see the press is felt (css .press). The phone's own long press (iPhone: look up, select, drag
  // a picture) would cancel ours: the bar takes the whole touch for itself, and a short one is passed on as the tap it was.
  let press = null; const unpress = () => { if(press) press.b.classList.remove('press'); press = null; };
  bar.addEventListener('pointerdown', e => { unpress(); const b = !on && e.isPrimary && !(e.button > 0) && e.target.closest('[data-tab]'); if(b){ press = { b, x: e.clientX, y: e.clientY }; b.classList.add('press'); } });
  bar.addEventListener('pointermove', e => { if(press && Math.max(Math.abs(e.clientX - press.x), Math.abs(e.clientY - press.y)) >= RAIL_SLOP) unpress(); });
  ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, unpress, true));
  let tap = null;
  bar.addEventListener('touchstart', e => { const b = e.touches.length === 1 && e.target.closest('[data-tab]'), p = e.touches[0]; tap = null; if(!b || !e.cancelable) return;
    e.preventDefault(); if(!on) tap = { b, x: p.clientX, y: p.clientY }; }, { passive: false });
  bar.addEventListener('touchmove', e => { const p = e.touches[0]; if(tap && Math.max(Math.abs(p.clientX - tap.x), Math.abs(p.clientY - tap.y)) >= RAIL_SLOP) tap = null; }, { passive: true });
  bar.addEventListener('touchcancel', () => { tap = null; });
  bar.addEventListener('touchend', () => { const c = tap; tap = null; if(c && !on && performance.now() - dropAt > 120) c.b.click(); });
  document.addEventListener('pointerdown', e => { eat = false; if(!on || bar.contains(e.target)) return; eat = true; e.stopPropagation(); leave(); }, true);
  document.addEventListener('click', e => { if(e.target.closest && e.target.closest('#hapL')) return;   // the iPhone's vibration is a click on a hidden switch (Phone.haptic): not a tap
    const swallow = () => { e.stopPropagation(); e.preventDefault(); };
    if(bar.contains(e.target) && ((on && e.target.closest('[data-tab]')) || performance.now() - dropAt < 120)){ swallow(); return; }   // a tab only moves while they shake: a tap on it neither opens it nor ends it (owner)
    if(eat || on){ eat = false; swallow(); leave(); } }, true);
  addEventListener('keydown', e => { if(on && e.key === 'Escape') leave(); }); addEventListener('hashchange', leave);
  document.addEventListener('visibilitychange', () => { if(document.hidden) leave(); });
}
// 0.7.11 #9 (Petros): the iPhone-style number picker (drum). The rows sit on a turning drum (each row: transform + opacity only, set once per frame),
// the finger moves it 1:1 through the shared drag helper, and on release it keeps the finger's speed and slows down heavily (cubic ease-out whose
// starting speed equals the finger's), then rests exactly on a number. Every number that passes the middle clicks (Phone.haptic). A tap on a number,
// the mouse wheel and the arrow keys move it too. Nothing here reads layout while moving.
//   drumPicker(el, { min, max, value, fmt(n), onChange(n), label }) → { get(), set(n) }   (calling it again on the same el re-uses it)
function drumPicker(el, o){
  const RH = 34, VIS = 2.6, STEP = 19 * Math.PI / 180, R = RH / STEP;   // row height, rows each side that show, degrees per row, drum radius
  let d = el._drum; if(!d){ d = el._drum = { pos: 0, raf: 0, last: null };
    el.classList.add('drum'); el.setAttribute('role', 'listbox'); el.tabIndex = 0;
    const frame = () => { const lo = d.o.min, hi = d.o.max; d.rows.forEach((r, k) => { const th = (lo + k - d.pos) * STEP;
        if(Math.abs(th) > VIS * STEP + .01){ if(r._on){ r.style.visibility = 'hidden'; r._on = false; } return; }
        if(!r._on){ r.style.visibility = ''; r._on = true; }
        r.style.transform = `translate3d(0,${(R * Math.sin(th)).toFixed(2)}px,0) rotateX(${(-th * 180 / Math.PI).toFixed(2)}deg)`; r.style.opacity = (.25 + .75 * Math.cos(th) ** 3).toFixed(3); });
      const n = Math.max(lo, Math.min(hi, Math.round(d.pos))); if(n !== d.last){ const was = d.last; d.last = n; d.rows.forEach((r, k) => r.classList.toggle('on', lo + k === n)); el.setAttribute('aria-activedescendant', el.id + '-' + n);
        if(was != null){ Phone.haptic(); if(d.o.onChange) d.o.onChange(n); } } };
    d.draw = frame;
    const stop = () => { cancelAnimationFrame(d.raf); d.raf = 0; };
    // glide from where it is to row `to`, starting at speed v (rows per ms; 0 = from rest)
    d.go = (to, v) => { stop(); to = Math.max(d.o.min, Math.min(d.o.max, to)); const p0 = d.pos, D = to - p0; if(Math.abs(D) < .001){ d.pos = to; frame(); return; }
      const T = Math.max(200, Math.min(1400, v && Math.sign(v) === Math.sign(D) ? 3 * Math.abs(D) / Math.abs(v) : 260 + Math.abs(D) * 40)), t0 = performance.now();
      const tick = now => { const u = Math.min(1, (now - t0) / T); d.pos = p0 + D * (1 - (1 - u) ** 3); frame(); d.raf = u < 1 ? requestAnimationFrame(tick) : 0; }; d.raf = requestAnimationFrame(tick); };
    let p0 = 0;
    dragger(el, { axis: 'y', slop: 4,
      start: () => { stop(); p0 = d.pos; },
      move: st => { const p = p0 - st.dy / RH, lo = d.o.min, hi = d.o.max; d.pos = p < lo ? lo - rubber(lo - p, 4) : p > hi ? hi + rubber(p - hi, 4) : p; frame(); },
      end: st => { const v = -(st.vy || 0) / RH, far = d.pos + v * 240; d.go(Math.round(far), v); } });   // 240 ms of carry: heavier than a page scroll, like the iPhone picker
    el.addEventListener('click', e => { const r = e.target.closest('[data-dn]'); if(r) d.go(+r.dataset.dn); });
    let acc = 0; el.addEventListener('wheel', e => { e.preventDefault(); acc += e.deltaY; if(Math.abs(acc) < 40) return; const k = Math.sign(acc); acc = 0; d.go(Math.round(d.pos) + k); }, { passive: false });
    el.addEventListener('keydown', e => { const k = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if(!k) return; e.preventDefault(); d.go(Math.round(d.pos) + k); }); }
  d.o = o; cancelAnimationFrame(d.raf); d.raf = 0; if(o.label) el.setAttribute('aria-label', o.label);
  const fmt = o.fmt || (n => String(n)), id = el.id || (el.id = 'drum' + Math.random().toString(36).slice(2, 7));
  el.innerHTML = `<div class="drumrows">${Array.from({ length: o.max - o.min + 1 }, (_, k) => `<div class="drumrow" role="option" id="${id}-${o.min + k}" data-dn="${o.min + k}">${esc(fmt(o.min + k))}</div>`).join('')}</div>`;
  d.rows = [...el.querySelectorAll('.drumrow')]; d.rows.forEach(r => { r._on = true; });
  d.pos = Math.max(o.min, Math.min(o.max, +o.value || o.min)); d.last = null; d.draw();
  return { get: () => d.last, set: n => d.go(n) }; }
// past an edge, the drag gives less and less (like iOS): d = how far past, dim = the size it is measured against
const rubber = (d, dim) => { const a = Math.abs(d), r = (1 - 1 / (a * .55 / (dim || 300) + 1)) * (dim || 300); return d < 0 ? -r : r; };
// a spring from where the finger let go to where it belongs, carrying the finger's speed (v in px per ms) so there's no jolt.
// Sampled once into keyframes so it runs on the compositor. from / to: { x, y, s } (translate px, scale). Returns the Animation.
function springTo(el, from, to, v, o){
  o = o || {}; const k = o.k || 260, c = o.c || 2 * Math.sqrt(k) * (o.damp ?? .86), dt = 1 / 120, keys = [];
  const f = { x: from.x || 0, y: from.y || 0, s: from.s ?? 1 }, g = { x: to.x || 0, y: to.y || 0, s: to.s ?? 1 };
  const dist = Math.hypot(g.x - f.x, g.y - f.y) || 1, along = v ? ((v.x || 0) * (g.x - f.x) + (v.y || 0) * (g.y - f.y)) / dist * 1000 : 0;   // speed toward the target, px per s
  let p = 0, u = Math.max(-8, Math.min(8, along / dist)), t = 0; const pts = [[0, 0]];   // p: 0 → 1 of the way; u: its speed (capped: a fast finger over a short way never flings it past and back)
  while(t < 1.2){ const a = -k * (p - 1) - c * u; u += a * dt; p += u * dt; t += dt; pts.push([t, p]); if(Math.abs(p - 1) < .002 && Math.abs(u) < .02) break; }
  const T = t, step = Math.max(1, Math.round(pts.length / 40));
  for(let i = 0; i < pts.length; i += step){ const [ti, pi] = pts[i], q = i + step >= pts.length ? 1 : pi;
    keys.push({ offset: ti / T, transform: `translate3d(${(f.x + (g.x - f.x) * q).toFixed(2)}px,${(f.y + (g.y - f.y) * q).toFixed(2)}px,0) scale(${(f.s + (g.s - f.s) * q).toFixed(4)})`,
      ...(o.op ? { opacity: (o.op[0] + (o.op[1] - o.op[0]) * Math.min(1, Math.max(0, q))).toFixed(3) } : {}) }); }
  keys[keys.length - 1].offset = 1;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return el.animate([keys[keys.length - 1], keys[keys.length - 1]], { duration: 1, fill: o.fill || 'none' });
  return el.animate(keys, { duration: T * 1000, easing: 'linear', fill: o.fill || 'none' });
}

// ---------- Refinement Patch 03 (#53): first tap/focus in a text / search box puts the caret after the last character ----------
// Only the FIRST placement after focus is moved (the browser puts it at the tap point, so it is re-set once the tap ends); later taps/arrows are the user's.
// Left alone: selections (select-all on focus, double-tap word), IME composition, readonly/disabled, number/date/time/range (the browser gives no caret there).
const CARET_TYPES = /^(text|search|tel|url|email|password)$/;
function caretEnd(el){ try{
  if(!el || el.readOnly || el.disabled || !(el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && CARET_TYPES.test(el.type)))) return;
  if(el._cxComposing || el.selectionStart !== el.selectionEnd) return;
  const n = el.value.length; if(el.selectionStart !== n) el.setSelectionRange(n, n);
}catch(e){} }
document.addEventListener('focusin', e => { const el = e.target; if(!el || !el.tagName) return; el._cxFresh = true; caretEnd(el); requestAnimationFrame(() => caretEnd(el));
  clearTimeout(el._cxT); el._cxT = setTimeout(() => { el._cxFresh = false; }, 450); });
['pointerup', 'mouseup', 'touchend'].forEach(ev => document.addEventListener(ev, e => { const el = e.target; if(el && el._cxFresh){ el._cxFresh = false; requestAnimationFrame(() => caretEnd(el)); } }, true));
document.addEventListener('focusout', e => { if(e.target) e.target._cxFresh = false; });
document.addEventListener('compositionstart', e => { e.target._cxComposing = true; }, true);
document.addEventListener('compositionend', e => { e.target._cxComposing = false; }, true);

// ===== Refinement Patch 31 (#68, #36): one shared "long title scrolls slowly" helper =====
// mqHtml(inner) wraps a title; if it does not fit it waits 2 s, scrolls slowly to the end, rests, returns, and repeats after the wait.
// Short titles stay still. One IntersectionObserver: only titles on screen animate. Reduced motion: no animation, swipe the title by hand.
// The full text always stays in the page (screen readers read it). Used by food cards, RECOVERY+ tiles and Shopping rows;
// every other one-line title gets it by itself: MQ_TITLES in core.js.
const mqHtml = (inner, cls) => `<span class="mq${cls ? ' ' + cls : ''}"><span class="mqi">${inner}</span></span>`;
const MQ = { io: null, mo: null, anim: new WeakMap(), raf: 0 };
function mqReduced(){ return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
function mqFit(el){   // measure one title and (re)start its animation
  const a = MQ.anim.get(el); if(a){ a.cancel(); MQ.anim.delete(el); } if(el._mqf){ el._mqf.cancel(); el._mqf = null; }
  const i = el.firstElementChild; if(!i || !el.clientWidth) return;
  const d = Math.ceil(i.scrollWidth - el.clientWidth); el.classList.toggle('ov', d > 2);
  if(d <= 2 || mqReduced() || !i.animate) return;
  const move = Math.max(3000, d / 22 * 1000), T = 2000 + move + 1500 + 900;   // wait 2 s · scroll (~22 px/s) · rest 1.5 s · return
  const an = i.animate([{ transform: 'translateX(0)', offset: 0 }, { transform: 'translateX(0)', offset: 2000 / T, easing: 'ease-in-out' },
    { transform: `translateX(-${d}px)`, offset: (2000 + move) / T }, { transform: `translateX(-${d}px)`, offset: (2000 + move + 1500) / T, easing: 'ease-in-out' },
    { transform: 'translateX(0)', offset: 1 }], { duration: T, iterations: Infinity });
  // opt-in (class mqfade, the exercise card title, owner note C4): the edge fade exists only on a side that has hidden text, moving in step with the scroll
  if(el.classList.contains('mqfade')){ const F = Math.min(22, Math.round(el.clientWidth * .2)), k = (fl, fr, o, e) => ({ '--fl': fl + 'px', '--fr': fr + 'px', offset: o, ...(e ? { easing: e } : {}) });
    try { el._mqf = el.animate([k(0, F, 0), k(0, F, 2000 / T, 'ease-in-out'), k(F, 0, (2000 + move) / T), k(F, 0, (2000 + move + 1500) / T, 'ease-in-out'), k(0, F, 1)], { duration: T, iterations: Infinity }); } catch(e){ el._mqf = null; }
    if(el._mqf && !el.dataset.mqOn) el._mqf.pause(); }
  MQ.anim.set(el, an); if(!el.dataset.mqOn) an.pause(); }
function mqInit(){
  if(MQ.io || !window.IntersectionObserver) return;
  MQ.io = new IntersectionObserver(es => es.forEach(e => { const el = e.target;
    if(e.isIntersecting){ el.dataset.mqOn = '1'; if(!el.dataset.mqFit){ el.dataset.mqFit = '1'; mqFit(el); } const a = MQ.anim.get(el); if(a) a.play(); if(el._mqf) el._mqf.play(); }
    else { delete el.dataset.mqOn; const a = MQ.anim.get(el); if(a) a.pause(); if(el._mqf) el._mqf.pause(); } }), { threshold: 0.01 });
  const scan = () => { MQ.raf = 0; document.querySelectorAll('.mq:not([data-mq])').forEach(el => { el.dataset.mq = '1'; MQ.io.observe(el); }); };
  MQ.mo = new MutationObserver(() => { if(!MQ.raf) MQ.raf = requestAnimationFrame(scan); }); MQ.mo.observe(document.body, { childList: true, subtree: true }); scan();
  // width changes (rotate, resize, text size, language) → measure again, only for titles on screen
  addEventListener('resize', () => document.querySelectorAll('.mq[data-mq-fit]').forEach(el => { if(el.dataset.mqOn) mqFit(el); else delete el.dataset.mqFit; })); }
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mqInit); else mqInit();

// ---------- Pop-up redesign foundation: the header every redesigned window shares (docs/popup-redesign/PLAN.md) ----------
// popHead(titleHtml, iconKey): back arrow on the left (data-close, wired by wire/01-core), centred title with an optional line icon. Title text must already be escaped / translated by the caller.
function popHead(titleHtml, icon){ return `<div class="pop-hd"><button class="pbk" type="button" data-close data-ta="back" aria-label="${esc(t('back'))}">${svgIcon('back', 22, 2.2)}</button><h2 class="pop-t">${icon ? svgIcon(icon, 22, 1.9) : ''}<span>${titleHtml}</span></h2></div>`; }

// Pop-up redesign: a window never keeps a big empty space at the bottom. The fixed size (ps / pm / pl / pt) is the MOST it takes; when the content (header + body + footer) is clearly
// shorter, the sheet lowers to fit it. Windows whose body scrolls (long lists, search windows) keep their full size so they do not jump while you type.
function popFit(sh){ if(!sh || !sh.classList.contains('pop')) return; const hd = sh.querySelector(':scope>.pop-hd'), bd = sh.querySelector(':scope>.pop-bd'), ft = sh.querySelector(':scope>.pop-ft'), tb = sh.querySelector(':scope>.pop-tabs');
  if(tb && tb.classList.contains('pop-tabs')){ sh.style.setProperty('--ptH', tb.offsetHeight + 'px'); }   // the pill row floats over the body (layout.css): the body's spacer matches it
  sh.style.removeProperty('height'); if(!bd || sh.classList.contains('pfill')) return;   // .pfill (Full Breakdown, owner Dec 2026): always fills the screen, never lowers to fit
  const full = sh.offsetHeight, f0 = bd.style.flex, o0 = bd.style.overflow; bd.style.flex = 'none'; bd.style.overflow = 'visible';
  const outer = e => { if(!e) return 0; const c = getComputedStyle(e); return e.offsetHeight + (parseFloat(c.marginTop) || 0) + (parseFloat(c.marginBottom) || 0); }, sc = getComputedStyle(sh);
  // margins (a footer's .actions has an 18 px top margin) and the sheet's own border count too: left out, the body came out a few px short, scrolled and faded its last line (Dec 2026)
  const need = outer(hd) + outer(tb) + outer(bd) + outer(ft) + (parseFloat(sc.borderTopWidth) || 0) + (parseFloat(sc.borderBottomWidth) || 0) + 12; bd.style.flex = f0; bd.style.overflow = o0;
  if(full - need > 28) sh.style.setProperty('height', Math.max(need, 200) + 'px', 'important');
  bd.classList.toggle('canscroll', bd.scrollHeight > bd.clientHeight + 4); }   // the soft fade at the bottom only shows when there is more to scroll to
// Pop-up rule 13: the faint blur under a window's tab pill shows only while its body is scrolled (one class flip when it crosses the top, no layout reads beyond scrollTop)
document.addEventListener('scroll', e => { const bd = e.target; if(!bd || !bd.classList || !bd.classList.contains('pop-bd')) return; const tb = bd.previousElementSibling;
  if(tb && tb.classList.contains('pop-tabs')) tb.classList.toggle('under', bd.scrollTop > 2); }, { capture: true, passive: true });
// a pop-up follows what is in it: when its content changes (a search, a list loading, a section opening, a size class) it grows or shrinks
// with a smooth glide. Transform only (motion set): a window that grows is made its new height at once and starts pushed down by the difference
// (its lower part is under the screen's edge), then rises; one that shrinks keeps its old height while it sinks by the difference, then takes the new one.
function popWatch(sh){ if(!sh || sh._pw) return;
  sh._pw = new MutationObserver(ms => { if(ms.every(m => m.target.classList && m.target.classList.contains('swiping'))) return;
    const h0 = sh._h, add = []; ms.forEach(m => m.addedNodes.forEach(n => { if(n.nodeType === 1) add.push(n); })); popResize(sh); if(add.length && h0 && sh._h > h0 + 4) popRowsIn(sh, add); });   // not inline styles: drags write those every frame
  sh._pw.observe(sh, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] }); }
// rows that arrived as the window grew fade up into place one after another (30 ms apart, the first 12 that are on screen), so a list visibly fills in
function popRowsIn(sh, nodes){ if(reducedMotion()) return; const box = sh.getBoundingClientRect(); let i = 0;
  const rows = []; nodes.forEach(n => { if(!n.isConnected) return; const kids = n.children.length > 1 && n.offsetHeight > 160 ? [...n.children] : [n]; kids.forEach(k => rows.push(k)); });
  rows.forEach(r => { if(i >= 12 || r.offsetHeight < 20) return; const b = r.getBoundingClientRect(); if(b.top > box.bottom || b.bottom < box.top) return;
    r.animate([{ opacity: 0, transform: 'translate3d(0,10px,0)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 60 + i++ * 30, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); }); }
function popResize(sh){ const ov = sh.parentNode; if(!ov || !ov.classList.contains('open')) return;
  if(sh._gl) return;   // a shrink is holding its old height: measured again when it lands
  popFit(sh); const h0 = sh._h, h1 = sh.offsetHeight; sh._h = h1;
  if(!h0 || Math.abs(h1 - h0) < 4 || reducedMotion() || ov.classList.contains('pulling') || ov.classList.contains('closing') || !sh.classList.contains('settled')) return;
  const ease = 'cubic-bezier(.32,.72,0,1)', ms = Math.round(Math.min(380, 220 + Math.abs(h1 - h0) * .35));
  if(sh._ga){ sh._ga.cancel(); sh._ga = null; }
  if(h1 > h0){ sh._ga = sh.animate([{ transform: `translate3d(0,${h1 - h0}px,0)` }, { transform: 'none' }], { duration: ms, easing: ease }); return; }
  const keep = sh.style.getPropertyValue('height'), pri = sh.style.getPropertyPriority('height'); sh._gl = 1; sh.style.setProperty('height', h0 + 'px', 'important');
  const a = sh._ga = sh.animate([{ transform: 'none' }, { transform: `translate3d(0,${h0 - h1}px,0)` }], { duration: ms, easing: ease, fill: 'forwards' });
  const land = () => { sh._gl = 0; if(keep) sh.style.setProperty('height', keep, pri); else sh.style.removeProperty('height'); a.cancel(); if(sh._ga === a) sh._ga = null; sh._h = sh.offsetHeight; if(sh._h !== h1) popResize(sh); };
  a.onfinish = land; a.oncancel = () => { if(sh._gl) land(); }; }
// the keyboard: an open pop-up with a typing box in focus sits right above it (iPhone keeps the page's size under the keyboard)
if(window.visualViewport){ const kb = () => { const k = Math.max(0, Math.round(innerHeight - visualViewport.height - visualViewport.offsetTop));
  document.querySelectorAll('.overlay.popov.open:not(#ovSwap)').forEach(o => o.style.setProperty('--kb', (k > 80 ? k : 0) + 'px')); };
  visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb); }

// ---------- Owner rule 17 Dec (#9): a scrolling page ends just above the bottom bar ----------
// Scrolled to the end, the last card sits NAV_GAP px above the bar: above the shrunk bar while it is shrunk (body.pillsunk), above the full
// bar and its pills (Log Food, Start Workout, coach pill) while those show. One measured pair of numbers for every page (CSS vars --clr-full /
// --clr-sunk, used by the page padding in css/layout.css). When the bar grows back while the list is at its end, the list rides up with it.
const NAV_GAP = 12;
function navClear(){ const rail = document.querySelector('.rail'); if(!rail || !rail.offsetWidth) return;
  // Home Screen app on iPhone: pages and the bar are sized to the real screen (--appH, index.html); the reported height is shorter there
  // (~47 px), so measuring from it left the end of every page under the bar
  const de = document.documentElement, bot = (de.classList.contains('pwa') && parseFloat(de.style.getPropertyValue('--appH'))) || de.clientHeight, sunk = document.body.classList.contains('pillsunk');
  let top = rail.offsetTop;   // layout position: the sink transform / translate are not counted, so this is the full-size spot
  ['#fab', '#fab2', '.coachpill', '.shopdock'].forEach(s => document.querySelectorAll(s).forEach(e => { if(!e.offsetWidth || e.classList.contains('hide') || e.classList.contains('pillghost') || e.classList.contains('cghost')) return;
    const cs = getComputedStyle(e); if(cs.visibility === 'hidden' || cs.display === 'none' || (!sunk && +cs.opacity === 0)) return;
    const r = e.getBoundingClientRect(); if(r.bottom > bot * .6) top = Math.min(top, e.offsetTop || r.top); }));
  const st = document.documentElement.style, full = Math.max(0, Math.round(bot - top + NAV_GAP)), sk = Math.max(0, Math.round(bot - rail.offsetTop - rail.offsetHeight * .22 - 8 + NAV_GAP));   // .rail sinks by translateY(8px) scale(.78) from its bottom edge (theme.css)
  if(!sunk || !navClear.full) navClear.full = full;
  st.setProperty('--clr-full', navClear.full + 'px'); st.setProperty('--clr-sunk', sk + 'px'); }
function navClearSoon(){ cancelAnimationFrame(navClearSoon.f); navClearSoon.f = requestAnimationFrame(() => requestAnimationFrame(navClear)); }
addEventListener('resize', navClearSoon); addEventListener('hashchange', () => { setTimeout(navClearSoon, 60); setTimeout(navClearSoon, 450); }); addEventListener('load', navClearSoon);
// the pills over the bar come and go with the page (Add Food, Log Food, Start Workout, coach pill): measured again when one changes
addEventListener('load', () => { const mo = new MutationObserver(navClearSoon); ['fab', 'fab2'].forEach(id => { const e = $(id); if(e) mo.observe(e, { attributes: true, attributeFilter: ['class', 'hidden'] }); });
  document.querySelectorAll('.coachpill,.shopdock').forEach(e => mo.observe(e, { attributes: true, attributeFilter: ['class', 'hidden'] })); });
// the scroller of the page in view (My Food Log's list has its own when the top is pinned)
function navScroller(){ const pg = document.querySelector('section.page:not(.hide):not(.pghost)'); if(!pg) return null;
  const ds = pg.id === 'pgToday' && pg.classList.contains('pinned') ? $('dScroll') : null; return ds || pg; }
let navSunkAt = 0;
function navSinkHold(){ return Date.now() - navSunkAt < 520; }
{ let wasSunk = false;
  new MutationObserver(() => { const s = document.body.classList.contains('pillsunk'); if(s === wasSunk) return; wasSunk = s;
    if(s){ navSunkAt = Date.now(); return; }
    navClearSoon(); setTimeout(navClearSoon, 420);   // again once the pills over the bar have faded back in (skipped while still see-through)
    // the bar grows back while the list is at its very end: keep the end in view while the page's padding grows (same 0.36 s as the padding)
    const sc = navScroller(); if(!sc || sc.scrollHeight - sc.clientHeight - sc.scrollTop > 4) return;
    const t0 = performance.now(), ride = now => { sc.scrollTop = sc.scrollHeight; if(now - t0 < 420) requestAnimationFrame(ride); }; requestAnimationFrame(ride);
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  // a page so short that it stops scrolling once the bar shrinks would bounce the bar back at once: the bar stays shrunk for a moment after
  // sinking (navSinkHold), and pulling down at the top of the page brings it back
  let y0 = null;
  document.addEventListener('touchstart', e => { y0 = e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true });
  document.addEventListener('touchmove', e => { if(y0 === null || !document.body.classList.contains('pillsunk') || document.querySelector('.overlay.open')) return;
    if(e.touches[0].clientY - y0 > 24){ const sc = navScroller(); if(sc && sc.scrollTop <= 2){ document.body.classList.remove('pillsunk'); y0 = null; } } }, { passive: true });
}
