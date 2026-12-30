// Rows of public/data/grounds/masts_*.bin, written by scripts/bake-grounds-masts.mjs. After the middle (../format.js):
//   kind, yaw in steps of TURN, height in decimetres, half its width or radius in centimetres, half its depth in centimetres (0: as wide), look (0 to 15), notes (sum of NOTE)
// MEASURED: the place, the size where the map has an outline, a height where it has the tag. NOTE says what is ESTIMATED.
import { STEPS, toSteps } from '../golf/format.js';

const TURN = 2 * Math.PI / STEPS;

export const KINDS = [
  'lattice', 'pole', 'guyed', 'dish',  // what carries aerials
  'cone', 'panel', 'drum',              // tanks: upright with a cone roof, of panels bolted together, lying
  'bin',                                // for feed, on legs
  'legs', 'shaft',                      // water towers
  'lookout',                            // to look out from: stairs in an open frame
];
export const NOTE = { height: 1, size: 2, kind: 4, mobile: 8 }; // height, size, kind ESTIMATED; for mobile phones

/** Metres the anchors of a guyed mast stand from it, as a share of its height. ESTIMATED: usual ones lie between .4 and .7 */
export const GUYS = .5;

export const packMast = ({ kind, yaw = 0, high, r, deep = 0, look, notes }) => [
  KINDS.indexOf(kind), toSteps(yaw), Math.round(high * 10), Math.round(r * 100), Math.round(deep * 100), look, notes,
];

export function decodeMast(row, x, z) {
  const [, , kind, yaw, high, r, deep, look, notes] = row;
  const s = { kind: KINDS[kind], x, z, yaw: yaw * TURN, high: high / 10, half: r / 100, deep: (deep || r) / 100, look, notes, k: `${Math.round(x * 10)},${Math.round(z * 10)}` };
  s.r = reachOf(s);
  return s;
}

/** Radius of the circle that holds the whole thing */
function reachOf({ kind, high, half, deep }) {
  if (kind === 'guyed') return high * GUYS + 1;
  if (kind === 'lookout') return Math.hypot(half, deep) + 2.2;
  return Math.hypot(half, deep) + 1.6;
}
