// Any outline laid on the ground: cut into triangles, those along a grid, so that the surface follows the ground of the game. Points are [u, v] of a frame.
import earcut from '../../app-ext/earcut.js';
import { sheet } from '../../countryside/hill/frame.js';
import { spacing } from '../drape.js';

/** The part of a convex shape on one side of a line of the grid */
function half(P, axis, at, side) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const [a, b] = [P[i], P[(i + 1) % P.length]];
    const [p, q] = [(a[axis] - at) * side, (b[axis] - at) * side];
    if (p >= 0) out.push(a);
    if (p * q < 0) {
      // from the same end whichever triangle asks, so that neighbours share the point
      const [c, d] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a];
      const t = (at - c[axis]) / (d[axis] - c[axis]);
      const m = [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t];
      m[axis] = at;
      out.push(m);
    }
  }
  return out;
}

function* strips(P, axis, step) {
  const all = P.map(p => p[axis]);
  const last = Math.max(...all);
  for (let i = Math.floor(Math.min(...all) / step); i * step < last; i++) {
    const part = half(half(P, axis, i * step, 1), axis, (i + 1) * step, -1);
    if (part.length > 2) yield part;
  }
}

const twice = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Triangles of an outline, none reaching over a line of the grid */
export function cut(P, step) {
  const index = earcut(P.flat());
  const out = [];
  for (let i = 0; i < index.length; i += 3) {
    for (const strip of strips([0, 1, 2].map(k => P[index[i + k]]), 0, step)) {
      for (const cell of strips(strip, 1, step)) {
        for (let k = 2; k < cell.length; k++) if (Math.abs(twice(cell[0], cell[k - 1], cell[k])) > 1e-4) out.push([cell[0], cell[k - 1], cell[k]]);
      }
    }
  }
  return out;
}

/** Lays an outline lift metres above the ground with at most `most` triangles. Answers the spacing of its points */
export function lay(S, f, P, lift, colour, most) {
  const [us, vs] = [0, 1].map(k => P.map(p => p[k]));
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  let step = spacing(f.ground, { u: (u0 + u1) / 2, v: (v0 + v1) / 2, long: u1 - u0, wide: v1 - v0 });
  let tris = cut(P, step);
  while (tris.length > most && step < 40) tris = cut(P, step *= 1.4);
  const up = ([u, v]) => {
    const n = [f.ground(u - 1, v) - f.ground(u + 1, v), 2, f.ground(u, v - 1) - f.ground(u, v + 1)];
    const l = Math.hypot(...n);
    return n.map(q => q / l);
  };
  f.zero(S).mark(1);
  for (const t of tris) {
    const T = twice(...t) > 0 ? [t[0], t[2], t[1]] : t; // seen from above
    S.tri(...T.map(([u, v]) => [u, f.ground(u, v) + lift, v]), colour, T.map(up));
  }
  S.mark();
  return step;
}

/** The outline moved d metres outwards */
export function grow(P, d) {
  return P.map((p, i) => {
    const [a, b] = [P[(i || P.length) - 1], P[(i + 1) % P.length]];
    const [e, g] = [[p, a], [b, p]].map(([q, o]) => {
      const l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
      return [(q[1] - o[1]) / l, (o[0] - q[0]) / l];
    });
    const [x, z] = [e[0] + g[0], e[1] + g[1]];
    const m = Math.hypot(x, z) || 1;
    const far = d / Math.max(.6, m / 2);
    return [p[0] + x / m * far, p[1] + z / m * far];
  });
}

/** The outline with its corners rounded: the map draws greens and bunkers with few points, on the ground none has a corner. It stays within the outline */
export function soften(P, points = 20) {
  let out = P;
  while (out.length < points) {
    out = out.flatMap((a, i) => {
      const b = out[(i + 1) % out.length];
      return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]];
    });
  }
  return out;
}

/** Points on an outline at most step metres apart */
export const dense = (P, step) => P.flatMap((a, i) => {
  const b = P[(i + 1) % P.length];
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
});

/** A band round an outline: rings [[metres outwards, height(u, v)] ...] */
export function band(S, f, P, rings, colour) {
  f.zero(S).mark(1);
  sheet(S, rings.map(([d, height]) => (d ? grow(P, d) : P).map(([u, v]) => [u, height(u, v), v])), colour, { closed: true });
  S.mark();
}
