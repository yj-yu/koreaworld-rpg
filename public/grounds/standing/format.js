// Rows of public/data/grounds/standing_*.bin, written by scripts/bake-grounds-standing.mjs. After the middle (../format.js):
//   kind, yaw in steps of TURN, width and depth in decimetres, height in centimetres, look (0 to 15), notes (sum of NOTE), then for a basin its outline as differences.
// +x of a site is its width, +z the way it faces; a gate and an arm lie across their way.
// MEASURED: places, outlines, the way a gate stands across, heights that have a tag. ESTIMATED: which form a thing has, and what NOTE says.
import { unpackPoints } from '../format.js';
import { STEPS, toSteps } from '../golf/format.js';

const TURN = 2 * Math.PI / STEPS;

export const KINDS = [
  'leaves', 'slide', 'chain', 'bar', 'wicket',      // gates: two leaves, one that slides, a chain or a turning bar between posts, a narrow one for walkers
  'arm', 'limit',                                   // the arm of a car park, the frame that keeps high cars out
  'bollards',
  'toilet', 'cabin', 'bins', 'rack', 'station',     // public toilet, a portable one, bin for clothes, sorted waste in a rack, a roofed place with bays
  'deck', 'board', 'pavilion', 'rail',              // viewpoints
  'basin', 'pavement',                              // fountains: with a basin, jets out of the pavement
  'tap', 'spring', 'hydrant',
];
export const NOTE = {
  size: 1,  // width and depth are ESTIMATED
  open: 2,  // a gate that stands open, an arm that is always up
  wall: 4,  // a shut gate set into a wall or fence of public/data/grounds/barriers_*.bin, which goes on behind it
  booth: 8, // with a booth beside it
  told: 16, // the map tells which way one looks
};
const OUTLINE = 9; // place of the first point in a row

export const packThing = ({ kind, yaw = 0, wide, deep = 0, high = 0, look, notes = 0, outline = [] }) => [
  KINDS.indexOf(kind), toSteps(yaw), Math.round(wide * 10), Math.round(deep * 10), Math.round(high * 100), look, notes, ...outline,
];

/** Metres of a leaf: a narrow gate and a bar have one, the others two */
export const leafOf = (kind, wide) => (kind === 'bar' || wide < 2 ? wide : wide / 2);

/** Metres round the middle that a thing takes */
function reachOf({ kind, wide, deep }) {
  if (['leaves', 'wicket', 'bar'].includes(kind)) return Math.hypot(wide / 2, leafOf(kind, wide)) + .5;
  if (kind === 'slide') return wide * 1.6 + .5;
  if (kind === 'arm') return wide / 2 + 3;
  if (kind === 'pavilion') return Math.hypot(wide, deep) / 2 + 1.3;
  return Math.hypot(wide, deep) / 2 + .8;
}

export function decodeThing(row, x, z) {
  const [, , kind, yaw, wide, deep, high, look, notes] = row;
  const s = { kind: KINDS[kind], x, z, yaw: yaw * TURN, wide: wide / 10, deep: deep / 10, high: high / 100, look, notes, k: `${Math.round(x * 10)},${Math.round(z * 10)},${kind}` };
  if (row.length > OUTLINE) s.outline = unpackPoints(row, OUTLINE, (row.length - OUTLINE) / 2, x, z).map(p => [p[0] - x, p[1] - z]);
  s.r = s.outline ? Math.max(...s.outline.map(p => Math.hypot(...p))) + .8 : reachOf(s);
  return s;
}
