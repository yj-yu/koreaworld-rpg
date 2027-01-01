// The free ground of a temple as a grid of one metre: how far each square is from the next house, wall, terrace or road, and the ways between two places on it.
import { decodeBarrier } from '../../../public/grounds/barriers/format.js';
import { roadsRound } from '../country/ground.mjs';
import { rows } from '../grounds/barriers/drawn.mjs';
import { cellOf, inPoly, segD } from '../korea-cells.mjs';
import { lcAt } from '../korea-landcover.mjs';

const WATER = new Set([3, 10, 13]);
const FAR = 6; // metres: free ground is not measured beyond
const BODY = 1; // metres a walking person keeps from a wall
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Outlines of the models of the game round (x, z) in map metres: walls, pagodas, terraces */
export function outlines(heroes, metas, toWorld, x, z, r) {
  const out = [];
  for (const h of heroes) {
    const [hx, hz] = toWorld(h.lat, h.lon);
    const m = Math.hypot(hx - x, hz - z) < r * 1.6 && metas.get(h.id);
    if (!m) continue;
    const [c, s] = [Math.cos(m.ry || 0), Math.sin(m.ry || 0)];
    for (const k of m.coll || []) {
      const pts = Array.isArray(k) ? [[k[0], k[2]], [k[1], k[2]], [k[1], k[3]], [k[0], k[3]]] : k.pts;
      if (pts) out.push(pts.flatMap(([u, v]) => [hx + c * u + s * v, hz - s * u + c * v]));
    }
  }
  return out;
}

const distance = (P, x, z) => {
  if (inPoly(x, z, P)) return 0;
  let d = Infinity;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1]));
  return d;
};

let fences;
/** The walls and fences the game draws within r metres: { points, half } */
function fencesRound(x, z, r) {
  fences ||= rows('barriers', decodeBarrier);
  return fences.filter(w => Math.hypot(w.x - x, w.z - z) < r + w.r).map(w => ({ points: w.points, half: w.wide / 2 }));
}

/** walls: outlines beside those of the map. r: half the side of the grid */
export function createYard(x, z, r, walls) {
  const n = 2 * r + 1;
  const clear = new Float32Array(n * n).fill(FAR);
  const at = (px, pz) => {
    const [i, j] = [Math.round(px - x) + r, Math.round(pz - z) + r];
    return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i;
  };
  const stamp = (P, extra, d) => {
    let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
    for (let px = Math.floor(x0 - extra); px <= x1 + extra; px++) {
      for (let pz = Math.floor(z0 - extra); pz <= z1 + extra; pz++) {
        const k = at(px, pz);
        if (k >= 0) clear[k] = Math.min(clear[k], Math.max(0, d(px, pz)));
      }
    }
  };
  const houses = [];
  for (let tx = Math.floor((x - r - 60) / 500); tx <= Math.floor((x + r + 60) / 500); tx++) {
    for (let tz = Math.floor((z - r - 60) / 500); tz <= Math.floor((z + r + 60) / 500); tz++) houses.push(...cellOf(tx, tz).b);
  }
  for (const P of houses) stamp(P, FAR, (px, pz) => distance(P, px, pz));
  const built = clear.map(d => (d ? 0 : 1)); // terraces, walls and pagodas come after this
  for (const P of walls) stamp(P, FAR, (px, pz) => distance(P, px, pz));
  for (const q of roadsRound(x, z, r * 1.5)) stamp([q.ax, q.az, q.bx, q.bz], FAR + q.half, (px, pz) => segD(px, pz, q.ax, q.az, q.bx, q.bz) - q.half);
  for (const { points, half } of fencesRound(x, z, r * 1.5)) {
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [points[i], points[i + 1]];
      stamp([...a, ...b], FAR + half, (px, pz) => segD(px, pz, ...a, ...b) - half);
    }
  }
  for (let k = 0; k < clear.length; k++) if (WATER.has(lcAt(x + k % n - r, z + Math.floor(k / n) - r))) clear[k] = 0;

  const place = k => [Math.round(x) + k % n - r, Math.round(z) + Math.floor(k / n) - r];
  /** Squares that can be walked to from (px, pz), cheapest first: [cost, square before] of each. The middle of a yard is cheaper than its edge */
  function spread(px, pz) {
    const from = nearest(px, pz);
    const cost = new Float32Array(n * n).fill(Infinity);
    const before = new Int32Array(n * n).fill(-1);
    cost[from] = 0;
    const open = [[], []]; // two buckets of a coarse queue would do; the grid is small enough for repeated sweeps
    open[0].push(from);
    while (open[0].length) {
      for (const k of open[0]) {
        const [i, j] = [k % n, Math.floor(k / n)];
        for (const [a, b] of STEPS) {
          const [u, v] = [i + a, j + b];
          if (u < 0 || v < 0 || u >= n || v >= n) continue;
          const to = v * n + u;
          if (clear[to] < BODY || (a && b && (clear[j * n + u] < BODY || clear[v * n + i] < BODY))) continue;
          const c = cost[k] + Math.hypot(a, b) * (clear[to] < 2 ? 1.8 : 1);
          if (c < cost[to] - 1e-4) { cost[to] = c; before[to] = k; open[1].push(to); }
        }
      }
      open[0] = [...new Set(open[1])];
      open[1] = [];
    }
    return { cost, before, from };
  }
  function nearest(px, pz, ok = k => clear[k] >= BODY) {
    let [best, d] = [-1, Infinity];
    for (let k = 0; k < clear.length; k++) {
      const [a, b] = place(k);
      const e = Math.hypot(a - px, b - pz);
      if (e < d && ok(k)) { d = e; best = k; }
    }
    return best;
  }
  const straight = (a, b, room) => {
    const m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2);
    for (let i = 0; i <= m; i++) { const k = at(a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m); if (k < 0 || clear[k] < room) return false; }
    return true;
  };
  return {
    /** Where one goes into the nearest house from (px, pz) */
    into: (px, pz) => place(nearest(px, pz, k => built[k] === 1)),
    free: (px, pz) => { const k = at(px, pz); return k < 0 ? 0 : clear[k]; },
    /** Everything that can be reached from one place: reach(px, pz) the nearest such spot, way(px, pz) the walk to it from there, corners only */
    field(px, pz) {
      const { cost, before } = spread(px, pz);
      const reached = k => cost[k] < Infinity;
      return {
        has: (ax, az) => { const k = at(ax, az); return k >= 0 && reached(k); },
        reach: (ax, az, room = BODY) => place(nearest(ax, az, k => reached(k) && clear[k] >= room)),
        way(ax, az) {
          let k = nearest(ax, az, reached);
          const line = [];
          for (; k >= 0; k = before[k]) line.push(place(k));
          const out = [line[0]];
          for (let i = 0; i < line.length - 1;) {
            let j = Math.min(line.length - 1, i + 60);
            while (j > i + 1 && !straight(line[i], line[j], BODY + .4)) j--;
            out.push(line[j]);
            i = j;
          }
          return out.reverse();
        },
      };
    },
  };
}
