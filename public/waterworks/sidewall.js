// The wall that keeps the shooting water of a spillway on its concrete: one side of a path [d, y, aside, share of width] from the sill to the foot.
import { PALE, face, pour } from './palette.js';

/** centre: middle of the spillway on the crest, half: half its width at the sill, e: side (-1 or 1), high: metres over the floor, deep: metres it goes down */
export function sideWall(S, axis, path, { centre, half, e, high, deep = 5, thick = 1, from = 0 }) {
  const at = ([d, , aside = 0, share = 1], out) => axis.local(centre + aside + e * (half * share + out), d);
  S.at(0, 0, 0);
  for (let i = from; i + 1 < path.length; i++) {
    const [p, q] = [path[i], path[i + 1]];
    const [a, b, c, d] = [at(p, 0), at(q, 0), at(q, thick), at(p, thick)];
    const n = [d[0] - a[0], 0, d[1] - a[1]];
    const [y0, y1] = [p[1], q[1]];
    face(S, [[a[0], y0, a[1]], [b[0], y1, b[1]], [b[0], y1 + high, b[1]], [a[0], y0 + high, a[1]]], [-n[0], 0, -n[2]], pour(i, 6));
    face(S, [[d[0], y0 - deep, d[1]], [c[0], y1 - deep, c[1]], [c[0], y1 + high, c[1]], [d[0], y0 + high, d[1]]], n, pour(i, 7));
    face(S, [[a[0], y0 + high, a[1]], [b[0], y1 + high, b[1]], [c[0], y1 + high, c[1]], [d[0], y0 + high, d[1]]], [0, 1, 0], PALE);
  }
}
