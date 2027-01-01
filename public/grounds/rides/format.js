// Rows of the amusement parks, water parks, luge tracks and sledge slopes (public/data/grounds/rides_*.bin), written by scripts/bake-grounds-rides.mjs. Two sorts:
//   KINDS: things that stand each for itself, in the form of ../pits/rows.js. Sizes in metres, ESTIMATED as those of the usual rides that travel and stand in Korea.
//   PATHS: what runs along a line or has an outline of its own: its notes, whole numbers, then for each point the numbers that `each` names, as differences.
// The order of both is part of the format: new ones go to the end.
import { codec } from '../pits/rows.js';

const fixed = (w, d) => () => [w, d];
const round = ({ size }) => [size, size];

export const KINDS = {
  // amusement park
  wheel: { sizes: ['size'], box: ({ size }) => [size, 9 + size * .1] },     // size: diameter
  drop: { sizes: ['high'], box: fixed(8, 8) },
  ship: { box: fixed(17, 8) },
  carousel: { sizes: ['size'], box: round },
  swing: { sizes: ['size'], box: round },                                 // size: across the circle the seats fly in
  bumper: { sizes: ['long', 'wide'], box: ({ long, wide }) => [long, wide] },
  cups: { sizes: ['size'], box: round },
  train: { sizes: ['long', 'wide'], box: ({ long, wide }) => [long, wide] },
  gate: { sizes: ['long'], box: ({ long }) => [long, 4] },
  stall: { box: fixed(3.4, 3.2) },
  lights: { sizes: ['long'], box: ({ long }) => [long, .5] },
  // roller coaster. floor: of the platform, metres above the sea as the track beside it
  station: { sizes: ['long', 'floor'], box: ({ long }) => [long, 10.8] },
  cars: { sizes: ['floor'], notes: ['count'], box: ({ count }) => [count * 2.3, 1.8] },
  // luge
  shed: { sizes: ['long', 'wide'], notes: ['end'], box: ({ long, wide }) => [long, wide] }, // end: 0 where the carts start, 1 where they are given back
  // water park
  tower: { sizes: ['high'], box: fixed(4.4, 8.6) },                        // of the slides, its stair behind it
  shades: { sizes: ['long'], box: ({ long }) => [long, 3.4] },             // loungers under parasols
  play: { box: fixed(8, 8) },                                             // frame with buckets and small slides, in a children's pool
  // sledge slope. mat: 1 lanes with an artificial surface. The slope falls towards +u
  slope: { sizes: ['long', 'wide'], notes: ['mat', 'lanes', 'part'], box: ({ long, wide }) => [long, wide] }, // part: 1 the first piece, 2 the last, 3 both
  carpet: { sizes: ['long'], box: ({ long }) => [long, 1.6] },            // the conveyor that takes people up beside it
};
const things = codec(KINDS);
export const { boxOf } = things;

const TURN = 2 * Math.PI;
const CM = .01;
const DM = .1;
export const TYPES = ['coaster', 'small', 'alpine', 'tube', 'pedal'];
export const POOLS = ['pool', 'wave', 'river', 'paddling'];

/** each: what one step of a number means */
export const PATHS = {
  // y: metres above the sea of the middle between the rails, face: which way is across, bank: turned round the way it runs. The first and last point belong to the
  // neighbours: only their direction counts. drive: 1 chain, 2 brakes. posts: the supports, 2 numbers for each: the point it stands under, and its legs
  track: { notes: ['type', 'look', 'drive'], each: { x: CM, z: CM, y: CM, face: TURN / 1024, bank: Math.PI / 180 }, posts: true },
  // lift: metres over the ground, sides: 1 kerb on the left, 2 on the right. The first and last point again belong to the neighbours
  chute: { notes: ['look'], each: { x: DM, z: DM, lift: DM, sides: 1 } },
  // wall: height of the ice on the outer side of a bend, positive on the right
  ice: { notes: ['roof'], each: { x: DM, z: DM, wall: DM } },
  // down: 0 at the tower, 1 at the pool: y counts from the ground between the two
  slide: { notes: ['look', 'open'], each: { x: 5 * CM, z: 5 * CM, y: 5 * CM, down: 1 / 256 } },
  pool: { notes: ['what', 'look', 'deep'], each: { x: DM, z: DM } }, // an outline
};
const PATH_NAMES = Object.keys(PATHS);
const FIRST = 100; // number of the first path

/** The numbers of a row after its middle x, z */
export function pack(s, x = s.x, z = s.z) {
  const path = PATHS[s.kind];
  if (!path) return things.pack(s);
  const out = [FIRST + PATH_NAMES.indexOf(s.kind), ...path.notes.map(k => s[k])];
  const posts = path.posts ? s.posts : [];
  if (path.posts) out.push(posts.length, ...posts.flatMap(p => [p.at, p.legs]));
  const names = Object.keys(path.each);
  const last = Object.fromEntries(names.map(k => [k, k === 'x' ? Math.round(x / path.each.x) : k === 'z' ? Math.round(z / path.each.z) : 0]));
  for (const p of s.points) {
    for (const k of names) {
      const n = Math.round(p[k] / path.each[k]);
      out.push(n - last[k]);
      last[k] = n;
    }
  }
  return out;
}

export function unpack(row, x, z) {
  if (row[2] < FIRST) return things.unpack(row, x, z);
  const kind = PATH_NAMES[row[2] - FIRST];
  const path = PATHS[kind];
  const s = { kind, x, z, yaw: 0, k: `${kind}${Math.round(x * 10)},${Math.round(z * 10)}` };
  let at = 3;
  for (const k of path.notes) s[k] = row[at++];
  if (path.posts) s.posts = Array.from({ length: row[at++] }, () => ({ at: row[at++], legs: row[at++] }));
  const names = Object.keys(path.each);
  const last = Object.fromEntries(names.map(k => [k, k === 'x' ? Math.round(x / path.each.x) : k === 'z' ? Math.round(z / path.each.z) : 0]));
  s.points = [];
  while (at < row.length) s.points.push(Object.fromEntries(names.map(k => [k, (last[k] += row[at++]) * path.each[k]])));
  s.r = Math.max(...s.points.map(p => Math.hypot(p.x - x, p.z - z))) + REACH[kind];
  return s;
}
/** Metres that a path reaches beyond its points */
const REACH = { track: 3.5, chute: 2.5, ice: 3, slide: 1.6, pool: 2 };

/** Drawn from far, by skyline.js: everything else belongs to theme.js */
export const TALL = new Set(['wheel', 'drop', 'swing', 'track', 'tower', 'slide', 'ship']);
