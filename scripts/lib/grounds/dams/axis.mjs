// The crest line of a mapped dam. The map has either that line itself or the outline of the whole body, from the shore of the lake to the foot in the valley.
import { rights } from '../../../../public/grounds/dams/line.js';
import { fromSegment, lengthOf, smallestRect } from '../shapes.mjs';

export const STEP = 12; // metres between two stations

/** Points on a line, n + 1 of them, evenly spaced */
export function resample(P, n) {
  const at = [0];
  for (let i = 1; i < P.length; i++) at.push(at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  let i = 0;
  return Array.from({ length: n + 1 }, (_, k) => {
    const s = at.at(-1) * k / n;
    while (i < P.length - 2 && at[i + 1] < s) i++;
    const t = (s - at[i]) / (at[i + 1] - at[i] || 1);
    return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t];
  });
}

const MOST_TURN = .4; // radians from one interval to the next: a sharper bend would fold the inner edge of the crest

const sharpest = P => Math.max(0, ...P.slice(1, -1).map((p, i) => {
  const [a, b] = [Math.atan2(p[1] - P[i][1], p[0] - P[i][0]), Math.atan2(P[i + 2][1] - p[1], P[i + 2][0] - p[0])];
  return Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
}));

/** Every station but the ends moves halfway to the middle of its neighbours, again until no bend is too sharp: the corners of a map line go, a real curve stays */
export function smooth(P) {
  let out = P;
  for (let k = 0; k < 40 && (k < 2 || sharpest(out) > MOST_TURN); k++) {
    out = out.map((p, i) => (i && i < out.length - 1 ? [0, 1].map(e => p[e] / 2 + (out[i - 1][e] + out[i + 1][e]) / 4) : p));
  }
  return out;
}

const stationsOf = length => Math.max(2, Math.round(length / STEP));

/** The two long sides of an outline, each from one end of the dam to the other */
function sides(ring) {
  const box = smallestRect(ring);
  const [c, s] = [Math.cos(box.yaw), Math.sin(box.yaw)];
  const closed = [...ring, ring[0]];
  const dense = resample(closed, Math.max(24, Math.ceil(lengthOf(closed) / 1.5))).slice(0, -1);
  const along = dense.map(([x, z]) => (x - box.x) * c - (z - box.z) * s);
  const n = dense.length;
  /** The middle of the stretch of the outline that lies at one end */
  const end = sign => {
    const last = Math.max(...along.map(u => u * sign));
    const there = along.map(u => u * sign > last - Math.min(3, box.long * .04));
    const first = there.findIndex((v, i) => v && !there[(i || n) - 1]);
    if (first < 0) return 0;
    let count = 1;
    while (there[(first + count) % n] && count < n) count++;
    return (first + (count >> 1)) % n;
  };
  const [a, b] = [end(-1), end(1)];
  const run = (from, to) => {
    const out = [];
    for (let i = from; ; i = (i + 1) % n) {
      out.push(dense[i]);
      if (i === to) return out;
    }
  };
  return a === b ? null : [run(a, b), run(b, a).reverse()];
}

/**
 * Stations of a mapped dam from one end to the other: { mid: [[x, z] ...], half: metres from there to the outline at each of them, 0 for a line }, or null
 */
export function middleLine(points, area) {
  if (!area) {
    if (lengthOf(points) < 6) return null;
    const mid = smooth(resample(points, stationsOf(lengthOf(points))));
    return { mid, half: mid.map(() => 0) };
  }
  const pair = sides(points);
  if (!pair) return null;
  const n = stationsOf(Math.max(...pair.map(lengthOf)) * .96);
  const [A, B] = pair.map(side => resample(side, n));
  const mid = smooth(A.map((a, i) => [(a[0] + B[i][0]) / 2, (a[1] + B[i][1]) / 2]));
  // across the line, not from one side's station to the other's: those of a leaning outline are not opposite each other
  const closed = side => side.slice(1).map((p, i) => [side[i], p]);
  const [near, far] = pair.map(closed);
  const half = mid.map(([x, z]) => [near, far].map(list => Math.min(...list.map(([p, q]) => fromSegment(x, z, p, q)))).reduce((s, d) => s + d / 2, 0));
  return { mid, half };
}

/** A line moved sideways, off[i] metres to the right at station i */
export const shifted = (P, off) => {
  const R = rights(P);
  return P.map(([x, z], i) => [x + R[i][0] * off[i], z + R[i][1] * off[i]]);
};
