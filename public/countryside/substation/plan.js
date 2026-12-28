// The plan of a substation: sizes by voltage, how a record of public/data/country/substations.json is read, where its gantries stand and how high its gravel lies.
// Pure numbers. Shared by the drawing (index.js), the wires (public/props-ext/power-yards.js), the bake and the tests.
//   u runs along the front of the yard, v from the back (-) to the front (+), both from the middle, in metres. The strip at the -u end holds the control building,
//   the gate and the transformers; the rest is divided into bays, one portal gantry each, at the front (side 0) and in yards of two sides at the back (side 1).
// ESTIMATED: every size here, after what is usual for outdoor and gas insulated yards of these voltages.
import { nameOf, STEP } from '../../props-ext/power-tiles.js';

const { sin, cos, max, min, ceil, PI, abs } = Math;

// portal: width of a bay, gap: between two conductors on the beam, beam and top: heights, strip: width of the service strip, deep: depth with one side and two,
// s: size of the apparatus against that of 154 kV
export const CLASSES = {
  154: { portal: 20, gap: 3, beam: 13.5, top: 18, strip: 30, deep: [46, 76], s: 1 },
  345: { portal: 36, gap: 5.5, beam: 21, top: 28, strip: 46, deep: [80, 134], s: 1.65 },
  765: { portal: 62, gap: 9.5, beam: 34, top: 44, strip: 64, deep: [130, 210], s: 2.6 },
};
export const OPEN = 0; // apparatus in the open
export const GIS = 1; // switchgear in a hall, bushings and transformers outside
export const INDOOR = 2; // all of it in one building, as 154 kV stations in towns
export const INDOOR_SIZE = { strip: 38, deep: 38 };
export const EDGE = 6; // metres of gravel from the last gantry to the fence
export const RELIEF = 10; // metres: ground that falls more than this under a yard gets none

export const sizeOf = (kv, type, bays, sides) => {
  const c = CLASSES[kv];
  if (type === INDOOR) return [INDOOR_SIZE.strip + bays * c.portal + (bays ? EDGE : 0), INDOOR_SIZE.deep];
  return [c.strip + bays * c.portal + EDGE, c.deep[sides - 1]];
};

/** [x, z, heading in 1/1000 rad, kV, type, bays of a side, sides, flip, evidence, name, lines [side, bay, tower x, tower z] in steps of STEP, towers it replaces [x, z, ...]] */
function location([x, z, yaw, kv, type, bays, sides, flip, evidence, name], i) {
  const [w, d] = sizeOf(kv, type, bays, sides);
  const a = yaw / 1000;
  return { i, x, z, yaw: a, sin: sin(a), cos: cos(a), kv, type, bays, sides, flip, evidence, name, w, d, r: Math.hypot(w, d) / 2, c: CLASSES[kv] };
}

// Equipment uses just the bay and side, not the wire layer's tower keys.
export function equipment(row, i) {
  const site = location(row, i);
  site.lines = row[10].map(([side, bay]) => ({ side, bay }));
  return site;
}

export function decode(row, i = 0) {
  const site = location(row, i);
  const lines = row[10], gone = row[11];
  site.lines = lines.map(([side, bay, ix, iz]) => ({ side, bay, tower: ix + ',' + iz, x: ix * STEP, z: iz * STEP }));
  site.gone = [];
  for (let k = 0; k < gone.length; k += 2) site.gone.push(nameOf([gone[k] * STEP, gone[k + 1] * STEP]));
  return site;
}

/** Flipped yards have their service strip at the other end */
export const world = (s, u, v) => {
  const a = s.flip ? -u : u;
  return [s.x + a * s.cos + v * s.sin, s.z - a * s.sin + v * s.cos];
};
export const local = (s, x, z) => {
  const dx = x - s.x, dz = z - s.z, u = dx * s.cos - dz * s.sin;
  return [s.flip ? -u : u, dx * s.sin + dz * s.cos];
};
export const corners = (s, more = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => world(s, a * (s.w / 2 + more), b * (s.d / 2 + more)));

/** Middle of a gantry: { u, v, out } with out +1 when its lines leave to the front */
export function gantry(s, side, bay) {
  const strip = s.type === INDOOR ? INDOOR_SIZE.strip : s.c.strip;
  const out = side ? -1 : 1;
  return { u: -s.w / 2 + strip + (bay + .5) * s.c.portal, v: out * (s.d / 2 - EDGE * s.c.s), out };
}

/** Length of a string of insulators at the beam */
export const STRING = { 154: 1.7, 345: 3.4, 765: 6 };

/** Where the eight wires of a double circuit end, in the order of the arms of a pylon (power-lines.js: three arms, right and left each, then the two earth wires), as [u, height, v] */
export function hooks(s, side, bay) {
  const g = gantry(s, side, bay), { gap, beam, top, portal } = s.c, v = g.v + g.out * STRING[s.kv], P = [];
  for (const k of [2, 1, 0]) for (const e of [1, -1]) P.push([g.u + e * (k + .5) * gap, beam - .25, v]);
  for (const e of [1, -1]) P.push([g.u + e * (portal / 2 - .6 * s.c.s), top, g.v]);
  return P;
}

// Visit the grid in survey order, at most 15 m apart and 1.5 m past
// the fence. The live terrain probe needn't allocate every sample first.
function eachSample(s, visit) {
  const a = s.w / 2 + 1.5, b = s.d / 2 + 1.5, n = ceil(2 * a / 15), m = ceil(2 * b / 15);
  for (let i = 0; i <= n; i++) {
    const u = -a + 2 * a * i / n;
    const across = s.flip ? -u : u;
    const x = s.x + across * s.cos, z = s.z - across * s.sin;
    for (let j = 0; j <= m; j++) {
      const v = -b + 2 * b * j / m;
      if (visit(x + v * s.sin, z + v * s.cos) === false) return false;
    }
  }
  return true;
}

export function samples(s) {
  const P = [];
  eachSample(s, (x, z) => P.push([x, z]));
  return P;
}
/** { y: level of the gravel, low: lowest ground } or null where the ground is not known or too steep. The yard is filled up to the highest ground, never cut */
export function levelOf(s, H) {
  let lo = Infinity, hi = -Infinity;
  const valid = eachSample(s, (x, z) => {
    const y = H(x, z);
    if (!Number.isFinite(y)) return false;
    lo = min(lo, y);
    hi = max(hi, y);
    return hi - lo <= RELIEF;
  });
  return valid ? { y: hi + .15, low: lo } : null;
}

/** How far a direction (from the yard outwards) turns from the way a gantry looks, radians */
export function turn(s, side, dx, dz) {
  const k = side ? -1 : 1, a = Math.atan2(dx, dz) - Math.atan2(s.sin * k, s.cos * k);
  return abs(((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI);
}
