// Destroyer of the Gearing class as it lies at Sapgyo-ho in Dangjin: 119 m by 12.5 m, launched in 1944. Length and beam are published. ESTIMATED from the general
// form of the class after its rebuilding in the 1960s: sheer, houses, funnels, lattice masts, hangar. The gun houses are plain closed shapes.
import { along, body, numerals, railing, stair } from '../forms.js';
import { block, deckSolids, edgeSolids, hull, openings, runs } from './hull.js';
import { boat, funnel, house, mast } from './house.js';

const GREY = [.58, .61, .64], DARK = [.24, .26, .28], DECK = [.31, .35, .37], WHITE = [.90, .91, .90];
const PAINT = { hull: GREY, boot: [.12, .12, .13], below: [.42, .16, .13], deck: DECK };
const LINES = beam => ({
  deck: [[0, 3.1], [.35, 3.1], [.60, 4.0], [.80, 5.6], [1, 7.7]],
  wide: [[0, beam * .36], [.08, beam * .42], [.25, beam * .49], [.55, beam / 2], [.72, beam * .44], [.86, beam * .29], [.95, beam * .15], [1, .15]],
  water: [[0, beam * .30], [.10, beam * .40], [.28, beam * .48], [.52, beam * .48], [.70, beam * .36], [.85, beam * .17], [.94, beam * .05], [.985, .06], [1, .05]],
  keel: [[0, -1.2], [.14, -3.6], [.5, -4.2], [.9, -4.1], [.97, -2.4], [1, 1.5]],
});
const HANGAR = [-24, 7.6, 13, 5.2]; // z, width, depth, height
const MID = [3.5, 7.8, 41, 2.6];    // the long house under the funnels
const BRIDGE = [[25.5, 8.6, 11, 2.7], [25, 8.2, 9, 2.5], [25.2, 7.4, 6.5, 2.5]];
const MOUNTS = [[39.5, 1], [-46.5, -1]];

/** Where a gangway at z meets the edge of the deck, over the water line */
export const edge = ({ length, beam }, z) => { const l = LINES(beam); return { y: along(l.deck, z / length + .5), x: along(l.wide, z / length + .5) }; };
export function solids({ length, beam, gates }) {
  const lines = LINES(beam), y = z => along(lines.deck, z / length + .5), a = -length / 2 + .3, b = length * .47, y0 = y(BRIDGE[0][0]);
  return [
    ...deckSolids(length, lines, a, b, 9), ...edgeSolids(length, lines, a, b, openings(gates)),
    ...[HANGAR, MID].map(([z, w, d, h]) => block(0, z, w, d, 0, y(z) + h)), block(0, BRIDGE[0][0], BRIDGE[0][1], BRIDGE[0][2], 0, y0 + 12),
    ...MOUNTS.map(([z]) => block(0, z, 4.8, 5.4, 0, y(z) + 3)),
  ];
}
/** Closed gun house with two barrels, facing along z */
function mount(S, y, z, way) {
  S.bar([0, y, z], [0, y + .35, z], 2.5, 2.5, 16, DARK);
  const f = (x, v, u) => [x, y + v, z + way * u], p = [[-2.3, .35, -2.6], [2.3, .35, -2.6], [2.3, .35, 2.1], [-2.3, .35, 2.1]], q = [[-2.1, 2.9, -2.4], [2.1, 2.9, -2.4], [2.0, 2.9, .9], [-2.0, 2.9, .9]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, e = [f(...p[j]), f(...p[i]), f(...q[i]), f(...q[j])]; S.quad(...(way > 0 ? e : e.reverse()), GREY); }
  const t = q.map(v => f(...v)); S.quad(...(way > 0 ? t.reverse() : t), GREY);
  for (const s of [-1, 1]) S.bar(f(s * .75, 1.75, 1.4), f(s * .75, 2.3, 7.0), .17, .1, 8, DARK, 1);
}
/** Mast of four legs with cross ties */
function lattice(S, y, z, high, wide, col) {
  const at = (sx, sz, t) => [sx * wide / 2 * (1 - .75 * t), y + high * t, z + sz * wide / 2 * (1 - .75 * t)], legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [a, b] of legs) S.bar(at(a, b, 0), at(a, b, 1), .1, .07, 5, col);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const [a, b] = [legs[j], legs[(j + 1) % 4]]; S.bar(at(...a, i / 5), at(...b, (i + 1) / 5), .04, .04, 4, col); S.bar(at(...a, (i + 1) / 5), at(...b, (i + 1) / 5), .04, .04, 4, col); }
}

