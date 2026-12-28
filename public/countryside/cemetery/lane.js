// The service lanes of a cemetery and its car park: thin sheets of concrete and asphalt that lie on the ground as it is.
//   ESTIMATED: a lane is 3.2 m wide, enough for the small lorry of the gardeners. Six stalls of 2.5 by 5 m, the common size.
import { tint } from '../../nature/kit.js';
import { frame, sheet } from '../hill/frame.js';
import { LANE } from './format.js';

const CONCRETE = [.62, .61, .58];
const ASPHALT = [.27, .27, .28];
const PAINT = [.88, .88, .85];
const LIFT = .1;
const STEP = 3.5;
const STALLS = 6;
export const STALL = 2.5;
const DEEP = 5;
const [W, D] = [STALLS * STALL / 2, 4.6]; // half sizes of the car park

/** Cross rows of a lane: [[left], [middle], [right]] every STEP metres, with the corners mitred */
export function laneRows(points, H) {
  const out = [];
  const way = i => {
    const [a, b] = [points[i], points[i + 1]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l];
  };
  const row = (x, z, dx, dz) => out.push([-1, 0, 1].map(e => {
    const [px, pz] = [x + dz * e * LANE, z - dx * e * LANE];
    return [px, H(px, pz) + LIFT, pz];
  }));
  for (let i = 0; i + 1 < points.length; i++) {
    const [dx, dz, l] = way(i);
    const n = Math.max(1, Math.round(l / STEP));
    const next = i + 2 < points.length ? way(i + 1) : [dx, dz];
    if (!i) row(points[0][0], points[0][1], dx, dz);
    for (let k = 1; k <= n; k++) {
      const last = k === n;
      const [mx, mz] = last ? [dx + next[0], dz + next[1]] : [dx, dz];
      const m = Math.hypot(mx, mz) || 1;
      row(points[i][0] + dx * l * k / n, points[i][1] + dz * l * k / n, mx / m, mz / m);
    }
  }
  return out;
}

export function* buildLane(site, env, out) {
  const rows = laneRows(site.points, env.H);
  out.far.at(0, 0, 0).mark(1);
  sheet(out.far, rows, (i, j) => tint(CONCRETE, i % 3 ? 1 : .95 + .03 * j));
  out.far.mark();
  yield;
}

/** Whether a car park makes sense on this slope */
export const level = rise => rise < .16;

export function* buildPark(site, env, out) {
  const f = frame(site, env);
  const rise = Math.hypot(f.ground(6, 0) - f.ground(-6, 0), f.ground(0, 5) - f.ground(0, -5)) / 11;
  if (!level(rise)) return;
  const { far, near } = out;
  const grid = (u0, u1, n, v0, v1, m) => Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => {
    const [u, v] = [u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * j / m];
    return [u, f.ground(u, v) + LIFT, v];
  }));
  if (![-W, 0, W].every(u => f.free(u, 0, 1))) return;
  f.zero(far).mark(1);
  sheet(far, grid(-W, W, 5, -D, D, 3), ASPHALT);
  // the way in from the road
  sheet(far, grid(-2.6, 2.6, 2, D, site.r - .5, 3), ASPHALT);
  yield;
  const line = (u0, v0, u1, v1) => {
    const n = 3;
    const wide = u0 === u1 ? [.05, 0] : [0, .05];
    const rows = [-1, 1].map(e => Array.from({ length: n + 1 }, (_, i) => {
      const [u, v] = [u0 + (u1 - u0) * i / n + e * wide[0], v0 + (v1 - v0) * i / n + e * wide[1]];
      return [u, f.ground(u, v) + LIFT + .03, v];
    }));
    sheet(near, rows, PAINT);
  };
  f.zero(near).mark(1);
  for (let i = 0; i <= STALLS; i++) line(-W + .08 + i * (STALL - .16 / STALLS), -D + .1, -W + .08 + i * (STALL - .16 / STALLS), -D + DEEP);
  near.mark();
  for (let i = 0; i < STALLS; i++) f.put(near, -W + (i + .5) * STALL, -D + .55, 0, LIFT).box(0, -.02, 0, 1.6, .12, .14, i & 1 ? [.8, .7, .2] : [.62, .61, .6]);
}
