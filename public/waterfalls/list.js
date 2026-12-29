// Waterfalls of the mainland valleys whose water moves: [id, latitude, longitude, metres at which it wakes, loader]. All that the rest of the game loads.
// Each stands in the game as a landmark model at this very place; shapes and sources: falls.js.
const fall = id => () => import('./visit.js').then(m => m.open(id));
export const WATERFALLS = [
  ['fall-jiktang', 38.209925, 127.266268, 460, fall('jiktang')],
  ['fall-yongso', 38.0844313, 128.4302428, 320, fall('yongso')],
  ['fall-yongchu', 36.399724, 129.164412, 300, fall('yongchu')],
];
