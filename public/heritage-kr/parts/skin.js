// Skins for carved and natural stone: a closed surface stretched over rings of points, tubes along a line and rough balls.
// Everything is drawn through a pen, which is a sculpt() (or another pen) with a pose of its own: figures are modelled one unit tall and
// a pen makes them large, presses them flat into a rock face or leans them back with it.
import { hash, tint } from '../../nature/kit.js';
const { PI, cos, sin, abs, hypot, sign } = Math;

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/**
 * A pen that draws into S at x, y, z, turned by yaw, k times as large. flat presses the depth together (relief), lean moves a point back by that
 * share of its height, mirror swaps left and right, cut leaves out what lies wholly behind the plane z = 0.
 */
export function pen(S, { x = 0, y = 0, z = 0, k = 1, flat = 1, lean = 0, yaw = 0, mirror = false, cut = false } = {}) {
  const c = cos(yaw), s = sin(yaw), m = mirror ? -1 : 1;
  const place = p => {
    const u = p[0] * k * m, h = p[1] * k, v = p[2] * k * flat - lean * h;
    return [x + c * u + s * v, y + h, z - s * u + c * v];
  };
  const turn = n => {
    const u = n[0] * m, v = n[2] / flat, r = unit([u, n[1] + lean * v, v]);
    return [c * r[0] + s * r[2], r[1], c * r[2] - s * r[0]];
  };
  const P = {
    tri(a, b, d, col, n = null) {
      if (cut && a[2] <= 0 && b[2] <= 0 && d[2] <= 0) return P;
      const [i, j] = mirror ? [d, b] : [b, d], q = n && (mirror ? [n[0], n[2], n[1]] : n);
      S.tri(place(a), place(i), place(j), col, q && q.map(turn));
      return P;
    },
    quad(a, b, d, e, col, n = null) {
      P.tri(a, b, d, col, n && [n[0], n[1], n[2]]);
      return P.tri(a, d, e, col, n && [n[0], n[2], n[3]]);
    },
  };
  return P;
}

/** Oval ring at height y, counter clockwise seen from above, starting at the front. pow over 2 squares it. */
export function oval(y, rx, rz, n, { cx = 0, cz = 0, pow = 2, twist = 0 } = {}) {
  const bend = v => sign(v) * abs(v) ** (2 / pow);
  return Array.from({ length: n }, (_, i) => {
    const a = i / n * 2 * PI + twist;
    return [cx + bend(sin(a)) * rx, y, cz + bend(cos(a)) * rz];
  });
}

/** Colours of weathered stone for skin(): each facet a little different, lichen towards the top, damp at the foot. */
export const weathered = (base, seed, rows = 8, spread = .15) => (k, i) => {
  const foot = k === 0 ? .9 : 1, crown = k >= rows - 2 ? .93 : 1;
  return tint(base, foot * crown * (1 - spread / 2 + spread * hash(seed, k * 37 + i, 8)));
};

/**
 * Surface over rings of equally many points, each counter clockwise seen from the side the rings go towards.
 * col: one colour or (ring, corner) => colour. smooth: round shading. ends: 'both', 'top', 'foot' or 'none' closes the first and last ring.
 */
export function skin(P, rings, col, { smooth = false, ends = 'both' } = {}) {
  const n = rings[0].length, last = rings.length - 1, paint = typeof col === 'function' ? col : () => col;
  const normal = (k, i) => {
    const along = sub(rings[k][(i + 1) % n], rings[k][(i + n - 1) % n]);
    const up = sub(rings[Math.min(last, k + 1)][i], rings[Math.max(0, k - 1)][i]);
    return unit(cross(along, up));
  };
  for (let k = 0; k < last; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, shade = smooth ? [normal(k, i), normal(k, j), normal(k + 1, j), normal(k + 1, i)] : null;
    P.quad(rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i], paint(k, i), shade);
  }
  if (ends === 'both' || ends === 'top') lid(P, rings[last], paint(last, 0), false);
  if (ends === 'both' || ends === 'foot') lid(P, rings[0], paint(0, 0), true);
  return P;
}

function lid(P, ring, col, under) {
  for (let i = 1; i < ring.length - 1; i++) under ? P.tri(ring[0], ring[i + 1], ring[i], col) : P.tri(ring[0], ring[i], ring[i + 1], col);
}

/** Tube along points; radii: one number or [across, deep] for each point. */
export function limb(P, points, radii, sides, col, { smooth = true, ends = 'both' } = {}) {
  const rings = points.map((p, k) => {
    const d = unit(sub(points[Math.min(points.length - 1, k + 1)], points[Math.max(0, k - 1)]));
    const u = unit(cross(d, abs(d[1]) > .8 ? [0, 0, 1] : [0, 1, 0])), v = cross(d, u), [a, b] = [radii[k]].flat(), deep = b ?? a;
    return Array.from({ length: sides }, (_, i) => {
      const t = i / sides * 2 * PI, e = cos(t) * a, f = sin(t) * deep;
      return [p[0] + u[0] * e + v[0] * f, p[1] + u[1] * e + v[1] * f, p[2] + u[2] * e + v[2] * f];
    });
  });
  return skin(P, rings, col, { smooth, ends });
}

/** Smooth egg round c with half sizes r. */
export function ball(P, c, r, sides, rows, col) {
  const rings = Array.from({ length: rows + 1 }, (_, k) => {
    const t = (.06 + .88 * k / rows) * PI;
    return oval(c[1] - cos(t) * r[1], sin(t) * r[0], sin(t) * r[2], sides, { cx: c[0], cz: c[2] });
  });
  return skin(P, rings, col, { smooth: true });
}

/** Height field of a stack of rings [y, rx, rz, cz]: how far its front stands out at x, y. For features that lie on a head or a robe. */
export const frontOf = stack => (x, y) => {
  let k = 0;
  while (k < stack.length - 2 && y > stack[k + 1][0]) k++;
  const [y0, a0, b0, c0 = 0] = stack[k], [y1, a1, b1, c1 = 0] = stack[k + 1], t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1)));
  const rx = a0 + (a1 - a0) * t, rz = b0 + (b1 - b0) * t, q = Math.min(.98, abs(x / rx));
  return c0 + (c1 - c0) * t + rz * Math.sqrt(1 - q * q);
};
