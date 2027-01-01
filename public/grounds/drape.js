// Surfaces and painted lines that follow the ground, for everything in public/grounds. All places are in the frame of a site (countryside/hill/frame.js):
// u runs to the right, v to the front, in metres from its middle.
import { sheet } from '../countryside/hill/frame.js';

export const LIFT = .07;  // metres a surface lies above the ground of the game
export const PAINT = .025; // and paint above its surface
const LOOSE = .035;       // metres the ground may come nearer to a surface between two of its points
const STEPS = [16, 10, 7, 5, 3.5];
const TURN = Math.PI * 2;

const cuts = (length, step) => Math.max(1, Math.ceil(length / step - 1e-6));

/** The widest spacing of points at which a flat piece between them stays with the ground: few triangles on a level field, more on a rough one */
export function spacing(ground, { u = 0, v = 0, long, wide }) {
  for (const step of STEPS) {
    const [n, m] = [cuts(long, step), cuts(wide, step)];
    const at = (i, j) => ground(u + (i / n - .5) * long, v + (j / m - .5) * wide);
    let good = true;
    for (let i = 0; good && i < n; i++) {
      for (let j = 0; good && j < m; j++) {
        const middle = (at(i, j) + at(i + 1, j) + at(i, j + 1) + at(i + 1, j + 1)) / 4;
        good = Math.abs(at(i + .5, j + .5) - middle) < LOOSE;
      }
    }
    if (good) return step;
  }
  return STEPS.at(-1);
}

/** A rectangle of ground. colour: a colour or (row, column) => colour. Answers the spacing it was laid with */
export function rectangle(S, f, { u = 0, v = 0, long, wide, lift = LIFT }, colour, step = spacing(f.ground, { u, v, long, wide })) {
  const [n, m] = [cuts(long, step), cuts(wide, step)];
  const rows = Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => {
    const [a, b] = [u + (i / n - .5) * long, v + (j / m - .5) * wide];
    return [a, f.ground(a, b) + lift, b];
  }));
  f.zero(S).mark(1);
  sheet(S, rows, colour);
  S.mark();
  return step;
}

/** A painted line of the given width along points [[u, v] ...], corners mitred. step: at most this far from point to point, as wide as its surface was laid */
export function line(S, f, points, width, colour, { step = 5, lift = LIFT + PAINT, closed = false } = {}) {
  const P = [];
  const all = closed ? [...points, points[0]] : points;
  for (let i = 0; i + 1 < all.length; i++) {
    const [a, b] = [all[i], all[i + 1]];
    const n = cuts(Math.hypot(b[0] - a[0], b[1] - a[1]), step);
    for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  if (!closed) P.push(all.at(-1));
  const way = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const last = P.length - 1;
  const cross = P.map((p, i) => {
    const before = i || closed ? way(P[(i || P.length) - 1], p) : null;
    const after = i < last || closed ? way(p, P[(i + 1) % P.length]) : null;
    const [d, e] = [before || after, after || before];
    const [mx, mz] = [d[0] + e[0], d[1] + e[1]];
    const m = Math.hypot(mx, mz) || 1;
    const half = width / 2 / Math.max(.5, m / 2);
    return [-1, 1].map(s => {
      const [u, v] = [p[0] - mz / m * half * s, p[1] + mx / m * half * s];
      return [u, f.ground(u, v) + lift, v];
    });
  });
  if (closed) cross.push(cross[0]);
  f.zero(S).mark(1);
  sheet(S, cross, colour);
  S.mark();
}

/** Points of an arc from angle a to b (0 along u, a quarter turn along v), sides for a whole turn */
export function arc(u, v, r, a = 0, b = TURN, sides = 24) {
  const n = Math.max(2, Math.ceil(Math.abs(b - a) / TURN * sides));
  const whole = Math.abs(Math.abs(b - a) - TURN) < 1e-9;
  return Array.from({ length: whole ? n : n + 1 }, (_, i) => {
    const t = a + (b - a) * i / n;
    return [u + r * Math.cos(t), v + r * Math.sin(t)];
  });
}
