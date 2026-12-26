// Shapes shared by the industrial plants: the sculpting kit of public/nature/kit.js with round tanks, domes, lattice girders, stairs and moving parts.
//   Level 0 is the outline seen from kilometres away, 1 the machine across the yard, 2 the one the player stands next to.
import { sculpt } from '../nature/kit.js';
const { sin, cos, PI, hypot, max, round } = Math;
export const C = {
  conc: [0.7, 0.69, 0.66],
  old: [0.58, 0.57, 0.54],
  white: [0.9, 0.9, 0.88],
  pale: [0.8, 0.82, 0.83],
  grey: [0.6, 0.62, 0.64],
  dark: [0.3, 0.32, 0.34],
  black: [0.12, 0.12, 0.13],
  steel: [0.52, 0.55, 0.57],
  red: [0.76, 0.16, 0.12],
  orange: [0.86, 0.42, 0.12],
  yellow: [0.92, 0.72, 0.14],
  blue: [0.22, 0.4, 0.62],
  sky: [0.58, 0.7, 0.79],
  green: [0.3, 0.47, 0.38],
  rust: [0.46, 0.28, 0.2],
  brown: [0.38, 0.27, 0.21],
  coal: [0.1, 0.1, 0.11],
  ore: [0.4, 0.2, 0.14],
  primer: [0.55, 0.3, 0.24],
  keel: [0.52, 0.16, 0.13],
  pipe: [0.74, 0.76, 0.77],
  lamp: [1, 0.86, 0.62],
  hot: [1, 0.48, 0.12],
  salt: [0.86, 0.85, 0.8],
};
/** sculpt() that also remembers which corners belong to a moving part: move(1), move(2) ... then move(0) for what stands still */
export function maker() {
  const S = sculpt(),
    runs = [];
  let from = 0,
    now = 0;
  S.move = m => {
    if (now) runs.push([from, S.tris * 3, now]);
    from = S.tris * 3;
    now = m;
    return S;
  };
  S.end = () => {
    S.move(0);
    const g = S.done();
    g.runs = runs;
    return g;
  };
  return S;
}
export const sides = (lod, a, b, c) => (lod > 1 ? c : lod ? b : a);
/** Upright round body on y0 with radius r0 at the foot and r1 at y1, closed on top */
export const drum = (S, x, z, r0, r1, y0, y1, n, col, cap = 1) => S.bar([x, y0, z], [x, y1, z], r0, r1, n, col, cap);
/** Part of a ball or a flatter dome: radius r, rise h over y, rows rings of n sides. low: how far it reaches under y as a share of h (1: whole ball) */
export function dome(S, x, y, z, r, h, n, rows, col, low = 0) {
  const at = (i, j) => {
    const t = PI / 2 - ((PI / 2 + (low * PI) / 2) * i) / rows,
      a = (j / n) * 2 * PI,
      m = [cos(t) * sin(a), sin(t), cos(t) * cos(a)];
    return [[x + m[0] * r, y + m[1] * h, z + m[2] * r], m];
  };
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < n; j++) {
      const a = at(i, j),
        b = at(i + 1, j),
        d = at(i + 1, j + 1),
        e = at(i, j + 1);
      if (i) S.quad(a[0], b[0], d[0], e[0], col, [a[1], b[1], d[1], e[1]]);
      else S.tri(a[0], b[0], d[0], col, [a[1], b[1], d[1]]);
    }
  return S;
}
/** Square bar between two points: 8 triangles, no ends */
export function beam(S, a, b, w, col) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = hypot(...d) || 1,
    flat = hypot(d[0], d[2]) / l,
    u = flat > 0.05 ? [d[2] / l / flat, 0, -d[0] / l / flat] : [1, 0, 0],
    v = [(u[1] * d[2]) / l - (u[2] * d[1]) / l, (u[2] * d[0]) / l - (u[0] * d[2]) / l, (u[0] * d[1]) / l - (u[1] * d[0]) / l],
    k = w / 2;
  const q = (p, s, t) => p.map((c, i) => c + (u[i] * s + v[i] * t) * k),
    R = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
  for (let i = 0; i < 4; i++) {
    const [s, t] = R[i],
      [m, n] = R[(i + 1) % 4];
    S.quad(q(a, m, n), q(a, s, t), q(b, s, t), q(b, m, n), col);
  }
  return S;
}
/** Lattice girder of w by h round the line a to b (level): far away a plain box, close by four chords with diagonals */
export function lattice(S, a, b, w, h, col, lod, bays = 8) {
  const d = [b[0] - a[0], b[2] - a[2]],
    l = hypot(...d) || 1,
    n = [((d[1] / l) * w) / 2, ((-d[0] / l) * w) / 2],
    P = (t, s, up) => [a[0] + d[0] * t + n[0] * s, a[1] + (b[1] - a[1]) * t + (up * h) / 2, a[2] + d[1] * t + n[1] * s];
  if (lod < 1) {
    const m = P(0.5, 0, -1);
    return S.box(m[0], m[1], m[2], w, h, l, col, { yaw: Math.atan2(d[0], d[1]), bottom: true });
  }
  const t = max(0.25, h * 0.07);
  for (const s of [-1, 1]) for (const up of [-1, 1]) beam(S, P(0, s, up), P(1, s, up), t, col);
  const m = lod > 1 ? bays : round(bays / 2);
  for (let i = 0; i < m; i++) for (const s of [-1, 1]) beam(S, P(i / m, s, i % 2 ? 1 : -1), P((i + 1) / m, s, i % 2 ? -1 : 1), t * 0.7, col);
  return S;
}
/** Open steel structure of w by l with floors every step metres: what stands round boilers, reactors and preheaters */
export function frame(S, x, z, w, l, y0, y1, step, col, lod, floor = C.steel) {
  const t = lod > 1 ? 0.5 : 0.8,
    n = max(1, round((y1 - y0) / step));
  for (const i of [-1, 1]) for (const j of [-1, 1]) S.box(x + (i * w) / 2, y0, z + (j * l) / 2, t, y1 - y0, t, col);
  for (let k = 1; k <= n; k++) {
    const y = y0 + ((y1 - y0) * k) / n;
    if (lod > 1) {
      for (const i of [-1, 1]) {
        beam(S, [x + (i * w) / 2, y, z - l / 2], [x + (i * w) / 2, y, z + l / 2], t, col);
        beam(S, [x - w / 2, y, z + (i * l) / 2], [x + w / 2, y, z + (i * l) / 2], t, col);
      }
    }
    S.box(x, y - 0.15, z, w, 0.25, l, floor, { bottom: true });
  }
  return S;
}
/** Rows of small lit lamps on the edges of a structure: they glow from dusk on */
export function lights(S, P, size = 0.5, col = C.lamp) {
  S.mark(0, 1);
  for (const p of P) S.box(p[0], p[1], p[2], size, size * 0.5, size, col, { bottom: true });
  return S.mark();
}
/** Conveyor gallery from a to b on trestles; ground: how far the feet go down under y 0 */
export function gallery(S, a, b, lod, col = C.sky, w = 4.5, foot = -2) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = hypot(d[0], d[2]) || 1,
    n = [((d[2] / l) * w) / 2, ((-d[0] / l) * w) / 2],
    h = 3.4,
    P = (t, s, up) => [a[0] + d[0] * t + n[0] * s, a[1] + d[1] * t + up * h, a[2] + d[2] * t + n[1] * s];
  S.quad(P(0, 1, 1), P(1, 1, 1), P(1, -1, 1), P(0, -1, 1), C.grey);
  S.quad(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1), col);
  S.quad(P(1, -1, 0), P(0, -1, 0), P(0, -1, 1), P(1, -1, 1), col);
  S.quad(P(0, -1, 0), P(1, -1, 0), P(1, 1, 0), P(0, 1, 0), C.dark);
  if (lod > 1) {
    S.mark(0, 0.9);
    for (const s of [-1, 1])
      for (let i = 0; i < l / 12; i++) {
        const t0 = ((i + 0.3) * 12) / l,
          t1 = t0 + 3 / l;
        if (t1 < 1) {
          const q = (t, up) => {
            const p = P(t, s, up);
            p[0] += n[0] * s * 0.02;
            p[2] += n[1] * s * 0.02;
            return p;
          };
          s > 0 ? S.quad(q(t0, 0.5), q(t1, 0.5), q(t1, 0.75), q(t0, 0.75), C.lamp) : S.quad(q(t1, 0.5), q(t0, 0.5), q(t0, 0.75), q(t1, 0.75), C.lamp);
        }
      }
    S.mark();
  }
  const m = max(1, round(l / (lod ? 32 : 70)));
  for (let i = 0; i < m; i++) {
    const t = (i + 0.5) / m,
      y = a[1] + d[1] * t;
    if (y < 4) continue;
    for (const s of lod ? [-1, 1] : [0]) {
      const p = P(t, s * 0.8, 0);
      S.box(p[0], foot, p[2], 0.7, y - foot, 0.7, C.steel);
    }
  }
  return S;
}
