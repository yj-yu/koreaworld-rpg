// Shared parts: moved builders, facets, rails and a tiled roof, copied from scripts/lib/south-coast/parts.mjs of this repository.
import { addBox, addPaljakRoof, addStrut, ribbon, tube, slab, triNormal, GLOW } from '../leveled-kit.mjs';

export const TAU = Math.PI * 2;

/** Builder that draws into b through a move and a turn (local +x goes to (cos ry, -sin ry) in x, z). */
export function placed(b, { x = 0, y = 0, z = 0, ry = 0 } = {}) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const p = q => [x + q[0] * c + q[2] * s, q[1] + y, z - q[0] * s + q[2] * c];
  const n = q => q && [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c];
  return {
    buckets: b.buckets, rng: b.rng, at: p,
    pushTri: (k, a, e, f, h, m = null) => b.pushTri(k, p(a), p(e), p(f), h, n(m)),
    pushQuad: (k, a, e, f, g, h, m = null) => b.pushQuad(k, p(a), p(e), p(f), p(g), h, n(m)),
    pushIndexedMesh: (k, pos, nor, col, idx) => b.pushIndexedMesh(k, pos.map(p), nor.map(n), col, idx),
  };
}
export const placedL = (L, o) => ({ b: placed(L.b, o), d: placed(L.d, o) });

/** Quad or triangle whose lit side looks away from the point `from`. */
export function facet(b, pts, from, hex, bucket = 0) {
  let n = triNormal(pts[0], pts[1], pts[2]);
  if (n.reduce((s, v, k) => s + v * (pts[0][k] - from[k]), 0) < 0) { pts = [...pts].reverse(); n = n.map(v => -v); }
  if (pts.length === 3) b.pushTri(bucket, ...pts, hex, n); else b.pushQuad(bucket, ...pts, hex, n);
}

/** Solid between two rings with equal counts, each point [x, y, z]. Caps by fan. */
export function loft(b, lower, upper, hex, { top = true, bottom = false, bucket = 0 } = {}) {
  const mid = [0, 1, 2].map(k => [...lower, ...upper].reduce((s, p) => s + p[k], 0) / (lower.length * 2)), n = lower.length;
  for (let i = 0; i < n; i++) facet(b, [lower[i], lower[(i + 1) % n], upper[(i + 1) % n], upper[i]], mid, typeof hex === 'function' ? hex(i) : hex, bucket);
  const base = typeof hex === 'function' ? hex(-1) : hex;
  for (const [on, r] of [[top, upper], [bottom, lower]]) if (on) for (let i = 1; i + 1 < n; i++) facet(b, [r[0], r[i], r[i + 1]], mid, base, bucket);
}

/** Round disc and rim with its axis along z. side = +1 or -1 is where it looks. */
export function wheel(b, cx, cy, z, side, rows, sides = 16) { // rows = [[radius, offset, hex], ...] outside in
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < sides; i++) {
    const p = (j, [r, o]) => [cx + Math.cos(j / sides * TAU) * r, cy + Math.sin(j / sides * TAU) * r, z + side * o];
    const q = rows[k + 1][0] < 1e-6 ? [p(i, rows[k]), p(i + 1, rows[k]), p(i, rows[k + 1])] : [p(i, rows[k]), p(i + 1, rows[k]), p(i + 1, rows[k + 1]), p(i, rows[k + 1])];
    facet(b, q, [cx, cy, z - side * 9], rows[k][2]);
  }
}

/** Flight of stairs from (x, y, z) rising toward local -z. Side walls go down to foot. */
export function stairs(b, { x = 0, y = 0, z = 0, n, rise, run, w, hex = 0xb4b0a6, foot = -3, ry = 0 }) {
  const P = placed(b, { x, y, z, ry }), f = foot - y;
  for (let i = 0; i < n; i++) {
    P.pushQuad(0, [-w / 2, i * rise, -i * run], [w / 2, i * rise, -i * run], [w / 2, (i + 1) * rise, -i * run], [-w / 2, (i + 1) * rise, -i * run], hex, [0, 0, 1]);
    P.pushQuad(0, [-w / 2, (i + 1) * rise, -i * run], [w / 2, (i + 1) * rise, -i * run], [w / 2, (i + 1) * rise, -(i + 1) * run], [-w / 2, (i + 1) * rise, -(i + 1) * run], hex, [0, 1, 0]);
  }
  for (const s of [-1, 1]) P.pushQuad(0, [s * w / 2, f, 0], [s * w / 2, 0, 0], [s * w / 2, n * rise, -n * run], [s * w / 2, f, -n * run], hex, [s, 0, 0]);
}

