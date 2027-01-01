// Landing ship of the LST-542 class, built 1944 to 1945, as it lies in the parks at Gunsan, Dangjin and Gimpo: 100 m by 15.2 m. Length and beam are published;
// ESTIMATED from the general form of the class: freeboard, the deck houses aft, mast, ventilators, boats. The round tubs on deck are shown empty.
import { along, numerals, railing, stair } from '../forms.js';
import { block, deckSolids, edgeSolids, hull, openings, runs } from './hull.js';
import { boat, house, mast, tub } from './house.js';

const GREY = [.60, .63, .65], DARK = [.30, .32, .34], DECK = [.35, .39, .40], WHITE = [.90, .91, .90], WOOD = [.52, .42, .30];
const PAINT = { hull: GREY, boot: [.13, .13, .14], below: [.42, .16, .13], deck: DECK };
const LINES = beam => ({
  deck: [[0, 4.9], [.7, 4.9], [.82, 5.5], [.92, 6.9], [1, 7.8]],
  wide: [[0, beam * .42], [.06, beam * .49], [.12, beam / 2], [.80, beam / 2], [.88, beam * .46], [.94, beam * .34], [.98, beam * .19], [1, .5]],
  water: [[0, beam * .30], [.08, beam * .46], [.16, beam / 2], [.78, beam / 2], [.86, beam * .42], [.92, beam * .25], [.97, .7], [1, .1]],
  keel: [[0, -1.4], [.1, -3.4], [.6, -3.1], [.9, -2.2], [1, -.9]],
});
const TOP = 4.9, HATCHES = [[0, 4, 5.4, 7.2, .75], [0, 21, 3.2, 3.2, .6]], WINCHES = [[2.1, 31.5], [-2.1, 31.5], [0, -15.5]], VENTS = [-13, -2, 10, 17, 27];
// deck houses from below: [z, width, depth, foot, height]
const HOUSES = [[-34, 12.2, 25, TOP, 2.5], [-32, 8.8, 17, TOP + 2.5, 2.4], [-28.5, 6.4, 7, TOP + 4.9, 2.4]];

/** Where a gangway at z meets the edge of the deck, over the water line */
export const edge = ({ beam }) => ({ y: TOP, x: beam / 2 });
export function solids({ length, beam, gates }) {
  const lines = LINES(beam), a = -length / 2 + .3, b = length * .478;
  return [
    ...deckSolids(length, lines, a, b), ...edgeSolids(length, lines, a, b, openings(gates)),
    ...HOUSES.map(([z, w, d, y, h]) => block(0, z, w, d, y - 1, y + h)), ...HATCHES.map(([x, z, w, d, h]) => block(x, z, w, d, TOP - 1, TOP + h)),
    ...WINCHES.map(([x, z]) => block(x, z, 1.7, 1.2, 3, 6.6, { see: true })), ...VENTS.flatMap(z => [-1, 1].map(s => block(s * 4.9, z, .7, .7, 3, TOP + 1.4, { see: true, in: true }))),
  ];
}

export function* landingShip(S, { length, beam, number, gates }) {
  const lines = LINES(beam), H = hull(S, length, lines, PAINT), half = beam / 2;
  yield;
  for (const s of [-1, 1]) {
    // bow door: its frame and hinge line; rubbing strakes, anchor, hull number
    for (const v of [.5, 5.2]) S.bar([s * (along(lines.water, .9) + .55), v, H.z(.90)], [s * .32, v + .6, H.z(.996)], .05, .05, 4, DARK);
    S.bar([s * (along(lines.water, .9) + .35), .3, H.z(.90)], [s * (along(lines.wide, .9) * .9 + .1), 5.6, H.z(.90)], .05, .05, 4, DARK);
    for (const v of [2.2, 3.6]) S.box(s * (half + .02), v, H.z(.45), .12, .16, length * .62, DARK, { bottom: true });
    S.bar([s * half * .8, 5.0, H.z(.905)], [s * half * .78, 3.7, H.z(.905)], .1, .1, 5, DARK, 2);
    numerals(S, number, 2.1, WHITE, (u, v) => { const z = H.z(.78) - s * u; return [s * (along(lines.wide, H.t(z)) + .05), v + 2.4, z]; });
    // rail, open where a gangway comes on board
    const line = (a, b) => { const n = Math.ceil((b - a) / 8); return Array.from({ length: n + 1 }, (_, i) => { const z = a + (b - a) * i / n; return [s * (H.wide(z) - .06), H.deck(z), z]; }); };
    for (const [a, b] of runs(H.z(.005), H.z(.985), gates, s)) railing(S, line(a, b), GREY, { gap: 3 });
    yield;
  }
  const w = H.wide(H.z(0));
  railing(S, [[-w, TOP, H.z(0) + .06], [w, TOP, H.z(0) + .06]], GREY, { gap: 3 });
  // open deck: hatches, ventilators, winches
  for (const [x, z, a, d, h] of HATCHES) S.box(x, TOP, z, a, h, d, GREY, { top: WOOD });
  for (const s of [-1, 1]) for (const z of VENTS) { S.bar([s * 4.9, TOP, z], [s * 4.9, TOP + 1.15, z], .24, .24, 8, GREY); S.bar([s * 4.9, TOP + 1.05, z], [s * 4.9, TOP + 1.4, z], .52, .3, 8, GREY, 2); }
  for (const [x, z] of WINCHES) { const y = H.deck(z); S.box(x, y, z, 1.5, .5, 1.1, DARK); S.bar([x - .85, y + .75, z], [x + .85, y + .75, z], .3, .3, 8, GREY, 2); }
  yield;
  for (const [x, z, r] of [[0, H.z(.945), 1.9], [4.2, H.z(.875), 1.5], [-4.2, H.z(.875), 1.5]]) tub(S, x, H.deck(z) + 1.2, z, r, GREY, DECK, { foot: 1.3 });
  tub(S, 0, TOP + 3.7, -46.5, 1.8, GREY, DECK, { foot: 3.7 });
  yield;
  HOUSES.forEach(([z, a, d, y, h], i) => house(S, 0, y, z, a, h, d, GREY, DECK, { ports: i < 2 ? 1.55 : 0, front: i === 2 ? [1.15, 1.95] : null, doors: i < 2 ? [[1, z + d / 2 - 3.3], [-1, z + d / 2 - 3.3], [1, z - d / 2 + 3.3], [-1, z - d / 2 + 3.3]] : [], rail: 2.4 }));
  yield;
  stair(S, -2.4, TOP, HOUSES[0][0] + 12.5 + 3.4, TOP + 2.5, .8, -1, GREY);
  S.bar([0, TOP + 4.9, -38], [0, TOP + 8.6, -38.5], .75, .7, 12, GREY, 1); // exhaust trunk
  mast(S, 0, TOP + 7.3, -30.4, 9.5, GREY, { legs: 1.2 });
  for (const s of [-1, 1]) for (const z of [-27.5, -39]) boat(S, s * (half - .9), TOP + 2.2, z, 8.6, s, GREY, DARK);
}
