// Looks at the roads of one cell of the land: which national and local roads pass, how they bend, what joins them, how the ground lies beside them.
// The road classes of the game: 0 motorway, 1 to 3 national and local roads, 4 lanes, 5 drives, 6 and 7 paths.
import { STEP, beside, bendAt, nearest, stations } from './lines.js';

export const CELL = 160;
export const RIM = 24; // metres inside the cell a site stands at least, so that sites of two cells never meet
const PROBES = 5;
const LEAST = 5; // metres: a narrower road is a farm lane
const BUILT = 0; // land cover: town
const ROUND = [[70, 0], [50, 50], [0, 70], [-50, 50], [-70, 0], [-50, -50], [0, -70], [50, -50]];

/** All ways within a cell, found by asking for the nearest one at a grid of points */
function waysIn(env, i, j) {
  const found = new Set();
  const gap = CELL / PROBES;
  for (let a = 0; a < PROBES; a++) {
    for (let b = 0; b < PROBES; b++) {
      const near = env.road(i * CELL + (a + .5) * gap, j * CELL + (b + .5) * gap, gap * .75);
      if (near) found.add(near.way);
    }
  }
  return [...found];
}

export const inTown = (env, x, z) => ROUND.reduce((n, [a, b]) => n + (env.cover(x + a, z + b) === BUILT), 0) > 2;

/**
 * The roads of cell i, j: { i, j, roads, others } or null where no national or local road passes. A road is { way, half, S: all its stations,
 * at: [index of the stations inside the cell] }, others are the lanes and roads that may join it.
 */
export function survey(env, i, j) {
  const ways = waysIn(env, i, j);
  const roads = [];
  const inside = ({ x, z }) => x > i * CELL + RIM && x < (i + 1) * CELL - RIM && z > j * CELL + RIM && z < (j + 1) * CELL - RIM;
  for (const way of ways) {
    if (way.bridge || way.c < 1 || way.c > 3 || way.w < LEAST) continue;
    const S = stations(way.pts);
    const at = [];
    S.forEach((p, k) => { if (inside(p)) at.push(k); });
    if (at.length) roads.push({ way, half: way.w / 2, S, at });
  }
  return roads.length ? { i, j, roads, others: ways.filter(w => !w.bridge && w.c >= 1 && w.c <= 5) } : null;
}

/** The sharpest bend of the cell: { road, i, radius, turn }, or null */
export function sharpest(s) {
  let best = null;
  for (const road of s.roads) {
    for (const i of road.at) {
      const b = bendAt(road.S, i);
      if (b && (!best || b.radius < best.radius)) best = { road, i, ...b };
    }
  }
  return best;
}

/** Roads that end on a road of the cell: { road, i, side the other one comes from, way } */
export function junctions(s) {
  const out = [];
  for (const road of s.roads) {
    for (const way of s.others) {
      if (way === road.way) continue;
      for (const [end, next] of [[way.pts[0], way.pts[1]], [way.pts.at(-1), way.pts.at(-2)]]) {
        const { i, d } = nearest(road.S, ...end);
        if (d > road.half + STEP / 2 + 1 || !road.at.includes(i)) continue;
        const p = road.S[i];
        const l = Math.hypot(next[0] - end[0], next[1] - end[1]) || 1;
        const across = (-(next[0] - end[0]) * p.uz + (next[1] - end[1]) * p.ux) / l;
        if (Math.abs(across) > .5) out.push({ road, i, side: Math.sign(across), way });
      }
    }
  }
  return out;
}

/** Height of the ground beyond metres from the edge of the road over the ground at the edge: above 0 a slope up, below 0 a drop */
export function bank(env, road, p, side, beyond = 8) {
  const near = beside(p, road.half + 1.2, side);
  const far = beside(p, road.half + beyond, side);
  return env.H(far.x, far.z) - env.H(near.x, near.z);
}

/** How much the road itself climbs at a station, metres per metre, positive along the line */
export function climb(env, road, i) {
  const a = road.S[Math.max(0, i - 3)];
  const b = road.S[Math.min(road.S.length - 1, i + 3)];
  const l = Math.hypot(b.x - a.x, b.z - a.z);
  return l < STEP ? 0 : (env.H(b.x, b.z) - env.H(a.x, a.z)) / l;
}
