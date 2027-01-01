// Timber halls with paljak roofs: tile rolls, rafters, dancheong and lattice doors.
import { addBox, addStrut, addPaljakRoof, tube, slab, GLOW } from '../leveled-kit.mjs';
import { placedL } from './kit.mjs';

const RED = 0x8c4436, GREEN = 0x4d7463, LINE = 0xd8cdb4, WOOD = 0x7a5a42;

/** Hip and gable roof with rolls and rafters. Works in the frame of L. */
export function giwaRoof(L, { eaveX, eaveZ, ridgeX, eaveH, ridgeH, colX, colZ, lift = .55, rLift = .25, roll = .5 }) {
  const { b, d } = L, S = 4, gs = .44, xS = 8;
  addPaljakRoof(b, { eaveX, eaveZ, ridgeX, eaveH, ridgeH, eaveLift: lift, ridgeLift: rLift, xSegs: xS, zSegs: S, gableSplit: gs, addGlow: false, tileHexA: 0x4a5057, tileHexB: 0x4e555c, gableHex: 0xc9beaa });
  const Y = (x, z) => { const ux = Math.min(1, Math.abs(x) / eaveX), rh = ridgeH + rLift * Math.min(1, Math.abs(x) / ridgeX) ** 2, eh = eaveH + lift * ux * ux; return eh + (rh - eh) * (1 - Math.min(1, z / eaveZ)) ** 1.44; };
  const strip = (p, w) => { // a raised roll with three visible faces cut to two
    for (let i = 0; i + 1 < p.length; i++) { const a = p[i], c = p[i + 1], q = (v, k, h) => [v[0] + w[0] * k, v[1] + h, v[2] + w[1] * k];
      d.pushQuad(0, q(a, -1, .02), q(c, -1, .02), q(c, 0, .13), q(a, 0, .13), 0x596068); d.pushQuad(0, q(a, 0, .13), q(c, 0, .13), q(c, 1, .02), q(a, 1, .02), 0x434a51); }
  };
  const n = Math.round(eaveX * 2 / roll);
  for (let k = 0; k <= n; k++) { const x = -eaveX + .12 + (eaveX * 2 - .24) * k / n, ax = Math.abs(x), t0 = ax <= ridgeX ? 0 : gs + (1 - gs) * (ax - ridgeX) / (eaveX - ridgeX);
    const ts = [1, .75, .5, .25, 0].filter(t => t > t0 + .02).concat([t0]);
    for (const s of [1, -1]) { strip(ts.map(t => [x, Y(x, t * eaveZ) + .02, s * t * eaveZ]), [.09, 0]); } }
  const m = Math.round(eaveZ * 2 / roll), y0 = Y(ridgeX, gs * eaveZ), y1 = Y(eaveX, eaveZ);
  for (let k = 0; k <= m; k++) { const v = -.97 + 1.94 * k / m; for (const s of [1, -1]) strip([[s * eaveX, y1 + .02, v * eaveZ], [s * ridgeX, y0 + .02, v * gs * eaveZ]], [0, .09]); }
  // Heavy ridge with a pale lime line, and ridge ends.
  for (const s of [1, -1]) addStrut(b, [0, ridgeH + .22, 0], [s * ridgeX, ridgeH + rLift + .22, 0], .2, 0x3b4147);
  for (const s of [1, -1]) for (const o of [1, -1]) d.pushQuad(0, [0, ridgeH + .02, o * .13], [s * ridgeX, ridgeH + rLift + .02, o * .13], [s * ridgeX, ridgeH + rLift + .1, o * .16], [0, ridgeH + .1, o * .16], LINE);
  // Soffit and rafters.
  const q = (x, z) => [x, eaveH + lift * (x / eaveX) ** 2 - .26, z];
  for (let i = 0; i < 6; i++) { const u = -1 + i / 3, w = u + 1 / 3; for (const s of [1, -1]) b.pushQuad(0, q(u * eaveX, s * eaveZ), q(w * eaveX, s * eaveZ), [w * colX, eaveH + .12, s * colZ], [u * colX, eaveH + .12, s * colZ], 0x93684c, [0, -1, 0]); }
  for (const s of [1, -1]) b.pushQuad(0, q(s * eaveX, -eaveZ), q(s * eaveX, eaveZ), [s * colX, eaveH + .12, colZ], [s * colX, eaveH + .12, -colZ], 0x93684c, [0, -1, 0]);
  const r = Math.round(colX * 2 / .55);
  for (let k = 0; k <= r; k++) { const x = -colX + 2 * colX * k / r, e = x * (eaveX - .15) / colX; for (const s of [1, -1]) { addBoxStrut(d, [x, eaveH + .02, s * colZ], [e, eaveH + lift * (e / eaveX) ** 2 - .32, s * (eaveZ - .12)]); } }
  const w = Math.round(colZ * 2 / .55);
  for (let k = 1; k < w; k++) { const z = -colZ + 2 * colZ * k / w; for (const s of [1, -1]) addBoxStrut(d, [s * colX, eaveH + .02, z], [s * (eaveX - .12), eaveH + lift - .34, z * (eaveZ - .2) / colZ]); }
}
function addBoxStrut(d, p, q) { addStrut(d, p, q, .075, GREEN); const e = [0, 1, 2].map(k => q[k] + (q[k] - p[k]) * .012); d.pushQuad(0, [e[0] - .07, e[1], e[2]], [e[0], e[1] + .07, e[2]], [e[0] + .07, e[1], e[2]], [e[0], e[1] - .07, e[2]], 0xc7a65c); }

