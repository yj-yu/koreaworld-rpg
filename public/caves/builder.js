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
  // Fixed pages avoid copying earlier vertices while building a long hall.
  // Only the exact-sized arrays stay with the mesh.
  const pages = [], indices = [];
  const size = 2048, block = size * 3;
  let count = 0, used = 0, P, N, C, L, I;
  function done() {
    const p = new Float32Array(count * 3), n = new Int8Array(count * 4);
    const c = new Uint8Array(count * 4), l = new Uint8Array(count * 4);
    // WebGL2 reserves 0xffff for primitive restart.
    const i = count <= 65535 ? new Uint16Array(used) : new Uint32Array(used);
    for (let k = 0; k < pages.length; k++) {
      const page = pages[k], start = k * size, len = min(size, count - start);
      p.set(page.p.subarray(0, len * 3), start * 3);
      n.set(page.n.subarray(0, len * 4), start * 4);
      c.set(page.c.subarray(0, len * 4), start * 4);
      l.set(page.l.subarray(0, len * 4), start * 4);
    }
    for (let k = 0; k < indices.length; k++) i.set(indices[k].subarray(0, used - k * block), k * block);
    return { p, n, c, l, i };
  }
  let kind = 0, glow = null;
  const B = {
    get triangles() { return used / 3; },
    /** what the next corners are made of; lamp: a light of their own */
    as(k, lamp = null) { kind = k; glow = lamp; return B; },
    corner(p, n, c) {
      const l = glow || lightAt(p, n);
      const j = count % size, a = j * 3, b = j * 4;
      if (!j) {
        P = new Float32Array(size * 3); N = new Int8Array(size * 4);
        C = new Uint8Array(size * 4); L = new Uint8Array(size * 4);
        pages.push({ p: P, n: N, c: C, l: L });
      }
      for (let k = 0; k < 3; k++) {
        P[a + k] = p[k]; N[b + k] = n[k] * 127; C[b + k] = c[k] * 255;
        L[b + k] = 255 * Math.sqrt(min(1, max(0, l[k]) / 4));
      }
      C[b + 3] = 255; L[b + 3] = kind * 32;
      return count++;
    },
    tri(a, b, c) {
      const j = used % block;
      if (!j) indices.push(I = new Uint32Array(block));
      I[j] = a; I[j + 1] = b; I[j + 2] = c;
      used += 3;
      return B;
    },
    /** four corners, counter clockwise seen from outside */
    face(a, b, c, d, col) {
      const n = unit(cross(sub(b, a), sub(d, a))), q = count;
      B.corner(a, n, col); B.corner(b, n, col); B.corner(c, n, col); B.corner(d, n, col);
      return B.tri(q, q + 1, q + 2).tri(q, q + 2, q + 3);
    },
    /** rows of points as one smooth skin, seen from the side on which (along the rows) x (from row to row) points */
    skin(rows, colour, ring = false) {
      const m = rows[0].length, base = count;
      for (let i = 0; i < rows.length; i++) for (let j = 0; j < m; j++) {
        const row = rows[i], p = row[j];
        const l = row[j ? j - 1 : ring ? m - 2 : 0], r = row[j < m - 1 ? j + 1 : ring ? 1 : m - 1];
        const lo = rows[max(0, i - 1)][j], hi = rows[min(rows.length - 1, i + 1)][j], n = unit(cross(sub(r, l), sub(hi, lo)));
        B.corner(p, n, colour(i, j, p, n));
      }
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < m; j++) {
        const q = base + i * m + j;
        B.tri(q, q + 1, q + m + 1).tri(q, q + m + 1, q + m);
      }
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
    done,
  };
  return B;
}
