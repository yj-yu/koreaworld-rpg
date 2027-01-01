// Outlines of a golf course as the game keeps them: few corners, always the same way round
import { area, centroid, fromSegment, inside } from '../shapes.mjs';

function thin(P, loose) {
  let [far, most] = [0, loose];
  for (let i = 1; i < P.length - 1; i++) {
    const d = fromSegment(...P[i], P[0], P.at(-1));
    if (d > most) [far, most] = [i, d];
  }
  return far ? [...thin(P.slice(0, far + 1), loose).slice(0, -1), ...thin(P.slice(far), loose)] : [P[0], P.at(-1)];
}

/** A ring with at most `most` corners, area() above 0. loose: metres it may move, more if it has too many corners */
export function simple(P, loose, most) {
  const ring = area(P) < 0 ? [...P].reverse() : P;
  const far = ring.reduce((b, p, i) => (Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > Math.hypot(ring[b][0] - ring[0][0], ring[b][1] - ring[0][1]) ? i : b), 0);
  for (let e = loose; ; e *= 1.3) {
    const out = [...thin(ring.slice(0, far + 1), e).slice(0, -1), ...thin([...ring.slice(far), ring[0]], e).slice(0, -1)];
    if (out.length <= most) return out;
  }
}

export const edgeGap = (x, z, P) => P.reduce((d, p, i) => Math.min(d, fromSegment(x, z, P[(i || P.length) - 1], p)), Infinity);

/** Metres from a place to a shape, 0 inside it */
export const gapTo = (x, z, P) => (inside(x, z, P) ? 0 : edgeGap(x, z, P));

export const reach = (P, [x, z]) => Math.max(...P.map(p => Math.hypot(p[0] - x, p[1] - z)));

/** Places inside a ring every step metres of the world, its corners and its middle */
export function* over(P, step) {
  yield* P;
  if (inside(...centroid(P), P)) yield centroid(P);
  const [xs, zs] = [0, 1].map(k => P.map(p => p[k]));
  for (let x = Math.ceil(Math.min(...xs) / step) * step; x <= Math.max(...xs); x += step) {
    for (let z = Math.ceil(Math.min(...zs) / step) * step; z <= Math.max(...zs); z += step) if (inside(x, z, P)) yield [x, z];
  }
}