/** Beams and brackets above the columns, top at y1. */
export function beams(L, { X, Z, xs, zs, y0, y1 }) {
  const { b, d } = L, ring = (B, a, c, g, hex) => { addBox(B, -X - g, X + g, a, c, Z - g, Z + g, hex, 0, { bottom: true }); addBox(B, -X - g, X + g, a, c, -Z - g, -Z + g, hex, 0, { bottom: true }); addBox(B, X - g, X + g, a, c, -Z + g, Z - g, hex, 0, { bottom: true }); addBox(B, -X - g, -X + g, a, c, -Z + g, Z - g, hex, 0, { bottom: true }); };
  const h = y1 - y0; ring(b, y0, y0 + h * .4, .12, GREEN); ring(b, y0 + h * .4, y0 + h * .55, .17, RED); ring(b, y0 + h * .62, y1, .13, GREEN);
  ring(d, y0 + h * .17, y0 + h * .23, .135, LINE);
  const arm = (x, z, ux, uz) => { for (const [o, w, a, c, hex] of [[.42, .09, .3, .55, 0x5d8a78], [.62, .09, .55, .78, 0xa5604c]]) addBox(d, x - w * Math.abs(uz) + Math.min(0, ux * o), x + w * Math.abs(uz) + Math.max(0, ux * o), y0 + h * a, y0 + h * c, z - w * Math.abs(ux) + Math.min(0, uz * o), z + w * Math.abs(ux) + Math.max(0, uz * o), hex, 0, { bottom: true }); };
  for (const x of xs) for (const s of [1, -1]) arm(x, s * Z, 0, s); for (const z of zs) for (const s of [1, -1]) arm(s * X, z, s, 0);
  for (const pts of [xs]) for (let i = 0; i + 1 < pts.length; i++) for (const s of [1, -1]) { const x = (pts[i] + pts[i + 1]) / 2; addBox(d, x - .16, x + .16, y0 + h * .55, y0 + h * .63, s * Z - .14, s * Z + .14, 0xc7a65c); }
}

/** Lattice door bay between x0 and x1 on plane z (facing +z when s = 1). */
export function doors(L, x0, x1, y0, y1, z, s, lit) {
  const { b, d } = L, n = Math.max(2, Math.round((x1 - x0) / .85)), o = v => z + s * v, w = (x1 - x0) / n;
  const f = (B, a, c, y, t, k, hex, bucket = 0) => B.pushQuad(bucket, ...(s > 0 ? [[a, y, o(k)], [c, y, o(k)], [c, t, o(k)], [a, t, o(k)]] : [[c, y, o(k)], [a, y, o(k)], [a, t, o(k)], [c, t, o(k)]]), hex);
  f(b, x0, x1, y0, y1, 0, GREEN);
  for (let i = 0; i < n; i++) { const a = x0 + w * i + .07, c = x0 + w * (i + 1) - .07; f(b, a, c, y0 + .65, y1 - .1, .02, lit ? 0xf0dcb0 : 0xd2c7ae, lit ? GLOW : 0); f(d, a, c, y0 + .1, y0 + .55, .02, 0x9c4e3c);
    for (let k = 1; k < 4; k++) f(d, a + (c - a) * k / 4 - .012, a + (c - a) * k / 4 + .012, y0 + .65, y1 - .1, .035, 0x45695a);
    for (let k = 1; k < 7; k++) f(d, a, c, y0 + .65 + (y1 - y0 - .75) * k / 7 - .012, y0 + .65 + (y1 - y0 - .75) * k / 7 + .012, .04, 0x45695a); }
}
/** Round column on a stone base. */
export function column(L, x, z, y0, y1, r = .21, hex = RED) { addBox(L.b, x - r * 1.7, x + r * 1.7, y0 - .02, y0 + .16, z - r * 1.7, z + r * 1.7, 0xb9b3a7); tube(L.b, [[x, y0 + .1, z], [x, y1, z]], r, hex, { sides: 8 }); }
/** Dark plaque with a pale rim, no writing. */
export function plaque(L, x, y, z, w = 1.9, h = .8, s = 1) { addBox(L.b, x - w / 2, x + w / 2, y, y + h, z - .05, z + .05, 0xc2b48e, 0, { bottom: true }); addBox(L.b, x - w / 2 + .09, x + w / 2 - .09, y + .09, y + h - .09, z + (s > 0 ? 0 : -.08), z + (s > 0 ? .08 : 0), 0x2b2b2c); }
export const HANOK = { RED, GREEN, LINE, WOOD };
export { placedL };
