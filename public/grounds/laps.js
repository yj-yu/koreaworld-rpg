// Ways round a ground: the standard 400 m track, the banked track of a velodrome, and the lanes in which a pitch is mown.
// The track: two straights of 84.39 m and two bends of 36.5 m radius at the kerb, lanes 1.22 m wide (World Athletics, Track and Field Facilities Manual).
import { hash } from '../nature/kit.js';

const { PI, cos, floor, hypot, sin } = Math;
const STRAIGHT = 84.39;
const KERB = 36.5;
const LANE = 1.22;

/** Point s metres along a lane (0 the innermost): { u, v, dir } with dir the heading from u to v. Anticlockwise seen from above, as on every track */
export function onTrack(s, lane, out) {
  const r = KERB + .3 + lane * LANE;
  const bend = PI * r;
  const round = 2 * (STRAIGHT + bend);
  const d = ((s % round) + round) % round;
  const second = d >= round / 2;
  const h = second ? d - round / 2 : d;
  const m = second ? -1 : 1;
  if (h < STRAIGHT) {
    out.u = m * (h - STRAIGHT / 2);
    out.v = m * r;
    out.dir = second ? PI : 0;
    return out;
  }
  const a = (h - STRAIGHT) / r;
  out.u = m * (STRAIGHT / 2 + r * sin(a));
  out.v = m * r * cos(a);
  out.dir = (second ? PI : 0) - a;
  return out;
}

/** A runner of the evening: { lane, speed in m/s, from } */
export const runner = (seed, i) => ({ lane: floor(hash(seed, i, 71) * 6), speed: i % 4 === 3 ? 1.5 : 2.3 + 1.3 * hash(seed, i, 72), from: 400 * hash(seed, i, 73) });

/** The line of a velodrome as a closed way: at(s, out) gives x, y, z and the heading (dx, dz) */
export function closedWay(points) {
  const n = points.length;
  const sum = [0];
  for (let i = 0; i < n; i++) sum.push(sum[i] + hypot(points[(i + 1) % n][0] - points[i][0], points[(i + 1) % n][2] - points[i][2]));
  return {
    long: sum[n],
    at(s, out) {
      const d = ((s % sum[n]) + sum[n]) % sum[n];
      let i = floor(d / sum[n] * n);
      while (sum[i] > d) i--;
      while (sum[i + 1] <= d) i++;
      const [p, q] = [points[i], points[(i + 1) % n]];
      const k = (d - sum[i]) / (sum[i + 1] - sum[i]);
      out.x = p[0] + (q[0] - p[0]) * k;
      out.y = p[1] + (q[1] - p[1]) * k;
      out.z = p[2] + (q[2] - p[2]) * k;
      // the heading turns evenly from corner to corner
      const [a, b] = [points[(i + n - 1) % n], points[(i + 2) % n]];
      out.dx = (q[0] - a[0]) * (1 - k) + (b[0] - p[0]) * k;
      out.dz = (q[2] - a[2]) * (1 - k) + (b[2] - p[2]) * k;
      return out;
    },
  };
}
/** Riders train in one line, a bicycle and a half apart; every half minute the first swings up and falls back to the end. Metres of rider i behind the first */
export const SPEED = 10.5; // m/s, ESTIMATED: steady training
export function paceline(i, n, t) {
  const turn = t / 30;
  const k = floor(turn);
  const place = (((i - k) % n) + n) % n;
  const f = Math.min(1, (turn - k) * 5);
  // whoever led last falls back past the others
  if (place === n - 1 && k > 0) return { behind: 2.6 * (n - 1) * f, up: sin(f * PI) * 1.6 };
  return { behind: 2.6 * (place + (k > 0 ? 1 - f : 0)), up: 0 };
}

const DECK = 2.2; // metres cut in one lane
const MOW = 1.7; // m/s
/** The mower after t seconds, lane by lane over long by wide metres */
export function mower(t, long, wide, out) {
  const lanes = floor(wide / DECK);
  const once = long / MOW + 6;
  const k = floor(t / once) % lanes;
  const f = Math.min(1, (t % once) * MOW / long);
  const way = k % 2 ? -1 : 1;
  const turn = Math.max(0, (t % once - long / MOW) / 6);
  out.u = way * long * (f - .5);
  out.v = (k + .5) * DECK - lanes * DECK / 2 + turn * DECK;
  out.dir = (way > 0 ? 0 : PI) + way * turn * PI;
  return out;
}
