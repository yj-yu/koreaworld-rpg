// Looks at the roads of one cell of the land: which national and local roads pass, how they bend, what joins them, how the ground lies beside them.
// The road classes of the game: 0 motorway, 1 to 3 national and local roads, 4 lanes, 5 drives, 6 and 7 paths.
import { STEP, beside, bendAt, nearest, stations } from './lines.js';

export const CELL = 160;
export const RIM = 24; // metres inside the cell a site stands at least, so that sites of two cells never meet
const PROBES = 5;
const LEAST = 5; // metres: a narrower road is a farm lane
const BUILT = 0; // land cover: town
const ROUND = [[70, 0], [50, 50], [0, 70], [-50, 50], [-70, 0], [-50, -50], [0, -70], [50, -50]];

// Regional roads belong to a 500 m chunk, but a way can continue well
// beyond it. Survey the loaded neighbours once, not once per probe.
// 240 m is the regional deck survey's allowance for overhanging ways.
// The window touches at most nine chunks, even at a corner.
const OVERHANG = 240;
const GAP = CELL / PROBES;
const REACH = GAP * .75;
const HALF_WIDTH = 20;

function batch(around, i, j) {
  const cx = (i + .5) * CELL, cz = (j + .5) * CELL;
  const span = (CELL - GAP) / 2;
  const firstX = cx - span, firstZ = cz - span;
  const best = new Float64Array(PROBES * PROBES).fill(REACH);
  const winners = new Array(best.length);
  for (const way of around(cx, cz, span + REACH + HALF_WIDTH + OVERHANG)) {
    const half = way.w / 2, pad = REACH + half, P = way.pts;
    for (let k = 1; k < P.length; k++) {
      const a = P[k - 1], b = P[k];
      if (Math.min(a[0], b[0]) > cx + span + pad || Math.max(a[0], b[0]) < firstX - pad ||
          Math.min(a[1], b[1]) > cz + span + pad || Math.max(a[1], b[1]) < firstZ - pad) continue;
      // Clip each segment to its possible rows and columns. Keep the
      // streamer's traversal and strict distance comparison for ties.
      const x0 = Math.max(0, Math.ceil((Math.min(a[0], b[0]) - pad - firstX) / GAP));
      const x1 = Math.min(PROBES - 1, Math.floor((Math.max(a[0], b[0]) + pad - firstX) / GAP));
      const z0 = Math.max(0, Math.ceil((Math.min(a[1], b[1]) - pad - firstZ) / GAP));
      const z1 = Math.min(PROBES - 1, Math.floor((Math.max(a[1], b[1]) + pad - firstZ) / GAP));
      const dx = b[0] - a[0], dz = b[1] - a[1], length2 = dx * dx + dz * dz || 1;
      for (let u = x0; u <= x1; u++) for (let v = z0; v <= z1; v++) {
        const x = firstX + u * GAP, z = firstZ + v * GAP;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / length2));
        const d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) - half;
        const at = u * PROBES + v;
        if (d < best[at]) { best[at] = d; winners[at] = way; }
      }
    }
  }
  const found = new Set(winners);
  found.delete(undefined);
  return [...found];
}

/** All ways within a cell, found by asking for the nearest one at a grid of points */
function waysIn(env, i, j) {
  const around = env.roadWaysAround;
  if (around) return batch(around, i, j);
  const found = new Set();
  for (let a = 0; a < PROBES; a++) {
    for (let b = 0; b < PROBES; b++) {
      const near = env.road(i * CELL + (a + .5) * GAP, j * CELL + (b + .5) * GAP, REACH);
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
