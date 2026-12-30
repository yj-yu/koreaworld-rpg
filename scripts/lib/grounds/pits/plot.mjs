// A mapped place while its bake fills it: what of it is free in the game, where one comes in, and what stands there already.
//   A box is { x, z, yaw, w, d }: w along u, d along v of the frame of sculpt(), as shapes.mjs placer() turns it.
import { cellOf } from '../../korea-cells.mjs';
import { gridOver } from '../clear.mjs';
import { around, isClear } from '../playgrounds/place.mjs';
import { fromSegment, inside, placer } from '../shapes.mjs';

const LOOK = 3;    // metres between the places looked at in a box
const GAP = .6;    // metres to buildings and the edges of roads
const PATHS = 9;   // last class of road that nothing stands on, footpaths too
const SQUARE = 40; // metres; what stands near is looked up once for each
const APART = 1;   // metres between two things
const REACH = 80;  // metres from the outline within which its road is looked for

const pairs = P => Array.from({ length: P.length / 2 }, (_, i) => [P[2 * i], P[2 * i + 1]]);

/** The nearest road that cars use within reach metres: { d, x, z } on its middle line, or null */
export function roadNear(x, z, reach = REACH) {
  let best = null;
  for (let i = Math.floor((x - reach) / 500); i <= Math.floor((x + reach) / 500); i++) {
    for (let j = Math.floor((z - reach) / 500); j <= Math.floor((z + reach) / 500); j++) {
      for (const [half, flat, kind] of cellOf(i, j).r) {
        if (kind > 6) continue;
        const P = pairs(flat);
        for (let k = 1; k < P.length; k++) {
          const d = fromSegment(x, z, P[k - 1], P[k]) - half;
          if (d < (best?.d ?? reach)) best = { d, x: (P[k - 1][0] + P[k][0]) / 2, z: (P[k - 1][1] + P[k][1]) / 2 };
        }
      }
    }
  }
  return best;
}

/** Points on an outline at most step metres apart, with the way inwards: { x, z, yaw of the side, nx, nz } */
export function alongRing(ring, step) {
  const out = [];
  const turned = ring.reduce((s, p, i) => s + ring.at(i - 1)[0] * p[1] - p[0] * ring.at(i - 1)[1], 0) > 0 ? 1 : -1;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < .2) return;
    const [dx, dz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const n = Math.max(1, Math.round(l / step));
    for (let k = 0; k < n; k++) {
      const t = l * (k + .5) / n;
      out.push({ x: a[0] + dx * t, z: a[1] + dz * t, yaw: Math.atan2(-dz, dx), long: l / n, nx: -dz * turned, nz: dx * turned });
    }
  });
  return out;
}

/** thing(kind, x, z, yaw, more): a thing of one of the kinds of a format, with the box it covers */
export const maker = kinds => (kind, x, z, yaw, more) => {
  const t = { kind, x, z, yaw, ...more };
  const [w, d] = kinds[kind].box(t);
  return { ...t, w, d };
};

const cornersOf = (b, m = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => placer(b)(i * (b.w / 2 + m), j * (b.d / 2 + m)));

/** Two boxes meet, or come nearer than m */
export function meet(a, b, m = APART) {
  if (Math.hypot(a.x - b.x, a.z - b.z) > (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2 + m) return false;
  const [P, Q] = [cornersOf(a, m), cornersOf(b)];
  for (const yaw of [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2]) {
    const [c, s] = [Math.cos(yaw), -Math.sin(yaw)];
    const [p, q] = [P, Q].map(R => R.map(([x, z]) => x * c + z * s));
    if (Math.max(...p) <= Math.min(...q) || Math.max(...q) <= Math.min(...p)) return false;
  }
  return true;
}

/** taken(x, z): something else of the game stands there. within(x, z): inside the outline, for a quicker answer about a large one. relief: see relief.mjs, or null for ground taken as level */
export function createPlot({ ring, relief = null, taken = () => null, within = (x, z) => inside(x, z, ring) }) {
  const boxes = [];
  const known = new Map();
  const near = new Map();
  /** No building, road, path or rail of the game within gap metres */
  const isFree = (x, z, gap) => {
    const [i, j] = [Math.floor(x / SQUARE), Math.floor(z / SQUARE)];
    const k = i + ',' + j;
    if (!near.has(k)) near.set(k, around([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(p => p.map(v => v * SQUARE))));
    return isClear(near.get(k), x, z, gap, PATHS);
  };
  /** Inside the outline and nothing of the game there */
  const open = (x, z) => {
    const k = Math.round(x) + ',' + Math.round(z);
    if (!known.has(k)) known.set(k, within(x, z) && !taken(x, z) && isFree(x, z, GAP + .7)); // .7: the place asked for lies up to that far away
    return known.get(k);
  };
  /** Metres between the highest and the lowest ground under a box */
  const fall = b => {
    if (!relief) return 0;
    const at = placer(b);
    const h = [...gridOver({ long: b.w, wide: b.d }, 10)].map(([u, v]) => relief.at(...at(u, v)));
    return Math.max(...h) - Math.min(...h);
  };
  const clear = (b, margin = 0) => {
    const at = placer(b);
    if (!open(b.x, b.z) || boxes.some(o => meet(o, b))) return false;
    for (const [u, v] of gridOver({ long: b.w + 2 * margin, wide: b.d + 2 * margin }, LOOK)) if (!open(...at(u, v))) return false;
    return true;
  };
  return {
    ring, relief, boxes, open, fall, clear,
    /** Nothing of the game exactly here, on the outline too */
    bare: (x, z) => !taken(x, z) && isFree(x, z, .4),
    /** Room for all of them: free, no more than `level` metres of fall under each */
    fits: (list, { level = 1, margin = 0 } = {}) => list.every(b => fall(b) <= level && clear(b, margin)),
    take: (...list) => { boxes.push(...list); },
  };
}

/** Places inside an outline on a grid, at most `most` of them, the nearest to `from` first */
export function spots(ring, from, { step = 10, most = 700 } = {}) {
  const [xs, zs] = [0, 1].map(k => ring.map(p => p[k]));
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const s = Math.max(step, Math.sqrt((x1 - x0) * (z1 - z0) / most / 2));
  const out = [];
  for (let x = x0 + s / 2; x < x1; x += s) for (let z = z0 + s / 2; z < z1; z += s) if (inside(x, z, ring)) out.push({ x, z, d: Math.hypot(x - from.x, z - from.z) });
  return out.sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z).slice(0, most);
}

/** The way in: the place on the outline nearest to a road, null where none is near */
export function gateOf(ring) {
  let best = null;
  for (const p of alongRing(ring, 12)) {
    const road = roadNear(p.x, p.z);
    if (road && road.d < (best?.d ?? Infinity) - .5) best = { ...p, d: road.d };
  }
  return best;
}