/** Light railing: round posts, thin flat bars. pts = [[x, y, z], ...] */
export function rail(L, pts, { h = 1.1, gap = 2, hex = 0x9aa3a8, bars = 2, top = .07, std = true } = {}) {
  const up = k => pts.map(p => [p[0], p[1] + k, p[2]]);
  ribbon(std ? L.b : L.d, up(h), top, hex);
  for (let k = 1; k <= bars; k++) ribbon(L.d, up(h * k / (bars + 1)), .035, hex);
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i], q = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / gap));
    for (let k = i ? 1 : 0; k <= n; k++) { const a = p.map((v, m) => v + (q[m] - v) * k / n); addStrut(L.d, a, [a[0], a[1] + h, a[2]], .035, hex); }
  }
}

/** Lamp post with one lit head. */
export function lampPost(L, x, z, h = 4.2, y = 0) {
  addStrut(L.b, [x, y - .5, z], [x, y + h, z], .06, 0x4a5258);
  addBox(L.b, x - .15, x + .15, y + h, y + h + .28, z - .15, z + .15, 0xffe6b8, GLOW, { top: false });
  addBox(L.b, x - .21, x + .21, y + h + .28, y + h + .36, z - .21, z + .21, 0x4a5258);
}

const WOOD = 0x8c4a3a, GREEN = 0x4f7565, LINE = 0xd8cdb4;
/** Hip and gable tile roof: shell, rolls, ridge, soffit and rafter ends. colX, colZ = column lines. */
export function giwa(L, { eaveX, eaveZ, ridgeX, eaveH, ridgeH, colX, colZ, lift = .5, roll = .6 }) {
  const { b, d } = L, S = .44, rl = .22;
  addPaljakRoof(b, { eaveX, eaveZ, ridgeX, eaveH, ridgeH, eaveLift: lift, ridgeLift: rl, xSegs: 6, zSegs: 3, gableSplit: S, addGlow: false, tileHexA: 0x4d535a, tileHexB: 0x51585f, gableHex: 0xc9beaa });
  const Y = (x, z) => { const u = Math.min(1, Math.abs(x) / eaveX), r = ridgeH + rl * Math.min(1, Math.abs(x) / ridgeX) ** 2, e = eaveH + lift * u * u; return e + (r - e) * (1 - Math.min(1, z / eaveZ)) ** 1.44; };
  const roll2 = (p, w) => { for (let i = 0; i + 1 < p.length; i++) { const q = (v, k, h) => [v[0] + w[0] * k, v[1] + h, v[2] + w[1] * k]; d.pushQuad(0, q(p[i], -1, .02), q(p[i + 1], -1, .02), q(p[i + 1], 0, .15), q(p[i], 0, .15), 0x5d656d); d.pushQuad(0, q(p[i], 0, .15), q(p[i + 1], 0, .15), q(p[i + 1], 1, .02), q(p[i], 1, .02), 0x434a51); } };
  const n = Math.round(eaveX * 2 / roll);
  for (let k = 0; k <= n; k++) {
    const x = -eaveX + .12 + (eaveX * 2 - .24) * k / n, ax = Math.abs(x), t0 = ax <= ridgeX ? 0 : S + (1 - S) * (ax - ridgeX) / (eaveX - ridgeX);
    const ts = [1, .667, .333, 0].filter(t => t > t0 + .03).concat([t0]);
    for (const s of [1, -1]) roll2(ts.map(t => [x, Y(x, t * eaveZ) + .03, s * t * eaveZ]), [.1, 0]);
  }
  const m = Math.round(eaveZ * 2 / roll), y0 = Y(ridgeX, S * eaveZ), y1 = Y(eaveX, eaveZ);
  for (let k = 0; k <= m; k++) { const v = -.96 + 1.92 * k / m; for (const s of [1, -1]) roll2([[s * eaveX, y1 + .03, v * eaveZ], [s * ridgeX, y0 + .03, v * S * eaveZ]], [0, .1]); }
  for (const s of [1, -1]) {
    addStrut(b, [0, ridgeH + .22, 0], [s * (ridgeX + .1), ridgeH + rl + .22, 0], .21, 0x3b4147);
    for (const o of [1, -1]) {
      const gx = s * (ridgeX + .06); // bargeboards on the gable, hip ridges to the corners
      addStrut(b, [gx, ridgeH + rl, 0], [gx, y0 + .1, o * S * eaveZ], .13, 0x454c53);
      addStrut(b, [s * ridgeX, y0 + .12, o * S * eaveZ], [s * (eaveX - .1), y1 + .1, o * (eaveZ - .1)], .13, 0x3b4147);
    }
  }
  const q = (x, z) => [x, eaveH + lift * (x / eaveX) ** 2 - .3, z], w = 6;
  for (const s of [1, -1]) { // soffit and the painted eave board
    for (let i = 0; i < w; i++) { const u = -1 + i * 2 / w, v = u + 2 / w; b.pushQuad(0, q(u * eaveX, s * eaveZ), q(v * eaveX, s * eaveZ), [v * colX, eaveH + .1, s * colZ], [u * colX, eaveH + .1, s * colZ], 0x9a6b4e, [0, -1, 0]); const a = q(u * eaveX, s * (eaveZ + .02)), c = q(v * eaveX, s * (eaveZ + .02)); b.pushQuad(0, a, c, [c[0], c[1] + .29, c[2]], [a[0], a[1] + .29, a[2]], 0x5f6a5f, [0, 0, s]); }
    b.pushQuad(0, q(s * eaveX, -eaveZ), q(s * eaveX, eaveZ), [s * colX, eaveH + .1, colZ], [s * colX, eaveH + .1, -colZ], 0x9a6b4e, [0, -1, 0]);
    const a = q(s * eaveX, -eaveZ), c = q(s * eaveX, eaveZ); a[0] += s * .02; c[0] += s * .02; b.pushQuad(0, a, c, [c[0], c[1] + .29, c[2]], [a[0], a[1] + .29, a[2]], 0x5f6a5f, [s, 0, 0]);
  }
  const raf = (p, e, across) => ribbon(d, [p, e], .13, GREEN, { across }); // rafters as flat strips under the soffit
  for (let k = 0, r = Math.round(colX * 2 / .6); k <= r; k++) { const x = -colX + 2 * colX * k / r, e = x * (eaveX - .15) / colX; for (const s of [1, -1]) raf([x, eaveH + .03, s * colZ], [e, eaveH + lift * (e / eaveX) ** 2 - .36, s * (eaveZ - .1)], [1, 0, 0]); }
  for (let k = 1, r = Math.round(colZ * 2 / .6); k < r; k++) { const z = -colZ + 2 * colZ * k / r; for (const s of [1, -1]) raf([s * colX, eaveH + .03, z], [s * (eaveX - .1), eaveH + lift - .36, z * (eaveZ - .2) / colZ], [0, 0, 1]); }
}
/** Painted beams and brackets on the column line, y0 to y1. */
export function beams(L, { X, Z, xs, zs, y0, y1 }) {
  const { b, d } = L, h = y1 - y0;
  const ring = (B, a, c, g, hex) => { for (const s of [1, -1]) { addBox(B, -X - g, X + g, a, c, s * Z - g, s * Z + g, hex, 0, { bottom: true }); addBox(B, s * X - g, s * X + g, a, c, -Z + g, Z - g, hex, 0, { bottom: true }); } };
  ring(b, y0, y0 + h * .45, .13, GREEN); ring(b, y0 + h * .45, y1, .18, WOOD); ring(d, y0 + h * .18, y0 + h * .26, .145, LINE);
  const arm = (x, z, ux, uz) => { const o = .5; addBox(d, x - .1 * Math.abs(uz) + Math.min(0, ux * o), x + .1 * Math.abs(uz) + Math.max(0, ux * o), y0 + h * .5, y0 + h * .85, z - .1 * Math.abs(ux) + Math.min(0, uz * o), z + .1 * Math.abs(ux) + Math.max(0, uz * o), 0x5d8a78, 0, { bottom: true }); };
  for (const x of xs) for (const s of [1, -1]) arm(x, s * Z, 0, s);
  for (const z of zs) for (const s of [1, -1]) arm(s * X, z, s, 0);
}
export function column(L, x, z, y0, y1, r = .2, hex = WOOD, sides = 7) { addBox(L.b, x - r * 1.7, x + r * 1.7, y0 - .05, y0 + .16, z - r * 1.7, z + r * 1.7, 0xb9b3a7); tube(L.b, [[x, y0 + .1, z], [x, y1, z]], r, hex, { sides }); }
export { slab };
