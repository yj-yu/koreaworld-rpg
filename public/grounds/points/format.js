// Rows of public/data/grounds/points_*.bin, written by scripts/bake-grounds-points.mjs. After the middle (../format.js):
//   kind, yaw in steps of TURN, width and depth in decimetres, height in centimetres, look (0 to 63), notes (sum of NOTE), how many numbers belong to the kind,
//   these numbers, then the letters of a name.
// The numbers: the arms of a guidepost as degrees from +x (east) towards +z (south); the points of a long seat as differences, in decimetres.
// +x of a thing is its width, +z the way it faces.
// MEASURED: places, names, the ways an arm points along, some outlines, what a bench is made of where it has a tag. ESTIMATED: the form and what NOTE says.
import { unpackPoints } from '../format.js';
import { STEPS, toSteps } from '../golf/format.js';

const TURN = 2 * Math.PI / STEPS;

export const KINDS = [
  'bench', 'stool', 'block', 'round', 'strip',                       // with a back, without one, of stone, round a tree, along a line of the map
  'guide', 'board', 'map', 'heritage', 'nature', 'trail', 'marker',  // a guidepost and what is there to read
  'steel', 'figure', 'bust', 'pillar', 'stone', 'relief', 'frames',  // artworks
  'lamp',
  'bin', 'rack', 'charger', 'postbox', 'vending', 'paystation',
];
export const SEATS = new Set(['bench', 'stool', 'block', 'round', 'strip']);
export const NOTE = {
  size: 1,  // width, depth and height are ESTIMATED
  told: 2,  // the map tells which way it faces
  lane: 4,  // a lamp beside a lane: the game may have one there too, which only the running game knows
  high: 8,  // a lamp as high as those of a street, on a square or car park
  rental: 16, // registered dock in the bike app, distinct from bicycle parking
  parking: 32, // compact roadside rack from the parking register only
};
const HEAD = 10; // numbers of a row before those of its kind

export const packThing = ({ kind, yaw = 0, wide, deep = 0, high = 0, look = 0, notes = 0, more = [], name = '' }) => [
  KINDS.indexOf(kind), toSteps(yaw), Math.round(wide * 10), Math.round(deep * 10), Math.round(high * 100), look, notes, more.length, ...more, ...[...name].map(c => c.codePointAt(0)),
];

/** Metres round the middle that a thing takes */
function reachOf({ kind, wide, deep, points }) {
  if (points) return Math.max(...points.map(p => Math.hypot(...p))) + .6;
  if (kind === 'guide') return 1.2;
  if (kind === 'lamp') return 1.6;
  return Math.hypot(wide, deep) / 2 + .5;
}

export function decodeThing(row, x, z) {
  const [, , kind, yaw, wide, deep, high, look, notes, count] = row;
  const s = { kind: KINDS[kind], x, z, yaw: yaw * TURN, wide: wide / 10, deep: deep / 10, high: high / 100, look, notes, k: `${Math.round(x * 10)},${Math.round(z * 10)},${kind}` };
  const more = row.slice(HEAD, HEAD + count);
  if (s.kind === 'guide') s.arms = more;
  if (s.kind === 'strip') s.points = unpackPoints(more, 0, count / 2, x, z).map(p => [p[0] - x, p[1] - z]);
  if (row.length > HEAD + count) s.name = String.fromCodePoint(...row.slice(HEAD + count));
  s.r = reachOf(s);
  return s;
}
