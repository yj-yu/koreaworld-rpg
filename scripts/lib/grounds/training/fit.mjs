// Where a course fits into the outline of a school: the largest one, along one of the sides of the outline, that keeps off what the game has there.
import { smallestRect } from '../shapes.mjs';
import { LEAST, covers } from './course.mjs';

const CELL = 2;             // metres of a square of the look at the ground
const STRIDE = 3;           // metres from one place tried to the next
const STEPS = { a: 6, b: 5 };
const MOST = { a: 140, b: 66 };
const WAYS = 5;             // directions tried
const FALL = .06;           // metres of fall for each metre of its length: the ground of a course is level, or nearly

/** Directions of the longest sides, and of the smallest rectangle round it, no two nearly the same */
export function waysOf(ring) {
  const sides = ring.map((p, i) => [p, ring[(i + 1) % ring.length]]).map(([p, q]) => ({ yaw: Math.atan2(p[1] - q[1], q[0] - p[0]), long: Math.hypot(q[0] - p[0], q[1] - p[1]) })).sort((a, b) => b.long - a.long);
  const out = [];
  for (const yaw of [smallestRect(ring).yaw, ...sides.map(s => s.yaw)].flatMap(y => [y, y + Math.PI / 2])) {
    const turn = (yaw % Math.PI + Math.PI) % Math.PI; // a course turned by half a circle covers the same ground
    if (out.length < 2 * WAYS && !out.some(o => Math.abs(Math.sin(o - turn)) < .06)) out.push(turn);
  }
  return out;
}

/** full(u0, u1, v0, v1): whether every square of a rectangle is open, asked of sums so that its size does not matter */
function rasterOf(ring, open, yaw) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const local = ring.map(([x, z]) => [c * x - s * z, s * x + c * z]);
  const [u0, v0] = [0, 1].map(k => Math.min(...local.map(p => p[k])));
  const [n, m] = [0, 1].map(k => Math.ceil((Math.max(...local.map(p => p[k])) - [u0, v0][k]) / CELL));
  const sum = new Int32Array((n + 1) * (m + 1));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const [u, v] = [u0 + (i + .5) * CELL, v0 + (j + .5) * CELL];
      sum[(i + 1) * (m + 1) + j + 1] = sum[i * (m + 1) + j + 1] + sum[(i + 1) * (m + 1) + j] - sum[i * (m + 1) + j] + (open(c * u + s * v, -s * u + c * v) ? 1 : 0);
    }
  }
  const at = (i, j) => sum[i * (m + 1) + j];
  return {
    open: at(n, m) * CELL * CELL,
    u0, v0, long: n * CELL, wide: m * CELL,
    world: (u, v) => [c * u + s * v, -s * u + c * v],
    full(a, b, d, e) {
      const [i0, i1, j0, j1] = [Math.floor((a - u0) / CELL), Math.ceil((b - u0) / CELL), Math.floor((d - v0) / CELL), Math.ceil((e - v0) / CELL)];
      return i0 >= 0 && j0 >= 0 && i1 <= n && j1 <= m && at(i1, j1) - at(i0, j1) - at(i1, j0) + at(i0, j0) === (i1 - i0) * (j1 - j0);
    },
  };
}

function* sizes() {
  const all = [];
  for (let a = LEAST.a; a <= MOST.a; a += STEPS.a) {
    for (let b = LEAST.b; b <= MOST.b; b += STEPS.b) all.push({ a, b });
    for (let b = LEAST.plain; b < LEAST.b; b += STEPS.b) all.push({ a, b, plain: true });
  }
  // with a road across before without one, the longer before the shorter
  yield* all.sort((p, q) => !!p.plain - !!q.plain || q.a + q.b - p.a - p.b || q.a - p.a);
}

/** { a, b, x, z, yaw } of the largest course that fits, or null. fall(box): metres between its highest and lowest ground */
export function fitCourse({ ring, open, fall }) {
  const rasters = waysOf(ring).map(yaw => ({ yaw, r: rasterOf(ring, open, yaw) }));
  for (const { a, b } of sizes()) {
    const rects = covers(a, b);
    for (const { yaw, r } of rasters) {
      if (r.open < 14 * (a + b)) continue; // the loop alone, 7 m wide, takes more
      for (let u = r.u0 + a / 2 + 4; u <= r.u0 + r.long - a / 2 - 4; u += STRIDE) {
        for (let v = r.v0 + b / 2 + 4; v <= r.v0 + r.wide - b / 2 - 4; v += STRIDE) {
          if (!rects.every(([p, q, s, e]) => r.full(u + p, u + q, v + s, v + e))) continue;
          const [x, z] = r.world(u, v);
          if (fall({ x, z, yaw, w: a, d: b }) <= FALL * (a + b)) return { a, b, x, z, yaw };
        }
      }
    }
  }
  return null;
}
