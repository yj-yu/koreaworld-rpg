// Collects the triangles of one stretch of cave. A corner carries its place, normal, colour, the lamp light that falls on it (worked out here, once) and what
// it is made of, so that rock, water and lamps are one mesh with one material (mesh.js).
const { hypot, max, min, sin, cos, PI } = Math;
export const KIND = { rock: 0, wet: 1, metal: 2, water: 3, fall: 4, glow: 5 };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** Small steady noise: value noise of three coordinates, -1 to 1 */
const at = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 2147483648 - 1; };
export const dice = (i, j = 0, k = 0) => at(i | 0, j | 0, k | 0) * .5 + .5;
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(at(i, j, k), at(i + 1, j, k), u), l(at(i, j + 1, k), at(i + 1, j + 1, k), u), v), l(l(at(i, j, k + 1), at(i + 1, j, k + 1), u), l(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), u), v), w);
}

/** lightAt(p, n) -> [r, g, b], 1 is a wall right beside a lamp */
export function createBuilder(lightAt) {
  const P = [], N = [], C = [], L = [], I = [];
  let kind = 0, glow = null;
  const B = {
    get triangles() { return I.length / 3; },
    /** what the next corners are made of; lamp: a light of their own */
    as(k, lamp = null) { kind = k; glow = lamp; return B; },
    corner(p, n, c) {
      const l = glow || lightAt(p, n);
      P.push(p[0], p[1], p[2]); N.push(n[0] * 127, n[1] * 127, n[2] * 127, 0);
      C.push(c[0] * 255, c[1] * 255, c[2] * 255, 255);
      for (const v of l) L.push(255 * Math.sqrt(min(1, max(0, v) / 4)));
      L.push(kind * 32);
      return P.length / 3 - 1;
    },
    tri(a, b, c) { I.push(a, b, c); return B; },
    /** four corners, counter clockwise seen from outside */
    face(a, b, c, d, col) {
      const n = unit(cross(sub(b, a), sub(d, a))), q = [a, b, c, d].map(p => B.corner(p, n, col));
      return B.tri(q[0], q[1], q[2]).tri(q[0], q[2], q[3]);
    },
    /** rows of points as one smooth skin, seen from the side on which (along the rows) x (from row to row) points */
    skin(rows, colour, ring = false) {
      const m = rows[0].length, ids = rows.map((row, i) => row.map((p, j) => {
        const l = row[j ? j - 1 : ring ? m - 2 : 0], r = row[j < m - 1 ? j + 1 : ring ? 1 : m - 1];
        const lo = rows[max(0, i - 1)][j], hi = rows[min(rows.length - 1, i + 1)][j], n = unit(cross(sub(r, l), sub(hi, lo)));
        return B.corner(p, n, colour(i, j, p, n));
      }));
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < m; j++) B.tri(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1]).tri(ids[i][j], ids[i + 1][j + 1], ids[i + 1][j]);
      return B;
    },
    /** a round body along rings [y, radius] over (x, z): stalagmites upwards, stalactites downwards; rough 0..1, folds: flutes round it */
    turned(x, z, rings, sides, colour, { rough = 0, lean = [0, 0], seed = 0, flat = 1, folds = 0 } = {}) {
      const y0 = rings[0][0], down = rings.at(-1)[0] < y0, span = Math.abs(rings.at(-1)[0] - y0) || 1;
      const rows = rings.map(([y, r]) => Array.from({ length: sides + 1 }, (_, j) => {
        const a = (down ? -1 : 1) * j % sides / sides * 2 * PI, k = r * (1 + rough * noise(cos(a) * 1.7 + seed, y * 2.1, sin(a) * 1.7 + seed) - (folds ? .16 * Math.abs(sin(a * folds / 2 + sin(y * 1.3 + seed))) : 0)), t = Math.abs(y - y0) / span;
        return [x - cos(a) * k + lean[0] * t, y, z + sin(a) * k * flat + lean[1] * t];
      }));
      return B.skin(rows, colour, true);
    },
    /** box with its foot at y, turned by yaw: along is the size in the direction of yaw */
    box(x, y, z, wide, high, along, yaw, col) {
      const s = sin(yaw), c = cos(yaw), p = (u, h, v) => [x + c * u + s * v, y + h, z - s * u + c * v], a = wide / 2, b = along / 2;
      B.face(p(-a, 0, b), p(a, 0, b), p(a, high, b), p(-a, high, b), col).face(p(a, 0, -b), p(-a, 0, -b), p(-a, high, -b), p(a, high, -b), col);
      B.face(p(a, 0, b), p(a, 0, -b), p(a, high, -b), p(a, high, b), col).face(p(-a, 0, -b), p(-a, 0, b), p(-a, high, b), p(-a, high, -b), col);
      return B.face(p(-a, high, b), p(a, high, b), p(a, high, -b), p(-a, high, -b), col).face(p(-a, 0, -b), p(a, 0, -b), p(a, 0, b), p(-a, 0, b), col);
    },
    /** a bar of four sides from a to b */
    bar(a, b, r, col) {
      const d = unit(sub(b, a)), u = unit(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = cross(u, d);
      const ring = p => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => p.map((q, i) => q + (u[i] * s + v[i] * t) * r)), A = ring(a), E = ring(b);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.face(A[i], A[j], E[j], E[i], col); }
      return B;
    },
    done: () => ({ p: new Float32Array(P), n: new Int8Array(N), c: new Uint8Array(C), l: new Uint8Array(L), i: new Uint32Array(I) }),
  };
  return B;
}
