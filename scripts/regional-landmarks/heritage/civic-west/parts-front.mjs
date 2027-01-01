// Shaped fronts of small offices: slabs cut to an outline, gables with a lattice light, pilasters, cornice drops, clocks, boards.
import { ShapeUtils, Vector2 } from 'three';
import { bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';

const { PI, cos, sin, max, round } = Math;

/** Polygon on a wall frame, counter clockwise seen from outside, holes as rings [[u, y], ...]. */
export function face(b, f, P, d, hex, { holes = [], bucket = 0 } = {}) {
  const rings = [P, ...holes].map(r => r.map(([u, y]) => new Vector2(u, y))), all = [P, ...holes].flat();
  for (const t of ShapeUtils.triangulateShape(rings[0], rings.slice(1))) {
    let [p, q, r] = t.map(i => all[i]);
    if ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) < 0) [q, r] = [r, q];
    b.pushTri(bucket, f(...p, d), f(...q, d), f(...r, d), hex);
  }
}

/** Slab with that outline from depth d0 to d1; back draws its rear face, edge colours the rim. */
export function slab(b, f, P, d0, d1, hex, { back = false, edge = shade(hex, .84), holes = [] } = {}) {
  face(b, f, P, d1, hex, { holes });
  P.forEach((p, i) => { const q = P[(i + 1) % P.length]; b.pushQuad(0, f(...p, d0), f(...q, d0), f(...q, d1), f(...p, d1), edge); });
  if (back) face(b, (u, y, d) => f(-u, y, d), P.map(([u, y]) => [-u, y]).reverse(), d0, shade(hex, .8));
}

/** Points of an arc in the wall plane, angles in turns of PI. */
export const arc = (u, y, r, a0, a1, n = 8, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = PI * (a0 + (a1 - a0) * i / n); return [u + r * cos(a), y + ry * sin(a)]; });

/** Row of corbels below a cornice: 'drop' hangs to a rounded tip, 'fin' is a plain upright, 'scale' a half disc. */
export function drops(b, f, u0, u1, y, { h = .4, w = .16, step = .5, out = .12, hex, kind = 'fin', d = 0 }) {
  const n = max(1, round((u1 - u0) / step)), s = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + .5) * s, c = jitter(b, hex, .03);
    if (kind === 'fin') bar(b, f, u - w / 2, u + w / 2, y - h, y, d, d + out, c);
    else slab(b, f, [...arc(u, y - h + w / 2, w / 2, 1, 2, kind === 'drop' ? 3 : 6), [u + w / 2, y], [u - w / 2, y]], d, d + out, c);
  }
}

/** Pilaster of cast blocks with drawn joints: a wider foot below y1, a cap above y2. */
export function blockPier(b, f, u, w, [y0, y1, y2, y3], hex, { row = .42, out = .3, cols = [.36, .68] } = {}) {
  bar(b, f, u - w / 2 - .06, u + w / 2 + .06, y0, y1 - .16, 0, out + .08, shade(hex, .9));
  bar(b, f, u - w / 2 - .1, u + w / 2 + .1, y1 - .16, y1, 0, out + .14, shade(hex, .8));
  const n = round((y2 - y1) / row), h = (y2 - y1) / n, edges = [0, ...cols, 1].map(t => u - w / 2 + w * t);
  bar(b, f, u - w / 2, u + w / 2, y1, y2, 0, out - .015, shade(hex, .6));
  for (let j = 0; j < n; j++) for (let i = 1; i < edges.length; i++) panel(b, f, edges[i - 1] + .012, edges[i] - .012, y1 + j * h + .012, y1 + (j + 1) * h - .012, out, jitter(b, hex, .09));
  bar(b, f, u - w / 2 - .03, u + w / 2 + .03, y2, y3, 0, out + .05, jitter(b, hex, .05));
}

/** Square wall clock with twelve marks, hands at ten past ten. */
export function clock(b, f, u, y, s, d) {
  bar(b, f, u - s / 2, u + s / 2, y - s / 2, y + s / 2, d, d + .22, 0x23262a);
  panel(b, f, u - s * .44, u + s * .44, y - s * .44, y + s * .44, d + .23, 0xeeeeea, 2);
  const mark = (a, r0, r1, w) => { const c = sin(a), e = cos(a), p = (r, k) => f(u + c * r * s + e * k * w, y + e * r * s - c * k * w, d + .245); b.pushQuad(0, p(r0, -1), p(r1, -1), p(r1, 1), p(r0, 1), 0x1b1d20); };
  for (let i = 0; i < 12; i++) mark(i * PI / 6, .33, .4, i % 3 ? .02 : .035);
  mark(-PI / 3 + .08, -.05, .2, .03); mark(PI / 3, -.05, .3, .022);
}

/** Upright office board with a frame and pale bars in place of its lettering. */
export function nameBoard(b, f, u, y0, y1, w, hex, { marks = 5, d = 0, ink = 0xe8e2d0 } = {}) {
  bar(b, f, u - w / 2, u + w / 2, y0, y1, d, d + .06, hex);
  const h = (y1 - y0) / (marks + .6);
  for (let i = 0; i < marks; i++) { const y = y0 + h * (i + .5); for (const [p, q] of [[.1, .2], [.42, .5], [.7, .8]]) panel(b, f, u - w * .26, u + w * .26, y + h * p, y + h * q, d + .068, ink); panel(b, f, u - .012, u + .012, y + h * .1, y + h * .8, d + .07, ink); }
}
