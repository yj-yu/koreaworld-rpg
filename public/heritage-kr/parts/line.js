// Lines cut or pecked into stone: ribbons that lie a finger's breadth in front of a surface, rings, filled shapes and rows of strokes that
// look like worn letters from a few steps away. Drawn in the x, y plane of a pen and seen from +z.
import { hash } from '../../nature/kit.js';
const { PI, cos, sin, hypot } = Math;

/** Ribbon of width w along [[x, y], ...]. z: a number or (x, y) => depth of the surface under it. */
export function ribbon(P, points, w, col, { z = .01, closed = false } = {}) {
  const n = points.length, deep = typeof z === 'function' ? z : () => z;
  const side = points.map((p, i) => {
    const a = points[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, u = -dy / l * w / 2, v = dx / l * w / 2;
    const at = (x, y) => [x, y, deep(x, y)];
    return [at(p[0] - u, p[1] - v), at(p[0] + u, p[1] + v)];
  });
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    P.quad(side[i][0], side[j][0], side[j][1], side[i][1], col);
  }
  return P;
}

export const circle = (x, y, r, n = 12, squash = 1) => Array.from({ length: n }, (_, i) => [x + sin(-i / n * 2 * PI) * r, y + cos(i / n * 2 * PI) * r * squash]);

/** Part of an oval from angle a to b (0 is up, clockwise). */
export const arc = (x, y, rx, ry, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + sin(t) * rx, y + cos(t) * ry]; });

export function rings(P, x, y, r, count, w, col, z) {
  for (let i = 0; i < count; i++) ribbon(P, circle(x, y, r * (i + 1) / count, 8 + 3 * i), w, col, { closed: true, z });
  return P;
}

/** Filled shape, counter clockwise from the front, that can be seen whole from its first point. */
export function patch(P, outline, col, z = .01) {
  const q = outline.map(([x, y]) => [x, y, z]);
  for (let i = 1; i < q.length - 1; i++) P.tri(q[0], q[i], q[i + 1], col);
  return P;
}

/** Columns of worn letters read from the right, as strokes: x is the middle, y the top. */
export function script(P, x, y, columns, rows, size, col, seed, z = .012) {
  for (let c = 0; c < columns; c++) for (let r = 0; r < rows; r++) {
    const u = x + ((columns - 1) / 2 - c) * size * 1.35, v = y - (r + .5) * size * 1.12, s = size * .4, w = size * .13;
    const at = i => hash(seed + c * 53, r, i);
    if (at(0) < .06) continue; // worn away
    const h = v + s * (at(1) * .8 - .1), g = u + s * (at(2) - .5);
    ribbon(P, [[u - s, h], [u + s, h + s * .08]], w, col, { z });
    ribbon(P, [[g, v - s], [g, v + s]], w, col, { z: z + .001 });
    if (at(3) < .7) ribbon(P, [[u - s * .8, v - s * .75], [u + s * .8, v - s * .7]], w, col, { z });
    if (at(4) < .5) ribbon(P, [[g, v], [u + s * .9, v - s * .9]], w, col, { z: z + .002 });
  }
  return P;
}
