// The terraces of a field of graves: level treads behind low walls that run along the contour of the slope.
//   A field is a circle of FIELD metres. In its frame u runs along the slope to the right and v down it, both from the middle; ground(u, v) is the height there.
//   ESTIMATED: a tread is 4.6 m deep, as much as a grave with its stone and a path before it needs.
import { FIELD } from './format.js';

export const DEPTH = 4.6;
export const ROWS = 4;
export const FLAT = .035;  // metres per metre: on less the rows lie on the ground itself
export const STEEP = .4;   // on more there are no graves
export const LIFT = .06;
const EDGE = FIELD - .8;
export const AT = [-10.5, -7, -3.5, 0, 3.5, 7, 10.5];
const MIDDLE = 3;          // number of u = 0 in AT
const HIGH = 2.1;          // metres of the highest wall
const FINE = 13;           // steps of halving, to a millimetre or so

/** Where the ground has height y on the line at u, between v0 and v1 with the ground falling from one to the other; null if it does not */
function crossing(ground, u, y, v0, v1) {
  if (ground(u, v0) < y || ground(u, v1) > y) return null;
  let [lo, hi] = [v0, v1];
  for (let k = 0; k < FINE; k++) {
    const mid = (lo + hi) / 2;
    if (ground(u, mid) > y) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Contour lines: { y, v: [v at each of AT, null where the line has left the circle] } from the top down */
export function contourLines(ground) {
  return Array.from({ length: ROWS + 1 }, (_, k) => {
    const y = ground(0, (k - ROWS / 2) * DEPTH);
    return { y, v: AT.map(u => {
      const end = Math.sqrt(EDGE * EDGE - u * u);
      return crossing(ground, u, y, -end, end);
    }) };
  });
}

/** Rows on nearly level ground */
const straight = ground => Array.from({ length: ROWS }, (_, k) => {
  const up = (k - ROWS / 2) * DEPTH;
  const inside = AT.map(u => Math.hypot(u, Math.max(-up, up + DEPTH)) <= FIELD);
  return { from: inside.indexOf(true), to: inside.lastIndexOf(true), up: AT.map(() => up), low: AT.map(() => up + DEPTH), flat: true, wall: 0, height: (u, v) => ground(u, v) + LIFT };
});

/**
 * Treads from the top down: { from, to (numbers in AT), up: [v], low: [v], y, wall (height of the wall below), flat, height(u, v) }.
 * A tread reaches from the middle as far to both sides as its two contours stay in the circle, apart from each other and the ground between them below it
 */
export function treads(ground, rise) {
  if (rise > STEEP) return [];
  if (rise < FLAT) return straight(ground);
  const lines = contourLines(ground);
  const out = [];
  for (let k = 0; k < ROWS; k++) {
    const [a, b] = [lines[k], lines[k + 1]];
    const wall = a.y - b.y;
    const y = a.y + LIFT;
    const good = i => {
      if (a.v[i] === null || b.v[i] === null) return false;
      const deep = b.v[i] - a.v[i];
      if (deep < 2.4 || deep > 9) return false;
      return [.25, .5, .75].every(t => ground(AT[i], a.v[i] + deep * t) <= y - .02);
    };
    if (wall < .08 || wall > HIGH || !good(MIDDLE)) continue;
    let [from, to] = [MIDDLE, MIDDLE];
    while (from > 0 && good(from - 1)) from--;
    while (to + 1 < AT.length && good(to + 1)) to++;
    if (to - from < 2) continue;
    out.push({ k, from, to, up: a.v, low: b.v, y, wall, flat: false, height: () => y });
  }
  return out;
}

/** v of an edge of a tread at any u between its ends */
export function edgeAt(edge, u) {
  const i = Math.max(0, Math.min(AT.length - 2, Math.floor((u - AT[0]) / (AT[1] - AT[0]))));
  const t = (u - AT[i]) / (AT[i + 1] - AT[i]);
  if (edge[i] === null) return edge[i + 1];
  return edge[i + 1] === null ? edge[i] : edge[i] + (edge[i + 1] - edge[i]) * t;
}