export function* destroyer(S, { length, beam, number, gates }) {
  const lines = LINES(beam), H = hull(S, length, lines, PAINT, { steps: 32 });
  yield;
  for (const s of [-1, 1]) {
    numerals(S, number, 2.6, WHITE, (u, v) => { const z = H.z(.88) - s * u, t = H.t(z), top = along(lines.deck, t), y = top * .6 + .15 + v * .9, k = (y - top * .6) / (top * .4), [a, b] = [along(lines.water, t), along(lines.wide, t)], low = a + (b - a) * .6; return [s * (low + (b - low) * Math.min(1.05, Math.max(-.1, k)) + .07), y, z]; });
    S.bar([s * (H.wide(H.z(.93)) - .1), H.deck(H.z(.93)) - .3, H.z(.93)], [s * (H.wide(H.z(.93)) - .35), H.deck(H.z(.93)) - 1.7, H.z(.93)], .12, .12, 5, DARK, 2);
    const line = (a, b) => { const n = Math.ceil((b - a) / 7); return Array.from({ length: n + 1 }, (_, i) => { const z = a + (b - a) * i / n; return [s * (H.wide(z) - .06), H.deck(z), z]; }); };
    for (const [a, b] of runs(H.z(.005), H.z(.985), gates, s)) railing(S, line(a, b), GREY, { gap: 3 });
    yield;
  }
  for (const [z, way] of MOUNTS) mount(S, H.deck(z), z, way);
  // long house with two raked funnels, boats and a second mast
  const deck = H.deck(MID[0]) - .5, up = deck + MID[3] + .5;
  house(S, 0, deck, MID[0], MID[1], MID[3] + .5, MID[2], GREY, DECK, { ports: 2, doors: [[1, 14], [-1, 14], [1, -10], [-1, -10]], rail: 3 });
  for (const z of [11.5, -8]) { S.box(0, up, z, 5, 1.4, 7, GREY, { top: DECK }); funnel(S, 0, up + 1.4, z, 5.6, 2.9, 4.8, GREY, { rake: 1.3 }); }
  for (const s of [-1, 1]) boat(S, s * 4.6, up + .1, 2.5, 7.4, s, GREY, DARK);
  yield;
  // hangar with its roller door towards the flying deck aft
  const [hz, hw, hd, hh] = HANGAR, y1 = H.deck(hz);
  house(S, 0, y1, hz, hw, hh, hd, GREY, DECK, { ports: 2, doors: [[1, hz + 3], [-1, hz + 3]], rail: 3 });
  S.quad([2.6, y1 + .1, hz - hd / 2 - .03], [-2.6, y1 + .1, hz - hd / 2 - .03], [-2.6, y1 + 4, hz - hd / 2 - .03], [2.6, y1 + 4, hz - hd / 2 - .03], [.46, .49, .51]);
  for (let v = .6; v < 4; v += .55) S.box(0, y1 + v, hz - hd / 2 - .05, 5.2, .06, .05, DARK);
  lattice(S, y1 + hh, hz + 2, 9, 2.6, GREY);
  yield;
  // bridge in three steps, tall lattice mast behind it
  let y = H.deck(BRIDGE[0][0]) - .6;
  BRIDGE.forEach(([z, w, d, h], i) => { house(S, 0, y, z, w, i ? h : h + .6, d, GREY, DECK, { ports: i ? 0 : 2.1, front: i === 1 ? [1.2, 2] : null, doors: i ? [] : [[1, z], [-1, z]], rail: 2.4 }); y += i ? h : h + .6; });
  S.bar([0, y, 26], [0, y + 1.6, 26], 1.5, 1.5, 12, GREY); body(S, [[24.3, y + 2.3, 1.0, .9, 3], [25.2, y + 2.4, 1.6, 1.0, 3], [27, y + 2.4, 1.6, 1.0, 3], [27.7, y + 2.3, 1.1, .8, 3]], GREY, { n: 12 });
  lattice(S, y - 2.4, 19.6, 13, 3.2, GREY);
  mast(S, 0, y + 7, 19.6, 6.5, GREY, { yard: 7, dish: 4.2 });
  stair(S, 2.4, H.deck(16), 17, H.deck(16) + 2.3, .8, 1, GREY);
}
