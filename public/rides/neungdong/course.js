// OpenStreetMap contributors, ODbL. Simplified centre lines near ways
// 631915941 (suspended coaster) and 631043930 (flume). Heights, banking,
// lift speeds and end brakes are estimates. +Z is forward on the vehicle.
import { about, axisTurn, mul, ease } from '../everland/turns.js';
const { hypot, min, max, atan2, sqrt, PI, sin, cos } = Math;
const clamp = (x) => min(1, max(0, x));

// One periodic spline and distance table for rails, supports, every car and the rider.
function course(knots, lift, vmax, crawl) {
  const points = [],
    length = [],
    clock = [];
  let L = 0,
    T = 0,
    crest = 0;
  for (let i = 0, n = knots.length; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => knots[(i + k + n) % n]);
    for (let j = 0; j < 20; j++) {
      const u = j / 20;
      const p = b.map(
        (v, k) => v + u * 0.5 * (c[k] - a[k] + u * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + u * (3 * (v - c[k]) + d[k] - a[k]))),
      );
      if (points.length) L += hypot(...p.map((v, k) => v - points.at(-1)[k]));
      if (i <= lift) crest = max(crest, p[1]);
      length.push(L);
      points.push(p);
    }
  }
  const N = points.length;
  points.push(points[0]);
  L += hypot(...points[0].map((v, k) => v - points[N - 1][k]));
  length.push(L);
  clock.push(0);
  for (let i = 1; i <= N; i++) {
    const v = !lift
      ? vmax
      : i < lift * 20
        ? crawl
        : min(vmax, sqrt(crawl * crawl + 17 * max(0, crest - points[i][1])), crawl + (L - length[i]) * 0.6);
    // Linear acceleration in time at the platform, integrated over distance.
    const speed = min(v, sqrt(2 * max(0.15, min(length[i], L - length[i])) * 1.7));
    T += (length[i] - length[i - 1]) / speed;
    clock.push(T);
  }
  function at(values, x) {
    let a = 0,
      b = N;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (values[m] <= x) a = m;
      else b = m;
    }
    return [a, clamp((x - values[a]) / (values[b] - values[a]))];
  }
  function distance(t) {
    const [i, u] = at(clock, t);
    return length[i] + u * (length[i + 1] - length[i]);
  }
  function point(s) {
    const [i, u] = at(length, ((s % L) + L) % L);
    return points[i].map((v, k) => v + u * (points[i + 1][k] - v));
  }
  function frame(s, bank = false) {
    const a = point(s - 0.65),
      b = point(s + 0.65),
      p = point(s);
    const dx = b[0] - a[0],
      dz = b[2] - a[2];
    const yaw = atan2(dx, dz),
      pitch = atan2(a[1] - b[1], hypot(dx, dz));
    let q = mul(about(yaw), axisTurn([1, 0, 0], pitch));
    if (bank) {
      const before = point(s - 2),
        after = point(s + 2);
      const bend = (before[0] + after[0] - 2 * p[0]) * cos(yaw) - (before[2] + after[2] - 2 * p[2]) * sin(yaw);
      q = mul(q, axisTurn([0, 0, 1], -max(-0.46, min(0.46, bend * 0.72)) * ease((p[1] - 0.45) / 3)));
    }
    return { p, q };
  }
  return { L, T, distance, frame, point };
}
export function railway(kind) {
  if (kind === 'coaster')
    return course(
      [
        [9, 0.65, 1],
        [17, 0.65, -3],
        [19, 1, -8],
        [14, 5, -15],
        [-3, 15, -36],
        [-9, 16, -39],
        [-18, 14, -38],
        [-28, 10, -30],
        [-30, 6, -20],
        [-23, 2, 5],
        [-17, 2, 10],
        [-9, 4, 12],
        [12, 10, 12],
        [21, 11, 16],
        [17, 9, 33],
        [21, 4, 39],
        [28, 3, 38],
        [30, 2, 31],
        [24, 1, 26],
        [14, 1, 25],
        [7, 2, 20],
        [6, 3, 10],
        [6, 6, -2],
        [2, 8, -10],
        [-5, 9, -12],
        [-12, 8, -8],
        [-10, 6, 0],
        [-3, 5, 1],
        [0, 4, -5],
        [-4, 3, -10],
        [-12, 2, -10],
        [-16, 1, -4],
        [-14, 0.65, 4],
        [-7, 0.65, 7],
        [0, 0.65, 5],
      ],
      5,
      16,
      2.65,
    );
  if (kind === 'flume')
    return course(
      [
        [15, 0.4, 6],
        [20, 0.4, 9],
        [22, 0.4, 6],
        [19, 0.4, 1],
        [11, 0.4, 1],
        [-17, 1, -15],
        [-23, 2, -16],
        [-26, 6, -13],
        [-28, 8, -5],
        [-25, 10, -1],
        [-19, 11, 2],
        [-12, 10, 6],
        [4, 1, 15],
        [15, 0.4, 21],
        [20, 0.4, 20],
        [28, 0.4, 7],
        [27, 0.4, 2],
        [-14, 0.4, -22],
        [-21, 0.4, -22],
        [-27, 0.4, -15],
        [-25, 0.4, -10],
      ].map(([x, y, z]) => [x, y, z * 0.74]),
      10,
      13,
      3,
    );
  const [w, d] = kind === 'dino' ? [6, 18] : [4.1, 7.2];
  return course(
    Array.from({ length: 20 }, (_, i) => [w * cos((i * PI) / 10), 0.16, d * sin((i * PI) / 10)]),
    0,
    kind === 'dino' ? 3.5 : 2.4,
  );
}
