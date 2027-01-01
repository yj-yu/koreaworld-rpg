// Small shared pieces for the modern sites of the r4-daegu set: roofs, stone skin, signs, lamps.
import { addBox, addPolyFrustum, addStrut, edge, ribbon, mulberry32, GLOW } from '../leveled-kit.mjs';
import { tone } from './hanok.mjs';

/** The four faces of a box as edges that look outward: front (+z), right, back, left. */
export const faces = (x0, x1, z0, z1) => [edge([x0, z1], [x1, z1], -1), edge([x1, z1], [x1, z0], -1), edge([x1, z0], [x0, z0], -1), edge([x0, z0], [x0, z1], -1)];
/** Irregular stones on a face: mortar sheet, toned blocks, optional only up close. */
export function rubble(L, e, { s0 = 0, s1 = e.len, y0, y1, o = 0, hex = 0xa39b8d, course = .42, len = .7, seed = 1, joint = 0x77716a, near = true }) {
  const rng = mulberry32(seed), k = near ? L.d : L.b; e.quad(L.b, s0, s1, y0, y1, o, near ? hex : joint);
  const n = Math.max(1, Math.round((y1 - y0) / course)), h = (y1 - y0) / n;
  for (let r = 0; r < n; r++) for (let s = s0; s < s1 - .02;) { let q = Math.min(s1, s + len * (.6 + rng() * .9)); if (s1 - q < len * .4) q = s1; e.quad(k, s + .025, q - .025, y0 + r * h + .025, y0 + (r + 1) * h - .025, o + .015, tone(hex, .82 + rng() * .34)); s = q; }
}
/** Gable roof along x with thickness, seams up close, and a boarded underside. */
export function shedRoof({ b, d }, { x0, x1, z0, z1, zr = (z0 + z1) / 2, y0, yr, y2 = y0, t = .22, hex = 0x4c5154, under = 0x9a7b5a, edgeHex = 0x35393b, seam = .6 }) {
  for (const [z, y] of [[z1, y0], [z0, y2]]) {
    if (Math.abs(z - zr) < .01) continue; const k = Math.sign(z - zr), N = [0, Math.abs(z - zr), k * (yr - y)];
    b.pushQuad(0, [x0, y + t, z], [x1, y + t, z], [x1, yr + t, zr], [x0, yr + t, zr], hex, N);
    b.pushQuad(0, [x0, y, z], [x1, y, z], [x1, yr, zr], [x0, yr, zr], under, N.map(v => -v));
    b.pushQuad(0, [x0, y, z], [x1, y, z], [x1, y + t, z], [x0, y + t, z], edgeHex, [0, 0, k]);
    for (const [x, s] of [[x0, -1], [x1, 1]]) b.pushQuad(0, [x, y, z], [x, y + t, z], [x, yr + t, zr], [x, yr, zr], edgeHex, [s, 0, 0]);
    if (seam) for (let x = x0 + seam; x < x1 - .1; x += seam) for (const s of [-1, 1]) d.pushQuad(0, [x + s * .03, y + t, z], [x, y + t + .06, z], [x, yr + t + .06, zr], [x + s * .03, yr + t, zr], tone(hex, 1.12), [s, 1, 0]);
  }
  addBox(b, x0, x1, yr + t - .04, yr + t + .07, zr - .16, zr + .16, edgeHex);
}
/** Glazed wall in one plane with frame bars. */
export function glazing(L, e, { s0, s1, y0, y1, n, o = -.08, glass = 0x50646e, frame = 0x3c4144, lit = null, rows = [.72] }) {
  const w = (s1 - s0) / n;
  for (let i = 0; i < n; i++) { const on = lit?.(i); e.quad(L.b, s0 + i * w, s0 + (i + 1) * w, y0, y1, o, on ? 0x6e7472 : glass, on ? GLOW : 1); }
  for (let i = 0; i <= n; i++) e.bar(L.b, s0 + i * w - .04, s0 + i * w + .04, y0, y1, o, o + .08, frame);
  for (const r of rows) e.bar(L.d, s0, s1, y0 + (y1 - y0) * r - .035, y0 + (y1 - y0) * r + .035, o, o + .07, frame);
  e.bar(L.b, s0, s1, y1 - .09, y1, o, o + .1, frame); e.bar(L.b, s0, s1, y0, y0 + .1, o, o + .1, frame);
}
/** Garden lamp: post and a lit head. */
export function lamp({ b, d }, x, z, y = 0, h = 3.6, hex = 0x3b4043) {
  addPolyFrustum(b, { cx: x, cz: z, y0: y - .8, y1: y + h, r0: .07, r1: .05, sides: 5, hex }); addPolyFrustum(d, { cx: x, cz: z, y0: y, y1: y + .3, r0: .15, r1: .12, sides: 6, hex });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + h - .02, y1: y + h + .22, r0: .13, r1: .17, sides: 6, hex: 0xffe2b0, bucket: GLOW, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h + .22, y1: y + h + .3, r0: .3, r1: .1, sides: 6, hex });
}
/** Thin rail with posts: two flat bars and slim posts. */
export function rail(b, pts, { h = 1, gap = 1.6, hex = 0x5a5f60, bars = [.5, 1], r = .025 } = {}) {
  for (const k of bars) ribbon(b, pts.map(p => [p[0], p[1] + h * k, p[2]]), k === 1 ? .07 : .04, hex);
  for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / gap)); for (let j = i ? 1 : 0; j <= n; j++) { const a = p.map((v, m) => v + (q[m] - v) * j / n); addStrut(b, a, [a[0], a[1] + h, a[2]], r, hex); } }
}
/** Bench with slatted seat on two feet. */
export function bench({ b, d }, x, z, y = 0, w = 1.6, wood = 0x8b6a49) { addBox(b, x - w / 2, x + w / 2, y + .38, y + .45, z - .22, z + .22, wood, 0, { bottom: true }); for (const s of [-1, 1]) addBox(b, x + s * w * .36 - .05, x + s * w * .36 + .05, y - .3, y + .38, z - .18, z + .18, 0x6f6c66); for (const o of [-.08, .08]) d.pushQuad(0, [x - w / 2, y + .455, z + o - .01], [x + w / 2, y + .455, z + o - .01], [x + w / 2, y + .455, z + o + .01], [x - w / 2, y + .455, z + o + .01], 0x4a3726, [0, 1, 0]); }
/** Hip roof with thickness and a boarded underside back to the wall line. */
export function hipRoof({ b, d }, { X, Z, y, h, wx, wz, hex, under = 0x8a6f55, t = .2, course = .55 }) {
  const R = Math.max(.01, X - Z), run = [[[-X, Z], [X, Z], [R, 0], [-R, 0], [0, h, 0]], [[X, -Z], [-X, -Z], [-R, 0], [R, 0]], [[X, Z], [X, -Z], [R, 0], [R, 0]], [[-X, -Z], [-X, Z], [-R, 0], [-R, 0]]];
  for (const [p, q, r, s] of run) {
    const N = [q[1] - p[1], 0, -(q[0] - p[0])].map(v => -v), l = Math.hypot(...N), n = [N[0] / l * h, Math.min(X, Z), N[2] / l * h]; if (n[0] * p[0] + n[2] * p[1] < 0) { n[0] *= -1; n[2] *= -1; }
    b.pushQuad(0, [p[0], y + t, p[1]], [q[0], y + t, q[1]], [r[0], y + h + t, r[1]], [s[0], y + h + t, s[1]], hex, n);
    b.pushQuad(0, [p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + t, q[1]], [p[0], y + t, p[1]], tone(hex, .6), [n[0], 0, n[2]]);
    const k = ([x, z]) => [Math.sign(x) * wx, y, Math.sign(z) * wz]; b.pushQuad(0, [p[0], y, p[1]], [q[0], y, q[1]], k(q), k(p), under, [0, -1, 0]);
    const m = Math.round(Math.hypot(h, Z) / course), L = (a, c, u) => [a[0] + (c[0] - a[0]) * u, y + t + h * u + .012, a[1] + (c[1] - a[1]) * u];
    for (let i = 1; i < m; i++) d.pushQuad(0, L(p, s, i / m), L(q, r, i / m), L(q, r, i / m + .012), L(p, s, i / m + .012), tone(hex, .72), n);
  }
  addBox(b, -R - .1, R + .1, y + h + t - .03, y + h + t + .14, -.16, .16, tone(hex, .65));
}
