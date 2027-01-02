// Shares the instances of the mesh out among the animals in sight. An instance has room for 144 triangles: one near cow, two near hens or four far animals.
import { FAR, shapes } from './shapes.js';
import { ZOO_REACH } from '../../gardens/zoo/breeds.js';
import { SAFARI_REACH } from './safari/places.js';
import { isThing } from './species.js';
import { ZOO_REACH as PEN_REACH } from './zoo/species.js';

const { ceil, hypot, max, min } = Math;
export const MOST = 62; // instances: 8,928 triangles
const CROWD = .6; // of the instances are for near animals, however many there are
const LEAVE = 1.15; // an animal keeps its fine shape a little beyond the distance it got it at

/** Metres to which a kind is drawn in full and at all. Small animals vanish earlier */
export const REACH = {
  hanwoo: [70, 260], dairy: [70, 260], horse: [70, 260], sheep: [45, 230], goat: [40, 210], dog: [32, 130], hen: [18, 80], rooster: [18, 85], cat: [16, 65],
  pipes: [0, 190], boards: [0, 220], feed: [0, 110], coop: [35, 120],
  runner: [32, 130],
  ...SAFARI_REACH,
  ...PEN_REACH, ...ZOO_REACH,
};

/**
 * list: members of herds with x, z, kind and `fine` from the last time. Answers [{ a, near }] in an order that is filled into instances by fill()
 * most: instances
 */
export function choose(list, px, pz, most = MOST) {
  const seen = [];
  for (const a of list) {
    const d = hypot(a.x - px, a.z - pz);
    if (d < REACH[a.kind][1]) seen.push({ a, d });
  }
  // when there are too many, fences and feed go first, then the furthest animals
  const rank = ({ a, d }) => d + (isThing(a.kind) ? 60 : 0);
  seen.sort((p, q) => rank(p) - rank(q));
  const { rows, row } = shapes();
  // the near ones may take what the others leave, and always more than half
  let left = max(most * CROWD, most - 1 - ceil(seen.length / FAR));
  let used = 0;
  let pairs = 0;
  const near = [];
  const far = [];
  for (const { a, d } of seen) {
    const [fine] = REACH[a.kind];
    const { share } = rows[row(a.kind, true)];
    if (d < fine * (a.fine ? LEAVE : 1) && 1 / share <= left) {
      left -= 1 / share;
      if (share === 1) used++;
      else pairs++;
      near.push({ a, near: true });
    } else {
      far.push({ a, near: false });
    }
  }
  far.length = min(far.length, (most - used - ceil(pairs / 2)) * FAR);
  return [...near, ...far];
}

/** Lines of the table and instances for a choice: { lines: [member or null], slots: [[first line, animals in it], ...] } */
export function fill(chosen) {
  const { rows, row } = shapes();
  const bins = { 1: [], 2: [], [FAR]: [] };
  for (const c of chosen) {
    const shape = row(c.a.kind, c.near);
    bins[rows[shape].share].push({ a: c.a, shape });
  }
  const lines = [];
  const slots = [];
  for (const share of [1, 2, FAR]) {
    for (let i = 0; i < bins[share].length; i += share) {
      slots.push([lines.length, share]);
      for (let k = 0; k < share; k++) lines.push(bins[share][i + k] || null);
    }
  }
  return { lines, slots };
}
